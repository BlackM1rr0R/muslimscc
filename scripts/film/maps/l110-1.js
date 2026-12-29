// Xoreoqrafiya: l110-1 "The Conquest and Surah An-Nasr — Quran 110:1-3" (map-film.js). YALNIZ data. Region xəritəsi.
// ── Ekran etiketləri və mənbə (sözbəsöz): "Makkah" (src: "The meaning of Al-Fath here is the conquest of Makkah"), "in crowds"
//    (src: "they entered into the religion of Allah (Islam) in crowds"), "peninsula of the Arabs" (sətir 3: "before the peninsula
//    of the Arabs was laden with faith"). Lövhə "8 AH": src/data/seerah.js conquest h: 8.
//    Al-Madinah şəhər işarəsi var, amma adı bu girişin sətirlərində yoxdur → etiketsiz. "two years" ekranda deyil.
//    Şəxs nişanı YOXDUR (Peyğəmbər ﷺ, `A'ishah, `Umar, Ibn `Abbas). Qızılı nöqtə qrupları = "the different areas of the Arabs".
// ── Mövqelər sxematikdir (Ərəbistan yarımadası; məsafə miqyassız).
import { region } from './_geo.js'

const MK = [1900, 1400], MD = [1720, 1060]
const AREAS = [[2350, 650], [2900, 820], [3050, 1250], [2600, 1350], [2300, 1050], [1650, 620]]
const crowds = AREAS.map(([x, y], i) => ({
  id: `area${i}`, side: 'c', dots: 16, w: 120, h: 50,
  keys: [{ t: 0, x, y, a: 0 }, { t: 'areas-0.4', a: 0 }, { t: `areas+${0.4 + i * 0.35}`, a: 1 }, { t: 'victory', x, y },
    { t: 'victory%0.9', x: MK[0] + (x - MK[0]) * 0.18, y: MK[1] + (y - MK[1]) * 0.18, spread: 0.6 }, { t: 'peninsula', a: 1 }, { t: 'peninsula%0.8', a: 0 }],
}))
export default {
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: '8 AH · Quran 110:1-3' },
  beats: ['fath', 'areas', 'victory', 'peninsula', 'aishah', 'glory', 'interp', 'umar', 'reply', 'ask', 'ibnabbas', 'know'],
  dotR: 8,
  features: region({
    sites: [{ x: MK[0], y: MK[1], kind: 'city', r: 100, n: 40 }, { x: MD[0], y: MD[1], kind: 'city', r: 80, n: 30 }],
  }),
  camera: [
    { t: 0, x: 2000, y: 1100, z: 1.0 }, { t: 'fath', x: 1850, y: 1250, z: 1.4 }, { t: 'areas', x: 2300, y: 1100, z: 1.05 },
    { t: 'victory', x: 2250, y: 1150, z: 1.05 }, { t: 'peninsula', x: 2300, y: 1200, z: 1.0 }, { t: 'aishah', x: 2000, y: 1250, z: 1.25 },
    { t: 'umar', x: 1900, y: 1300, z: 1.45 }, { t: 'know', x: 2000, y: 1200, z: 1.1 }, { t: 'outro', x: 2000, y: 1100, z: 1.0 },
  ],
  light: [{ t: 0, v: 1.2 }, { t: 'fath', v: 0.7 }, { t: 'victory', v: 0.1 }, { t: 'ibnabbas', v: 0.6 }],
  regions: [{ pts: [[1360, 980], [1700, 880], [2300, 820], [2950, 1000], [3150, 1250], [3350, 1550], [3050, 1900], [2400, 2200], [2050, 2250], [1750, 1850], [1450, 1450]],
    keys: [{ t: 0, color: 'c', a: 0 }, { t: 'peninsula', color: 'c', a: 0 }, { t: 'peninsula%0.7', color: 'c', a: 0.32 }, { t: 'know', color: 'c', a: 0.2 }] }],
  groups: [
    { id: 'army', side: 'a', dots: 60, w: 220, h: 80,
      keys: [{ t: 0, x: MD[0], y: MD[1] + 40, a: 0 }, { t: 'fath-0.4', a: 0 }, { t: 'fath+0.4', a: 1 }, { t: 'fath%0.85', x: MK[0] - 40, y: MK[1] - 70 }, { t: 'areas', a: 1 }, { t: 'victory', a: 0.9 }] },
    ...crowds,
  ],
  arrows: [
    { side: 'a', pts: [[MD[0] + 10, MD[1] + 70], [1830, 1220], [MK[0] - 30, MK[1] - 90]], t0: 'fath+0.4', t1: 'fath%0.8', t2: 'victory', w: 24 },
    ...AREAS.map(([x, y]) => ({ side: 'c', pts: [[x, y], [MK[0] + (x - MK[0]) * 0.5 + 40, MK[1] + (y - MK[1]) * 0.5 - 30], [MK[0] + (x - MK[0]) * 0.22, MK[1] + (y - MK[1]) * 0.22]],
      t0: 'victory', t1: 'victory%0.8', t2: 'peninsula%0.6', w: 12, dashed: true })),
  ],
  pulses: [{ x: MK[0], y: MK[1], r: 260, t: 'fath%0.85', color: '#fff2c8' }, { x: MK[0], y: MK[1], r: 360, t: 'victory%0.9', color: '#fff2c8' }],
  labels: [
    { text: 'Makkah', x: MK[0] - 230, y: MK[1] - 20 },
    { text: 'in crowds', x: 2560, y: 1150, style: 'route', size: 30, t0: 'victory%0.3', t1: 'peninsula' },
    { text: 'peninsula of the Arabs', x: 2700, y: 1320, style: 'region', size: 48, t0: 'peninsula' },
  ],
}
