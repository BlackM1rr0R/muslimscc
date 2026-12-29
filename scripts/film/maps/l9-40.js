// Xoreoqrafiya: l9-40 "The Cave during the Hijrah — Quran 9:40" (map-film.js). YALNIZ data. Marşrut xəritəsi (yığcam Hicaz).
// ── Ekran etiketləri və mənbə (sözbəsöz): "cave of Thawr" (src: "to the cave of Thawr"), "three days" (src: "They remained in
//    the cave for three days"), "Makkah" (sətir 3: "returned (to Makkah)"), "Al-Madinah" (src: "they proceed to Al-Madinah").
//    Lövhə "1 AH": src/data/seerah.js hijrah h: 1. Başqa say YOXDUR.
//    Peyğəmbər ﷺ və Abu Bakr üçün nişan YOXDUR — yalnız qızılı marşrut xətti. Təqibçilər adsız qırmızı nöqtələr.
//    Mələklər ("forces which you saw not") TƏSVİR EDİLMİR.
// ── Mövqelər ümumi təsvirdir (mağara Makkahdan cənubda; çıxış qərbə, sonra sahil boyu şimala Al-Madinah).
import { HK, hijazK } from './_geo.js'

const [mx, my] = HK.madinah, [kx, ky] = HK.makkah, [cx, cy] = HK.thawr
export default {
  world: { w: 3600, h: 2250 },
  palette: 'mountains',
  plate: { sub: '1 AH · Quran 9:40' },
  beats: ['help', 'drove', 'hijrah', 'cave', 'fear', 'reassure', 'two', 'sakinah', 'forces', 'word', 'mighty', 'hadith'],
  dotR: 8,
  features: hijazK({
    mountains: [...hijazK().mountains, { x: cx + 20, y: cy + 30, r: 150, h: 0.45 }],
    sites: [{ x: mx, y: my, kind: 'city', r: 80 }, { x: kx, y: ky, kind: 'city', r: 90 }, { x: cx, y: cy - 10, kind: 'cave' }],
    roads: [{ pts: [[kx, ky], [2150, 1080], [1900, 900], [1700, 640], [1850, 480], [mx, my]] }],
  }),
  camera: [
    { t: 0, x: 2000, y: 900, z: 1.0 }, { t: 'drove', x: 2100, y: 900, z: 1.0 }, { t: 'hijrah', x: 2420, y: 1280, z: 1.4 },
    { t: 'cave', x: 2440, y: 1320, z: 1.5 }, { t: 'fear', x: 2470, y: 1330, z: 1.6 }, { t: 'sakinah', x: 2450, y: 1320, z: 1.45 },
    { t: 'word', x: 2100, y: 1000, z: 1.05 }, { t: 'mighty', x: 2050, y: 950, z: 1.0 }, { t: 'outro', x: 2000, y: 900, z: 1.0 },
  ],
  light: [{ t: 0, v: 0.6 }, { t: 'hijrah', v: 1.9 }, { t: 'sakinah', v: 1.7 }, { t: 'word', v: 1.0 }, { t: 'mighty', v: 0.2 }],
  groups: [
    { id: 'pursuers', side: 'b', dots: 18, w: 140, h: 50,
      keys: [{ t: 0, x: kx, y: ky - 10, a: 0 }, { t: 'cave-0.5', a: 0 }, { t: 'cave+0.5', a: 0.95 }, { t: 'fear', x: cx + 150, y: cy - 80 },
        { t: 'two', x: cx + 135, y: cy - 85 }, { t: 'sakinah', x: cx + 135, y: cy - 85 }, { t: 'sakinah%1', x: kx - 20, y: ky - 20 }, { t: 'forces%0.5', a: 0 }] },
  ],
  arrows: [
    { side: 'c', pts: [[kx + 20, ky + 30], [cx - 60, cy - 50], [cx - 25, cy - 20]], t0: 'hijrah%0.4', t1: 'hijrah%0.9', t2: 'word', w: 14, dashed: true },
    { side: 'c', pts: [[cx - 30, cy], [2200, 1470], [1950, 1300], [1800, 1050], [1700, 640], [1880, 470], [mx - 20, my + 40]], t0: 'word', t1: 'word%0.9', t2: 'hadith', w: 18, dashed: true },
  ],
  pulses: [{ x: cx, y: cy - 10, r: 160, t: 'cave+0.4' }, { x: cx, y: cy - 10, r: 200, t: 'sakinah+0.4', color: '#fff2c8' }],
  labels: [
    { text: 'Makkah', x: kx - 60, y: ky - 120 },
    { text: 'Al-Madinah', x: mx + 40, y: my - 110 },
    { text: 'cave of Thawr', x: cx - 250, y: cy - 40, size: 32, t0: 'hijrah%0.5' },
    { text: 'three days', x: cx - 250, y: cy + 12, style: 'route', size: 28, t0: 'cave', t1: 'word' },
  ],
}
