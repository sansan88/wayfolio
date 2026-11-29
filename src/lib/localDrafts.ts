import type { Place, Position } from './location'

/**
 * Entwürfe auf dem Gerät (IndexedDB). Anders als localStorage (nur Text, ~5 MB) speichert IndexedDB Fotos und
 * Videos direkt als Blob und hat Platz für mehrere hundert MB – so lassen sich Beiträge ohne Netz sichern und
 * später posten. Die Entwürfe verlassen das Gerät nicht.
 */
export interface LocalDraft {
  id: string
  tripId: string
  title: string
  text: string
  links: string[]
  /** ISO-Zeitpunkt; null = beim Posten «jetzt» bzw. Aufnahmezeit der Fotos */
  at: string | null
  /** ausdrücklich gewählter Ort */
  location: { position: Position; place: Place } | null
  /** Ort aus GPS oder Foto beim Erfassen */
  autoLocation: { position: Position; place: Place } | null
  recap: boolean
  files: { name: string; type: string; lastModified: number; blob: Blob }[]
  createdAt: string
  updatedAt: string
}

const DB = 'littlefootnotes'
const STORE = 'drafts'

let dbPromise: Promise<IDBDatabase> | null = null
const db = () => {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('Dieser Browser kann keine Entwürfe speichern.'))
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(STORE, { keyPath: 'id' })
      store.createIndex('tripId', 'tripId')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Entwürfe sind auf diesem Gerät nicht verfügbar.'))
  }).catch((e) => {
    dbPromise = null
    throw e
  })
  return dbPromise
}

const run = async <T,>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const d = await db()
  return new Promise<T>((resolve, reject) => {
    const tx = d.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(req.result)
    tx.onerror = () => reject(tx.error ?? req.error)
    tx.onabort = () =>
      reject(
        tx.error?.name === 'QuotaExceededError'
          ? new Error('Auf dem Gerät ist zu wenig Platz für diesen Entwurf.')
          : (tx.error ?? new Error('Entwurf konnte nicht gespeichert werden.')),
      )
  })
}

/** Entwürfe einer Reise, neueste zuerst. */
export const listDrafts = async (tripId: string): Promise<LocalDraft[]> => {
  try {
    const all = await run<LocalDraft[]>('readonly', (s) => s.index('tripId').getAll(tripId))
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  } catch {
    return []
  }
}

/** Entwurf anlegen oder überschreiben (gleiche id). */
export const saveDraft = async (draft: Omit<LocalDraft, 'createdAt' | 'updatedAt' | 'files'> & { createdAt?: string }, files: File[]) => {
  const now = new Date().toISOString()
  const record: LocalDraft = {
    ...draft,
    files: files.map((f) => ({ name: f.name, type: f.type, lastModified: f.lastModified, blob: f })),
    createdAt: draft.createdAt ?? now,
    updatedAt: now,
  }
  await run('readwrite', (s) => s.put(record))
  // Safari löscht Website-Daten sonst nach einigen Tagen ohne Besuch: um dauerhafte Speicherung bitten
  void navigator.storage?.persist?.().catch(() => undefined)
  return record
}

export const deleteDraft = async (id: string) => {
  await run('readwrite', (s) => s.delete(id))
}

export const draftFiles = (d: LocalDraft): File[] =>
  d.files.map((f) => new File([f.blob], f.name, { type: f.type, lastModified: f.lastModified }))

/** Kurzbeschreibung für Listen: Titel oder Textanfang. */
export const draftLabel = (d: LocalDraft) =>
  d.title.trim() || d.text.trim().split('\n')[0].slice(0, 60) || d.location?.place.name || d.autoLocation?.place.name || 'Ohne Text'

export const draftSize = (d: LocalDraft) => d.files.reduce((sum, f) => sum + f.blob.size, 0)
