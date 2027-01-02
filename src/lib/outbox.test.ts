import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { NewPostInput } from './outbox'

interface Write { op: 'insert' | 'update'; table: string; row: Record<string, unknown> | Record<string, unknown>[] }

/** Nachgestellter Server und Gerätespeicher; überleben einen «Neustart» der App (resetModules). */
const h = vi.hoisted(() => ({
  online: true,
  writes: [] as Write[],
  rows: new Set<string>(),
  uploads: [] as string[],
  docs: new Map<string, unknown>(),
  files: new Map<string, Blob>(),
  /** liefert einen Fehler, um einen Schritt scheitern zu lassen */
  fail: (_w: Write): Error | null => null,
  failUpload: (): Error | null => null,
}))

vi.mock('@capacitor/app', () => ({ App: { addListener: vi.fn() } }))
vi.mock('./platform', () => ({ isNativeApp: () => true }))
vi.mock('./offline', () => ({ isOnline: () => h.online, onOnlineChange: vi.fn(), setLocalTrips: vi.fn(), isNetworkError: (e: unknown) => /fetch/i.test((e as Error).message) }))
vi.mock('./location', () => ({ reverseGeocode: async () => ({ name: 'Wellington', countryCode: 'NZ' }), toWkt: () => 'POINT(1 1)' }))
vi.mock('./route', () => ({ loadRoute: async () => [] }))
vi.mock('./updates', () => ({
  SAME_PLACE_HOURS: 12,
  SAME_PLACE_KM: 1,
  linkBlocks: async (l: string[]) => l.map((url) => ({ url, text: null })),
  prepareMedia: async (f: File) => ({ full: f, thumb: f, feed: null, ext: 'jpg', contentType: 'image/jpeg', meta: { takenAt: null, position: null } }),
}))
vi.mock('./uploadProgress', () => ({
  formatBytes: String,
  uploadWithProgress: async (path: string) => {
    const e = h.failUpload()
    if (e) throw e
    if (h.uploads.includes(path)) throw new Error('The resource already exists')
    h.uploads.push(path)
  },
}))
vi.mock('./durableStore', () => ({
  durableStore: () => ({
    put: async (id: string, doc: unknown) => void h.docs.set(id, structuredClone(doc)),
    list: async () => [...h.docs.values()].map((d) => structuredClone(d)),
    remove: async (id: string) => void h.docs.delete(id),
    putFile: async (id: string, name: string, blob: Blob) => void h.files.set(`${id}/${name}`, blob),
    getFile: async (id: string, name: string) => h.files.get(`${id}/${name}`) ?? null,
  }),
}))
vi.mock('./supabase', () => {
  const write = (w: Write) => {
    const e = h.fail(w)
    if (e) return { error: { message: e.message } }
    if (w.op === 'insert') {
      // wie Postgres: gleiche ID nochmals → 23505
      const keys = (Array.isArray(w.row) ? w.row : [w.row]).map((r) => `${w.table}:${r.id ?? `${r.post_id}/${r.position}`}`)
      if (keys.some((k) => h.rows.has(k))) return { error: { code: '23505', message: 'duplicate key' } }
      keys.forEach((k) => h.rows.add(k))
    }
    h.writes.push(w)
    return { error: null, data: [{ id: 'x' }] }
  }
  return {
    supabase: {
      auth: { getSession: async () => ({ data: { session: { user: { id: 'mia' } } } }), onAuthStateChange: vi.fn() },
      from: (table: string) => ({
        insert: async (row: Write['row']) => write({ op: 'insert', table, row }),
        update: (row: Record<string, unknown>) => ({
          eq: () => {
            const run = () => Promise.resolve(write({ op: 'update', table, row }))
            // oxlint-disable-next-line unicorn/no-thenable -- wie die Abfragen von supabase-js
            return { select: run, then: (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) => run().then(ok, no) }
          },
        }),
      }),
    },
  }
})

