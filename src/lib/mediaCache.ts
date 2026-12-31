import { useEffect, useState } from 'react'

import { isNativeApp } from './platform'

/**
 * Bild-Speicher der iOS-App. Im Browser übernimmt das der Service Worker (vite.config.ts, `wayfolio-media-v2`);
 * den gibt es unter capacitor:// nicht. Ohne eigenen Speicher wären Fotos offline weg, und jede neu signierte
 * Adresse (stündlich) würde alle Bilder erneut laden. Schlüssel ist der Pfad ohne das wechselnde Token.
 *
 * Bewusst in IndexedDB: Diese Kopien darf iOS bei Platzmangel räumen, sie lassen sich wieder laden.
 */
const MAX_ENTRIES = 1200
const MAX_BYTES = 350 * 1024 * 1024

interface Entry {
  blob: Blob
  at: number
}

const cacheKey = (url: string): string | null => {
  if (!url.includes('/storage/v1/object/sign/')) return null
  try {
    return new URL(url).pathname
  } catch {
    return null
  }
}

let dbPromise: Promise<IDBDatabase> | null = null
const db = () =>
  (dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('littlefootnotes-media', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('images')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }).catch((e) => {
    dbPromise = null
    throw e
  }))

const request = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const d = await db()
  return new Promise((resolve, reject) => {
    const r = fn(d.transaction('images', mode).objectStore('images'))
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}

/** Älteste Bilder entfernen, sobald es zu viele werden. */
const prune = async () => {
  const d = await db()
  const all: { key: IDBValidKey; at: number; size: number }[] = []
  await new Promise<void>((resolve, reject) => {
    const r = d.transaction('images').objectStore('images').openCursor()
    r.onsuccess = () => {
      const c = r.result
      if (!c) return resolve()
      const v = c.value as Entry
      all.push({ key: c.key, at: v.at, size: v.blob.size })
      c.continue()
    }
    r.onerror = () => reject(r.error)
  })
  let bytes = all.reduce((n, x) => n + x.size, 0)
  let count = all.length
  for (const x of all.sort((a, b) => a.at - b.at)) {
    if (count <= MAX_ENTRIES && bytes <= MAX_BYTES) break
    await request('readwrite', (s) => s.delete(x.key))
    count--
    bytes -= x.size
  }
}

// höchstens sechs Bilder gleichzeitig laden
let running = 0
const waiting: (() => void)[] = []
const slot = async <T,>(fn: () => Promise<T>): Promise<T> => {
  if (running >= 6) await new Promise<void>((r) => waiting.push(r))
  running++
  try {
    return await fn()
  } finally {
    running--
    waiting.shift()?.()
  }
}

let stored = 0
const load = async (key: string, url: string): Promise<Blob | null> => {
  const hit = (await request('readonly', (s) => s.get(key)).catch(() => undefined)) as Entry | undefined
  if (hit) return hit.blob
  return slot(async () => {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' })
    if (res.status !== 200) return null
    const blob = await res.blob()
    if (!blob.type.startsWith('image/')) return null
    await request('readwrite', (s) => s.put({ blob, at: Date.now() } satisfies Entry, key)).catch(() => undefined)
    if (++stored % 50 === 0) void prune().catch(() => undefined)
    return blob
  })
}

/** Offene Blob-Adressen je Bild; freigegeben, sobald keine Ansicht sie mehr braucht. */
const open = new Map<string, { url: Promise<string | null>; refs: number }>()

const acquire = (key: string, url: string) => {
  let e = open.get(key)
  if (!e) {
    e = {
      refs: 0,
      url: load(key, url)
        .then((b) => (b ? URL.createObjectURL(b) : null))
        .catch(() => null),
    }
    open.set(key, e)
  }
  e.refs++
  return e.url
}

const release = (key: string) => {
  const e = open.get(key)
  if (!e || --e.refs > 0) return
  // kurz behalten: beim Scrollen baut der Feed Karten laufend ab und wieder auf
  window.setTimeout(() => {
    if (e.refs > 0 || open.get(key) !== e) return
    open.delete(key)
    void e.url.then((u) => u && URL.revokeObjectURL(u))
  }, 5000)
}

/** Einmalige Abfrage (Karte, Nachrüsten): Blob-Adresse aus dem Speicher, sonst die ursprüngliche Adresse. */
export const cachedSrc = async (url: string): Promise<string> => {
  const key = isNativeApp() ? cacheKey(url) : null
  if (!key) return url
  return (await acquire(key, url)) ?? url
}

/** Adresse für <img>: im Browser unverändert, in der iOS-App aus dem Bild-Speicher. `null` = noch nicht bereit. */
export const useCachedSrc = (url: string | null | undefined, enabled = true): string | null => {
  const key = url && isNativeApp() ? cacheKey(url) : null
  const [src, setSrc] = useState<{ key: string; url: string | null } | null>(null)
  useEffect(() => {
    if (!key || !url || !enabled) return
    let alive = true
    void acquire(key, url).then((u) => alive && setSrc({ key, url: u }))
    return () => {
      alive = false
      release(key)
    }
    // die Adresse wechselt stündlich (neues Token), das Bild nicht
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled])
  if (!key) return url ?? null
  if (src?.key !== key) return null
  // nicht im Speicher und nicht ladbar: die aktuelle Original-Adresse, dann greift die übliche Fehlerbehandlung
  return src.url ?? url ?? null
}

/** Alle gespeicherten Bilder entfernen (Konto gelöscht). */
export const clearMediaCache = async () => {
  if (isNativeApp()) await request('readwrite', (s) => s.clear())
}
