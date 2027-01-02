import { beforeEach, describe, expect, it, vi } from 'vitest'

import { cachedLoad } from './offline'

const online = (value: boolean) => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value)

describe('cachedLoad', () => {
  beforeEach(() => localStorage.clear())

  it('zeigt ohne Netz den zuletzt geladenen Stand', async () => {
    online(true)
    await cachedLoad('x', async () => ['alt'])
    online(false)
    const load = vi.fn()
    expect(await cachedLoad('x', load)).toEqual(['alt'])
    expect(load).not.toHaveBeenCalled()
  })
  it('weicht auch bei einem Netzfehler auf die Kopie aus', async () => {
    online(true)
    await cachedLoad('x', async () => 1)
    expect(await cachedLoad('x', async () => { throw new TypeError('Failed to fetch') })).toBe(1)
  })
  it('verschweigt andere Fehler nicht, z. B. einen gesperrten Link', async () => {
    online(true)
    await cachedLoad('x', async () => 1)
    await expect(cachedLoad('x', async () => { throw new Error('Link gesperrt') })).rejects.toThrow('Link gesperrt')
  })
  it('erklärt, wenn ohne Netz nichts gespeichert ist', async () => {
    online(false)
    await expect(cachedLoad('leer', async () => { throw new TypeError('Failed to fetch') })).rejects.toThrow('Keine Verbindung')
  })
})
