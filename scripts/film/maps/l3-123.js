// Xoreoqrafiya: l3-123 "The Day of Badr — Quran 3:123-126" (map-film.js). YALNIZ data.
// ── Etiketlər (ekranda) yalnız yoxlanmış sətirlərdə / src/data/seerah.js-də olan yer adları və saylardır:
//    "Badr", "Makkah", "Al-Madinah", "well" (tafsir 3:123 — "Badr is an area between Makkah and Al-Madinah and is known by the well"),
//    "313" ("The Muslims numbered three hundred and thirteen men"), "900–1000" ("nine hundred to a thousand men"),
//    "2 AH" ("in the second year of Hijrah"), "624 CE" + "Quraysh" (seerah.js badr: ce 624, "a Quraysh army").
// ── Mövqelər BİZİM təsvirimizdir (ümumi və ehtimal olunan): Makkah cənubda, Al-Madinah şimalda, quyular ortada; tərəflər
//    müvafiq istiqamətdən gəlir. Dəqiq döyüş düzülüşü İDDİA EDİLMİR. Nöqtə = təxminən 5 nəfər (say etiketdədir).
// ── Peyğəmbər ﷺ və ya hər hansı səhabə üçün NİŞAN YOXDUR — yalnız iki dəstə.
export default {
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: '2 AH · 624 CE · Quran 3:123-126' },
  // diktor sətirləri (0–6 təfsir, 7 hədis) → beat adları
  beats: ['intro', 'furqan', 'muslims', 'enemy', 'victory', 'lesson', 'place', 'hadith'],
  sides: { a: { fill: '#2f7a52', edge: '#163d28' }, b: { fill: '#a8402f', edge: '#561b12' }, c: { fill: '#d1a64c', edge: '#5e4416' } },
  dotR: 8,
  features: {
    mountains: [{ x: 620, y: 560, r: 640, h: 0.85 }, { x: 3020, y: 520, r: 680, h: 0.9 }, { x: 560, y: 1780, r: 600, h: 0.75 }, { x: 3060, y: 1780, r: 620, h: 0.8 }, { x: 1180, y: 1120, r: 330, h: 0.55 }, { x: 2480, y: 1300, r: 360, h: 0.55 }, { x: 1300, y: 300, r: 320, h: 0.5 }, { x: 2420, y: 2060, r: 330, h: 0.5 }],
    wadis: [{ pts: [[120, 1950], [800, 1560], [1450, 1300], [1820, 1185], [2350, 980], [2900, 760], [3500, 420]], w: 95 }],
    wells: [{ x: 1790, y: 1150 }, { x: 1850, y: 1182 }, { x: 1822, y: 1108 }, { x: 1886, y: 1132 }],
    camps: [{ x: 1620, y: 640, r: 110, n: 14 }, { x: 1960, y: 2010, r: 230, n: 34 }],
    roads: [{ pts: [[1450, 2200], [1620, 1700], [1800, 1180], [2050, 720], [2380, 90]] }],
    palms: [{ x: 2170, y: 1150, r: 90, n: 12 }, { x: 1440, y: 950, r: 80, n: 9 }, { x: 2560, y: 860, r: 140, n: 18 }, { x: 1080, y: 1480, r: 130, n: 14 }],
    fires: [{ x: 1590, y: 630 }, { x: 1670, y: 670 }, { x: 1900, y: 1980 }, { x: 2030, y: 2040 }, { x: 1950, y: 2090 }],
  },
  camera: [
    { t: 0, x: 1800, y: 1125, z: 1.0 },
    { t: 'audio', x: 1800, y: 1110, z: 1.05 },
    { t: 'voice-1', x: 1820, y: 1150, z: 1.18 },
    { t: 'intro', x: 1800, y: 1120, z: 1.25 },
    { t: 'furqan%0.7', x: 1790, y: 1000, z: 1.45 },
    { t: 'muslims', x: 1760, y: 860, z: 2.0 },
    { t: 'muslims%0.9', x: 1760, y: 900, z: 1.9 },
    { t: 'enemy', x: 1900, y: 1760, z: 1.5 },
    { t: 'enemy%0.9', x: 1860, y: 1450, z: 1.35 },
    { t: 'victory', x: 1820, y: 1220, z: 1.7 },
    { t: 'victory%0.6', x: 1830, y: 1300, z: 1.55 },
    { t: 'lesson', x: 1800, y: 1150, z: 1.15 },
    { t: 'place', x: 1800, y: 1125, z: 0.98 },
    { t: 'hadith', x: 1760, y: 980, z: 1.75 },
    { t: 'outro', x: 1800, y: 1125, z: 1.05 },
  ],
  // 0 gündüz · 1 dan · 2 gecə — gecə düşərgələri, sonra dan yeri sökülür
  light: [{ t: 0, v: 2 }, { t: 'voice-2', v: 1.85 }, { t: 'furqan', v: 1.0 }, { t: 'muslims', v: 0.15 }, { t: 'lesson', v: 0 }],
  groups: [
    { id: 'muslims', side: 'a', dots: 63, w: 380, h: 110, label: 'Muslims · 313', labelFrom: 'muslims', labelTo: 'outro',
      keys: [
        { t: 0, x: 1750, y: 840, spread: 1.25, a: 0 }, { t: 'intro', a: 0.85 }, { t: 'muslims', x: 1750, y: 830, spread: 1, a: 1 },
        { t: 'victory', x: 1760, y: 960 }, { t: 'victory%0.4', x: 1770, y: 995 }, { t: 'lesson', x: 1770, y: 1000 },
        { t: 'hadith', x: 1760, y: 1000, spread: 1.05 },
      ] },
    { id: 'quraysh', side: 'b', dots: 190, w: 720, h: 180, label: 'Quraysh · 900–1000', labelFrom: 'enemy', labelTo: 'victory%0.6',
      keys: [
        { t: 0, x: 1960, y: 2080, spread: 1.15, a: 0 }, { t: 'enemy', a: 1, y: 2050 }, { t: 'enemy%0.9', x: 1890, y: 1520, spread: 1 },
        { t: 'victory', x: 1880, y: 1460 }, { t: 'victory%0.35', x: 1860, y: 1310, scatter: 0 }, { t: 'victory%0.55', y: 1340, scatter: 0.3 },
        { t: 'victory%1', x: 1930, y: 1900, scatter: 1, a: 0.65 }, { t: 'lesson%0.6', a: 0 },
      ] },
  ],
  arrows: [
    { side: 'b', pts: [[1960, 2060], [1930, 1800], [1890, 1590]], t0: 'enemy+0.6', t1: 'enemy%0.85', t2: 'victory', w: 30 },
    { side: 'a', pts: [[1748, 1035], [1758, 1075], [1768, 1105]], t0: 'victory', t1: 'victory%0.35', t2: 'lesson', w: 30 },
    { side: 'b', pts: [[1860, 1380], [1890, 1580], [1930, 1780]], t0: 'victory%0.55', t1: 'victory%0.95', t2: 'lesson%0.6', w: 26 },
    { side: 'c', pts: [[2380, 120], [2120, 600], [1880, 1060]], t0: 'place', t1: 'place%0.5', t2: 'hadith', w: 20, dashed: true },
    { side: 'c', pts: [[1450, 2180], [1650, 1650], [1800, 1240]], t0: 'place', t1: 'place%0.5', t2: 'hadith', w: 20, dashed: true },
  ],
  dust: [{ x: 1815, y: 1190, w: 680, h: 150, r: 90, n: 90, t0: 'victory%0.15', t1: 'victory%0.8' }],
  pulses: [{ x: 1830, y: 1145, r: 160, t: 'place%0.6' }, { x: 1830, y: 1145, r: 160, t: 'place%0.75' }, { x: 1760, y: 1000, r: 260, t: 'hadith+0.4', color: '#bfe8c8' }],
  labels: [
    { text: 'Badr', x: 1800, y: 470, style: 'region', size: 64 },
    { text: 'Well of Badr', x: 1575, y: 1185, t0: 'intro' },
    // yol — ümumi təsvir (karvan cığırı); təfsir: 'Badr is an area between Makkah and Al-Madinah'
    { text: 'Makkah – Al-Madinah route', x: 1570, y: 1960, rot: -71, style: 'route', t0: 'audio', t1: 'place' },
    { text: 'Al-Madinah', x: 2380, y: 200, t0: 'place', t1: 'hadith' },
    { text: 'Makkah', x: 1450, y: 2110, t0: 'place', t1: 'hadith' },
  ],
}
