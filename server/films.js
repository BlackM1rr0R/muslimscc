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
  if (film.quran) return [`${film.title} — Quran ${film.ref}`, `“${film.verse}”`, 'Translation: Saheeh International\nRecitation: Mishary Rashid Alafasy', `Read more: ${origin}${film.link}`, (film.tags || DAILY_TAGS).join(' ')].join('\n\n')
  return [
    `${film.title} — Quran ${film.ref}`,
    `“${film.verse}”`,
    `“${film.tafsir}”\n— ${film.tafsirRef || `Tafsir Ibn Kathir (Abridged), ${film.ref}`}`,
    'Translation: Saheeh International\nRecitation: Mishary Rashid Alafasy\nNarration: synthetic voice',
    `Read more: ${origin}${film.link}`,
    (film.tags || DAILY_TAGS).join(' '),
  ].join('\n\n')
}

/**
 * Günlük film (yan-fayl meta) caption-u şəbəkə üçün axtarışa uyğun (server/social-seo.js: açar sözlü ilk sətir, mövzu
 * heşteqləri sonda, sayt keçidi). Qurula bilməsə — köhnə caption (geriyə uyğun).
 */
function socialCaption(meta, origin = 'https://muslims.cc', net = 'instagram') {
  let s = null
  try { s = require('./social-seo').caption(meta, origin, net) } catch { s = null }
  return s || caption(meta, origin)
}

/** Qısa caption (ayə / təfsir mətnsiz) — uzun mətni qəbul etməyən şəbəkələr üçün (server/socialMirror.js). */
function shortCaption(meta, origin = 'https://muslims.cc') {
  let s = null
  try { s = require('./social-seo').shortCaption(meta, origin) } catch { s = null }
  return s || [`${meta.title} — Quran ${meta.ref}`, `Recitation: Mishary Rashid Alafasy${meta.quran ? '' : '\nNarration: synthetic voice'}`, `Read more: ${origin}${meta.link}`, (meta.tags || DAILY_TAGS).join(' ')].join('\n\n')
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
// Altyazı cues (istəyə bağlı, scripts/film/films.mjs filmCues): ekrandakı sətirlərin ÖZÜ (tərcümə kartları + diktor parçaları)
// başlanğıc / son saniyələri ilə. Yararsızdırsa yalnız cues atılır (null) — film yenə paylaşılır, sadəcə altyazı yüklənmir.
const CUES_MAX = 400, CUE_TEXT_MAX = 300
const CUE_BAD_RE = /[\u0000-\u001f\u007f<>]|-->/
function parseCues(v, maxS) {
  if (!Array.isArray(v) || v.length < 1 || v.length > CUES_MAX) return null
  const out = []
  let prev = 0
  for (const c of v) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return null
    const s = c.s, e = c.e
    const text = typeof c.text === 'string' ? c.text.replace(/\s+/g, ' ').trim() : ''
    if (!Number.isFinite(s) || !Number.isFinite(e) || s < 0 || e <= s || s < prev || e > maxS) return null
    if (!text || text.length > CUE_TEXT_MAX || CUE_BAD_RE.test(text)) return null
    out.push({ s: Math.round(s * 1000) / 1000, e: Math.round(e * 1000) / 1000, text })
    prev = s
  }
  return out
}
const SHORT_MAX_S = 180   // Shorts ≤ 3 dəq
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
  const quran = o.quran === true   // yalnız Quran filmi (server/quran-queue.js): təfsir / diktor YOXDUR
  if (!id || !ref || !title || !verse || (!tafsir && !quran) || !link || !audio) return null
  if (title.length > 200 || verse.length > 1500 || tafsir.length > 1500 || tafsirRef.length > 200) return null
  const cues = o.cues == null ? null : parseCues(o.cues, SHORT_MAX_S)
  // Ramazan seriyası (server/ramadanSeries.js): günün nömrəsi — başlıq / caption-da "Ramadan Day N"
  const series = Number.isInteger(o.series) && o.series >= 1 && o.series <= 30 ? o.series : null
  if (quran) return { id, ref, title, verse, link, tags: DAILY_TAGS.slice(), coverMs, audio, cues, quran: true, full: o.full === true, ...(series ? { series } : {}) }
  return { id, ref, title, verse, tafsir, tafsirRef: tafsirRef || `Tafsir Ibn Kathir (Abridged), ${ref}`, link, tags, coverMs, audio, cues, ...(series ? { series } : {}) }
}

