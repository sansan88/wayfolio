import { App } from '@capacitor/app'
import { useSyncExternalStore } from 'react'

import { durableStore } from './durableStore'
import { distanceKm } from './geo'
import { reverseGeocode, toWkt, type Place, type Position } from './location'
import { isNetworkError, isOnline, onOnlineChange, setLocalTrips } from './offline'
import { isNativeApp } from './platform'
import { loadRoute } from './route'
import { supabase } from './supabase'
import type { TripDetails } from './trip'
import { linkBlocks, prepareMedia, SAME_PLACE_HOURS, SAME_PLACE_KM, type MediaKind } from './updates'
import { formatBytes, uploadWithProgress, type PostProgress, type ProgressFn } from './uploadProgress'

/**
 * Ausgang: Neue Beiträge und Änderungen an Reisen landen zuerst hier auf dem Gerät und werden dann hochgeladen –
 * sofort, wenn Netz da ist, sonst sobald die Verbindung zurückkommt.
 *
 * Damit ein Abbruch mitten im Hochladen (Funkloch, App geschlossen) nichts doppelt anlegt, bekommt alles seine ID
 * schon beim Erfassen. Jeder Schritt darf beliebig oft laufen: «gibt es schon» gilt als erledigt. Der Beitrag wird
 * erst ganz am Schluss veröffentlicht – Follower sehen nie einen halben.
 */

interface QueuedFile {
  mediaId: string
  kind: 'photo' | 'audio'
  type: string
  size: number
  /** Dateinamen im Gerätespeicher und Ziele im Bucket */
  full: { name: string; path: string }
  thumb: { name: string; path: string } | null
  feed: { name: string; path: string } | null
  takenAt: string | null
  position: Position | null
  uploaded: boolean
}

interface Base {
  id: string
  userId: string
  tripId: string
  createdAt: string
  /** letzter Fehler, der sich nicht mit «kein Netz» erklären lässt */
  error: string | null
}

export interface QueuedPost extends Base {
  op: 'post'
  title: string
  text: string
  links: string[]
  recap: boolean
  at: string
  position: Position | null
  place: Place | null
  /** Ort ausdrücklich gewählt (beim Zurücklegen in die Entwürfe wichtig) */
  manualPlace: boolean
  files: QueuedFile[]
  checkinId: string
  checkinDone: boolean
  /** Routenpunkt für diesen Beitrag neu angelegt (nicht ein bestehender in der Nähe) */
  ownCheckin: boolean
  /** schon etwas auf dem Server angelegt (beim Verwerfen aufräumen) */
  started: boolean
}

export interface QueuedTrip extends Base {
  /** `trip`: neue Reise, `trip-update`: geänderte Angaben einer bestehenden */
  op: 'trip' | 'trip-update'
  details: Partial<TripDetails>
}

export type QueuedItem = QueuedPost | QueuedTrip

// ---------------------------------------------------------------------------
// Zustand
// ---------------------------------------------------------------------------

interface OutboxState {
  items: QueuedItem[]
  /** gerade in Arbeit */
  activeId: string | null
  progress: PostProgress | null
}

let state: OutboxState = { items: [], activeId: null, progress: null }
const listeners = new Set<() => void>()
const sentListeners = new Set<(item: QueuedItem) => void>()

