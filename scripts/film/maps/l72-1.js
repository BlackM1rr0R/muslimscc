// Xoreoqrafiya: l72-1 "Listening to the Quran at Nakhlah — Quran 72:1" (map-film.js). YALNIZ data. Marşrut xəritəsi (yalnız Short).
// ── Ekran etiketləri və mənbə (sözbəsöz): "`Ukaz market" (src: "towards the `Ukaz market"), "Nakhlah" (sətir 3: "at a place called
//    Nakhlah along the way to the `Ukaz market"), "Mecca", "Taif" (src: "at Nakhla (a place between Mecca and Taif)"), "Tihamah" (src:
//    "went towards Tihamah"), "Fajr prayer" (src: "leading his Companions in the Fajr prayer"). "(3 to 9)" ekranda YOXDUR.
//    Cinlər və şeytanlar üçün HEÇ BİR vizual yoxdur (nöqtə, ox, alov, göydən enən işıq — heç biri); 'prevented' / 'seeking' sətirlərində yalnız sakit kamera və işıq dəyişir. Şəxs nişanı YOXDUR (Peyğəmbər ﷺ, səhabələr).
//    Nakhlah üzərindəki halqalar = tilavətin eşidilməsi (səs); işığın geniş yayılması = dan.
// ── Mövqelər sxematikdir. Nakhlah və `Ukaz dəqiq nöqtə kimi GÖSTƏRİLMİR — yumşaq ərazi tonu (yerləri təxminidir). Tihamah — sahil düzənliyi.
//    Yolun Makkah tərəfdən başlanması yalnız istiqamət üçündür (sətirdə çıxış yeri deyilmir).
import { rings, beads } from './_makkah.js'

