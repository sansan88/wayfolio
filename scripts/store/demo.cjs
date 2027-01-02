// Demo-Reise und nachgestellter Server für die Store-Bilder. Kein Zugriff auf Supabase, keine echten Reisedaten.
const { scenes, svg, avatar } = require('./scenes.cjs')

/** Eingefrorene Zeit der Aufnahmen (Reisetag 10) */
const NOW = new Date('2026-11-24T18:20:00+13:00')
const UID = '00000000-0000-4000-8000-000000000001', TRIP = '11111111-1111-4111-8111-111111111111'
const TOKEN = 'a'.repeat(48)
const SESSION_KEY = 'sb-fmafhdivuooqfixoozmi-auth-token'
const PEOPLE = { mia: { display_name: 'Mia', avatar_path: 'mia.jpg' }, jonas: { display_name: 'Jonas', avatar_path: 'jonas.jpg' } }

// [Tag, Uhrzeit, Zeitzone, Ort, Breite, Länge, Person, Titel, Text, Bilder]
const DAYS = [
  ['2026-11-15', '09:40', '+01:00', 'Zürich, Schweiz', 47.3667, 8.5417, 'mia', 'Und los', 'Rucksäcke gepackt, Schlüssel abgegeben. Ein letzter Blick auf den See, dann zum Flughafen.', ['zuerich']],
  ['2026-11-16', '17:10', '+04:00', 'Dubai, Vereinigte Arabische Emirate', 25.1972, 55.2744, 'jonas', 'Zwischenhalt', 'Ein Nachmittag Wüste statt Wartehalle. 34 Grad, und wir haben die Winterjacken im Handgepäck.', ['dubai']],
  ['2026-11-17', '15:30', '+13:00', 'Auckland, Neuseeland', -36.8485, 174.7633, 'mia', 'Angekommen', 'Vierundzwanzig Stunden später: Salzluft, Segelboote und ein erster Flat White gegen den Jetlag.', ['auckland', 'kaffee']],
  ['2026-11-18', '11:20', '+13:00', 'Hauraki Gulf, Neuseeland', -36.6, 175.05, 'jonas', null, 'Sie sind einfach neben dem Boot aufgetaucht. Niemand hat etwas gesagt.', ['delfine']],
  ['2026-11-19', '20:05', '+13:00', 'Piha, Neuseeland', -36.9545, 174.4713, 'mia', null, 'Schwarzer Sand, warmer Wind. Wir sind geblieben, bis die Sonne weg war.', ['piha', 'camper']],
  ['2026-11-20', '13:45', '+13:00', 'Hahei, Neuseeland', -36.8424, 175.8064, 'jonas', 'Bucht für uns allein', 'Vierzig Minuten zu Fuss, dafür kaum jemand da. Das Wasser ist kälter, als es aussieht.', ['bucht']],
  ['2026-11-21', '10:15', '+13:00', 'Matamata, Neuseeland', -37.8106, 175.7625, 'mia', null, 'Mehr Schafe als Autos. Eines hat Jonas’ Apfel gegessen.', ['schafe']],
  ['2026-11-22', '14:50', '+13:00', 'Rotorua, Neuseeland', -38.1368, 176.2497, 'jonas', 'Unter Riesen', 'Mammutbäume, Farne und ein Weg, der jedes Geräusch schluckt. Am Abend noch auf den Nachtmarkt.', ['farne', 'markt']],
  ['2026-11-23', '12:30', '+13:00', 'Tongariro, Neuseeland', -39.1333, 175.65, 'mia', 'Neunzehn Kilometer', 'Die Beine sind müde, der Kopf ist leer. Oben lagen zwei Seen, so grün wie aus dem Malkasten.', ['tongariro']],
  ['2026-11-24', '16:10', '+13:00', 'Wellington, Neuseeland', -41.2866, 174.7756, 'jonas', null, 'Wind, Kaffee und kleine Holzhäuser am Hang. Hier bleiben wir ein paar Tage.', ['wellington', 'kaffee']],
]
const id = (kind, i) => `${kind}0000000-0000-4000-8000-${String(i).padStart(12, '0')}`
const rows = DAYS.map(([day, time, tz, place, lat, lon, who, title, text, pics], i) => ({
  id: id(1, i), checkin: id(2, i), at: new Date(`${day}T${time}:00${tz}`).toISOString(), place, lat, lon, who, title, text, pics,
}))
const media = rows.flatMap((r) => r.pics.map((p, k) => ({ id: id(3, `${r.id.slice(-2)}${k}`), post: r.id, k, storage_path: `${r.id}/${k}/${p}.jpg`, at: new Date(Date.parse(r.at) - k * 60_000).toISOString(), place: r.place })))
/** nur in der Galerie, ohne Beitrag: Ausschnitte der Szenen des Tages */
const extra = rows.flatMap((r) => scenes.filter((s) => r.pics.some((p) => s.startsWith(`${p}-`))).map((s, k) => ({ id: id(4, `${r.id.slice(-2)}${k}`), post: null, storage_path: `${r.id}/x${k}/${s}.jpg`, at: new Date(Date.parse(r.at) - (k + 5) * 60_000).toISOString(), place: r.place })))
const route = rows.map((r) => ({ id: r.checkin, lon: r.lon, lat: r.lat, place_name: r.place, recorded_at: r.at }))
const trip = {
  id: TRIP, owner_id: UID, title: 'Ans andere Ende', description: null, starts_on: '2026-11-15', ends_on: null, location_delay_minutes: 0,
  reminder_days: 3, share_tips: true, plan: 'backpacker', is_public: false, created_at: '2026-11-14T08:00:00Z',
}
// Echte Orte in Wellington mit ihren Koordinaten
const NEARBY = [
  ['Te Papa Tongarewa', -41.2905, 174.7821], ['Wellington Cable Car', -41.2847, 174.7747], ['Botanischer Garten Wellington', -41.2829, 174.7667],
  ['Mount Victoria (Wellington)', -41.2961, 174.7944], ['Zealandia (Naturreservat)', -41.2904, 174.7531], ['Weta Workshop', -41.3059, 174.8236],
  ['Old Saint Paul’s', -41.2752, 174.7802], ['Beehive (Neuseeland)', -41.2784, 174.7767], ['Matiu/Somes Island', -41.2583, 174.8655], ['Red Rocks (Wellington)', -41.3558, 174.7269],
].map(([title, lat, lon], i) => ({ key: `de:${i}`, title, detail: 'Wikipedia', url: 'https://de.wikipedia.org/', lat, lon }))

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const user = { id: UID, email: 'mia@example.com', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: { has_password: true }, created_at: '2026-11-01T08:00:00Z' }
const session = () => {
  const exp = Math.floor(NOW / 1000) + 30 * 86400
  return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: UID, aud: 'authenticated', role: 'authenticated', exp })}.x`, refresh_token: 'demo', token_type: 'bearer', expires_in: 30 * 86400, expires_at: exp, user }
}

/** Illustrationen einmal als JPEG rechnen */
const renderImages = async (browser) => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } })
  const out = {}
  for (const [name, source] of [...scenes.map((s) => [s, svg(s)]), ['mia', avatar('M', '#c9714f')], ['jonas', avatar('J', '#4f7f92')]]) {
    await page.setContent(`<body style="margin:0"><img style="display:block" src="data:image/svg+xml;base64,${Buffer.from(source).toString('base64')}">`)
    out[name] = await page.locator('img').screenshot({ type: 'jpeg', quality: 92 })
  }
  await page.close()
  return out
}

const signed = (bucket, path) => `/object/sign/${bucket}/${path}?token=demo`
const STORAGE = 'https://fmafhdivuooqfixoozmi.supabase.co/storage/v1'
const block = (m, full) => ({ id: `${m.id}b`, position: m.k + 1, kind: 'photo', text_content: null, url: null, ...full(m) })

/** Server nachstellen: Reise, Beiträge, Bilder, Follower-Ansicht. Karten kommen echt von OpenFreeMap. */
const serve = (ctx, images, state) =>
  ctx.route((u) => u.hostname !== 'localhost' && u.hostname !== 'tiles.openfreemap.org', async (r) => {
    const q = r.request(), u = new URL(q.url()), m = q.method()
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
    const J = (json, status = 200) => r.fulfill({ json, status, headers })
    if (!state.online) return r.abort('internetdisconnected')
    if (m === 'OPTIONS') return r.fulfill({ status: 200, headers })
    if (u.hostname.includes('nominatim')) return J({ name: 'Wellington', address: { city: 'Wellington', country: 'Neuseeland', country_code: 'nz' } })
    if (!u.hostname.endsWith('.supabase.co')) return r.abort()
    if (u.pathname.startsWith('/auth/v1/token')) return J(session())
    if (u.pathname.startsWith('/auth')) return J(user)
    if (u.pathname.endsWith('/functions/v1/nearby')) return J({ items: NEARBY })
    if (u.pathname.endsWith('/functions/v1/follower-api')) {
      const abs = (p) => STORAGE + signed('media', p)
      return J({
        trip, follower: null, subscription: null, route,
        posts: [...rows].reverse().map((p) => ({
          id: p.id, kind: 'feed', title: p.title, published_at: p.at, story_expires_at: null, place_name: p.place, checkin_id: p.checkin,
          author_name: PEOPLE[p.who].display_name, author_avatar: STORAGE + signed('avatars', PEOPLE[p.who].avatar_path), reactions: {}, replies: [],
          blocks: [{ position: 0, kind: 'text', text: p.text, url: null, mediaUrl: null }, ...media.filter((x) => x.post === p.id).map((x) => ({ position: x.k + 1, kind: 'photo', text: null, url: null, mediaUrl: abs(x.storage_path), thumbUrl: abs(x.storage_path), viewUrl: abs(x.storage_path), ratio: 1 }))],
        })),
      })
    }
    if (u.pathname.startsWith('/functions')) return J({})
    const sign = u.pathname.match(/\/object\/sign\/(media|avatars)$/)
    if (sign && m === 'POST') return J(q.postDataJSON().paths.map((path) => ({ path, signedURL: signed(sign[1], path) })))
    // signiert ansehen oder mit Anmeldung laden (Bild für Instagram)
    if (u.pathname.includes('/object/')) return r.fulfill({ body: images[u.pathname.split('/').pop().replace('.jpg', '')], contentType: 'image/jpeg', headers })
    const table = u.pathname.split('/rest/v1/')[1]
    const one = (q.headers().accept || '').includes('vnd.pgrst.object')
    if (table === 'rpc/trip_checkins') return J(route)
    if (table === 'trips') return J(one ? trip : [trip])
    if (table === 'profiles') { const me = { id: UID, ...PEOPLE.mia, ai_enabled_at: '2026-11-15T08:00:00Z', ai_style: null }; return J(one ? me : [me]) }
    if (table === 'media') return J([...media, ...extra].sort((a, b) => b.at.localeCompare(a.at)).map((x) => ({ id: x.id, kind: 'photo', storage_path: x.storage_path, taken_at: x.at, taken_place: x.place, created_at: x.at, variants: { thumb: x.storage_path, feed: x.storage_path, w: 1200, h: 1200 } })))
    if (table === 'posts' && !one)
      return J([...rows].reverse().map((p) => ({
        id: p.id, trip_id: TRIP, created_at: p.at, kind: 'feed', title: p.title, published_at: p.at, story_expires_at: null, author: PEOPLE[p.who], checkin: { id: p.checkin, place_name: p.place }, reactions: [], replies: [],
        post_blocks: [{ id: `${p.id}t`, position: 0, kind: 'text', text_content: p.text, url: null, media: null }, ...media.filter((x) => x.post === p.id).map((x) => block(x, () => ({ media: { id: x.id, storage_path: x.storage_path, variants: { thumb: x.storage_path, feed: x.storage_path, w: 1200, h: 1200 } } })))],
      })))
    return J(one ? null : [])
  })

/** Capacitor-Brücke nachstellen, damit die Web-App sich wie die iOS-App verhält */
const bridge = async (ctx, state) => {
  const prefs = new Map([[SESSION_KEY, JSON.stringify(session())]])
  await ctx.exposeFunction('__pref', (op, k, v) => (op === 'get' ? (prefs.get(k) ?? null) : void (op === 'set' ? prefs.set(k, v) : prefs.delete(k))))
  await ctx.exposeFunction('__online', () => state.online)
  await ctx.addInitScript(() => {
    const files = new Map()
    window.__net = []
    const impl = {
      Filesystem: {
        writeFile: async ({ path, data }) => (files.set(path, data), { uri: path }),
        readFile: async ({ path }) => { if (!files.has(path)) throw new Error('File does not exist'); return { data: files.get(path) } },
        copy: async ({ from, to }) => (files.set(to, files.get(from)), { uri: to }),
        rmdir: async () => {}, readdir: async () => ({ files: [] }), deleteFile: async () => {}, stat: async () => ({ size: 0 }),
      },
      Preferences: { get: async ({ key }) => ({ value: await window.__pref('get', key) }), set: ({ key, value }) => window.__pref('set', key, value), remove: ({ key }) => window.__pref('rm', key) },
      Network: { getStatus: async () => ({ connected: await window.__online() }) },
      Geolocation: {
        checkPermissions: async () => ({ location: 'granted', coarseLocation: 'granted' }), requestPermissions: async () => ({ location: 'granted' }),
        clearWatch: async () => {},
      },
      App: {}, Keyboard: {}, StatusBar: { setStyle: async () => {} }, Haptics: {},
    }
    window.CapacitorCustomPlatform = { name: 'ios' }
    window.Capacitor = {
      PluginHeaders: Object.entries(impl).map(([name, m]) => ({ name, methods: [...Object.keys(m).map((x) => ({ name: x, rtype: 'promise' })), ...['addListener', 'watchPosition'].map((x) => ({ name: x, rtype: 'callback' })), { name: 'removeListener' }] })),
      nativePromise: async (plugin, method, options) => impl[plugin][method](options),
      nativeCallback: (plugin, method, options, cb) => { if (plugin === 'Network' && method === 'addListener') window.__net.push(cb); if (method === 'watchPosition') setTimeout(() => cb({ timestamp: Date.now(), coords: { latitude: -41.2866, longitude: 174.7756, accuracy: 8 } }), 50); return Promise.resolve('1') },
    }
  })
}

module.exports = { NOW, TOKEN, SESSION_KEY, session, renderImages, serve, bridge }
