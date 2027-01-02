'use strict'
// ═══════════════════════════════════════════════════════════════════════
// Instagram Reels + TikTok: günlük film (Short) caption-larının axtarış üçün qurulması (orqanik, ödənişsiz).
// Təsnif və adlar server/youtube-seo.js-dən (növbə başlıqları, src/data/seerah.js hadisə adları, surə adları).
// Bütün heşteq dəstləri BURADADIR (tests/unit/server-social-seo.test.js sayları / sırası yoxlayır).
//
// MƏTN QAYDASI (sahib, qəti): heç bir AI / tərcümə olunmuş dini mətn yoxdur — yalnız yan-faylın yoxlanmış mətni
// (FILMS.parseFilmMeta), adlar / istinadlar və SABİT ingiliscə şablon sözləri ("Animated Seerah map", "Full tafsir").
// Ümumi spam heşteqləri (#fyp, #viral, #foryou …) QADAĞANDIR — yalnız mövzu heşteqləri.
// ═══════════════════════════════════════════════════════════════════════
const SEO = require('./youtube-seo')

const IG_MAX = 2200, TT_MAX = 2200
// Instagram 2025-12-dən post / reel üçün ən çox 5 heşteq qəbul edir
const IG_TAGS_MIN = 3, IG_TAGS_MAX = 5, TT_TAGS_MIN = 3, TT_TAGS_MAX = 5
const BANNED = new Set(['#fyp', '#foryou', '#foryoupage', '#viral', '#trending', '#explore', '#explorepage', '#reels', '#like4like', '#follow'])

// Hadisə heşteqi (adın özü, server/youtube-seo.js EVENTS id-ləri ilə)
const EVENT_TAG = {
  badr: '#BattleOfBadr', uhud: '#BattleOfUhud', khandaq: '#BattleOfTheTrench', hijrah: '#Hijrah', hudaybiyyah: '#Hudaybiyyah',
  hunayn: '#BattleOfHunayn', tabuk: '#Tabuk', isra: '#IsraMiraj', qibla: '#Qibla', conquest: '#ConquestOfMakkah',
}
// Seçilmiş dəstlər: geniş → niş. {event}/{surah} — məzmuna görə doldurulur (yoxdursa atlanır).
const CURATED = {
  instagram: {
    map: ['#Quran', '#Seerah', '#IslamicHistory', '{event}', '#Tafsir'],
    mapNoEvent: ['#Quran', '#IslamicHistory', '#QuranStories', '{surah}', '#Tafsir'],
    ayah: ['#Quran', '#QuranRecitation', '{surah}', '#Tafsir', '#muslimscc'],
    quran: ['#Quran', '#QuranRecitation', '{surah}', '#Islam', '#muslimscc'],
  },
  tiktok: {
    map: ['#Quran', '#Seerah', '#IslamicHistory', '{event}', '#Tafsir'],
    mapNoEvent: ['#Quran', '#IslamicHistory', '#QuranStories', '{surah}', '#Tafsir'],
    ayah: ['#Quran', '#QuranRecitation', '{surah}', '#Tafsir'],
    quran: ['#Quran', '#QuranRecitation', '{surah}', '#Islam'],
  },
}
const LIMITS = { instagram: [IG_TAGS_MIN, IG_TAGS_MAX], tiktok: [TT_TAGS_MIN, TT_TAGS_MAX] }

