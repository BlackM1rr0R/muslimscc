// Xoreoqrafiya: l29-56 "The Migration to Abyssinia — Quran 29:56" (map-film.js). YALNIZ data. Marşrut xəritəsi (Qırmızı dəniz).
// ── Ekran etiketləri və mənbə (sözbəsöz): "Makkah" + "Ethiopia" (sətir 1: "the believers in Makkah … they left and migrated to
//    Ethiopia"), "Al-Madinah" (sətir 4: "migrated to Al-Madinah, formerly known as Yathrib"), "Yemen" (hədis 0: "while we were in
//    Yemen"), "two migrations" (hədis 3: "(the reward of) two migrations"). Başqa say YOXDUR.
//    Liman adı, Khaybar YOXDUR. Peyğəmbər ﷺ, səhabələr, An-Najashi üçün nişan YOXDUR — yalnız yol oxları, işıq halqaları, boş gəmi.
//    Yollar və gəminin çıxış / çatma yeri şərtidir (mətndə yer adı yoxdur).
// ── Mövqelər sxematikdir: Al-Madinah şimalda, Makkah ortada, Yemen cənubda, Ethiopia dənizin o tayında (cənub-qərb).
import { ship } from './l37-139.js'

const MK = [1920, 850], MD = [1830, 480], ET = [1300, 1200], L = '#fff2c8'
const rings = ([x, y], beat, ps, r) => ps.map((p) => ({ x, y, r, t: `${beat}%${p}`, color: L }))
const SEA = [[1945, 1285], [1880, 1303], [1770, 1280], [1650, 1210], [1500, 1165], [1330, 1130]]   // yol oxu; gəmi onun ucunda gedir
const ease = (q) => { const k = Math.min(1, Math.max(0, (q - 0.02) / 0.93)); return k * k * (3 - 2 * k) }
const seaAt = (q) => { const p = Math.min(3.95, Math.max(1.05, ease(q) * 5)), k = Math.floor(p), f = p - k; return [0, 1].map((d) => SEA[k][d] + (SEA[k + 1][d] - SEA[k][d]) * f) }
export default {
  shortTail: 'hold',
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: 'Quran 29:56' },
  beats: ['command', 'ethiopia', 'guest', 'refuge', 'madinah', 'yemen', 'ship', 'stayed', 'two'],
  sides: { m: { fill: '#2f7a52', edge: '#163d28' } },
  features: {
    dunes: false, rocks: 140, wadiPalms: false,
    seas: [{ pts: [[950, 0], [1330, 0], [1480, 300], [1610, 600], [1730, 880], [1860, 1150], [1960, 1380], [2010, 1560], [2300, 1610], [2800, 1490], [3600, 1250], [3600, 2250], [2600, 2250], [2200, 1900], [1900, 1740], [1740, 1580], [1560, 1400], [1420, 1180], [1300, 900], [1180, 620], [1060, 300]] }],
    mountains: [{ x: 2060, y: 640, r: 220, h: 0.5 }, { x: 2350, y: 900, r: 300, h: 0.45 }, { x: 2260, y: 1420, r: 260, h: 0.55 }, { x: 1080, y: 1420, r: 340, h: 0.75 }, { x: 800, y: 900, r: 320, h: 0.35 }, { x: 2800, y: 600, r: 360, h: 0.35 }],
    sites: [{ x: MK[0], y: MK[1], kind: 'city', r: 68, n: 28 }, { x: MD[0], y: MD[1], kind: 'city', r: 58, n: 22 }],
    palms: [{ x: MD[0] + 140, y: MD[1] - 10, r: 50, n: 9, s: 22 }, { x: 1180, y: 1100, r: 80, n: 9, s: 22 }, { x: 2150, y: 1220, r: 60, n: 7, s: 22 }],
  },
  regions: [
    { pts: [[930, 1050], [1160, 960], [1310, 1010], [1400, 1200], [1500, 1400], [1400, 1580], [1050, 1620], [860, 1380]], keys: [{ t: 0, color: '#4f9a6a', a: 0 }, { t: 'ethiopia%0.4', a: 0 }, { t: 'ethiopia%0.8', a: 0.2 }, { t: 'guest%0.5', a: 0.34 }, { t: 'guest%1', a: 0.2 }, { t: 'refuge%0.25', a: 0.4 }, { t: 'refuge%0.5', a: 0.22 }, { t: 'refuge%0.75', a: 0.42 }, { t: 'refuge%1', a: 0.28 }, { t: 'madinah%0.4', a: 0.08 }, { t: 'yemen', a: 0.08 }, { t: 'ship%0.6', a: 0.08 }, { t: 'ship%1', a: 0.3 }] },
    { pts: [[1930, 1210], [2130, 1140], [2380, 1210], [2450, 1420], [2250, 1560], [2040, 1520], [1990, 1380]], keys: [{ t: 0, color: '#c9862f', a: 0 }, { t: 'yemen', a: 0 }, { t: 'yemen%0.4', a: 0.32 }, { t: 'ship%0.4', a: 0.3 }, { t: 'stayed%0.3', a: 0.08 }] },
    ...ship([{ beat: 'ship', n: 110 }], (i, q) => { const [x, y] = seaAt(q); return { x: x - 20, y: y - 34 + 5 * Math.sin(i * 0.13), a: 0.07 * Math.sin(i * 0.13 + 1), s: 0.5, flip: -1 } }, 'stayed'),
  ],
  camera: [
    { t: 0, x: 1720, y: 900, z: 1.0 }, { t: 'command', x: 1850, y: 850, z: 1.6 }, { t: 'command%1', x: 1720, y: 900, z: 1.0 }, { t: 'ethiopia', x: 1800, y: 880, z: 1.35 }, { t: 'ethiopia%1', x: 1500, y: 1040, z: 1.3 },
    { t: 'guest', x: 1450, y: 1080, z: 1.35 }, { t: 'refuge%1', x: 1380, y: 1120, z: 1.65 }, { t: 'madinah%0.3', x: 1820, y: 760, z: 1.5 }, { t: 'madinah%1', x: 1840, y: 700, z: 1.8 },
    { t: 'yemen%0.2', x: 1950, y: 1050, z: 1.2 }, { t: 'yemen%1', x: 1990, y: 1050, z: 1.28 }, { t: 'ship%0.2', x: 1800, y: 1180, z: 1.7 }, { t: 'ship%1', x: 1600, y: 1130, z: 1.7 }, { t: 'stayed%0.35', x: 1450, y: 1050, z: 1.4 }, { t: 'stayed%0.75', x: 1650, y: 850, z: 1.1 }, { t: 'two', x: 1650, y: 900, z: 1.0 }, { t: 'outro', x: 1650, y: 900, z: 1.0 },
  ],
  light: [{ t: 0, v: 0.9 }, { t: 'command', v: 0.8 }, { t: 'command%1', v: 0.1 }, { t: 'ethiopia', v: 0.6 }, { t: 'guest', v: 0 }, { t: 'refuge%1', v: 0.3 }, { t: 'madinah', v: 0.8 }, { t: 'madinah%1', v: 0 }, { t: 'yemen', v: 0.5 }, { t: 'ship', v: 0.1 }, { t: 'two%1', v: 0.4 }],
  arrows: [
    { side: 'm', pts: [[1880, 900], [1760, 990], [1600, 1080], [1420, 1130], [1300, 1130]], t0: 'ethiopia%0.4', t1: 'ethiopia%0.85', t2: 'madinah', w: 20 },
    { side: 'm', pts: [[1930, 780], [1950, 690], [1910, 590], [1870, 550]], t0: 'madinah%0.15', t1: 'madinah%0.65', t2: 'yemen', w: 20 },
    { side: 'c', pts: SEA, t0: 'ship%0.02', t1: 'ship%0.95', t2: 'outro', w: 10, dashed: true },
    { side: 'm', pts: [[1320, 1080], [1420, 900], [1560, 760], [1680, 620], [1770, 530]], t0: 'stayed%0.45', t1: 'stayed%0.85', t2: 'outro', w: 18 },
  ],
  pulses: [
    ...rings(MK, 'command', [0.05, 0.2], 220), ...rings(MK, 'command', [0.4], 420), ...rings(MK, 'command', [0.6], 620), ...rings(MK, 'command', [0.8], 820),
    ...rings(MK, 'ethiopia', [0.05, 0.2], 180), ...rings(ET, 'ethiopia', [0.88], 200), ...rings(ET, 'guest', [0.15], 230), ...rings(ET, 'refuge', [0.2], 280),
    ...rings(MD, 'madinah', [0.65, 0.8, 0.95], 200), ...rings([2130, 1330], 'yemen', [0.1, 0.35, 0.6, 0.85], 200), ...rings(ET, 'ship', [0.92], 200), ...rings(ET, 'stayed', [0.05, 0.22, 0.38], 230), ...rings(MD, 'stayed', [0.87], 200),
    ...rings([2130, 1330], 'two', [0.05], 180), ...rings(ET, 'two', [0.2, 0.55], 200), ...rings(MD, 'two', [0.4, 0.75], 200),
  ],
  labels: [
    { text: 'Makkah', x: MK[0] + 200, y: MK[1] },
    { text: 'Al-Madinah', x: MD[0], y: MD[1] - 105 },
    { text: 'Ethiopia', x: 1230, y: 1280, style: 'region', size: 42 },
    { text: 'Yemen', x: 2190, y: 1320, style: 'region', size: 42 },
    { text: 'two migrations', x: 1300, y: 760, size: 28, t0: 'two%0.5' },
  ],
}
