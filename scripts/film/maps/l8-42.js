// Xoreoqrafiya: l8-42 "The Positions at Badr — Quran 8:42" (map-film.js). YALNIZ data. Yerli vadi xəritəsi.
// ── Ekran etiketləri və mənbə (sözbəsöz): "towards Al-Madinah" (src: "the closest entrance of the valley towards Al-Madinah"),
//    "towards Makkah" (src: "(on the farther side), from Al-Madinah, towards Makkah"), "closer to the sea" (src: "(on the ground
//    lower than you), closer to the sea"), "between nine-hundred and a thousand" (src: "They are between nine-hundred and a thousand."),
//    "Badr" (sətir 6: "Upon approaching Badr"), "Quraysh" (sətir 5: "intercept the Quraysh caravan"), "Muslims" (sətir 5: "the Muslims
//    marched"), "caravan" (sətir 3: "(and the caravan), that was under the command of Abu Sufyan").
//    Şəxs nişanı YOXDUR (Peyğəmbər ﷺ, səhabələr, Abu Sufyan). Kəşfiyyat — yalnız adsız qırıq ox.
// ── Mövqelər ümumi təsvirdir: vadi qərbdən şərqə, Al-Madinah tərəfi şimal, Makkah tərəfi cənub (təpənin arxası), dəniz qərbdə.
export default {
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: '2 AH · Quran 8:42' },
  beats: ['near', 'they', 'far', 'caravan', 'sea', 'hadithK', 'spies', 'boys', 'hill', 'camels', 'count', null, 'makkah', 'appoint', 'glory', 'meet'],
  dotR: 8,
  features: {
    seas: [{ pts: [[0, 0], [520, 0], [610, 600], [570, 1300], [660, 2250], [0, 2250]] }],
    mountains: [{ x: 2150, y: 1200, r: 300, h: 0.8 }, { x: 1250, y: 350, r: 380, h: 0.7 }, { x: 3100, y: 380, r: 420, h: 0.75 }, { x: 3200, y: 1700, r: 420, h: 0.7 }, { x: 1300, y: 1800, r: 380, h: 0.6 }],
    wadis: [{ pts: [[620, 1080], [1300, 960], [2000, 900], [2700, 840], [3600, 780]], w: 110 }],
    wells: [{ x: 1980, y: 900 }, { x: 2040, y: 930 }],
    camps: [{ x: 2050, y: 470, r: 110, n: 12 }, { x: 2260, y: 1580, r: 170, n: 22 }],
    fires: [{ x: 2210, y: 1560 }, { x: 2320, y: 1610 }],
    roads: [{ pts: [[2050, 60], [2050, 520], [2000, 900], [2150, 1500], [2250, 2200]] }],
  },
  camera: [
    { t: 0, x: 1800, y: 1100, z: 1.0 }, { t: 'near', x: 2050, y: 640, z: 1.75 }, { t: 'they', x: 2200, y: 1380, z: 1.5 }, { t: 'far', x: 2220, y: 1420, z: 1.55 },
    { t: 'caravan', x: 1000, y: 1150, z: 1.5 }, { t: 'sea', x: 950, y: 1250, z: 1.55 }, { t: 'hadithK', x: 1800, y: 1050, z: 1.05 },
    { t: 'spies', x: 2000, y: 800, z: 1.6 }, { t: 'hill', x: 2150, y: 1280, z: 1.5 }, { t: 'count', x: 2240, y: 1380, z: 1.55 }, { t: 'count%1', x: 2240, y: 1380, z: 1.55 },
    { t: 'makkah', x: 2100, y: 1050, z: 1.2 }, { t: 'meet', x: 1900, y: 1000, z: 1.05 }, { t: 'outro', x: 1800, y: 1100, z: 1.0 },
  ],
  light: [{ t: 0, v: 0 }, { t: 'spies', v: 0.4 }, { t: 'camels', v: 0.9 }, { t: 'glory', v: 0.2 }],
  groups: [
    { id: 'muslims', side: 'a', dots: 60, w: 340, h: 100, labels: [{ text: 'Muslims', from: 'near', to: 'outro' }],
      keys: [{ t: 0, x: 2050, y: 640, a: 0 }, { t: 'near-0.5', a: 0 }, { t: 'near+0.5', a: 1 }] },
    { id: 'quraysh', side: 'b', dots: 150, w: 600, h: 140, labels: [{ text: 'Quraysh', from: 'they', to: 'count' }, { text: 'Quraysh · between nine-hundred and a thousand', from: 'count', to: 'makkah' }, { text: 'Quraysh', from: 'makkah', to: 'outro' }],
      keys: [{ t: 0, x: 2260, y: 1480, a: 0 }, { t: 'they-0.5', a: 0 }, { t: 'they+0.5', a: 1 }] },
    { id: 'caravan', side: 'c', dots: 24, w: 200, h: 50, labels: [{ text: 'caravan', from: 'caravan', to: 'hadithK' }],
      keys: [{ t: 0, x: 860, y: 1000, a: 0 }, { t: 'caravan-0.5', a: 0 }, { t: 'caravan+0.5', a: 1 }, { t: 'hadithK', x: 900, y: 1450 }, { t: 'spies', x: 920, y: 1800, a: 0 }] },
  ],
  arrows: [
    { side: 'c', pts: [[880, 1050], [900, 1300], [920, 1600]], t0: 'sea', t1: 'sea%0.8', t2: 'hadithK%0.6', w: 22, dashed: true },
    { side: 'a', pts: [[2010, 700], [1990, 800], [2000, 880]], t0: 'spies', t1: 'spies%0.6', t2: 'hill', w: 14, dashed: true },
  ],
  pulses: [{ x: 2150, y: 1200, r: 240, t: 'hill+0.3' }, { x: 2260, y: 1480, r: 300, t: 'count+0.4', color: '#ffd0a0' }],
  labels: [
    { text: 'Badr', x: 1650, y: 800, style: 'region', size: 60, t0: 'spies' },
    { text: 'towards Al-Madinah', x: 2050, y: 190, style: 'route', size: 28, t0: 'near' },
    { text: 'towards Makkah', x: 2250, y: 1760, style: 'route', size: 28, t0: 'far' },
    { text: 'closer to the sea', x: 1100, y: 1280, style: 'route', size: 28, t0: 'sea', t1: 'spies' },
  ],
}
