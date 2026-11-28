// ═══════════════════════════════════════════════════════
// Tətbiq ikonunda nişan (Badging API) — quraşdırılmış PWA
//
// navigator.setAppBadge(n): bu günün vaxtı keçmiş, amma namaz izləyicisində
// hələ İŞARƏLƏNMƏMİŞ fərz namazlarının sayı. "İşarələnmiş" — izləyicinin
// istənilən vəziyyəti (qıldım / qəza / qılmadım). Heyz/nifas günü — 0.
// • Hər şey yalnız cihazda hesablanır — serverə heç nə getmir.
// • İstəyə bağlıdır (standart: SÖNÜK). Seçim cihaz ayarıdır (profilə aid deyil,
//   sinxron olunmur) — nişan da cihazın özünündür.
// • Dəstək yoxdursa hər şey səssizcə heç nə etmir.
// Hesablayan: components/AppBadgeSync.jsx (App.jsx, boş vaxtda).
// tests/unit/app-badge.test.js
// ═══════════════════════════════════════════════════════

import { PRAYERS, prayerStatus, excusedPeriod } from './prayerTracker'

export const BADGE_PREF_KEY = 'qm_app_badge_v1'
export const BADGE_PREF_EVENT = 'qm-app-badge-pref'

const nav = () => (typeof navigator !== 'undefined' ? navigator : null)

/** Brauzer Badging API-ni dəstəkləyirmi (yalnız mount-dan sonra çağırın) */
export function badgeSupported(n = nav()) {
  return !!n && typeof n.setAppBadge === 'function'
}

export function isBadgeEnabled() {
  try { return localStorage.getItem(BADGE_PREF_KEY) === '1' } catch { return false }
}

export function setBadgeEnabled(on) {
  try {
    if (on) localStorage.setItem(BADGE_PREF_KEY, '1')
    else localStorage.removeItem(BADGE_PREF_KEY)
  } catch { /* yaddaş bağlıdır */ }
  if (!on) applyBadge(0)
  try { window.dispatchEvent(new Event(BADGE_PREF_EVENT)) } catch { /* SSR */ }
}

/** "HH:MM" → gecə yarısından saniyələr; tanınmırsa null */
function hhmmSecs(v) {
  const m = String(v || '').match(/^(\d{1,2}):(\d{2})/)
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 : null
}

/**
 * Vaxtı keçmiş, işarələnməmiş fərz namazlarının sayı (saf funksiya).
 *  snap     — loadSnapshot() (prayerTracker)
 *  periods  — loadHayd().periods
 *  date     — izləyicinin bugünkü açarı 'YYYY-MM-DD' (toKey)
 *  prayers  — usePrayerTimes → prayers [{ key, adhan:'HH:MM' }]
 *  nowSecs  — usePrayerTimes → nowSecs (şəhərin saatı ilə gecə yarısından saniyə)
 */
export function pendingFardCount({ snap, periods = [], date, prayers, nowSecs }) {
  if (!snap || !date || !Array.isArray(prayers) || !prayers.length || !Number.isFinite(nowSecs)) return 0
  if (excusedPeriod(periods, date, date)) return 0
  let n = 0
  for (const p of prayers) {
    if (!PRAYERS.includes(p.key)) continue
    const s = hhmmSecs(p.adhan)
    if (s == null || s > nowSecs) continue
    if (prayerStatus(snap, date, p.key) == null) n++
  }
  return n
}

let last = null
/** Nişanı qoy / təmizlə (0 → clearAppBadge). Eyni rəqəm təkrar göndərilmir. */
export function applyBadge(count, n = nav()) {
  if (!badgeSupported(n)) return
  const c = Math.max(0, Math.floor(Number(count) || 0))
  if (c === last) return
  last = c
  try {
    const r = c > 0 ? n.setAppBadge(c) : (typeof n.clearAppBadge === 'function' ? n.clearAppBadge() : n.setAppBadge(0))
    r?.catch?.(() => {})
  } catch { /* icazə yoxdur / quraşdırılmayıb */ }
}

/** Testlər üçün: son göndərilən rəqəmi unut */
export function _resetBadgeCache() { last = null }
