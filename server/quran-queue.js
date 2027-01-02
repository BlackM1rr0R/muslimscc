'use strict'
// ═══════════════════════════════════════════════════════════════════════
// YALNIZ QURAN filmləri (sahib, 2027-01-02): hər şəbəkədə, qısa və uzun — tilavət + ərəbcə mətn + Saheeh International tərcüməsi.
// Təfsir, diktor, hədis, xəritə, döyüş YOXDUR. Çəkən: scripts/film/quran-film.js (render.mjs --id a… | surah-…).
//   • SHORTS — server/film-queue.js, ramadanSeries.js və longfilm-queue.js kolleksiyalarında content-reviewer-in artıq təsdiqlədiyi
//     ayələr (yeni seçim YOXDUR) + ≤ 55 s-lik TAM qısa surələr. Tilavət + son kadr ≤ 60 s (YouTube SHORT_MAX_MS).
//   • SURAHS — uzun video: TAM surələr (kəsik yoxdur).
// Ərəbcə mətn / tərcümə / söz vaxtları render anında nəşrdən götürülür və yoxlanır (films.mjs quranFilm).
// ═══════════════════════════════════════════════════════════════════════
/** Bu gündən (Asia/Baku) bütün rotasiya yalnız Qurandır; əvvəlki günlər köhnə növbədədir. */
const QURAN_FROM = '2027-01-02'

// 's:a' və ya 's:a-b' | mövzu (scripts/film/cinema.js SHOTS)
const S = (theme, refs) => refs.split(' ').map((r) => [r, theme])
const SHORT_REFS = [
  ...S('dawn', '2:183 40:60 2:45 31:12 25:58 16:78 17:12 10:67 16:90 41:30 20:132 2:274 33:41-42 97:4-5'),
  ...S('sea', '13:28 39:10 42:19 29:60 31:31 25:48 16:14 45:12 14:32'),
  ...S('desert', '2:153 34:39 2:127 3:159 63:9 22:63 29:8 5:8 62:9 57:11 3:200'),
  ...S('mountains', '17:9 29:69 3:8 67:15 9:51 11:6 65:3 7:205 25:70 3:190 67:3 28:73 31:14 4:135 20:14 2:271'),
  ...S('garden', '2:261 2:152 3:133 14:7 16:97 41:34 16:18 2:172 42:25 50:9-11 41:39 17:23 17:24 4:58 32:17 89:27-30 23:1-2 3:92'),
  ...S('water', '39:53 2:201 4:110 30:50 16:65 17:66 55:19-20 13:35'),
  ...S('cosmos', '44:3 97:1-3 32:16 51:17-18 88:17-18 17:44 8:2 29:45 3:135 51:47 50:6 36:37 25:62 11:114'),
  // tam qısa surələr
  ...S('dawn', '94:1-8 103:1-3 110:1-3 113:1-5'), ...S('cosmos', '97:1-5 112:1-4 114:1-6'), ...S('mountains', '99:1-8 101:1-11'),
  ...S('desert', '106:1-4 105:1-5 104:1-9'), ...S('sea', '109:1-6 107:1-7'), ...S('water', '108:1-3 102:1-8'),
]
// Yalnız Ramazan seriyasında (server/ramadanSeries.js) gələn ayələr — adi rotasiya üçün çox qısadır
const SERIES_ONLY = [...S('dawn', '94:5-6 87:14-15')]
// Uzun videolar: tam surə, tilavət ~3–10.5 dəq (ölçülüb: api.quran.com recitations/7)
const SURAHS = [32, 44, 50, 51, 52, 53, 54, 55, 56, 58, 62, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 83, 85, 89]

const parse = (ref) => { const [s, r] = ref.split(':'), [a, b] = r.split('-').map(Number); return { s: Number(s), ayahs: Array.from({ length: (b || a) - a + 1 }, (_, i) => a + i) } }
const shortItem = ([ref, theme]) => { const p = parse(ref); return { id: `a${ref.replace(':', '-')}`, ...p, ref, theme, quran: true, link: `/en/quran/${p.s}` } }
const SHORTS = SHORT_REFS.map(shortItem)
const ALL = [...SHORTS, ...SERIES_ONLY.map(shortItem)]
const AYAH_COUNT = { 32: 30, 44: 59, 50: 45, 51: 60, 52: 49, 53: 62, 54: 55, 55: 78, 56: 96, 58: 22, 62: 11, 64: 18, 65: 12, 66: 12, 67: 30, 68: 52, 69: 52, 70: 44, 71: 28, 72: 28, 73: 20, 74: 56, 75: 40, 76: 31, 77: 50, 78: 40, 79: 46, 80: 42, 83: 36, 85: 22, 89: 30 }
const LONGS = SURAHS.map((s) => ({ id: `surah-${s}`, kind: 'surah', s, ayahs: Array.from({ length: AYAH_COUNT[s] }, (_, i) => i + 1), ref: `${s}:1-${AYAH_COUNT[s]}`, quran: true, link: `/en/quran/${s}` }))

const DAY_RE = /^20\d\d-\d\d-\d\d$/
const isOn = (day) => DAY_RE.test(String(day || '')) && day >= QURAN_FROM
const isQuran = (id) => /^(a\d|surah-\d)/.test(String(id || ''))
const shortById = (id) => ALL.find((f) => f.id === id) || null
const shortByRef = (ref) => ALL.find((f) => f.ref === ref) || null
const longById = (id) => LONGS.find((f) => f.id === id) || null

const since = (day) => Math.round((Date.parse(day + 'T00:00:00Z') - Date.parse(QURAN_FROM + 'T00:00:00Z')) / 86400000)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
/** Qarışıq sıra: k → (k × addım) mod n, addım n ilə qarşılıqlı sadə → hamısı təkrardan əvvəl bir dəfə çıxır */
const stride = (n, want) => { let s = want; while (gcd(s, n) !== 1) s++; return s }
const SHORT_STEP = stride(SHORTS.length, 37), LONG_STEP = stride(LONGS.length, 12)
/** Günün 3 qısa filmi: [ayə, ayə, ayə]; skip — həmin gün başqa slotda çıxan ref-lər (Ramazan seriyası) */
function shortsForDay(day, skip = []) {
  if (!isOn(day)) return []
  const n = SHORTS.length, k0 = since(day) * 3, out = []
  for (let k = 0; out.length < 3 && k < n; k++) {
    const f = SHORTS[((k0 + k) * SHORT_STEP + 5) % n]
    if (out.some((x) => x.s === f.s) || skip.includes(f.s)) continue
    out.push(f)
  }
  return out
}
/** Günün uzun videosu: tam surə */
const longForDay = (day) => (isOn(day) ? LONGS[(since(day) * LONG_STEP + LONGS.findIndex((f) => f.s === 55)) % LONGS.length] : null)

module.exports = { QURAN_FROM, SHORTS, LONGS, ALL, isOn, isQuran, shortById, shortByRef, longById, shortsForDay, longForDay, parse }
