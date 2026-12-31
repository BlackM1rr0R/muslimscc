'use strict'
// ═══════════════════════════════════════════════════════════════════════
// YouTube axtarış / tövsiyə görünməsi (SEO): avtomatik yükləmələrin başlığı, təsviri, etiketləri (tags), lokallaşdırılmış
// başlıqlar və ingiliscə altyazı (SRT). Bütün ŞABLONLAR BURADADIR (tests/unit/server-youtube-seo.test.js uzunluqları yoxlayır).
//
// MƏTN QAYDASI (sahib, qəti): heç bir AI / tərcümə olunmuş dini mətn yoxdur. Burada yalnız:
//   • yan-fayldakı yoxlanmış mətn (ayə tərcüməsi, təfsir, hədis — sözbəsöz, server/films.js parse* yoxlayır);
//   • SABİT ingiliscə şablon sözləri (dini iddia deyil): "Animated Map", "Quran", "Tafsir Ibn Kathir", "Recitation: …";
//   • surə adları (Quran.com transliterasiyası — src/data/mushafIndex.js ilə eyni) və istinadlar;
//   • hadisə adları — src/data/seerah.js-dən SÖZBƏSÖZ (test bərabərliyi yoxlayır) və növbə başlıqları (shortmap / longfilm queue).
// Lokallaşdırılmış başlıq = YALNIZ hadisə adı (seerah.js az/ru/ar/tr) + " | Quran s:a" — başqa söz tərcümə olunmur.
// Server imicində src/ yoxdur (Dockerfile yalnız server/*.js) — ona görə adlar burada surətdir.
// ═══════════════════════════════════════════════════════════════════════
const SHORTMAP = require('./shortmap-queue')
const LONGQ = require('./longfilm-queue')

const TITLE_MAX = 100
const DESC_MAX_BYTES = 5000
const TAGS_MAX = 500
const HOOK_TARGET = 150
const LOCALES = ['az', 'ru', 'ar', 'tr']

// Surə adları (latın) — src/data/mushafIndex.js SURAH_TABLE[i][5] (Quran.com API) ilə eyni (test yoxlayır)
const SURAHS = ["Al-Fatihah", "Al-Baqarah", "Ali 'Imran", 'An-Nisa', "Al-Ma'idah", "Al-An'am", "Al-A'raf", 'Al-Anfal', 'At-Tawbah', 'Yunus', 'Hud', 'Yusuf', "Ar-Ra'd", 'Ibrahim', 'Al-Hijr', 'An-Nahl', 'Al-Isra', 'Al-Kahf', 'Maryam', 'Taha', 'Al-Anbya', 'Al-Hajj', "Al-Mu'minun", 'An-Nur', 'Al-Furqan', "Ash-Shu'ara", 'An-Naml', 'Al-Qasas', "Al-'Ankabut", 'Ar-Rum', 'Luqman', 'As-Sajdah', 'Al-Ahzab', 'Saba', 'Fatir', 'Ya-Sin', 'As-Saffat', 'Sad', 'Az-Zumar', 'Ghafir', 'Fussilat', 'Ash-Shuraa', 'Az-Zukhruf', 'Ad-Dukhan', 'Al-Jathiyah', 'Al-Ahqaf', 'Muhammad', 'Al-Fath', 'Al-Hujurat', 'Qaf', 'Adh-Dhariyat', 'At-Tur', 'An-Najm', 'Al-Qamar', 'Ar-Rahman', "Al-Waqi'ah", 'Al-Hadid', 'Al-Mujadila', 'Al-Hashr', 'Al-Mumtahanah', 'As-Saf', "Al-Jumu'ah", 'Al-Munafiqun', 'At-Taghabun', 'At-Talaq', 'At-Tahrim', 'Al-Mulk', 'Al-Qalam', 'Al-Haqqah', "Al-Ma'arij", 'Nuh', 'Al-Jinn', 'Al-Muzzammil', 'Al-Muddaththir', 'Al-Qiyamah', 'Al-Insan', 'Al-Mursalat', 'An-Naba', "An-Nazi'at", "'Abasa", 'At-Takwir', 'Al-Infitar', 'Al-Mutaffifin', 'Al-Inshiqaq', 'Al-Buruj', 'At-Tariq', "Al-A'la", 'Al-Ghashiyah', 'Al-Fajr', 'Al-Balad', 'Ash-Shams', 'Al-Layl', 'Ad-Duhaa', 'Ash-Sharh', 'At-Tin', "Al-'Alaq", 'Al-Qadr', 'Al-Bayyinah', 'Az-Zalzalah', "Al-'Adiyat", "Al-Qari'ah", 'At-Takathur', "Al-'Asr", 'Al-Humazah', 'Al-Fil', 'Quraysh', "Al-Ma'un", 'Al-Kawthar', 'Al-Kafirun', 'An-Nasr', 'Al-Masad', 'Al-Ikhlas', 'Al-Falaq', 'An-Nas']
const surahName = (s) => (Number.isInteger(s) && s >= 1 && s <= 114 ? SURAHS[s - 1] : null)
/** "Ali 'Imran" → "AliImran" (heşteq / etiket üçün) */
const compact = (s) => String(s || '').replace(/[^A-Za-z0-9]/g, '')

