import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Unterpfad für das Hosting, z.B. BASE_PATH=/wayfolio/ für GitHub Pages. Lokal: "/".
const base = process.env.BASE_PATH ?? '/'

/**
 * Universal Links: iOS öffnet diese Pfade in der App statt im Browser, wenn die App installiert ist.
 * Muss zu APP_PATHS in src/lib/deepLinks.ts passen.
 */
const UNIVERSAL_LINK_PATHS = ['/auth/confirm', '/einladung/*']

/**
 * Schreibt /.well-known/apple-app-site-association. Die Team ID stammt aus dem Xcode-Projekt (dort entsteht sie bei
 * der Wahl des Teams), die Bundle-ID ebenfalls. Ohne Team ID gibt es keine Datei, und die Links gehen in den Browser.
 */
const appleAppSiteAssociation = (): Plugin => ({
  name: 'apple-app-site-association',
  apply: 'build',
  generateBundle() {
    const project = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8')
    const team = project.match(/DEVELOPMENT_TEAM = "?([A-Z0-9]{10})"?;/)?.[1]
    const bundleId = project.match(/PRODUCT_BUNDLE_IDENTIFIER = "?([\w.-]+)"?;/)?.[1]
    if (!team || !bundleId) return
    this.emitFile({
      type: 'asset',
      fileName: '.well-known/apple-app-site-association',
      source: JSON.stringify({
        applinks: { details: [{ appIDs: [`${team}.${bundleId}`], components: UNIVERSAL_LINK_PATHS.map((path) => ({ '/': path })) }] },
      }),
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  base,
  worker: { format: 'es' },
  // Build-Zeitpunkt, in den Einstellungen sichtbar (zeigt, ob die neueste Version läuft)
  define: { __APP_BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC') },
  plugins: [
    react(),
    appleAppSiteAssociation(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png'],
      manifest: {
        id: base,
        name: 'Little Footnotes – Reisetagebuch',
        short_name: 'Footnotes',
        description: 'Reisetagebuch mit Check-ins, Fotos und Karte – Familie und Freunde folgen per Link.',
        lang: 'de-CH',
        start_url: `${base}feed`,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f2f2f7',
        theme_color: '#11a683',
        categories: ['travel', 'lifestyle'],
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // App-Hülle (JS, CSS, HTML, Icons) vorab offline verfügbar
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Design der iOS-App (src/theme/ios27.ts): im Browser nie gebraucht
        globIgnores: ['**/ios27-*'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: `${base}index.html`,
        navigateFallbackDenylist: [/^\/auth\//],
        cleanupOutdatedCaches: true,
        // nach «Aktualisieren» übernimmt die neue Version sofort alle offenen Fenster
        clientsClaim: true,
        runtimeCaching: [
          {
            // Fotos (signierte URLs): Schlüssel ohne Token, damit sie offline wiedergefunden werden.
            // Videos und Audio NICHT: Safari lädt sie stückweise (Range-Anfragen, Antwort 206); eine ganze Antwort
            // aus dem Cache – oder eine opake – spielt es nicht ab. Darum gehen sie direkt ans Netz.
            urlPattern: ({ url, request }) =>
              url.hostname.endsWith('.supabase.co') &&
              url.pathname.startsWith('/storage/v1/object/sign/') &&
              request.destination !== 'video' &&
              request.destination !== 'audio' &&
              !request.headers.has('range') &&
              !/\.(mov|mp4|m4v|webm|m4a|mp3|aac|wav|ogg)$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              // v2: früher wurden opake Antworten gespeichert – darunter auch Fehler «Adresse abgelaufen»,
              // die dann 120 Tage lang als «?» kamen. Der alte Cache wird in main.tsx gelöscht.
              cacheName: 'wayfolio-media-v2',
              expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 120 },
              // nur echte Bilder speichern, nie Fehlerantworten
              cacheableResponse: { statuses: [200] },
              plugins: [
                {
                  // immer per CORS holen (Supabase sendet Access-Control-Allow-Origin: *): so ist der Status
                  // sichtbar statt opak, und dieselbe Antwort taugt für <img> wie für fetch/Leinwand
                  requestWillFetch: async ({ request }) => new Request(request.url, { mode: 'cors', credentials: 'omit' }),
                  // Schlüssel ohne Token, damit Fotos mit neu signierter Adresse (und offline) wiedergefunden werden
                  cacheKeyWillBeUsed: async ({ request }) => {
                    const u = new URL(request.url)
                    return `${u.origin}${u.pathname}`
                  },
                },
              ],
            },
          },
          {
            // Kartenkacheln, Schriften und Stil von OpenFreeMap
            urlPattern: ({ url }) => url.hostname === 'tiles.openfreemap.org',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'wayfolio-tiles',
              expiration: { maxEntries: 3000, maxAgeSeconds: 60 * 60 * 24 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
