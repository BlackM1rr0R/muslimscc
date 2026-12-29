// Xoreoqrafiya: l9-25 "The Battle of Hunayn — Quran 9:25-26" (map-film.js). YALNIZ data. Yerli vadi xəritəsi.
// ── Ekran etiketləri və mənbə (sözbəsöz): "Hunayn" (sətir 0: "The battle of Hunayn"), "Makkah" + "At-Ta'if" (src: "a valley
//    between Makkah and At-Ta'if"), "Hawazin" (sətir 1: "the tribe of Hawazin"), "Muslims" (src: "Muslims started returning in
//    the direction of the Messenger of Allah"). Lövhə "8 AH": src/data/seerah.js hunayn h: 8 (sətir 0: "the eighth year of Hijrah").
//    SAY YOXDUR: "ten thousand" + "the Tulaqa' numbering two thousand" ayrı-ayrı saylardır — ekranda heç biri yazılmır.
//    Şəxs nişanı YOXDUR (Peyğəmbər ﷺ, qatır Ash-Shahba', Al-`Abbas, Malik bin `Awf, Abu Sufyan). Qum ovucu — yalnız toz buludu.
// ── Mövqelər ümumi təsvirdir: vadi qərbdən (Makkah tərəfi) şərqə (At-Ta'if tərəfi), pusqu şimal və cənub yamaclarında.
export default {
  world: { w: 3600, h: 2250 },
  palette: 'mountains',
  plate: { sub: '8 AH · Quran 9:25-26' },
  beats: ['date', 'hawazin', 'march', 'ambush', 'struck', 'firm', 'call', 'return', 'sand', 'promise', 'retreat', 'hadith1', 'hadith2'],
  dotR: 8,
  features: {
    dunes: false, rocks: 180, wadiPalms: false,
    mountains: [{ x: 1900, y: 560, r: 420, h: 0.9 }, { x: 2700, y: 600, r: 380, h: 0.8 }, { x: 1950, y: 1420, r: 360, h: 0.75 }, { x: 2750, y: 1420, r: 340, h: 0.7 }, { x: 900, y: 500, r: 320, h: 0.6 }, { x: 900, y: 1650, r: 320, h: 0.6 }],
    wadis: [{ pts: [[300, 1020], [1000, 1000], [1700, 990], [2400, 1000], [3300, 980]], w: 90 }],
    roads: [{ pts: [[250, 1060], [1000, 1050], [1800, 1040], [2600, 1050], [3350, 1030]] }],
    palms: [{ x: 1150, y: 1120, r: 110, n: 10 }],
  },
  camera: [
    { t: 0, x: 1900, y: 1000, z: 1.0 }, { t: 'date', x: 1900, y: 1000, z: 1.05 }, { t: 'hawazin', x: 2400, y: 1000, z: 1.25 },
    { t: 'march', x: 1500, y: 1100, z: 1.3 }, { t: 'ambush', x: 1950, y: 1080, z: 1.4 }, { t: 'struck', x: 1800, y: 1100, z: 1.5 },
    { t: 'call', x: 1750, y: 1100, z: 1.4 }, { t: 'return', x: 1850, y: 1100, z: 1.35 }, { t: 'sand', x: 2000, y: 1100, z: 1.45 },
    { t: 'retreat', x: 2200, y: 1050, z: 1.15 }, { t: 'hadith1', x: 2000, y: 1050, z: 1.2 }, { t: 'outro', x: 1900, y: 1000, z: 1.0 },
  ],
  light: [{ t: 0, v: 1.6 }, { t: 'ambush', v: 1.2 }, { t: 'call', v: 0.6 }, { t: 'retreat', v: 0.1 }],
  groups: [
    { id: 'muslims', side: 'a', dots: 110, w: 520, h: 110, labels: [{ text: 'Muslims', from: 'march', to: 'outro' }],
      keys: [{ t: 0, x: 600, y: 1040, a: 0 }, { t: 'march-0.5', a: 0 }, { t: 'march+0.5', a: 1 }, { t: 'march%1', x: 1500, y: 1040 }, { t: 'ambush', x: 1800, y: 1040 },
        { t: 'struck', scatter: 0.2 }, { t: 'struck%1', x: 1450, y: 1060, scatter: 1.1 }, { t: 'call', scatter: 1 }, { t: 'return', x: 1550, y: 1050, scatter: 0.9 },
        { t: 'return%1', x: 1750, y: 1040, scatter: 0.1 }, { t: 'sand', scatter: 0 }, { t: 'retreat', x: 1950, y: 1040 }, { t: 'retreat%1', x: 2200, y: 1040 }] },
    { id: 'hawN', side: 'b', dots: 60, w: 380, h: 80, labels: [{ text: 'Hawazin', from: 'ambush', to: 'retreat%0.8' }],
      keys: [{ t: 0, x: 2150, y: 640, a: 0 }, { t: 'ambush-0.5', a: 0 }, { t: 'ambush+0.5', a: 1 }, { t: 'struck', x: 2000, y: 860 }, { t: 'sand', x: 2050, y: 880 },
        { t: 'retreat', x: 2150, y: 880 }, { t: 'retreat%1', x: 2900, y: 960, scatter: 0.6, a: 0.6 }, { t: 'hadith1', a: 0 }] },
    { id: 'hawS', side: 'b', dots: 50, w: 340, h: 70,
      keys: [{ t: 0, x: 2150, y: 1330, a: 0 }, { t: 'ambush-0.5', a: 0 }, { t: 'ambush+0.5', a: 1 }, { t: 'struck', x: 2050, y: 1190 }, { t: 'sand', x: 2080, y: 1180 },
        { t: 'retreat', x: 2150, y: 1180 }, { t: 'retreat%1', x: 2900, y: 1100, scatter: 0.6, a: 0.6 }, { t: 'hadith1', a: 0 }] },
  ],
  arrows: [
    { side: 'b', pts: [[2150, 700], [2080, 800], [1980, 900]], t0: 'ambush', t1: 'ambush%0.6', t2: 'firm', w: 24 },
    { side: 'b', pts: [[2150, 1290], [2090, 1230], [2010, 1160]], t0: 'ambush', t1: 'ambush%0.6', t2: 'firm', w: 24 },
    { side: 'a', pts: [[1450, 1040], [1580, 1040], [1720, 1040]], t0: 'return', t1: 'return%0.8', t2: 'sand', w: 24 },
    { side: 'b', pts: [[2250, 1000], [2550, 1010], [2850, 1010]], t0: 'retreat', t1: 'retreat%0.8', t2: 'hadith1', w: 26 },
  ],
  dust: [
    { x: 1800, y: 1030, w: 500, h: 140, r: 80, n: 60, t0: 'struck', t1: 'struck%0.9' },
    { x: 2070, y: 1030, w: 260, h: 320, r: 70, n: 40, t0: 'sand%0.6', t1: 'retreat%0.3' },
  ],
  pulses: [{ x: 1750, y: 1040, r: 320, t: 'call+0.5', color: '#fff2c8' }],
  labels: [
    { text: 'Hunayn', x: 1400, y: 700, style: 'region', size: 60 },
    { text: 'Makkah', x: 420, y: 960, style: 'route', size: 30 },
    { text: "At-Ta'if", x: 3200, y: 950, style: 'route', size: 30 },
  ],
}
