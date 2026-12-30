// Xoreoqrafiya: l14-37 "Hajar and Isma`il in the Valley of Makkah — Quran 14:37" (map-film.js). YALNIZ data. Makkah vadisi yaxından.
// ── Ekran etiketləri və mənbə (sözbəsöz): "Makkah" (sətir 1: "in the Sacred City, Makkah"), "from all around" (eyni sətir), "a tree",
//    "Zamzam" (src: "to a place near the Ka`ba under a tree on the spot of Zamzam"), "this valley" (hədis 3: "leaving us in this valley"),
//    "Safa" (src: "the mountain of Safa was the nearest mountain"), "Marwa" (src: "reached the Marwa mountain"), "Jurhum" (hədis 9: "from
//    the tribe of Jurhum"), "the lower part of Mecca" (src: eynilə), "permanent residents" (hədis 15). Say YOXDUR.
//    Kada' ünvanlanmır (yeri mübahisəlidir) — yalnız vadiyə girən cığır. Ka`bah hələ tikilməyib → etiketsiz təpəcik.
//    Şəxs nişanı YOXDUR (Ibrahim, Hajar, Isma`il); mələk və quş TƏSVİR EDİLMİR — su yalnız öz-özünə görünən hövzə və halqadır.
//    Yeganə nöqtə dəstəsi — mətndəki adsız "Jurhum" ailəsi (göndərilən elçilər yalnız gediş-qayıdış xətti ilə). Sonda boş çadırlar.
// ── Mövqelər sxematikdir (_makkah.js). Gedən yolun təyinatı göstərilmir.
import { V, valley, water, rings, beads, tents } from './_makkah.js'

