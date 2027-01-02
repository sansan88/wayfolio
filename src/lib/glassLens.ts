import { useEffect, useState } from 'react'

import { isNativeApp } from './platform'

/**
 * Glaslinse von iOS 27: wandert beim Tippen und Ziehen über Tab-Leiste bzw. Umschalter. Nur in der iOS-App, im Browser
 * ohne Wirkung. Den Rückgabewert als `ref` setzen. «Bewegung reduzieren» beachtet das Theme selbst.
 */
export const useGlassLens = (kind: 'tabs' | 'segment') => {
  const [el, setEl] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (!el || !isNativeApp()) return
    let effect: { destroy: () => void } | undefined
    let alive = true
    void (async () => {
      const theme = await import('../theme/ios27')
      // erst nach dem Aufbau trägt das Element die Klasse «ios», an der das Theme es erkennt
      await (el as HTMLElement & { componentOnReady?: () => Promise<unknown> }).componentOnReady?.()
      if (alive) effect = (kind === 'tabs' ? theme.registerTabBarEffect : theme.registerSegmentEffect)(el)
    })().catch(() => undefined) // reine Zierde: ohne Linse bleibt alles bedienbar
    return () => {
      alive = false
      effect?.destroy()
    }
  }, [el, kind])
  return setEl
}