const setState = (patch: Partial<OutboxState>) => {
  state = { ...state, ...patch }
  if (patch.items) setLocalTrips(state.items.filter((i) => i.op === 'trip').map((i) => i.tripId))
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const useOutbox = () => useSyncExternalStore(subscribe, () => state)

/** Wird aufgerufen, sobald ein Eintrag auf dem Server ist – bevor er aus dem Ausgang verschwindet. */
export const onSent = (l: (item: QueuedItem) => void) => {
  sentListeners.add(l)
  return () => {
    sentListeners.delete(l)
  }
}

/** Einträge, für die der Gerätespeicher nicht verfügbar ist (z. B. privater Modus): nur im Arbeitsspeicher. */
const memoryFiles = new Map<string, Blob>()
const volatile = new Set<string>()

/** Schreiben und Löschen strikt nacheinander – sonst könnte ein spätes Sichern einen gelöschten Eintrag wiederbeleben. */
let io: Promise<unknown> = Promise.resolve()
const serial = <T,>(fn: () => Promise<T>): Promise<T> => {
  const job = io.then(fn, fn)
  io = job.catch(() => undefined)
  return job
}

const persist = (item: QueuedItem) =>
  serial(async () => {
    if (!volatile.has(item.id)) await durableStore().put(item.id, item)
  })

/** Eintrag ändern und sichern. Ein inzwischen entfernter Eintrag wird nicht wieder angelegt. */
const update = async <T extends QueuedItem>(id: string, patch: Partial<T>): Promise<void> => {
  const cur = state.items.find((i) => i.id === id)
  if (!cur) return
  const next = { ...cur, ...patch } as QueuedItem
  setState({ items: state.items.map((i) => (i.id === id ? next : i)) })
  await persist(next)
}

const drop = async (id: string) => {
  setState({ items: state.items.filter((i) => i.id !== id) })
  volatile.delete(id)
  for (const k of memoryFiles.keys()) if (k.startsWith(`${id}/`)) memoryFiles.delete(k)
  await serial(() => durableStore().remove(id)).catch(() => undefined)
}

const readFile = async (id: string, f: { name: string }, type: string): Promise<Blob> => {
  const blob = memoryFiles.get(`${id}/${f.name}`) ?? (await durableStore().getFile(id, f.name, type))
  if (!blob) throw new Error('Eine Datei dieses Beitrags fehlt auf dem Gerät.')
  return blob
}

/** Vorschaubild eines wartenden Beitrags. */
export const queuedThumb = async (item: QueuedPost): Promise<Blob | null> => {
  const f = item.files.find((x) => x.thumb)
  return f?.thumb ? readFile(item.id, f.thumb, 'image/jpeg').catch(() => null) : null
}

let loaded: Promise<void> | null = null
const load = () =>
  (loaded ??= durableStore()
    .list()
    .then((docs) => {
      const known = new Set(state.items.map((i) => i.id))
      const stored = (docs as QueuedItem[]).filter((d) => d?.id && d.op && !known.has(d.id))
      setState({ items: [...stored, ...state.items].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) })
    })
    .catch(() => undefined))

// ---------------------------------------------------------------------------
// Beitrag aufnehmen
// ---------------------------------------------------------------------------

export interface NewPostInput {
  tripId: string
  userId: string
  title: string
  text: string
  links: string[]
  recap: boolean
  files: File[]
  /** null = Aufnahmezeit des ersten Fotos, sonst jetzt */
  at: Date | null
  /** im Dialog ausdrücklich gewählter Ort */
  location: { position: Position; place: Place } | null
  /** Ort aus GPS oder Foto */
  autoLocation: { position: Position; place: Place } | null
}