const [sx, sy] = V.safa, [mx, my] = V.marwa, [zx, zy] = V.zam, [lx, ly] = V.low
const RUN = [[sx - 20, sy - 60], [1980, 1000], [1950, 780], [mx - 10, my + 90]]
export default {
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: 'Quran 14:37' },
  beats: ['accepted', 'fruits', 'girdle', 'brought', 'alone', 'leaving', 'ordered', 'waterskin', 'safa', 'marwa', 'water', 'jurhum', 'lower', 'nowater', 'messengers', 'permission', 'agreed', 'settled'],
  dotR: 8,
  features: valley(),
  camera: [
    { t: 0, x: 1800, y: 1000, z: 1.0 }, { t: 'fruits', x: 1800, y: 980, z: 1.05 }, { t: 'girdle', x: 1830, y: 970, z: 1.2 }, { t: 'brought', x: 1850, y: 960, z: 1.3 }, { t: 'brought%0.8', x: 1790, y: 1000, z: 1.8 },
    { t: 'alone', x: 1780, y: 1000, z: 1.7 }, { t: 'leaving', x: 1750, y: 960, z: 1.35 }, { t: 'ordered', x: 1700, y: 900, z: 1.3 }, { t: 'waterskin', x: 1780, y: 980, z: 1.55 }, { t: 'waterskin%0.9', x: 1800, y: 1010, z: 1.9 }, { t: 'safa', x: 1820, y: 1010, z: 1.8 },
    { t: 'safa%0.7', x: 1980, y: 1080, z: 1.8 }, { t: 'marwa', x: 2000, y: 1000, z: 1.6 }, { t: 'marwa%0.8', x: 1980, y: 900, z: 1.5 }, { t: 'water', x: 1900, y: 960, z: 1.7 },
    { t: 'water%0.5', x: 1800, y: 1000, z: 2.3 }, { t: 'jurhum', x: 1720, y: 1100, z: 1.6 }, { t: 'jurhum%0.7', x: 1540, y: 1330, z: 1.6 }, { t: 'lower', x: 1540, y: 1440, z: 1.7 },
    { t: 'lower%0.9', x: 1560, y: 1390, z: 1.6 }, { t: 'nowater', x: 1620, y: 1300, z: 1.5 }, { t: 'messengers', x: 1660, y: 1230, z: 1.55 }, { t: 'permission', x: 1690, y: 1180, z: 1.6 }, { t: 'agreed', x: 1660, y: 1190, z: 1.55 }, { t: 'settled', x: 1700, y: 1130, z: 1.6 }, { t: 'outro', x: 1760, y: 1060, z: 1.2 },
  ],
  light: [{ t: 0, v: 1.0 }, { t: 'fruits', v: 0.2 }, { t: 'brought', v: 0 }, { t: 'leaving', v: 0.3 }, { t: 'ordered', v: 0.6 }, { t: 'waterskin', v: 0.2 }, { t: 'waterskin%0.8', v: 0 }, { t: 'safa', v: 0.1 }, { t: 'marwa', v: 0 }, { t: 'water', v: 0.1 }, { t: 'jurhum', v: 0.3 }, { t: 'agreed', v: 0.6 }, { t: 'settled', v: 0.9 }],
  sides: { a: { fill: '#8a6a3c', edge: '#4a3418' } },
  regions: [...water('water'), ...tents([[1540, 1225], [1400, 1205], [1470, 1300], [1330, 1290], [1590, 1330], [1400, 1390]], 'settled', { s: 96 })],
  groups: [
    { id: 'jurhum', side: 'a', dots: 16, w: 130, h: 56, labels: [{ text: 'Jurhum', from: 'jurhum%0.4', to: 'agreed%0.3' }],
      keys: [{ t: 0, x: 1010, y: 1530, a: 0 }, { t: 'jurhum%0.15', a: 0 }, { t: 'jurhum%0.35', x: 1130, y: 1540, a: 1 }, { t: 'lower%0.4', x: lx, y: ly - 30 }, { t: 'agreed%0.3', x: lx, y: ly - 30 }, { t: 'settled%0.15', x: 1470, y: 1330, a: 1 }, { t: 'settled%0.3', a: 0 }] },
  ],
  arrows: [
    // t1: meyvələr "from all around" — dörd tərəfdən yığılan cığırlar
    ...[[[1130, 760], [1350, 850], [1520, 900]], [[2560, 700], [2250, 820], [1960, 930]], [[2480, 1420], [2160, 1330], [1900, 1130]], [[1180, 1330], [1400, 1200], [1580, 1060]]].map((pts, i) => ({ side: 'c', pts, t0: `fruits%${0.3 + i * 0.1}`, t1: `fruits%${0.62 + i * 0.1}`, t2: 'girdle', w: 15, dashed: true })),
    { side: 'c', pts: [[2290, 330], [2150, 600], [1980, 830], [zx + 40, zy - 70]], t0: 'brought', t1: 'brought%0.6', t2: 'alone%0.4', w: 18, dashed: true },
    { side: 'c', pts: [[zx - 20, zy - 80], [1780, 780], [1830, 520], [1960, 260], [2160, 90]], t0: 'alone%0.7', t1: 'ordered%0.9', t2: 'waterskin%0.3', w: 18, dashed: true },
    { side: 'c', pts: [[zx + 60, zy + 30], [1930, 1110], [sx - 60, sy - 20]], t0: 'safa%0.45', t1: 'safa%0.9', t2: 'marwa%0.3', w: 18, dashed: true },
    { side: 'c', pts: RUN, t0: 'marwa', t1: 'marwa%0.9', t2: 'water%0.4', w: 18, dashed: true },
    { side: 'a', pts: [[930, 1520], [1100, 1550], [1300, 1530], [lx - 80, ly - 20]], t0: 'jurhum%0.1', t1: 'lower%0.4', t2: 'messengers', w: 18, dashed: true },
    { side: 'a', pts: [[lx + 80, ly - 70], [1665, 1350], [1755, 1205]], t0: 'messengers', t1: 'messengers%0.4', t2: 'agreed', w: 16, dashed: true },
    { side: 'a', pts: [[1800, 1230], [1715, 1375], [lx + 130, ly - 40]], t0: 'messengers%0.5', t1: 'messengers%0.95', t2: 'agreed', w: 16, dashed: true },
    { side: 'a', pts: [[900, 1500], [1070, 1440], [1230, 1370]], t0: 'settled', t1: 'settled%0.45', t2: 'settled%0.8', w: 16, dashed: true },
  ],
  pulses: [
    ...rings([zx - 60, zy], 'accepted', { n: 2, r: 320 }), ...rings(V.zam, 'girdle', { n: 2, r: 260, to: 0.6 }), ...rings(V.zam, 'brought', { n: 2, r: 150, from: 0.6, to: 0.8 }), ...rings([zx, zy], 'alone', { n: 3, r: 420, to: 0.6 }),
    ...rings(V.zam, 'ordered', { n: 3, r: 150, from: 0.4 }), ...rings(V.zam, 'waterskin', { n: 4, r: 130 }), ...rings(V.zam, 'safa', { n: 2, r: 130, to: 0.25 }), ...rings(V.safa, 'safa', { n: 2, r: 190, from: 0.85, to: 0.95 }),
    ...beads(RUN, 'marwa', { n: 12, from: 0.1, to: 0.9 }), ...rings(V.marwa, 'marwa', { n: 2, r: 190, from: 0.88, to: 0.97 }),
    ...rings(V.zam, 'water', { n: 6, r: 180, from: 0.3, to: 0.95, color: '#cfeaf0' }), ...rings(V.zam, 'lower', { n: 3, r: 170, from: 0.45, color: '#cfeaf0' }),
    ...rings(V.zam, 'nowater', { n: 4, r: 190, color: '#cfeaf0' }), ...rings(V.zam, 'messengers', { n: 3, r: 180, from: 0.4, to: 0.6, color: '#cfeaf0' }), ...rings(V.zam, 'permission', { n: 5, r: 200, color: '#cfeaf0' }), ...rings(V.zam, 'settled', { n: 3, r: 170, from: 0.5, color: '#cfeaf0' }),
  ],
  labels: [
    { text: 'Makkah', x: 1800, y: 640, style: 'region', size: 52, t1: 'brought' },
    { text: 'from all around', x: 2330, y: 1080, size: 28, t0: 'fruits%0.6', t1: 'girdle' },
    { text: 'Zamzam', x: zx - 135, y: zy + 26, t0: 'brought%0.4' },
    { text: 'a tree', x: 1735, y: 1130, size: 26, t0: 'brought%0.4', t1: 'ordered' },
    { text: 'this valley', x: 2170, y: 800, size: 28, t0: 'leaving%0.4', t1: 'ordered%0.8' },
    { text: 'Safa', x: sx + 125, y: sy + 15, size: 38, t0: 'safa%0.4' },
    { text: 'Marwa', x: mx + 145, y: my - 5, size: 38, t0: 'marwa%0.4' },
    { text: 'the lower part of Mecca', x: 1800, y: 1475, size: 30, t0: 'lower%0.2', t1: 'messengers' },
    { text: 'permanent residents', x: 1420, y: 1120, size: 28, t0: 'settled%0.6' },
  ],
}
