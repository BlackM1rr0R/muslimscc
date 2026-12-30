// Xoreoqrafiya: l28-22 "Musa Travels to Madyan — Quran 28:22-23" (map-film.js). YALNIZ data. Misir → Madyan marşrut xəritəsi.
// ── Ekran etiketləri və mənbə (sözbəsöz): "Egypt" (sətir 0: "he left Egypt on his own"), "Madyan" (sətir 2: "went towards (the
//    land of) Madyan"), "smooth and easy route" (sətir 2: "he took a smooth and easy route"), "most straight route" (sətir 3: "meaning, the most straight route"), "a well" (sətir 5: "(a well) of
//    Madyan"). Say YOXDUR.
//    Musa (peyğəmbər), çobanlar, iki qadın, qoyunlar TƏSVİR EDİLMİR, nişan YOXDUR — yalnız yol xətti, işıq halqaları və quyu.
//    Madyan yalnız ƏRAZİ adıdır; quyunun yeri şərtidir (dəqiq yer iddiası yoxdur).
// ── Mövqelər sxematikdir: Misir (Nil deltası) qərbdə, ortada Sinay, Madyan Əqəbə körfəzinin şərqində.
const WL = [2320, 960]
const ROAD = [[1290, 690], [1480, 560], [1760, 520], [2030, 560], [2210, 700], [2290, 880]]
const L = '#fff2c8'
const disc = (r, n = 14) => Array.from({ length: n }, (_, i) => [WL[0] + Math.cos(i / n * 6.283) * r, WL[1] + Math.sin(i / n * 6.283) * r])
const river = (pts, w) => [...pts.map(([x, y]) => [x - w, y]), ...pts.slice().reverse().map(([x, y]) => [x + w, y])]
const at = (q) => { const p = q * (ROAD.length - 1), k = Math.min(ROAD.length - 2, Math.floor(p)), f = p - k; return [0, 1].map((d) => ROAD[k][d] + (ROAD[k + 1][d] - ROAD[k][d]) * f) }
const runner = (beat, a, b, n, q0 = 0, q1 = 1) => Array.from({ length: n }, (_, i) => { const [x, y] = at(q0 + (q1 - q0) * i / (n - 1)); return { x, y, r: 65, t: `${beat}%${(a + (b - a) * i / (n - 1)).toFixed(3)}`, color: L } })
const rings = (beat, ps, r) => ps.map((p) => ({ x: WL[0], y: WL[1], r, t: `${beat}%${p}`, color: '#e8f6ff' }))
export default {
  shortTail: 'hold',
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: 'Quran 28:22-23' },
  beats: ['left', 'alone', 'route', 'straight', 'guided', 'arrived', 'watering', 'mercy', 'asked', 'father'],
  features: {
    rocks: 150, wadiPalms: false,
    seas: [
      { pts: [[0, 0], [1960, 0], [1980, 180], [1900, 330], [1650, 380], [1350, 350], [1050, 370], [600, 300], [0, 330]] },
      { pts: [[1500, 700], [1570, 680], [1690, 900], [1850, 1190], [1940, 1000], [2010, 740], [2070, 730], [2090, 980], [2170, 1260], [2400, 1700], [2620, 2250], [2180, 2250], [1960, 1760], [1720, 1330], [1570, 960]] },
      { pts: river([[1040, 340], [1120, 560], [1190, 780], [1160, 1100], [1220, 1450], [1180, 1850], [1240, 2250]], 17), shore: 14 },
      { pts: river([[1330, 330], [1270, 560], [1195, 790]], 14), shore: 12 },
    ],
    mountains: [{ x: 1840, y: 960, r: 170, h: 0.55 }, { x: 2560, y: 1150, r: 300, h: 0.5 }, { x: 2650, y: 600, r: 300, h: 0.4 }, { x: 1430, y: 1350, r: 230, h: 0.4 }, { x: 700, y: 1300, r: 350, h: 0.25 }],
    palms: [{ x: 1110, y: 470, r: 90, n: 13, s: 22 }, { x: 1260, y: 480, r: 70, n: 10, s: 22 }, { x: 1250, y: 860, r: 80, n: 10, s: 22 }, { x: 1110, y: 950, r: 70, n: 9, s: 22 }, { x: 1270, y: 1200, r: 70, n: 8, s: 22 },
      { x: WL[0] + 130, y: WL[1] - 70, r: 50, n: 6, s: 26 }, { x: WL[0] - 140, y: WL[1] + 80, r: 45, n: 5, s: 24 }],
    wells: [{ x: WL[0], y: WL[1] }],
    roads: [{ pts: ROAD }],
  },
  regions: [
    { pts: disc(52), color: '#9d9282', a: 1 }, { pts: disc(38), color: '#5d564c', a: 1 },
    { pts: disc(29), keys: [{ t: 0, color: '#2d5f78', a: 1 }, ...['arrived', 'watering', 'mercy', 'asked', 'father'].flatMap((b) => [{ t: `${b}%0.2`, color: '#2d5f78' }, { t: `${b}%0.45`, color: '#4f93ab' }, { t: `${b}%0.7`, color: '#2d5f78' }, { t: `${b}%0.95`, color: '#4f93ab' }])] },
    { pts: [[2130, 640], [2400, 560], [2680, 700], [2720, 1000], [2560, 1230], [2280, 1230], [2150, 980]], keys: [{ t: 0, color: '#c9a24a', a: 0 }, { t: 'route', a: 0 }, { t: 'route%0.4', a: 0.26 }, { t: 'arrived', a: 0.26 }, { t: 'arrived%0.4', a: 0.08 }] },
  ],
  camera: [
    { t: 0, x: 1700, y: 900, z: 1.0 }, { t: 'left', x: 1330, y: 800, z: 1.45 }, { t: 'left%1', x: 1480, y: 780, z: 1.35 }, { t: 'alone', x: 1500, y: 780, z: 1.33 }, { t: 'route%0.2', x: 1600, y: 800, z: 1.2 },
    { t: 'route%1', x: 2100, y: 850, z: 1.25 }, { t: 'straight', x: 1950, y: 830, z: 1.15 }, { t: 'guided', x: 2050, y: 830, z: 1.2 }, { t: 'arrived', x: 2250, y: 950, z: 1.6 }, { t: 'arrived%0.6', x: 2310, y: 1000, z: 2.4 },
    { t: 'watering', x: 2320, y: 1010, z: 2.6 }, { t: 'mercy', x: 2320, y: 1000, z: 2.3 }, { t: 'mercy%1', x: 2320, y: 1000, z: 2.7 }, { t: 'asked', x: 2320, y: 1000, z: 2.5 }, { t: 'father', x: 2310, y: 1000, z: 2.2 }, { t: 'outro', x: 2200, y: 950, z: 1.4 },
  ],
  light: [{ t: 0, v: 1.3 }, { t: 'left', v: 1.1 }, { t: 'left%1', v: 0.6 }, { t: 'route', v: 0.2 }, { t: 'arrived', v: 0 }, { t: 'mercy', v: 0.2 }, { t: 'mercy%1', v: 0.6 }, { t: 'father%1', v: 0.9 }],
  arrows: [
    { side: 'c', pts: ROAD.slice(0, 3), t0: 'left%0.55', t1: 'left%1', t2: 'route', w: 18, dashed: true },
    { side: 'c', pts: ROAD, t0: 'route%0.05', t1: 'route%0.8', t2: 'arrived%0.4', w: 18 },
  ],
  pulses: [
    { x: 1240, y: 700, r: 200, t: 'left%0.1', color: L }, { x: 1240, y: 700, r: 260, t: 'left%0.35', color: L },
    ...runner('alone', 0.05, 0.9, 4, 0, 0.45), ...runner('straight', 0.05, 0.9, 10), ...runner('guided', 0.05, 0.9, 12),
    ...rings('arrived', [0.3, 0.5, 0.7, 0.9], 170), ...rings('watering', [0.05, 0.25, 0.45, 0.65, 0.85], 150), ...rings('mercy', [0.1, 0.4, 0.7], 190), ...rings('asked', [0.1, 0.5], 160), ...rings('father', [0.1, 0.5], 170),
  ],
  labels: [
    { text: 'Egypt', x: 905, y: 640, style: 'region', size: 50 },
    { text: 'Madyan', x: 2490, y: 770, style: 'region', size: 46 },
    { text: 'smooth and easy route', x: 1770, y: 440, size: 28, t0: 'route%0.35', t1: 'straight' },
    { text: 'most straight route', x: 1770, y: 440, size: 28, t0: 'straight%0.12', t1: 'arrived' },
    { text: 'a well', x: WL[0], y: WL[1] + 115, size: 34, t0: 'arrived%0.15' },
  ],
}
