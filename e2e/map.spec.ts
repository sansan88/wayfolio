import { CORS, expect, tab, test } from './fixtures.ts'

test('UC-009 A10: Fehlermeldung liegt über der Karte und verschwindet wieder', async ({ page, context }) => {
  await page.goto('/karte')
  await expect(page.locator('.map-photo').first()).toBeVisible()

  await context.route(/trip_checkins/, (r) => r.fulfill({ status: 500, json: { message: 'Route nicht geladen' }, headers: CORS }))
  await tab(page, 'feed').click()
  await expect(page).toHaveURL(/feed/)
  await tab(page, 'karte').click()
  const error = page.getByRole('alert').filter({ hasText: 'Route nicht geladen' })
  await expect(error).toBeVisible()
  // «sichtbar» heisst auch: nichts liegt darüber
  await expect
    .poll(() => error.evaluate((e) => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.x + 30, r.y + r.height / 2) === e }))
    .toBe(true)

  await context.unroute(/trip_checkins/)
  await tab(page, 'feed').click()
  await expect(page).toHaveURL(/feed/)
  await tab(page, 'karte').click()
  await expect(error).toHaveCount(0)
})