// Siyər hadisələri — src/data/seerah.js SEERAH_BY_ID[id] (title, h, approx, differ) və SEERAH_PLACES[place|also].name.en ilə EYNİ (test)
const EVENTS = {
  badr: { h: 2, approx: false, differ: false, places: ['Badr'], title: { az: 'Bədr döyüşü', en: 'The Battle of Badr', ru: 'Битва при Бадре', ar: 'غزوة بدر', tr: 'Bedir Savaşı' } },
  uhud: { h: 3, approx: false, differ: false, places: ['Uhud'], title: { az: 'Uhud döyüşü', en: 'The Battle of Uhud', ru: 'Битва при Ухуде', ar: 'غزوة أحد', tr: 'Uhud Savaşı' } },
  khandaq: { h: 5, approx: false, differ: true, places: ['The Trench'], title: { az: 'Xəndək (Əhzab) döyüşü', en: 'The Battle of the Trench (al-Ahzab)', ru: 'Битва у рва (аль-Ахзаб)', ar: 'غزوة الخندق (الأحزاب)', tr: 'Hendek (Ahzâb) Savaşı' } },
  hijrah: { h: 1, approx: false, differ: false, places: ['Cave of Thawr', 'Makkah', 'Quba', 'Madinah'], title: { az: 'Hicrət', en: 'The Hijrah', ru: 'Хиджра', ar: 'الهجرة', tr: 'Hicret' } },
  hudaybiyyah: { h: 6, approx: false, differ: false, places: ['Hudaybiyyah'], title: { az: 'Hüdeybiyyə sülhü', en: 'The Treaty of Hudaybiyyah', ru: 'Худайбийский мир', ar: 'صلح الحديبية', tr: 'Hudeybiye Barışı' } },
  hunayn: { h: 8, approx: false, differ: false, places: ['Hunayn'], title: { az: 'Hüneyn döyüşü', en: 'The Battle of Hunayn', ru: 'Битва при Хунайне', ar: 'غزوة حنين', tr: 'Huneyn Savaşı' } },
  tabuk: { h: 9, approx: false, differ: false, places: ['Tabuk'], title: { az: 'Təbük yürüşü', en: 'The expedition to Tabuk', ru: 'Поход на Табук', ar: 'غزوة تبوك', tr: 'Tebük Seferi' } },
  isra: { h: -1, approx: true, differ: true, places: ['Makkah', 'al-Masjid al-Aqsa'], title: { az: 'İsra və Merac', en: 'Al-Isra and al-Mi‘raj', ru: 'Исра и Мирадж', ar: 'الإسراء والمعراج', tr: 'İsrâ ve Mi‘rac' } },
  qibla: { h: 2, approx: true, differ: false, places: ['Madinah'], title: { az: 'Qiblənin dəyişməsi', en: 'Change of the qibla', ru: 'Смена киблы', ar: 'تحويل القبلة', tr: 'Kıblenin değişmesi' } },
  conquest: { h: 8, approx: false, differ: false, places: ['Makkah'], title: { az: 'Məkkənin fəthi', en: 'The conquest of Makkah', ru: 'Завоевание Мекки', ar: 'فتح مكة', tr: 'Mekke’nin fethi' } },
}
// Hekayə (server/longfilm-queue.js id) → siyər hadisəsi. YALNIZ əmin olunanlar (başlıq / təfsir sətirləri hadisəni adı ilə deyir).
// Musa (26:61), Rum (30:2), Nuh (11:44), Bənu Nədir (59:2) — siyər hadisəsi yoxdur → lokallaşdırma da yoxdur.
const STORY_EVENT = {
  'l8-5': 'badr', 'l8-42': 'badr', 'l3-123': 'badr', 'l8-9': 'badr',
  'l3-121': 'uhud', 'l3-152': 'uhud',
  'l33-9': 'khandaq',
  'l9-40': 'hijrah',
  'l48-25': 'hudaybiyyah', 'l48-24': 'hudaybiyyah',
  'l9-25': 'hunayn',
  'l9-117': 'tabuk', 'l9-118': 'tabuk',
  'l17-1': 'isra',
  'l2-144': 'qibla',
  'l110-1': 'conquest',
}

