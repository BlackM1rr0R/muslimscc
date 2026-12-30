// Xoreoqrafiya: l22-27 "The Call to Hajj and the Road to Makkah — Quran 22:27" (map-film.js). YALNIZ data. Marşrut xəritəsi (yığcam Hicaz).
// ── Ekran etiketləri və mənbə (sözbəsöz): "`Atiq House" (sətir 0: "the site of the `Atiq House"), "Ka`bah" (sətir 3: "long to see the
//    Ka`bah"), "every route" (sətir 2: "means every route,"), "Medina" (src: "started from Medina"), "Dhul-Hulaifa", "Baida'" (src: "in
//    Dhul-Hulaifa and set out till they reached Baida'"), "Mecca" (src: "reached Mecca on the 4th of Dhul-Hijja"), "Al-Hajun" (src: "near
//    Al-Hajun"), "`Arafat" (src: "returned from `Arafat"). Tarixlər (25 / 4) ekranda YOXDUR; lövhədə il YOXDUR (hədis sətirlərində yoxdur).
//    Hər tərəfdən gələn yolların adı və başlanğıcı YAZILMIR (mətndə ad yoxdur). Şəxs nişanı, qafilə, heyvan YOXDUR — yalnız marşrut xətləri və halqalar.
// ── Mövqelər sxematikdir: Dhul-Hulaifa Medinanın cənub-qərbində, Baida' onun bir az cənub-qərbində, `Arafat Makkahın şərq-cənub-şərqində,
//    Al-Hajun Makkahın yuxarı (şimal) tərəfində; Makkah ətrafı və Medina ətrafı böyüdülmüş göstərilir.
import { hijazK } from './_geo.js'
import { rings, beads } from './_makkah.js'

