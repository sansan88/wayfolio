import { appUrl } from './auth'
import { formatBytes, type ProgressFn, uploadWithProgress } from './uploadProgress'
import { readPhotoMeta } from './exif'
import { cachedLoad } from './offline'
import { distanceKm, isDistanceLine } from './geo'
import { cleanLinks } from './links'
import { signAvatars } from './members'
import { loadRoute } from './route'
import { reverseGeocode, toWkt, type Place, type Position } from './location'
import { supabase } from './supabase'
import { FEED_EDGE, FEED_QUALITY, posterFromFile } from './mediaVariants'

const STORY_HOURS = 24
/** Anzeigegrösse: lange Kante 1600 px, JPEG ~82 % – scharf auf dem Handy, meist 250–500 KB */
const MAX_IMAGE_EDGE = 1600
export const MAX_VIDEO_MB = 100

export type PostKind = 'story' | 'feed' | 'background' | 'route_update' | 'poll'
export type MediaKind = 'photo' | 'video' | 'audio'

export interface Context {
  tripId: string
  userId: string
  position: Position | null
  place: Place | null
  /** Zeitpunkt des Updates (rückdatiert); null/undefined = jetzt */
  at?: Date | null
  source?: 'gps' | 'manual'
  /** Ort wurde für dieses Update ausdrücklich gewählt: nicht durch Foto-GPS ersetzen */
  lockPlace?: boolean
  /** Fortschritt melden (Anzeige im Dialog) */
  onProgress?: ProgressFn
}

const when = (ctx: Context) => (ctx.at ?? new Date()).toISOString()

const fail = (message: string): never => {
  throw new Error(message)
}

const storyExpiry = () => new Date(Date.now() + STORY_HOURS * 3600 * 1000).toISOString()

/**
 * Verkleinert ein Foto im Browser auf max. 1600 px und speichert es als JPEG.
 * Das Neu-Kodieren entfernt die EXIF-Daten aus der Datei; Aufnahmezeit und Ort werden vorher
 * mit readPhotoMeta gelesen und nur in der Datenbank (für Reisende/Galerie) gespeichert.
 */
/** Bild verkleinern und als JPEG neu kodieren (entfernt EXIF aus der Datei). */
export const resizeImage = async (file: Blob, maxEdge = MAX_IMAGE_EDGE, quality = 0.82): Promise<Blob> => {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvasToJpeg(canvas, quality)
}

/**
 * Leinwand als JPEG und danach sofort freigeben. iOS Safari gibt den Speicher einer Leinwand sonst erst spät frei;
 * bei mehreren Fotos summiert sich das, bis iOS die Seite neu lädt.
 */
export const canvasToJpeg = (canvas: HTMLCanvasElement, quality: number): Promise<Blob> =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Bild konnte nicht verarbeitet werden.'))), 'image/jpeg', quality),
  ).finally(() => {
    canvas.width = 0
    canvas.height = 0
  })

/** Vorschaubild (Feed-Punkte, Galerie-Raster, Karte): klein und schnell auf dem Handy. */
const THUMB_EDGE = 480

const extensionFor = (type: string, fallback: string) => {
  const sub = type.split('/')[1]?.split(';')[0]
  return sub ? sub.replace('quicktime', 'mov').replace('x-m4a', 'm4a') : fallback
}

