// ═══════════════════════════════════════════════════════
// /hejaz-railway — «Hicaz dəmir yolu» — məlumat, xəritə həndəsəsi və qatarın hərəkət modeli (dildən asılı olmayan).
// QAYDA: hər tarixi iddianın mənbəsi var (HJ_SRC). Mənbədə olmayan heç nə yazılmır; mənbələr fərqlidirsə — hər ikisi.
// • Uzunluq (Dəməşq–Mədinə): Britannica 1 320 km, İordaniya Hicaz dəmir yolu 1 303 km, Vikipediya 1 300 km →
//   «təxminən 1 300 km». TDV 1 464 km verir, amma Hayfa qolu ilə birlikdə.
// • Karvan yolu: TDV «təxminən 40 gün» (Məkkəyə 50), UNESCO ilkin siyahısı «40 gündən çox», İordaniya 45 gün.
//   Qatar: TDV — layihədə 4–5 gün, işləyəndə «yaxşı şəraitdə 72 saat»; İordaniya da 72 saat yazır.
// • Açılış: TDV — 1 sentyabr 1908 rəsmi mərasim. İordaniya Hicaz dəmir yolu ilk hacı qatarını 24 avqust 1908-ə,
//   UNESCO ilkin siyahısı ilk qatarın Mədinəyə gəlişi bayramını 28 avqusta aid edir → mətn hər birini öz mənbəsi ilə deyir.
// • Təbuk 1906: UNESCO ilkin siyahısı (qatarın gəlişi bayramı, sentyabr 1906).
// • Məkkə uzantısı: tayfa üsyanı — UNESCO ilkin siyahısı; 1914-də rəsmi imtina — TDV (mətndə ayrıca cümlə, TDV-yə aid edilib).
// • Fərman: TDV 2 may 1900, UNESCO ilkin siyahısı və Vikipediya mart 1900 → yalnız «1900».
// • Siyasi qiymət YOXDUR: müharibə dövrü neytral («hücumlar, ağır ziyan»), şəxs adları və tərəflər verilmir.
// • İnsan və heyvan təsviri yoxdur — xəritədə yalnız xətt, stansiyalar və qatar.
// Mətnlər: hejazText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const HJ_SRC = {
  tdv: { label: 'TDV İslâm Ansiklopedisi — Hicaz Demiryolu', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/hicaz-demiryolu' },
  brit: { label: 'Britannica — Hejaz Railway', lang: 'en', url: 'https://www.britannica.com/topic/Hejaz-Railway' },
  unescoTl: { label: 'UNESCO — Hejaz Railway (Tentative List, Saudi Arabia)', lang: 'en', url: 'https://whc.unesco.org/en/tentativelists/6026/' },
  unescoHegra: { label: 'UNESCO — Hegra Archaeological Site (al-Hijr / Madāʾin Ṣāliḥ)', lang: 'en', url: 'https://whc.unesco.org/en/list/1293/' },
  jhr: { label: 'الخط الحديدي الحجازي الأردني — عن المؤسسة', lang: 'ar', url: 'https://jhr.gov.jo/en/about' },
  wRail: { label: 'Wikipedia — Hejaz railway', lang: 'en', url: 'https://en.wikipedia.org/wiki/Hejaz_railway' },
  wMuseum: { label: 'Wikipedia — Hejaz Railway Museum', lang: 'en', url: 'https://en.wikipedia.org/wiki/Hejaz_Railway_Museum' },
  wDamascus: { label: 'Wikipedia — Hejaz railway station (Damascus)', lang: 'en', url: 'https://en.wikipedia.org/wiki/Hejaz_railway_station' },
}

export const srcList = (ids) => ids.map(id => HJ_SRC[id]).filter(Boolean)

// ── Xəritə: sadə ekvidistant proyeksiya (uzunluq 33–41° şərq, en 20.8–34° şimal) ──
export const MAP = { lon0: 33, lon1: 41, lat0: 20.8, lat1: 34, k: 46 }
MAP.w = Math.round((MAP.lon1 - MAP.lon0) * MAP.k)
MAP.h = Math.round((MAP.lat1 - MAP.lat0) * MAP.k)
/** [uzunluq, en] → [x, y] (SVG) */
export function proj([lon, lat]) {
  return [+((lon - MAP.lon0) * MAP.k).toFixed(1), +((MAP.lat1 - lat) * MAP.k).toFixed(1)]
}

