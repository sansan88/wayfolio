import { cachedSrc } from './mediaCache'
import { isOnline } from './offline'
import { supabase } from './supabase'
import { canvasToJpeg, resizeImage } from './updates'

/**
 * Kleinere Fassungen der Medien, damit Feed und Follower-Ansicht wenig Daten laden:
 * `variants.feed` = Foto in Feed-Grösse, `variants.poster` (+ `w`/`h`) = Standbild eines Videos.
 * Neue Fotos bekommen sie beim Upload (Videos lassen sich seit 2026-12-30 nicht mehr hochladen); ältere rüsten Reisende hier nebenbei nach – aus dem Bild, das der
 * Service Worker bereits im Cache hat, bzw. aus dem Video, das gerade abgespielt wird (kein zusätzlicher Abruf).
 */
export const FEED_EDGE = 1080
export const FEED_QUALITY = 0.72
const POSTER_EDGE = 1080

export interface PosterResult {
  blob: Blob
  width: number
  height: number
}

/** Standbild aus einem geladenen Video-Element (muss per CORS geladen sein, sonst ist die Leinwand gesperrt). */
export const posterFromElement = async (video: HTMLVideoElement): Promise<PosterResult | null> => {
  const { videoWidth: w, videoHeight: h } = video
  if (!w || !h) return null
  const scale = Math.min(1, POSTER_EDGE / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  try {
    canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height)
    return { blob: await canvasToJpeg(canvas, 0.74), width: w, height: h }
  } catch {
    return null
  }
}

type Variants = Record<string, unknown>

/** Variante hochladen und im Medien-Eintrag vermerken (bestehende Angaben bleiben erhalten). */
const storeVariant = async (mediaId: string, suffix: string, blob: Blob, extra: (path: string) => Variants) => {
  const { data: row } = await supabase.from('media').select('trip_id, variants').eq('id', mediaId).maybeSingle()
  if (!row) return
  const variants = (row.variants ?? {}) as Variants
  const key = suffix === 'feed' ? 'feed' : 'poster'
  if (variants[key]) return // inzwischen von einem anderen Gerät nachgerüstet
  const path = `${row.trip_id}/${crypto.randomUUID()}_${suffix}.jpg`
  const up = await supabase.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' })
  if (up.error) return
  const { error } = await supabase.from('media').update({ variants: { ...variants, ...extra(path) } }).eq('id', mediaId)
  if (error) await supabase.storage.from('media').remove([path])
}

/** Standbild eines bestehenden Videos sichern, sobald es bei einer Reisenden läuft. */
const posterTried = new Set<string>()
export const savePosterOnce = async (mediaId: string, video: HTMLVideoElement) => {
  if (posterTried.has(mediaId)) return
  posterTried.add(mediaId)
  const poster = await posterFromElement(video)
  if (poster) await storeVariant(mediaId, 'poster', poster.blob, (path) => ({ poster: path, w: poster.width, h: poster.height })).catch(() => {})
}

/**
 * Feed-Grösse für ältere Fotos nachrüsten: eines nach dem anderen und mit Pausen, damit das Handy nicht ins
 * Schwitzen kommt; pro Sitzung begrenzt. Das grosse Bild kommt aus dem Cache des Service Workers.
 */
const feedQueue: { mediaId: string; url: string }[] = []
const feedSeen = new Set<string>()
let feedRunning = false
let feedDone = 0
const FEED_PER_SESSION = 60

const runFeedQueue = async () => {
  if (feedRunning) return
  feedRunning = true
  while (feedQueue.length && feedDone < FEED_PER_SESSION) {
    await new Promise((r) => setTimeout(r, 2500))
    if (document.hidden || !isOnline()) break
    const job = feedQueue.shift()!
    try {
      const full = await (await fetch(await cachedSrc(job.url), { mode: 'cors', credentials: 'omit' })).blob()
      if (!full.type.startsWith('image/')) continue
      const small = await resizeImage(full, FEED_EDGE, FEED_QUALITY)
      // nur wenn es sich lohnt
      if (small.size < full.size * 0.75) await storeVariant(job.mediaId, 'feed', small, (path) => ({ feed: path }))
      feedDone++
    } catch {
      /* beim nächsten Mal */
    }
  }
  feedRunning = false
}

export const queueFeedVariant = (mediaId: string, url: string) => {
  if (feedSeen.has(mediaId)) return
  feedSeen.add(mediaId)
  feedQueue.push({ mediaId, url })
  void runFeedQueue()
}
