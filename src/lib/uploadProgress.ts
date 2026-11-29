import { supabase } from './supabase'

/** Fortschritt beim Posten/Sichern eines Beitrags (für die Anzeige im Dialog). */
export interface PostProgress {
  /** Kurztext, z. B. «Foto 2 von 5 wird hochgeladen» */
  label: string
  /** 0 … 1; null = unbestimmt (Balken läuft) */
  fraction: number | null
  /** Zusatz, z. B. «1,2 von 2,4 MB · 350 KB/s» */
  detail?: string
}

export type ProgressFn = (p: PostProgress) => void

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? 'http://localhost:54321'
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ?? 'missing-key'

export const formatBytes = (n: number) =>
  n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`

/**
 * Datei in den Bucket «media» hochladen und dabei den Fortschritt melden.
 * Über XMLHttpRequest, weil fetch (und damit supabase-js) keinen Upload-Fortschritt kennt.
 */
export const uploadWithProgress = async (
  path: string,
  blob: Blob,
  contentType: string,
  onBytes?: (loaded: number, total: number, bytesPerSec: number | null) => void,
): Promise<void> => {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token ?? SUPABASE_KEY
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/media/${path.split('/').map(encodeURIComponent).join('/')}`)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.setRequestHeader('apikey', SUPABASE_KEY)
    xhr.setRequestHeader('Content-Type', contentType)
    xhr.setRequestHeader('Cache-Control', 'max-age=3600')
    xhr.setRequestHeader('x-upsert', 'false')
    const started = performance.now()
    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable) return
      const secs = (performance.now() - started) / 1000
      onBytes?.(e.loaded, e.total, secs > 0.5 ? e.loaded / secs : null)
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve()
      let message = `Fehler ${xhr.status}`
      try {
        const body = JSON.parse(xhr.responseText) as { message?: string; error?: string }
        message = body.message ?? body.error ?? message
      } catch {
        /* Text bleibt */
      }
      reject(new Error(`Upload fehlgeschlagen: ${message}`))
    }
    xhr.onerror = () => reject(new Error('Keine Verbindung – der Upload wurde abgebrochen.'))
    xhr.ontimeout = () => reject(new Error('Die Verbindung ist zu langsam – der Upload wurde abgebrochen.'))
    xhr.timeout = 10 * 60 * 1000
    xhr.send(blob)
  })
}
