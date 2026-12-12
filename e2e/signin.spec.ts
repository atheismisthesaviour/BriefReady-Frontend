import { expect, test } from '@playwright/test'

test.describe('Landing top navigation & Sign in flow', () => {
  for (const vp of [
    { name: '390px', width: 390, height: 844 },
    { name: '1440px', width: 1440, height: 900 },
  ]) {
    test(`connects Features and Sign in at the top of / without overlapping at ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      const consoleErrors: string[] = []
      const pageErrors: string[] = []
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text())
      })
      page.on('pageerror', (err) => pageErrors.push(err.message))

      await page.goto('/')

      const featuresLink = page.getByRole('link', { name: 'Features' })
      const signInLink = page.getByRole('link', { name: 'Sign in' })
      const headline = page.getByRole('heading', { name: 'One message.' })

      await expect(featuresLink).toBeVisible()
      await expect(signInLink).toBeVisible()
      await expect(headline).toBeVisible()

      // Verify zero bounding-box overlap between nav links and hero headline
      const fBox = await featuresLink.boundingBox()
      const sBox = await signInLink.boundingBox()
      const hBox = await headline.boundingBox()
      expect(fBox).not.toBeNull()
      expect(sBox).not.toBeNull()
      expect(hBox).not.toBeNull()

      if (fBox && sBox && hBox) {
        expect(fBox.height).toBeGreaterThanOrEqual(44)
        expect(sBox.height).toBeGreaterThanOrEqual(44)

        const overlaps = (a: typeof fBox, b: typeof hBox) =>
          a.x < b.x + b.width &&
          a.x + a.width > b.x &&
          a.y < b.y + b.height &&
          a.y + a.height > b.y

        expect(overlaps(fBox, hBox)).toBe(false)
        expect(overlaps(sBox, hBox)).toBe(false)
      }

      // Click Features -> /app
      await featuresLink.click()
      await expect(page).toHaveURL(/\/app$/)
      await expect(page.getByRole('heading', { name: 'Paste a client request' })).toBeVisible()

      // Return to / and test Sign in -> /signin -> /app
      await page.getByRole('link', { name: 'BriefReady' }).click()
      await expect(page).toHaveURL(/\/$/)

      await page.getByRole('link', { name: 'Sign in' }).click()
      await expect(page).toHaveURL(/\/signin$/)

      await page.getByLabel('Email').fill('freelancer@briefready.test')
      await page.getByLabel('Password').fill('password123')
      await page.getByRole('button', { name: 'Sign in' }).click()
      await expect(page).toHaveURL(/\/app$/)
      await expect(page.getByRole('heading', { name: 'Paste a client request' })).toBeVisible()

      expect(consoleErrors).toEqual([])
      expect(pageErrors).toEqual([])
    })
  }
})
