// Xoreoqrafiya: l33-9 "The Battle of the Trench (Al-Ahzab) — Quran 33:9-11" (map-film.js). YALNIZ data. Yerli xəritə.
// ── Ekran etiketləri və mənbə (sözbəsöz): "nearly ten thousand" (src: "In all they numbered nearly ten thousand."),
//    "Confederates" (sətir 3: "against the Confederates"), "ditch (Khandaq)" (src: "dig a ditch (Khandaq) around Al-Madinah from the
//    east"), "Al-Madinah" (eyni src), "Uhud" (src: "made camp to the north of Al-Madinah, near Uhud"), "Sal`" (src: "They had their
//    backs towards (the mountain of) Sal`"), "Muslims" (sətir 2: "he commanded the Muslims"), "5 AH" lövhədə (src: "in Shawwal of
//    the year 5 AH"). Müsəlmanların sayı (üç min / yeddi yüz — fərqli rəvayətlər) YAZILMIR.
//    Şəxs nişanı YOXDUR (Peyğəmbər ﷺ, Hudhayfah, Salman, Abu Sufyan). Hudhayfahın yolu çəkilmir.
// ── Mövqelər ümumi təsvirdir: ordugah şimalda Uhud yaxınlığında, xəndək onunla şəhər arasında, Sal` müsəlmanların arxasında.
export default {
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: '5 AH · Quran 33:9-11' },
  beats: ['year', 'numbered', 'ditch', 'wind', 'night', 'ask', 'call', 'went', 'fire', 'alarm', 'back', 'cloak', 'verse'],
  dotR: 8,
  features: {
    dunes: false,
    mountains: [{ x: 1800, y: 180, r: 460, h: 0.9 }, { x: 1640, y: 1010, r: 170, h: 0.6 }, { x: 500, y: 1200, r: 480, h: 0.6 }, { x: 3150, y: 1100, r: 480, h: 0.6 }, { x: 900, y: 2000, r: 400, h: 0.5 }],
    sites: [{ x: 1820, y: 1320, kind: 'city', r: 170, n: 60 }],
    trenches: [{ pts: [[950, 820], [1400, 700], [1850, 680], [2300, 700], [2700, 800]], w: 30 }],
    camps: [{ x: 1950, y: 250, r: 230, n: 30 }],
    fires: [{ x: 1850, y: 240, t1: 'back' }, { x: 2050, y: 280, t1: 'back' }, { x: 1980, y: 190, t1: 'back' }, { x: 2150, y: 230, t1: 'back' }],
    palms: [{ x: 1400, y: 1400, r: 160, n: 18 }, { x: 2250, y: 1450, r: 160, n: 18 }],
  },
  camera: [
    { t: 0, x: 1800, y: 900, z: 1.0 }, { t: 'year', x: 1800, y: 900, z: 1.05 }, { t: 'numbered', x: 1950, y: 700, z: 1.4 },
    { t: 'ditch', x: 1800, y: 850, z: 1.45 }, { t: 'wind', x: 1900, y: 720, z: 1.3 }, { t: 'night', x: 1850, y: 800, z: 1.35 },
    { t: 'went', x: 1900, y: 700, z: 1.45 }, { t: 'fire', x: 1980, y: 680, z: 1.75 }, { t: 'back', x: 1850, y: 820, z: 1.35 },
    { t: 'cloak', x: 1850, y: 800, z: 1.2 }, { t: 'verse', x: 1800, y: 900, z: 1.05 }, { t: 'outro', x: 1800, y: 900, z: 1.0 },
  ],
  light: [{ t: 0, v: 0 }, { t: 'ditch', v: 0.4 }, { t: 'wind', v: 1.8 }, { t: 'night', v: 2 }, { t: 'cloak', v: 1.6 }, { t: 'verse', v: 0.8 }],
  wind: [{ t0: 'wind', t1: 'cloak%1', angle: 12, n: 110, speed: 1100 }],
  groups: [
    { id: 'conf', side: 'b', dots: 180, w: 700, h: 130, labels: [{ text: 'Confederates · nearly ten thousand', from: 'numbered', to: 'cloak%0.6' }],
      keys: [{ t: 0, x: 1950, y: 520, a: 0 }, { t: 'numbered-0.5', a: 0 }, { t: 'numbered+0.5', a: 1 }, { t: 'cloak', x: 1950, y: 520 }, { t: 'cloak%1', x: 2150, y: 230, scatter: 0.5, a: 0.5 }, { t: 'verse%0.6', a: 0 }] },
    { id: 'muslims', side: 'a', dots: 50, w: 380, h: 60, labels: [{ text: 'Muslims', from: 'ditch', to: 'outro' }],
      keys: [{ t: 0, x: 1820, y: 1150, a: 0 }, { t: 'ditch-0.5', a: 0 }, { t: 'ditch+0.5', a: 1 }, { t: 'ditch%1', x: 1820, y: 800 }] },
  ],
  arrows: [
    { side: 'b', pts: [[2300, 60], [2120, 220], [1980, 380]], t0: 'numbered', t1: 'numbered%0.9', t2: 'ditch', w: 28 },
    { side: 'b', pts: [[1950, 420], [2050, 280], [2200, 140]], t0: 'cloak', t1: 'cloak%0.9', t2: 'verse', w: 26 },
  ],
  labels: [
    { text: 'Uhud', x: 1500, y: 120, size: 40 },
    { text: 'Al-Madinah', x: 1820, y: 1540 },
    { text: 'Sal`', x: 1520, y: 1080, size: 34 },
    { text: 'ditch (Khandaq)', x: 2520, y: 680, t0: 'ditch', size: 32 },
  ],
}
