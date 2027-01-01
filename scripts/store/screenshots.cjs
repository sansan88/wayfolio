#!/usr/bin/env node
// Store-Bilder für den App Store: node scripts/store/screenshots.cjs [iphone-69|iphone-63|ipad-13] [bild …]
// Braucht den Produktions-Build unter http://localhost:4173 (siehe README, «App Store»).
const { chromium } = require('playwright')
const { mkdirSync, readFileSync } = require('node:fs')
const { join } = require('node:path')
const { NOW, TOKEN, renderImages, serve, bridge } = require('./demo.cjs')

const URL0 = 'http://localhost:4173/'
const OUT = join(__dirname, '../../resources/store/de')

/** store = Leinwand (× Dichte = verlangte Grösse), screen = Gerät, frame = Breite des Geräts auf der Leinwand */
const SLOTS = {
  'iphone-69': { store: [440, 956], dpr: 3, screen: [402, 874], frame: 352, radius: 52, bezel: 9, insets: { top: 62, bottom: 34 }, title: 33, sub: 16.5, top: 34 }, // 1320 × 2868
  'iphone-63': { store: [402, 874], dpr: 3, screen: [402, 874], frame: 322, radius: 48, bezel: 8, insets: { top: 62, bottom: 34 }, title: 30, sub: 15, top: 31 }, // 1206 × 2622
  'ipad-13': { store: [1032, 1376], dpr: 2, screen: [1032, 1376], frame: 832, radius: 34, bezel: 16, insets: { top: 32, bottom: 20 }, title: 52, sub: 25, top: 48 }, // 2064 × 2752
}
/** Hintergründe aus der Produktseite: Sand, Mint, Ocker, Salbei, Lehm … */
const BG = { sand: '#f3e8d8', mint: '#d5eee4', ocker: '#f6e2b8', salbei: '#dfe7d6', lehm: '#f3d5c5', nacht: '#1f2b40' }

/** iOS bringt «Iowan Old Style» mit, andere Systeme nicht: überall dieselbe Schrift, damit jeder Lauf gleich aussieht */
const FONTS = [['400', 'normal'], ['600', 'normal'], ['700', 'normal'], ['400', 'italic'], ['600', 'italic'], ['700', 'italic']]
  .map(([weight, style]) => {
    const file = require.resolve(`@fontsource/gelasio/files/gelasio-latin-${weight}-${style}.woff2`)
    return `@font-face{font-family:'Iowan Old Style';font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${readFileSync(file).toString('base64')})}`
  })
  .join('')
const useFonts = async (page) => {
  await page.addStyleTag({ content: FONTS })
  await page.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())))
}

const tap = (page, name) => page.getByRole('button', { name }).last().click()
const settled = async (page) => {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForFunction(() => [...document.images].every((i) => i.complete)).catch(() => {})
  await page.waitForTimeout(900)
}
const compose = async (page, images, text, pics) => {
  await page.getByRole('button', { name: 'Erfassen' }).click()
  await page.locator('ion-modal ion-textarea textarea').first().fill(text)
  await page.locator('ion-modal input[type=file]').first().setInputFiles(pics.map(([n, name]) => ({ name, mimeType: 'image/jpeg', buffer: images[n] })))
  await page.waitForTimeout(1500)
}
const openTab = (path) => async (page) => { await page.goto(URL0 + path); await settled(page) }

