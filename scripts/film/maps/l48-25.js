// Xoreoqrafiya: l48-25 "The Road to Al-Hudaybiyah — Quran 48:25-26" (map-film.js). YALNIZ data. Marşrut xəritəsi (yığcam Hicaz).
// ── Ekran etiketləri və mənbə (sözbəsöz): "Dhul-Hulayfah" (src: "When he reached Dhul-Hulayfah"), "Al-Ashtat" (src: "a village
//    called Al-Ashtat"), "cavalry of Quraysh" (src: "Khalid bin Al-Walid is leading the cavalry of Quraysh"), "path on the right"
//    (src: "so take the path on the right"), "Al-Hudaybiyyah" (src: "he dismounted at the farthest end of Al-Hudaybiyyah"),
//    "Muslims" (sətir 4: "did not perceive the arrival of the Muslims"). Lövhə "6 AH": src/data/seerah.js hudaybiyyah h: 6.
//    SAY YOXDUR: "several hundred" (sətir 0) ilə "1400" (hədis) fərqlidir → heç biri yazılmır.
//    Al-Madinah / Makkah şəhər işarələri var, amma adları bu girişin sətirlərində yoxdur → etiketsiz.
//    Şəxs nişanı YOXDUR (Peyğəmbər ﷺ, Khalid, dəvə Al-Qaswa' — dəvə təsvir edilmir).
// ── Mövqelər ümumi təsvirdir (sağdakı yol: cənuba gedərkən sağ = qərb, sahilə tərəf).
import { HK, hijazK } from './_geo.js'

const [mx, my] = HK.madinah, [kx, ky] = HK.makkah, [hx, hy] = HK.hudaybiyah
const DH = [1960, 560], AS = [2250, 820]
export default {
  world: { w: 3600, h: 2250 },
  palette: 'mountains',
  plate: { sub: '6 AH · Quran 48:25-26' },
  beats: ['setout', 'dhulhulayfah', 'ashtat', 'khalid', 'dust', 'camel', 'qaswa', 'rose', 'dismount', 'pit', 'best'],
  dotR: 8,
  features: hijazK({
    sites: [{ x: mx, y: my, kind: 'city', r: 80 }, { x: kx, y: ky, kind: 'city', r: 90 }, { x: DH[0], y: DH[1], r: 30 }, { x: AS[0], y: AS[1], kind: 'city', r: 40, n: 10 }],
    roads: [{ pts: [[mx, my], DH, [2150, 700], AS, [2330, 1000], [kx, ky]] }, { pts: [AS, [2000, 900], [1880, 1060], [hx, hy]] }],
    wells: [{ x: hx + 40, y: hy + 20 }],
    palms: [{ x: mx + 120, y: my + 40, r: 100, n: 10 }],
  }),
  camera: [
    { t: 0, x: 2150, y: 850, z: 1.0 }, { t: 'setout', x: 2050, y: 600, z: 1.35 }, { t: 'dhulhulayfah', x: 2000, y: 640, z: 1.6 },
    { t: 'ashtat', x: 2200, y: 900, z: 1.45 }, { t: 'khalid', x: 2250, y: 1000, z: 1.4 }, { t: 'dust', x: 2150, y: 1050, z: 1.35 },
    { t: 'camel', x: 2050, y: 1120, z: 1.5 }, { t: 'dismount', x: 2120, y: 1230, z: 1.55 }, { t: 'pit', x: 2150, y: 1260, z: 1.75 },
    { t: 'best', x: 2150, y: 1000, z: 1.1 }, { t: 'outro', x: 2150, y: 900, z: 1.0 },
  ],
  light: [{ t: 0, v: 0 }, { t: 'pit', v: 0.3 }, { t: 'best', v: 0.6 }],
  groups: [
    { id: 'muslims', side: 'a', dots: 46, w: 220, h: 70, labels: [{ text: 'Muslims', from: 'dust', to: 'outro' }],
      keys: [{ t: 0, x: mx, y: my + 60, a: 0 }, { t: 'setout-0.5', a: 0 }, { t: 'setout+0.5', a: 1 }, { t: 'dhulhulayfah', x: DH[0] + 20, y: DH[1] + 40 },
        { t: 'dhulhulayfah%1', x: DH[0] + 20, y: DH[1] + 40 }, { t: 'ashtat', x: AS[0] - 20, y: AS[1] - 40 }, { t: 'khalid%1', x: AS[0] - 40, y: AS[1] },
        { t: 'dust', x: 1990, y: 930 }, { t: 'camel', x: 1890, y: 1060 }, { t: 'rose', x: 1890, y: 1060 }, { t: 'dismount', x: hx - 10, y: hy - 40 }] },
    { id: 'cav', side: 'b', dots: 30, w: 170, h: 56, labels: [{ text: 'cavalry of Quraysh', from: 'khalid', to: 'dust%0.8' }],
      keys: [{ t: 0, x: 2420, y: 1080, a: 0 }, { t: 'khalid-0.5', a: 0 }, { t: 'khalid+0.5', a: 1 }, { t: 'dust', x: 2420, y: 1060 }, { t: 'dust%0.9', x: kx + 60, y: ky - 60, a: 0.8 }, { t: 'camel', a: 0 }] },
  ],
  arrows: [
    { side: 'a', pts: [[mx - 20, my + 70], [DH[0] + 10, DH[1] + 30], [2150, 720], [AS[0] - 30, AS[1] - 30]], t0: 'setout', t1: 'ashtat', t2: 'dust', w: 22 },
    { side: 'a', pts: [[AS[0] - 50, AS[1] + 20], [2000, 920], [1880, 1060], [hx - 20, hy - 30]], t0: 'khalid%0.6', t1: 'dismount', t2: 'best', w: 18, dashed: true },
  ],
  dust: [{ x: 2010, y: 940, w: 260, h: 90, r: 70, n: 40, t0: 'dust', t1: 'dust%0.9' }],
  labels: [
    { text: 'Dhul-Hulayfah', x: DH[0] - 210, y: DH[1] - 30, t0: 'dhulhulayfah' },
    { text: 'Al-Ashtat', x: AS[0] + 190, y: AS[1] - 50, t0: 'ashtat' },
    { text: 'path on the right', x: 1810, y: 960, style: 'route', size: 26, rot: -52, t0: 'khalid%0.6' },
    { text: 'Al-Hudaybiyyah', x: hx - 60, y: hy + 90, t0: 'dismount' },
  ],
}
