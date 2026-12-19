import { expect, test } from '@playwright/test'

test('end-to-end /app flow: paste, analyse, edit, reorder, answer, copy', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])

  const consoleErrors: string[] = []
  const pageErrors: string[] = []
  const outboundCalls: string[] = []
  const failedResponses: string[] = []

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => pageErrors.push(err.message))
  page.on('response', (res) => {
    if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`)
  })
  page.on('request', (req) => {
    const url = req.url()
    if (!url.startsWith('http://127.0.0.1:3105')) {
      outboundCalls.push(url)
    }
  })

  await page.goto('/app')

  // 1. Paste (including script text to ensure plain-text rendering)
  const message =
    '<script>alert(1)</script> Build a website. It should have a form and my contact details. I will send the logo. Do it quickly, and make it modern.'
  await page.getByLabel('Client message').fill(message)

  // 2. Analyse
  await page.getByRole('button', { name: 'Analyse' }).click()
  await expect(page.getByRole('region', { name: 'Original message' })).toContainText(
    '<script>alert(1)</script>'
  )

  // 3. Edit a point
  await page.getByRole('button', { name: 'Edit Form', exact: true }).click()
  await page.getByLabel('Edit point text').fill('Contact form with email')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('Contact form with email')).toBeVisible()
  await expect(page.getByText('Edited by you')).toBeVisible()

  // Edit Brief Style directly to ensure later reply preserves unrelated edits
  await page.getByRole('tab', { name: 'Brief' }).click()
  await page.getByLabel('Style').fill('Warm editorial')

  // 4. Reorder questions
  await page.getByRole('tab', { name: /Questions/ }).click()
  const q1Before = await page.getByLabel('Question 1', { exact: true }).inputValue()
  await page.getByRole('button', { name: 'Move question 1 down', exact: true }).click()
  const q2After = await page.getByLabel('Question 2', { exact: true }).inputValue()
  expect(q2After).toBe(q1Before)

  // 5. Answer question (reply loop): "maybe 5 pages" stays Unclear, then "5 pages" becomes Confirmed
  const pagesAnswer = page.getByLabel('Client answer for question 1', { exact: true })
  await pagesAnswer.fill('maybe 5 pages')
  await page.getByRole('button', { name: 'Apply reply' }).first().click()

  await page.getByRole('tab', { name: 'Brief', exact: true }).click()
  await expect(page.getByLabel('Pages', { exact: true })).toHaveValue('To be confirmed')

  await page.getByRole('tab', { name: /Questions/ }).click()
  await page.getByLabel('Client answer for question 1', { exact: true }).fill('5 pages')
  await page.getByRole('button', { name: 'Apply reply' }).first().click()

  await page.getByRole('tab', { name: 'Brief', exact: true }).click()
  await expect(page.getByLabel('Pages', { exact: true })).toHaveValue('5 pages')
  await expect(page.getByLabel('Style', { exact: true })).toHaveValue('Warm editorial')

  // 6. Copy all & verify clipboard plain text includes edits and no internal labels/quotes in questions
  await page.getByRole('button', { name: 'Copy all' }).click()
  await expect(page.getByText('All copied')).toBeVisible()

  const copiedText = await page.evaluate(() => navigator.clipboard.readText())
  expect(copiedText).toContain('PROJECT BRIEF')
  expect(copiedText).toContain('Pages: 5 pages')
  expect(copiedText).toContain('Style: Warm editorial')
  expect(copiedText).toContain('CHECKLIST')
  expect(copiedText).toContain('QUESTIONS FOR CLIENT')
  expect(copiedText).not.toContain('[high]')

  expect(failedResponses).toEqual([])
  expect(consoleErrors).toEqual([])
  expect(pageErrors).toEqual([])
  expect(outboundCalls).toEqual([])
})

test('Suggest questions sends only enum payload, marks results Suggested, and works without key', async ({
  page,
}) => {
  await page.goto('/app')

  const secretClientMessage =
    'Hello from Priya Kowalski at Velvet Espresso (call 9876543210, budget $4,500). Build a modern website with a contact form.'
  await page.getByLabel('Client message').fill(secretClientMessage)
  await page.getByRole('button', { name: 'Analyse' }).click()

  // 1. Live server request sends only enum payload and handles configured/unconfigured/offline cleanly
  await page.getByRole('tab', { name: /Questions/ }).click()
  const [liveReq] = await Promise.all([
    page.waitForRequest((req) => req.url().endsWith('/api/suggest-questions') && req.method() === 'POST'),
    page.getByRole('button', { name: 'Suggest questions' }).click(),
  ])
  const liveRawBody = liveReq.postData() ?? ''
  for (const leak of ['Priya', 'Kowalski', 'Velvet', 'Espresso', '9876543210', '4,500', 'modern']) {
    expect(liveRawBody.toLowerCase()).not.toContain(leak.toLowerCase())
  }
  await expect(
    page
      .getByRole('region', { name: 'Suggested questions' })
      .or(page.getByRole('status'))
  ).toBeVisible()

  // 2. Without a key / on 503 failure, status notice appears and rest of app keeps working
  await page.route('**/api/suggest-questions', async (route) => {
    await route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({
        error: 'Suggestions are unavailable because OpenRouter is not configured.',
        code: 'not_configured',
      }),
    })
  })
  await page.getByRole('button', { name: 'Suggest questions' }).click()
  await expect(page.getByRole('status')).toContainText(/not configured|unavailable/i)
  await page.unroute('**/api/suggest-questions')

  // 3. When provider returns suggestions, user adds explicitly and brief stays untouched
  await page.route('**/api/suggest-questions', async (route) => {
    const raw = route.request().postData() ?? ''
    const json = JSON.parse(raw) as { projectType: string; items: { checklistId: string; label: string }[] }
    expect(Object.keys(json).sort()).toEqual(['items', 'projectType'])
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        suggestions: [
          { id: 's-1', text: 'Will you need multilingual pages?', priority: 'low' },
        ],
      }),
    })
  })

  await page.getByRole('button', { name: 'Suggest questions' }).click()
  const suggestedRegion = page.getByRole('region', { name: 'Suggested questions' })
  await expect(suggestedRegion).toBeVisible()
  await expect(suggestedRegion.getByText('Suggested', { exact: true })).toBeVisible()

  await suggestedRegion.getByRole('button', { name: 'Add suggested question 1' }).click()
  await expect(suggestedRegion).toBeHidden()
  await expect(page.getByText('Suggested', { exact: true })).toBeVisible()
  await expect(page.getByLabel(/^Question \d+$/).last()).toHaveValue(
    'Will you need multilingual pages?'
  )

  await page.getByRole('tab', { name: 'Brief', exact: true }).click()
  await expect(page.getByLabel('Project', { exact: true })).not.toHaveValue(/multilingual/i)
})
