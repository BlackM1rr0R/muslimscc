// ═══════════════════════════════════════════════════════
// «Günün Quran sözü» (ana səhifə, components/home/ArabicWordOfDay) — saf seçim, React-sız
//
// Siyahı: data/quranWords.js QURAN_WORDS (Quranda ən çox işlənən 100 lemma; mənbə orada yazılıb).
// Seçim cihazın YERLİ təqvim gününə görədir: eyni gün — hər yerdə eyni söz, gecə yarısı dəyişir.
// Ardıcıl günlər siyahıda 37 addım irəliləyir (100 ilə qarşılıqlı sadə) — 100 gündə hər söz bir dəfə,
// qonşu günlərdə eyni tezlik qrupundan söz düşmür.
// tests/unit/word-of-day.test.js
// ═══════════════════════════════════════════════════════

const DAY = 86400000
export const WORD_STEP = 37

/** Yerli təqvim günü → gün nömrəsi (1970-01-01 = 0); saat qurşağı / yay vaxtı fərq etmir */
export function localDayNumber(d = new Date()) {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY)
}

/** Günün indeksi [0, n) */
export function wordIndexFor(dayNo, n) {
  if (!(n > 0)) return -1
  return (((dayNo * WORD_STEP) % n) + n) % n
}

/** Günün sözü (siyahı boşdursa null) */
export function wordOfDay(list, d = new Date()) {
  if (!Array.isArray(list) || !list.length) return null
  return list[wordIndexFor(localDayNumber(d), list.length)]
}

/** 'surə:ayə' → { s, a } (yanlışdırsa null) */
export function parseRef(ref) {
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(String(ref || ''))
  if (!m) return null
  const s = Number(m[1]), a = Number(m[2])
  return s >= 1 && s <= 114 && a >= 1 ? { s, a } : null
}