/** Beitrag samt verkleinerten Fotos auf dem Gerät ablegen und das Hochladen anstossen. */
export const queuePost = async (input: NewPostInput, onProgress?: ProgressFn): Promise<QueuedPost> => {
  await load()
  const id = crypto.randomUUID()
  const files: QueuedFile[] = []
  /** Speicher nicht verfügbar: mit Netz trotzdem posten, ohne Netz ehrlich abbrechen */
  const toMemory = (e: unknown) => {
    if (!isOnline()) throw e
    volatile.add(id)
  }
  const store = async (name: string, blob: Blob) => {
    if (!volatile.has(id)) {
      try {
        return await durableStore().putFile(id, name, blob)
      } catch (e) {
        toMemory(e)
      }
    }
    memoryFiles.set(`${id}/${name}`, blob)
  }

  try {
    for (const [i, file] of input.files.entries()) {
      const kind: Exclude<MediaKind, 'video'> = file.type.startsWith('audio') ? 'audio' : 'photo'
      onProgress?.({
        label: `${kind === 'audio' ? 'Sprachnachricht' : 'Foto'}${input.files.length > 1 ? ` ${i + 1} von ${input.files.length}` : ''} wird vorbereitet`,
        fraction: i / input.files.length,
      })
      const p = await prepareMedia(file, kind)
      const mediaId = crypto.randomUUID()
      const slot = async (suffix: string, ext: string, blob: Blob) => {
        const name = `${i}${suffix}.${ext}`
        await store(name, blob)
        return { name, path: `${input.tripId}/${crypto.randomUUID()}${suffix}.${ext}` }
      }
      files.push({
        mediaId,
        kind,
        type: p.contentType,
        size: p.full.size,
        full: await slot('', p.ext, p.full),
        thumb: p.thumb && (await slot('_thumb', 'jpg', p.thumb)),
        feed: p.feed && (await slot('_feed', 'jpg', p.feed)),
        takenAt: p.meta.takenAt?.toISOString() ?? null,
        position: p.meta.position,
        uploaded: false,
      })
    }

    // Zeitpunkt: gewählt > Aufnahmezeit des Fotos > jetzt (nicht erst beim Hochladen!)
    // Ort: gewählt > GPS des Fotos > GPS beim Erfassen
    const photo = files.find((f) => f.takenAt || f.position)
    const photoPlace = !input.location && photo?.position ? photo.position : null
    const now = new Date().toISOString()
    const item: QueuedPost = {
      op: 'post',
      id,
      userId: input.userId,
      tripId: input.tripId,
      title: input.title.trim(),
      text: input.text.trim(),
      links: input.links,
      recap: input.recap,
      at: input.at?.toISOString() ?? photo?.takenAt ?? now,
      position: input.location?.position ?? photoPlace ?? input.autoLocation?.position ?? null,
      // Ortsname zum Foto erst beim Hochladen suchen (braucht Netz)
      place: input.location?.place ?? (photoPlace ? null : (input.autoLocation?.place ?? null)),
      manualPlace: !!input.location,
      files,
      checkinId: crypto.randomUUID(),
      checkinDone: false,
      ownCheckin: false,
      started: false,
      createdAt: now,
      error: null,
    }
    try {
      await persist(item)
    } catch (e) {
      // Dateien liegen im Gerätespeicher, der Eintrag selbst liess sich nicht sichern: beim Senden dort lesen
      toMemory(e)
    }
    setState({ items: [...state.items, item] })
    void flushOutbox()
    return item
  } catch (e) {
    await drop(id)
    throw e
  }
}

// ---------------------------------------------------------------------------
// Reisen
// ---------------------------------------------------------------------------

const tripItemId = (tripId: string) => `trip-${tripId}`

/** Neue Reise bzw. Änderung vormerken. Mehrere Änderungen an derselben Reise werden zusammengefasst. */
export const queueTrip = async (op: QueuedTrip['op'], tripId: string, userId: string, details: Partial<TripDetails>) => {
  await load()
  const id = tripItemId(tripId)
  const cur = state.items.find((i): i is QueuedTrip => i.id === id && i.op !== 'post')
  if (cur) {
    await update<QueuedTrip>(id, { details: { ...cur.details, ...details }, error: null })
    return id
  }
  const item: QueuedTrip = { op, id, tripId, userId, details, createdAt: new Date().toISOString(), error: null }
  await persist(item)
  setState({ items: [...state.items, item] })
  return id
}

/**
 * Online auf das Ergebnis warten, damit Fehler sofort sichtbar sind. Kommt das Netz nicht in Gang, bleibt der
 * Eintrag im Ausgang. Liefert `false`, wenn er noch wartet.
 */
export const settle = async (id: string, maxMs = 8000): Promise<boolean> => {
  if (!isOnline()) return false
  await Promise.race([flushOutbox(), new Promise((r) => setTimeout(r, maxMs))])
  const left = state.items.find((i) => i.id === id)
  if (left?.error) {
    const message = left.error
    // warten schon Beiträge auf diese neue Reise, muss sie erreichbar bleiben (Auflösung unter «Reisen»)
    const needed = left.op === 'trip' && state.items.some((i) => i.op === 'post' && i.tripId === left.tripId)
    if (!needed) await drop(id)
    throw new Error(message)
  }
  return !left
}

// ---------------------------------------------------------------------------
// Hochladen
// ---------------------------------------------------------------------------

/** «Gibt es schon» = beim letzten Versuch bereits angelegt. */
const check = (error: { code?: string; message: string } | null, what: string) => {
  if (!error || error.code === '23505') return
  throw new Error(`${what}: ${error.message}`)
}

