import { useEffect, useState } from 'react'

import { isNativeApp } from './platform'

/**
 * Effekte des iOS-27-Themes, die Code brauchen: Glaslinse, die über Tab-Leiste bzw. Umschalter wandert (`tabs`,
 * `segment`), und ✕ statt Text zum Beenden der Suche (`search`). Nur in der iOS-App, im Browser ohne Wirkung.
 * Den Rückgabewert als `ref` setzen. «Bewegung reduzieren» beachtet das Theme selbst.
 */
export const useGlassEffect = (kind: 'tabs' | 'segment' | 'search') => {
  const [el, setEl] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (!el || !isNativeApp()) return
    let effect: { destroy: () => void } | undefined
    let alive = true
    void (async () => {
      const theme = await import('../theme/ios27')
      // erst nach dem Aufbau trägt das Element die Klasse «ios», an der das Theme es erkennt
      await (el as HTMLElement & { componentOnReady?: () => Promise<unknown> }).componentOnReady?.()
      if (!alive) return
      if (kind === 'search') effect = theme.supportSeachbarCancelButtonIcon(el as HTMLIonSearchbarElement)
      else effect = (kind === 'tabs' ? theme.registerTabBarEffect : theme.registerSegmentEffect)(el)
    })().catch((e) => console.warn('Glaseffekt nicht geladen', e)) // reine Zierde: ohne Effekt bleibt alles bedienbar
    return () => {
      alive = false
      effect?.destroy()
    }
  }, [el, kind])
  return setEl
}
