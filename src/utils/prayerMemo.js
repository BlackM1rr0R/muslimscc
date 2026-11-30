// ═══════════════════════════════════════════════════════
// Namaz dualarını əzbərləmə — Leitner qutuları (saf funksiyalar; tests/unit/prayer-memo.test.js)
//
// Vəziyyət (localStorage 'prayer_memo_v1', profilə aid — PROFILE_KEYS):
//   { [zikrId]: { b: qutu 0..5, due: 'YYYY-MM-DD', t: son cavabın vaxtı (ms) } }
// • Qutu və aralıqlar hədis əzbərləməsi ilə eynidir (utils/hadithSrs: 1, 3, 7, 14, 30, 60 gün).
// • «Bildim» → növbəti qutu; «Çətin» → qutu 0, bu gün yenidən.
// • Sinxronizasiya: dua üzrə 3 tərəfli birləşmə, eyni dua iki cihazda — sonra cavablanan (t)
//   (utils/syncMergers → MERGERS[MEMO_KEY]).
// • Gizlətmə səviyyələri: 0 — oxu, 1 — hər 3-cü söz, 2 — hər 2-ci söz, 3 — hamısı.
// Bu fayl sinxronizasiya paketinə düşür — ZIKR kimi böyük məlumatı import etmir.
// ═══════════════════════════════════════════════════════
import { INTERVALS, MAX_BOX, addDays, dueIds, grade, todayKey } from './hadithSrs'

export const MEMO_KEY = 'prayer_memo_v1'
export const MEMO_LEVELS = [0, 1, 2, 3]
export { INTERVALS, MAX_BOX, todayKey }

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const ID_RE = /^[a-zA-Z][a-zA-Z0-9]{0,23}$/
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)

/** Xam dəyər → təmiz vəziyyət (yanlış sahələr atılır) */
export function sanitizeMemo(raw) {
  const out = {}
  if (!isObj(raw)) return out
  for (const [id, v] of Object.entries(raw)) {
    if (!ID_RE.test(id) || !isObj(v)) continue
    const b = Number(v.b)
    if (!Number.isInteger(b) || b < 0 || b > MAX_BOX || typeof v.due !== 'string' || !DATE_RE.test(v.due)) continue
    const t = Number(v.t)
    out[id] = { b, due: v.due, t: Number.isFinite(t) && t > 0 ? Math.round(t) : 0 }
  }
  return out
}

export function readMemo() {
  try { return sanitizeMemo(JSON.parse(localStorage.getItem(MEMO_KEY) || '{}')) } catch { return {} }
}
export function writeMemo(state) {
  try {
    if (Object.keys(state).length) localStorage.setItem(MEMO_KEY, JSON.stringify(state))
    else localStorage.removeItem(MEMO_KEY)
    return true
  } catch { return false }
}

/** Cavab: ok=true «Bildim», false «Çətin» → yeni vəziyyət (köhnəni dəyişmir) */
export function gradeMemo(state, id, ok, today = todayKey(), now = Date.now()) {
  const next = grade(state, id, ok, today)
  return { ...next, [id]: { ...next[id], t: now } }
}

/** Bu gün təkrar olunacaqlar: vaxtı keçənlər əvvəl, sonra heç başlanmayanlar */
export const dueMemo = (ids, state, today = todayKey()) => dueIds(ids, state, today)

/** Ümumi: əzbərlənmiş (qutu ≥ 3), başlanmış və bu gün təkrar sayı */
export function memoSummary(ids, state, today = todayKey()) {
  let learned = 0, started = 0, due = 0
  for (const id of ids) {
    const st = state[id]
    if (!st) continue
    started++
    if (st.b >= 3) learned++
    if (st.due <= today) due++
  }
  return { learned, started, due, total: ids.length }
}

/** İki tarix arası gün ('YYYY-MM-DD'); b < a → mənfi */
export function daysBetween(a, b) {
  const p = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) }
  return Math.round((p(b) - p(a)) / 86400000)
}

/** Qutuya görə tövsiyə olunan gizlətmə səviyyəsi (yeni → oxu, sonra getdikcə çox) */
export function suggestedLevel(st) {
  if (!st) return 0
  return st.b <= 0 ? 1 : st.b === 1 ? 2 : 3
}

/**
 * Hansı sözlər gizlidir: n söz, səviyyə → [bool]. Səviyyə 1-də hər 3-cü, 2-də hər 2-ci,
 * 3-də hamısı. Səviyyə > 0 olub heç nə gizlənmirsə (qısa zikr) — sonuncu söz gizlənir.
 */
export function hiddenMask(n, level) {
  const out = Array.from({ length: n }, (_, i) => (level >= 3 ? true : level === 2 ? i % 2 === 1 : level === 1 ? i % 3 === 2 : false))
  if (level > 0 && n > 0 && !out.some(Boolean)) out[n - 1] = true
  return out
}

// Ərəb hərfi (hərəkə və Quran işarəsi deyil) — ayə nişanı «۝» söz sayılmır
const LETTER = /[ء-يٱ-ۓە]/

/** Mətn → [{ text, word }] (boşluqla; word=false — gizlədilməyən ayırıcı) */
export function memoTokens(text, { arabic = true } = {}) {
  return String(text || '').split(/\s+/).filter(Boolean).map(t => ({ text: t, word: arabic ? LETTER.test(t) : /[\p{L}]/u.test(t) }))
}

/** Sinxronizasiya: dua üzrə 3 tərəfli; hər iki cihaz dəyişibsə — sonra cavablanan */
export function mergeMemo(L, R, B) {
  const l = sanitizeMemo(L), r = sanitizeMemo(R), b = B === undefined ? null : sanitizeMemo(B)
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y)
  const out = {}
  for (const id of new Set([...Object.keys(l), ...Object.keys(r), ...(b ? Object.keys(b) : [])])) {
    const lv = l[id], rv = r[id], bv = b ? b[id] : undefined
    let v
    if (same(lv, rv)) v = lv
    else if (b && same(lv, bv)) v = rv           // yalnız serverdə dəyişib (silinmə də)
    else if (b && same(rv, bv)) v = lv           // yalnız bu cihazda dəyişib
    else if (!lv || !rv) v = lv || rv
    else v = (rv.t || 0) > (lv.t || 0) ? rv : lv
    if (v) out[id] = v
  }
  return out
}

export { addDays }
