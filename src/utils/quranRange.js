// ═══════════════════════════════════════════════════════
// Quran pleyeri: A–B aralığının təkrarı (components/QuranPlayer.jsx → nextOf / onEnded)
//
//   rangeNext(n, range, pass, has) → { next, pass, done }
//
// range — { from, to, times } | null; times: 0 = sonsuz (əvvəlki davranış), 1…10 — neçə dövrə.
// pass  — cari dövrənin nömrəsi (1-dən). has(n) — ayə surədə varmı.
// Ayrıca "hər ayəni N dəfə təkrarla" (prefs.repeat) bundan ƏVVƏL işləyir: ayə öz təkrarlarını
// bitirəndən sonra növbəti addım buradan soruşulur. Yuxu taymeri də öz yoxlamasını edir.
// ═══════════════════════════════════════════════════════

/** Seçilə bilən dövrə sayları (0 — sonsuz) */
export const RANGE_TIMES = [1, 2, 3, 5, 10, 0]

/** Aralıq düzgündürmü: tam ədədlər, 1 ≤ from ≤ to ≤ total */
export function validRange(from, to, total) {
  const ok = n => Number.isInteger(n) && n >= 1 && n <= total
  return ok(from) && ok(to) && from <= to
}

/** Dövrə sayı düzgün deyilsə — sonsuz (0) */
export const normTimes = t => (RANGE_TIMES.includes(t) ? t : 0)

/**
 * Ayə n bitəndə növbəti addım.
 *  • aralıq yoxdur       → n + 1 (surənin sonunda null)
 *  • n aralıqdan kənarda → aralığın başlanğıcı, 1-ci dövrə
 *  • n aralığın sonudur  → dövrələr bitibsə done (dayan); yoxsa başlanğıc, pass + 1
 *  • aralığın içində     → n + 1
 */
export function rangeNext(n, range, pass, has = () => true) {
  const p = Number.isInteger(pass) && pass > 0 ? pass : 1
  if (!range) return { next: has(n + 1) ? n + 1 : null, pass: p, done: false }
  const { from, to } = range
  const times = normTimes(range.times)
  if (n < from || n > to) return { next: has(from) ? from : null, pass: 1, done: false }
  if (n >= to) {
    if (times > 0 && p >= times) return { next: null, pass: p, done: true }
    return { next: has(from) ? from : null, pass: p + 1, done: false }
  }
  return { next: has(n + 1) ? n + 1 : null, pass: p, done: false }
}

/** Pleyerin nişanı üçün: "3–5" və ya dövrə sayı ilə "3–5 · 2/3" */
export function rangeBadge(range, pass) {
  if (!range) return ''
  const base = `${range.from}–${range.to}`
  const times = normTimes(range.times)
  return times > 0 ? `${base} · ${Math.min(Math.max(1, pass || 1), times)}/${times}` : base
}
