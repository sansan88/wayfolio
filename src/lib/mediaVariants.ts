import { supabase } from './supabase'
import { canvasToJpeg, resizeImage } from './updates'

/**
 * Kleinere Fassungen der Medien, damit Feed und Follower-Ansicht wenig Daten laden:
 * `variants.feed` = Foto in Feed-Grösse, `variants.poster` (+ `w`/`h`) = Standbild eines Videos.
 * Neue Medien bekommen sie beim Upload; ältere rüsten Reisende hier nebenbei nach – aus dem Bild, das der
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

/** Standbild aus einer Videodatei vor dem Upload. Klappt nicht mit jedem Format in jedem Browser – dann `null`. */
export const posterFromFile = (file: Blob): Promise<PosterResult | null> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    let done = false
    const finish = (result: PosterResult | null) => {
      if (done) return
      done = true
      clearTimeout(timer)
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
      resolve(result)
    }
    const timer = setTimeout(() => finish(null), 8000)
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.onerror = () => finish(null)
    video.onloadeddata = () => {
      // ein Stück hinein: das allererste Bild ist oft schwarz
      video.currentTime = Math.min(0.5, (video.duration || 1) / 2)
    }
    video.onseeked = () => void posterFromElement(video).then(finish)
    video.src = url
  })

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
    if (document.hidden || !navigator.onLine) break
    const job = feedQueue.shift()!
    try {
      const full = await (await fetch(job.url, { mode: 'cors', credentials: 'omit' })).blob()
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
