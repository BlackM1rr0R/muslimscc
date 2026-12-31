// ═══════════════════════════════════════════════════════
// Bayram günləri (v5.8) — components/EidMode
//
//   eidOf(date) → { kind: 'fitr'|'adha', hYear, day } | null   (saf)
//   eidCardOf(date) → eyni + upcoming: true — bayramdan əvvəlki günlər də (təbrik kartı, EidCardButton):
//     Ramazanın 25-dən və Zülhiccənin 1–9-u; başqa günlər — null
//
// • Ümmül-Qura hicri təqvimi (utils/hijri): Ramazan bayramı — 1–3 Şəvval,
//   Qurban bayramı — 10–13 Zülhiccə (təşriq günləri daxil).
// • Yerli ay görmə bir gün fərqli ola bilər — rejim yalnız bəzəkdir, hökm vermir.
// • Test üçün: ?eid=fitr | ?eid=adha
// ═══════════════════════════════════════════════════════
import { gregorianToHijri } from './hijri.js'

export function eidOf(date = new Date()) {
  const h = gregorianToHijri({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() })
  if (!h) return null
  if (h.month === 10 && h.day >= 1 && h.day <= 3) return { kind: 'fitr', hYear: h.year, day: h.day }
  if (h.month === 12 && h.day >= 10 && h.day <= 13) return { kind: 'adha', hYear: h.year, day: h.day }
  return null
}

/** Təbrik kartı Ramazanın bu günündən açılır (son günlər) */
export const EID_CARD_FROM = 25

export function eidCardOf(date = new Date()) {
  const now = eidOf(date)
  if (now) return { ...now, upcoming: false }
  const h = gregorianToHijri({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() })
  if (!h) return null
  if (h.month === 9 && h.day >= EID_CARD_FROM) return { kind: 'fitr', hYear: h.year, day: 0, upcoming: true }
  if (h.month === 12 && h.day <= 9) return { kind: 'adha', hYear: h.year, day: 0, upcoming: true }
  return null
}

export function eidToday() {
  if (typeof window === 'undefined') return null
  try {
    const f = new URLSearchParams(window.location.search).get('eid')
    if (f === 'fitr' || f === 'adha') return { kind: f, hYear: 1448, day: 1, forced: true }
  } catch { /* */ }
  return eidOf()
}

/** Bu gün təbrik kartı açılırmı (?eid=fitr|adha sınağı da işləyir) */
export const eidCardToday = () => (typeof window === 'undefined' ? null : eidToday() || eidCardOf())
