// ═══════════════════════════════════════════════════════
// /caravanserai — «Karvansara» — məlumat və saf həndəsə (dildən asılı olmayan hissə).
// QAYDA: hər tarixi iddianın mənbəsi var (CV_SRC). Mənbədə olmayan heç nə yazılmır;
// mənbələr fərqli məlumat verəndə o məlumat göstərilmir və ya fərq açıq yazılır.
// • Yol: Konya → Aksaray (Selcuqlu «Uzun yol»u, Sultan Han məqaləsi). Dayanacaqların koordinatları
//   mənbə məqalələrdən (Vikipediya), məsafə — koordinatlar arası DÜZ XƏTT (haversine), yol məsafəsi deyil.
// • İllər: Sultan Han 1229 (TDV h. 626), Zazadin Han h. 634 = 1236–37 (TDV; tr.Vikipediya kitabəyə görə 1236).
//   Obruk Han — tarixi dəqiq bilinmir (siyahıda «1220–1250?», başqa məqalədə «təxm. 1245–1250») → il göstərilmir.
// • Alay Han-ın tarixi mənbələrdə fərqlidir (TDV 1192, siyahı 1219–1236) — işlədilmir.
// Mətnlər: caravanText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const CV_SRC = {
  tdvKervansaray: { label: 'TDV İslâm Ansiklopedisi — Kervansaray', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/kervansaray' },
  tdvHamam: { label: 'TDV İslâm Ansiklopedisi — Hamam', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/hamam' },
  wCaravanserai: { label: 'Wikipedia — Caravanserai', lang: 'en', url: 'https://en.wikipedia.org/wiki/Caravanserai' },
  wSultanHan: { label: 'Wikipedia — Sultan Han', lang: 'en', url: 'https://en.wikipedia.org/wiki/Sultan_Han' },
  trZazadin: { label: 'Vikipedi — Zazadin Hanı', lang: 'tr', url: 'https://tr.wikipedia.org/wiki/Zazadin_Han%C4%B1' },
  trSeljukList: { label: 'Vikipedi — Selçuklu han ve kervansarayları', lang: 'tr', url: 'https://tr.wikipedia.org/wiki/Sel%C3%A7uklu_han_ve_kervansaraylar%C4%B1' },
  wKizoren: { label: 'Wikipedia — Kızören Sinkhole', lang: 'en', url: 'https://en.wikipedia.org/wiki/K%C4%B1z%C3%B6ren_Sinkhole' },
  unescoPersian: { label: 'UNESCO — The Persian Caravanserai', lang: 'en', url: 'https://whc.unesco.org/en/list/1668/' },
  wGanjali: { label: 'Wikipedia — Ganjali Khan Complex', lang: 'en', url: 'https://en.wikipedia.org/wiki/Ganjali_Khan_Complex' },
}

// ── Yol: Konya → Aksaray. lat/lon — mənbə məqalənin koordinatları; years — mənbədəki tarix (yoxdursa null) ──
export const CV_STOPS = [
  { id: 'konya', kind: 'city', lat: 37.87444, lon: 32.49306, years: null, src: ['wSultanHan'] },
  { id: 'zazadin', kind: 'han', lat: 38.00398, lon: 32.67672, years: '1236–1237', src: ['tdvKervansaray', 'trZazadin', 'trSeljukList'] },
  { id: 'obruk', kind: 'han', lat: 38.17422, lon: 33.18321, years: null, src: ['trSeljukList', 'wKizoren'] },
  { id: 'sultanhan', kind: 'han', lat: 38.2478, lon: 33.54657, years: '1229', src: ['tdvKervansaray', 'wSultanHan', 'trSeljukList'] },
  { id: 'aksaray', kind: 'city', lat: 38.37417, lon: 34.02889, years: null, src: ['wSultanHan'] },
]

// ── Plan: iki sxem. Hər hissə — mənbəli izah (caravanText.js → plan[variant][id]) ──
export const CV_PLANS = {
  seljuk: [
    { id: 'gate', src: ['wSultanHan', 'tdvKervansaray'] },
    { id: 'court', src: ['wSultanHan', 'tdvKervansaray'] },
    { id: 'mosque', src: ['tdvKervansaray', 'wSultanHan', 'wCaravanserai'] },
    { id: 'stables', src: ['wSultanHan', 'tdvKervansaray'] },
    { id: 'bath', src: ['tdvHamam'] },
    { id: 'hall', src: ['tdvKervansaray', 'wSultanHan'] },
  ],
  safavid: [
    { id: 'portal', src: ['wCaravanserai'] },
    { id: 'court', src: ['wCaravanserai'] },
    { id: 'iwan', src: ['wCaravanserai'] },
    { id: 'rooms', src: ['wCaravanserai'] },
    { id: 'towers', src: ['wCaravanserai'] },
    { id: 'water', src: ['wCaravanserai'] },
  ],
}
export const CV_VARIANTS = ['seljuk', 'safavid']

// ── Vəqfin verdiyi xidmətlər (TDV: «yolçular üç gün qurucunun qonağı sayılır, haqq alınmırdı») ──
export const CV_WAQF_SRC = ['tdvKervansaray', 'wSultanHan']

// ── Faktlar ──
export const CV_FACTS = [
  { id: 'dayjourney', src: ['wCaravanserai'] },
  { id: 'ribat', src: ['tdvKervansaray'] },
  { id: 'mongol', src: ['tdvKervansaray'] },
  { id: 'ottoman', src: ['tdvKervansaray'] },
  { id: 'persian', src: ['unescoPersian', 'wGanjali'] },
]

export const srcList = (ids) => ids.map(id => CV_SRC[id]).filter(Boolean)

// ═══ Saf həndəsə ═══
// Sxematik xəritə: bərabər məsafəli proyeksiya, 1° uzunluq = cos(38.1°) · 1° en
export const MAP = { w: 480, h: 240, lon0: 32.36, lat0: 38.52, kx: 440 / 1.75 }
MAP.ky = MAP.kx / Math.cos((38.1 * Math.PI) / 180)

/** Coğrafi koordinat → xəritə nöqtəsi [x, y] */
export function project(lat, lon) {
  return [+((lon - MAP.lon0) * MAP.kx).toFixed(1), +((MAP.lat0 - lat) * MAP.ky).toFixed(1)]
}

/** İki nöqtə arası böyük dairə məsafəsi (km), Yer radiusu 6371 km */
export function haversineKm(a, b) {
  const R = 6371
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Hər dayanacaq üçün: əvvəlkindən məsafə və başlanğıcdan cəm (km, tam ədəd) */
export function legs(stops = CV_STOPS) {
  let sum = 0
  return stops.map((s, i) => {
    const d = i === 0 ? 0 : haversineKm(stops[i - 1], s)
    sum += d
    return { id: s.id, leg: Math.round(d), total: Math.round(sum) }
  })
}

/** Ekrandakı miqyas xətti: verilmiş km neçə piksel edir (xəritənin orta enində, şərq istiqamətində) */
export function kmToPx(km) {
  const lat = MAP.lat0 - MAP.h / 2 / MAP.ky
  const degLon = km / (111.195 * Math.cos((lat * Math.PI) / 180))
  return +(degLon * MAP.kx).toFixed(1)
}

/** Addım indeksini sərhəddə saxla */
export const clampStep = (i, n = CV_STOPS.length) => Math.max(0, Math.min(n - 1, i | 0))
