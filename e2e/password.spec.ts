import { CORS, expect, test } from './fixtures.ts'

const MESSAGE = 'Current password required when setting new password.'

test('UC-026 A2: Server verlangt das bisherige Passwort, Eingaben bleiben erhalten', async ({ page, context }) => {
  const sent: Record<string, unknown>[] = []
  await context.route(/auth\/v1\/user/, (r) => {
    if (r.request().method() !== 'PUT') return r.fallback()
    const body = r.request().postDataJSON()
    sent.push(body)
    if (body.current_password === 'altes-passwort') return r.fulfill({ json: { id: 'x', user_metadata: { has_password: true } }, headers: CORS })
    const error_code = body.current_password ? 'current_password_invalid' : 'current_password_required'
    return r.fulfill({ status: 400, json: { code: 400, error_code, msg: MESSAGE }, headers: CORS })
  })
  await page.goto('/reise')
  await page.locator('ion-item', { hasText: /Passwort (ändern|festlegen)/ }).click()
  const dialog = page.locator('ion-modal.show-modal')
  const field = (label: string) => dialog.locator('ion-input', { hasText: label }).locator('input')
  const save = dialog.locator('ion-button', { hasText: 'Sichern' })

  await field('Neues Passwort').fill('neues-passwort')
  await field('Passwort wiederholen').fill('neues-passwort')
  await expect(field('Bisheriges Passwort')).toHaveCount(0)
  await save.click()

  await expect(dialog.getByText('Bitte gib zuerst dein bisheriges Passwort ein.')).toBeVisible()
  await expect(field('Neues Passwort')).toHaveValue('neues-passwort')
  await expect(save).toHaveClass(/button-disabled/)

  await field('Bisheriges Passwort').fill('falsch')
  await save.click()
  await expect(dialog.getByText('Das bisherige Passwort stimmt nicht.')).toBeVisible()

  await field('Bisheriges Passwort').fill('altes-passwort')
  await save.click()
  await expect(page.locator('ion-toast')).toContainText('Passwort')
  expect(sent.map((b) => b.current_password)).toEqual([undefined, 'falsch', 'altes-passwort'])
})
