import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'

import { isNativeApp } from './platform'

/**
 * Dauerhafter Speicher für den Ausgang (Beiträge und Reisen, die noch hochgeladen werden müssen).
 *
 * - iOS-App: Dateien im App-Ordner «Library». localStorage und IndexedDB darf iOS bei Platzmangel räumen
 *   (Capacitor-Doku «Data Storage») – für noch nicht gepostete Beiträge wäre das ein Datenverlust.
 * - Browser/PWA: eigene IndexedDB.
 *
 * Pro Eintrag ein JSON-Dokument und beliebig viele Dateien. Zuerst die Dateien, zuletzt das Dokument schreiben:
 * so gibt es nie ein Dokument, dessen Dateien fehlen.
 */
export interface DurableStore {
  list: () => Promise<unknown[]>
  put: (id: string, doc: unknown) => Promise<void>
  putFile: (id: string, name: string, blob: Blob) => Promise<void>
  getFile: (id: string, name: string, type: string) => Promise<Blob | null>
  remove: (id: string) => Promise<void>
}

// ---------------------------------------------------------------------------
// iOS-App: Dateisystem
// ---------------------------------------------------------------------------

const DIR = 'outbox'
const directory = Directory.Library

export const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
    r.onerror = () => reject(r.error ?? new Error('Datei konnte nicht gelesen werden.'))
    r.readAsDataURL(blob)
  })

const fromBase64 = (data: string, type: string) => {
  const bin = atob(data)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type })
}

/** Doppelpunkte u. Ä. gehören nicht in Dateinamen. */
const folder = (id: string) => `${DIR}/${id.replace(/[^\w-]/g, '_')}`

const readDoc = async (path: string): Promise<unknown> => {
  const { data } = await Filesystem.readFile({ path, directory, encoding: Encoding.UTF8 })
  return JSON.parse(data as string)
}

const fileStore: DurableStore = {
  list: async () => {
    const entries = await Filesystem.readdir({ path: DIR, directory })
      .then((r) => r.files)
      .catch(() => [])
    const docs = await Promise.all(
      entries
        .filter((f) => f.type === 'directory')
        // wurde die App mitten im Schreiben beendet, ist das neue Dokument evtl. unvollständig: dann das vorherige
        .map((f) => readDoc(`${DIR}/${f.name}/item.json`).catch(() => readDoc(`${DIR}/${f.name}/item.prev.json`)).catch(() => null)),
    )
    return docs.filter((d) => d !== null)
  },
  put: async (id, doc) => {
    const base = folder(id)
    // bisherigen Stand behalten, bis der neue geschrieben ist
    await Filesystem.copy({ from: `${base}/item.json`, to: `${base}/item.prev.json`, directory, toDirectory: directory }).catch(() => undefined)
    await Filesystem.writeFile({ path: `${base}/item.json`, data: JSON.stringify(doc), directory, encoding: Encoding.UTF8, recursive: true })
  },
  putFile: async (id, name, blob) => {
    await Filesystem.writeFile({ path: `${folder(id)}/${name}`, data: await toBase64(blob), directory, recursive: true })
  },
  getFile: async (id, name, type) => {
    try {
      const { data } = await Filesystem.readFile({ path: `${folder(id)}/${name}`, directory })
      return typeof data === 'string' ? fromBase64(data, type) : data
    } catch {
      return null
    }
  },
  remove: async (id) => {
    await Filesystem.rmdir({ path: folder(id), directory, recursive: true }).catch(() => undefined)
  },
}

// ---------------------------------------------------------------------------
// Browser: IndexedDB
// ---------------------------------------------------------------------------

let dbPromise: Promise<IDBDatabase> | null = null
const db = () => {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('Dieser Browser kann nichts zum späteren Hochladen speichern.'))
    const req = indexedDB.open('littlefootnotes-outbox', 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('docs')
      req.result.createObjectStore('files')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Der Gerätespeicher ist nicht verfügbar.'))
  }).catch((e) => {
    dbPromise = null
    throw e
  })
  return dbPromise
}

const tx = async <T,>(mode: IDBTransactionMode, fn: (docs: IDBObjectStore, files: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> => {
  const d = await db()
  return new Promise((resolve, reject) => {
    const t = d.transaction(['docs', 'files'], mode)
    const req = fn(t.objectStore('docs'), t.objectStore('files'))
    t.oncomplete = () => resolve(req ? req.result : undefined)
    const err = () =>
      reject(
        t.error?.name === 'QuotaExceededError'
          ? new Error('Auf dem Gerät ist zu wenig Platz für diesen Beitrag.')
          : (t.error ?? new Error('Der Beitrag konnte nicht gespeichert werden.')),
      )
    t.onerror = err
    t.onabort = err
  })
}

const idbStore: DurableStore = {
  list: async () => (await tx('readonly', (docs) => docs.getAll())) ?? [],
  put: async (id, doc) => {
    await tx('readwrite', (docs) => docs.put(doc, id))
    void navigator.storage?.persist?.().catch(() => undefined)
  },
  putFile: async (id, name, blob) => {
    await tx('readwrite', (_docs, files) => files.put(blob, `${id}/${name}`))
  },
  getFile: async (id, name) => ((await tx('readonly', (_docs, files) => files.get(`${id}/${name}`))) as Blob | undefined) ?? null,
  remove: async (id) => {
    await tx('readwrite', (docs, files) => {
      docs.delete(id)
      files.delete(IDBKeyRange.bound(`${id}/`, `${id}/\uffff`))
    })
  },
}

export const durableStore = (): DurableStore => (isNativeApp() ? fileStore : idbStore)
