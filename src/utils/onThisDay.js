// ═══════════════════════════════════════════════════════
// «Tarixdə bu gün» — saf hesab (komponentlər və testlər)
//
// • Bugünkü hicri tarix utils/hijri.js → gregorianToHijri (Ümmül-Qura, /calendar və /hijri-converter ilə eyni).
// • Bu gün hadisə yoxdursa — ən yaxın gələcək hadisə(lər): hadisələr (ay, gün) üzrə bugündən sonra dövri
//   sıralanır, yalnız birinci namizəd(lər) üçün hijriToGregorian çağırılır (Intl dövrdə deyil).
//   29 günlük ayın 30-u həmin il yoxdur — o namizəd keçilir, növbəti götürülür.
// ═══════════════════════════════════════════════════════
import { gregorianToHijri, hijriToGregorian, gDiffDays } from './hijri.js'

const key = (m, d) => m * 31 + d

/** Hadisələr ay-gün sırası ilə (sabit: eyni gündə — ilə görə) */
export function sortByHijriDay(events) {
  return [...events].sort((a, b) => key(a.m, a.d) - key(b.m, b.d) || a.y - b.y)
}

/** Bugünkü (gün, ay) hadisələri */
export const eventsOn = (events, h) => events.filter(e => e.m === h.month && e.d === h.day)

/**
 * Bu gün hadisə yoxdursa ən yaxın gələcək gün: { days, h: {year,month,day}, g, events } | null
 * g — bugünkü miladi { year, month, day }
 */
export function nextEvents(events, g, h = gregorianToHijri(g)) {
  const today = key(h.month, h.day)
  // Unikal (ay, gün) cütləri, bugündən sonrakı dövri sıra ilə
  const days = [...new Map(events.map(e => [key(e.m, e.d), { m: e.m, d: e.d }])).values()]
    .filter(x => key(x.m, x.d) !== today)
    .sort((a, b) => {
      const ka = (key(a.m, a.d) - today + 1000) % 1000, kb = (key(b.m, b.d) - today + 1000) % 1000
      return ka - kb
    })
  for (const x of days) {
    // Bu il və ya (gün keçibsə) gələn il; həmin il bu gün yoxdursa (29 günlük ayın 30-u) — növbəti namizəd
    const year = key(x.m, x.d) > today ? h.year : h.year + 1
    const at = hijriToGregorian({ year, month: x.m, day: x.d })
    if (!at) continue
    const n = gDiffDays(g, at)
    if (n > 0) return { days: n, h: { year, month: x.m, day: x.d }, g: at, events: eventsOn(events, { month: x.m, day: x.d }) }
  }
  return null
}

/** Bugünün vəziyyəti: { h, today: [...], next: {...} | null } */
export function onThisDay(events, g) {
  const h = gregorianToHijri(g)
  const today = eventsOn(events, h)
  return { h, today, next: today.length ? null : nextEvents(events, g, h) }
}

/** «N qəməri il əvvəl» üçün fərq (hicri il) */
export const yearsAgo = (e, h) => (e.y ? h.year - e.y : null)
