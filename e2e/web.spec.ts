import { CORS, expect, test, TOKEN } from './fixtures.ts'

test.describe('ohne Konto', () => {
  test.use({ signedIn: false })

  test('UC-011: Follower liest die Reise per Link, ohne Download-Knöpfe', async ({ page }) => {
    await page.goto(`/t/${TOKEN}`)
    await expect(page.locator('ion-title').first()).toHaveText('Ans andere Ende')
    await expect(page.getByText('Wind, Kaffee und kleine Holzhäuser')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Erfassen' })).toHaveCount(0)
    await expect(page.getByLabel('Herunterladen')).toHaveCount(0)
  })

  test('UC-001: Anmeldeseite verlangt eine E-Mail-Adresse', async ({ page }) => {
    await page.goto('/login')
    const send = page.locator('ion-button[type=submit]')
    await expect(send).toHaveClass(/button-disabled/)
    await page.locator('ion-input input[type=email]').fill('mia@example.com')
    await expect(send).not.toHaveClass(/button-disabled/)
  })

  test('UC-014: Newsletter per Link abmelden', async ({ page, context }) => {
    await context.route(/functions\/v1\/newsletter/, (r) => r.fulfill({ json: { ok: true, trip: 'Ans andere Ende' }, headers: CORS }))
    await page.goto(`/abmelden/${'a'.repeat(40)}`)
    await expect(page.getByText('keine E-Mails mehr zu «Ans andere Ende»')).toBeVisible()
  })

  test('UC-014: ungültiger Abmelde-Link', async ({ page, context }) => {
    await context.route(/functions\/v1\/newsletter/, (r) => r.fulfill({ status: r.request().method() === 'OPTIONS' ? 200 : 404, json: {}, headers: CORS }))
    await page.goto(`/abmelden/${'b'.repeat(40)}`)
    await expect(page.getByText('ungültig oder schon verwendet')).toBeVisible()
  })

  for (const path of ['/', '/hilfe', '/datenschutz', '/impressum']) {
    test(`öffentliche Seite ${path} lädt ohne seitliches Scrollen`, async ({ page }) => {
      await page.goto(path)
      await expect(page.locator('.lp h1').first()).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    })
  }
})

test('NFR-036: der Browser lädt nichts vom iOS-27-Design', async ({ page }) => {
  const loaded: string[] = []
  page.on('request', (r) => /ios27/.test(r.url()) && loaded.push(r.url()))
  await page.goto('/feed')
  await expect(page.locator('ion-card').first()).toBeVisible()
  await page.waitForLoadState('networkidle')
  expect(loaded).toEqual([])
})