// ═══════════════════════════════════════════════════════════════════════
// GÜNLÜK UZUN FİLM (YouTube, 16:9, 2–3+ dəq) — server/longfilm-queue.js, SOCIAL_DAILY_LONGFILM=1.
// longfilm-render.yml filmi + yan-faylı (<gün>-long-<id>.json — render anında nəşrlə yoxlanmış mətn) "films"
// buraxılışına qoyur; longfilm.yml ci-gate "longfilm"/"longfilm-meta" ilə serverə <gün>-long-<id>.{mp4,json} yazır.
// YouTube təsviri YALNIZ yan-fayldakı yoxlanmış mətndən qurulur (burada şəbəkə / AI yoxdur).
// ═══════════════════════════════════════════════════════════════════════
const LONG = require('./longfilm-queue')
const LONG_TAGS = ['#Islam', '#Quran', '#IslamicHistory', '#Tafsir', '#Hadith']
const longFileBase = (day, id) => `${day}-long-${id}`
/** Bu günün uzun filmi (növbədən) — { id, ref, title, link } | null */
const longForDay = (day) => { const e = LONG.forDay(day); return e ? { id: e.id, type: e.kind, ref: refOf(e.items[0]), title: e.title, link: e.link } : null }

const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '').slice(0, max + 1)
// Fəsil (chapter) adı: render planının SABİT ingiliscə sözləri + istinad ("Recitation — Quran 3:121-126",
// "Hadith — Sahih al-Bukhari 3957") — sadə mətn, ≤ 60 simvol, dini mətn YOX.
const CHAPTER_LABEL_RE = /^[A-Za-z0-9][A-Za-z0-9 :.,'()&\u2014-]{0,59}$/
const CHAPTERS_MAX = 20, CHAPTER_MIN_GAP_S = 10
/** chapters: [{ t, label }] → yoxlanmış massiv | null (yararsızdırsa fəsillər sadəcə atılır — video yenə gedir). */
function parseChapters(v, durationS) {
  if (!Array.isArray(v) || v.length < 1 || v.length > CHAPTERS_MAX) return null
  const out = []
  for (const c of v) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return null
    const t = c.t, label = typeof c.label === 'string' ? c.label.replace(/\s+/g, ' ').trim() : ''
    if (!Number.isFinite(t) || t < 0 || !CHAPTER_LABEL_RE.test(label)) return null
    const ts = Math.floor(t)
    if (out.length === 0 ? ts !== 0 : ts - out[out.length - 1].t < CHAPTER_MIN_GAP_S) return null
    if (ts > durationS - CHAPTER_MIN_GAP_S && out.length) return null
    out.push({ t: ts, label })
  }
  return out
}
const clock = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}` }
/** YouTube fəsil siyahısı ("0:00 Introduction" sətirləri) | null. YouTube qaydası: ≥ 3 fəsil, ilki 0:00, hər biri ≥ 10 s. */
function chapterLines(m) {
  const ch = m && Array.isArray(m.chapters) ? m.chapters : null
  if (!ch || ch.length < 3 || ch[0].t !== 0) return null
  return ch.map((c) => `${clock(c.t)} ${c.label}`).join('\n')
}
/**
 * Uzun film yan-faylı → yoxlanmış meta | null. Sərt: hər elementin tərcüməsi və təfsiri boş ola bilməz, hədlər var;
 * hekayə (story) — 1 element, kolleksiya (collection) — 2–8 element.
 */
function parseLongMeta(raw) {
  let o
  try { o = typeof raw === 'string' || Buffer.isBuffer(raw) ? JSON.parse(String(raw)) : raw } catch { return null }
  if (!o || typeof o !== 'object' || Array.isArray(o) || o.kind !== 'long') return null
  const quran = o.quran === true && o.type === 'surah'   // tam surə: tilavət + tərcümə, təfsir yoxdur
  const type = quran ? 'surah' : o.type === 'collection' ? 'collection' : o.type === 'story' ? 'story' : null
  const id = typeof o.id === 'string' && FILM_ID_RE.test(o.id) ? o.id : null
  const title = str(o.title, 100), hadith = str(o.hadith, 3000), hadithRef = str(o.hadithRef, 80)
  const link = typeof o.link === 'string' && /^\/[\x21-\x7e]{0,80}$/.test(o.link) ? o.link : null
  const durationS = Number(o.durationS)
  if (!type || !id || !title || title.length > 100 || /[<>]/.test(title) || !link || o.audio !== 'alafasy') return null
  if (hadith.length > 3000 || hadithRef.length > 80 || Boolean(hadith) !== Boolean(hadithRef)) return null
  if (!Number.isFinite(durationS) || durationS < 60 || durationS > 1200) return null
  if (!Array.isArray(o.items) || o.items.length < 1 || o.items.length > 8 || ((type === 'story' || quran) && o.items.length !== 1) || (type === 'collection' && o.items.length < 2)) return null
  const items = []
  for (const it of o.items) {
    if (!it || typeof it !== 'object') return null
    const ref = typeof it.ref === 'string' && REF_RE.test(it.ref) ? it.ref : null
    if (quran) {
      const verse = str(it.verse, 12000)
      if (!ref || !verse || verse.length > 12000) return null
      items.push({ ref, verse }); continue
    }
    const verse = str(it.verse, 3000), tafsir = str(it.tafsir, 4000), tafsirRef = str(it.tafsirRef, 120)
    if (!ref || !verse || !tafsir || !tafsirRef || verse.length > 3000 || tafsir.length > 4000 || tafsirRef.length > 120) return null
    items.push({ ref, verse, tafsir, tafsirRef })
  }
  if (items.reduce((n, x) => n + x.verse.length + (x.tafsir || '').length, 0) > 12000) return null
  const chapters = o.chapters == null ? null : parseChapters(o.chapters, durationS)
  const cues = o.cues == null ? null : parseCues(o.cues, durationS + 1)
  if (quran) return { kind: 'long', type, id, title, items, hadith: null, hadithRef: null, link, durationS: Math.round(durationS), audio: 'alafasy', tags: ['#Quran', '#QuranRecitation', '#Islam'], chapters, cues, quran: true, full: o.full === true }
  return { kind: 'long', type, id, title, items, hadith: hadith || null, hadithRef: hadithRef || null, link, durationS: Math.round(durationS), audio: 'alafasy', tags: LONG_TAGS.slice(), chapters, cues }
}
/**
 * YouTube təsviri variantları (ən doludan ən qısaya; youtube.js ≤ 5000 baytlıq ilkini seçir). Dini mətn KƏSİLMİR:
 * sığmırsa əvvəl hədisin, sonra təfsirlərin mətni BÜTÖV çıxarılır (istinad qalır; mətn videodadır), sonra tərcümələr.
 */
function longDescriptions(m, origin = 'https://muslims.cc') {
  if (m.quran) return [1, 0].map((v) => [m.title, v ? `“${m.items[0].verse}”\n— Quran ${m.items[0].ref} (Saheeh International)` : `Quran ${m.items[0].ref}`, 'Recitation: Mishary Rashid Alafasy\nTranslation: Saheeh International', `Read more: ${origin}${m.link}`, m.tags.join(' ')].join('\n\n'))
  const verse = (full) => m.items.map((it) => (full ? `“${it.verse}”\n— Quran ${it.ref} (Saheeh International)` : `Quran ${it.ref}`)).join('\n\n')
  const taf = (full) => (full ? m.items.map((it) => `“${it.tafsir}”\n— ${it.tafsirRef}`).join('\n\n') : `Tafsir: ${[...new Set(m.items.map((it) => it.tafsirRef))].join('; ')}`)
  const had = (full) => (m.hadith ? (full ? `“${m.hadith}”\n— ${m.hadithRef}` : `Hadith: ${m.hadithRef}`) : null)
  const tail = ['Recitation: Mishary Rashid Alafasy\nTranslation: Saheeh International\nNarration: synthetic voice', `Read more: ${origin}${m.link}`, m.tags.join(' ')]
  return [[1, 1, 1], [1, 1, 0], [1, 0, 0], [0, 0, 0]].map(([v, t, h]) => [m.title, verse(v), taf(t), had(h), ...tail].filter(Boolean).join('\n\n'))
}

module.exports = { FILMS, isOn, byRef, forDay, until, caption, socialCaption, shortCaption, QUEUE, dailyForDay, dailyFileBase, parseFilmMeta, DAILY_TAGS, LONG, LONG_TAGS, longFileBase, longForDay, parseLongMeta, longDescriptions, parseChapters, chapterLines, parseCues, CUES_MAX, CUE_TEXT_MAX }