// ── Stansiyalar — xətt boyunca sıra ilə. year — xəttin bu yerə çatdığı il (TDV); null — mənbə il vermir.
// km — yalnız mənbədə olan rəqəm (Maan — TDV «460. kilometr»). side — xəritədə yazının tərəfi, dy — yazının şaquli sürüşməsi (yaxın stansiyalar üçün).
export const HJ_STATIONS = [
  { id: 'damascus', ll: [36.29, 33.51], year: 1900, km: 0, side: 'end', major: true, src: ['tdv', 'brit', 'wDamascus'] },
  { id: 'deraa', ll: [36.10, 32.62], year: null, km: null, side: 'end', major: true, src: ['tdv', 'brit'] },
  { id: 'amman', ll: [35.93, 31.95], year: 1903, km: null, side: 'end', major: true, src: ['tdv', 'jhr'] },
  { id: 'maan', ll: [35.73, 30.19], year: 1904, km: 460, side: 'end', major: true, src: ['tdv', 'brit'] },
  { id: 'mudawwara', ll: [36.00, 29.32], year: 1905, km: null, side: 'end', major: false, src: ['tdv'] },
  { id: 'tabuk', ll: [36.57, 28.38], year: 1906, km: null, side: 'end', major: true, src: ['unescoTl', 'tdv'] },
  { id: 'madain', ll: [37.95, 26.79], year: 1906, km: null, side: 'start', dy: -5, major: true, src: ['tdv', 'unescoHegra', 'wRail'] },
  { id: 'ula', ll: [37.92, 26.62], year: 1907, km: null, side: 'end', dy: 6, major: false, src: ['tdv', 'brit'] },
  { id: 'medina', ll: [39.61, 24.47], year: 1908, km: null, side: 'end', major: true, src: ['tdv', 'jhr', 'unescoTl', 'wMuseum'] },
]
export const HJ_ORDER = HJ_STATIONS.map(s => s.id)

// Qollar: Dərə–Hayfa (1905, TDV/Britannica); Mədinə–Məkkə — planlaşdırılıb, tikilməyib (TDV)
export const HAIFA = [34.99, 32.79]
export const MAKKAH = [39.83, 21.42]

// ── Tikintinin mərhələləri (TDV): il → xəttin çatdığı stansiya. 1900 — başlanğıc (heç nə çəkilməyib). ──
export const HJ_YEARS = [
  { year: 1900, reach: 'damascus' },
  { year: 1903, reach: 'amman' },
  { year: 1904, reach: 'maan' },
  { year: 1905, reach: 'mudawwara' },
  { year: 1906, reach: 'madain' },
  { year: 1907, reach: 'ula' },
  { year: 1908, reach: 'medina' },
]
/** İl üzrə çəkilmiş hissə: son stansiyanın indeksi (HJ_ORDER). Tanınmayan il → hamısı. */
export function builtIndex(year) {
  const y = HJ_YEARS.find(s => s.year === year)
  return HJ_ORDER.indexOf(y ? y.reach : 'medina')
}
/** Hayfa qolu həmin ildə varmı (TDV: 1905-də tamamlandı) */
export const haifaBuilt = (year) => year >= 1905

// ── Xəttin nöqtələri və uzunluqları (proyeksiyada) ──
export const LINE_PTS = HJ_STATIONS.map(s => proj(s.ll))
const SEG = LINE_PTS.slice(1).map((p, i) => Math.hypot(p[0] - LINE_PTS[i][0], p[1] - LINE_PTS[i][1]))
export const LINE_LEN = SEG.reduce((a, b) => a + b, 0)
/** Hər stansiyanın xətt üzrə payı 0…1 */
export const STATION_AT = HJ_STATIONS.map((_, i) => SEG.slice(0, i).reduce((a, b) => a + b, 0) / LINE_LEN)