const uploadOnce = async (path: string, blob: Blob, type: string, onBytes?: Parameters<typeof uploadWithProgress>[3]) => {
  try {
    await uploadWithProgress(path, blob, type, onBytes)
  } catch (e) {
    if (!/already exists|duplicate/i.test((e as Error).message)) throw e
  }
}

/** Ohne Netz erfasste Orte tragen nur Koordinaten als Namen: jetzt nachschlagen. */
const isBareCoordinate = (name: string) => /^-?\d+\.\d{4}, -?\d+\.\d{4}$/.test(name)

const sendPost = async (item: QueuedPost) => {
  const { id, tripId, userId } = item
  const report = (label: string, fraction: number | null, detail?: string) => setState({ progress: { label, fraction, detail } })
  report('Wird vorbereitet', null)

  let place = item.place
  if (item.position && (!place || isBareCoordinate(place.name))) {
    place = await reverseGeocode(item.position)
    await update<QueuedPost>(id, { place })
  }
  if (!item.started) await update<QueuedPost>(id, { started: true })

  // Fotos und Audio nacheinander
  const n = item.files.length
  for (const [i, f] of item.files.entries()) {
    if (f.uploaded) continue
    const label = `${f.kind === 'audio' ? 'Sprachnachricht' : 'Foto'}${n > 1 ? ` ${i + 1} von ${n}` : ''} wird hochgeladen`
    report(label, (i / n) * 0.9)
    const variants: Record<string, string> = {}
    for (const key of ['thumb', 'feed'] as const) {
      const v = f[key]
      if (!v) continue
      await uploadOnce(v.path, await readFile(id, v, 'image/jpeg'), 'image/jpeg')
      variants[key] = v.path
    }
    await uploadOnce(f.full.path, await readFile(id, f.full, f.type), f.type, (done, total, speed) =>
      report(label, ((i + done / total) / n) * 0.9, `${formatBytes(done)} von ${formatBytes(total)}${speed ? ` · ${formatBytes(speed)}/s` : ''}`),
    )
    const at = f.position ?? item.position
    const { error } = await supabase.from('media').insert({
      id: f.mediaId,
      trip_id: tripId,
      uploaded_by: userId,
      kind: f.kind,
      storage_path: f.full.path,
      variants,
      taken_at: f.takenAt ?? item.at,
      taken_location: at ? toWkt(at) : null,
      taken_place: f.position ? (await reverseGeocode(f.position)).name : (place?.name ?? null),
    })
    check(error, 'Datei konnte nicht gespeichert werden')
    const cur = state.items.find((x): x is QueuedPost => x.id === id && x.op === 'post')
    if (cur) await update<QueuedPost>(id, { files: cur.files.map((x) => (x.mediaId === f.mediaId ? { ...x, uploaded: true } : x)) })
  }

  report('Beitrag wird gespeichert', n ? 0.95 : null)

  // Ort: bestehenden Routenpunkt in der Nähe verwenden oder einen neuen anlegen. Erst jetzt, nach den Dateien –
  // sonst stünde nach einem Abbruch ein Ort ohne Beitrag auf der Karte
  let checkinId: string | null = item.position ? item.checkinId : null
  if (item.position && !item.checkinDone) {
    const t = Date.parse(item.at)
    const near = (await loadRoute(tripId)).find(
      (p) => distanceKm(p, item.position!) < SAME_PLACE_KM && Math.abs(Date.parse(p.recorded_at) - t) < SAME_PLACE_HOURS * 3600_000,
    )
    // eigener Punkt vom letzten Versuch zählt nicht als fremder
    const own = !near || near.id === item.checkinId
    if (near && !own) checkinId = near.id
    else {
      const { error } = await supabase.from('checkins').insert({
        id: item.checkinId,
        trip_id: tripId,
        author_id: userId,
        location: toWkt(item.position),
        place_name: place?.name ?? null,
        country_code: place?.countryCode ?? null,
        recorded_at: item.at,
      })
      check(error, 'Standort konnte nicht gespeichert werden')
    }
    await update<QueuedPost>(id, { checkinId: checkinId!, checkinDone: true, ownCheckin: own })
  }

  // zuerst unveröffentlicht anlegen, dann die Inhalte, zuletzt veröffentlichen
  const { error: postError } = await supabase.from('posts').insert({
    id,
    trip_id: tripId,
    author_id: userId,
    kind: item.recap ? 'background' : 'feed',
    title: item.title || null,
    checkin_id: checkinId,
    published_at: null,
  })
  check(postError, 'Veröffentlichen fehlgeschlagen')
  const blocks = [
    ...(item.text ? [{ kind: 'text', text_content: item.text, media_id: null, url: null }] : []),
    ...item.files.map((f) => ({ kind: f.kind, text_content: null, media_id: f.mediaId, url: null })),
    ...(await linkBlocks(item.links)).map((b) => ({ kind: 'link', text_content: b.text ?? null, media_id: null, url: b.url ?? null })),
  ]
  if (blocks.length) {
    const { error } = await supabase.from('post_blocks').insert(blocks.map((b, position) => ({ ...b, post_id: id, position })))
    check(error, 'Inhalte konnten nicht gespeichert werden')
  }
  const { error } = await supabase.from('posts').update({ published_at: item.at }).eq('id', id)
  check(error, 'Veröffentlichen fehlgeschlagen')
}

