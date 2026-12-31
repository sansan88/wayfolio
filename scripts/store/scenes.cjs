// Illustrationen der Demo-Reise (statt Fotos): flache Landschaften in den Farben von Little Footnotes.
// Keine Fotos von echten Reisen oder Personen, siehe CLAUDE.md.
const W = 1200, H = 1200

/** Reproduzierbarer Zufall, damit jeder Lauf dieselben Bilder liefert */
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const sky = (id, ...stops) =>
  `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`
/** Weicher Hügelzug über die ganze Breite */
const hills = (seed, y, amp, color, n = 5) => {
  const r = rng(seed), step = W / n
  let d = `M0 ${H}V${y + (r() - 0.5) * amp}`, py = y
  for (let i = 1; i <= n; i++) {
    const ny = y + (r() - 0.5) * 2 * amp
    d += `C${(i - 0.5) * step} ${py},${(i - 0.5) * step} ${ny},${i * step} ${ny}`
    py = ny
  }
  return `<path d="${d}V${H}Z" fill="${color}"/>`
}
/** Zackiger Bergzug */
const peaks = (seed, y, amp, color, n = 7) => {
  const r = rng(seed)
  let d = `M0 ${H}V${y}`
  for (let i = 0; i < n; i++) d += `L${((i + 0.5) * W) / n} ${y - amp * (0.4 + 0.6 * r())}L${((i + 1) * W) / n} ${y - amp * 0.25 * r()}`
  return `<path d="${d}V${H}Z" fill="${color}"/>`
}
const sun = (x, y, r, c = '#fff3d6', o = 0.9) => `<circle cx="${x}" cy="${y}" r="${r * 1.7}" fill="${c}" opacity="${o * 0.25}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`
const cloud = (x, y, s = 1, o = 0.75) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${o}"><rect x="-110" y="-10" width="220" height="44" rx="22"/><circle cx="-40" cy="-12" r="42"/><circle cx="26" cy="-24" r="54"/></g>`
const sea = (y, c, line = '#fff', seed = 3) => {
  const r = rng(seed)
  let s = `<rect y="${y}" width="${W}" height="${H - y}" fill="${c}"/>`
  for (let i = 0; i < 26; i++) { const yy = y + 20 + r() * (H - y - 30); const w = 40 + r() * 150; s += `<rect x="${r() * W - 60}" y="${yy}" width="${w}" height="${4 + (yy - y) / 90}" rx="4" fill="${line}" opacity=".28"/>` }
  return s
}
const birds = (x, y, c = '#2b2420') => [[0, 0, 1], [70, -34, 0.8], [130, 12, 0.7]].map(([a, b, k]) => `<path transform="translate(${x + a} ${y + b}) scale(${k})" d="M-34 -8Q-16 -26 0 0Q16 -26 34 -8" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" opacity=".6"/>`).join('')
const pine = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><rect x="-7" y="-20" width="14" height="40"/><path d="M0 -190L50 -96H-50ZM0 -150L62 -50H-62ZM0 -100L74 0H-74Z"/></g>`
const house = (x, y, s, wall, roof, door = '#fff8ec') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-50" y="-70" width="100" height="70" fill="${wall}"/><path d="M-62 -66L0 -122L62 -66Z" fill="${roof}"/><rect x="24" y="-118" width="16" height="36" fill="${roof}"/><rect x="-34" y="-52" width="26" height="26" fill="${door}"/><rect x="8" y="-46" width="26" height="46" fill="${door}"/></g>`
const sail = (x, y, s, c = '#fffaf0') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 -170V-14H-86Z" fill="${c}"/><path d="M8 -140V-14H66Z" fill="${c}" opacity=".85"/><path d="M-92 0H84L58 38H-64Z" fill="#8a4a35"/></g>`
const palm = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${c}" stroke-linecap="round"><path d="M0 0Q-14 -120 14 -230" stroke-width="16"/>${[[-120, -200], [-96, -280], [0, -330], [110, -290], [136, -206]].map(([a, b]) => `<path d="M14 -230Q${a * 0.6} ${b - 40} ${a} ${b}" stroke-width="18"/>`).join('')}</g>`
const camper = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-210 -40V-170Q-210 -214 -166 -214H96Q132 -214 150 -184L190 -118Q214 -110 214 -84V-40Z" fill="#fff8ec"/>
  <path d="M-210 -96H206Q214 -92 214 -84V-40H-210Z" fill="#11a683"/>
  <rect x="-176" y="-184" width="84" height="62" rx="10" fill="#ffd98a"/><rect x="-74" y="-184" width="84" height="62" rx="10" fill="#ffd98a"/>
  <path d="M34 -184H96Q112 -184 122 -168L148 -122H34Z" fill="#ffe7b5"/><rect x="-190" y="-236" width="240" height="22" rx="10" fill="#c9714f"/>
  <circle cx="-120" cy="-36" r="42" fill="#2b2420"/><circle cx="-120" cy="-36" r="18" fill="#e6d8c4"/><circle cx="120" cy="-36" r="42" fill="#2b2420"/><circle cx="120" cy="-36" r="18" fill="#e6d8c4"/></g>`
const sheep = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><g fill="#fffaf0"><circle cx="-28" cy="-34" r="26"/><circle cx="0" cy="-44" r="30"/><circle cx="28" cy="-34" r="26"/><rect x="-46" y="-40" width="92" height="30" rx="15"/></g><ellipse cx="52" cy="-44" rx="17" ry="13" fill="#3a322c"/><path d="M-22 -12V8M20 -12V8" stroke="#3a322c" stroke-width="8"/></g>`
const stars = (seed, n = 120, maxY = 760) => { const r = rng(seed); return Array.from({ length: n }, () => `<circle cx="${r() * W}" cy="${r() * maxY}" r="${1.5 + r() * 3.4}" fill="#fff" opacity="${0.35 + r() * 0.6}"/>`).join('') }

