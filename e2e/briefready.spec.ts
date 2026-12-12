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