/** Lädt eine Datei in den privaten Bucket «media» und legt den Medien-Eintrag an. */
export const uploadMedia = async (
  ctx: Context,
  data: Blob,
  kind: MediaKind,
  onBytes?: (loaded: number, total: number, bytesPerSec: number | null) => void,
): Promise<string> => {
  // Aufnahmedatum und -ort aus den Metadaten übernehmen, bevor das Verkleinern sie entfernt
  const meta = kind === 'photo' ? await readPhotoMeta(data) : { takenAt: null, position: null }
  const blob = kind === 'photo' ? await resizeImage(data) : data
  // zu jedem Foto ein Vorschaubild (ausser Routenbildern)
  let thumbPath: string | null = null
  if (kind === 'photo') {
    // aus dem bereits verkleinerten Bild – das Original (bis 48 MP) nicht ein zweites Mal dekodieren
    const thumb = await resizeImage(blob, THUMB_EDGE, 0.72)
    thumbPath = `${ctx.tripId}/${crypto.randomUUID()}_thumb.jpg`
    const up = await supabase.storage.from('media').upload(thumbPath, thumb, { contentType: 'image/jpeg' })
    if (up.error) thumbPath = null
  }
  // Feed-Grösse fürs Foto bzw. Standbild fürs Video: so laden Feed und Follower-Ansicht wenig Daten
  const extra: Record<string, unknown> = {}
  if (kind === 'photo') {
    const feed = await resizeImage(blob, FEED_EDGE, FEED_QUALITY).catch(() => null)
    if (feed && feed.size < blob.size * 0.75) {
      const feedPath = `${ctx.tripId}/${crypto.randomUUID()}_feed.jpg`
      const up = await supabase.storage.from('media').upload(feedPath, feed, { contentType: 'image/jpeg' })
      if (!up.error) extra.feed = feedPath
    }
  } else if (kind === 'video') {
    const poster = await posterFromFile(blob)
    if (poster) {
      const posterPath = `${ctx.tripId}/${crypto.randomUUID()}_poster.jpg`
      const up = await supabase.storage.from('media').upload(posterPath, poster.blob, { contentType: 'image/jpeg' })
      if (!up.error) Object.assign(extra, { poster: posterPath, w: poster.width, h: poster.height })
    }
  }
  const contentType = kind === 'photo' ? 'image/jpeg' : blob.type || (kind === 'audio' ? 'audio/webm' : 'video/mp4')
  const ext = kind === 'photo' ? 'jpg' : extensionFor(contentType, kind === 'audio' ? 'webm' : 'mp4')
  const path = `${ctx.tripId}/${crypto.randomUUID()}.${ext}`
  await uploadWithProgress(path, blob, contentType, onBytes)
  const { data: media, error } = await supabase
    .from('media')
    .insert({
      trip_id: ctx.tripId,
      uploaded_by: ctx.userId,
      kind,
      storage_path: path,
      // Routenbilder markieren: nicht in der Galerie und nicht als Foto auf der Karte
      variants: { ...(thumbPath ? { thumb: thumbPath } : {}), ...extra },
      taken_at: meta.takenAt?.toISOString() ?? when(ctx),
      // Ort aus den Foto-Metadaten, sonst der beim Erfassen gewählte Ort (GPS oder Pin)
      taken_location: meta.position ? toWkt(meta.position) : ctx.position ? toWkt(ctx.position) : null,
      taken_place: meta.position ? (await reverseGeocode(meta.position)).name : (ctx.place?.name ?? null),
    })
    .select('id')
    .single()
  if (error) fail(`Datei konnte nicht gespeichert werden: ${error.message}`)
  return media!.id as string
}

const insertCheckin = async (ctx: Context): Promise<string | null> => {
  if (!ctx.position) return null
  const { data, error } = await supabase
    .from('checkins')
    .insert({
      trip_id: ctx.tripId,
      author_id: ctx.userId,
      location: toWkt(ctx.position),
      place_name: ctx.place?.name ?? null,
      country_code: ctx.place?.countryCode ?? null,
      recorded_at: when(ctx),
    })
    .select('id')
    .single()
  if (error) fail(`Standort konnte nicht gespeichert werden: ${error.message}`)
  return data!.id as string
}

export interface NewBlock {
  kind: 'text' | 'photo' | 'video' | 'audio' | 'link'
  text?: string
  mediaId?: string
  url?: string
}

interface NewPost {
  kind: PostKind
  title?: string | null
  blocks?: NewBlock[]
  /** auch 24 Stunden in den Stories zeigen */
  inStories?: boolean
  checkinId?: string | null
  withCheckin?: boolean
}

