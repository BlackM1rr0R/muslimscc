// Xoreoqrafiya: l34-18 "The Road of Saba' from Yemen to Syria — Quran 34:18" (map-film.js). YALNIZ data. Marşrut xəritəsi.
// ── Ekran etiketləri və mənbə (sözbəsöz): "Yemen" + "Syria" (sətir 3: "travel from Yemen to Syria via towns easy to be seen"),
//    "towns easy to be seen" (sətir 3 / 4), "by night" + "by day" (sətir 6: "safe both by night and by day"). Say YOXDUR.
//    Jerusalem bu hekayənin sətirlərində yoxdur → nə nişan, nə ad. Bənd / sel / qəsəbə adı YOXDUR; qəsəbələrin sayı və yeri şərtidir.
//    Yolçu, karvan TƏSVİR EDİLMİR — yalnız yol xətti, işıq halqaları, gecə qəsəbə işıqları.
// ── Mövqelər sxematikdir: Yemen cənubda, Syria şimal-qərbdə, Qırmızı dəniz qərbdə.
const TW = [[2160, 1230], [2070, 1110], [1960, 1010], [1900, 890], [1880, 760], [1800, 650], [1690, 560], [1640, 440]]
const L = '#fff2c8'
const pass = (beat, a, b, r = 95, from = 0, to = TW.length) => TW.slice(from, to).map(([x, y], i, s) => ({ x, y, r, t: `${beat}%${(a + (b - a) * i / (s.length - 1)).toFixed(3)}`, color: L }))
export default {
  shortTail: 'hold',
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: 'Quran 34:18' },
  beats: ['blessings', 'provision', 'stopped', 'towns', 'seen', 'stages', 'bothways'],
  sides: { r: { fill: '#c9862f', edge: '#5e3a12' } },
  features: {
    dunes: false, rocks: 140, wadiPalms: false,
    seas: [
      { pts: [[0, 0], [1230, 0], [1330, 180], [1350, 400], [1230, 560], [900, 610], [0, 640]] },
      { pts: [[1290, 740], [1380, 720], [1540, 940], [1690, 1200], [1830, 1500], [1960, 1700], [2300, 1690], [2800, 1570], [3600, 1330], [3600, 2250], [2000, 2250], [1830, 1800], [1640, 1560], [1480, 1300], [1340, 1000], [1250, 830]] },
      { pts: [[2880, 420], [3080, 390], [3330, 680], [3600, 800], [3600, 1060], [3360, 940], [3060, 740]] },
    ],
    mountains: [{ x: 2330, y: 1460, r: 280, h: 0.55 }, { x: 1650, y: 210, r: 230, h: 0.45 }, { x: 2200, y: 800, r: 230, h: 0.35 }, { x: 1100, y: 1350, r: 340, h: 0.6 }, { x: 2750, y: 1000, r: 320, h: 0.35 }, { x: 700, y: 950, r: 300, h: 0.4 }],
    roads: [{ pts: TW }],
    sites: TW.map(([x, y], i) => ({ x, y, kind: 'city', r: 32 + (i % 3) * 5, n: 9 + (i % 3) * 2 })),
    palms: TW.flatMap(([x, y], i) => [{ x: x + (i % 2 ? 85 : -85), y: y + 20, r: 38, n: 7, s: 20 }, { x: x + (i % 2 ? -75 : 75), y: y - 35, r: 28, n: 4, s: 18 }]),
    fires: TW.map(([x, y]) => ({ x: x + 8, y: y + 6, r: 85 })),
  },
  camera: [
    { t: 0, x: 1900, y: 950, z: 1.0 }, { t: 'blessings', x: 2060, y: 1080, z: 1.5 }, { t: 'blessings%1', x: 1980, y: 1020, z: 1.7 }, { t: 'provision', x: 2030, y: 1090, z: 1.7 }, { t: 'stopped', x: 1940, y: 970, z: 1.6 }, { t: 'stopped%1', x: 1840, y: 850, z: 1.4 },
    { t: 'towns', x: 1920, y: 960, z: 1.15 }, { t: 'towns%1', x: 1860, y: 900, z: 1.05 },
    { t: 'bothways', x: 1865, y: 910, z: 1.06 }, { t: 'bothways%1', x: 1880, y: 940, z: 1.2 }, { t: 'outro', x: 1880, y: 940, z: 1.0 },
  ],
  light: [{ t: 0, v: 0.6 }, { t: 'blessings', v: 0.1 }, { t: 'stopped%0.4', v: 0 }, { t: 'stopped%0.9', v: 1.8 }, { t: 'towns', v: 0.7 }, { t: 'towns%0.5', v: 0 }, { t: 'bothways%0.35', v: 0 }, { t: 'bothways%0.6', v: 1.9 }, { t: 'bothways%0.88', v: 1.9 }, { t: 'bothways%1', v: 0.9 }, { t: 'outro', v: 0.1 }],
  regions: [
    { pts: [[2010, 1200], [2200, 1130], [2440, 1230], [2480, 1450], [2300, 1600], [2060, 1620], [1970, 1430]], keys: [{ t: 0, color: '#6f8a3c', a: 0 }, { t: 'blessings%0.1', a: 0 }, { t: 'blessings%0.4', a: 0.26 }] },
    { pts: [[1420, 260], [1650, 170], [1890, 260], [1880, 430], [1730, 540], [1520, 560], [1400, 420]], keys: [{ t: 0, color: '#c9862f', a: 0 }, { t: 'towns%0.6', a: 0 }, { t: 'towns%0.9', a: 0.26 }] },
  ],
  arrows: [
    { side: 'r', pts: TW.slice(0, 3), t0: 'provision%0.1', t1: 'provision%0.9', t2: 'stopped', w: 14 },
    { side: 'r', pts: TW.slice(2, 5), t0: 'stopped%0.1', t1: 'stopped%0.8', t2: 'stopped%0.95', w: 14 },
    { side: 'r', pts: TW, t0: 'towns%0.05', t1: 'towns%0.85', t2: 'stages', w: 16 },
    ...TW.slice(0, -1).map((p, i) => ({ side: 'r', pts: [p, [(p[0] + TW[i + 1][0]) / 2, (p[1] + TW[i + 1][1]) / 2], TW[i + 1]], t0: `stages%${(i / 7.5).toFixed(3)}`, t1: `stages%${((i + 0.8) / 7.5).toFixed(3)}`, t2: 'outro', w: 11 })),
  ],
  pulses: [...pass('blessings', 0.05, 0.9, 120, 0, 5), ...pass('provision', 0.1, 0.9, 110, 0, 3), ...pass('stopped', 0.1, 0.85, 120, 2, 5), ...pass('towns', 0.08, 0.86), ...pass('bothways', 0.03, 0.38), ...pass('bothways', 0.55, 0.95)],
  labels: [
    { text: 'Yemen', x: 2280, y: 1345, style: 'region', size: 48 },
    { text: 'Syria', x: 1650, y: 325, style: 'region', size: 48 },
    { text: 'towns easy to be seen', x: 2160, y: 800, size: 28, t0: 'towns%0.4', t1: 'stages' },
    { text: 'by day', x: 2140, y: 800, size: 34, t0: 'bothways%0.05', t1: 'bothways%0.42' },
    { text: 'by night', x: 2140, y: 800, size: 34, t0: 'bothways%0.55', t1: 'bothways%0.88' },
    { text: 'by day', x: 2140, y: 800, size: 34, t0: 'bothways%0.96' },
  ],
}
