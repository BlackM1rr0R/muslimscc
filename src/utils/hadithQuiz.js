// ═══════════════════════════════════════════════════════
// Hədis kvizi (QuizPage → "Hədisi tanı", 2026-12-20) — suallar YALNIZ saytın yoxlanmış hədis məlumatından
// (utils/hadithData → virtual:hadiths/<dil>) qurulur; heç bir mətn yazılmır, dəyişdirilmir, tərcümə olunmur.
//
//   • az/en/ru/tr — "Bu hədisin tərcüməsi hansıdır?": ərəb matnı (hadith-api, hərfi) + 4 variant — hamısı
//     HadeethEnc.com-un tərcümələridir (h.text; AI tərcüməsi — h.mt — HEÇ VAXT variant olmur). Düzgün variant
//     həmin hədisin öz tərcüməsidir, qalan üçü başqa hədislərin.
//   • ar — "أكمل الحديث": matnın ilk yarısı + 4 davam — biri həmin hədisin qalan sözləridir, üçü başqa hədislərin
//     (sözlər olduğu kimi; yalnız boşluqlar birləşdirilir).
// Uyğun hədis: səhifəsi var (/hadith/<id>), dərəcəsi məlumatda səhih və ya həsəndir (h.g), matn qısadır.
// Cavabdan sonra mənbə (localizeSource) + hədisin səhifəsi göstərilir. Kitab/ravi sualı qəsdən YOXDUR:
// eyni hədis bir neçə topluda ola bilər ("hansı topluda?" sualının bir neçə düz cavabı olardı).
// ═══════════════════════════════════════════════════════
import { shortMatn, stripMatnMarkers } from './hadithMatn.js'

export const HQ_SIZE = 10
// Sual növləri: match — tərcüməni tap (az/en/ru/tr və əlavə dillər), complete — hədisi tamamla (ərəbcə interfeys)
export const HQ_MATCH = 'match'
export const HQ_COMPLETE = 'complete'
const ARABIC_UI = (l) => l === 'ar'
const MATN_MAX = 260     // ərəb matnı (simvol) — kartda oxunaqlı qalsın
const TR_MAX = 300       // tərcümə variantı (simvol)
const END_MIN_WORDS = 8  // "tamamla" sualı üçün matnda ən azı bu qədər söz

const words = (s) => String(s || '').split(/\s+/).filter(Boolean)
const firstWords = (s, n) => words(s).slice(0, n).join(' ')

// Müqayisə üçün ərəb mətnini sadələşdir: hərəkələr, əlif/ya/tə-mərbutə variantları, durğu işarələri
export const normArQ = (s) => String(s || '')
  .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
  .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
  .replace(/\u0649/g, '\u064A')
  .replace(/\u0629/g, '\u0647')
  .replace(/[^\u0621-\u064A\s]/g, ' ')
  .replace(/\s+/g, ' ').trim()

/** İki mətnin söz örtüşməsi (0…1): ortaq sözlər / qısa mətnin sözləri */
export function wordOverlap(a, b) {
  const A = new Set(words(normArQ(a))), B = new Set(words(normArQ(b)))
  if (!A.size || !B.size) return 0
  let n = 0
  for (const w of A) if (B.has(w)) n++
  return n / Math.min(A.size, B.size)
}
// Bu həddən oxşar iki hədis (müxtəlif kitablarda eyni hədis) bir-birinə səhv variant ola bilməz
export const HQ_SIMILAR = 0.6

/**
 * Kvizə yarayan hədislər: [{ id, ar, text, he, source }].
 * list — loadHadithData(lang).list; pageIds — HADITH_IDS (sətir id-lər).
 */
export function hadithQuizPool(list, { lang, pageIds }) {
  const pages = pageIds instanceof Set ? pageIds : new Set((pageIds || []).map(String))
  const seenAr = new Set()
  const seenTx = new Set()
  const out = []
  for (const h of list || []) {
    if (!h || !pages.has(String(h.id))) continue
    if (h.g !== 's' && h.g !== 'h') continue
    const ar = stripMatnMarkers(shortMatn(h)).replace(/\s+/g, ' ').trim()
    if (!ar || ar.length > MATN_MAX || seenAr.has(ar)) continue
    if (ARABIC_UI(lang)) {
      if (words(ar).length < END_MIN_WORDS) continue
      seenAr.add(ar)
      out.push({ id: h.id, ar, source: h.source || '' })
      continue
    }
    // Yalnız HadeethEnc tərcüməsi (he id-si olan, ərəbcədən fərqli mətn)
    const text = String(h.text || '').trim()
    if (!h.he || !text || text === String(h.ar || '').trim() || text.length > TR_MAX || seenTx.has(text)) continue
    seenAr.add(ar)
    seenTx.add(text)
    out.push({ id: h.id, ar, text, he: h.he, source: h.source || '' })
  }
  return out
}

function shuffle(arr, rnd) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** "Tamamla" sualının bölgüsü: { head, rest } (head — ilk yarı, ən azı 4 söz). */
export function splitForEnd(ar) {
  const w = words(ar)
  const k = Math.max(4, Math.ceil(w.length / 2))
  return { head: w.slice(0, k).join(' '), rest: w.slice(k).join(' ') }
}

/**
 * Bir raund: [{ id, kind: 'match'|'complete', matn, options: [sətir ×4], correct, source, he? }].
 * Hovuz kiçikdirsə (4-dən az) — boş massiv.
 */
export function buildHadithRound(pool, lang, { rnd = Math.random, size = HQ_SIZE } = {}) {
  if (!Array.isArray(pool) || pool.length < 4) return []
  const kind = ARABIC_UI(lang) ? HQ_COMPLETE : HQ_MATCH
  const order = shuffle(pool, rnd)
  const qs = []
  for (const h of order) {
    if (qs.length >= size) break
    const answer = kind === HQ_COMPLETE ? splitForEnd(h.ar).rest : h.text
    const lead = firstWords(h.ar, 3)
    const others = []
    for (const o of shuffle(pool, rnd)) {
      if (others.length >= 3) break
      if (o.id === h.id) continue
      // Eyni cür başlayan hədisin davamı da "düz" görünə bilər — belə variant götürülmür
      if (kind === HQ_COMPLETE && normArQ(firstWords(o.ar, 3)) === normArQ(lead)) continue
      // Müxtəlif kitablardakı eyni hədis — davamı və ya mətni çox oxşardırsa, ikinci "düz" cavab olardı
      if (wordOverlap(o.ar, h.ar) >= HQ_SIMILAR) continue
      const v = kind === HQ_COMPLETE ? splitForEnd(o.ar).rest : o.text
      if (!v || v === answer || others.includes(v)) continue
      others.push(v)
    }
    if (others.length < 3) continue
    const options = shuffle([answer, ...others], rnd)
    qs.push({
      id: h.id, kind, matn: kind === HQ_COMPLETE ? splitForEnd(h.ar).head : h.ar,
      options, correct: options.indexOf(answer), source: h.source, ...(h.he ? { he: h.he } : {}),
    })
  }
  return qs
}
