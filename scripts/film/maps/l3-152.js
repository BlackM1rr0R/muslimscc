// Xoreoqrafiya: l3-152 "The Archers at Uhud — Quran 3:152" (map-film.js). YALNIZ data. l3-121 ilə eyni relyef (Uhud).
// ── Ekran etiketləri və mənbə (sözbəsöz): "archers" (src: "the archers went down the mount when the enemy gave flight"),
//    "horsemen" (sətir 4: "They uncovered our back lines to the horsemen of the disbelievers"), "Mount Uhud" + "Al-Madinah" (src:
//    "some Muslims ran away to Al-Madinah, while some of them went up Mount Uhud"), "Muslims" (eyni src),
//    "Quraysh" (src/data/seerah.js uhud: "Quraysh marched on Madinah"). Say etiketi YOXDUR (yetmiş — ekranda deyil).
//    Şəxs nişanı YOXDUR (Peyğəmbər ﷺ, Talhah, `Abdullah bin Jubair, Abu Sufyan, `Umar).
// ── Mövqelər ümumi təsvirdir.
import U from './l3-121.js'

export default {
  world: U.world,
  palette: 'mountains',
  plate: { sub: '3 AH · Quran 3:152' },
  beats: ['test', 'forgave', 'zubayr', 'archers', 'behind', 'shout', 'scatter', 'call', 'talhah', 'hadith', 'order', 'booty', 'abusufyan', 'umar', 'reply'],
  dotR: 8,
  features: { ...U.features, camps: [] },
  camera: [
    { t: 0, x: 1800, y: 950, z: 1.0 }, { t: 'test', x: 1850, y: 1050, z: 1.2 }, { t: 'forgave', x: 1950, y: 1080, z: 1.3 },
    { t: 'archers', x: 1600, y: 880, z: 1.7 }, { t: 'behind', x: 1750, y: 1080, z: 1.2 }, { t: 'scatter', x: 1800, y: 950, z: 1.1 },
    { t: 'call', x: 1780, y: 700, z: 1.5 }, { t: 'hadith', x: 1700, y: 900, z: 1.2 }, { t: 'order', x: 1500, y: 820, z: 1.7 },
    { t: 'booty', x: 1650, y: 900, z: 1.45 }, { t: 'abusufyan', x: 1800, y: 800, z: 1.15 }, { t: 'outro', x: 1800, y: 950, z: 1.0 },
  ],
  light: [{ t: 0, v: 0 }, { t: 'abusufyan', v: 0.5 }],
  groups: [
    { id: 'muslims', side: 'a', dots: 44, w: 260, h: 80, labels: [{ text: 'Muslims', from: 'test', to: 'outro' }],
      keys: [{ t: 0, x: 1760, y: 830 }, { t: 'forgave', x: 1790, y: 900 }, { t: 'behind', x: 1800, y: 930 }, { t: 'scatter', scatter: 0.15 }, { t: 'scatter%1', x: 1780, y: 520, scatter: 0.2 }, { t: 'call', scatter: 0 }] },
    { id: 'm2', side: 'a', dots: 18, w: 150, h: 50,
      keys: [{ t: 0, x: 1700, y: 940, a: 0 }, { t: 'scatter-0.3', a: 0 }, { t: 'scatter', a: 1 }, { t: 'scatter%1', x: 1620, y: 1380 }, { t: 'call%0.6', a: 0 }] },
    { id: 'stayed', side: 'a', dots: 2, w: 30, h: 14, keys: [{ t: 0, x: 1370, y: 785, a: 1 }] },
    { id: 'archers', side: 'a', dots: 10, w: 90, h: 36, labels: [{ text: 'archers', from: 'test', to: 'behind' }, { text: 'archers', from: 'order', to: 'booty%0.8' }],
      keys: [{ t: 0, x: 1380, y: 780 }, { t: 'archers', x: 1380, y: 780 }, { t: 'archers%1', x: 1720, y: 1010 }, { t: 'behind', a: 1 }, { t: 'scatter', a: 0 },
        { t: 'hadith', x: 1380, y: 780, a: 0 }, { t: 'order-0.5', a: 0 }, { t: 'order+0.5', a: 1 }, { t: 'booty%0.5', x: 1380, y: 780 }, { t: 'booty%1', x: 1700, y: 1000 }, { t: 'abusufyan', a: 0 }] },
    { id: 'quraysh', side: 'b', dots: 140, w: 500, h: 140, labels: [{ text: 'Quraysh', from: 'test', to: 'outro' }],
      keys: [{ t: 0, x: 1900, y: 1150 }, { t: 'forgave', x: 1950, y: 1200 }, { t: 'zubayr', x: 2000, y: 1250, scatter: 0.2 }, { t: 'behind', scatter: 0 }, { t: 'scatter', x: 1880, y: 1080 }] },
    { id: 'horse', side: 'b', dots: 28, w: 150, h: 56, labels: [{ text: 'horsemen', from: 'archers', to: 'scatter%0.8' }],
      keys: [{ t: 0, x: 1480, y: 1130, a: 0 }, { t: 'test', a: 1 }, { t: 'archers', x: 1480, y: 1130 }, { t: 'behind', x: 1250, y: 950 }, { t: 'behind%0.5', x: 1230, y: 720 }, { t: 'behind%1', x: 1520, y: 650 }, { t: 'call', a: 0.9 }] },
  ],
  arrows: [
    { side: 'a', pts: [[1390, 820], [1580, 920], [1700, 990]], t0: 'archers', t1: 'archers%0.8', t2: 'behind', w: 18, dashed: true },
    { side: 'b', pts: [[1480, 1110], [1250, 960], [1220, 760], [1480, 660]], t0: 'behind', t1: 'behind%0.9', t2: 'scatter%0.8', w: 28 },
    { side: 'a', pts: [[1780, 860], [1780, 700], [1780, 560]], t0: 'scatter', t1: 'scatter%0.9', t2: 'talhah', w: 22 },
    { side: 'a', pts: [[1690, 980], [1620, 1180], [1620, 1360]], t0: 'scatter', t1: 'scatter%0.9', t2: 'talhah', w: 22, dashed: true },
  ],
  dust: [{ x: 1750, y: 880, w: 520, h: 160, r: 85, n: 70, t0: 'behind%0.6', t1: 'scatter%0.9' }],
  labels: [
    { text: 'Mount Uhud', x: 1800, y: 380, size: 42 },
    { text: 'Al-Madinah', x: 1570, y: 1530 },
  ],
}
