// Ortaq ÜMUMİ coğrafiya (map-film.js marşrut / region xəritələri üçün). YALNIZ data, real xəritə / DEM deyil —
// sxematik təsvir: istiqamətlər təxminən düzgündür (Qırmızı dəniz qərbdə, Al-Madinah şimalda, Makkah cənubda).
// Etiket mətnləri BURADA YOXDUR — hər xəritə yalnız öz yoxlanmış sətirlərində olan adları yazır.

// ── Hicaz (Qərbi Ərəbistan): Qırmızı dəniz solda, sahil şimal-qərbdən cənub-şərqə ──
export const HJ = {
  madinah: [2250, 560], makkah: [2520, 1820], badr: [1700, 1030], taif: [2980, 1900], hudaybiyah: [2290, 1700],
  coast: [[0, 0], [1180, 0], [1300, 380], [1400, 760], [1520, 1120], [1700, 1520], [1900, 1900], [2020, 2250], [0, 2250]],
}
export function hijaz(extra = {}) {
  return {
    dunes: false,
    seas: [{ pts: HJ.coast }],
    mountains: [
      { x: 1900, y: 300, r: 260, h: 0.6 }, { x: 2650, y: 700, r: 320, h: 0.7 }, { x: 2000, y: 1300, r: 300, h: 0.65 }, { x: 2900, y: 1350, r: 360, h: 0.75 },
      { x: 2350, y: 1050, r: 220, h: 0.5 }, { x: 3200, y: 500, r: 300, h: 0.6 }, { x: 2750, y: 2150, r: 300, h: 0.6 }, { x: 3350, y: 1900, r: 280, h: 0.6 },
    ],
    wadis: [],
    rocks: 160, wadiPalms: false,
    ...extra,
  }
}

// ── Yığcam Hicaz: Makkah da kadrın istifadə zonasında (altyazı zolağından yuxarı) qalsın deyə şaquli sıxılmış variant ──
//    Kamera qaydası: istifadəli dünya zolağı ≈ [cy − 540/s, cy + 150/s]; z=1-də cy ≤ 1238 → alt sərhəd ≈ 1520.
export const HK = {
  madinah: [2050, 420], makkah: [2400, 1250], taif: [2950, 1300], hudaybiyah: [2120, 1170], thawr: [2780, 1410], tabuk: [1150, 300],
  coast: [[0, 0], [1000, 0], [1180, 330], [1360, 680], [1560, 1020], [1760, 1380], [1920, 1760], [2030, 2250], [0, 2250]],
}
export function hijazK(extra = {}) {
  return {
    dunes: false,
    seas: [{ pts: HK.coast }],
    mountains: [
      { x: 1700, y: 200, r: 220, h: 0.55 }, { x: 2600, y: 600, r: 320, h: 0.7 }, { x: 2900, y: 950, r: 300, h: 0.7 }, { x: 2150, y: 860, r: 200, h: 0.5 },
      { x: 3250, y: 400, r: 300, h: 0.6 }, { x: 2750, y: 1700, r: 320, h: 0.6 }, { x: 3300, y: 1650, r: 280, h: 0.6 }, { x: 2250, y: 1900, r: 260, h: 0.5 },
    ],
    wadis: [],
    rocks: 160, wadiPalms: false,
    ...extra,
  }
}

// ── Region (Ərəbistan + Şam + Anadolu + Fars): Aralıq dənizi şimal-qərbdə, Qırmızı dəniz diaqonal, Fars körfəzi şərqdə ──
export const RG = {
  makkah: [2280, 1960], madinah: [2080, 1500], jerusalem: [1420, 760], constantinople: [930, 190],
  seas: [
    { pts: [[1000, 0], [2150, 0], [2100, 100], [1750, 160], [1320, 150], [1060, 90]] },
    { pts: [[0, 270], [720, 250], [1010, 320], [1170, 440], [1270, 620], [1200, 830], [960, 910], [700, 890], [400, 950], [0, 990]] },
    { pts: [[1240, 980], [1340, 950], [1620, 1350], [1930, 1800], [2180, 2250], [1960, 2250], [1720, 1860], [1430, 1430]] },
    { pts: [[2920, 1240], [3160, 1190], [3420, 1490], [3600, 1580], [3600, 1900], [3360, 1760], [3060, 1500]] },
  ],
}
export function region(extra = {}) {
  return {
    dunes: false, rocks: 120, wadiPalms: false,
    seas: RG.seas,
    mountains: [
      { x: 1500, y: 330, r: 420, h: 0.7 }, { x: 2400, y: 380, r: 520, h: 0.8 }, { x: 3050, y: 700, r: 520, h: 0.8 }, { x: 1700, y: 900, r: 260, h: 0.5 },
      { x: 2000, y: 1250, r: 280, h: 0.55 }, { x: 2650, y: 1600, r: 380, h: 0.4 }, { x: 600, y: 120, r: 300, h: 0.6 },
    ],
    ...extra,
  }
}
