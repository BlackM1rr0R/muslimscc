// ═══════════════════════════════════════════════════════════════════════
// Instagram: Ramazan seriyası — Ramazanın hər günü bir FEED postu + Ramazandan əvvəlki 3 gün (server/instagram.js →
// ramadanSeriesTick; IG_RAMADAN_SERIES=1 ilə açılır, susmaya görə SÖNÜLÜ; IG_RAMADAN_SERIES_TIME susmaya görə 16:00).
//
// • Burada dini mətn YAZILMIR — yalnız istinad (növ + id / ayə nömrəsi). Mətnlər saytın verbatim məlumatından gəlir:
//   ayə — alquran.cloud (daily-ayah.js, saytın Quran oxuyucusu ilə eyni nəşrlər), hədis — daily-hadith-data.js (yalnız
//   Buxari / Müslim → "Səhih" qaydası), dua — instagram-data.js (src/data/duas.js) və ya Ramazan bələdçisinin dua blokları
//   (src/data/ramadanGuide.js → instagram-ramadan-data.js `guideDuas`, mənbə + Albani hökmü bələdçidəki kimi).
// • Gün: Ramazanın başlanğıcı instagram-ramadan-data.js `years` (utils/ramadanRange, Ümmül-Qura) — saytın /road-to-ramadan
//   və geri sayım story-si ilə eyni hesab. Hilalın görülməsinə görə yerli başlanğıc bir gün fərqlənə bilər.
//   Ay 29 gündürsə (Ümmül-Qura) 30-cu gün dərc olunmur.
// • Kartın başlığı: "Ramazanın N-ci günü" (utils/ramadan → ramadanDayLabel) və ya "N gün qaldı" (prepText T.daysLeft).
// tests/unit/server-instagram-ramadan-series.test.js
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const DATA = require('./instagram-ramadan-data')

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const DAY_MS = 864e5
const BEFORE_DAYS = 3

// Element: { kind: 'ayah', ref } | { kind: 'hadith', id } (daily-hadith-data) | { kind: 'dua', id } (instagram-data)
//          | { kind: 'gdua', id } (Ramazan bələdçisinin bölməsi)
const ayah = (ref) => ({ kind: 'ayah', ref })
const hadith = (id) => ({ kind: 'hadith', id })
const dua = (id) => ({ kind: 'dua', id })
const gdua = (id) => ({ kind: 'gdua', id })

