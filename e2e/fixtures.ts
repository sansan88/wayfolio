import { createRequire } from 'node:module'

import { expect, test as base, type BrowserContext, type Page } from '@playwright/test'

// dieselbe erfundene Demo-Reise und derselbe nachgestellte Server wie für die App-Store-Bilder
const demo = createRequire(import.meta.url)('../scripts/store/demo.cjs') as {
  NOW: Date
  TOKEN: string
  SESSION_KEY: string
  session: () => unknown
  renderImages: (browser: unknown) => Promise<Record<string, Buffer>>
  serve: (ctx: BrowserContext, images: Record<string, Buffer>, state: { online: boolean }) => Promise<void>
  bridge: (ctx: BrowserContext, state: { online: boolean }) => Promise<void>
}

export const { NOW, TOKEN } = demo
export const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }

interface Fixtures {
  /** iOS-App (nachgestellte Capacitor-Brücke) oder Browser */
  isApp: boolean
  /** im Browser angemeldet (die App ist es immer) */
  signedIn: boolean
  setOnline: (online: boolean) => Promise<void>
  photo: (name: string) => { name: string; mimeType: string; buffer: Buffer }
}

export const test = base.extend<Fixtures & { server: { online: boolean } }, { images: Record<string, Buffer> }>({
  images: [async ({ browser }, use) => use(await demo.renderImages(browser)), { scope: 'worker' }],
  // oxlint-disable-next-line no-empty-pattern -- Playwright verlangt hier ein Objektmuster
  isApp: async ({}, use, info) => use(info.project.name.startsWith('app')),
  signedIn: [true, { option: true }],
  // Server, Anmeldung und Uhr vor jedem Test
  server: [
    async ({ context, page, images, isApp, signedIn }, use) => {
      const state = { online: true }
      await demo.serve(context, images, state)
      // Karte ohne Netz: leerer Stil, damit sie lädt und nichts von aussen abhängt
      await context.route('https://tiles.openfreemap.org/**', (r) => r.fulfill({ json: { version: 8, sources: {}, layers: [] }, headers: CORS }))
      if (isApp) await demo.bridge(context, state)
      await page.clock.setFixedTime(NOW)
      await page.addInitScript(
        ([key, session]) => {
          if (session) localStorage.setItem(key, session)
          for (const k of ['wayfolio-geo-granted', 'wayfolio-install-dismissed', 'lf-newsletter-hint-dismissed']) localStorage.setItem(k, '1')
        },
        [demo.SESSION_KEY, !isApp && signedIn ? JSON.stringify(demo.session()) : ''],
      )
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await use(state)
      expect(errors, 'JavaScript-Fehler auf der Seite').toEqual([])
    },
    { auto: true },
  ],
  setOnline: async ({ page, server }, use) =>
    use(async (online) => {
      server.online = online
      await page.evaluate((connected) => (window as unknown as { __net: ((s: { connected: boolean }) => void)[] }).__net.forEach((f) => f({ connected })), online)
    }),
  photo: async ({ images }, use) => use((name) => ({ name: `${name}.jpg`, mimeType: 'image/jpeg', buffer: images[name] })),
})

export const tab = (page: Page, name: string) => page.locator(`ion-tab-button[tab=${name}]:not(.ion-cloned-element)`)
export { expect }