/** Legt einen veröffentlichten Beitrag samt Bausteinen an. */
const publish = async (ctx: Context, post: NewPost): Promise<string> => {
  const checkinId = post.checkinId !== undefined ? post.checkinId : post.withCheckin === false ? null : await insertCheckin(ctx)
  const { data, error } = await supabase
    .from('posts')
    .insert({
      trip_id: ctx.tripId,
      author_id: ctx.userId,
      kind: post.kind,
      title: post.title ?? null,
      checkin_id: checkinId,
      published_at: when(ctx),
      // Story-Kreis immer 24 h ab Veröffentlichung, auch wenn rückdatiert
      story_expires_at: post.inStories ? storyExpiry() : null,
    })
    .select('id')
    .single()
  if (error) fail(`Veröffentlichen fehlgeschlagen: ${error.message}`)
  const postId = data!.id as string
  const blocks = post.blocks ?? []
  if (blocks.length) {
    const { error: blockError } = await supabase.from('post_blocks').insert(
      blocks.map((b, i) => ({
        post_id: postId,
        position: i,
        kind: b.kind,
        text_content: b.text ?? null,
        media_id: b.mediaId ?? null,
        url: b.url ?? null,
      })),
    )
    if (blockError) fail(`Inhalte konnten nicht gespeichert werden: ${blockError.message}`)
  }
  return postId
}


// ---------------------------------------------------------------------------
// Ort und Zeit vereinheitlichen («Fussabdruck»): jedes Update hat Ort + Zeitpunkt
// ---------------------------------------------------------------------------

/** Gleicher Ort, wenn näher als 1 km und innerhalb von 12 Stunden – dann keinen neuen Routenpunkt anlegen. */
const SAME_PLACE_KM = 1
const SAME_PLACE_HOURS = 12

/**
 * Ort und Zeitpunkt aus dem ersten Foto mit Metadaten übernehmen:
 * - Zeitpunkt: manuell rückdatiert > Aufnahmezeit des Fotos > jetzt
 * - Ort: im Dialog gewählter Ort > GPS des Fotos > Ort aus «Erfassen» (GPS oder Pin)
 */
const withPhotoMeta = async (ctx: Context, files: Blob[]): Promise<Context> => {
  for (const file of files) {
    if (!file.type.startsWith('image')) continue
    const meta = await readPhotoMeta(file)
    if (!meta.takenAt && !meta.position) continue
    const useFotoPlace = !!meta.position && !ctx.lockPlace
    return {
      ...ctx,
      at: ctx.at ?? meta.takenAt ?? null,
      position: useFotoPlace ? meta.position : ctx.position,
      place: useFotoPlace ? await reverseGeocode(meta.position!) : ctx.place,
    }
  }
  return ctx
}

/** Bestehenden Routenpunkt in der Nähe verwenden oder einen neuen anlegen. */
const checkinFor = async (ctx: Context, forceNew = false): Promise<{ id: string; isNew: boolean } | null> => {
  if (!ctx.position) return null
  if (!forceNew) {
    const t = Date.parse(when(ctx))
    const near = (await loadRoute(ctx.tripId)).find(
      (p) =>
        distanceKm(p, ctx.position!) < SAME_PLACE_KM && Math.abs(Date.parse(p.recorded_at) - t) < SAME_PLACE_HOURS * 3600_000,
    )
    if (near) return { id: near.id, isNew: false }
  }
  const id = await insertCheckin(ctx)
  return id ? { id, isNew: true } : null
}

const mediaName = (kind: MediaKind) => (kind === 'video' ? 'Video' : kind === 'audio' ? 'Sprachnachricht' : 'Foto')

/**
 * Medien nacheinander hochladen. Fortschritt: Anteil über alle Dateien (bis 90 %), dazu Grösse und Tempo
 * der laufenden Datei. Den Rest des Balkens füllt das Speichern des Beitrags.
 */
