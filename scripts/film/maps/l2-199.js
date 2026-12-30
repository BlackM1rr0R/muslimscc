// Xoreoqrafiya: l2-199 "From `Arafat to Al-Muzdalifah — Quran 2:199" (map-film.js). YALNIZ data. Yerli xəritə (yalnız Short).
// ── Ekran etiketləri və mənbə (sözbəsöz): "`Arafat", "Al-Muzdalifah" (src: "stand at `Arafat to also move on to Al-Muzdalifah"),
//    "Al-Mash`ar Al-Haram" (src: "at Al-Mash`ar Al-Haram"), "Mina" (src: "from Al-Muzdalifah to Mina"), "the sanctuary" (sətir 1: "used to
//    remain in the sanctuary, near Al-Muzdalifah"), "Quraysh", "the rest of the Arabs" (sətir 2: "Quraysh and their allies … used to stay in
//    Al-Muzdalifah while the rest of the Arabs would stand at `Arafat"). "Makkah": src/data/seerah.js (farewell; bu sətirlərdə ad yoxdur).
//    Nöqtələr yalnız mətndəki adsız topluluqlardır. Şəxs nişanı YOXDUR (Peyğəmbər ﷺ, Jubayr bin Mut`im, `A'ishah), dəvə və daşlama YOXDUR.
// ── Mövqelər sxematikdir (şərqdən qərbə: `Arafat → Al-Muzdalifah → Mina → Makkah). "the sanctuary" — təxmini ərazi tonudur, dəqiq
//    sərhəd deyil: Al-Muzdalifah içində, `Arafat xaricində. Al-Mash`ar Al-Haram Al-Muzdalifahdadır.
import { rings, beads } from './_makkah.js'

