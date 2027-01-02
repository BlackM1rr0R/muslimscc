'use strict'
// ═══════════════════════════════════════════════════════════════════════
// Günlük ayə-film NÖVBƏSİ — content-reviewer sözbəsöz yoxladı, sahib təsdiqlədi (2026-12-28).
// Hər gün 3 film (Asia/Baku) deterministik rotasiya ilə seçilir. scripts/film ilə render olunur
// (film-render.yml), MP4-lər "films" buraxılışına qoyulur, ci-gate "ig-reel" serverə yazır,
// server/instagram.js + youtube.js + tiktok.js paylaşır.
//
// MƏTN QAYDALARI (sahib, qəti): heç bir AI/yeni dini mətn yoxdur. Hər film üçün mətn render anında
// (scripts/film/render.mjs) nəşrlə sözbəsöz yoxlanır:
//   • Ərəbcə — seo-data/quran (Uthmani), yerli.
//   • Tərcümə — Saheeh International (api.alquran.cloud en.sahih), hər ayə ayrıca.
//   • Təfsir — Ibn Kathir (Abridged) 169 (api.quran.com), aşağıdakı `lines` SÖZBƏSÖZ substring olmalıdır.
//   • Tilavət — Alafasy (api.quran.com recitations/7 segments; audio verses.quran.com/Alafasy).
// Təfsir cümlələri content-reviewer tərəfindən əl ilə seçilib və api.quran.com/tafsirs/169 ilə
// hər biri dəqiq (exact substring) təsdiqlənib. Dəyişməyin — hər dəyişiklik content-reviewer-dən keçməlidir.
// ═══════════════════════════════════════════════════════════════════════
const tafsirApi = (s, a) => `https://api.quran.com/api/v4/tafsirs/169/by_ayah/${s}:${a}`

// id | surə | ayələr | mövzu (scripts/film/ayah-film.js THEMES) | sözbəsöz Ibn Kathir cümlələri
const mk = (id, s, ayahs, theme, lines) => {
  const range = `${s}:${ayahs[0]}${ayahs.length > 1 ? '-' + ayahs[ayahs.length - 1] : ''}`
  return {
    id, s, ayahs, theme, link: `/en/quran/${s}`,
    tafsir: { ref: `Tafsir Ibn Kathir (Abridged), ${range} · excerpts`, api: tafsirApi(s, ayahs[0]), lines },
  }
}

const QUEUE = [
  mk('q94-5', 94, [5, 6], 'dawn', ['Allah informs that with difficulty there is ease, and then He reaffirms this information (by repeating it)']),
  mk('q2-152', 2, [152], 'garden', ['In this Ayah, Allah commands that He be thanked and appreciated, and promises even more rewards for thanking Him.']),
  mk('q2-153', 2, [153], 'desert', ['Allah has stated that the best tools to help ease the effects of the afflictions are patience and prayer.']),
  mk('q33-41', 33, [41, 42], 'dawn', ['Allah commands His believing servants to remember their Lord much, Who has bestowed upon them all kinds of blessings and favors, because this will bring them a great reward and a wonderful destiny.']),
  mk('q67-15', 67, [15], 'mountains', ['Thus, striving by using the means (to attain something) does not negate the necessity of depending upon Allah (At-Tawakkul).']),
  mk('q42-19', 42, [19], 'sea', ['Here Allah speaks of His kindness towards His creation, in that He provides for every last one of them and does not forget anyone.']),
  mk('q88-17', 88, [17, 18], 'cosmos', ['Allah commands His servants to look at His creations that prove His power and greatness.']),
  mk('q9-51', 9, [51], 'mountains', ['Verily, He is sufficient for us and what an excellent guardian.']),
  mk('q29-60', 29, [60], 'sea', ['He sends provision to every creature in the appropriate manner, even the ants in the depths of the earth, the birds in the air and the fish in the sea.']),
  mk('q30-50', 30, [50], 'water', ["Thus Allah draws attention to the revival of people's bodies after they have died and disintegrated into nothing."]),
  mk('q16-18', 16, [18], 'garden', ['If He were to ask you to thank Him for all of His blessings, you would not be able to do so, and if He were to command you to do so, you would be incapable of it.']),
  mk('q16-97', 16, [97], 'garden', ['The good life includes feeling tranquillity in all aspects of life.']),
  mk('q17-44', 17, [44], 'cosmos', ['In everything there is a sign of Allah indicating that He is One.']),
  mk('q16-78', 16, [78], 'dawn', ['Allah has created these faculties in man to enable him to worship his Lord, so he uses all these organs, abilities and strengths to obey his Master.']),
  mk('q39-53', 39, [53], 'water', ['This Ayah is a call to all sinners, be they disbelievers or others, to repent and turn to Allah.']),
]