const SHOTS = [
  { slug: 'tagebuch', bg: 'sand', title: 'Euer Reisetagebuch', sub: 'Ein Foto, ein Satz. Mehr braucht ein Tag nicht.', run: openTab('feed') },
  {
    slug: 'beitrag', bg: 'mint', title: 'Festhalten, weiterreisen', sub: 'Ort und Zeit kommen aus dem Foto oder vom Gerät.', modal: true,
    run: async (page, { images }) => {
      await openTab('feed')(page)
      await compose(page, images, 'Am Morgen ins Te Papa, danach Kaffee mit Blick auf den Hafen.', [['wellington', 'IMG_4812.jpg'], ['kaffee', 'IMG_4815.jpg'], ['markt', 'IMG_4820.jpg']])
      await page.evaluate(() => document.activeElement?.blur())
      await page.waitForTimeout(600)
    },
  },
  {
    slug: 'karte', bg: 'ocker', title: 'Eure Route auf der Karte', sub: 'Jeder Ort wird ein Punkt mit Foto.',
    run: async (page) => { 
      await openTab('karte')(page)
      await page.locator('.map-photo').first().waitFor()
      // ganze Nordinsel zeigen: zwei Stufen hinaus, dann nach unten ziehen
      for (let i = 0; i < 2; i++) { await page.locator('.maplibregl-ctrl-zoom-out').click(); await page.waitForTimeout(700) }
      const { width, height } = page.viewportSize()
      await page.mouse.move(width * 0.3, height * 0.4)
      await page.mouse.down()
      await page.mouse.move(width * 0.28, height * 0.66, { steps: 12 })
      await page.mouse.up()
      await page.waitForTimeout(3500)
      await settled(page)
    },
  },
  {
    slug: 'ohne-netz', bg: 'nacht', dark: true, title: 'Auch im Funkloch', sub: 'Ohne Netz schreiben. Hochgeladen wird, sobald ihr online seid.',
    run: async (page, { images, setOnline }) => {
      await openTab('feed')(page)
      await setOnline(false)
      const queued = [['Kein Empfang, dafür tausend Sterne. Morgen mehr.', 'camper'], ['Kaffee vom Gaskocher, Nebel über dem Tal.', 'kaffee']]
      for (const [i, [text, pic]] of queued.entries()) {
        await compose(page, images, text, [[pic, `IMG_483${i}.jpg`]])
        await tap(page, 'Posten')
        await page.locator('.feed__queued ion-item').nth(i).waitFor()
        await page.locator('ion-toast').waitFor({ state: 'detached' })
      }
      await page.waitForTimeout(600)
    },
  },
  { slug: 'mitlesen', bg: 'salbei', web: true, title: 'Daheim lesen sie mit', sub: 'Per Link im Browser, ohne App und ohne Konto.', run: openTab(`t/${TOKEN}`) },
  { slug: 'galerie', bg: 'lehm', title: 'Alle Fotos, Tag für Tag', sub: 'Die ganze Reise zum Durchblättern.', run: openTab('galerie') },
  {
    slug: 'in-der-naehe', bg: 'mint', title: 'Was gibt es hier?', sub: 'Tipps rund um euren Standort.', modal: true,
    run: async (page) => {
      await openTab('feed')(page)
      await page.getByLabel('In der Nähe entdecken').click()
      await page.waitForTimeout(900)
      await page.locator('ion-modal ion-segment-button', { hasText: 'Wikipedia' }).click()
      await settled(page)
    },
  },
  {
    slug: 'story-bild', bg: 'ocker', title: 'Ein Bild für eure Story', sub: 'Einmal erfassen, überall teilen.', modal: true,
    run: async (page) => {
      await page.goto(URL0 + 'feed')
      await settled(page)
      await page.getByLabel(/teilen/i).filter({ visible: true }).nth(1).click()
      await useFonts(page)
      await page.getByText('Bild für Instagram').click()
      await page.locator('.share-image__preview img').waitFor()
      await settled(page)
    },
  },
]

const statusBar = (slot, light) => {
  const c = light ? '#fff' : '#111'
  const icons = `<svg width="66" height="14" viewBox="0 0 66 14" fill="${c}"><rect x="0" y="8" width="3" height="5" rx="1"/><rect x="5" y="5.5" width="3" height="7.5" rx="1"/><rect x="10" y="3" width="3" height="10" rx="1"/><rect x="15" y="0" width="3" height="13" rx="1"/><path d="M31 2.2c2.6 0 5 1 6.800 2.700l-1.500 1.600a7.600 7.600 0 0 0-10.600 0l-1.500-1.600A9.800 9.800 0 0 1 31 2.200Zm0 4c1.500 0 2.900.6 3.900 1.500L31 12 27.100 7.700C28.100 6.800 29.500 6.200 31 6.200Z"/><rect x="43" y="1" width="19" height="11" rx="3.200" fill="none" stroke="${c}" opacity=".5"/><rect x="44.800" y="2.800" width="15.400" height="7.400" rx="1.800"/><rect x="63.200" y="4.600" width="1.500" height="3.800" rx=".8" opacity=".5"/></svg>`
  const phone = slot.insets.top > 40
  return `<div style="position:absolute;inset:0 0 auto;height:${slot.insets.top}px;display:flex;align-items:center;justify-content:space-between;padding:${phone ? '6px 32px 0 50px' : '0 22px'};font:600 ${phone ? 17 : 14}px Inter,-apple-system,'Helvetica Neue',Arial,sans-serif;color:${c}"><span>18:20</span>${icons}</div>${phone ? '<div style="position:absolute;top:13px;left:50%;margin-left:-62px;width:124px;height:36px;border-radius:20px;background:#000"></div>' : ''}`
}

