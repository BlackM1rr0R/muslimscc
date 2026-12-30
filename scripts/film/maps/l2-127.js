// Xoreoqrafiya: l2-127 "Raising the Foundations of the Ka`bah — Quran 2:127" (map-film.js). YALNIZ data. Makkah vadisi yaxından (yalnız Short).
// ── Ekran etiketləri və mənbə (sözbəsöz): "Makkah", "Ka`bah" (src: "the Ka`bah at Makkah"), "Zamzam" (src: "under a tree near
//    Zamzam"), "a hillock" (src: "a hillock higher than the land surrounding it"), "the foundations of the House" (src: "they raised
//    the foundations of the House"). Say YOXDUR.
//    Şəxs nişanı / fiqur / usta YOXDUR (Ibrahim, Isma`il — heç nə işarələnmir); ox YOXDUR. Bünövrə və divarlar sadə daş xətləridir:
//    ölçü, qapı, örtük, mətndə keçən "this stone" çəkilmir (binanın görünüşü haqqında iddia yoxdur).
// ── Mövqelər sxematikdir (_makkah.js): təpəcik, yanında Zamzam və ağac.
import { V, valley, house, rings } from './_makkah.js'

const [hx, hy] = V.hill, [zx, zy] = V.zam, GLOW = [[hx - 190, hy - 60], [hx - 60, hy - 150], [hx + 100, hy - 140], [hx + 185, hy - 20], [hx + 130, hy + 120], [hx - 40, hy + 160], [hx - 170, hy + 90]]
export default {
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: 'Quran 2:127' },
  beats: ['foundations', 'tree', 'order', 'help', 'hillock', 'raised', 'walls', 'accept'],
  dotR: 8,
  features: valley({ wells: [{ x: zx, y: zy }] }),
  camera: [
    { t: 0, x: 1720, y: 1000, z: 1.3 }, { t: 'tree', x: 1760, y: 1000, z: 1.7 }, { t: 'order', x: 1740, y: 1000, z: 1.75 }, { t: 'help', x: 1700, y: 970, z: 2.0 },
    { t: 'hillock', x: 1700, y: 980, z: 1.8 }, { t: 'hillock%0.7', x: 1660, y: 950, z: 2.3 }, { t: 'raised', x: 1660, y: 950, z: 2.3 },
    { t: 'walls', x: 1660, y: 940, z: 2.45 }, { t: 'walls%1', x: 1670, y: 930, z: 2.1 }, { t: 'accept', x: 1680, y: 940, z: 2.0 }, { t: 'outro', x: 1720, y: 980, z: 1.5 },
  ],
  light: [{ t: 0, v: 1.0 }, { t: 'order', v: 1.25 }, { t: 'help', v: 0.8 }, { t: 'hillock', v: 0.25 }, { t: 'raised', v: 0 }, { t: 'walls', v: 0 }, { t: 'accept', v: 0.3 }, { t: 'outro', v: 0.8 }],
  regions: [
    { pts: GLOW, keys: [{ t: 0, color: '#ffe6a0', a: 0 }, { t: 'order%0.4', color: '#ffe6a0', a: 0 }, { t: 'order%0.9', color: '#ffe6a0', a: 0.1 }, { t: 'help%0.9', color: '#ffe6a0', a: 0.2 }, { t: 'hillock', color: '#ffe6a0', a: 0.12 }, { t: 'hillock%0.6', color: '#ffe6a0', a: 0.34 }, { t: 'raised', color: '#ffe6a0', a: 0.24 }, { t: 'raised%0.7', color: '#ffe6a0', a: 0 }] },
    ...house('raised', 'walls'),
  ],
  pulses: [
    ...rings(V.hill, 'foundations', { n: 3, r: 230 }), ...rings(V.zam, 'tree', { n: 3, r: 120, color: '#cfeaf0' }),
    ...rings(V.zam, 'order', { n: 3, r: 110, to: 0.45, color: '#cfeaf0' }), ...rings(V.hill, 'order', { n: 4, r: 190, from: 0.5, to: 0.95 }),
    ...rings(V.hill, 'help', { n: 5, r: 240, to: 0.95 }), ...rings(V.hill, 'hillock', { n: 5, r: 260, from: 0.3, to: 0.95 }),
    ...rings(V.hill, 'raised', { n: 3, r: 280, from: 0.15 }), ...rings([hx, hy - 60], 'accept', { n: 4, r: 320 }),
  ],
  labels: [
    { text: 'Makkah', x: 1700, y: 700, style: 'region', size: 46, t1: 'hillock' },
    { text: 'Zamzam', x: zx + 125, y: zy + 4 },
    { text: 'a hillock', x: hx - 20, y: hy - 165, t0: 'hillock%0.45', t1: 'raised' },
    { text: 'the foundations of the House', x: hx + 10, y: hy - 165, size: 32, t0: 'raised%0.2', t1: 'walls' },
    { text: 'Ka`bah', x: hx + 10, y: hy - 230, size: 40, t0: 'walls%0.3' },
  ],
}