/** App (neu) starten: Speicher im Arbeitsspeicher ist weg, das Gerät behält seinen. */
const start = () => { vi.resetModules(); return import('./outbox') }
const input = (over: Partial<NewPostInput> = {}): NewPostInput => ({
  tripId: 'reise', userId: 'mia', title: '', text: 'Hallo', links: [], recap: false, files: [], at: new Date('2026-11-24T10:00:00Z'), location: null, autoLocation: null, ...over,
})
const file = () => new File(['foto'], 'a.jpg', { type: 'image/jpeg' })
const tables = () => h.writes.map((w) => `${w.op} ${w.table}`)

beforeEach(() => {
  Object.assign(h, { online: true, writes: [], rows: new Set(), uploads: [], docs: new Map(), files: new Map(), fail: () => null, failUpload: () => null })
  vi.stubGlobal('crypto', { ...crypto, randomUUID: () => `id-${Math.random().toString(36).slice(2)}` })
})

describe('Ausgang (UC-024, NFR-025)', () => {
  it('veröffentlicht erst ganz am Schluss', async () => {
    const o = await start()
    await o.queuePost(input({ files: [file()] }))
    await o.flushOutbox()
    expect(tables()).toEqual(['insert media', 'insert posts', 'insert post_blocks', 'update posts'])
    expect(h.writes[1].row).toMatchObject({ published_at: null })
    expect(h.writes[3].row).toEqual({ published_at: '2026-11-24T10:00:00.000Z' })
    expect(h.docs.size).toBe(0)
  })

  it('behält den Beitrag ohne Netz und sendet ihn nach einem Neustart', async () => {
    h.online = false
    await (await start()).queuePost(input({ files: [file()] }))
    expect(h.writes).toEqual([])
    expect(h.docs.size).toBe(1)

    const again = await start()
    h.online = true
    await again.flushOutbox()
    expect(tables().at(-1)).toBe('update posts')
    expect(h.docs.size).toBe(0)
  })

  it.each(['media', 'posts', 'post_blocks', 'publish'])('legt nach einem Abbruch bei «%s» nichts doppelt an', async (step) => {
    const hit = (w: Write) => (step === 'publish' ? w.op === 'update' : w.op === 'insert' && w.table === step)
    h.fail = (w) => (hit(w) ? new TypeError('Failed to fetch') : null)
    const first = await start()
    await first.queuePost(input({ files: [file(), file()] }))
    await first.flushOutbox()
    expect(h.docs.size).toBe(1)
    expect(h.writes.some((w) => w.op === 'update')).toBe(false)

    h.fail = () => null
    await (await start()).flushOutbox()
    const count = (t: string) => tables().filter((x) => x === t).length
    expect([count('insert media'), count('insert posts'), count('insert post_blocks'), count('update posts')]).toEqual([2, 1, 1, 1])
    expect(new Set(h.uploads).size).toBe(h.uploads.length)
    expect(h.docs.size).toBe(0)
  })

  it('zeigt eine Ablehnung des Servers am Beitrag, statt ihn zu verlieren', async () => {
    h.fail = (w) => (w.table === 'posts' ? new Error('keine Berechtigung') : null)
    const o = await start()
    await o.queuePost(input())
    await o.flushOutbox()
    expect([...h.docs.values()][0]).toMatchObject({ text: 'Hallo', error: expect.stringContaining('keine Berechtigung') })
  })

  it('sendet eine neue Reise vor ihren Beiträgen', async () => {
    h.online = false
    const o = await start()
    await o.queueTrip('trip', 'neu', 'mia', { title: 'Neue Reise' })
    await o.queuePost(input({ tripId: 'neu' }))
    h.online = true
    await o.flushOutbox()
    expect(tables()[0]).toBe('insert trips')
    expect(tables()).toContain('insert posts')
  })

  it('sendet nichts von einem anderen Konto', async () => {
    const o = await start()
    await o.queuePost(input({ userId: 'jonas' }))
    await o.flushOutbox()
    expect(h.writes).toEqual([])
    expect(h.docs.size).toBe(1)
  })
})
