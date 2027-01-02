import { expect, test } from './fixtures.ts'

/** Schreibzugriffe auf den nachgestellten Server mitlesen */
const recordWrites = (page: import('@playwright/test').Page) => {
  const writes: { method: string; table: string; body: Record<string, unknown> }[] = []
  page.on('request', (r) => {
    const table = new URL(r.url()).pathname.split('/rest/v1/')[1]
    if (table && ['POST', 'PATCH'].includes(r.method()) && !table.startsWith('rpc/')) writes.push({ method: r.method(), table, body: r.postDataJSON() })
  })
  return writes
}

test('UC-004: Beitrag mit Foto und Text posten', async ({ page, photo }) => {
  const writes = recordWrites(page)
  await page.goto('/feed')
  await page.getByRole('button', { name: 'Erfassen' }).click()
  const dialog = page.locator('ion-modal.show-modal')
  const send = dialog.locator('ion-button', { hasText: 'Posten' })

  // A8: leer lässt sich nichts posten
  await expect(send).toHaveClass(/button-disabled/)

  await dialog.locator('ion-textarea textarea').fill('Kaffee am Hafen.')
  await dialog.locator('input[type=file]').setInputFiles([photo('kaffee')])
  await expect(dialog.getByText('kaffee.jpg')).toBeVisible()
  await send.click()

  await expect(page.locator('ion-toast')).toContainText('Beitrag veröffentlicht')
  const posts = writes.filter((w) => w.table === 'posts')
  expect(posts[0]).toMatchObject({ method: 'POST', body: { published_at: null } })
  expect(writes.at(-1)).toMatchObject({ method: 'PATCH', table: 'posts', body: { published_at: expect.any(String) } })
  expect(writes.filter((w) => w.table === 'media')).toHaveLength(1)
})

test('UC-024: ohne Netz erfassen, später automatisch hochladen', async ({ page, setOnline }) => {
  const writes = recordWrites(page)
  await page.goto('/feed')
  await expect(page.locator('ion-card').first()).toBeVisible()
  await setOnline(false)
  await page.getByRole('button', { name: 'Erfassen' }).click()
  const dialog = page.locator('ion-modal.show-modal')
  await dialog.locator('ion-textarea textarea').fill('Kein Empfang.')
  await dialog.locator('ion-button', { hasText: 'Posten' }).click()

  const queued = page.locator('.feed__queued')
  await expect(queued).toContainText('Wartet auf Netz')
  await expect(queued).toContainText('Kein Empfang.')
  expect(writes).toHaveLength(0)

  await setOnline(true)
  await expect(queued).toHaveCount(0)
  expect(writes.filter((w) => w.table === 'posts' && w.method === 'POST')).toHaveLength(1)
})