const REF_RE = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/
const refParts = (ref) => { const m = REF_RE.exec(String(ref || '')); return m ? { s: Number(m[1]), a: Number(m[2]), b: m[3] ? Number(m[3]) : Number(m[2]) } : null }
const ayahCount = (refs) => refs.reduce((n, r) => { const p = refParts(r); return n + (p ? Math.max(1, p.b - p.a + 1) : 0) }, 0)
/** Növbə başlığının adı: "The Day of Badr — Quran 3:123-126" → "The Day of Badr" */
const headOf = (t) => String(t || '').split(' — ')[0].replace(/\s+/g, ' ').trim()
const lowerThe = (s) => s.replace(/^The /, 'the ')
const clean = (s) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim()

/**
 * Yan-fayl meta → təsnif: { type: 'map' | 'ayah' | 'story' | 'collection', name, ref, refs, surah, s, a, story, eventId, event }
 *  • 'map'  — şaquli xəritə Short-u (id s-…, server/shortmap-queue.js); ad — kəsiyin növbə başlığı
 *  • 'ayah' — 3D ayə Short-u (köhnə / film-queue.js)
 *  • 'story' / 'collection' — uzun film (FILMS.parseLongMeta)
 */
function classify(meta) {
  if (!meta || typeof meta !== 'object') return null
  if (meta.kind === 'long') {
    const refs = meta.items.map((it) => it.ref)
    const p = refParts(refs[0]); if (!p) return null
    const q = LONGQ.byId(meta.id)
    const story = meta.type === 'story' ? meta.id : null
    const eventId = story ? STORY_EVENT[story] || null : null
    return { type: meta.type, name: headOf(q ? q.title : meta.title), ref: refs[0], refs, s: p.s, a: p.a, surah: surahName(p.s), story, eventId, event: eventId ? EVENTS[eventId] : null }
  }
  const p = refParts(meta.ref); if (!p) return null
  const series = Number.isInteger(meta.series) ? { series: meta.series } : {}   // Ramazan seriyasının günü
  const cut = /^s-/.test(String(meta.id || '')) ? SHORTMAP.byId(meta.id) : null
  if (cut) {
    const eventId = STORY_EVENT[cut.story] || null
    return { type: 'map', name: headOf(cut.title), ref: meta.ref, refs: [meta.ref], s: p.s, a: p.a, surah: surahName(p.s), story: cut.story, eventId, event: eventId ? EVENTS[eventId] : null, ...series }
  }
  return { type: 'ayah', name: null, ref: meta.ref, refs: [meta.ref], s: p.s, a: p.a, surah: surahName(p.s), story: null, eventId: null, event: null, ...series }
}

