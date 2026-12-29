// Xoreoqrafiya: l17-1 "The Night Journey (Al-Isra) — Quran 17:1" (map-film.js). YALNIZ data. Region xəritəsi, gecə.
// ── Ekran etiketləri və mənbə (sözbəsöz): "Al-Masjid Al-Haram" (sətir 1: "(from Al-Masjid Al-Haram) means the Masjid in Makkah"),
//    "Makkah" (src: "means the Masjid in Makkah"), "Al-Masjid Al-Aqsa" (sətir 2: "(to Al-Masjid Al-Aqsa,)"), "Jerusalem" (src:
//    "means the Sacred House which is in Jerusalem"). Say YOXDUR (əlli / beş namaz ekranda deyil). Lövhədə il YOXDUR
//    (seerah.js isra: approx + differ).
//    Peyğəmbər ﷺ, Al-Buraq, peyğəmbərlər, mələklər TƏSVİR EDİLMİR — yalnız qızılı marşrut xətti və işıq halqaları.
//    Mi`raj yalnız Jerusalem üzərində genişlənən halqalarla işarələnir (fiqur / pilləkən yoxdur).
// ── Mövqelər sxematikdir (məsafə miqyassız): Makkah Qırmızı dənizin şərqində, Jerusalem Aralıq dənizinin şərqində.
import { RG, region } from './_geo.js'

const MK = [1900, 1440], JR = RG.jerusalem
export default {
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: 'Quran 17:1' },
  beats: ['glory', 'haram', 'aqsa', 'journey', 'prayed', 'miraj', 'five', 'down', 'back', 'hijr'],
  dotR: 8,
  features: region({
    sites: [{ x: MK[0], y: MK[1], kind: 'city', r: 90, n: 34 }, { x: JR[0], y: JR[1], kind: 'city', r: 80, n: 30 }],
  }),
  camera: [
    { t: 0, x: 1700, y: 1150, z: 1.0 }, { t: 'glory', x: 1700, y: 1150, z: 1.0 }, { t: 'haram', x: 1950, y: 1300, z: 1.5 },
    { t: 'aqsa', x: 1500, y: 800, z: 1.5 }, { t: 'journey', x: 1680, y: 1200, z: 1.0 }, { t: 'prayed', x: 1480, y: 820, z: 1.6 },
    { t: 'miraj', x: 1450, y: 820, z: 1.3 }, { t: 'down', x: 1480, y: 830, z: 1.5 }, { t: 'back', x: 1680, y: 1200, z: 1.0 },
    { t: 'hijr', x: 1950, y: 1300, z: 1.5 }, { t: 'outro', x: 1700, y: 1150, z: 1.0 },
  ],
  light: [{ t: 0, v: 1.2 }, { t: 'haram', v: 1.9 }, { t: 'journey', v: 2 }],
  arrows: [
    { side: 'c', pts: [[MK[0] - 20, MK[1] - 60], [1850, 1150], [1650, 900], [JR[0] + 40, JR[1] + 50]], t0: 'journey%0.2', t1: 'journey%0.95', t2: 'back', w: 20 },
    { side: 'c', pts: [[JR[0] + 90, JR[1] + 40], [1800, 920], [1990, 1180], [MK[0] + 30, MK[1] - 70]], t0: 'back', t1: 'back%0.9', t2: 'outro', w: 16, dashed: true },
  ],
  pulses: [
    { x: MK[0], y: MK[1], r: 200, t: 'haram+0.4', color: '#fff2c8' },
    { x: JR[0], y: JR[1], r: 200, t: 'aqsa+0.4', color: '#fff2c8' },
    { x: JR[0], y: JR[1], r: 180, t: 'prayed+0.6', color: '#fff2c8' },
    { x: JR[0], y: JR[1], r: 220, t: 'miraj+0.4', color: '#fff2c8' }, { x: JR[0], y: JR[1], r: 330, t: 'miraj+1.6', color: '#fff2c8' },
    { x: JR[0], y: JR[1], r: 440, t: 'miraj+2.8', color: '#fff2c8' }, { x: JR[0], y: JR[1], r: 560, t: 'miraj+4.0', color: '#fff2c8' },
    { x: JR[0], y: JR[1], r: 200, t: 'down+0.5', color: '#fff2c8' },
    { x: MK[0], y: MK[1], r: 220, t: 'hijr+0.5', color: '#fff2c8' },
  ],
  labels: [
    { text: 'Makkah', x: MK[0], y: MK[1] - 130 },
    { text: 'Al-Masjid Al-Haram', x: MK[0] + 330, y: MK[1] + 10, size: 30, t0: 'haram' },
    { text: 'Jerusalem', x: JR[0], y: JR[1] - 120 },
    { text: 'Al-Masjid Al-Aqsa', x: JR[0] + 320, y: JR[1] + 10, size: 30, t0: 'aqsa' },
  ],
}
