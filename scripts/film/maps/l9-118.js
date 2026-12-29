// Xoreoqrafiya: l9-118 "The Three Whose Case Was Deferred — Quran 9:118-119" (map-film.js). YALNIZ data. Sakit marşrut xəritəsi.
// ── Ekran etiketləri və mənbə (sözbəsöz): "Tabuk" (src: "except the battle of Tabuk"), "Al-Madinah" (sətir 1: "had approached
//    (Al-Madinah)"), "over eighty men" (sətir 4: "They were over eighty men."), "fifty nights" (src: "We remained in that condition
//    for fifty nights."), "Sal`" (src: "who had ascended the mountain of Sal`"). Lövhə "9 AH": src/data/seerah.js tabuk h: 9.
//    Döyüş YOXDUR, ordu təsviri YOXDUR — yalnız qırıq marşrut xətti, gecə-gündüz və bir sakit nöqtə qrupu (geri qalanlar).
//    Şəxs nişanı YOXDUR (Peyğəmbər ﷺ, Ka`b bin Malik, Sal`da səslənən kişi — yalnız halqa).
// ── Mövqelər ümumi təsvirdir: Tabuk şimal-qərbdə, Al-Madinah cənub-şərqdə, Sal` şəhərin şimal-qərb kənarında.
const MD = [2550, 1180], TB = [1150, 420], SL = [2330, 1010]
export default {
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: '9 AH · Quran 9:118-119' },
  beats: ['tabuk', 'returned', 'truth', 'excuses', 'eighty', 'accepted', 'forbade', 'fifty', 'fajr', 'sal', 'prostrate', 'greet', 'best', 'allah', 'truthful', 'consequence'],
  dotR: 8,
  features: {
    rocks: 140, wadiPalms: false,
    mountains: [{ x: SL[0], y: SL[1], r: 150, h: 0.7 }, { x: 1500, y: 900, r: 300, h: 0.55 }, { x: 2900, y: 600, r: 340, h: 0.6 }, { x: 800, y: 1300, r: 320, h: 0.5 }, { x: 3200, y: 1700, r: 320, h: 0.5 }],
    sites: [{ x: MD[0], y: MD[1], kind: 'city', r: 130, n: 50 }, { x: TB[0], y: TB[1], kind: 'city', r: 60, n: 14 }],
    palms: [{ x: MD[0] + 170, y: MD[1] + 60, r: 130, n: 16 }, { x: TB[0] + 90, y: TB[1] + 60, r: 80, n: 8 }],
    roads: [{ pts: [[MD[0] - 60, MD[1] - 40], [2100, 900], [1700, 700], [1400, 540], [TB[0] + 40, TB[1] + 20]] }],
  },
  camera: [
    { t: 0, x: 1850, y: 850, z: 1.0 }, { t: 'tabuk', x: 1850, y: 850, z: 1.0 }, { t: 'returned', x: 2300, y: 1030, z: 1.3 },
    { t: 'excuses', x: 2500, y: 1080, z: 1.55 }, { t: 'forbade', x: 2500, y: 1080, z: 1.6 }, { t: 'fifty', x: 2480, y: 1060, z: 1.45 },
    { t: 'sal', x: 2420, y: 1050, z: 1.6 }, { t: 'greet', x: 2450, y: 1060, z: 1.35 }, { t: 'truthful', x: 2200, y: 950, z: 1.1 },
    { t: 'outro', x: 1850, y: 850, z: 1.0 },
  ],
  light: [{ t: 0, v: 0 }, { t: 'forbade', v: 0.3 }, { t: 'fifty', v: 1.9 }, { t: 'fajr', v: 1.8 }, { t: 'sal', v: 1.0 }, { t: 'greet', v: 0.2 }],
  groups: [
    { id: 'eighty', side: 'c', dots: 30, w: 160, h: 50, labels: [{ text: 'over eighty men', from: 'eighty', to: 'forbade' }],
      keys: [{ t: 0, x: MD[0] + 30, y: MD[1] - 60, a: 0 }, { t: 'excuses-0.5', a: 0 }, { t: 'excuses+0.5', a: 0.95 }, { t: 'forbade', a: 0.95 }, { t: 'forbade%0.6', a: 0 }] },
  ],
  arrows: [
    { side: 'c', pts: [[MD[0] - 80, MD[1] - 60], [2100, 880], [1700, 680], [TB[0] + 60, TB[1] + 50]], t0: 'tabuk', t1: 'tabuk%0.8', t2: 'returned', w: 16, dashed: true },
    { side: 'c', pts: [[TB[0] + 80, TB[1] + 80], [1700, 760], [2100, 960], [MD[0] - 100, MD[1] - 30]], t0: 'returned', t1: 'returned%0.8', t2: 'truth%0.6', w: 16, dashed: true },
  ],
  pulses: [{ x: SL[0], y: SL[1] - 20, r: 220, t: 'sal+0.6', color: '#fff2c8' }, { x: SL[0], y: SL[1] - 20, r: 300, t: 'sal+1.6', color: '#fff2c8' }],
  labels: [
    { text: 'Tabuk', x: TB[0], y: TB[1] - 110 },
    { text: 'Al-Madinah', x: MD[0] + 360, y: MD[1] + 20 },
    { text: 'Sal`', x: SL[0] - 30, y: SL[1] - 170, size: 34, t0: 'excuses' },
    { text: 'fifty nights', x: MD[0] + 260, y: MD[1] - 160, size: 34, t0: 'fifty', t1: 'sal' },
  ],
}
