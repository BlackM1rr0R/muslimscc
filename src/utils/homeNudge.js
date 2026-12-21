// ═══════════════════════════════════════════════════════
// Ana səhifənin iki sakit kartının məntiqi (saf funksiyalar + localStorage, React-sız):
//   1) İlk gəliş qurulumu — dil, şəhər, məqsəd; BİR DƏFƏ (24 saat ərzində), istənilən an bağlanır
//      (kimə göstərilir: utils/firstSetup). Məqsədin seçimi ana səhifənin bölmə
//      sırasını dəyişir (utils/homeLayout → saveLayout, H1 redaktorunun
//      yaddaşı) və bir növbəti addım təklif edir. Sonra redaktordan dəyişdirilə bilər.
//   2) «Ötən həftəniz» — yeni həftənin (bazar ertəsi) ilk gəlişində, keçən həftədə qeyd varsa:
//      YALNIZ bu cihazın rəqəmləri (utils/weeklyReport → computeWeekly), heç kimlə müqayisə yoxdur.
// Eyni anda yalnız biri göstərilir (pickNudge): yol kartı önəmlidir.
//
//   home_nudge_v1 — utils/firstSetup.js
// Cihaza aiddir (profil / sinxronizasiya yoxdur): bölmə sırasının özü home_layout_v1-dədir (sinxronlanır).
// tests/unit/home-nudge.test.js
// ═══════════════════════════════════════════════════════
import { sanitizeLayout } from './homeLayout'
import { NUDGE_KEY, NUDGE_EVENT, GOALS, sanitizeNudge, readNudge, writeNudge, pathEligible, setupEligible } from './firstSetup'
import { computeWeekly, dayKey, addDays, readLocalWeekly } from './weeklyReport'

// Vəziyyət (oxu / yaz), məqsədlər və «kimə göstərilir» qaydası — kiçik modulda (TourHost da işlədir)
export { NUDGE_KEY, NUDGE_EVENT, GOALS, sanitizeNudge, readNudge, writeNudge, pathEligible }

// Məqsəd → yuxarı qalxan bölmələr (HOME_SECTIONS id-ləri)
export const GOAL_SECTIONS = {
  pray: ['myday', 'now', 'today'],
  learnpray: ['now', 'start', 'collections'],
  quran: ['wird', 'today', 'myday'],
  adhkar: ['now', 'myday', 'today'],
  learn: ['start', 'collections', 'quick'],
  new: ['start', 'collections', 'quick'],
}

// Məqsəd → bir əsas addım + bir əlavə keçid. kind: 'link' (səhifə, hash) | 'notif' (xatırlatma paneli)
export const GOAL_STEPS = {
  pray: [{ id: 'reminders', kind: 'notif' }, { id: 'tracker', kind: 'link', page: 'tracker' }],
  learnpray: [{ id: 'prayerguide', kind: 'link', page: 'prayerguide' }, { id: 'reminders', kind: 'notif' }],
  quran: [{ id: 'wird', kind: 'link', page: 'dailytracker', hash: '#wird' }, { id: 'khatm', kind: 'link', page: 'khatm' }],
  adhkar: [{ id: 'adhkar', kind: 'link', page: 'hisn', hash: '#adhkar' }, { id: 'dhikr', kind: 'link', page: 'dhikr' }],
  learn: [{ id: 'learnpath', kind: 'link', page: 'learn' }, { id: 'together', kind: 'link', page: 'together' }],
  new: [{ id: 'newmuslim', kind: 'link', page: 'newmuslim' }, { id: 'prayerguide', kind: 'link', page: 'prayerguide' }],
}

const ls = () => { try { return globalThis.localStorage } catch { return null } }
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})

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
export function pickNudge(storage = ls(), now = new Date(), env = {}) {
  const st = readNudge(storage)
  if (setupEligible(storage, { now: now.getTime(), ...env })) return { kind: 'path' }
  if (recapEligible(st, now)) {
    const stats = lastWeekStats(storage, now)
    if (stats) return { kind: 'recap', stats, weeklyOn: Boolean(readLocalWeekly(storage)) }
  }
  return { kind: null }
}