/** Aufnahme im Geräterahmen mit Überschrift; die App selbst bleibt unverändert */
const poster = (slot, shot, png) => {
  const [w, h] = slot.store, [sw, sh] = slot.screen, k = slot.frame / sw
  const ink = shot.dark ? '#fbf6ee' : '#2b2420', soft = shot.dark ? '#c6cfdd' : '#6a5d53'
  return `<body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${BG[shot.bg]};display:flex;flex-direction:column;align-items:center">
  <header style="padding-top:${slot.top}px;text-align:center;flex:1">
    <h1 style="margin:0;font:600 ${slot.title}px/1.12 'Iowan Old Style','Palatino Linotype',Palatino,'TeX Gyre Pagella',Georgia,'DejaVu Serif',serif;color:${ink};letter-spacing:-.01em">${shot.title}</h1>
    <p style="margin:${slot.title * 0.3}px auto 0;max-width:${w * 0.8}px;font:400 ${slot.sub}px/1.35 Inter,-apple-system,'Helvetica Neue',Arial,sans-serif;color:${soft};text-wrap:balance">${shot.sub}</p>
  </header>
  <div style="flex:none;margin-bottom:${slot.top * 0.75}px;padding:${slot.bezel}px;border-radius:${slot.radius + slot.bezel}px;background:#1a1716;box-shadow:0 18px 50px rgb(43 36 32 / .28)">
    <div style="position:relative;width:${slot.frame}px;height:${sh * k}px;border-radius:${slot.radius}px;overflow:hidden">
      <img style="display:block;width:100%;height:100%" src="data:image/png;base64,${png.toString('base64')}">
      <div style="position:absolute;top:0;left:0;width:${sw}px;height:${sh}px;transform:scale(${k});transform-origin:0 0">${statusBar(slot, shot.light)}<div style="position:absolute;bottom:8px;left:50%;width:140px;margin-left:-70px;height:5px;border-radius:3px;background:#111"></div></div>
    </div>
  </div></body>`
}

const capture = async (browser, images, name, index) => {
  const slot = SLOTS[name], shot = { ...SHOTS[index] }, state = { online: true }
  const [width, height] = slot.screen
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: slot.dpr, colorScheme: shot.dark ? 'dark' : 'light', locale: 'de-CH', timezoneId: 'Pacific/Auckland', serviceWorkers: 'block', hasTouch: true })
  await serve(ctx, images, state)
  if (!shot.web) await bridge(ctx, state)
  const page = await ctx.newPage()
  page.setDefaultTimeout(15_000)
  await page.clock.setFixedTime(NOW)
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: slot.insets })
  // Hinweise, die nur beim ersten Öffnen erscheinen
  await page.addInitScript(() => { localStorage.setItem('wayfolio-geo-granted', '1'); localStorage.setItem('lf-share-theme', 'foto'); localStorage.setItem('lf-newsletter-hint-dismissed','1'); localStorage.setItem('wayfolio-install-dismissed','1') })
  const setOnline = async (v) => { state.online = v; await page.evaluate((c) => window.__net.forEach((f) => f({ connected: c })), v); await page.waitForTimeout(400) }
  await shot.run(page, { images, setOnline })
  // iPhone: hinter einem Karten-Dialog ist der obere Rand schwarz
  shot.light = shot.dark || (shot.modal && name.startsWith('iphone'))
  const png = await page.screenshot({ animations: 'disabled' })
  await ctx.close()

  const stage = await browser.newPage({ viewport: { width: slot.store[0], height: slot.store[1] }, deviceScaleFactor: slot.dpr })
  await stage.setContent(poster(slot, shot, png))
  await useFonts(stage)
  await stage.waitForTimeout(200)
  const file = join(OUT, name, `${String(index + 1).padStart(2, '0')}-${shot.slug}.jpg`)
  await stage.screenshot({ path: file, type: 'jpeg', quality: 95 })
  await stage.close()
  console.log(file)
}

const main = async () => {
  const args = process.argv.slice(2)
  const slots = Object.keys(SLOTS).filter((s) => !args.some((a) => a in SLOTS) || args.includes(s))
  const wanted = args.filter((a) => !(a in SLOTS))
  const browser = await chromium.launch()
  const images = await renderImages(browser)
  const jobs = slots.flatMap((slot) => SHOTS.map((shot, i) => ({ slot, shot, i }))).filter(({ shot }) => !wanted.length || wanted.includes(shot.slug))
  slots.forEach((slot) => mkdirSync(join(OUT, slot), { recursive: true }))
  let failed = 0
  // vier Aufnahmen gleichzeitig
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const { slot, shot, i } = job
        await capture(browser, images, slot, i).catch((e) => { failed++; console.error(`${slot} ${shot.slug}: ${e.message.split('\n').slice(0, 4).join(' ')}`) })
      }
    }),
  )
  await browser.close()
  process.exit(failed ? 1 : 0)
}
void main()
