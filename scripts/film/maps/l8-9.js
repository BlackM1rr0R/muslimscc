// Xoreoqrafiya: l8-9 "The Battle of Badr — Quran 8:9-10" (map-film.js). YALNIZ data. l3-123 ilə eyni relyef (Badr).
// ── Ekran etiketləri və mənbə: "Badr" (src: "on the day of Badr"), "Muslims" (sətir 10: "(O Muslims)"),
//    "Quraysh" (src/data/seerah.js badr: "met a Quraysh army"). Say etiketi YOXDUR (min mələk / yetmiş — ekranda deyil).
//    Mələklər TƏSVİR EDİLMİR (heç bir fiqur / işıq fiquru yoxdur). Peyğəmbər ﷺ, Abu Bakr, Al-Miqdad üçün nişan YOXDUR.
// ── Mövqelər ümumi təsvirdir (l3-123 ilə eyni düzülüş).
import B from './l3-123.js'

export default {
  world: B.world,
  palette: 'desert',
  plate: { sub: '2 AH · 624 CE · Quran 8:9-10' },
  beats: ['miqdad', 'fight', 'beaming', 'day', 'invoke', 'enough', 'out', 'flight', 'support', 'tidings', 'rest', 'hadith', 'hadith2'],
  sides: B.sides,
  dotR: 8,
  features: { ...B.features, fires: B.features.fires.map((f) => ({ ...f, t1: 'day' })) },
  camera: [
    { t: 0, x: 1800, y: 1125, z: 1.0 }, { t: 'miqdad', x: 1760, y: 860, z: 1.7 }, { t: 'beaming', x: 1760, y: 880, z: 1.85 },
    { t: 'day', x: 1820, y: 1340, z: 1.15 }, { t: 'invoke', x: 1820, y: 1260, z: 1.25 }, { t: 'out', x: 1820, y: 1250, z: 1.5 },
    { t: 'flight', x: 1830, y: 1300, z: 1.55 }, { t: 'support', x: 1800, y: 1150, z: 1.15 }, { t: 'hadith', x: 1780, y: 1050, z: 1.5 },
    { t: 'outro', x: 1800, y: 1125, z: 1.0 },
  ],
  light: [{ t: 0, v: 2 }, { t: 'beaming', v: 1.8 }, { t: 'day', v: 1.0 }, { t: 'invoke', v: 0.3 }, { t: 'out', v: 0 }],
  groups: [
    { id: 'muslims', side: 'a', dots: 63, w: 380, h: 110, labels: [{ text: 'Muslims', from: 'miqdad', to: 'outro' }],
      keys: [{ t: 0, x: 1750, y: 840, a: 0.85 }, { t: 'miqdad', a: 1 }, { t: 'out', x: 1760, y: 900 }, { t: 'flight', x: 1770, y: 990 }, { t: 'support', x: 1770, y: 1000 }] },
    { id: 'quraysh', side: 'b', dots: 190, w: 720, h: 180, labels: [{ text: 'Quraysh', from: 'day', to: 'flight%0.7' }],
      keys: [{ t: 0, x: 1960, y: 1720, a: 0 }, { t: 'day-0.5', a: 0 }, { t: 'day+0.5', a: 1 }, { t: 'invoke', x: 1890, y: 1460 }, { t: 'out', x: 1870, y: 1340, scatter: 0 },
        { t: 'flight', y: 1350, scatter: 0.25 }, { t: 'flight%1', x: 1930, y: 1700, scatter: 1, a: 0.7 }, { t: 'support%0.5', a: 0 }] },
  ],
  arrows: [
    { side: 'b', pts: [[1960, 1700], [1930, 1620], [1890, 1540]], t0: 'day+0.5', t1: 'invoke', t2: 'out', w: 30 },
    { side: 'a', pts: [[1748, 1000], [1758, 1060], [1768, 1110]], t0: 'out', t1: 'out%0.8', t2: 'support', w: 30 },
    { side: 'b', pts: [[1860, 1380], [1890, 1560], [1930, 1720]], t0: 'flight%0.3', t1: 'flight%0.9', t2: 'support%0.6', w: 26 },
  ],
  dust: [{ x: 1815, y: 1190, w: 680, h: 150, r: 90, n: 80, t0: 'out%0.4', t1: 'flight%0.8' }],
  pulses: [{ x: 1760, y: 960, r: 260, t: 'rest+0.4', color: '#bfe8c8' }],
  labels: [{ text: 'Badr', x: 1800, y: 470, style: 'region', size: 64 }],
}
