import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setupIonicReact } from '@ionic/react'
import App from './App'

/* Ionic Basis-Styles */
import '@ionic/react/css/core.css'
import '@ionic/react/css/normalize.css'
import '@ionic/react/css/structure.css'
import '@ionic/react/css/typography.css'
import '@ionic/react/css/padding.css'
import '@ionic/react/css/text-alignment.css'
import '@ionic/react/css/flex-utils.css'
import '@ionic/react/css/display.css'
import '@ionic/react/css/palettes/dark.system.css'

import './theme/variables.css'
import { captureInstallPrompt } from './lib/pwa'
import { initCrashWatch } from './lib/crashWatch'
import { initDeepLinks } from './lib/deepLinks'
import { initNetwork } from './lib/offline'
import { initOutbox } from './lib/outbox'
import { isNativeApp } from './lib/platform'
import { initPwaUpdates } from './lib/pwaUpdate'

// iOS-Stil auf allen Plattformen (Zielgruppe: iPhone); die iOS-App trägt zusätzlich das Design von iOS 27
const initIonic = async () => {
  const theme = isNativeApp() ? await import('./theme/ios27').catch((e) => void console.warn('Design von iOS 27 nicht geladen', e)) : null
  setupIonicReact({ mode: 'ios', ...theme?.ios27ThemeConfig })
}
const ionicReady = initIonic()
captureInstallPrompt()

// Community-Ansichten: Bilder nicht per Kontextmenü/Ziehen zum Sichern anbieten
const blockSave = (e: Event) => {
  const t = e.target as HTMLElement | null
  if (t && (t.tagName === 'IMG' || t.tagName === 'VIDEO' || t.classList.contains('map-photo')) && t.closest('.no-save')) e.preventDefault()
}
document.addEventListener('contextmenu', blockSave, true)
document.addEventListener('dragstart', blockSave, true)

// alter Bild-Cache (bis Dez. 2026): enthielt auch gespeicherte Fehlerantworten abgelaufener Adressen («?»)
if ('caches' in window) void caches.delete('wayfolio-media').catch(() => undefined)

// Service Worker mit Update-Hinweis («Neue Version verfügbar») – die iOS-App bringt ihre Dateien selbst mit
if (isNativeApp()) document.documentElement.classList.add('native-app')
else initPwaUpdates()
initDeepLinks()
// unerwartete Neustarts (z. B. iOS beendet die Seite) lokal festhalten – sichtbar unter Reisen › App
initCrashWatch(__APP_BUILD__)

// zuerst wissen, ob Netz da ist: davon hängt ab, ob gespeicherte Inhalte sofort gezeigt werden
void Promise.allSettled([ionicReady, initNetwork()]).then(() => {
  initOutbox()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