const mediaBlocks = async (ctx: Context, files: File[]): Promise<NewBlock[]> => {
  const blocks: NewBlock[] = []
  const n = files.length
  for (const [i, file] of files.entries()) {
    const kind: MediaKind = file.type.startsWith('video') ? 'video' : file.type.startsWith('audio') ? 'audio' : 'photo'
    const count = n > 1 ? ` ${i + 1} von ${n}` : ''
    ctx.onProgress?.({ label: `${mediaName(kind)}${count} wird vorbereitet`, fraction: (i / n) * 0.9 })
    const mediaId = await uploadMedia(ctx, file, kind, (loaded, total, speed) =>
      ctx.onProgress?.({
        label: `${mediaName(kind)}${count} wird hochgeladen`,
        fraction: ((i + loaded / total) / n) * 0.9,
        detail: `${formatBytes(loaded)} von ${formatBytes(total)}${speed ? ` · ${formatBytes(speed)}/s` : ''}`,
      }),
    )
    blocks.push({ kind, mediaId })
  }
  if (n) ctx.onProgress?.({ label: 'Beitrag wird gespeichert', fraction: 0.93 })
  return blocks
}

// ---------------------------------------------------------------------------
// Kacheln
// ---------------------------------------------------------------------------

/** Seitentitel bzw. Ortsnamen für Links holen (Edge Function «link-title»). */
const fetchTitles = async (urls: string[]): Promise<(string | null)[]> => {
  if (!urls.length) return []
  try {
    const { data } = await supabase.functions.invoke<{ titles: (string | null)[] }>('link-title', { body: { urls } })
    return urls.map((_, i) => data?.titles?.[i] ?? null)
  } catch {
    return urls.map(() => null)
  }
}

/**
 * Ältere Links ohne gespeicherten Titel einmalig im Hintergrund ergänzen (pro Gerät und Link nur ein Versuch).
 * Gibt die Zahl der ergänzten Titel zurück.
 */
export const fillLinkTitles = async (posts: FeedPost[]) => {
  const key = 'lf-link-title-tried'
  let tried: string[] = []
  try {
    tried = JSON.parse(localStorage.getItem(key) ?? '[]') as string[]
  } catch {
    /* leer */
  }
  const todo = posts
    .flatMap((p) => p.blocks)
    .filter((b) => b.kind === 'link' && b.id && b.url && !b.text && !tried.includes(b.id))
    .slice(0, 16)
  if (!todo.length) return 0
  let filled = 0
  for (let i = 0; i < todo.length; i += 8) {
    const batch = todo.slice(i, i + 8)
    const titles = await fetchTitles(batch.map((b) => b.url!))
    for (const [j, b] of batch.entries()) {
      tried.push(b.id!)
      if (!titles[j]) continue
      const { error } = await supabase.from('post_blocks').update({ text_content: titles[j] }).eq('id', b.id!)
      if (!error) filled++
    }
  }
  try {
    localStorage.setItem(key, JSON.stringify(tried.slice(-500)))
  } catch {
    /* egal */
  }
  return filled
}

/** Link-Bausteine (bereinigt, ohne Doppelte), mit Seitentitel als Anzeigetext */
const linkBlocks = async (links: string[]): Promise<NewBlock[]> => {
  const urls = cleanLinks(links)
  if (!urls.length) return []
  const titles = await fetchTitles(urls)
  return urls.map((url, i) => ({ kind: 'link', url, text: titles[i] ?? undefined }))
}

/**
 * Ein Beitrag – die einzige Art, Neues zu erfassen: optional Titel, Text, Ort, Zeit, Fotos/Medien, Links.
 * Ort: manuell gewählt (fix) > aus dem ersten Foto > GPS. Ohne Titel zeigt die App den Ort als Titel.
 * (Automatische Routenbilder wurden 2026-11-28 ausgebaut; ältere werden weiter angezeigt.)
 * `recap`: Vorlage aus «Rückblick mit Claude» – markiert als Beitragsart «background», damit der
 * nächste Rückblick erst danach beginnt.
 */