const MK = [1770, 1150], TF = [2300, 1290], NK = [2010, 960], UK = [2350, 640]
const blob = ([x, y], rx, ry, tilt = 0) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283, k = 1 + 0.1 * Math.sin(i * 2.7 + x), p = Math.cos(a) * rx * k, q = Math.sin(a) * ry * k; return [x + p * Math.cos(tilt) - q * Math.sin(tilt), y + p * Math.sin(tilt) + q * Math.cos(tilt)] })
const tone = (color, keys) => keys.map(([t, a]) => ({ t, color, a }))
const A1 = [[MK[0] + 60, MK[1] - 60], [1870, 1040], [NK[0] - 50, NK[1] + 30]], A2 = [[NK[0] + 60, NK[1] - 50], [2170, 830], [2260, 740], [UK[0] - 50, UK[1] + 70]]
export default {
  shortTail: 'hold',
  world: { w: 3600, h: 2250 },
  palette: 'mountains',
  plate: { sub: 'Quran 72:1' },
  beats: ['ukaz', 'prevented', 'seeking', 'nakhlah', 'fajr', 'listen', 'wentout', 'between', 'heard', 'recital', 'guidance', 'revealed'],
  dotR: 8,
  features: {
    dunes: false, rocks: 170, wadiPalms: false,
    seas: [{ pts: [[0, 0], [1000, 0], [1090, 380], [1200, 760], [1330, 1130], [1500, 1500], [1640, 1880], [1720, 2250], [0, 2250]] }],
    mountains: [
      { x: 1980, y: 560, r: 230, h: 0.65 }, { x: 2200, y: 1060, r: 170, h: 0.7 }, { x: 2480, y: 1180, r: 240, h: 0.75 }, { x: 2100, y: 1420, r: 240, h: 0.75 }, { x: 2500, y: 1650, r: 330, h: 0.75 }, { x: 1830, y: 830, r: 120, h: 0.4 },
      { x: 2650, y: 300, r: 260, h: 0.5 }, { x: 1700, y: 220, r: 240, h: 0.55 }, { x: 3100, y: 900, r: 320, h: 0.5 }, { x: 3150, y: 1800, r: 340, h: 0.6 },
    ],
    wadis: [{ pts: [[2330, 640], [2200, 800], [2020, 950], [1860, 1080], [1640, 1190], [1400, 1230]], w: 60 }],
    sites: [{ x: MK[0], y: MK[1], kind: 'city', r: 80, n: 30 }, { x: TF[0], y: TF[1], kind: 'city', r: 65, n: 22 }],
    palms: [{ x: TF[0] + 95, y: TF[1] + 30, r: 60, n: 7 }, { x: NK[0] + 30, y: NK[1] + 20, r: 85, n: 8 }],
    roads: [{ pts: [...A1, ...A2] }],
  },
  camera: [
    { t: 0, x: 1960, y: 960, z: 1.05 }, { t: 'ukaz', x: 1950, y: 980, z: 1.3 }, { t: 'ukaz%0.9', x: 2070, y: 930, z: 1.4 }, { t: 'nakhlah', x: 2040, y: 950, z: 1.45 }, { t: 'fajr', x: 2030, y: 960, z: 1.5 },
    { t: 'fajr%0.9', x: 2015, y: 970, z: 1.9 }, { t: 'listen', x: 2015, y: 970, z: 1.9 }, { t: 'listen%1', x: 2010, y: 960, z: 1.55 }, { t: 'wentout', x: 1980, y: 980, z: 1.3 }, { t: 'between', x: 1900, y: 1000, z: 1.25 },
    { t: 'heard', x: 2010, y: 970, z: 1.7 }, { t: 'recital', x: 2010, y: 970, z: 1.75 }, { t: 'recital%1', x: 1990, y: 970, z: 1.4 }, { t: 'guidance', x: 1980, y: 970, z: 1.35 }, { t: 'revealed', x: 1990, y: 970, z: 1.4 }, { t: 'revealed%0.9', x: 2010, y: 970, z: 1.8 }, { t: 'outro', x: 1960, y: 960, z: 1.1 },
  ],
  light: [{ t: 0, v: 1.3 }, { t: 'ukaz', v: 0.6 }, { t: 'ukaz%0.9', v: 1.1 }, { t: 'nakhlah', v: 1.5 }, { t: 'fajr', v: 1.75 }, { t: 'fajr%0.9', v: 1.35 }, { t: 'listen%1', v: 0.9 }, { t: 'wentout', v: 0.5 }, { t: 'between', v: 0.9 }, { t: 'heard', v: 1.4 }, { t: 'recital', v: 1.45 }, { t: 'recital%1', v: 1.0 }, { t: 'guidance%1', v: 0.4 }, { t: 'revealed%0.8', v: 0 }],
  regions: [
    { pts: [[1150, 380], [1430, 420], [1560, 760], [1650, 1080], [1700, 1330], [1790, 1650], [1700, 1700], [1530, 1420], [1370, 1060], [1240, 700]], keys: tone('c', [[0, 0.06], ['nakhlah%0.1', 0.1], ['nakhlah%0.4', 0.26], ['fajr', 0.1], ['between%0.1', 0.1], ['between%0.4', 0.26], ['heard', 0.1]]) },
    { pts: blob(NK, 170, 100, -0.7), keys: tone('#ffe6a0', [[0, 0.12], ['ukaz%0.5', 0.16], ['nakhlah%0.6', 0.32], ['fajr%0.6', 0.42], ['listen', 0.38], ['wentout', 0.14], ['between%0.7', 0.34], ['recital', 0.4], ['guidance', 0.26], ['revealed%0.6', 0.42]]) },
    { pts: blob(UK, 190, 95), keys: tone('c', [[0, 0.12], ['ukaz%0.6', 0.36], ['fajr', 0.14], ['wentout%0.6', 0.34], ['heard', 0.12]]) },
  ],
  arrows: [
    { side: 'a', pts: A1, t0: 'ukaz%0.05', t1: 'ukaz%0.6', t2: 'listen', w: 18 },
    { side: 'a', pts: A2, t0: 'ukaz%0.5', t1: 'ukaz%0.95', t2: 'fajr', w: 13, dashed: true },
    { side: 'a', pts: A1, t0: 'wentout%0.05', t1: 'wentout%0.6', t2: 'heard', w: 18 },
    { side: 'a', pts: A2, t0: 'wentout%0.5', t1: 'wentout%0.95', t2: 'heard', w: 13, dashed: true },
  ],
  pulses: [
    ...rings(UK, 'ukaz', { n: 2, r: 210, from: 0.7, to: 0.92 }), ...rings(NK, 'nakhlah', { n: 3, r: 190, from: 0.5 }), ...rings(NK, 'fajr', { n: 3, r: 200 }), ...rings(NK, 'listen', { n: 9, r: 420, from: 0, to: 0.95 }),
    ...rings(UK, 'wentout', { n: 2, r: 210, from: 0.7, to: 0.92 }), ...rings(NK, 'between', { n: 4, r: 200, from: 0.5 }), ...rings(NK, 'heard', { n: 7, r: 400, to: 0.95 }), ...rings(NK, 'recital', { n: 8, r: 460, from: 0, to: 0.95 }),
    ...beads(A1, 'guidance', { n: 9, to: 0.5, r: 40 }), ...beads(A2, 'guidance', { n: 11, from: 0.45, to: 0.95, r: 40 }), ...rings(NK, 'revealed', { n: 10, r: 320, from: 0, to: 0.95 }),
  ],
  labels: [
    { text: 'Mecca', x: MK[0] - 105, y: MK[1] - 75, size: 36 },
    { text: 'Taif', x: TF[0] + 70, y: TF[1] - 95, size: 36 },
    { text: 'Nakhlah', x: NK[0] + 5, y: NK[1] - 135, size: 38 },
    { text: '`Ukaz market', x: UK[0] - 10, y: UK[1] - 125, size: 34 },
    { text: 'Tihamah', x: 1530, y: 800, size: 34, style: 'region', rot: 70, t0: 'nakhlah', t1: 'fajr' },
    { text: 'Tihamah', x: 1530, y: 800, size: 34, style: 'region', rot: 70, t0: 'wentout%0.5', t1: 'heard' },
    { text: 'Fajr prayer', x: NK[0] + 15, y: NK[1] + 150, size: 28, t0: 'fajr%0.2', t1: 'listen%0.9' },
  ],
}