const AR = [2290, 1190], MZ = [1930, 960], MN = [1640, 800], MK = [1330, 700], MS = [1890, 900]
const GO = [[AR[0] - 60, AR[1] - 50], [2160, 1090], [2060, 1050], [MZ[0] + 70, MZ[1] + 40]]
const blob = ([x, y], rx, ry) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283, k = 1 + 0.1 * Math.sin(i * 2.7 + x); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k] })
const glow = (keys) => keys.map(([t, a]) => ({ t, color: '#ffe6a0', a }))
export default {
  world: { w: 3600, h: 2250 },
  palette: 'mountains',
  plate: { sub: 'Quran 2:199' },
  beats: ['order', 'sanctuary', 'hums', 'proceed', 'jubayr', 'fromhums', 'here', 'sahihayn', 'mina', 'remember'],
  dotR: 8,
  features: {
    dunes: false, rocks: 190, wadiPalms: false,
    mountains: [
      { x: AR[0] + 60, y: AR[1] - 90, r: 60, h: 0.55 }, { x: 2680, y: 980, r: 300, h: 0.75 }, { x: 2230, y: 780, r: 170, h: 0.6 }, { x: 1950, y: 620, r: 190, h: 0.65 }, { x: 1560, y: 560, r: 130, h: 0.55 },
      { x: 1700, y: 1130, r: 190, h: 0.65 }, { x: 1420, y: 940, r: 130, h: 0.55 }, { x: 2060, y: 1390, r: 200, h: 0.6 }, { x: 1150, y: 480, r: 200, h: 0.6 }, { x: 900, y: 1100, r: 300, h: 0.7 }, { x: 2900, y: 1700, r: 360, h: 0.6 }, { x: 1500, y: 1800, r: 380, h: 0.6 }, { x: 2900, y: 350, r: 340, h: 0.65 },
    ],
    wadis: [{ pts: [[2900, 1420], [2480, 1300], [2200, 1130], [1930, 970], [1640, 810], [1330, 720], [900, 760]], w: 90 }],
    sites: [{ x: MK[0], y: MK[1], kind: 'city', r: 80, n: 30 }, { x: MS[0], y: MS[1], r: 30 }],
  },
  camera: [
    { t: 0, x: 1900, y: 1000, z: 1.05 }, { t: 'order', x: 2150, y: 1080, z: 1.5 }, { t: 'order%0.7', x: 2060, y: 1100, z: 1.6 }, { t: 'sanctuary', x: 2080, y: 1050, z: 1.5 }, { t: 'sanctuary%0.6', x: 1950, y: 1000, z: 1.3 },
    { t: 'hums', x: 2080, y: 1060, z: 1.4 }, { t: 'hums%0.8', x: 2110, y: 1070, z: 1.55 }, { t: 'proceed', x: 2130, y: 1080, z: 1.55 }, { t: 'proceed%0.9', x: 2060, y: 1060, z: 1.45 },
    { t: 'jubayr', x: 2080, y: 1050, z: 1.45 }, { t: 'jubayr%0.8', x: 2230, y: 1120, z: 1.8 }, { t: 'fromhums', x: 2140, y: 1080, z: 1.6 }, { t: 'here', x: 2190, y: 1100, z: 1.75 }, { t: 'sahihayn', x: 2150, y: 1080, z: 1.5 },
    { t: 'mina', x: 1850, y: 960, z: 1.5 }, { t: 'mina%0.7', x: 1760, y: 920, z: 1.7 }, { t: 'remember', x: 1850, y: 950, z: 1.25 }, { t: 'outro', x: 1900, y: 1000, z: 1.05 },
  ],
  light: [{ t: 0, v: 0.6 }, { t: 'order', v: 0.4 }, { t: 'order%0.8', v: 1.1 }, { t: 'sanctuary', v: 0.6 }, { t: 'hums', v: 0.2 }, { t: 'proceed', v: 0.4 }, { t: 'proceed%0.9', v: 1.0 }, { t: 'jubayr', v: 0 }, { t: 'sahihayn', v: 0.3 }, { t: 'mina', v: 0.9 }, { t: 'mina%0.8', v: 0.1 }, { t: 'remember', v: 0.8 }],
  sides: { b: { fill: '#8d5a3a', edge: '#4a2a16' } },
  regions: [
    { pts: [[1060, 520], [1500, 440], [1900, 520], [2120, 760], [2130, 990], [2010, 1180], [1700, 1200], [1350, 1080], [1080, 880]], keys: [{ t: 0, color: 'c', a: 0 }, { t: 'sanctuary%0.3', color: 'c', a: 0 }, { t: 'sanctuary%0.6', color: 'c', a: 0.2 }, { t: 'hums%0.1', color: 'c', a: 0.14 }, { t: 'fromhums', color: 'c', a: 0.12 }, { t: 'sahihayn', color: 'c', a: 0 }] },
    { pts: blob(AR, 190, 120), keys: glow([[0, 0.12], ['order%0.2', 0.32], ['order%0.7', 0.1], ['sanctuary%0.2', 0.3], ['proceed%0.3', 0.34], ['proceed%0.9', 0.12], ['jubayr%0.5', 0.12], ['jubayr%0.9', 0.36], ['fromhums%0.5', 0.14], ['here%0.6', 0.4], ['mina', 0.08]]) },
    { pts: blob(MZ, 130, 90), keys: glow([[0, 0.1], ['order%0.5', 0.1], ['order%0.85', 0.36], ['proceed%0.5', 0.1], ['proceed%0.95', 0.34], ['jubayr', 0.08], ['fromhums%0.5', 0.36], ['here%0.6', 0.08], ['mina%0.2', 0.3], ['mina%0.8', 0.1]]) },
    { pts: blob(MN, 120, 75), keys: glow([[0, 0], ['mina%0.4', 0], ['mina%0.8', 0.36]]) },
  ],
  groups: [
    { id: 'hums', side: 'b', dots: 18, w: 130, h: 60, labels: [{ text: 'Quraysh', from: 'sanctuary%0.45', to: 'proceed%0.3' }],
      keys: [{ t: 0, x: MZ[0] + 20, y: MZ[1] + 15, a: 0 }, { t: 'sanctuary%0.4', a: 0 }, { t: 'sanctuary%0.55', a: 1 }, { t: 'proceed%0.3', a: 1 }, { t: 'proceed%0.6', a: 0 }] },
    { id: 'arabs', side: 'a', dots: 46, w: 240, h: 100, labels: [{ text: 'the rest of the Arabs', from: 'hums%0.5', to: 'proceed%0.2' }],
      keys: [{ t: 0, x: AR[0] + 5, y: AR[1] + 20, a: 0 }, { t: 'sanctuary%0.08', a: 0 }, { t: 'sanctuary%0.25', a: 0.95 }, { t: 'hums%0.45', spread: 0.9 }, { t: 'hums%0.7', spread: 1.12 }, { t: 'proceed%0.3', a: 0.95 }, { t: 'proceed%0.6', a: 0 }] },
  ],
  arrows: [
    { side: 'c', pts: GO, t0: 'order%0.3', t1: 'order%0.7', t2: 'sanctuary%0.3', w: 22 },
    { side: 'c', pts: GO, t0: 'proceed%0.45', t1: 'proceed%0.95', t2: 'jubayr', w: 22 },
    { side: 'c', pts: [[1960, 1150], [2010, 1260], [2110, 1300], [2130, 1210], [2210, 1200]], t0: 'jubayr%0.2', t1: 'jubayr%0.7', t2: 'fromhums', w: 13, dashed: true },
    { side: 'c', pts: [[MZ[0] - 50, MZ[1] - 25], [1800, 895], [MN[0] + 80, MN[1] + 40]], t0: 'mina%0.4', t1: 'mina%0.75', w: 22 },
  ],
  pulses: [
    ...rings(AR, 'order', { n: 2, r: 200, to: 0.2 }), ...rings(MS, 'order', { n: 4, r: 190, from: 0.7, to: 0.95 }), ...rings(AR, 'sanctuary', { n: 3, r: 220, to: 0.3 }), ...rings(MZ, 'sanctuary', { n: 4, r: 190, from: 0.45, to: 0.95 }),
    ...rings(MZ, 'hums', { n: 3, r: 180, from: 0.1, to: 0.5 }), ...rings(AR, 'hums', { n: 3, r: 230, from: 0.6, to: 0.92 }), ...rings(AR, 'proceed', { n: 3, r: 230, from: 0.1, to: 0.42 }),
    ...rings(AR, 'jubayr', { n: 4, r: 220, from: 0.7, to: 0.96 }), ...rings(MZ, 'fromhums', { n: 3, r: 190 }), ...rings(AR, 'here', { n: 3, r: 240 }), ...rings(AR, 'sahihayn', { n: 2, r: 200 }),
    ...rings(MZ, 'mina', { n: 2, r: 180, from: 0.2, to: 0.35 }), ...rings(MN, 'mina', { n: 3, r: 190, from: 0.75, to: 0.95 }), ...beads([AR, MZ, MN], 'remember', { n: 16, r: 50 }),
  ],
  labels: [
    { text: '`Arafat', x: AR[0] + 20, y: AR[1] + 165, size: 40 },
    { text: 'Al-Muzdalifah', x: MZ[0] - 40, y: MZ[1] + 135, size: 36 },
    { text: 'Al-Mash`ar Al-Haram', x: MS[0] - 10, y: MS[1] - 85, size: 30, t0: 'order%0.7', t1: 'sanctuary%0.35' },
    { text: 'the sanctuary', x: 1640, y: 660, size: 30, t0: 'sanctuary%0.4', t1: 'proceed' },
    { text: 'Mina', x: MN[0], y: MN[1] - 105, size: 38, t0: 'mina-0.4' },
    { text: 'Makkah', x: MK[0], y: MK[1] - 120, size: 36 },
  ],
}