export const createPost = async (
  base: Context,
  post: { title: string; text: string; files: File[]; links?: string[]; recap?: boolean },
) => {
  base.onProgress?.({ label: 'Wird vorbereitet', fraction: null })
  const ctx = await withPhotoMeta(base, post.files)
  const checkin = await checkinFor(ctx)
  const blocks: NewBlock[] = []
  if (post.text.trim()) blocks.push({ kind: 'text', text: post.text.trim() })
  blocks.push(...(await mediaBlocks(ctx, post.files)))
  blocks.push(...(await linkBlocks(post.links ?? [])))
  ctx.onProgress?.({ label: 'Beitrag wird gespeichert', fraction: post.files.length ? 0.96 : null })
  await publish(ctx, {
    kind: post.recap ? 'background' : 'feed',
    title: post.title.trim() || null,
    blocks,
    checkinId: checkin?.id ?? null,
  })
}

export const createBackground = async (base: Context, title: string, text: string, files: File[]) => {
  const ctx = await withPhotoMeta(base, files)
  const checkin = await checkinFor(ctx)
  const blocks: NewBlock[] = [{ kind: 'text', text: text.trim() }, ...(await mediaBlocks(ctx, files))]
  await publish(ctx, { kind: 'background', title: title.trim(), blocks, inStories: true, checkinId: checkin?.id ?? null })
}

export const addOwnerReply = async (postId: string, userId: string, body: string) => {
  const { error } = await supabase.from('replies').insert({ post_id: postId, author_profile_id: userId, body: body.trim() })
  if (error) fail(error.message)
}

export const hideReply = async (replyId: string) => {
  const { error } = await supabase.from('replies').update({ hidden_at: new Date().toISOString() }).eq('id', replyId)
  if (error) fail(error.message)
}

/** Titel, Text und Zeitpunkt eines Beitrags ändern (erster Text-Baustein; fehlt er, wird er angehängt). */
export interface PostChanges {
  title: string
  text: string
  links: string[]
  at: Date | null
  location: { position: Position; place: Place } | null
  files: File[]
  removedBlockIds: string[]
  /** Reihenfolge der Medien: Block-ID oder «new:<Index in files>» */
  mediaOrder?: string[]
  onProgress?: ProgressFn
}

/** Beitrag bearbeiten: Titel, Text, Link, Zeitpunkt, Ort, Medien hinzufügen/entfernen. */
export const updatePost = async (post: FeedPost, tripId: string, userId: string, c: PostChanges) => {
  const at = c.at ?? new Date(post.published_at)
  const ctx: Context = {
    tripId,
    userId,
    position: c.location?.position ?? null,
    place: c.location?.place ?? null,
    at,
    lockPlace: true,
    onProgress: c.onProgress,
  }
  c.onProgress?.({ label: 'Wird gesichert', fraction: null })

  // neuer Ort: passenden Routenpunkt finden oder anlegen
  let checkinId = post.checkin_id ?? null
  const extra: NewBlock[] = []
  if (c.location) {
    const checkin = await checkinFor(ctx)
    checkinId = checkin?.id ?? null
  } else if (c.at && post.checkin_id) {
    // Zeitpunkt auch am Ort nachführen, damit die Route in der richtigen Reihenfolge bleibt
    const { error: e } = await supabase.from('checkins').update({ recorded_at: at.toISOString() }).eq('id', post.checkin_id)
    if (e) fail(e.message)
  }

  const { error } = await supabase
    .from('posts')
    .update({
      title: c.title.trim() || null,
      published_at: at.toISOString(),
      checkin_id: checkinId,
    })
    .eq('id', post.id)
  if (error) fail(error.message)

  // alte, nicht mehr angezeigte Distanzzeilen entfernen
  const { data: legacy } = await supabase.from('post_blocks').select('id, text_content').eq('post_id', post.id).eq('kind', 'text')
  const distanceIds = (legacy ?? []).filter((b) => isDistanceLine(b.text_content as string | null)).map((b) => b.id as string)
  if (distanceIds.length) await supabase.from('post_blocks').delete().in('id', distanceIds)

  // Text
  const textBlock = post.blocks.find((b) => b.kind === 'text' && b.id)
  if (textBlock) {
    const res = c.text.trim()
      ? await supabase.from('post_blocks').update({ text_content: c.text.trim() }).eq('id', textBlock.id!)
      : await supabase.from('post_blocks').delete().eq('id', textBlock.id!)
    if (res.error) fail(res.error.message)
  }

  // Links: alle bisherigen ersetzen (Reihenfolge wie im Dialog)
  const oldLinkIds = post.blocks.filter((b) => b.kind === 'link' && b.id).map((b) => b.id!)
  if (oldLinkIds.length) {
    const { error: e } = await supabase.from('post_blocks').delete().in('id', oldLinkIds)
    if (e) fail(e.message)
  }

  // entfernte Medien; an neuem Ort das alte Routenbild ersetzen
  const removeIds = [...c.removedBlockIds, ...(extra.length ? post.blocks.filter((b) => b.route && b.id).map((b) => b.id!) : [])]
  if (removeIds.length) {
    const { error: e } = await supabase.from('post_blocks').delete().in('id', removeIds)
    if (e) fail(e.message)
  }

  // neue Bausteine anhängen
  const added: NewBlock[] = []
  if (!textBlock && c.text.trim()) added.push({ kind: 'text', text: c.text.trim() })
  const newMedia = await mediaBlocks(ctx, c.files)
  added.push(...newMedia)
  added.push(...(await linkBlocks(c.links)))
  added.push(...extra)
  if (added.length) {
    // Position aus der Datenbank: ausgeblendete Bausteine (z.B. alte Distanzzeilen) zählen mit
    const { data: existing } = await supabase.from('post_blocks').select('position').eq('post_id', post.id)
    let position = Math.max(-1, ...(existing ?? []).map((b) => b.position as number), ...post.blocks.map((b) => b.position)) + 1
    const { error: e } = await supabase.from('post_blocks').insert(
      added.map((b) => ({
        post_id: post.id,
        position: position++,
        kind: b.kind,
        text_content: b.text ?? null,
        media_id: b.mediaId ?? null,
        url: b.url ?? null,
      })),
    )
    if (e) fail(e.message)
  }

  if (c.mediaOrder?.length) await reorderMedia(post.id, c.mediaOrder, newMedia.map((b) => b.mediaId!))
}

