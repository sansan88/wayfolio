import { useCallback, useEffect, useRef } from 'react'

/** Signierte Bild-Adressen gelten 1 Stunde – nach 45 Minuten neu holen. */
const MAX_AGE = 45 * 60 * 1000
/** nach einem fehlgeschlagenen Bild frühestens so bald erneut laden (keine Schleife bei wirklich kaputten Bildern) */
const RETRY_GAP = 30 * 1000

/**
 * Hält signierte Bild-Adressen (Supabase Storage, 1 h gültig) frisch. Ohne das zeigt ein lange offener Tab –
 * auf dem iPhone oft stundenlang – beim Nachladen von Bildern nur «?», etwa bei den Tagesbubbles, die erst beim
 * seitlichen Scrollen laden. Lädt die Daten neu, wenn
 * - die App wieder sichtbar wird und die Adressen älter als 45 Minuten sind (auch alle 60 s geprüft),
 * - ein Bild mit signierter Adresse nicht lädt (abgelaufen).
 */
export const useFreshSignedUrls = (reload: () => unknown) => {
  const loadedAt = useRef(Date.now())
  const busy = useRef(false)

  const run = useCallback(() => {
    if (busy.current) return
    busy.current = true
    loadedAt.current = Date.now()
    void Promise.resolve(reload()).finally(() => {
      busy.current = false
    })
  }, [reload])

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'visible' && Date.now() - loadedAt.current > MAX_AGE) run()
    }
    const onError = (e: Event) => {
      const t = e.target
      if (t instanceof HTMLImageElement && t.src.includes('/storage/v1/object/sign/') && Date.now() - loadedAt.current > RETRY_GAP) run()
    }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    window.addEventListener('pageshow', check)
    // Bild-Fehler bubbeln nicht: in der Capture-Phase abfangen
    window.addEventListener('error', onError, true)
    const timer = window.setInterval(check, 60 * 1000)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
      window.removeEventListener('pageshow', check)
      window.removeEventListener('error', onError, true)
      window.clearInterval(timer)
    }
  }, [run])
}
