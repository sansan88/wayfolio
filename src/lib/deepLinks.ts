import { App } from '@capacitor/app'

import { isNativeApp, localUrl, PUBLIC_URL } from './platform'

/**
 * Links, die die iOS-App selbst öffnet (Universal Links). Muss zu UNIVERSAL_LINK_PATHS in vite.config.ts passen.
 * Reise- und Beitrags-Links (/t/, /p/) gehören bewusst nicht dazu: Die sind für Leute ohne App.
 */
const APP_PATHS = /^\/(auth\/confirm$|einladung\/)/

/** Öffentliche Adresse (https://littlefootnotes.app/…) → dieselbe Seite innerhalb dieser App; fremde Adressen: null */
export const toLocalUrl = (raw: string): string | null => {
  try {
    const url = new URL(raw)
    const pub = new URL(PUBLIC_URL)
    if (url.protocol !== pub.protocol || url.host !== pub.host) return null
    return localUrl() + url.pathname.slice(1) + url.search + url.hash
  } catch {
    return null
  }
}

/** iOS-App: angetippte Anmelde- und Einladungslinks in der App öffnen (auch wenn sie dafür erst gestartet wird). */
export const initDeepLinks = () => {
  if (!isNativeApp()) return
  void App.addListener('appUrlOpen', ({ url }) => {
    const target = toLocalUrl(url)
    // Seiten lesen ihren Pfad beim Laden – darum neu laden statt über den Router
    if (target && APP_PATHS.test(new URL(url).pathname) && target !== window.location.href) window.location.assign(target)
  })
}