/**
 * Medien in die gewünschte Reihenfolge bringen. Die Plätze (Positionen) der Medien bleiben,
 * nur ihre Belegung wechselt – Text, Links und Routenbild bleiben, wo sie sind.
 */
const reorderMedia = async (postId: string, order: string[], newMediaIds: string[]) => {
  const { data, error } = await supabase.from('post_blocks').select('id, position, media_id').eq('post_id', postId)
  if (error) fail(error.message)
  const rows = (data ?? []) as { id: string; position: number; media_id: string | null }[]
  const idFor = (key: string) =>
    key.startsWith('new:') ? rows.find((r) => r.media_id === newMediaIds[Number(key.slice(4))])?.id : rows.find((r) => r.id === key)?.id
  const ids = order.map(idFor).filter((id): id is string => !!id)
  const slots = rows.filter((r) => ids.includes(r.id)).map((r) => r.position).sort((a, b) => a - b)
  const target = new Map(ids.map((id, i) => [id, slots[i]]))
  const moves = rows.filter((r) => target.has(r.id) && target.get(r.id) !== r.position)
  if (!moves.length) return
  // zweistufig wegen der Eindeutigkeit von (post_id, position)
  const temp = Math.max(...rows.map((r) => r.position)) + 1000
  for (const [i, r] of moves.entries()) {
    const { error: e } = await supabase.from('post_blocks').update({ position: temp + i }).eq('id', r.id)
    if (e) fail(e.message)
  }
  for (const r of moves) {
    const { error: e } = await supabase.from('post_blocks').update({ position: target.get(r.id)! }).eq('id', r.id)
    if (e) fail(e.message)
  }
}

/** Beitrag löschen. Fotos und Videos bleiben in der Galerie. */
export const deletePost = async (postId: string) => {
  const { error } = await supabase.from('posts').delete().eq('id', postId)
  if (error) fail(error.message)
}

// ---------------------------------------------------------------------------
// Secret Link
// ---------------------------------------------------------------------------