// ── BAŞLIQ ŞABLONLARI (≤ 100 simvol, açar söz əvvəldə). Sığmırsa sondakı hissələr atılır. ──
const dayPart = (c) => (c.series ? [`Ramadan Day ${c.series}`] : [])
const TITLE_PARTS = {
  map: (c) => [c.name, `Quran ${c.ref}`, ...dayPart(c), c.event ? 'Animated Seerah Map' : 'Animated Map'],
  story: (c) => [`${c.name} Explained`, `Quran ${c.ref}`, 'Animated Map & Tafsir Ibn Kathir'],
  collection: (c) => { const n = ayahCount(c.refs); return [c.name, `${n} ${n === 1 ? 'Ayah' : 'Ayahs'} with Tafsir Ibn Kathir`] },
  ayah: (c) => [c.surah ? `Surah ${c.surah} ${c.ref}` : `Quran ${c.ref}`, ...dayPart(c), 'Quran Recitation & Translation'],
}
function fitTitle(parts) {
  const p = parts.map(clean).filter(Boolean)
  for (let n = p.length; n >= 1; n--) { const t = p.slice(0, n).join(' | '); if (t.length <= TITLE_MAX) return t }
  return null
}
const titleFor = (c) => (c && TITLE_PARTS[c.type] ? fitTitle(TITLE_PARTS[c.type](c)) : null)

/** Lokallaşdırılmış başlıqlar — YALNIZ hadisə adı (seerah.js) + " | Quran s:a". Xəritə yoxdursa → null. */
function localizedTitles(c) {
  if (!c || !c.event) return null
  const out = {}
  for (const l of LOCALES) {
    const t = clean(`${c.event.title[l]} | Quran ${c.ref}`)
    if (t && t.length <= TITLE_MAX) out[l] = t
  }
  return Object.keys(out).length ? out : null
}

