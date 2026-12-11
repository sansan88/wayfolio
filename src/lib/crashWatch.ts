/**
 * Erkennt unerwartete Neustarts der Seite (iOS beendet sie z. B. bei Speichermangel und lädt neu).
 * Ein JavaScript-Fehler lässt sich abfangen, ein beendeter Prozess nicht – darum ein Lebenszeichen:
 * Solange die Seite sichtbar ist, steht eine Marke im localStorage; beim regulären Verlassen (pagehide,
 * in den Hintergrund) wird sie entfernt. Steht sie beim Start noch da, ist die Seite «im Sichtbaren gestorben».
 * Alles bleibt auf dem Gerät; angezeigt wird es unter Reisen › App.
 */
const ALIVE = 'lf-alive'
const LOG = 'lf-crashes'
const MAX = 20

export interface CrashEntry {
  /** Zeitpunkt des letzten Lebenszeichens vor dem Neustart */
  at: string
  /** was gerade offen war, z. B. «Tastatur · Neuer Beitrag» */
  note: string
  /** aufgebaute Karten und Bilder im Feed zu diesem Zeitpunkt */
  cards: number
  images: number
  build: string
}

const read = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

const write = (key: string, value: unknown) => {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ohne Speicher gibt es keine Aufzeichnung
  }
}

/** Was ist gerade offen? Oberster Dialog (Titel) und ob ein Eingabefeld aktiv ist. */
const describe = () => {
  const parts: string[] = []
  const a = document.activeElement
  if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) parts.push('Tastatur')
  const modals = document.querySelectorAll('ion-modal.show-modal')
  const top = modals[modals.length - 1]
  const title = top?.querySelector('ion-title')?.textContent?.trim()
  if (top) parts.push(title || 'Dialog')
  else parts.push(location.pathname.replace(/\/[0-9a-f]{32,}.*$/, '/…'))
  return parts.join(' · ')
}

const beat = (build: string) =>
  write(ALIVE, {
    at: new Date().toISOString(),
    note: describe(),
    cards: document.querySelectorAll('ion-card').length,
    images: document.querySelectorAll('img').length,
    build,
  } satisfies CrashEntry)

export const initCrashWatch = (build: string) => {
  // Marke vom letzten Mal noch da → unerwarteter Neustart
  const last = read<CrashEntry | null>(ALIVE, null)
  if (last) write(LOG, [last, ...read<CrashEntry[]>(LOG, [])].slice(0, MAX))

  const alive = () => document.visibilityState === 'visible' && beat(build)
  const gone = () => write(ALIVE, null)
  alive()
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'visible' ? alive() : gone()))
  window.addEventListener('pagehide', gone)
  // Lebenszeichen auffrischen, wenn sich etwas Wesentliches ändert: Fokus (Tastatur) und alle paar Sekunden
  document.addEventListener('focusin', alive)
  document.addEventListener('focusout', () => setTimeout(alive, 0))
  setInterval(alive, 5000)
}

export const crashLog = (): CrashEntry[] => read<CrashEntry[]>(LOG, [])
export const clearCrashLog = () => write(LOG, null)
