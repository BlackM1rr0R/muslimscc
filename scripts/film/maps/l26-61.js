// Xoreoqrafiya: l26-61 "Musa and the Parting of the Sea — Quran 26:61-63" (map-film.js). YALNIZ data. Yerli sahil xəritəsi.
// ── Ekran etiketləri və mənbə (sözbəsöz): "Red Sea" + "Fir`awn and his troops" (src: "on the shores of the Red Sea, so the sea was
//    ahead of them and Fir`awn and his troops were behind them"), "Children of Israel" (src: "they caught up with the Children of
//    Israel at sunrise"), "twelve paths" (src: "The sea divided into twelve paths"), "Egypt" (sətir 0: "the entire government of
//    Egypt"). On iki dəhliz = "twelve paths" (src). Lövhədə il YOXDUR.
//    Musa (peyğəmbər) üçün nişan YOXDUR, əsa təsvir edilmir — vuruş yalnız suda halqa. İnsanlar yalnız adsız nöqtə qruplarıdır.
// ── Mövqelər sxematikdir: qərbdə Misir sahili, ortada şaquli dəniz zolağı, şərqdə qarşı sahil.
const N = 12, Y0 = 470, DY = 66, XA = 1300, XB = 2310
const ys = Array.from({ length: N }, (_, i) => Y0 + i * DY)
const tribes = ys.map((y, i) => ({
  id: `path${i}`, side: 'a', dots: 7, w: 90, h: 22,
  keys: [{ t: 0, x: XA - 40, y, a: 0 }, { t: 'wind-0.4', a: 0 }, { t: 'wind+0.4', a: 1 }, { t: `wind+${0.5 + (i % 4) * 0.3}`, x: XA - 40, y },
    { t: 'saved', x: XB + 60, y }, { t: 'saved%0.5', x: XB + 60, y, a: 1 }, { t: 'saved%0.9', a: 0 }],
}))
export default {
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: 'Quran 26:61-63' },
  beats: ['setout', 'sunrise', 'shore', 'musa', 'promise', 'strike', 'mountains', 'twelve', 'wind', 'saved', 'drowned', 'ashura', 'fast'],
  dotR: 7,
  features: {
    rocks: 120, wadiPalms: false,
    seas: [{ pts: [[1300, 0], [2300, 0], [2350, 600], [2290, 1200], [2340, 2250], [1240, 2250], [1310, 1300], [1260, 600]] }],
    mountains: [{ x: 2900, y: 500, r: 380, h: 0.7 }, { x: 3200, y: 1300, r: 360, h: 0.6 }, { x: 400, y: 400, r: 300, h: 0.5 }],
    palms: [{ x: 500, y: 1150, r: 140, n: 14 }],
  },
  camera: [
    { t: 0, x: 1500, y: 950, z: 1.0 }, { t: 'setout', x: 1100, y: 950, z: 1.15 }, { t: 'shore', x: 1250, y: 950, z: 1.3 },
    { t: 'strike', x: 1500, y: 950, z: 1.35 }, { t: 'twelve', x: 1800, y: 960, z: 1.15 }, { t: 'wind', x: 1800, y: 960, z: 1.2 },
    { t: 'saved', x: 1900, y: 960, z: 1.15 }, { t: 'drowned', x: 1750, y: 960, z: 1.2 }, { t: 'ashura', x: 1700, y: 950, z: 1.0 },
    { t: 'outro', x: 1700, y: 950, z: 1.0 },
  ],
  light: [{ t: 0, v: 1.7 }, { t: 'sunrise', v: 1.2 }, { t: 'strike', v: 0.6 }, { t: 'saved', v: 0.1 }],
  corridors: ys.map((y) => ({ pts: [[XA - 15, y], [(XA + XB) / 2, y + 6], [XB + 15, y]], w: 36, nx: 0, ny: 1,
    keys: [{ t: 0, a: 0 }, { t: 'strike', a: 0 }, { t: 'mountains', a: 1 }, { t: 'drowned', a: 1 }, { t: 'drowned%0.6', a: 0 }] })),
  wind: [{ t0: 'wind', t1: 'saved', angle: 0, n: 70, speed: 900, color: 'rgba(240,236,220,.55)' }],
  groups: [
    { id: 'israel', side: 'a', dots: 70, w: 260, h: 260, labels: [{ text: 'Children of Israel', from: 'sunrise', to: 'wind' }],
      keys: [{ t: 0, x: 900, y: 860, a: 0 }, { t: 'setout-0.5', a: 0 }, { t: 'setout+0.5', a: 1 }, { t: 'shore', x: 1090, y: 860 }, { t: 'wind', x: 1090, y: 860, a: 1 }, { t: 'wind+0.8', a: 0 }] },
    ...tribes,
    { id: 'saved', side: 'a', dots: 70, w: 260, h: 260, labels: [{ text: 'Children of Israel', from: 'saved%0.6', to: 'ashura' }],
      keys: [{ t: 0, x: XB + 200, y: 840, a: 0 }, { t: 'saved%0.4', a: 0 }, { t: 'saved%0.9', a: 1 }] },
    { id: 'firawn', side: 'b', dots: 90, w: 300, h: 180, labels: [{ text: 'Fir`awn and his troops', from: 'shore', to: 'drowned' }],
      keys: [{ t: 0, x: 250, y: 860, a: 0 }, { t: 'setout-0.5', a: 0 }, { t: 'setout+0.5', a: 1 }, { t: 'shore', x: 420, y: 860 }, { t: 'saved', x: 560, y: 860 },
        { t: 'saved%0.8', x: 1650, y: 830, spread: 1.4 }, { t: 'drowned', x: 1750, y: 830, a: 1 }, { t: 'drowned%0.7', a: 0 }] },
  ],
  arrows: [
    { side: 'b', pts: [[60, 900], [230, 880], [390, 870]], t0: 'setout', t1: 'setout%0.8', t2: 'musa', w: 26 },
  ],
  pulses: [{ x: 1300, y: 860, r: 260, t: 'strike+0.6', color: '#e8f6ff' }, { x: 1800, y: 830, r: 420, t: 'drowned+0.3', color: '#e8f6ff' }],
  labels: [
    { text: 'Egypt', x: 600, y: 520, style: 'region', size: 60 },
    { text: 'Red Sea', x: 1800, y: 190, style: 'region', size: 54 },
    { text: 'twelve paths', x: 1800, y: 395, size: 34, t0: 'twelve', t1: 'drowned' },
  ],
}
