import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Fenster über den Feed: Nur Karten in der Nähe des sichtbaren Bereichs sind wirklich im DOM, alle anderen sind
 * leere Platzhalter in ihrer zuletzt gemessenen Höhe. So bleibt der Speicherbedarf (Fotos, Karussells, Videos,
 * Ebenen) begrenzt, egal wie lang die Reise wird – vorher blieb jede einmal gesehene Karte samt allen Fotos stehen,
 * bis iOS die Seite neu lud.
 *
 * `suspended`: alle Karten abbauen (z. B. solange ein Dialog mit Tastatur offen ist); die Scroll-Position bleibt
 * dank der Platzhalter erhalten.
 */
const SuspendContext = createContext(false)

export const WindowedList = ({ suspended = false, children }: { suspended?: boolean; children: ReactNode }) => (
  <SuspendContext.Provider value={suspended}>{children}</SuspendContext.Provider>
)

/** Geschätzte Höhe einer noch nie gezeigten Karte (Foto + Kopf + etwas Text). */
const ESTIMATE = 520
/** So weit ober- und unterhalb des sichtbaren Bereichs bleiben Karten aufgebaut. */
const MARGIN = '1400px 0px'

interface Props {
  id: string
  /** sofort aufbauen (die ersten Karten), ohne auf den Beobachter zu warten */
  eager?: boolean
  children: ReactNode
}

export const Windowed = ({ id, eager = false, children }: Props) => {
  const ref = useRef<HTMLDivElement>(null)
  const height = useRef(ESTIMATE)
  const [near, setNear] = useState(eager)
  const suspended = useContext(SuspendContext)
  const show = near && !suspended
  // Beim Wiederaufbau hat die Karte für ein, zwei Bilder eine andere Höhe, bis Ionic alles gezeichnet hat: so lange
  // die gemessene Höhe festhalten, sonst verschiebt sich der Feed darunter.
  const measured = useRef(false)
  const wasShown = useRef(show)
  const hold = useRef(false)
  const [, redraw] = useState(0)
  if (show && !wasShown.current && measured.current) hold.current = true
  wasShown.current = show
  useEffect(() => {
    if (!show || !hold.current) return
    const t = setTimeout(() => {
      hold.current = false
      redraw((n) => n + 1)
    }, 800)
    return () => clearTimeout(t)
  }, [show])

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return setNear(true)
    let io: IntersectionObserver | undefined
    let alive = true
    const start = (root: Element | null) => {
      if (!alive) return
      io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { root, rootMargin: MARGIN })
      io.observe(el)
    }
    // Der Rand (rootMargin) wirkt nur am Beobachtungs-Fenster selbst: darum den Scroll-Bereich von ion-content nehmen
    const content = el.closest('ion-content') as (HTMLElement & { getScrollElement?: () => Promise<HTMLElement> }) | null
    if (content?.getScrollElement) content.getScrollElement().then(start, () => start(null))
    else start(null)
    return () => {
      alive = false
      io?.disconnect()
    }
  }, [])

  // Höhe merken, solange die Karte aufgebaut ist – der Platzhalter nimmt danach genau so viel Platz ein
  useEffect(() => {
    const el = ref.current
    if (!el || !show || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      if (el.offsetHeight > 0 && !hold.current) {
        height.current = el.offsetHeight
        measured.current = true
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [show])

  return (
    <div ref={ref} data-post-id={id} className="windowed" style={show ? (hold.current ? { height: height.current, overflow: 'hidden' } : undefined) : { height: height.current }}>
      {show ? children : null}
    </div>
  )
}