/** Xətt üzrə p (0…1) nöqtəsi → { x, y, seg } */
export function pointAt(p) {
  const q = Math.min(1, Math.max(0, p)) * LINE_LEN
  let acc = 0
  for (let i = 0; i < SEG.length; i++) {
    if (acc + SEG[i] >= q || i === SEG.length - 1) {
      const f = SEG[i] ? Math.min(1, (q - acc) / SEG[i]) : 0
      const [x0, y0] = LINE_PTS[i], [x1, y1] = LINE_PTS[i + 1]
      return { x: +(x0 + (x1 - x0) * f).toFixed(1), y: +(y0 + (y1 - y0) * f).toFixed(1), seg: i }
    }
    acc += SEG[i]
  }
  return { x: LINE_PTS[0][0], y: LINE_PTS[0][1], seg: 0 }
}
/** p-də qatarın keçdiyi son stansiyanın indeksi */
export function stationIndexAt(p) {
  let k = 0
  for (let i = 0; i < STATION_AT.length; i++) if (STATION_AT[i] <= p + 1e-9) k = i
  return k
}
export const ptsD = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')

// ── Sahil xətləri (sxematik, təxmini) — dəniz poliqonları ──
export const SEAS = {
  med: [[33, 34], [35.9, 34], [35.5, 33.9], [35.2, 33.3], [35.0, 32.8], [34.9, 32.4], [34.75, 32.1], [34.5, 31.6], [34.25, 31.3], [33.8, 31.1], [33, 31.05]],
  red: [[35.0, 29.53], [34.9, 29.0], [34.8, 28.4], [34.65, 28.05], [35.25, 28.0], [35.7, 27.35], [36.45, 26.23], [37.27, 25.05], [38.06, 24.09], [38.6, 23.6], [39.03, 22.8], [39.17, 21.5], [39.5, 20.8],
    [37.1, 20.8], [36.9, 22.0], [35.6, 23.9], [34.9, 25.07], [34.28, 26.1], [33.8, 27.2], [33.0, 28.3], [33.0, 28.9], [33.6, 28.2], [34.25, 27.75], [34.45, 28.0], [34.65, 28.9], [34.9, 29.5]],
  dead: [[35.48, 31.78], [35.58, 31.75], [35.56, 31.3], [35.45, 31.1], [35.38, 31.35]],
}

// ── Karvan və qatar: müqayisə (yalnız mənbədəki rəqəmlər) ──
// days — panelin miqyası üçün; caravan: TDV ~40 gün (İordaniya 45); train: TDV və İordaniya — 72 saat (yaxşı şəraitdə)
export const HJ_COMPARE = {
  caravan: { days: 40, src: ['tdv', 'unescoTl', 'jhr'] },
  train: { days: 3, hours: 72, src: ['tdv', 'jhr'] },
  planned: { src: ['tdv'] },
  fare: { src: ['tdv'] },
}
/** Müqayisə animasiyası: t (0…1, karvanın 40 günlük yolunun payı) → zolaqların uzunluğu (eyni miqyas, 0…1),
 *  qatar çatıbmı, neçənci gündür. Qatar 3/40 nöqtəsində dayanır — karvan davam edir. */
export function raceAt(t) {
  const c = Math.min(1, Math.max(0, t))
  const tr = HJ_COMPARE.train.days / HJ_COMPARE.caravan.days
  return { caravan: c, train: Math.min(c, tr), trainIn: c >= tr, done: c >= 1, day: Math.max(1, Math.ceil(c * HJ_COMPARE.caravan.days)) }
}
/** Qatar zolağının tam uzunluğu (karvana nisbətən) */
export const TRAIN_SHARE = HJ_COMPARE.train.days / HJ_COMPARE.caravan.days

// ── Faktlar ──
export const HJ_FACTS = [
  { id: 'aims', src: ['tdv', 'brit'] },
  { id: 'funding', src: ['tdv', 'brit', 'unescoTl'] },
  { id: 'gauge', src: ['tdv', 'wRail'] },
  { id: 'workers', src: ['tdv', 'unescoTl'] },
  { id: 'stations', src: ['unescoTl'] },
  { id: 'prayer', src: ['tdv'] },
  { id: 'pilgrims', src: ['tdv'] },
  { id: 'makkah', src: ['tdv', 'unescoTl', 'wRail'] },
  { id: 'waqf', src: ['tdv', 'wRail'] },
  { id: 'war', src: ['tdv', 'brit', 'unescoTl'] },
  { id: 'after', src: ['tdv', 'wRail', 'brit'] },
]

// ── Bu gün qalan hissələr ──
export const HJ_TODAY = [
  { id: 'medina', src: ['wMuseum', 'unescoTl'] },
  { id: 'damascus', src: ['wDamascus'] },
  { id: 'jordan', src: ['jhr', 'brit'] },
  { id: 'hegra', src: ['unescoHegra', 'wMuseum'] },
]