/** Ramazandan əvvəlki günlər: açar — qalan gün (3, 2, 1) */
// 2026-12-10 content-review: hədislər yalnız ərəb mətni göstərilən nömrədə HƏRFİ olanlardır
// (tests/unit/hadith-text-verbatim.test.js); 64, 236, 237, 451, 813, 1442 saytda gizlədilib, 2:184 və id 1 (Buxari 8 —
// tərcümə ərəbcə hissədən uzundur) çıxarılıb.
// 2026-12-11 (sahibin qərarı): hədis tərcüməsi YALNIZ HadeethEnc.com — hədis elementi yalnız daily-hadith-data-da
// (hər 4 dildə HadeethEnc tərcüməsi olan) id ola bilər. Tərcüməsi olmayan 14 hədis (1487, 67, 61, 65, 63, 788, 846,
// 29, 294, 625, 1247, 308, 1379, 598) və ehtiyatdakı 699 çıxarıldı — həmin günlər (null) dərc olunmur; yerinə
// başqa dini mətn seçilmədi (content-review lazımdır).
const BEFORE = {
  3: ayah('2:183'),          // orucun fərz edilməsi
}
/** Ramazanın günləri (indeks 0 — 1-ci gün) */
const DAYS = [
  hadith(62),                // 1  Buxari 38 — Ramazanı iman və savab umaraq oruc tutmaq
  null,                      // 2  (Buxari 1894 — HadeethEnc tərcüməsi yoxdur)
  null,                      // 3  (Buxari 1903 — HadeethEnc tərcüməsi yoxdur)
  gdua('suhoor-iftar'),      // 4  iftar duası — Əbu Davud 2357 (Albani: həsən), bələdçidən
  null,                      // 5  (Buxari 7492 — HadeethEnc tərcüməsi yoxdur)
  ayah('2:186'),             // 6  "Mən yaxınam"
  null,                      // 7  (Müslim 1150 — HadeethEnc tərcüməsi yoxdur)
  dua(42),                   // 8  Bəqərə 2:127 — "Rəbbimiz, bizdən qəbul et"
  null,                      // 9  (Buxari 6669 — HadeethEnc tərcüməsi yoxdur)
  null,                      // 10 (Buxari 37 — HadeethEnc tərcüməsi yoxdur)
  null,                      // 11 (Müslim 1163 — HadeethEnc tərcüməsi yoxdur)
  dua(83),                   // 12 Bəqərə 2:201
  null,                      // 13 (Buxari 990 — HadeethEnc tərcüməsi yoxdur)
  dua(31),                   // 14 Buxari 834
  null,                      // 15 (Buxari 1904 — HadeethEnc tərcüməsi yoxdur)
  ayah('44:3'),              // 16 mübarək gecədə nazil etdik
  null,                      // 17 (Buxari 1904 — HadeethEnc tərcüməsi yoxdur)
  dua(69),                   // 18 Əraf 7:23
  null,                      // 19 (Buxari 998 — HadeethEnc tərcüməsi yoxdur)
  ayah('97:1-3'),            // 20 Qədr surəsi 1–3 (bu axşam son on gecə başlayır) — az tərcümədə qeyd kəsilir (AYAH_TRIM)
  hadith(885),               // 21 Buxari 1901 — Qədr gecəsini ibadətlə keçirən
  gdua('laylat-al-qadr'),    // 22 Qədr gecəsinin duası — Tirmizi 3513, İbn Macə 3850 (Albani: səhih), bələdçidən
  dua(97),                   // 23 Ali-İmran 3:147
  dua(57),                   // 24 Ali-İmran 3:8
  dua(100),                  // 25 Bəqərə 2:128
  dua(84),                   // 26 Həşr 59:10
  dua(73),                   // 27 Bəqərə 2:286
  dua(85),                   // 28 Bəqərə 2:250
  null,                      // 29 (Müslim 1164 — HadeethEnc tərcüməsi yoxdur)
  dua(92),                   // 30 Qəsəs 28:24
]
/** Element sığmasa / ərəb yoxlamasından keçməsə — sıradakı ehtiyat (seriyada işlənməyənlər; günə görə növbə) */
// Qeyd: 2:185, 2:187, 33:35 və 97:1-5 feed kartına oxunaqlı ölçüdə sığmır (mətn qısaldılmır) — seriyada yoxdur.
const RESERVE = [dua(72)]

/**
 * Tərcüməçinin ayədən SONRAKI izah qeydi (mötərizədə) kartda və caption-da göstərilmir — yalnız burada sadalanan, sabit
 * nümunə ilə. Nümunə tapılmasa (nəşr dəyişib) element yararsız sayılır və ehtiyat götürülür — mətn başqa cür dəyişdirilmir.
 *   97:1-3 az (az.mammadaliyev): "… xeyirlidir! (O, ramazan ayının on doqquzuna, … təsadüf edir)." → "… xeyirlidir!"
 */
const AYAH_TRIM = {
  '97:1-3': { az: /\s*\(O, ramazan ayının [^()]*\)\.\s*$/ },
}
/** Ayənin L dilindəki tərcüməsi (AYAH_TRIM tətbiq olunmuş) | null — gözlənilən qeyd tapılmadı */
function trimAyahText(ref, lang, text) {
  const re = AYAH_TRIM[ref] && AYAH_TRIM[ref][lang]
  if (!re || !text) return text
  return re.test(text) ? text.replace(re, '') : null
}

/** Hər caption-a: tarix yerli müşahidəyə / hesablamaya bağlıdır (interfeys mətni) */
const DATE_NOTE = {
  az: 'Tarix yerli hilal müşahidəsinə və ya hesablamaya bağlıdır.',
  en: 'The date depends on local moon sighting or calculation.',
  ru: 'Дата зависит от местного наблюдения луны или расчёта.',
  tr: 'Tarih, yerel hilal gözlemine veya hesaplamaya bağlıdır.',
  ar: 'يعتمد التاريخ على رؤية الهلال المحلية أو الحساب.',
}

