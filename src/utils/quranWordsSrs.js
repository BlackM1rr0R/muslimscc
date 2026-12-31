// ═══════════════════════════════════════════════════════
// "Quranın ən çox işlənən 500 sözü" — gündə 5 yeni söz + təkrar (saf funksiyalar; tests/unit/quran-words.test.js)
//
// Vəziyyət (localStorage 'quran_words_v1'): { s: { [id]: { b, due } }, day: 'YYYY-MM-DD', new: [id…] }
// • s — hədis əzbərləmənin eyni Leitner qutuları (utils/hadithSrs.js: 1, 3, 7, 14, 30, 60 gün)
// • day/new — günün 5 yeni sözü (səhifə yenilənəndə dəyişməsin). Buraxılan gün heç nəyi silmir:
//   vaxtı keçən təkrarlar gözləyir, yeni sözlər qaldığı yerdən davam edir. Ardıcıllıq (streak) sayılmır.
// Söz id-si: lemma + növ (ما həm isim, həm ədatdır). Sıra — işlənmə sayı (data/quranFreqWords.js).
// ═══════════════════════════════════════════════════════
import { FREQ_TOTAL, FREQ_WORDS } from '../data/quranFreqWords'
import { dueIds, grade, summary } from './hadithSrs'

export const QW_KEY = 'quran_words_v1'
export const PER_DAY = 5
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x)

export const WORDS = FREQ_WORDS.map(([ar, tag, root, n, at], i) => {
  const [s, a, w] = at.split(':').map(Number)
  return { id: `${ar}|${tag}`, rank: i + 1, ar, tag, root, n, s, a, w, key: `${s}:${a}` }
})
const BY_ID = new Map(WORDS.map((w) => [w.id, w]))
export const wordById = (id) => BY_ID.get(id)

export function cleanState(v) {
  const s = isObj(v) && isObj(v.s) ? Object.fromEntries(Object.entries(v.s).filter(([id, x]) => BY_ID.has(id) && isObj(x) && Number.isInteger(x.b) && typeof x.due === 'string')) : {}
  return {
    s, day: typeof v?.day === 'string' ? v.day : '',
    new: Array.isArray(v?.new) ? [...new Set(v.new.filter((id) => BY_ID.has(id)))].slice(0, PER_DAY) : [],
  }
}
export function readWords() { try { return cleanState(JSON.parse(localStorage.getItem(QW_KEY))) } catch { return cleanState(null) } }
export function writeWords(st) { try { localStorage.setItem(QW_KEY, JSON.stringify(st)) } catch { /* yaddaş bağlıdır */ } }

/** Günün yeni sözləri: bu gün seçilibsə — onlar, yoxsa hələ başlanmamış ən çox işlənən 5 söz */
export const newWords = (st, today) => (st.day === today ? st.new : WORDS.filter((w) => !st.s[w.id]).slice(0, PER_DAY).map((w) => w.id))
/** Bu gün təkrar olunacaqlar (vaxtı ən çox keçən əvvəl) */
export const reviewWords = (st, today) => dueIds(Object.keys(st.s), st.s, today)
/** Günün növbəsi: əvvəl təkrarlar, sonra hələ açılmamış yeni sözlər */
export const queueOf = (st, today) => [
  ...reviewWords(st, today).map((id) => ({ id, fresh: false })),
  ...newWords(st, today).filter((id) => !st.s[id]).map((id) => ({ id, fresh: true })),
]
/** Cavab → yeni vəziyyət */
export const answerWord = (st, id, ok, today) => ({ s: grade(st.s, id, ok, today), day: today, new: newWords(st, today) })
/** { started, learned, next, pct } — pct: başlanan sözlərin Quranın bütün sözlərindəki payı (%) */
export function wordStats(st, today) {
  const ids = Object.keys(st.s)
  const sum = ids.reduce((n, id) => n + (BY_ID.get(id)?.n || 0), 0)
  return { started: ids.length, ...summary(ids, st.s, today), pct: Math.round((sum / FREQ_TOTAL) * 100) }
}
