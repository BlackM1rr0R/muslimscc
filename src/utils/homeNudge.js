// ═══════════════════════════════════════════════════════
// Ana səhifənin iki sakit kartının məntiqi (saf funksiyalar + localStorage, React-sız):
//   1) «Yolunuzu seçin» — ilk gəlişdə BİR DƏFƏ (24 saat ərzində), istənilən an bağlanır.
//      Seçim ana səhifənin bölmə sırasını dəyişir (utils/homeLayout → saveLayout, H1 redaktorunun
//      yaddaşı) və bir növbəti addım təklif edir. Sonra redaktordan dəyişdirilə bilər.
//   2) «Ötən həftəniz» — yeni həftənin (bazar ertəsi) ilk gəlişində, keçən həftədə qeyd varsa:
//      YALNIZ bu cihazın rəqəmləri (utils/weeklyReport → computeWeekly), heç kimlə müqayisə yoxdur.
// Eyni anda yalnız biri göstərilir (pickNudge): yol kartı önəmlidir.
//
//   home_nudge_v1 = { g: 'pray'|'quran'|'learn'|'new'|null, pAt: ms (yol kartının ilk göstərilişi),
//                     pd: true (seçilib / bağlanıb), w: 'YYYY-MM-DD' (son görülən həftənin bazar ertəsi) }
// Cihaza aiddir (profil / sinxronizasiya yoxdur): bölmə sırasının özü home_layout_v1-dədir (sinxronlanır).
// tests/unit/home-nudge.test.js
// ═══════════════════════════════════════════════════════
import { sanitizeLayout } from './homeLayout'
import { computeWeekly, dayKey, addDays, readLocalWeekly } from './weeklyReport'

export const NUDGE_KEY = 'home_nudge_v1'
export const NUDGE_EVENT = 'mcc-homenudge'
export const GOALS = ['pray', 'quran', 'learn', 'new']
const PATH_WINDOW_MS = 24 * 3600e3
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Məqsəd → yuxarı qalxan bölmələr (HOME_SECTIONS id-ləri)
export const GOAL_SECTIONS = {
  pray: ['myday', 'now', 'today'],
  quran: ['wird', 'today', 'myday'],
  learn: ['start', 'collections', 'quick'],
  new: ['start', 'collections', 'quick'],
}

// Məqsəd → bir əsas addım + bir əlavə keçid. kind: 'link' (səhifə, hash) | 'notif' (xatırlatma paneli)
export const GOAL_STEPS = {
  pray: [{ id: 'reminders', kind: 'notif' }, { id: 'tracker', kind: 'link', page: 'tracker' }],
  quran: [{ id: 'wird', kind: 'link', page: 'dailytracker', hash: '#wird' }, { id: 'khatm', kind: 'link', page: 'khatm' }],
  learn: [{ id: 'learnpath', kind: 'link', page: 'learn' }, { id: 'together', kind: 'link', page: 'together' }],
  new: [{ id: 'newmuslim', kind: 'link', page: 'newmuslim' }, { id: 'prayerguide', kind: 'link', page: 'prayerguide' }],
}

const ls = () => { try { return globalThis.localStorage } catch { return null } }
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})

export function sanitizeNudge(raw) {
  let o = raw
  if (typeof raw === 'string') { try { o = JSON.parse(raw) } catch { o = null } }
  o = obj(o)
  return {
    g: GOALS.includes(o.g) ? o.g : null,
    pAt: Number.isFinite(o.pAt) && o.pAt > 0 ? o.pAt : 0,
    pd: o.pd === true,
    w: typeof o.w === 'string' && DATE_RE.test(o.w) ? o.w : '',
  }
}

export function readNudge(storage = ls()) {
  try { return sanitizeNudge(storage?.getItem(NUDGE_KEY)) } catch { return sanitizeNudge(null) }
}

