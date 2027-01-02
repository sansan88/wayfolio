import { expect, tab, test } from './fixtures.ts'

test('NFR-034: Knöpfe der Kopfzeile sind antippbar', async ({ page }) => {
  await page.goto('/feed')
  await page.getByRole('button', { name: 'In der Nähe entdecken' }).click()
  await expect(page.locator('ion-modal.show-modal ion-title')).toHaveText('In der Nähe')
})

test('NFR-034: Titel und Knöpfe eines Dialogs überlappen nicht', async ({ page }) => {
  await page.goto('/reise')
  await page.locator('ion-item', { hasText: 'Ans andere Ende' }).click()
  const toolbar = page.locator('ion-modal.show-modal ion-toolbar').first()
  await expect(toolbar.locator('ion-title')).toHaveText('Reise bearbeiten')
  const gaps = await toolbar.evaluate((el) => {
    const range = document.createRange()
    range.selectNodeContents(el.querySelector('ion-title')!)
    const t = range.getBoundingClientRect()
    return [...el.querySelectorAll('ion-buttons')].map((b) => { const r = b.getBoundingClientRect(); return r.left < t.left ? t.left - r.right : r.left - t.right })
  })
  expect(Math.min(...gaps)).toBeGreaterThanOrEqual(4)
})

test('NFR-033: Tabs wechseln per Tippen und Ziehen der Glaslinse', async ({ page }) => {
  await page.goto('/feed')
  await expect(page.locator('ion-tab-bar')).toHaveClass(/ios27-enable-gesture/)
  await tab(page, 'galerie').click()
  await expect(page).toHaveURL(/galerie/)

  const center = async (name: string) => { const b = (await tab(page, name).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const }
  const [x1, y] = await center('galerie')
  const [x2] = await center('feed')
  // die Linse reagiert erst nach ihrer Druck-Animation
  await page.waitForTimeout(800)
  await page.mouse.move(x1, y)
  await page.mouse.down()
  await page.waitForTimeout(250)
  await page.mouse.move(x2, y, { steps: 15 })
  await page.waitForTimeout(150)
  await page.mouse.up()
  await expect(page).toHaveURL(/feed/)
})

test.describe('dunkel', () => {
  test.use({ colorScheme: 'dark' })
  test('NFR-013: Knöpfe im Foto-Vollbild sind weiss auf schwarz', async ({ page }) => {
    await page.goto('/galerie')
    await page.locator('.gallery__thumb').first().click()
    const close = page.locator('.gallery-view__bar ion-button').first()
    await expect(close).toBeVisible()
    expect(await close.evaluate((b) => getComputedStyle(b.shadowRoot!.querySelector('.button-native')!).color)).toBe('rgb(255, 255, 255)')
  })
})

test('UC-009: Tipp auf die Zeitleiste springt unter die Kopfzeile', async ({ page }) => {
  await page.goto('/feed')
  await expect(page.locator('ion-card').first()).toBeVisible()
  await page.getByRole('tab', { name: /^Tag 7,/ }).click()
  const offset = () =>
    page.evaluate(() => {
      const bottom = document.querySelector('ion-header')!.getBoundingClientRect().bottom
      const card = [...document.querySelectorAll('[data-post-id]')].find((c) => c.textContent?.includes('Mehr Schafe als Autos'))
      return card ? Math.round(card.getBoundingClientRect().top - bottom) : null
    })
  // erst messen, wenn der Feed stillsteht – unterwegs streift die Karte jede Position
  let last: number | null = null
  await expect.poll(async () => { const now = await offset(); const still = now !== null && now === last; last = now; return still }, { intervals: [400] }).toBe(true)
  expect(last).toBeGreaterThanOrEqual(0)
  expect(last).toBeLessThan(30)
})
