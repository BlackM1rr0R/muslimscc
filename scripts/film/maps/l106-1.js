// Xoreoqrafiya: l106-1 "The Winter and Summer Caravans of Quraysh — Quran 106:1-4" (map-film.js). YALNIZ data. Marşrut xəritəsi.
// ── Ekran etiketləri və mənbə (sözbəsöz): "Yemen" + "winter" + "Ash-Sham" + "summer" (sətir 0: "their journey in the winter to
//    Yemen and in the summer to Ash-Sham"), "Sacred House" (sətir 5: "a safe sanctuary and a Sacred House"), "Makkah"
//    (sətirlərdə adı yoxdur: "their city" — ad src/data/seerah.js-dəndir). Say YOXDUR; Yəmən / Şam daxilində şəhər adı YOXDUR.
//    Karvan, dəvə, insan TƏSVİR EDİLMİR — yalnız marşrut oxları və yol boyu hərəkət edən işıq halqaları.
// ── Mövqelər sxematikdir (məsafə miqyassız): Yemen cənubda, Ash-Sham şimal-qərbdə, Qırmızı dəniz qərbdə.
const MK = [1840, 900]
const SOUTH = [[1865, 960], [1960, 1080], [2010, 1170], [2090, 1235]], NORTH = [[1800, 850], [1720, 720], [1700, 580], [1620, 470]]
const back = (p) => p.slice().reverse()
// yol boyu qaçan işıq: ardıcıl kiçik halqalar
const runner = (pts, beat, a, b, n, color) => Array.from({ length: n }, (_, i) => {
  const q = i / (n - 1) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(q)), f = q - k
  return { x: pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, y: pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f, r: 60, t: `${beat}%${(a + (b - a) * i / (n - 1)).toFixed(3)}`, color }
})
const rings = (beat, at, r) => at.map((p) => ({ x: MK[0], y: MK[1], r, t: `${beat}%${p}`, color: '#fff2c8' }))
const disc = (r) => Array.from({ length: 16 }, (_, i) => [MK[0] + Math.cos(i / 16 * 6.283) * r, MK[1] + Math.sin(i / 16 * 6.283) * r])
export default {
  shortTail: 'hold',
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: 'Quran 106:1-4' },
  beats: ['ilaf', 'back', 'honor', 'safe', 'journeys', 'house', 'fed', 'secure'],
  sides: { w: { fill: '#3f6fa8', edge: '#1d3554' }, s: { fill: '#c9862f', edge: '#5e3a12' } },
  features: {
    dunes: false, rocks: 140, wadiPalms: false,
    seas: [
      { pts: [[0, 0], [1230, 0], [1330, 180], [1350, 400], [1230, 560], [900, 610], [0, 640]] },
      { pts: [[1290, 740], [1380, 720], [1540, 940], [1690, 1200], [1830, 1500], [1960, 1700], [2300, 1690], [2800, 1570], [3600, 1330], [3600, 2250], [2000, 2250], [1830, 1800], [1640, 1560], [1480, 1300], [1340, 1000], [1250, 830]] },
      { pts: [[2880, 420], [3080, 390], [3330, 680], [3600, 800], [3600, 1060], [3360, 940], [3060, 740]] },
    ],
    mountains: [{ x: 1960, y: 760, r: 200, h: 0.4 }, { x: 2250, y: 1430, r: 300, h: 0.6 }, { x: 1560, y: 250, r: 240, h: 0.5 }, { x: 2050, y: 380, r: 220, h: 0.35 },
      { x: 1100, y: 1350, r: 340, h: 0.6 }, { x: 2700, y: 1050, r: 320, h: 0.35 }, { x: 700, y: 950, r: 300, h: 0.4 }],
    sites: [{ x: MK[0], y: MK[1], kind: 'city', r: 70, n: 30 }],
    palms: [{ x: 2330, y: 1230, r: 80, n: 9, s: 22 }, { x: 1830, y: 270, r: 70, n: 8, s: 22 }],
  },
  regions: [
    { pts: [[1960, 1230], [2150, 1180], [2420, 1240], [2480, 1450], [2300, 1600], [2060, 1620], [1960, 1430]], keys: [{ t: 0, color: '#3f6fa8', a: 0 }, { t: 'ilaf%0.3', a: 0 }, { t: 'ilaf%0.6', a: 0.22 }, { t: 'house', a: 0.22 }, { t: 'house%0.6', a: 0.08 }] },
    { pts: [[1400, 230], [1650, 160], [1890, 260], [1880, 480], [1700, 600], [1480, 590], [1390, 420]], keys: [{ t: 0, color: '#c9862f', a: 0 }, { t: 'ilaf%0.6', a: 0 }, { t: 'ilaf%0.85', a: 0.24 }, { t: 'house', a: 0.24 }, { t: 'house%0.6', a: 0.08 }] },
    { pts: disc(170), keys: [{ t: 0, color: '#ffe6a0', a: 0 }, { t: 'house', a: 0 }, { t: 'house%0.7', a: 0.3 }] },
    { pts: disc(300), keys: [{ t: 0, color: '#ffe6a0', a: 0 }, { t: 'secure%0.15', a: 0 }, { t: 'secure%0.6', a: 0.22 }] },
  ],
  camera: [
    { t: 0, x: 1850, y: 1000, z: 1.0 }, { t: 'ilaf', x: 1850, y: 1120, z: 1.0 }, { t: 'ilaf%0.55', x: 1950, y: 1150, z: 1.07 }, { t: 'ilaf%0.95', x: 1780, y: 1110, z: 1.02 },
    { t: 'back', x: 1840, y: 1110, z: 1.02 }, { t: 'back%1', x: 1840, y: 1130, z: 1.12 }, { t: 'honor%1', x: 1840, y: 930, z: 1.45 }, { t: 'safe', x: 1840, y: 1120, z: 1.05 }, { t: 'journeys', x: 1850, y: 1120, z: 1.0 }, { t: 'journeys%1', x: 1850, y: 1120, z: 1.08 },
    { t: 'house', x: 1840, y: 950, z: 1.6 }, { t: 'fed', x: 1840, y: 950, z: 1.3 }, { t: 'secure', x: 1840, y: 950, z: 1.6 }, { t: 'secure%1', x: 1840, y: 940, z: 2.0 }, { t: 'outro', x: 1840, y: 940, z: 1.5 },
  ],
  light: [{ t: 0, v: 0.5 }, { t: 'ilaf', v: 0.2 }, { t: 'back', v: 0 }, { t: 'house', v: 0.4 }, { t: 'secure', v: 0.7 }, { t: 'secure%1', v: 0.1 }],
  arrows: [
    { side: 'w', pts: SOUTH, t0: 'ilaf%0.3', t1: 'ilaf%0.6', t2: 'back%0.1', w: 20 },
    { side: 's', pts: NORTH, t0: 'ilaf%0.62', t1: 'ilaf%0.9', t2: 'back%0.1', w: 20 },
    { side: 'w', pts: back(SOUTH), t0: 'back%0.08', t1: 'back%0.5', t2: 'honor', w: 18, dashed: true },
    { side: 's', pts: back(NORTH), t0: 'back%0.12', t1: 'back%0.55', t2: 'honor', w: 18, dashed: true },
    { side: 'w', pts: SOUTH, t0: 'journeys', t1: 'journeys%0.5', t2: 'house', w: 20 },
    { side: 's', pts: NORTH, t0: 'journeys%0.4', t1: 'journeys%0.95', t2: 'house', w: 20 },
    { side: 'w', pts: back(SOUTH), t0: 'fed%0.1', t1: 'fed%0.75', t2: 'secure', w: 14, dashed: true },
    { side: 's', pts: back(NORTH), t0: 'fed%0.1', t1: 'fed%0.75', t2: 'secure', w: 14, dashed: true },
  ],
  pulses: [
    ...rings('ilaf', [0.05, 0.18], 150), ...rings('back', [0.55, 0.7, 0.85], 170), ...rings('honor', [0.1, 0.5], 200),
    ...runner(back(SOUTH), 'safe', 0.05, 0.8, 8, '#fff2c8'), ...runner(back(NORTH), 'safe', 0.05, 0.8, 8, '#fff2c8'),
    ...rings('house', [0.1, 0.35, 0.6, 0.85], 190), ...rings('fed', [0.78, 0.9], 170), ...rings('secure', [0.05, 0.3, 0.55, 0.8], 260),
  ],
  labels: [
    { text: 'Makkah', x: MK[0] + 265, y: MK[1] - 20 },
    { text: 'Yemen', x: 2230, y: 1310, style: 'region', size: 48 },
    { text: 'Ash-Sham', x: 1630, y: 370, style: 'region', size: 46, t1: 'secure%0.1' },
    { text: 'winter', x: 2180, y: 1100, size: 30, t0: 'ilaf%0.35', t1: 'house' },
    { text: 'summer', x: 1880, y: 640, size: 30, t0: 'ilaf%0.65', t1: 'house' },
    { text: 'Sacred House', x: MK[0] - 110, y: MK[1] + 130, size: 30, t0: 'house' },
  ],
}