export function writeNudge(patch, storage = ls()) {
  const next = sanitizeNudge({ ...readNudge(storage), ...obj(patch) })
  try { storage?.setItem(NUDGE_KEY, JSON.stringify(next)) } catch { /* yaddaş bağlıdır — yalnız bu səhifədə */ }
  try { window.dispatchEvent(new CustomEvent(NUDGE_EVENT)) } catch { /* SSR */ }
  return next
}

/**
 * Məqsədə görə bölmə sırası: məqsədin bölmələri yuxarı qalxır və görünən olur; qalanların sırası qorunur.
 * Tövhid ən yuxarıdadırsa orada qalır (sahibin qərarı: yeni gələn ilk Tövhidi görür).
 */
export function applyGoal(layout, goal) {
  const l = sanitizeLayout(layout)
  const ids = (GOAL_SECTIONS[goal] || []).filter((id) => l.s.o.includes(id))
  if (!ids.length) return l
  const keepFirst = l.s.o[0] === 'tawheed' && !ids.includes('tawheed') ? ['tawheed'] : []
  const rest = l.s.o.filter((id) => !ids.includes(id) && !keepFirst.includes(id))
  const o = [...keepFirst, ...ids, ...rest]
  const h = l.s.h.filter((id) => !ids.includes(id))
  return sanitizeLayout({ ...l, s: { o, h } })
}

/** Yol kartı göstərilsinmi: seçilməyib/bağlanmayıb və ilk göstərilişdən 24 saat keçməyib; fərdi sırası olan köhnə istifadəçiyə yox */
export function pathEligible(state, { now = Date.now(), hasLayout = false } = {}) {
  const s = sanitizeNudge(state)
  if (s.pd || s.g) return false
  if (!s.pAt) return !hasLayout
  return now - s.pAt < PATH_WINDOW_MS && now >= s.pAt
}

/** Yerli həftənin bazar ertəsi (YYYY-MM-DD) */
export function weekStart(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return dayKey(d)
}

/** Keçən həftənin (bazar ertəsi–bazar) rəqəmləri; heç nə yoxdursa null */
export function lastWeekStats(storage = ls(), now = new Date()) {
  const ws = weekStart(now)
  const s = computeWeekly(storage, { weekEnd: ws, today: addDays(ws, -1) })
  const any = s.prayers > 0 || (s.quranPages || 0) > 0 || s.dhikr > 0 || s.fasts > 0 || (s.wirdPct || 0) > 0
  return any ? { ...s, from: addDays(ws, -7), to: addDays(ws, -1) } : null
}

/** Həftə kartı göstərilsinmi: bu həftə hələ görülməyib (w < bu bazar ertəsi) */
export const recapEligible = (state, now = new Date()) => {
  const w = sanitizeNudge(state).w
  return !w || w < weekStart(now)
}

/** Bir yumşaq növbəti məqsəd (danlaq yoxdur): birinci boş qalan sahə, hamısı varsa — tam statistika */
export function recapSuggestion(stats, { weeklyOn = false } = {}) {
  const s = obj(stats)
  if (s.wirdPct == null) return { id: 'wird', page: 'dailytracker', hash: '#wird' }
  if (!s.prayers) return { id: 'tracker', page: 'tracker' }
  if (!s.dhikr) return { id: 'dhikr', page: 'dhikr' }
  if (!weeklyOn) return { id: 'weekly', page: 'account', hash: '#weekly' }
  return { id: 'analytics', page: 'analytics' }
}

/**
 * Hansı kart: 'path' | 'recap' | null — eyni anda yalnız biri.
 * Qaytarır: { kind, stats? }
 */
export function pickNudge(storage = ls(), now = new Date()) {
  const st = readNudge(storage)
  let hasLayout = false
  try { hasLayout = Boolean(storage?.getItem('home_layout_v1')) } catch { hasLayout = false }
  if (pathEligible(st, { now: now.getTime(), hasLayout })) return { kind: 'path' }
  if (recapEligible(st, now)) {
    const stats = lastWeekStats(storage, now)
    if (stats) return { kind: 'recap', stats, weeklyOn: Boolean(readLocalWeekly(storage)) }
  }
  return { kind: null }
}