// ── TƏSVİR ──
const yearOf = (ev) => (ev && ev.h > 0 && !ev.approx && !ev.differ ? ` (${ev.h} AH)` : '')
const joinList = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
/** Mənbə siyahısı (sabit sözlər + istinad): tərcümə, təfsir, hədis */
function sourcesOf(c, meta) {
  const out = ['the Saheeh International translation']
  const tafRefs = meta.kind === 'long' ? meta.items.map((it) => it.tafsirRef) : [meta.tafsirRef]
  if (tafRefs.some((r) => /Tafsir Ibn Kathir/.test(String(r || '')))) out.push('Tafsir Ibn Kathir')
  const had = meta.kind === 'long' ? meta.hadithRef : (/(Sahih (?:al-Bukhari|Muslim) \d{1,5})/.exec(String(meta.tafsirRef || '')) || [])[1]
  if (had && /^Sahih (al-Bukhari|Muslim) \d{1,5}$/.test(had)) out.push(had)
  return out
}
/** İlk ~150 simvol: faktiki "qarmaq" — şablon + adlar (dini iddia yoxdur). */
function hookFor(c, meta) {
  const src = joinList(sourcesOf(c, meta))
  const rec = 'recited by Mishary Rashid Alafasy'
  if (c.type === 'map' || c.type === 'story') {
    const what = c.event ? lowerThe(c.event.title.en) + yearOf(c.event) : lowerThe(c.name)
    return `Animated map of ${what} with Quran ${c.ref} ${rec}, ${src}.`
  }
  if (c.type === 'collection') {
    const n = ayahCount(c.refs)
    return `${c.name}: ${n} ${n === 1 ? 'ayah' : 'ayahs'} (Quran ${c.refs.join(', ')}) ${rec}, with ${src}.`
  }
  return `Quran ${c.ref}${c.surah ? ` (Surah ${c.surah})` : ''} ${rec}, with ${src}.`
}
function linksFor(c, origin, playlistUrl) {
  const o = String(origin || 'https://muslims.cc').replace(/\/+$/, '')
  const out = []
  if (c.event) out.push(`Seerah timeline and map: ${o}/en/seerah`)
  out.push(`Read Quran ${c.s}:${c.a} with translation and tafsir: ${o}/en/quran/${c.s}?a=${c.a}`)
  if (playlistUrl && /^https:\/\/www\.youtube\.com\/playlist\?list=[A-Za-z0-9_-]{10,64}$/.test(playlistUrl)) out.push(`More videos: ${playlistUrl}`)
  return out.join('\n')
}
/** 3–5 heşteq, təsvirin SONUNDA (YouTube ilk 3-ü başlığın üstündə göstərir). */
function hashtagsFor(c) {
  const sur = c.surah ? `#Surah${compact(c.surah)}` : null
  const list = {
    map: ['#Quran', '#Seerah', '#IslamicHistory', sur, '#Shorts'],
    story: ['#Quran', '#Seerah', '#IslamicHistory', sur, '#Tafsir'],
    collection: ['#Quran', '#Tafsir', '#QuranRecitation', '#IbnKathir'],
    ayah: ['#Quran', '#QuranRecitation', sur, '#Tafsir', '#Shorts'],
  }[c.type]
  if (!c.event && (c.type === 'map' || c.type === 'story')) list.splice(1, 1)       // siyər hadisəsi deyil (Musa, Rum…) → #Seerah yox
  if (c.series) list.splice(1, 0, '#Ramadan')
  return [...new Set(list.filter((t) => t && /^#[A-Za-z0-9]{2,40}$/.test(t)))].slice(0, 5)
}
const CREDITS = 'Recitation: Mishary Rashid Alafasy\nTranslation: Saheeh International\nNarration: synthetic voice'
const fits = (d) => Buffer.byteLength(d, 'utf8') <= DESC_MAX_BYTES && !/[<>]/.test(d)

/**
 * Təsvir variantları (ən doludan ən qısaya; ilk sığan seçilir). Dini mətn KƏSİLMİR: sığmırsa əvvəl hədisin, sonra təfsirin,
 * sonra tərcümənin mətni BÜTÖV çıxarılır (istinad qalır). Fəsillər (uzun) qarmaqdan dərhal sonra; heşteqlər HƏMİŞƏ sonda.
 */
function description(c, meta, { origin, playlistUrl, chapters } = {}) {
  const items = meta.kind === 'long' ? meta.items : [{ ref: meta.ref, verse: meta.verse, tafsir: meta.tafsir, tafsirRef: meta.tafsirRef }]
  const verse = (full) => items.map((it) => (full ? `“${it.verse}”\n— Quran ${it.ref} (Saheeh International)` : `Quran ${it.ref} (Saheeh International)`)).join('\n\n')
  const taf = (full) => (full ? items.map((it) => `“${it.tafsir}”\n— ${it.tafsirRef}`).join('\n\n') : `Tafsir: ${[...new Set(items.map((it) => it.tafsirRef))].join('; ')}`)
  const had = (full) => (meta.kind === 'long' && meta.hadith ? (full ? `“${meta.hadith}”\n— ${meta.hadithRef}` : `Hadith: ${meta.hadithRef}`) : null)
  const hook = hookFor(c, meta), tags = hashtagsFor(c).join(' '), links = linksFor(c, origin, playlistUrl)
  const shapes = [[1, 1, 1], [1, 1, 0], [1, 0, 0], [0, 0, 0]]
  const build = (ch, [v, t, h]) => [hook, ch, verse(v), taf(t), had(h), CREDITS, links, tags].filter(Boolean).join('\n\n').trim()
  const variants = [...(chapters ? shapes.map((s) => build(chapters, s)) : []), ...shapes.map((s) => build(null, s))]
  return variants.find(fits) || null
}

// ── ETİKETLƏR (snippet.tags, cəmi ≤ 500 simvol; YouTube boşluqlu etiketi dırnaqla sayır: +2, ayırıcı vergül +1) ──
const tagCost = (t) => t.length + (/\s/.test(t) ? 2 : 0)
const tagsLength = (tags) => tags.reduce((n, t, i) => n + tagCost(t) + (i ? 1 : 0), 0)
function tagsFor(c, meta) {
  const raw = []
  if (c.series) raw.push('Ramadan', `Ramadan Day ${c.series}`)
  if (c.event) raw.push(c.event.title.en.replace(/^The /, ''))
  if (c.name) raw.push(c.name.replace(/^The /, ''))
  if (c.surah) raw.push(`Surah ${c.surah}`, c.surah)
  raw.push(...c.refs.slice(0, 4).map((r) => `Quran ${r}`))
  if (c.type === 'map' || c.type === 'story') raw.push(...(c.event ? ['Seerah', 'Islamic history', ...c.event.places] : ['Islamic history']), 'animated map')
  raw.push('Tafsir Ibn Kathir', 'Mishary Alafasy', 'Saheeh International', 'Quran recitation', 'Quran')
  if (meta.kind === 'long' && meta.hadithRef) raw.push(meta.hadithRef.replace(/\s+\d+$/, ''))
  if (c.type === 'collection') raw.push('Quran themes')
  const out = [], seen = new Set()
  for (const t0 of raw) {
    const t = clean(t0).replace(/[,"]/g, '')
    if (!t || t.length > 60 || seen.has(t.toLowerCase())) continue
    if (tagsLength([...out, t]) > TAGS_MAX) continue
    seen.add(t.toLowerCase()); out.push(t)
  }
  return out
}

/**
 * Bir yükləmənin bütün SEO sahələri. meta — FILMS.parseFilmMeta (Short) və ya FILMS.parseLongMeta (uzun).
 * ctx: { origin, playlistUrl, chapters } → { title, description, tags, localizations, audioLang, cues, kind } | null
 */
function seoFor(meta, ctx = {}) {
  const c = classify(meta)
  if (!c) return null
  const title = titleFor(c)
  const desc = description(c, meta, ctx)
  if (!title || !desc) return null
  const lt = localizedTitles(c)
  const localizations = lt ? Object.fromEntries(Object.entries(lt).map(([l, t]) => [l, { title: t, description: desc }])) : null
  // Diktor ingiliscə sintetik səsdir, tilavət qısadır → əsas dil 'en'
  return { kind: c.type, title, description: desc, tags: tagsFor(c, meta), localizations, audioLang: 'en', cues: Array.isArray(meta.cues) && meta.cues.length ? meta.cues : null }
}

/** Köhnə (bu moduldan əvvəlki) başlıq formulları — geri doldurma (backfill) yalnız bunlardan birinə uyğun videonu yeniləyir. */
function legacyTitle(meta) {
  if (!meta) return null
  if (meta.kind === 'long') return clean(meta.title).slice(0, TITLE_MAX) || null
  const t = clean(`${meta.title} — Quran ${meta.ref}`)
  return t.length <= TITLE_MAX ? t : clean(t.split(':')[0])
}

// ── SRT (altyazı) — yan-faylın yoxlanmış cues-larından (ekrandakı sətirlərin özü) ──
const srtTime = (x) => {
  const ms = Math.max(0, Math.round(x * 1000)), h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`
}
/** cues [{ s, e, text }] → SRT mətni | null */
function toSrt(cues) {
  if (!Array.isArray(cues) || !cues.length) return null
  return cues.map((c, i) => `${i + 1}\n${srtTime(c.s)} --> ${srtTime(c.e)}\n${c.text}\n`).join('\n')
}

module.exports = { SURAHS, surahName, EVENTS, STORY_EVENT, classify, titleFor, fitTitle, localizedTitles, hookFor, hashtagsFor, description, tagsFor, tagsLength, seoFor, legacyTitle, toSrt, TITLE_MAX, TAGS_MAX, HOOK_TARGET, LOCALES }
