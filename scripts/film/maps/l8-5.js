// Xoreoqrafiya: l8-5 "The March to Badr — Quran 8:5-8" (map-film.js). YALNIZ data. Marşrut xəritəsi (Hicaz).
// ── Ekran etiketləri və mənbə (sözbəsöz): "Sham" (src: "Abu Sufyan had left the Sham area"), "Makkah" (src: "Damdam bin `Amr
//    went in a hurry to Makkah."), "Dhafiran" (src: "a valley called Dhafiran"), "Al-Madinah" (sətir 7: "who attack Al-Madinah"),
//    "Hijaz" (sətir 2: "the area of Hijaz (Western Arabia)"), "Red Sea" (sətir 10: "this sea (the Red Sea)"),
//    "caravan" (src: "the Quraysh had marched to protect their caravan"), "Quraysh" (eyni src), "Muslims" (sətir 0: "encouraged the Muslims").
//    Say etiketi YOXDUR. Şəxs (Peyğəmbər ﷺ, səhabə, Abu Sufyan, Damdam) üçün nişan YOXDUR — yalnız dəstələr və marşrut xətləri.
// ── Mövqelər ümumi təsvirdir (sxematik Hicaz).
import { HJ, hijaz } from './_geo.js'

const [mx, my] = HJ.madinah, [kx, ky] = HJ.makkah
export default {
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: '2 AH · Quran 8:5-8' },
  beats: ['heard', 'caravan', 'spy', 'damdam', 'dhafiran', 'camp', 'consult', 'ansar', 'sad', null, 'sea', null, 'promise'],
  dotR: 9,
  features: hijaz({
    sites: [{ x: mx, y: my, kind: 'city', r: 70 }, { x: kx, y: ky, kind: 'city', r: 80 }],
    roads: [{ pts: [[1360, 30], [1500, 420], [1600, 820], [1740, 1250], [1960, 1640], [2450, 1800]] }, { pts: [[mx, my], [2080, 760], [1900, 900], [1760, 1000]] }],
    palms: [{ x: 1900, y: 930, r: 90, n: 10 }, { x: 2300, y: 650, r: 110, n: 12 }],
  }),
  camera: [
    { t: 0, x: 1800, y: 1125, z: 1.0 }, { t: 'heard', x: 1900, y: 800, z: 1.15 }, { t: 'caravan', x: 1600, y: 600, z: 1.45 },
    { t: 'spy', x: 1580, y: 700, z: 1.6 }, { t: 'damdam', x: 2050, y: 1250, z: 1.05 }, { t: 'dhafiran', x: 2050, y: 820, z: 1.55 },
    { t: 'camp', x: 2200, y: 1300, z: 1.1 }, { t: 'consult', x: 1960, y: 930, z: 1.7 }, { t: 'sea', x: 1500, y: 1050, z: 1.2 },
    { t: 'promise', x: 1900, y: 1150, z: 1.05 }, { t: 'outro', x: 1800, y: 1125, z: 1.0 },
  ],
  light: [{ t: 0, v: 0 }],
  groups: [
    { id: 'caravan', side: 'c', dots: 22, w: 170, h: 50, labels: [{ text: 'caravan', from: 'caravan', to: 'camp' }],
      keys: [{ t: 0, x: 1420, y: 220, a: 0 }, { t: 'heard-0.5', a: 0 }, { t: 'heard+0.5', a: 1 }, { t: 'damdam', x: 1560, y: 680 }, { t: 'promise', x: 1650, y: 1050 }, { t: 'outro', x: 1700, y: 1200 }] },
    { id: 'muslims', side: 'a', dots: 40, w: 200, h: 70, labels: [{ text: 'Muslims', from: 'dhafiran', to: 'outro' }],
      keys: [{ t: 0, x: mx - 40, y: my + 120, a: 0 }, { t: 'heard-0.5', a: 0 }, { t: 'heard+0.5', a: 1 }, { t: 'dhafiran', x: 2140, y: 720 }, { t: 'camp', x: 1960, y: 880 }, { t: 'promise', x: 1880, y: 950 }] },
    { id: 'quraysh', side: 'b', dots: 60, w: 260, h: 80, labels: [{ text: 'Quraysh', from: 'camp', to: 'outro' }],
      keys: [{ t: 0, x: kx - 60, y: ky - 140, a: 0 }, { t: 'camp-0.5', a: 0 }, { t: 'camp+0.5', a: 1 }, { t: 'consult', x: 2350, y: 1500 }, { t: 'promise', x: 2200, y: 1330 }] },
  ],
  arrows: [
    { side: 'c', pts: [[1400, 120], [1520, 450], [1600, 820]], t0: 'caravan', t1: 'caravan%0.8', t2: 'damdam', w: 22, dashed: true },
    { side: 'c', pts: [[1580, 720], [1900, 1150], [2250, 1550], [kx - 40, ky - 60]], t0: 'damdam', t1: 'damdam%0.8', t2: 'dhafiran', w: 12, dashed: true },
    { side: 'a', pts: [[mx - 30, my + 90], [2120, 700], [1980, 850]], t0: 'dhafiran', t1: 'dhafiran%0.8', t2: 'camp%0.6', w: 26 },
    { side: 'b', pts: [[kx - 50, ky - 120], [2420, 1580], [2260, 1380]], t0: 'camp', t1: 'camp%0.9', t2: 'sea', w: 26 },
  ],
  pulses: [{ x: 1950, y: 900, r: 200, t: 'promise+0.3', color: '#ffe6a0' }],
  labels: [
    { text: 'Hijaz', x: 2850, y: 1080, style: 'region', size: 60, t0: 'spy' },
    { text: 'Sham', x: 1500, y: 130, style: 'region', size: 48 },
    { text: 'Red Sea', x: 650, y: 1150, style: 'region', size: 52, t0: 'sea' },
    { text: 'Al-Madinah', x: mx + 40, y: my - 110 },
    { text: 'Makkah', x: kx + 40, y: ky - 120 },
    { text: 'Dhafiran', x: 1880, y: 1060, t0: 'dhafiran' },
  ],
}