const MD = [2110, 430], DH = [1985, 590], BD = [1915, 700], MK = [2230, 1160], HJN = [2290, 1010], AR = [2600, 1255]
const ROAD = [BD, [1950, 850], [2090, 1010], [MK[0] - 40, MK[1] - 70]]
// hər tərəfdən yollar: [nöqtələr, başlanğıc beat, pay]
const ROUTES = [
  [[[2250, 560], [2300, 760], [2250, 960], [2235, 1070]], 'proclaim', 0.45], [[[2820, 840], [2620, 960], [2440, 1080], [2320, 1130]], 'proclaim', 0.62],
  [[[1500, 1030], [1720, 1080], [1950, 1150], [2130, 1160]], 'fajj', 0.02], [[[2700, 1470], [2520, 1370], [2380, 1270], [2305, 1210]], 'fajj', 0.12], [[[1880, 720], [1950, 880], [2080, 1010], [2165, 1090]], 'fajj', 0.22],
  [[[2060, 1480], [2120, 1380], [2180, 1290], [2215, 1240]], 'fajj', 0.32], [[[2660, 620], [2520, 800], [2390, 960], [2290, 1080]], 'corner', 0.04], [[[1640, 1330], [1830, 1290], [2010, 1240], [2140, 1195]], 'corner', 0.14],
]
export default {
  shortTail: 'hold',
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: 'Quran 22:27' },
  beats: ['site', 'proclaim', 'fajj', 'corner', 'medina', 'dhulhulaifa', 'date', 'mecca', 'badana', 'hajun'],
  dotR: 8,
  features: hijazK({
    mountains: [
      { x: 1700, y: 200, r: 220, h: 0.55 }, { x: 2600, y: 420, r: 320, h: 0.7 }, { x: 2900, y: 950, r: 300, h: 0.7 }, { x: 2350, y: 780, r: 170, h: 0.4 }, { x: 3250, y: 400, r: 300, h: 0.6 },
      { x: 2430, y: 1130, r: 90, h: 0.4 }, { x: 2750, y: 1700, r: 320, h: 0.6 }, { x: 3300, y: 1650, r: 280, h: 0.6 }, { x: 2250, y: 1900, r: 260, h: 0.5 }, { x: AR[0] + 30, y: AR[1] - 20, r: 55, h: 0.4 },
    ],
    sites: [{ x: MD[0], y: MD[1], kind: 'city', r: 80 }, { x: MK[0], y: MK[1], kind: 'city', r: 80 }, { x: DH[0], y: DH[1], r: 30 }],
    palms: [{ x: MD[0] + 120, y: MD[1] + 40, r: 90, n: 12 }, { x: DH[0] + 45, y: DH[1] + 15, r: 30, n: 3 }],
    roads: [{ pts: [MD, DH, ...ROAD] }],
  }),
  camera: [
    { t: 0, x: 2200, y: 950, z: 1.0 }, { t: 'site', x: 2220, y: 1000, z: 1.2 }, { t: 'site%0.8', x: 2230, y: 1080, z: 1.7 }, { t: 'proclaim', x: 2230, y: 1070, z: 1.7 },
    { t: 'proclaim%0.7', x: 2210, y: 1040, z: 1.2 }, { t: 'fajj', x: 2210, y: 1040, z: 1.15 }, { t: 'corner', x: 2210, y: 1040, z: 1.1 }, { t: 'corner%0.9', x: 2220, y: 1150, z: 1.4 },
    { t: 'medina', x: 2090, y: 620, z: 1.5 }, { t: 'medina%0.8', x: 2030, y: 640, z: 1.8 }, { t: 'dhulhulaifa', x: 1990, y: 660, z: 1.8 }, { t: 'date', x: 2010, y: 730, z: 1.5 },
    { t: 'mecca', x: 2020, y: 760, z: 1.45 }, { t: 'mecca%0.55', x: 2200, y: 1070, z: 1.7 }, { t: 'badana', x: 2230, y: 1080, z: 1.7 }, { t: 'hajun', x: 2240, y: 1080, z: 1.6 }, { t: 'hajun%0.5', x: 2380, y: 1120, z: 1.5 }, { t: 'outro', x: 2220, y: 950, z: 1.05 },
  ],
  light: [{ t: 0, v: 0.8 }, { t: 'site', v: 0.4 }, { t: 'proclaim', v: 0 }, { t: 'medina', v: 0.2 }, { t: 'dhulhulaifa', v: 0.9 }, { t: 'date', v: 0.1 }, { t: 'mecca', v: 0.1 }, { t: 'hajun', v: 0.4 }],
  arrows: [
    ...ROUTES.map(([pts, b, q]) => ({ side: 'c', pts, t0: `${b}%${q}`, t1: `${b}%${Math.min(1, q + 0.45)}`, t2: 'medina', w: 15, dashed: true })),
    { side: 'a', pts: [[MD[0] - 40, MD[1] + 50], [2050, 520], [DH[0] + 20, DH[1] - 25]], t0: 'medina%0.05', t1: 'medina%0.75', t2: 'hajun', w: 18 },
    { side: 'a', pts: [[DH[0] - 15, DH[1] + 25], [1950, 650], [BD[0] + 12, BD[1] - 20]], t0: 'dhulhulaifa%0.15', t1: 'dhulhulaifa%0.5', t2: 'hajun', w: 18 },
    { side: 'a', pts: ROAD, t0: 'mecca', t1: 'mecca%0.5', t2: 'hajun%0.4', w: 20 },
    { side: 'a', pts: [[MK[0] + 20, MK[1] - 60], [2255, 1090], [HJN[0] - 5, HJN[1] + 35]], t0: 'hajun%0.02', t1: 'hajun%0.22', w: 14 },
    { side: 'a', pts: [[AR[0] - 60, AR[1] - 10], [2460, 1255], [MK[0] + 105, MK[1] + 30]], t0: 'hajun%0.62', t1: 'hajun%0.95', w: 18, dashed: true },
  ],
  pulses: [
    ...rings(MK, 'site', { n: 5, r: 220 }), ...rings(MK, 'proclaim', { n: 6, r: 420, to: 0.95 }), ...rings(MK, 'fajj', { n: 3, r: 260, from: 0.2 }),
    ...ROUTES.flatMap(([pts], i) => beads(pts, 'corner', { n: 9, from: 0.1 + i * 0.06, to: 0.42 + i * 0.06, r: 38 })), ...rings(MK, 'corner', { n: 4, r: 240, from: 0.4, to: 0.95 }),
    ...rings(MD, 'medina', { n: 2, r: 160, to: 0.15 }), ...rings(DH, 'medina', { n: 2, r: 130, from: 0.78, to: 0.92 }),
    ...rings(BD, 'dhulhulaifa', { n: 3, r: 150, from: 0.5, to: 0.8 }), ...rings(BD, 'date', { n: 2, r: 130 }),
    ...rings(MK, 'mecca', { n: 5, r: 190, from: 0.52, to: 0.95 }), ...rings(MK, 'badana', { n: 3, r: 180 }), ...rings(HJN, 'hajun', { n: 2, r: 120, from: 0.22, to: 0.34 }), ...rings(AR, 'hajun', { n: 2, r: 150, from: 0.52, to: 0.62 }),
  ],
  labels: [
    { text: '`Atiq House', x: MK[0], y: MK[1] - 125, size: 36, t0: 'site%0.2', t1: 'proclaim%0.5' },
    { text: 'every route', x: 1800, y: 985, size: 30, t0: 'fajj%0.25', t1: 'corner%0.6' },
    { text: 'Ka`bah', x: MK[0] + 200, y: MK[1] + 32, size: 38, t0: 'corner%0.3', t1: 'medina' },
    { text: 'Medina', x: MD[0] + 180, y: MD[1] - 60, size: 38, t0: 'medina-0.3', t1: 'mecca%0.6' },
    { text: 'Dhul-Hulaifa', x: DH[0] + 215, y: DH[1] + 40, size: 32, t0: 'medina%0.5' },
    { text: 'Baida\'', x: BD[0] - 100, y: BD[1] + 10, size: 32, t0: 'dhulhulaifa%0.3' },
    { text: 'Mecca', x: MK[0] - 165, y: MK[1] + 45, size: 38, t0: 'mecca%0.3' },
    { text: 'Al-Hajun', x: HJN[0] + 20, y: HJN[1] - 60, size: 30, t0: 'hajun%0.12' },
    { text: '`Arafat', x: AR[0] + 20, y: AR[1] - 95, size: 34, t0: 'hajun%0.48' },
  ],
}