const sendTrip = async (item: QueuedTrip) => {
  if (item.op === 'trip') {
    const { error } = await supabase.from('trips').insert({ id: item.tripId, owner_id: item.userId, ...item.details })
    check(error, 'Die Reise konnte nicht angelegt werden')
  } else {
    // ohne Zeile zurück: keine Berechtigung mehr oder gelöscht
    const { data, error } = await supabase.from('trips').update(item.details).eq('id', item.tripId).select('id')
    check(error, 'Die Reise konnte nicht gespeichert werden')
    if (!data?.length) throw new Error('Diese Reise gibt es nicht mehr oder du gehörst nicht mehr dazu.')
  }
}

/** Zwei offene Tabs teilen sich den Speicher: Es sendet immer nur einer, und jeder kennt den aktuellen Stand. */
const exclusive = async (fn: () => Promise<void>) => {
  if (isNativeApp() || !navigator.locks) return fn()
  await navigator.locks.request('littlefootnotes-outbox', async () => {
    const before = new Set(state.items.map((i) => i.id))
    const docs = (await durableStore()
      .list()
      .catch(() => null)) as QueuedItem[] | null
    if (docs) {
      const stored = new Map(docs.map((d) => [d.id, d]))
      // nur im Arbeitsspeicher, oder während des Lesens eben erst dazugekommen
      const mine = state.items.filter((i) => !stored.has(i.id) && (volatile.has(i.id) || !before.has(i.id)))
      const items = [...stored.values(), ...mine].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      setState({ items })
    }
    await fn()
  })
}

/** Kurzer Aussetzer trotz «online»: nach 5, 15 und 30 Sekunden nochmals, danach übernimmt der Minutentakt. */
const RETRY_MS = [5_000, 15_000, 30_000]
let retries = 0
const retrySoon = () => {
  const wait = RETRY_MS[retries++]
  if (wait) window.setTimeout(() => void flushOutbox(), wait)
}

const run = async () => {
  if (!isOnline() || !state.items.length) return
  const { data } = await supabase.auth.getSession()
  const userId = data.session?.user.id
  if (!userId) return // abgemeldet oder noch kein frisches Token: Einträge warten

  const tried = new Set<string>()
  for (;;) {
    const item = state.items.find(
      (i) =>
        i.userId === userId &&
        !tried.has(i.id) &&
        // Beiträge einer neuen Reise erst, wenn die Reise auf dem Server ist
        !(i.op === 'post' && state.items.some((x) => x.op === 'trip' && x.tripId === i.tripId)),
    )
    if (!item) return
    tried.add(item.id)
    setState({ activeId: item.id, progress: null })
    try {
      if (item.op === 'post') await sendPost(item)
      else await sendTrip(item)
      const now = state.items.find((i) => i.id === item.id)
      if (item.op !== 'post' && now && now.op !== 'post' && now.details !== item.details) {
        // während des Hochladens nochmals geändert: die neuen Angaben hinterherschicken
        await update<QueuedTrip>(item.id, { op: 'trip-update', error: null })
        tried.delete(item.id)
        continue
      }
      retries = 0
      sentListeners.forEach((l) => l(item))
      await drop(item.id)
    } catch (e) {
      if (isNetworkError(e)) {
        // kein Fehler, nur kein Netz: später weiter
        await update(item.id, { error: null }).catch(() => undefined)
        retrySoon()
        return
      }
      await update(item.id, { error: (e as Error).message }).catch(() => undefined)
    } finally {
      setState({ activeId: null, progress: null })
    }
  }
}

