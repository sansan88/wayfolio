import { expect, it } from 'vitest'

import { toLocalUrl } from './deepLinks'

it('öffnet die eigene Adresse in der App, samt Parametern (NFR-031)', () => {
  expect(toLocalUrl('https://littlefootnotes.app/auth/confirm?token_hash=x#y')).toBe(`${location.origin}/auth/confirm?token_hash=x#y`)
})

it.each(['https://boese.example/auth/confirm', 'http://littlefootnotes.app/auth/confirm', 'https://littlefootnotes.app.boese.example/', 'kein link'])(
  'lehnt fremde Adressen ab: %s',
  (url) => expect(toLocalUrl(url)).toBeNull(),
)