const dayMs = (d) => Date.parse(`${d}T00:00:00Z`)
const diffDays = (a, b) => Math.round((dayMs(b) - dayMs(a)) / DAY_MS)
const validDay = (d) => DATE_RE.test(String(d || '')) && Number.isFinite(dayMs(d)) && new Date(dayMs(d)).toISOString().slice(0, 10) === d
const pick = (obj, lang) => (obj ? (obj[lang] != null ? obj[lang] : obj.en) : null)
const itemKey = (it) => `${it.kind}:${it.kind === 'ayah' ? it.ref : it.id}`

/**
 * Gün ('YYYY-MM-DD', Bakı təqvimi) → seriyanın günü | null (seriya bu gün dərc etmir):
 *   { phase: 'before', n: 3|2|1, year, start, end, days, item }   — Ramazana n gün qalıb
 *   { phase: 'ramadan', n: 1…30, year, start, end, days, item }   — Ramazanın n-ci günü (ay 29 gündürsə 30 yoxdur)
 */
function seriesDay(day) {
  if (!validDay(day)) return null
  const y = DATA.years.find((x) => x.e >= day)
  if (!y) return null
  const base = { year: y.y, start: y.s, end: y.e, days: diffDays(y.s, y.e) + 1 }
  if (day < y.s) {
    const left = diffDays(day, y.s)
    return BEFORE[left] ? { phase: 'before', n: left, ...base, item: BEFORE[left] } : null
  }
  const n = diffDays(y.s, day) + 1
  return n >= 1 && n <= base.days && DAYS[n - 1] ? { phase: 'ramadan', n, ...base, item: DAYS[n - 1] } : null
}

/** Seriyada günün sıra nömrəsi: 3 gün qalmış — 0, … Ramazanın 1-ci günü — 3 */
const seqOf = (st) => (st.phase === 'before' ? BEFORE_DAYS - st.n : BEFORE_DAYS + st.n - 1)

/** Günün k-cı namizədi: 0 — günün öz elementi, sonra ehtiyatlar (sıra nömrəsinə görə növbə). null — namizəd qalmadı. */
function candidateFor(st, k) {
  if (!st) return null
  if (k === 0) return st.item
  const i = k - 1
  if (i >= RESERVE.length) return null
  return RESERVE[(seqOf(st) + i) % RESERVE.length]
}

/** Kartın / caption-un başlığı: "Ramazanın 5-ci günü" | "3 gün qaldı" ifadəsi (saytın mətnləri, bütöv cümlə) */
function titleFor(st, lang = 'en') {
  if (!st) return null
  const L = LANGS.includes(lang) ? lang : 'en'
  if (st.phase === 'ramadan') return pick(DATA.dayLabels, L)[st.n - 1] || null
  return pick(DATA.daysLeft, L)[st.n - 1] || null
}

/** Ramazan bələdçisinin duası (id — bölmə) | null */
const guideDua = (id) => DATA.guideDuas.find((d) => d.id === id) || null

/** Dərc sətrinin item-i: "rseries:<hicri il>:<faza>:<n>" */
const seriesKey = (st) => `rseries:${st.year}:${st.phase === 'before' ? 'b' : 'd'}${st.n}`

/** Hicri il üçün seriyanın bütün günləri (dry-run / test): [{ date, phase, n, item }] */
function seriesPlan(hijriYear) {
  const y = DATA.years.find((x) => x.y === Number(hijriYear))
  if (!y) return []
  const out = []
  const shift = (d, n) => new Date(dayMs(d) + n * DAY_MS).toISOString().slice(0, 10)
  for (let d = shift(y.s, -BEFORE_DAYS); d <= y.e; d = shift(d, 1)) {
    const st = seriesDay(d)
    if (st) out.push({ date: d, ...st })
  }
  return out
}

/** Seriyada işlənən bütün elementlər (test / content-review üçün) */
const allItems = () => [...Object.values(BEFORE), ...DAYS, ...RESERVE].filter(Boolean)

module.exports = { seriesDay, candidateFor, titleFor, guideDua, seriesKey, seriesPlan, allItems, itemKey, trimAyahText, BEFORE, DAYS, RESERVE, AYAH_TRIM, DATE_NOTE, BEFORE_DAYS, DATA }