export const followerUrl = (token: string) => `${appUrl()}t/${token}`

/** Secret Link für genau einen Beitrag (zeigt nicht die ganze Reise). */
export const postUrl = (token: string) => `${appUrl()}p/${token}`

export const getOrCreatePostLink = async (post: FeedPost, tripId: string): Promise<string> => {
  const { data: existing } = await supabase
    .from('share_links')
    .select('token')
    .eq('post_id', post.id)
    .eq('role', 'post')
    .is('revoked_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (existing) return postUrl(existing.token)
  const { data, error } = await supabase
    .from('share_links')
    .insert({ trip_id: tripId, role: 'post', post_id: post.id })
    .select('token')
    .single()
  if (error) fail(error.message)
  return postUrl(data!.token)
}

/** Alle Links dieses Beitrags sperren (wer ihn hat, sieht nichts mehr). */
export const revokePostLinks = async (postId: string) => {
  const { error } = await supabase
    .from('share_links')
    .update({ revoked_at: new Date().toISOString() })
    .eq('post_id', postId)
    .eq('role', 'post')
    .is('revoked_at', null)
  if (error) fail(error.message)
}

/** Liefert den Follower-Link der Reise und legt ihn beim ersten Mal an. */
export const getOrCreateShareLink = async (tripId: string): Promise<string> => {
  const { data: existing } = await supabase
    .from('share_links')
    .select('token')
    .eq('trip_id', tripId)
    .eq('role', 'follower')
    .is('revoked_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (existing) return followerUrl(existing.token)
  const { data, error } = await supabase.from('share_links').insert({ trip_id: tripId, role: 'follower' }).select('token').single()
  if (error) fail(error.message)
  return followerUrl(data!.token)
}

/** Alten Link sperren und neuen erzeugen (z.B. wenn er an Falsche gelangt ist). */
export const rotateShareLink = async (tripId: string): Promise<string> => {
  await supabase.from('share_links').update({ revoked_at: new Date().toISOString() }).eq('trip_id', tripId).eq('role', 'follower').is('revoked_at', null)
  return getOrCreateShareLink(tripId)
}

// ---------------------------------------------------------------------------
// Feed laden (gemeinsames Format für Reisende und Follower)
// ---------------------------------------------------------------------------

export interface FeedBlock {
  id?: string
  position: number
  kind: string
  text: string | null
  url: string | null
  mediaUrl: string | null
  /** Vorschaubild (klein) */
  thumbUrl?: string | null
  /** Foto in Feed-Grösse (sonst das grosse Bild verwenden) */
  viewUrl?: string | null
  /** Standbild eines Videos und dessen Seitenverhältnis (Breite/Höhe) */
  posterUrl?: string | null
  ratio?: number | null
  /** nur für Reisende: Medien-Eintrag, um fehlende Fassungen nachzurüsten */
  mediaId?: string
  /** automatisch erzeugtes Routenbild */
  route?: boolean
}


export interface FeedReply {
  id: string
  body: string
  author: string
  from_traveler: boolean
  is_private: boolean
  created_at: string
}

export interface FeedPost {
  id: string
  kind: PostKind
  title: string | null
  published_at: string
  story_expires_at: string | null
  place_name: string | null
  checkin_id?: string | null
  /** wer den Beitrag erfasst hat (nur in der Ansicht der Reisenden) */
  author_name?: string | null
  /** Profilfoto der Person (signierte URL), falls vorhanden */
  author_avatar?: string | null
  blocks: FeedBlock[]
  reactions: Record<string, number>
  my_reactions?: string[]
  replies: FeedReply[]
}

export const EMOJIS = ['❤️', '😍', '😂', '😮', '🙏', '🎉'] as const

export interface MediaVariants {
  route?: boolean
  thumb?: string
  feed?: string
  poster?: string
  w?: number
  h?: number
}

interface RawPost {
  id: string
  kind: PostKind
  title: string | null
  published_at: string
  story_expires_at: string | null
  author: { display_name: string | null; avatar_path: string | null } | null
  checkin: { id: string; place_name: string | null } | null
  post_blocks: { id: string; position: number; kind: string; text_content: string | null; url: string | null; media: { id: string; storage_path: string; variants: MediaVariants | null } | null }[]
  reactions: { emoji: string }[]
  replies: {
    id: string
    body: string
    visibility: 'public' | 'private'
    hidden_at: string | null
    created_at: string
    author_profile_id: string | null
    follower: { display_name: string } | null
  }[]
}

/** Lädt alle veröffentlichten Updates einer Reise für Reisende (inkl. Antworten). */
export const loadUpdates = (tripId: string): Promise<FeedPost[]> => cachedLoad(`posts:${tripId}`, () => fetchUpdates(tripId))

const fetchUpdates = async (tripId: string): Promise<FeedPost[]> => {
  const { data, error } = await supabase
    .from('posts')
    .select(
      `id, kind, title, published_at, story_expires_at,
       author:profiles(display_name, avatar_path),
       checkin:checkins(id, place_name),
       post_blocks!post_blocks_post_id_fkey(id, position, kind, text_content, url, media(id, storage_path, variants)),
       reactions(emoji),
       replies(id, body, visibility, hidden_at, created_at, author_profile_id, follower:followers(display_name))`,
    )
    .eq('trip_id', tripId)
    .not('published_at', 'is', null)
    .order('published_at', { ascending: false })
    .limit(100)
    .returns<RawPost[]>()
  if (error) fail(error.message)

  const paths = (data ?? []).flatMap(
    (p) =>
      p.post_blocks
        .flatMap((b) => [b.media?.storage_path, b.media?.variants?.thumb, b.media?.variants?.feed, b.media?.variants?.poster])
        .filter(Boolean) as string[],
  )
  const urls = new Map<string, string>()
  if (paths.length) {
    const { data: signed } = await supabase.storage.from('media').createSignedUrls(paths, 3600)
    signed?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl))
  }
  // Profilfotos der Personen, die geschrieben haben
  const avatars = await signAvatars((data ?? []).map((p) => p.author?.avatar_path))

  return (data ?? []).map((p) => {
    const reactions: Record<string, number> = {}
    p.reactions.forEach((r) => (reactions[r.emoji] = (reactions[r.emoji] ?? 0) + 1))
    return {
      id: p.id,
      kind: p.kind,
      title: p.title,
      published_at: p.published_at,
      story_expires_at: p.story_expires_at,
      place_name: p.checkin?.place_name ?? null,
      checkin_id: p.checkin?.id ?? null,
      author_name: p.author?.display_name ?? null,
      author_avatar: p.author?.avatar_path ? (avatars.get(p.author.avatar_path) ?? null) : null,
      blocks: [...p.post_blocks]
        .filter((b) => !(b.kind === 'text' && isDistanceLine(b.text_content)))
        .sort((a, b) => a.position - b.position)
        .map((b) => ({
          id: b.id,
          position: b.position,
          kind: b.kind,
          text: b.text_content,
          url: b.url,
          mediaUrl: b.media ? (urls.get(b.media.storage_path) ?? null) : null,
          // Vorschaubild; ältere Fotos ohne Vorschau nutzen das grosse Bild
          thumbUrl: b.media ? (urls.get(b.media.variants?.thumb ?? '') ?? urls.get(b.media.storage_path) ?? null) : null,
          viewUrl: urls.get(b.media?.variants?.feed ?? '') ?? null,
          posterUrl: urls.get(b.media?.variants?.poster ?? '') ?? null,
          ratio: b.media?.variants?.w && b.media.variants.h ? b.media.variants.w / b.media.variants.h : null,
          mediaId: b.media?.id,
          route: !!b.media?.variants?.route,
        })),
      reactions,
      replies: p.replies
        .filter((r) => !r.hidden_at)
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((r) => ({
          id: r.id,
          body: r.body,
          author: r.follower?.display_name ?? 'Ihr',
          from_traveler: !!r.author_profile_id,
          is_private: r.visibility === 'private',
          created_at: r.created_at,
        })),
    }
  })
}
