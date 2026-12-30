// Xoreoqrafiya: l28-29 "The Fire at At-Tur — Quran 28:29-30" (map-film.js). YALNIZ data. Yerli xəritə, gecə.
// ── Ekran etiketləri və mənbə (sözbəsöz): "At-Tur" (sətir 0: "a fire in the direction of At-Tur"), "lost their way" (sətir 2),
//    "valley" + "right side of the valley" (sətir 4: "from the right side of the valley"), "green bush" (sətir 5: "burning in a
//    green bush on the side of the mountain adjoining the valley"). Say YOXDUR. Egypt / Madyan bu sətirlərdə yoxdur → yazılmır.
//    Musa (peyğəmbər), ailəsi TƏSVİR EDİLMİR; nida / ilahi kəlam HEÇ CÜR təsvir olunmur — yalnız adi, kiçik od işığı.
//    At-Tur-un dəqiq yeri göstərilmir (ad bütöv dağın üzərindədir, nöqtə yoxdur).
// ── Mövqe sətirdəndir: dağ QƏRBDƏ (solda), dərə onun şərqində; cənuba gedən üçün dağ sağdadır.
const FR = [1690, 860], L = '#ffd9a0'
const WANDER = [[2760, 330], [2500, 260], [2340, 420], [2480, 600], [2700, 700], [2560, 880], [2300, 820], [2220, 640]]
const TO = [[2220, 640], [2080, 560], [1930, 640], [1850, 780], [1775, 850]]
const rings = (beat, ps, r, color = L) => ps.map((p) => ({ x: FR[0], y: FR[1], r, t: `${beat}%${p}`, color }))
export default {
  shortTail: 'hold',
  world: { w: 3600, h: 2250 },
  palette: 'mountains',
  plate: { sub: 'Quran 28:29-30' },
  beats: ['saw', 'wait', 'lost', 'warm', 'called', 'bush'],
  features: {
    dunes: false, rocks: 260, wadiPalms: false,
    mountains: [{ x: 1220, y: 760, r: 560, h: 0.95 }, { x: 1020, y: 1350, r: 420, h: 0.6 }, { x: 1300, y: 200, r: 320, h: 0.5 }, { x: 3050, y: 950, r: 360, h: 0.4 }, { x: 2650, y: 1500, r: 300, h: 0.35 }],
    wadis: [{ pts: [[2120, 0], [1990, 320], [1900, 620], [1870, 900], [1910, 1200], [2000, 1600], [1960, 2250]], w: 150 }],
    palms: [{ x: FR[0], y: FR[1], r: 52, n: 20, s: 27 }, { x: 1950, y: 1330, r: 60, n: 4, s: 18 }, { x: 2060, y: 250, r: 60, n: 4, s: 18 }],
    fires: [{ x: FR[0], y: FR[1], r: 190 }, { x: FR[0] - 8, y: FR[1] + 4, r: 62 }, { x: FR[0] + 10, y: FR[1] - 8, r: 48 }],
  },
  camera: [
    { t: 0, x: 1900, y: 950, z: 1.0 }, { t: 'saw', x: 1850, y: 950, z: 1.1 }, { t: 'saw%1', x: 1720, y: 920, z: 1.4 }, { t: 'wait', x: 1780, y: 930, z: 1.3 }, { t: 'lost', x: 2250, y: 800, z: 1.35 },
    { t: 'warm', x: 1800, y: 900, z: 1.5 }, { t: 'warm%1', x: 1730, y: 920, z: 2.0 }, { t: 'called', x: 1850, y: 880, z: 1.35 }, { t: 'called%1', x: 1740, y: 930, z: 1.7 },
    { t: 'bush', x: 1700, y: 920, z: 2.2 }, { t: 'bush%1', x: 1690, y: 920, z: 2.7 }, { t: 'outro', x: 1700, y: 930, z: 1.9 },
  ],
  light: [{ t: 0, v: 1.35 }, { t: 'saw', v: 1.7 }, { t: 'warm', v: 1.75 }, { t: 'bush', v: 1.62 }],
  regions: [{ pts: [[1770, 420], [1860, 520], [1830, 760], [1800, 950], [1840, 1180], [1740, 1200], [1680, 960], [1700, 640]], keys: [{ t: 0, color: '#ffd9a0', a: 0 }, { t: 'called%0.15', a: 0 }, { t: 'called%0.4', a: 0.3 }, { t: 'called%0.7', a: 0.16 }, { t: 'called%1', a: 0.3 }, { t: 'bush%0.4', a: 0 }] }],
  wind: [{ t0: 'warm', t1: 'warm%0.95', angle: 14, n: 26, speed: 420, color: 'rgba(200,215,240,.4)' }],
  arrows: [
    { side: 'c', pts: WANDER, t0: 'lost%0.02', t1: 'lost%0.95', t2: 'called', w: 13, dashed: true },
    { side: 'c', pts: TO, t0: 'called%0.05', t1: 'called%0.6', t2: 'bush%0.2', w: 14 },
  ],
  pulses: [
    ...rings('saw', [0.2, 0.5, 0.8], 170), ...rings('wait', [0.15, 0.55], 200), ...rings('warm', [0.5, 0.8], 150),
    ...rings('called', [0.65, 0.85], 170), ...rings('bush', [0.1, 0.35, 0.6, 0.85], 130),
  ],
  labels: [
    { text: 'At-Tur', x: 1290, y: 700, style: 'region', size: 48 },
    { text: 'lost their way', x: 2450, y: 1000, size: 28, t0: 'lost%0.4', t1: 'warm' },
    { text: 'valley', x: 2060, y: 990, size: 30, t1: 'warm' },
    { text: 'right side of the valley', x: 1660, y: 1090, size: 28, t0: 'called%0.2', t1: 'bush' },
    { text: 'green bush', x: FR[0], y: FR[1] + 125, size: 32, t0: 'bush%0.2' },
  ],
}
