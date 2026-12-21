// ═══════════════════════════════════════════════════════
// /ramadan — 30 günlük xətm planının yaddaşı (saf hissə)
//
//   muslim_cc_ramadan_khatm_v1 { done: [cüz], y?: hicri il }
//
// y — işarələrin aid olduğu Ramazan. Əvvəl il yazılmırdı: keçən Ramazanın 30/30-u növbəti Ramazanın 1-ci
// günündə "xətm etdiniz" kimi qalırdı. İndi YENİ Ramazan başlayanda köhnə ilin işarələri göstərilmir
// (növbəti toxunuşda əvəz olunur); Ramazandan kənar vaxtda son plan görünən qalır.
// y-siz köhnə yazı (2026-10-30 … 2026-12) cari Ramazanın sayılır. tests/unit/ramadan-khatm.test.js
// ═══════════════════════════════════════════════════════
export const KHATM_KEY = 'muslim_cc_ramadan_khatm_v1'

const yearOk = (y) => Number.isInteger(y) && y >= 1400 && y <= 1700

export function sanitizeKhatm(raw) {
  const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.done) ? raw.done : []
  const done = [...new Set(arr.filter((n) => Number.isInteger(n) && n >= 1 && n <= 30))].sort((a, b) => a - b)
  return yearOk(raw?.y) ? { done, y: raw.y } : { done }
}

/** Göstəriləcək cüzlər: Ramazandadırsa (inRamadan) və işarələr əvvəlki ilindirsə — boş */
export function khatmDone(k, year, inRamadan) {
  return inRamadan && yearOk(year) && k.y && k.y < year ? [] : k.done
}

/** Yeni işarələr → yazılacaq obyekt. Ramazanda il həmişə caridir; kənarda əvvəlki il (varsa) saxlanır. */
export function withDone(k, done, year, inRamadan) {
  const y = inRamadan ? year : k.y || year
  return sanitizeKhatm({ done, y })
}

/** Bu günün cüzləri: gündə bir; ay 29 gündürsə son gün — 29 və 30 */
export function todayJuzList(day, monthDays = 30) {
  if (!Number.isInteger(day) || day < 1 || day > 30) return []
  return day === 29 && monthDays === 29 ? [29, 30] : [day]
}
