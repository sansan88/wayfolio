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
/** Dateien getrennt vom Text: so schreibt die automatische Sicherung nur die kleinen Textdaten neu. */
const FILES = 'draftFiles'

type StoredFile = LocalDraft['files'][number]
interface FilesRecord {
  id: string
  files: StoredFile[]
}

let dbPromise: Promise<IDBDatabase> | null = null
const db = () => {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('Dieser Browser kann keine Entwürfe speichern.'))
    const req = indexedDB.open(DB, 2)
    req.onupgradeneeded = () => {
      const d = req.result
      if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id' }).createIndex('tripId', 'tripId')
      // Version 2: Dateien in einem eigenen Store. Ältere Entwürfe tragen ihre Dateien weiter im Datensatz.
      if (!d.objectStoreNames.contains(FILES)) d.createObjectStore(FILES, { keyPath: 'id' })
    }
    req.onsuccess = () => {
      // eine neuere App-Version in einem anderen Tab darf die Datenbank anheben
      req.result.onversionchange = () => {
        req.result.close()
        dbPromise = null
      }
      resolve(req.result)
    }
    req.onerror = () => reject(req.error ?? new Error('Entwürfe sind auf diesem Gerät nicht verfügbar.'))
  }).catch((e) => {
    dbPromise = null
    throw e
  })
  return dbPromise
}

/** Eine Transaktion über beide Stores; das Ergebnis liefert `fn` über die zurückgegebene Funktion. */
const run = async <T,>(mode: IDBTransactionMode, fn: (drafts: IDBObjectStore, files: IDBObjectStore) => () => T): Promise<T> => {
  const d = await db()
  return new Promise<T>((resolve, reject) => {
    const tx = d.transaction([STORE, FILES], mode)
    const result = fn(tx.objectStore(STORE), tx.objectStore(FILES))
    tx.oncomplete = () => resolve(result())
    tx.onerror = () => reject(tx.error ?? new Error('Entwurf konnte nicht gespeichert werden.'))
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
    const all = await run('readonly', (drafts, files) => {
      const d = drafts.index('tripId').getAll(tripId) as IDBRequest<LocalDraft[]>
      const f = files.getAll() as IDBRequest<FilesRecord[]>
      return () => {
        const byId = new Map(f.result.map((r) => [r.id, r.files]))
        // eigener Store zuerst; ältere Entwürfe haben die Dateien noch im Datensatz
        return d.result.map((x) => ({ ...x, files: byId.get(x.id) ?? x.files ?? [] }))
      }
    })
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  } catch {
    return []
  }
}

/**
 * Entwurf anlegen oder überschreiben (gleiche id). Mit `files: null` bleiben die gesicherten Dateien, wie sie
 * sind – nur Text, Ort und Zeit werden neu geschrieben (automatische Sicherung).
 */
export const saveDraft = async (
  draft: Omit<LocalDraft, 'createdAt' | 'updatedAt' | 'files'> & { createdAt?: string },
  files: File[] | null,
) => {
  const now = new Date().toISOString()
  const stored: StoredFile[] | null = files && files.map((f) => ({ name: f.name, type: f.type, lastModified: f.lastModified, blob: f }))
  const record: LocalDraft = { ...draft, files: [], createdAt: draft.createdAt ?? now, updatedAt: now }
  await run('readwrite', (drafts, fileStore) => {
    if (stored) {
      drafts.put(record)
      fileStore.put({ id: record.id, files: stored } satisfies FilesRecord)
    } else {
      // älterer Entwurf mit Dateien im Datensatz: diese zuerst in den eigenen Store umziehen
      const old = drafts.get(record.id) as IDBRequest<LocalDraft | undefined>
      old.onsuccess = () => {
        if (old.result?.files?.length) fileStore.put({ id: record.id, files: old.result.files } satisfies FilesRecord)
        drafts.put(record)
      }
    }
    return () => undefined
  })
  // Safari löscht Website-Daten sonst nach einigen Tagen ohne Besuch: um dauerhafte Speicherung bitten
  void navigator.storage?.persist?.().catch(() => undefined)
  return record
}

/** Einen Entwurf genau so zurückschreiben, wie er war (Änderungen verwerfen nach automatischer Sicherung). */
export const restoreDraft = async (original: LocalDraft) => {
  await run('readwrite', (drafts, fileStore) => {
    drafts.put({ ...original, files: [] })
    fileStore.put({ id: original.id, files: original.files } satisfies FilesRecord)
    return () => undefined
  })
}

export const deleteDraft = async (id: string) => {
  await run('readwrite', (drafts, fileStore) => {
    drafts.delete(id)
    fileStore.delete(id)
    return () => undefined
  })
}

export const draftFiles = (d: LocalDraft): File[] =>
  d.files.map((f) => new File([f.blob], f.name, { type: f.type, lastModified: f.lastModified }))

/** Kurzbeschreibung für Listen: Titel oder Textanfang. */
export const draftLabel = (d: LocalDraft) =>
  d.title.trim() || d.text.trim().split('\n')[0].slice(0, 60) || d.location?.place.name || d.autoLocation?.place.name || 'Ohne Text'

export const draftSize = (d: LocalDraft) => d.files.reduce((sum, f) => sum + f.blob.size, 0)
