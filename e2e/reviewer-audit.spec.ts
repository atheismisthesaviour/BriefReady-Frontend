import { expect, test } from '@playwright/test'

const BASE_ORIGIN = 'http://127.0.0.1:3105'

test.describe('Strict Reviewer Audit', () => {
  for (const viewport of [
    { name: '390px', width: 390, height: 844 },
    { name: '1440px', width: 1440, height: 900 },
  ]) {
    test(`audits every button, link, and input on / and /app at ${viewport.name}`, async ({
      page,
      context,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])

      const consoleErrors: string[] = []
      const pageErrors: string[] = []
      const networkLogs: { url: string; method: string; postData: string | null }[] = []

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text())
      })
      page.on('pageerror', (err) => pageErrors.push(err.message))
      page.on('request', (req) => {
        networkLogs.push({
          url: req.url(),
          method: req.method(),
          postData: req.postData(),
        })
      })

      // 1. Audit / (Landing page)
      await page.goto('/')
      await page.waitForTimeout(400)
      const landingOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      )
      expect(landingOverflow).toBe(false)

      // Team buttons (6)
      const teamNames = [
        'Srijan Chatterjee',
        'Misba Miraj',
        'Anisha Saha',
        'Divye Garg',
        'Dheer',
        'Amrita Ghorai',
      ]
      for (const name of teamNames) {
        const btn = page.getByRole('button', { name: new RegExp(name) })
        await btn.scrollIntoViewIfNeeded()
        await btn.click()
        await expect(btn).toHaveAttribute('aria-expanded', 'true')
        await btn.click()
        await expect(btn).toHaveAttribute('aria-expanded', 'false')
      }

      // Back to top button
      const backTopBtn = page.getByRole('button', { name: 'Back to top' })
      await backTopBtn.scrollIntoViewIfNeeded()
      await backTopBtn.click()
      await page.waitForTimeout(400)

      // 2. Audit /app (Workspace)
      await page.goto('/app')
      const appOverflowInitial = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      )
      expect(appOverflowInitial).toBe(false)

      // Vague words toggle, add input, checklist select, Add, Remove, Reset
      await page.getByRole('button', { name: /Vague words/ }).click()
      await page.getByPlaceholder('Add word (e.g. trendy)').fill('flashy')
      await page.getByLabel('Target checklist item').selectOption('style')
      await page.locator('form').filter({ hasText: 'Reset' }).getByRole('button', { name: 'Add', exact: true }).click()
      await expect(page.getByText('flashy')).toBeVisible()
      await page.getByRole('button', { name: 'Remove vague word "flashy"' }).click()
      await page.getByRole('button', { name: 'Reset', exact: true }).click()
      await page.getByRole('button', { name: /Vague words/ }).click()

      // Try an example & Clear
      await page.getByRole('button', { name: 'Try an example' }).click()
      await expect(page.getByLabel('Client message')).not.toHaveValue('')
      await page.getByRole('button', { name: 'Clear' }).click()
      await expect(page.getByLabel('Client message')).toHaveValue('')
      await expect(page.getByRole('button', { name: 'Analyse' })).toBeDisabled()

      // Paste sentinel text & Analyse
      const sentinelMsg =
        'SENTINEL_CLIENT_TEXT_987654 Build a website. It should have a form and my contact details. I will send the logo. Do it quickly, and make it modern.'
      await page.getByLabel('Client message').fill(sentinelMsg)
      await page.getByRole('button', { name: 'Analyse' }).click()

      const appOverflowResults = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      )
      expect(appOverflowResults).toBe(false)

      // Message tab on mobile / Original message on desktop
      if (viewport.width < 768) {
        await page.getByRole('tab', { name: 'Message' }).click()
      }
      const msgRegion = page.getByRole('region', { name: 'Original message' })
      const quoteBtn = msgRegion.getByRole('button').first()
      await quoteBtn.click()
      await expect(quoteBtn).toHaveAttribute('aria-pressed', 'true')
      await quoteBtn.click()

      // Switch to Points tab
      await page.getByRole('tab', { name: 'Points' }).click()

      // Add point -> Cancel -> Add point -> Save point
      await page.getByRole('button', { name: 'Add point' }).click()
      await page.getByRole('button', { name: 'Cancel', exact: true }).click()
      await page.getByRole('button', { name: 'Add point' }).click()
      await page.getByLabel('Checklist item').selectOption('budget')
      await page.getByLabel('Label', { exact: true }).selectOption('confirmed')
      await page.getByPlaceholder('e.g. Client wants 5 pages').fill('$2,000 fixed')
      await page.getByRole('button', { name: 'Save point' }).click()
      await expect(page.getByText('$2,000 fixed')).toBeVisible()

      // Edit point -> Save
      await page.getByRole('button', { name: 'Edit Form', exact: true }).click()
      await page.getByLabel('Label', { exact: true }).selectOption('confirmed')
      await page.getByLabel('Edit point text').fill('Contact form with validation')
      await page.getByRole('button', { name: 'Save', exact: true }).click()
      await expect(page.getByText('Contact form with validation')).toBeVisible()

      // Relabel & Delete point
      await page.getByLabel('Relabel Style').selectOption('confirmed')
      await page.getByRole('button', { name: 'Delete Blog' }).click()

      // Re-analyse confirmation: Keep edits
      await page.getByRole('button', { name: 'Analyse' }).click()
      await expect(page.getByRole('alertdialog')).toBeVisible()
      await page.getByRole('button', { name: 'Keep edits' }).click()

      // Brief tab: edit field & Copy brief
      await page.getByRole('tab', { name: 'Brief', exact: true }).click()
      await page.getByLabel('Style', { exact: true }).fill('Editorial warm cream')
      await page.getByRole('button', { name: 'Copy brief' }).click()
      await expect(page.getByText('Brief copied')).toBeVisible()

      // Checklist tab: toggle, edit, add, delete, Copy checklist
      await page.getByRole('tab', { name: 'Checklist' }).click()
      const firstChk = page.getByRole('checkbox').first()
      await firstChk.check()
      await expect(firstChk).toBeChecked()
      await page.getByPlaceholder('Add a deliverable').fill('Launch smoke test')
      await page.getByRole('button', { name: 'Add item' }).click()
      const addedInput = page.locator('input[value="Launch smoke test"]')
      await expect(addedInput).toBeVisible()
      await page.getByRole('button', { name: 'Delete "Launch smoke test"' }).click()
      await page.getByRole('button', { name: 'Copy checklist' }).click()
      await expect(page.getByText('Checklist copied')).toBeVisible()

      // Questions tab: reorder via keyboard, edit, add, delete, reply loop, Copy questions
      await page.getByRole('tab', { name: /Questions/ }).click()
      const q1Val = await page.getByLabel('Question 1', { exact: true }).inputValue()
      const moveDownBtn = page.getByRole('button', { name: 'Move question 1 down', exact: true })
      await moveDownBtn.focus()
      await page.keyboard.press('Enter')
      expect(await page.getByLabel('Question 2', { exact: true }).inputValue()).toBe(q1Val)
      await page.getByRole('button', { name: 'Move question 2 up', exact: true }).click()

      await page.getByPlaceholder('Add a question').fill('Do you have hosting?')
      await page.getByLabel('New question priority').selectOption('low')
      await page.getByRole('button', { name: 'Add question' }).click()
      const qCount = await page.getByRole('button', { name: /^Delete question / }).count()
      await page.getByRole('button', { name: `Delete question ${qCount}`, exact: true }).click()

      // Reply loop
      await page
        .getByLabel('Client answer for question 2', { exact: true })
        .fill('SENTINEL_REPLY_TEXT_123456 5 pages')
      await page.getByRole('button', { name: 'Apply reply' }).nth(1).click()

      await page.getByRole('button', { name: 'Copy questions' }).click()
      await expect(page.getByText('Questions copied')).toBeVisible()

      // Copy all
      await page.getByRole('button', { name: 'Copy all' }).click()
      await expect(page.getByText('All copied')).toBeVisible()

      // Re-analyse -> Replace edits
      await page.getByRole('button', { name: 'Analyse' }).click()
      await page.getByRole('button', { name: 'Replace edits' }).click()

      // Header BriefReady link back to /
      await page.getByRole('link', { name: 'BriefReady' }).click()
      await expect(page).toHaveURL(`${BASE_ORIGIN}/`)

      // Verify zero console/page errors and zero client text in network logs
      expect(consoleErrors).toEqual([])
      expect(pageErrors).toEqual([])
      for (const req of networkLogs) {
        expect(req.url.startsWith(BASE_ORIGIN)).toBe(true)
        expect(req.url).not.toContain('SENTINEL_CLIENT_TEXT_987654')
        expect(req.url).not.toContain('SENTINEL_REPLY_TEXT_123456')
        expect(req.postData ?? '').not.toContain('SENTINEL_CLIENT_TEXT_987654')
        expect(req.postData ?? '').not.toContain('SENTINEL_REPLY_TEXT_123456')
      }
    })
  }

  test('navigates / to /app and back 5 times with browser back, direct refresh on /app, and clean scroll/canvas', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const consoleErrors: string[] = []
    const pageErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => pageErrors.push(err.message))

    await page.goto('/')

    for (let i = 1; i <= 5; i++) {
      // Scroll on / to verify Lenis & ScrollTrigger work
      await page.evaluate(() => window.scrollTo(0, 600))
      await page.waitForTimeout(150)
      const scrolledY = await page.evaluate(() => window.scrollY)
      expect(scrolledY).toBeGreaterThan(0)

      // Navigate / -> /app
      await page.goto('/app')
      await expect(page.getByRole('heading', { name: 'Paste a client request' })).toBeVisible()
      expect(await page.evaluate(() => window.scrollY)).toBe(0)

      if (i === 3) {
        // Direct refresh on /app
        await page.reload()
        await expect(page.getByRole('heading', { name: 'Paste a client request' })).toBeVisible()
      }

      // Click BriefReady Link back to / on even cycles, browser back on odd cycles
      if (i % 2 === 1) {
        await page.goBack()
      } else {
        await page.getByRole('link', { name: 'BriefReady' }).click()
      }

      await expect(page).toHaveURL(`${BASE_ORIGIN}/`)
      await page.waitForTimeout(250)

      // Confirm canvas & scrolling restored on /
      const hasCanvas = await page.locator('canvas').isVisible()
      expect(hasCanvas).toBe(true)
      await page.evaluate(() => window.scrollTo(0, 0))
    }

    expect(consoleErrors).toEqual([])
    expect(pageErrors).toEqual([])
  })
})
