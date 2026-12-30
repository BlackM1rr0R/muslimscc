// Xoreoqrafiya: l95-1 "The Fig, the Olive, Mount Sinai and Makkah — Quran 95:1-3" (map-film.js). YALNIZ data. Region xəritəsi.
// ── Ekran etiketləri və mənbə (sözbəsöz): "Makkah" + "city of security" (sətir 0: "(By this city of security.) meaning Makkah."),
//    "Jerusalem" (sətir 5: "The first place is that of the fig and the olive, which was Jerusalem"),
//    "Mount Sinai" (sətir 6: "Mount Sinin, which is Mount Sinai"). Say YOXDUR.
//    Mount Sinai DƏQİQ NÖQTƏ KİMİ göstərilmir — yalnız yarımadanın ümumi tonu (zirvə / nişan yoxdur).
//    Peyğəmbərlər (`Isa, Musa, Muhammad ﷺ) TƏSVİR EDİLMİR, nişan YOXDUR — yalnız yerlərdə işıq halqaları.
// ── Bu hekayə yalnız Short-dur (city, agreed, sent oxunur): ortadakı beat-lər ~0.4 s-ə sıxılır, ona görə onlarda kamera / halqa
//    YOXDUR (yoxsa kadr sıçrayardı); etiketlər və xəritə hazırdır.
// ── Mövqelər sxematikdir: Jerusalem şimalda, Sinai onun cənub-qərbində, Makkah cənub-şərqdə.
const MK = [2030, 1190], JR = [1700, 440], SN = [1440, 760]
const SINAI = [[1210, 640], [1400, 600], [1590, 640], [1540, 800], [1450, 990], [1330, 820]]
const L = '#fff2c8'
const rings = ([x, y], beat, at, r) => at.map((p) => ({ x, y, r, t: `${beat}%${p}`, color: L }))
export default {
  shortTail: 'hold',
  world: { w: 3600, h: 2250 },
  palette: 'mountains',
  plate: { sub: 'Quran 95:1-3' },
  beats: ['city', 'agreed', 'fig', 'olive', 'three', 'jerusalem', 'sinai', 'secure', 'sent'],
  features: {
    dunes: false, rocks: 140, wadiPalms: false,
    seas: [
      { pts: [[0, 0], [1380, 0], [1480, 140], [1500, 320], [1400, 460], [1150, 500], [800, 470], [0, 520]] },
      { pts: [[1110, 640], [1180, 620], [1310, 830], [1440, 1010], [1530, 860], [1610, 630], [1660, 640], [1650, 900], [1750, 1120], [1880, 1420], [2040, 1780], [2180, 2250], [1760, 2250], [1600, 1780], [1420, 1330], [1240, 960]] },
    ],
    mountains: [{ x: 1440, y: 840, r: 150, h: 0.5 }, { x: 1850, y: 800, r: 240, h: 0.55 }, { x: 2350, y: 1000, r: 320, h: 0.5 }, { x: 2250, y: 1500, r: 300, h: 0.55 },
      { x: 2000, y: 250, r: 220, h: 0.4 }, { x: 2900, y: 500, r: 380, h: 0.4 }, { x: 850, y: 1350, r: 380, h: 0.5 }],
    sites: [{ x: MK[0], y: MK[1], kind: 'city', r: 80, n: 34 }, { x: JR[0], y: JR[1], kind: 'city', r: 62, n: 24 }],
  },
  regions: [{ pts: SINAI, keys: [{ t: 0, color: '#e6b95c', a: 0.22 }] }],
  camera: [
    { t: 0, x: 1780, y: 1000, z: 1.0 }, { t: 'city', x: 2010, y: 1200, z: 1.4 }, { t: 'agreed', x: 2020, y: 1230, z: 1.8 }, { t: 'sent', x: 2010, y: 1230, z: 1.8 }, { t: 'sent%1', x: 1850, y: 1050, z: 1.2 }, { t: 'outro', x: 1780, y: 1000, z: 1.0 },
  ],
  light: [{ t: 0, v: 1.2 }, { t: 'city', v: 0.9 }, { t: 'agreed%1', v: 0.4 }, { t: 'sent', v: 0.4 }, { t: 'sent%1', v: 0 }],
  pulses: [
    ...rings(MK, 'city', [0.1, 0.55], 190), ...rings(MK, 'agreed', [0.15, 0.6], 240),
    ...rings(MK, 'sent', [0.05, 0.3, 0.55, 0.8], 330),
  ],
  labels: [
    { text: 'Makkah', x: MK[0], y: MK[1] - 125 },
    { text: 'city of security', x: MK[0], y: MK[1] + 125, size: 28, t0: 'city%0.1' },
    { text: 'Jerusalem', x: JR[0] + 210, y: JR[1], t1: 'city' }, { text: 'Jerusalem', x: JR[0] + 210, y: JR[1], t0: 'sent%0.55' },
    { text: 'Mount Sinai', x: SN[0] - 25, y: SN[1] - 55, size: 30 },
  ],
}
