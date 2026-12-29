// Xoreoqrafiya: l30-2 "The Romans and the Persians — Quran 30:2-5" (map-film.js). YALNIZ data. Region xəritəsi (Şam / Anadolu / Fars).
// ── Ekran etiketləri və mənbə (sözbəsöz): "Persia" + "Ash-Sham" (src: "the victory of Sabur, the king of Persia, over Ash-Sham
//    (Greater Syria)"), "Constantinople" (src: "forced to flee to Constantinople where he was besieged"), "land of the Romans" +
//    "Arabian Peninsula" (sətir 0: "the adjoining partisan states of the Arabian Peninsula, and the outlying regions of the land of
//    the Romans"). Say YOXDUR ("five years" / "less than ten" ekranda deyil). Lövhədə il YOXDUR.
//    ƏSGƏR / FİQUR YOXDUR, şəxs nişanı YOXDUR (Sabur, Heraclius, Abu Bakr, Peyğəmbər ﷺ) — yalnız ərazi tonları, oxlar, halqalar.
//    Ərazi sərhədləri sxematikdir (dəqiq tarixi sərhəd deyil); Ash-Sham tonu Fars rənginə keçir və sonadək (bidyears) belə qalır, sonra Roma rənginə qayıdır
//    (src: "Then Heraclius regained the upper hand.").
// ── Mövqelər sxematikdir.
import { RG, region } from './_geo.js'

const [cx, cy] = RG.constantinople
const P = '#7b4a9e', R = '#3f6fa8'
export default {
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: 'Quran 30:2-5' },
  beats: ['sabur', 'heraclius', 'wanted', 'abubakr', 'prevail', 'five', 'bid', 'alif', 'bidyears'],
  sides: { p: { fill: P, edge: '#3a1f4e' }, r: { fill: R, edge: '#1d3554' } },
  dotR: 8,
  features: region({
    sites: [{ x: cx, y: cy, kind: 'city', r: 70, n: 26 }, { x: RG.jerusalem[0], y: RG.jerusalem[1], r: 24 }],
  }),
  regions: [
    { pts: [[2500, 250], [3600, 200], [3600, 1150], [3150, 1150], [2900, 1220], [2650, 900], [2450, 600]],
      keys: [{ t: 0, color: P, a: 0 }, { t: 'sabur-0.5', color: P, a: 0 }, { t: 'sabur+0.5', color: P, a: 0.3 }] },
    { pts: [[1060, 140], [1500, 175], [2150, 110], [2300, 400], [1900, 520], [1300, 560], [1180, 430], [1040, 330]],
      keys: [{ t: 0, color: R, a: 0 }, { t: 'sabur-0.5', color: R, a: 0 }, { t: 'sabur+0.5', color: R, a: 0.3 }] },
    { pts: [[1300, 560], [1900, 520], [2300, 420], [2450, 620], [2350, 950], [1900, 1050], [1520, 1000], [1290, 900], [1260, 680]],
      keys: [{ t: 0, color: R, a: 0 }, { t: 'sabur-0.5', color: R, a: 0 }, { t: 'sabur+0.5', color: R, a: 0.3 }, { t: 'sabur%0.5', color: R, a: 0.3 },
        { t: 'sabur%0.9', color: P, a: 0.36 }, { t: 'bidyears%0.3', color: P, a: 0.36 }, { t: 'bidyears%0.8', color: R, a: 0.34 }] },
  ],
  camera: [
    { t: 0, x: 1900, y: 800, z: 1.0 }, { t: 'sabur', x: 2000, y: 750, z: 1.1 }, { t: 'heraclius', x: 1300, y: 550, z: 1.35 },
    { t: 'heraclius%0.6', x: 1400, y: 600, z: 1.2 }, { t: 'wanted', x: 1900, y: 800, z: 1.0 }, { t: 'abubakr', x: 2000, y: 900, z: 1.05 },
    { t: 'alif', x: 1850, y: 750, z: 1.1 }, { t: 'bidyears', x: 1900, y: 800, z: 1.0 }, { t: 'outro', x: 1900, y: 800, z: 1.0 },
  ],
  light: [{ t: 0, v: 0.3 }, { t: 'sabur', v: 0 }],
  arrows: [
    { side: 'p', pts: [[2950, 700], [2450, 720], [2000, 760], [1600, 800]], t0: 'sabur', t1: 'sabur%0.8', t2: 'wanted', w: 30 },
    { side: 'r', pts: [[1500, 700], [1250, 520], [cx + 60, cy + 60]], t0: 'heraclius', t1: 'heraclius%0.35', t2: 'heraclius%0.7', w: 18, dashed: true },
    { side: 'r', pts: [[cx + 100, cy + 80], [1450, 500], [2000, 700], [2600, 720]], t0: 'bidyears%0.3', t1: 'bidyears%0.8', t2: 'outro', w: 30 },
  ],
  pulses: [
    { x: cx, y: cy, r: 170, t: 'heraclius%0.4', color: '#ffd9a0' }, { x: cx, y: cy, r: 170, t: 'heraclius%0.5', color: '#ffd9a0' },
    { x: cx, y: cy, r: 170, t: 'heraclius%0.6', color: '#ffd9a0' },
  ],
  labels: [
    { text: 'Persia', x: 3000, y: 560, style: 'region', size: 60 },
    { text: 'land of the Romans', x: 1920, y: 330, style: 'region', size: 44 },
    { text: 'Ash-Sham', x: 1880, y: 860, style: 'region', size: 48 },
    { text: 'Constantinople', x: cx - 40, y: cy + 125, size: 32 },
    { text: 'Arabian Peninsula', x: 2350, y: 1230, style: 'region', size: 44 },
  ],
}
