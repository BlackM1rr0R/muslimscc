// Xoreoqrafiya: l2-158 "As-Safa and Al-Marwah — Quran 2:158" (map-film.js). YALNIZ data. Makkah vadisi yaxından.
// ── Ekran etiketləri və mənbə (sözbəsöz): "As-Safa", "Al-Marwah" (src: "between As-Safa and Al-Marwah"), "Makkah" (src: "left them
//    in Makkah"), "the well of Zamzam" (src: "the well of Zamzam"), "straight path" (sətir 6: "to guide him to the straight path").
//    Gediş-gəliş SAYI YOXDUR (ekranda da, mətn etiketində də): iki tərəfə xətt eyni vaxtda çəkilir, işıq hər iki istiqamətdə axır.
//    Şəxs nişanı / fiqur YOXDUR (Hajar, Isma`il, Ibrahim — heç nə işarələnmir). Ka`bah adı çəkilmir → təpəcik etiketsizdir.
// ── Mövqelər sxematikdir (_makkah.js): As-Safa cənubda, Al-Marwah şimalda, Zamzam aralarındakı vadinin qərb tərəfində.
import { V, valley, water, rings, beads } from './_makkah.js'

const [sx, sy] = V.safa, [mx, my] = V.marwa, [zx, zy] = V.zam
const UP = [[sx - 10, sy - 60], [1985, 1000], [1950, 780], [mx - 30, my + 90]], DOWN = [[mx + 30, my + 90], [2030, 780], [2070, 1000], [sx + 30, sy - 70]]
const MID = [[sx, sy - 50], [2030, 1000], [1995, 780], [mx, my + 70]]
const both = (b, o = {}) => [...beads(MID, b, { n: 14, to: 0.9, ...o }), ...beads([...MID].reverse(), b, { n: 14, to: 0.9, ...o })]
export default {
  world: { w: 3600, h: 2250 },
  palette: 'mountains',
  plate: { sub: 'Quran 2:158' },
  beats: ['sunnah', 'origin', 'between', 'humble', 'zamzam', 'sai', 'guide', 'firm'],
  dotR: 8,
  features: valley(),
  camera: [
    { t: 0, x: 1950, y: 1000, z: 1.05 }, { t: 'sunnah', x: 1950, y: 1030, z: 1.15 }, { t: 'sunnah%0.6', x: 1970, y: 1030, z: 1.35 }, { t: 'origin', x: 1960, y: 1030, z: 1.25 }, { t: 'origin%0.8', x: 1980, y: 1030, z: 1.45 }, { t: 'between', x: 1990, y: 1030, z: 1.5 },
    { t: 'humble', x: 1980, y: 1030, z: 1.6 }, { t: 'zamzam', x: 1900, y: 1000, z: 1.7 }, { t: 'zamzam%0.5', x: 1830, y: 1010, z: 2.3 }, { t: 'sai', x: 1860, y: 1000, z: 1.9 },
    { t: 'sai%0.4', x: 1980, y: 1030, z: 1.45 }, { t: 'guide', x: 1990, y: 1030, z: 1.5 }, { t: 'firm', x: 1970, y: 1040, z: 1.4 }, { t: 'outro', x: 1950, y: 1000, z: 1.1 },
  ],
  light: [{ t: 0, v: 0.5 }, { t: 'origin', v: 0.2 }, { t: 'between', v: 0.5 }, { t: 'humble', v: 1.25 }, { t: 'zamzam', v: 1.1 }, { t: 'zamzam%0.5', v: 0.1 }, { t: 'sai', v: 0 }, { t: 'guide', v: 0.3 }, { t: 'firm', v: 0.7 }, { t: 'firm%0.9', v: 0 }],
  regions: water('zamzam'),
  arrows: [
    { side: 'c', pts: UP, t0: 'origin%0.45', t1: 'origin%0.85', t2: 'zamzam', w: 15, dashed: true },
    { side: 'c', pts: DOWN, t0: 'origin%0.45', t1: 'origin%0.85', t2: 'zamzam', w: 15, dashed: true },
    { side: 'c', pts: UP, t0: 'sai%0.2', t1: 'sai%0.6', w: 15, dashed: true },
    { side: 'c', pts: DOWN, t0: 'sai%0.2', t1: 'sai%0.6', w: 15, dashed: true },
  ],
  pulses: [
    ...rings(V.safa, 'sunnah', { n: 3, r: 180, from: 0.12, to: 0.4 }), ...rings(V.marwa, 'sunnah', { n: 3, r: 180, from: 0.2, to: 0.48 }), ...both('sunnah', { from: 0.5, to: 0.95 }),
    ...rings(V.safa, 'origin', { n: 2, r: 170, from: 0.36, to: 0.45 }), ...rings(V.marwa, 'origin', { n: 2, r: 170, from: 0.4, to: 0.49 }),
    ...both('between', { from: 0.05 }), ...rings(MID[1], 'humble', { n: 3, r: 260 }),
    ...rings(V.zam, 'zamzam', { n: 6, r: 170, from: 0.3, to: 0.95, color: '#cfeaf0' }),
    ...both('sai', { from: 0.45, to: 0.95 }), ...both('guide'), ...rings(V.zam, 'firm', { n: 4, r: 150, color: '#cfeaf0' }), ...both('firm'),
  ],
  labels: [
    { text: 'Makkah', x: 1480, y: 700, style: 'region', size: 48, t1: 'between' },
    { text: 'As-Safa', x: sx + 150, y: sy - 40, size: 38 },
    { text: 'Al-Marwah', x: mx + 185, y: my - 10, size: 38 },
    { text: 'the well of Zamzam', x: zx - 265, y: zy + 20, size: 32, t0: 'zamzam%0.35' },
    { text: 'straight path', x: 2200, y: 850, size: 28, t0: 'guide%0.4', t1: 'firm%0.7' },
  ],
}