const S = {
  zuerich: () => sky('a', '#9fcfe6', '#d9ecef', '#f8ead2') + sun(930, 250, 80) + cloud(260, 220) + cloud(640, 330, 0.7) + peaks(11, 640, 250, '#b7cbd8', 8) + peaks(5, 690, 170, '#8fabbd', 6) + hills(8, 730, 34, '#6d8f78') +
    [90, 200, 330, 760, 880, 1010, 1120].map((x, i) => house(x, 806, 0.86 + (i % 3) * 0.12, ['#f3dcc0', '#fff3e0', '#e8c4a4'][i % 3], ['#b05c3f', '#9c4f38'][i % 2])).join('') +
    `<g fill="#f6e7d0"><rect x="470" y="560" width="62" height="250"/><rect x="590" y="560" width="62" height="250"/></g><g fill="#5f7f8c"><path d="M462 566Q501 470 540 566Z"/><path d="M582 566Q621 470 660 566Z"/></g><path d="M501 520V470M621 520V470" stroke="#5f7f8c" stroke-width="8"/>` +
    sea(806, '#5f9fb8') + sail(300, 1010, 0.8) + sail(890, 950, 0.55),
  dubai: () => sky('b', '#f6b86a', '#f9d39a', '#fdeccb') + sun(300, 380, 110, '#fff6df') +
    `<g fill="#d99a63" opacity=".75"><path d="M806 920V520L826 330L838 180L850 330L872 520V920Z"/><rect x="690" y="560" width="70" height="380"/><rect x="920" y="500" width="78" height="440"/><path d="M590 940V640L650 600V940Z"/><rect x="1030" y="620" width="84" height="320"/></g>` +
    hills(21, 830, 60, '#e8a35c', 3) + hills(14, 930, 80, '#d98a49', 3) + hills(4, 1060, 70, '#c47339', 2) + palm(190, 960, 1.15, '#7a4a2a') + palm(330, 1000, 0.8, '#7a4a2a'),
  auckland: () => sky('c', '#7fc3d6', '#bfe3e0', '#fbe6c6') + sun(220, 260, 74) + cloud(900, 210) + hills(31, 720, 50, '#8db7a0', 4) +
    `<g fill="#4f7f92"><rect x="330" y="610" width="90" height="230"/><rect x="430" y="540" width="80" height="300"/><rect x="520" y="640" width="70" height="200"/><rect x="700" y="570" width="86" height="270"/><rect x="796" y="630" width="104" height="210"/><rect x="910" y="680" width="80" height="160"/></g><g fill="#fff4dc"><path d="M632 840L640 360H652L660 840Z"/><path d="M612 372H680L668 332H624Z"/><rect x="642" y="190" width="8" height="150"/></g>` +
    sea(836, '#3f8fa6') + sail(250, 1000, 0.95) + sail(760, 1070, 1.15) + sail(1030, 930, 0.6),
  delfine: () => sky('d', '#8ed0dd', '#d6efe9') + sun(900, 230, 70) + cloud(300, 250, 0.9) + hills(9, 540, 40, '#9cc3a8', 4) + sea(560, '#2f86a3') +
    [[380, 760, 1.25, -14], [740, 880, 1.6, -10]].map(([x, y, s, r]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-170 40Q-110 -70 20 -76Q50 -122 74 -124Q70 -92 84 -66Q150 -44 190 6Q150 0 118 4Q20 -8 -96 44Q-120 60 -158 90Q-156 60 -170 40Z" fill="#1f5f7a"/><path d="M118 4Q20 -8 -96 44Q20 20 118 4Z" fill="#d6ecee"/><circle cx="126" cy="-22" r="6" fill="#0d2f3d"/></g><path d="M${x - 230} ${y + 92}q60 -46 120 0t120 0t120 0t120 0" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".75"/>`).join(''),
  piha: () => sky('e', '#e8744f', '#f5a868', '#fbd9a0') + sun(780, 520, 120, '#fff0cc') + birds(260, 280, '#5a2c22') + sea(640, '#d9825a', '#ffe9c8', 8) + `<path d="M150 760Q180 560 280 470Q340 420 410 470Q470 540 520 640Q560 720 590 770Z" fill="#5a3a3a"/><path d="M280 470Q340 420 410 470Q440 505 462 544Q400 520 350 560Q310 520 250 502Z" fill="#7b8a5c"/>` +
    `<path d="M0 930Q300 850 640 940T1200 900V1200H0Z" fill="#ffe3bd" opacity=".85"/><path d="M0 970Q300 890 640 980T1200 940V1200H0Z" fill="#4a3434"/>`,
  camper: () => sky('f', '#16243f', '#274063', '#5d6f86') + stars(5) + `<circle cx="930" cy="220" r="66" fill="#fdf0cf"/><circle cx="904" cy="204" r="60" fill="#1c2c49"/>` + peaks(17, 760, 210, '#22344f', 6) + hills(6, 850, 40, '#1f3b3c', 4) + pine(140, 930, 1.3, '#142b2c') + pine(260, 950, 0.95, '#183233') + pine(1090, 930, 1.45, '#142b2c') + hills(2, 960, 24, '#2c4a3d', 3) +
    `<ellipse cx="600" cy="1010" rx="420" ry="46" fill="#ffd98a" opacity=".22"/>` + camper(590, 1010, 1.35) + `<g transform="translate(980 1040)"><path d="M-40 0L40 0M-34 -12L34 12" stroke="#6b4630" stroke-width="14" stroke-linecap="round"/><path d="M0 -84Q38 -40 22 -8H-22Q-40 -40 0 -84Z" fill="#f59b4a"/><path d="M0 -50Q18 -28 10 -8H-10Q-18 -28 0 -50Z" fill="#ffe08a"/></g>`,
  bucht: () => sky('g', '#8fd3de', '#e2f3ea') + sun(980, 200, 66) + cloud(560, 230, 0.8) + sea(560, '#3fa7b5') + `<path d="M0 420Q160 360 330 400Q520 420 560 560Q600 720 560 900Q520 760 440 690Q360 640 300 720Q250 800 250 940L0 1000Z" fill="#f0dcb8"/><path d="M0 420Q160 360 330 400Q470 414 526 492Q380 450 250 480Q110 500 0 540Z" fill="#6f9a6a"/><path d="M880 720L930 520Q970 470 1010 530L1060 720Z" fill="#ead3ab"/><path d="M905 610L930 520Q970 470 1010 530L1030 604Q970 570 905 610Z" fill="#6f9a6a"/><path d="M0 1000Q330 860 700 960T1200 940V1200H0Z" fill="#fbeacb"/><path d="M0 985Q330 845 700 945T1200 925" fill="none" stroke="#fff" stroke-width="16" opacity=".8"/>`,
  schafe: () => sky('h', '#a9d8e6', '#eef4dc') + sun(240, 230, 72) + cloud(760, 220) + cloud(1040, 320, 0.6) + hills(12, 600, 70, '#a8c98a', 3) + hills(19, 720, 90, '#87b36c', 3) + hills(27, 880, 80, '#6b9d57', 2) + pine(980, 700, 0.8, '#3f6b45') + pine(1060, 720, 1, '#3f6b45') + sheep(330, 860, 1.25) + sheep(560, 960, 1.7) + sheep(860, 900, 1.35) + sheep(210, 1070, 1.9) + `<path d="M0 1130H1200M0 1080H1200" stroke="#8a6a4a" stroke-width="12"/>` + [60, 320, 580, 840, 1100].map((x) => `<rect x="${x}" y="1040" width="22" height="160" fill="#7a5a3c"/>`).join(''),
  farne: () => { const r = rng(4); return sky('i', '#cfe6b8', '#7fae77', '#2f5f49') + Array.from({ length: 11 }, (_, i) => { const x = 30 + i * 112 + r() * 40, w = 34 + r() * 52, dark = i % 2; return `<rect x="${x}" y="0" width="${w}" height="1120" fill="${dark ? '#5b3a2c' : '#7a5140'}" opacity="${dark ? 0.95 : 0.7}"/>` }).join('') + `<path d="M430 1200Q560 940 520 760H640Q650 940 860 1200Z" fill="#d9b98a"/>` +
    [[120, 1180, 1.5], [330, 1220, 1.1], [930, 1190, 1.5], [1120, 1220, 1.2]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#1f4d38" stroke-width="13" stroke-linecap="round">${[-70, -40, -12, 16, 44, 72].map((a) => `<path d="M0 0Q${a * 1.2} -190 ${a * 3.1} ${-230 + Math.abs(a)}"/>`).join('')}</g>`).join('') },
  tongariro: () => sky('j', '#7fb6d6', '#cfe6ec', '#f6e3c8') + sun(950, 240, 70) + cloud(250, 260, 0.9) + `<path d="M64 900L470 330Q520 300 580 330L1046 900Z" fill="#6b5a5c"/><path d="M404 424L470 330Q520 300 580 330L660 430L610 470L560 420L500 480L450 420Z" fill="#fff8f0"/><path d="M640 900L930 560L1270 900Z" fill="#84696a"/>` + hills(33, 830, 34, '#a87f5c', 4) +
    `<ellipse cx="360" cy="960" rx="210" ry="52" fill="#3fb9a6"/><ellipse cx="820" cy="920" rx="150" ry="36" fill="#56c9b4"/>` + `<path d="M640 1200Q700 1080 600 1010T640 860" fill="none" stroke="#f3dcb6" stroke-width="30" stroke-linecap="round"/>` + `<g transform="translate(700 1050)"><path d="M0 -10V-70" stroke="#6b4630" stroke-width="12"/><path d="M-6 -104H70L92 -84L70 -64H-6Z" fill="#11a683"/></g>`,
  wellington: () => sky('k', '#8cc7de', '#dcefea', '#fae8cc') + sun(930, 230, 78) + cloud(330, 230) + hills(41, 560, 60, '#9dbd9a', 3) + hills(23, 660, 80, '#7ca57f', 3) +
    [[110, 700], [230, 650], [360, 700], [480, 660], [620, 720], [760, 680], [890, 720], [1020, 670], [1120, 730], [300, 800], [540, 810], [820, 820], [980, 815], [150, 810], [690, 805]].map(([x, y], i) => house(x, y, 0.82 + (i % 3) * 0.1, ['#fff3e0', '#f2c9a8', '#cfe3dd', '#f6dfae', '#e9b7a2'][i % 5], ['#b05c3f', '#4f7f92', '#7a4a3a'][i % 3])).join('') +
    sea(840, '#4591ab') + sail(330, 1040, 1) + sail(940, 990, 0.65) + `<rect x="560" y="836" width="250" height="16" fill="#7a5a3c"/><path d="M590 850V900M680 850V910M770 850V900" stroke="#7a5a3c" stroke-width="12"/>`,
  kaffee: () => `<rect width="1200" height="1200" fill="#c98f62"/>` + [0, 1, 2, 3, 4].map((i) => `<rect y="${i * 240}" width="1200" height="236" fill="${['#cf9668', '#c58a5c', '#d29c70', '#c08456', '#cb9164'][i]}"/><path d="M0 ${i * 240 + 90}Q300 ${i * 240 + 60} 600 ${i * 240 + 100}T1200 ${i * 240 + 80}" stroke="#a96f46" stroke-width="4" fill="none" opacity=".5"/>`).join('') +
    `<circle cx="520" cy="560" r="330" fill="#fff8ec"/><circle cx="520" cy="560" r="290" fill="#f1e2cd"/><rect x="740" y="520" width="170" height="80" rx="40" fill="#fffdf9"/><circle cx="520" cy="560" r="236" fill="#fffdf9"/><circle cx="520" cy="560" r="204" fill="#8a5636"/><g fill="#f6dfc0"><path d="M520 700Q400 600 420 510Q440 440 520 490Q600 440 620 510Q640 600 520 700Z"/></g><path d="M520 660Q450 590 462 530Q480 500 520 530Q560 500 578 530Q590 590 520 660Z" fill="#a56a43"/>` +
    `<g transform="translate(900 960) rotate(-18)"><rect x="-190" y="-120" width="380" height="240" rx="10" fill="#fffdf9"/><path d="M0 -92V92" stroke="#e6d8c4" stroke-width="6"/><rect x="-168" y="-92" width="146" height="180" fill="#8cc7de"/><path d="M-168 20Q-100 -30 -22 24V88H-168Z" fill="#7ca57f"/><path d="M26 -60H166M26 -20H166M26 20H120" stroke="#cdbba4" stroke-width="8"/><rect x="118" y="-98" width="48" height="26" fill="#c9714f"/></g>`,
  markt: () => sky('m', '#2a2f52', '#6a4a6b', '#d9805c') + stars(9, 50, 420) + `<path d="M0 330Q300 460 600 350T1200 320" stroke="#3a2c3c" stroke-width="6" fill="none"/>` + [60, 200, 340, 480, 620, 760, 900, 1040, 1160].map((x, i) => `<circle cx="${x}" cy="${372 + Math.sin(i * 1.3) * 34}" r="42" fill="#ffd98a" opacity=".25"/><circle cx="${x}" cy="${372 + Math.sin(i * 1.3) * 34}" r="17" fill="#ffe9b8"/>`).join('') +
    [[40, '#c9714f'], [430, '#11a683'], [820, '#dda94b']].map(([x, c]) => `<rect x="${x + 20}" y="640" width="310" height="330" fill="#3b2a33"/><rect x="${x + 40}" y="660" width="270" height="150" fill="#ffcf87"/><g>${[0, 1, 2, 3, 4].map((i) => `<path d="M${x + i * 70} 560H${x + (i + 1) * 70}V630Q${x + (i + 0.5) * 70} 680 ${x + i * 70} 630Z" fill="${i % 2 ? '#fff3e0' : c}"/>`).join('')}</g><rect x="${x}" y="810" width="350" height="34" fill="#8a5a3c"/>${[0, 1, 2, 3].map((i) => `<circle cx="${x + 70 + i * 70}" cy="792" r="24" fill="${['#e8744f', '#9aae8c', '#f6b86a', '#c9714f'][i]}"/>`).join('')}`).join('') + `<rect y="960" width="1200" height="240" fill="#4a3440"/>`,
}
/** Ausschnitte als weitere Aufnahmen für die Galerie: [Szene, x, y, Kantenlänge] */
const CROPS = {
  'wellington-boot': ['wellington', 120, 760, 430], 'wellington-hang': ['wellington', 420, 500, 430], 'tongariro-see': ['tongariro', 150, 760, 430], 'tongariro-gipfel': ['tongariro', 310, 260, 430],
  'farne-weg': ['farne', 330, 700, 500], 'markt-stand': ['markt', 360, 460, 480], 'schafe-nah': ['schafe', 400, 760, 400], 'schafe-hain': ['schafe', 770, 440, 430], 'bucht-fels': ['bucht', 720, 380, 440],
  'piha-voegel': ['piha', 130, 170, 430], 'camper-feuer': ['camper', 740, 740, 430], 'delfine-nah': ['delfine', 470, 640, 540], 'auckland-boot': ['auckland', 560, 800, 400], 'auckland-turm': ['auckland', 440, 150, 460],
}
const svg = (name) => {
  const [scene, x, y, size] = CROPS[name] ?? [name, 0, 0, W]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${x} ${y} ${size} ${size}">${S[scene]()}</svg>`
}
const avatar = (letter, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${bg}"/><text x="128" y="170" text-anchor="middle" font-family="Georgia,serif" font-size="126" fill="#fffaf0">${letter}</text></svg>`
module.exports = { scenes: [...Object.keys(S), ...Object.keys(CROPS)], svg, avatar }