/** Bu film üçün heşteqlər (şəbəkəyə görə, təkrarsız, sayı hədd daxilində). */
function hashtags(c, net) {
  const set = CURATED[net][c.type === 'map' ? (c.event ? 'map' : 'mapNoEvent') : c.quran ? 'quran' : 'ayah'].slice()
  if (c.series) set.splice(1, 0, '#Ramadan')
  const fill = { '{event}': c.eventId ? EVENT_TAG[c.eventId] : null, '{surah}': c.surah ? `#Surah${c.surah.replace(/[^A-Za-z0-9]/g, '')}` : null }
  const out = []
  for (const t0 of set) {
    const t = t0 in fill ? fill[t0] : t0
    if (t && /^#[A-Za-z0-9]{2,40}$/.test(t) && !BANNED.has(t.toLowerCase()) && !out.some((x) => x.toLowerCase() === t.toLowerCase())) out.push(t)
  }
  return out.slice(0, LIMITS[net][1])
}
/** Açar sözlü ilk sətir (IG / TikTok axtarışı caption-u indeksləyir). */
function hookLine(c) {
  if (c.series) return `Ramadan · Day ${c.series} · ${hookLine({ ...c, series: null })}`   // Ramazan seriyası
  if (c.type === 'map') return `${c.name} · Quran ${c.ref} · ${c.event ? 'Animated Seerah map' : 'Animated map'}`
  if (c.quran && c.full) return `Surah ${c.surah} (full) · Quran recitation & English translation`
  return `${c.surah ? `Surah ${c.surah} ${c.ref}` : `Quran ${c.ref}`} · Quran recitation & translation`
}
/** Saytdakı uyğun səhifə (https:// yox — IG caption-da keçid klikləmir, oxunaqlı qalsın) */
function ctaLines(c, origin) {
  const host = String(origin || 'https://muslims.cc').replace(/^https?:\/\//, '').replace(/\/+$/, '')
  return [`${c.quran ? 'Read on' : 'Full tafsir:'} ${host}/en/quran/${c.s}?a=${c.a}`, ...(c.event ? [`Seerah map: ${host}/en/seerah`] : [])].join('\n')
}

/**
 * Film meta (FILMS.parseFilmMeta) → caption | null. Dini mətn KƏSİLMİR: sığmırsa əvvəl təfsirin, sonra tərcümənin mətni
 * BÜTÖV çıxarılır (istinad qalır; mətn videodadır). Heşteqlər HƏMİŞƏ sonda.
 */
function caption(meta, origin, net) {
  if (!CURATED[net] || !meta || meta.kind === 'long') return null
  const c = SEO.classify(meta)
  if (!c || (c.type !== 'map' && c.type !== 'ayah')) return null
  const max = net === 'tiktok' ? TT_MAX : IG_MAX
  const verse = (full) => (full ? `“${meta.verse}”\n— Quran ${meta.ref} (Saheeh International)` : `Quran ${meta.ref} (Saheeh International)`)
  const taf = (full) => (full ? `“${meta.tafsir}”\n— ${meta.tafsirRef}` : meta.tafsirRef)
  const credits = `Translation: Saheeh International\nRecitation: Mishary Rashid Alafasy${meta.quran ? '' : '\nNarration: synthetic voice'}`
  const tags = hashtags(c, net).join(' ')
  for (const [v, t] of [[1, 1], [1, 0], [0, 0]]) {
    const s = [hookLine(c), verse(v), ...(meta.quran ? [] : [taf(t)]), credits, ctaLines(c, origin), tags].join('\n\n')
    if (s.length <= max) return s
  }
  return null
}

/**
 * Qısa variant (Telegram caption-u ≤ 1024, Threads mətni ≤ 500 — server/socialMirror.js): ayə / təfsir MƏTNİ yoxdur (videodadır),
 * yalnız açar sözlü sətir, mənbələr, keçid, heşteqlər. → string | null
 */
function shortCaption(meta, origin, net = 'instagram') {
  if (!CURATED[net] || !meta || meta.kind === 'long') return null
  const c = SEO.classify(meta)
  if (!c || (c.type !== 'map' && c.type !== 'ayah')) return null
  return [hookLine(c), `Recitation: Mishary Rashid Alafasy${meta.quran ? '' : '\nNarration: synthetic voice'}`, ctaLines(c, origin), hashtags(c, net).join(' ')].join('\n\n')
}

module.exports = { caption, shortCaption, hashtags, hookLine, ctaLines, CURATED, EVENT_TAG, BANNED, LIMITS, IG_MAX, TT_MAX }
