// ═══════════════════════════════════════════════════════
// Nəvəvinin 40 hədisi — gündə bir hədis (/nawawi40, tests/unit/nawawi-plan.test.js)
//
// localStorage 'nawawi40_plan_v1': { start: 'YYYY-MM-DD' | '', done: { [nömrə]: 'YYYY-MM-DD' } }
// • Günün hədisi təqvimə deyil, oxunana bağlıdır: hələ oxunmayan ilk hədis. Buraxılan gün heç nəyi silmir və
//   "geridə qalma" sayılmır — sadəcə həmin hədis gözləyir. Ardıcıllıq (streak) yoxdur.
// • Bu gün oxunubsa növbəti hədis sabah açılır (siyahıdan istənilən hədisi hər vaxt oxumaq olar).
// • Hədislərin sayı dilə görədir (nawawiShown): az 40, digər əsas dillər 42; plan yalnız göstərilənlərlə gedir.
// • start boşdursa plan dayandırılıb — oxunanlar qalır.
// ═══════════════════════════════════════════════════════
import { addDays, todayKey } from './hadithSrs'

export const PLAN_KEY = 'nawawi40_plan_v1'
const DAY = /^\d{4}-\d{2}-\d{2}$/
export function cleanPlan(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  const d = o.done && typeof o.done === 'object' && !Array.isArray(o.done) ? o.done : {}
  return {
    start: DAY.test(o.start) ? o.start : '',
    done: Object.fromEntries(Object.entries(d).filter(([n, x]) => Number(n) >= 1 && Number(n) <= 42 && DAY.test(x))),
  }
}
export function readPlan() { try { return cleanPlan(JSON.parse(localStorage.getItem(PLAN_KEY))) } catch { return cleanPlan(null) } }
export function writePlan(p) { try { localStorage.setItem(PLAN_KEY, JSON.stringify(p)) } catch { /* yaddaş bağlıdır */ } }

/**
 * ns — göstərilən hədislərin nömrələri (sıra ilə).
 * → { active, total, count, today: bu gün oxunan nömrə | null, next: növbəti oxunmamış | null, gap: buraxılan gün var }
 */
export function planView(plan, ns, today = todayKey()) {
  const read = ns.filter((n) => plan.done[n])
  const lastDay = read.reduce((m, n) => (plan.done[n] > m ? plan.done[n] : m), '')
  const next = ns.find((n) => !plan.done[n]) ?? null
  return {
    active: !!plan.start, total: ns.length, count: read.length, read,
    today: read.find((n) => plan.done[n] === today) ?? null,
    next,
    gap: !!plan.start && next != null && (lastDay || plan.start) < addDays(today, -1),
  }
}
export const startPlan = (plan, finished, today = todayKey()) => ({ start: today, done: finished ? {} : plan.done })
export const stopPlan = (plan) => ({ ...plan, start: '' })
/** Oxundu / geri al */
export function togglePlan(plan, n, today = todayKey()) {
  const done = { ...plan.done }
  if (done[n]) delete done[n]
  else done[n] = today
  return { ...plan, done }
}
