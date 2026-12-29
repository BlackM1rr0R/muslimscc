// Xoreoqrafiya: l48-24 "Restraint at Al-Hudaybiyah — Quran 48:24" (map-film.js). YALNIZ data. Yerli xəritə.
// ── Ekran etiketləri və mənbə (sözbəsöz): "eighty armed men" + "Mount At-Tan`im" + "Makkah" (src: "eighty armed men from Makkah
//    went down the valley coming from Mount At-Tan`im"), "Al-Masjid Al-Haram" (src: "they did not fight the idolaters near
//    Al-Masjid Al-Haram"), "Al-Hudaybiyyah" (sətir 9: "fought at Al-Hudaybiyyah"), "Muslims" (sətir 0: "no harm touched the
//    Muslims"). Lövhə "6 AH": src/data/seerah.js hudaybiyyah h: 6.
//    "seventy" (sətir 3, başqa rəvayət) ekranda YOXDUR — iki fərqli say yan-yana yazılmasın.
//    Şəxs nişanı YOXDUR (Peyğəmbər ﷺ, Salamah bin Al-Akwa`).
// ── Mövqelər ümumi təsvirdir: Al-Hudaybiyyah qərbdə, Makkah şərqdə, At-Tan`im aralarında şimalda.
export default {
  world: { w: 3600, h: 2250 },
  palette: 'mountains',
  plate: { sub: '6 AH · Quran 48:24' },
  beats: ['restrain', 'hands', 'treaty', 'salamah', 'release', 'eighty', 'captured', 'pardon', 'verse', 'defeat', 'faith'],
  dotR: 8,
  features: {
    dunes: false, rocks: 170, wadiPalms: false,
    mountains: [{ x: 2150, y: 520, r: 280, h: 0.8 }, { x: 2950, y: 520, r: 300, h: 0.7 }, { x: 2700, y: 1500, r: 340, h: 0.7 }, { x: 900, y: 500, r: 320, h: 0.6 }, { x: 1700, y: 1750, r: 340, h: 0.6 }, { x: 3300, y: 1200, r: 260, h: 0.6 }],
    sites: [{ x: 2900, y: 1050, kind: 'city', r: 130, n: 50 }, { x: 2900, y: 1050, r: 26 }],
    camps: [{ x: 1150, y: 1050, r: 170, n: 22 }],
    wells: [{ x: 1300, y: 1150 }],
    roads: [{ pts: [[1150, 1100], [1700, 1150], [2300, 1120], [2800, 1060]] }],
  },
  camera: [
    { t: 0, x: 2000, y: 1000, z: 1.0 }, { t: 'restrain', x: 2000, y: 1000, z: 1.05 }, { t: 'hands', x: 2650, y: 1000, z: 1.4 },
    { t: 'treaty', x: 2000, y: 1050, z: 1.1 }, { t: 'salamah', x: 1350, y: 1050, z: 1.5 }, { t: 'eighty', x: 1900, y: 850, z: 1.35 },
    { t: 'captured', x: 1600, y: 1000, z: 1.6 }, { t: 'pardon', x: 1800, y: 1000, z: 1.3 }, { t: 'verse', x: 2000, y: 1000, z: 1.05 },
    { t: 'outro', x: 2000, y: 1000, z: 1.0 },
  ],
  light: [{ t: 0, v: 0 }, { t: 'faith', v: 0.4 }],
  groups: [
    { id: 'muslims', side: 'a', dots: 60, w: 300, h: 90, labels: [{ text: 'Muslims', from: 'restrain', to: 'outro' }],
      keys: [{ t: 0, x: 1180, y: 960, a: 0 }, { t: 'restrain-0.5', a: 0 }, { t: 'restrain+0.5', a: 1 }, { t: 'captured', x: 1180, y: 960 }, { t: 'captured%1', x: 1300, y: 960 }, { t: 'pardon%1', x: 1180, y: 960 }] },
    { id: 'eighty', side: 'b', dots: 40, w: 180, h: 60, scatterR: 120, labels: [{ text: 'eighty armed men', from: 'eighty', to: 'pardon' }],
      keys: [{ t: 0, x: 2150, y: 600, a: 0 }, { t: 'eighty-0.5', a: 0 }, { t: 'eighty+0.5', a: 1 }, { t: 'eighty%1', x: 1700, y: 950 }, { t: 'captured', x: 1650, y: 980 },
        { t: 'captured%1', x: 1560, y: 1000, spread: 0.7 }, { t: 'pardon', x: 1560, y: 1000 }, { t: 'pardon%1', x: 2500, y: 1070, spread: 1 }, { t: 'verse', x: 2750, y: 1060, a: 0 }] },
  ],
  arrows: [
    { side: 'b', pts: [[2150, 660], [1950, 840], [1720, 940]], t0: 'eighty', t1: 'eighty%0.8', t2: 'captured', w: 22 },
    { side: 'a', pts: [[1330, 930], [1450, 960], [1540, 990]], t0: 'captured', t1: 'captured%0.7', t2: 'pardon', w: 20 },
    { side: 'b', pts: [[1650, 1060], [2100, 1110], [2600, 1080]], t0: 'pardon', t1: 'pardon%0.9', t2: 'verse', w: 18, dashed: true },
  ],
  pulses: [{ x: 1180, y: 960, r: 240, t: 'treaty+0.4', color: '#fff2c8' }],
  labels: [
    { text: 'Al-Hudaybiyyah', x: 1150, y: 1230 },
    { text: 'Makkah', x: 2900, y: 1230 },
    { text: 'Al-Masjid Al-Haram', x: 2900, y: 880, size: 30, t0: 'hands' },
    { text: 'Mount At-Tan`im', x: 2150, y: 300, size: 34, t0: 'eighty-1' },
  ],
}
