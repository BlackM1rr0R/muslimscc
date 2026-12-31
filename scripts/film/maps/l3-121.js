// Xoreoqrafiya: l3-121 "The March to Uhud — Quran 3:121-122" (map-film.js). YALNIZ data. Yerli xəritə: Al-Madinah cənubda, Uhud şimalda.
// ── Ekran etiketləri və mənbə (sözbəsöz):
//    "a thousand" (src: "marched with a thousand of his Companions"), "seven hundred" (src: "his army was seven hundred men"),
//    "a third of the army" (src: "went back to Al-Madinah with a third of the army"), "three thousand" (src: "They gathered three
//    thousand soldiers"), "fifty men" (src: "to lead the archers who were fifty men"), "horsemen" (say yazılmır — mənbələrdə fərqlidir; src: "with two hundred
//    horsemen on each flank"), "archers" (eyni src), "Mount Uhud" (src: "camped in the valley with Mount Uhud behind them"),
//    "Shawt" (src: "When they reached the Shawt area"), "Al-Madinah" (src: "camped near Uhud facing Al-Madinah"),
//    "Muslims" (sətir 4: "asked the Muslims for advice"), "Quraysh" (sətir 10: "The Quraysh mobilized their forces").
//    Şəxs nişanı YOXDUR (Peyğəmbər ﷺ, `Abdullah bin Jubayr, `Abdullah bin Ubayy, Khalid, `Ikrimah — heç biri işarələnmir).
// ── Mövqelər ümumi təsvirdir.
export default {
  world: { w: 3600, h: 2250 },
  palette: 'mountains',
  plate: { sub: '3 AH · Quran 3:121-122' },
  beats: ['date', 'badr', 'caravan', 'gather', 'advice', 'go', 'march', 'shawt', 'camp', 'archers', 'flanks', 'verse'],
  dotR: 8,
  features: {
    mountains: [{ x: 1800, y: 300, r: 620, h: 1.0 }, { x: 1380, y: 790, r: 110, h: 0.45 }, { x: 600, y: 900, r: 420, h: 0.6 }, { x: 3100, y: 500, r: 460, h: 0.7 }, { x: 900, y: 1900, r: 400, h: 0.6 }, { x: 3000, y: 1900, r: 420, h: 0.6 }],
    wadis: [{ pts: [[400, 1250], [1200, 1180], [2000, 1150], [2800, 1080], [3600, 1000]], w: 70 }],
    sites: [{ x: 1800, y: 1500, kind: 'city', r: 110, n: 40 }],
    camps: [{ x: 2350, y: 1330, r: 140, n: 18 }],
    palms: [{ x: 2100, y: 1560, r: 120, n: 14 }, { x: 1500, y: 1700, r: 110, n: 12 }],
    roads: [{ pts: [[1800, 1420], [1780, 1150], [1760, 900], [1760, 760]] }],
  },
  camera: [
    { t: 0, x: 1800, y: 1000, z: 1.0 }, { t: 'date', x: 1800, y: 950, z: 1.05 }, { t: 'gather', x: 2550, y: 1180, z: 1.4 },
    { t: 'advice', x: 1800, y: 1350, z: 1.5 }, { t: 'march', x: 1780, y: 1250, z: 1.35 }, { t: 'shawt', x: 1780, y: 1180, z: 1.55 },
    { t: 'camp', x: 1760, y: 860, z: 1.45 }, { t: 'archers', x: 1560, y: 820, z: 1.8 }, { t: 'flanks', x: 1850, y: 1000, z: 1.15 },
    { t: 'verse', x: 1800, y: 950, z: 1.05 }, { t: 'outro', x: 1800, y: 1000, z: 1.0 },
  ],
  light: [{ t: 0, v: 0 }],
  groups: [
    { id: 'muslims', side: 'a', dots: 44, w: 230, h: 80,
      labels: [{ text: 'Muslims · a thousand', from: 'march', to: 'shawt%0.5' }, { text: 'Muslims · seven hundred', from: 'shawt%0.6', to: 'outro' }],
      keys: [{ t: 0, x: 1800, y: 1400, a: 0 }, { t: 'march-0.5', a: 0 }, { t: 'march+0.5', a: 1 }, { t: 'shawt', x: 1760, y: 1100 }, { t: 'camp', x: 1900, y: 810 }] },
    { id: 'third', side: 'a', dots: 22, w: 150, h: 60, labels: [{ text: 'a third of the army', from: 'shawt%0.3', to: 'camp' }],
      keys: [{ t: 0, x: 1810, y: 1460, a: 0 }, { t: 'march-0.5', a: 0 }, { t: 'march+0.5', a: 1 }, { t: 'shawt', x: 1770, y: 1160 }, { t: 'shawt%1', x: 1900, y: 1420 }, { t: 'camp%0.5', a: 0 }] },
    { id: 'archers', side: 'a', dots: 10, w: 90, h: 36, labels: [{ text: 'archers · fifty men', from: 'archers', to: 'outro' }],
      keys: [{ t: 0, x: 1380, y: 780, a: 0 }, { t: 'archers-0.5', a: 0 }, { t: 'archers+0.5', a: 1 }] },
    { id: 'quraysh', side: 'b', dots: 150, w: 520, h: 150, labels: [{ text: 'Quraysh · three thousand', from: 'gather', to: 'outro' }],
      keys: [{ t: 0, x: 2700, y: 1300, a: 0 }, { t: 'gather-0.5', a: 0 }, { t: 'gather+0.5', a: 1 }, { t: 'gather%1', x: 2300, y: 1250 }, { t: 'flanks', x: 1900, y: 1150 }] },
    { id: 'horseR', side: 'b', dots: 26, w: 160, h: 56, labels: [{ text: 'horsemen', from: 'flanks', to: 'outro' }],
      keys: [{ t: 0, x: 2580, y: 1120, a: 0 }, { t: 'flanks-0.5', a: 0 }, { t: 'flanks+0.5', a: 1 }] },
    { id: 'horseL', side: 'b', dots: 26, w: 160, h: 56,
      keys: [{ t: 0, x: 1480, y: 1120, a: 0 }, { t: 'flanks-0.5', a: 0 }, { t: 'flanks+0.5', a: 1 }] },
  ],
  arrows: [
    { side: 'b', pts: [[3400, 1700], [2900, 1500], [2450, 1320]], t0: 'gather', t1: 'gather%0.8', t2: 'advice', w: 28 },
    { side: 'a', pts: [[1800, 1380], [1780, 1250], [1765, 1160]], t0: 'march+0.5', t1: 'march%0.9', t2: 'shawt%0.6', w: 26 },
    { side: 'a', pts: [[1800, 1200], [1860, 1320], [1900, 1400]], t0: 'shawt%0.3', t1: 'shawt%0.9', t2: 'camp', w: 18, dashed: true },
    { side: 'a', pts: [[1770, 1040], [1830, 930], [1890, 860]], t0: 'camp-0.5', t1: 'camp%0.6', t2: 'archers', w: 26 },
  ],
  labels: [
    { text: 'Mount Uhud', x: 1800, y: 380, size: 42 },
    { text: 'Al-Madinah', x: 1570, y: 1530 },
    { text: 'Shawt', x: 1560, y: 1140, t0: 'shawt', t1: 'flanks' },
  ],
}