const DAY_RE = /^20\d\d-\d\d-\d\d$/
// Şaquli xəritə Shorts (server/shortmap-queue.js) — günün 3 slotundan 2-si. Eyni sidecar / fayl adı (<gün>-film-<id>),
// ona görə server paylaşımı (instagram.js / youtube.js / tiktok.js) dəyişmir.
const MAPS = require('./shortmap-queue')
// Ramazan seriyası (server/ramadanSeries.js): Ramazan günlərində 1-ci slot seriya filmidir, 2-ci / 3-cü slot xəritə olaraq qalır.
// Seriya ilə eyni id-li köhnə elementlərin (q94-5, q2-153, …) mətni eynidir (tests/unit/ramadan-series.test.js yoxlayır).
const SERIES = require('./ramadanSeries')
// Yalnız Quran filmləri (server/quran-queue.js) — QURAN_FROM günündən bütün slotlar; köhnə növbə keçmiş günlər üçün qalır
const QURAN = require('./quran-queue')
const byId = (id) => QURAN.shortById(id) || QUEUE.find((f) => f.id === id) || SERIES.byId(id) || (MAPS.byId(id) ? MAPS.queueItem(MAPS.byId(id)) : null)

/**
 * Deterministik gün rotasiyası (UTC günü): [xəritə, ayə, xəritə].
 *  • xəritə kəsikləri: hər gün sıradakı növbəti 2-si (k = gün×2, gün×2+1) → hamısı təkrardan əvvəl bir dəfə çıxır;
 *  • 3D ayə filmi: hər gün növbəti 1-i (15 gündə hamısı).
 * Rotasiyada xəritə kəsiyi yoxdursa (hamısı hold) — köhnə davranış: 3 ayə filmi.
 */
// 3D ayə Short-ları (QUEUE) — sahib daha real görünüş istədi (2026-12-30); hazır olana qədər rotasiyada deyil (byId işləyir).
const AYAH_SHORTS = false
/** Ramazan gününün seriya filmi (Quran rejimi): seriyanın öz ayəsi, yalnız tilavət. 17-ci gün xəritə idi → 2:45 (yoxlanmış ayə) */
function seriesShort(day, years) {
  const n = SERIES.dayOf(day, years), d = n && SERIES.DAYS.find((x) => x.day === n)
  if (!d) return null
  const ref = d.id ? `${d.s}:${d.ayahs[0]}${d.ayahs.length > 1 ? '-' + d.ayahs[d.ayahs.length - 1] : ''}` : '2:45'
  return QURAN.shortByRef(ref)
}
/** Film həmin günün Ramazan seriyası filmidirsə — günün nömrəsi | null */
const seriesDay = (day, id, years) => { const f = QURAN.isOn(day) ? seriesShort(day, years) : null; return f && f.id === id ? SERIES.dayOf(day, years) : null }
function forDay(day, years) {
  if (!DAY_RE.test(String(day || ''))) return []
  if (QURAN.isOn(day)) {
    const f = seriesShort(day, years)
    return f ? [f, ...QURAN.shortsForDay(day, [f.s]).slice(0, 2)] : QURAN.shortsForDay(day)
  }
  const base = rotation(day), first = byId(SERIES.idFor(day, years))
  if (!first) return base
  // 2-ci / 3-cü slot həmin günün adi rotasiyasındakı ilə eynidir; seriya filmi ilə toqquşan (eyni id / hekayə) əvəzlənir
  const clash = (f) => f.id === first.id || (first.story && f.story === first.story)
  const rest = [base[1], base[2], base[0]].filter((f) => f && !clash(f))
  return [first, ...rest.slice(0, 2)]
}
function rotation(day) {
  const epoch = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000)
  const mod = (a, n) => ((a % n) + n) % n
  const maps = MAPS.live(day).map(MAPS.queueItem).filter(Boolean)
  if (!maps.length) { const n = QUEUE.length, i0 = mod(epoch * 3, n); return [0, 1, 2].map((k) => QUEUE[(i0 + k) % n]) }
  if (AYAH_SHORTS) { const m = (k) => maps[mod(epoch * 2 + k, maps.length)]; return [m(0), QUEUE[mod(epoch, QUEUE.length)], m(1)] }
  // Sahib (2026-12-30): xəritə Short-ları "super" — hər gün 3 xəritə; ardıcıl üçlük (3 ilə n qarşılıqlı sadədirsə hamısı təkrardan əvvəl çıxır),
  // eyni günün iki filmi eyni hekayədən olmasın
  const out = [], used = new Set()
  for (let k = 0; out.length < 3 && k < maps.length; k++) {
    const c = maps[mod(epoch * 3 + k, maps.length)]
    if (used.has(c.story || c.id)) continue
    used.add(c.story || c.id); out.push(c)
  }
  return out
}

module.exports = { QUEUE, SERIES, QURAN, forDay, byId, seriesDay, tafsirApi }