let flushing: Promise<void> | null = null
let again = false
/** Ausgang abarbeiten. Läuft schon ein Durchgang, folgt danach noch einer (für eben erst Hinzugefügtes). */
export const flushOutbox = (): Promise<void> => {
  if (flushing) {
    again = true
    return flushing
  }
  flushing = (async () => {
    do {
      again = false
      await load()
      if (state.items.length) await exclusive(run).catch(() => undefined)
    } while (again)
  })().finally(() => {
    flushing = null
  })
  return flushing
}

/** Einmal beim Start aufrufen: wartende Einträge laden und bei jeder Gelegenheit hochladen. */
export const initOutbox = () => {
  void load().then(flushOutbox)
  onOnlineChange((online) => {
    if (!online) return
    retries = 0
    void flushOutbox()
  })
  supabase.auth.onAuthStateChange((_event, session) => {
    // nicht im Callback selbst auf Supabase zugreifen (blockiert die Anmeldung)
    if (session) setTimeout(() => void flushOutbox(), 0)
  })
  if (isNativeApp()) void App.addListener('appStateChange', ({ isActive }) => isActive && void flushOutbox())
  else document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void flushOutbox())
  // schwankendes Netz: die Verbindung gilt als «online», der letzte Versuch scheiterte aber
  window.setInterval(() => {
    if (state.items.some((i) => !i.error)) void flushOutbox()
  }, 60_000)
}

// ---------------------------------------------------------------------------
// Wartende Beiträge verwerfen oder weiter bearbeiten
// ---------------------------------------------------------------------------

/** Dateien eines wartenden Beitrags (verkleinert), um ihn als Entwurf weiterzuschreiben. */
export const queuedFiles = async (item: QueuedPost): Promise<File[]> => {
  const out: File[] = []
  for (const f of item.files) out.push(new File([await readFile(item.id, f.full, f.type)], f.full.name, { type: f.type }))
  return out
}

/** Wartenden Beitrag entfernen; was schon auf dem Server liegt, ebenfalls. */
export const discardQueued = async (item: QueuedPost) => {
  if (state.activeId === item.id) throw new Error('Dieser Beitrag wird gerade hochgeladen.')
  const cur = state.items.find((i): i is QueuedPost => i.id === item.id && i.op === 'post')
  if (!cur) return
  if (cur.started) {
    if (!isOnline()) throw new Error('Ein Teil dieses Beitrags ist schon hochgeladen. Entfernen geht erst wieder mit Netz.')
    const { error } = await supabase.from('posts').delete().eq('id', cur.id)
    if (error) throw new Error(error.message)
    if (cur.ownCheckin) await supabase.from('checkins').delete().eq('id', cur.checkinId)
    const paths = cur.files.flatMap((f) => [f.full.path, f.thumb?.path, f.feed?.path]).filter(Boolean) as string[]
    if (paths.length) {
      await supabase.storage.from('media').remove(paths)
      await supabase.from('media').delete().in('id', cur.files.map((f) => f.mediaId))
    }
  }
  await drop(cur.id)
}

/** Vorgemerkte Reise bzw. Änderung verwerfen (nachdem der Server sie abgelehnt hat). */
export const discardTrip = async (item: QueuedTrip) => {
  if (item.op === 'trip' && state.items.some((i) => i.op === 'post' && i.tripId === item.tripId))
    throw new Error('Für diese Reise warten noch Beiträge. Lege sie zuerst in die Entwürfe oder lösche sie.')
  await drop(item.id)
}

/** Alles Wartende eines Kontos entfernen (Konto gelöscht). Liefert die betroffenen Reisen. */
export const forgetQueued = async (userId: string): Promise<string[]> => {
  await load()
  const mine = state.items.filter((x) => x.userId === userId)
  for (const i of mine) await drop(i.id)
  return mine.map((i) => i.tripId)
}
