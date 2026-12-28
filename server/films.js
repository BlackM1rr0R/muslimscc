'use strict'
// ═══════════════════════════════════════════════════════════════════════
// Animasiyalı filmlər (scripts/film) — sosial şəbəkələrin YEGANƏ məzmunu (sahibin qərarı, 2026-12-26: "əvvəlkiləri yox").
// Film öz günündə (day, Asia/Baku) bir dəfə paylaşılır: .github/workflows/film.yml hazır MP4-ü "films" buraxılışından götürüb
// ci-gate.sh "ig-reel" ilə <gün>-reel.mp4 kimi yazır; Instagram və YouTube avtomatik, TikTok — panelin "Əl ilə paylaş" bölməsi.
// Köhnə gündəlik postlara qayıtmaq: api.env-də və repo dəyişənlərində SOCIAL_FILMS_ONLY=0.
// Caption-dakı ayə tərcüməsi və təfsir cümləsi filmin öz mətnidir (test: tests/unit/films-social.test.js).
// ═══════════════════════════════════════════════════════════════════════
const FILMS = [
  {
    id: 'badr', day: '2026-12-26', ref: '3:123', asset: 'badr-short-en.mp4', coverMs: 34000,
    title: 'The Battle of Badr',
    verse: 'And already had Allah given you victory at [the battle of] Badr while you were few in number. Then fear Allah; perhaps you will be grateful.',
    tafsir: 'This Ayah reminds them that victory is only from Allah, not because of a large army and adequate supplies.',
    link: '/en/seerah', tags: ['#Islam', '#Quran', '#Seerah', '#Badr', '#IslamicHistory'],
  },
]
const DAY_RE = /^20\d\d-\d\d-\d\d$/

const isOn = (env = {}) => env.SOCIAL_FILMS_ONLY === '1'
const byRef = (ref) => FILMS.find((f) => f.ref === ref) || null
const forDay = (day) => FILMS.find((f) => f.day === day) || null
/** Bu günə qədər çıxmış filmlər, yenidən köhnəyə. */
const until = (day) => (DAY_RE.test(String(day || '')) ? FILMS.filter((f) => f.day <= day).sort((a, b) => (a.day < b.day ? 1 : -1)) : [])

function caption(film, origin = 'https://muslims.cc') {
  return [
    `${film.title} — Quran ${film.ref}`,
    `“${film.verse}”`,
    `“${film.tafsir}”\n— ${film.tafsirRef || `Tafsir Ibn Kathir (Abridged), ${film.ref}`}`,
    'Translation: Saheeh International\nRecitation: Mishary Rashid Alafasy\nNarration: synthetic voice',
    `Read more: ${origin}${film.link}`,
    (film.tags || DAILY_TAGS).join(' '),
  ].join('\n\n')
}

// ═══════════════════════════════════════════════════════════════════════
// Günlük 3-film NÖVBƏSİ (server/film-queue.js) — HİBRİD rejim (SOCIAL_DAILY_FILMS=1): köhnə Stories ilə YANAŞI
// hər gün 3 ayə-filmi paylaşılır. film-render.yml filmi + yan-faylı (<gün>-<id>.json, scripts/film render anında
// nəşrlə yoxlanmış mətnlə) "films" buraxılışına qoyur; film.yml ci-gate "film"/"film-meta" ilə serverə
// <gün>-film-<id>.{mp4,json} kimi yazır. Caption YALNIZ yan-fayldakı yoxlanmış mətndən qurulur (burada şəbəkə/AI yoxdur).
// Köhnə tək-film yolu (forDay/until/byRef, <gün>-reel.mp4) toxunulmadan qalır (geriyə uyğunluq).
// ═══════════════════════════════════════════════════════════════════════
const QUEUE = require('./film-queue')
const DAILY_TAGS = ['#Islam', '#Quran', '#Ayah', '#QuranRecitation', '#IslamicReminder']
const FILM_ID_RE = /^[a-z][a-z0-9-]{1,23}$/
const REF_RE = /^\d{1,3}:\d{1,3}(?:-\d{1,3})?$/
const refOf = (f) => `${f.s}:${f.ayahs[0]}${f.ayahs.length > 1 ? '-' + f.ayahs[f.ayahs.length - 1] : ''}`

/** Serverdə film faylının adı (asset deyil — ci-gate bu adla yazır). */
const dailyFileBase = (day, id) => `${day}-film-${id}`
/** Bu günün 3 filmi (növbədən) — { id, slot, ref, link }; paylaşım slotu = sıra. */
const dailyForDay = (day) => QUEUE.forDay(day).map((f, i) => ({ id: f.id, slot: i, ref: refOf(f), link: f.link }))

/**
 * Yan-fayl (sidecar) → yoxlanmış film meta | null. Caption YALNIZ bundan qurulur; ci-gate "sadədir" (ölçü/sehr/yol),
 * yoxlama burada. Dini mətn sahələri (verse, tafsir) boş ola bilməz və hədləri var.
 */
function parseFilmMeta(raw) {
  let o
  try { o = typeof raw === 'string' || Buffer.isBuffer(raw) ? JSON.parse(String(raw)) : raw } catch { return null }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null
  const id = typeof o.id === 'string' && FILM_ID_RE.test(o.id) ? o.id : null
  const ref = typeof o.ref === 'string' && REF_RE.test(o.ref) ? o.ref : null
  const title = typeof o.title === 'string' ? o.title.replace(/\s+/g, ' ').trim() : ''
  const verse = typeof o.verse === 'string' ? o.verse.trim() : ''
  const tafsir = typeof o.tafsir === 'string' ? o.tafsir.trim() : Array.isArray(o.tafsir) ? o.tafsir.join(' ').trim() : ''
  const tafsirRef = typeof o.tafsirRef === 'string' ? o.tafsirRef.replace(/\s+/g, ' ').trim() : ''
  const link = typeof o.link === 'string' && /^\/[\x21-\x7e]{0,80}$/.test(o.link) ? o.link : null
  const audio = o.audio === 'alafasy' ? 'alafasy' : null
  const coverMs = Number.isSafeInteger(o.coverMs) && o.coverMs >= 0 && o.coverMs < 120000 ? o.coverMs : 0
  const tags = Array.isArray(o.tags) && o.tags.length && o.tags.length <= 8
    && o.tags.every((t) => typeof t === 'string' && /^#[0-9A-Za-z_\u0400-\u04ff\u0600-\u06ff]{1,40}$/.test(t)) ? o.tags.slice() : DAILY_TAGS.slice()
  if (!id || !ref || !title || !verse || !tafsir || !link || !audio) return null
  if (title.length > 200 || verse.length > 1500 || tafsir.length > 1500 || tafsirRef.length > 200) return null
  return { id, ref, title, verse, tafsir, tafsirRef: tafsirRef || `Tafsir Ibn Kathir (Abridged), ${ref}`, link, tags, coverMs, audio }
}

module.exports = { FILMS, isOn, byRef, forDay, until, caption, QUEUE, dailyForDay, dailyFileBase, parseFilmMeta, DAILY_TAGS }
