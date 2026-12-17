// ═══════════════════════════════════════════════════════
// "Davam et" zolağı (components/ResumeStrip) — hansı yerin təklif ediləcəyi (saf məntiq)
//
// Mənbə: utils/continueItems (bu cihazın tərəqqisi). Yalnız YARIMÇIQ qalan yerlər:
//   quran (ayə ilə, son ayə deyil) · mushaf (1-ci səhifədən sonra) · hədis · dərs · ərəb kursu ·
//   həcc bələdçisi · hekayə kitabı · kitabxana kitabı. Hifz və zikr sayğacı "yer" deyil — təklif olunmur.
// Qaydalar: ana səhifədə və 404-də yox; istifadəçi elə həmin bölmədədirsə yox;
// bağlanan yer (imza) bir daha təklif olunmur; 60 gündən köhnə tarixli yer təklif olunmur.
// Yaddaş: muslim_cc_resume_dismissed (localStorage, ≤ 20 imza) · muslim_cc_resume_shown (sessionStorage).
// tests/unit/resume-strip.test.js
// ═══════════════════════════════════════════════════════
import { AYAH_COUNTS } from './quranMap'

export const RESUME_DISMISSED_KEY = 'muslim_cc_resume_dismissed'
export const RESUME_SESSION_KEY = 'muslim_cc_resume_shown'
const MAX_DISMISSED = 20
const MAX_AGE_MS = 60 * 86400000
const RESUMABLE = new Set(['quran', 'mushaf', 'hadith', 'lesson', 'arabic', 'hajj', 'story', 'book'])

/** Yerin imzası — eyni yer (eyni ünvan) eyni imzanı verir */
export const resumeSig = (it) => `${it.key}|${it.param ?? ''}|${it.search || ''}|${it.hash || ''}`

/** Element "yarımçıqdır"mı (davam etməyə dəyər) */
export function isMidway(it) {
  if (!it || !RESUMABLE.has(it.key)) return false
  if (it.key === 'quran') {
    const s = it.vars?.surah, a = it.vars?.ayah
    if (!a) return false                       // surənin əvvəli — hələ başlanmayıb
    return a < (AYAH_COUNTS[s - 1] || 0)       // son ayədə — surə bitib
  }
  if (it.key === 'mushaf') return Number(it.vars?.page) > 1
  return true
}

/**
 * Zolaqda göstəriləcək yer və ya null.
 * items — buildContinueItems(); route — parsePath(pathname); dismissed — imza siyahısı.
 */
export function pickResume(items, { route, dismissed = [], now = Date.now() } = {}) {
  if (!Array.isArray(items) || !route) return null
  if (route.key === 'home' || route.known === false) return null
  const skip = new Set(dismissed)
  for (const it of items) {
    if (!isMidway(it)) continue
    if (it.page === route.key) continue        // artıq həmin bölmədədir
    if (it.at && now - it.at > MAX_AGE_MS) continue
    if (skip.has(resumeSig(it))) continue
    return it
  }
  return null
}

const ls = () => { try { return globalThis.localStorage } catch { return null } }
const ss = () => { try { return globalThis.sessionStorage } catch { return null } }

export function readDismissed(storage = ls()) {
  try {
    const v = JSON.parse(storage?.getItem(RESUME_DISMISSED_KEY) || '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.length <= 200).slice(-MAX_DISMISSED) : []
  } catch { return [] }
}

export function addDismissed(sig, storage = ls()) {
  const list = readDismissed(storage).filter((x) => x !== sig)
  list.push(String(sig).slice(0, 200))
  try { storage?.setItem(RESUME_DISMISSED_KEY, JSON.stringify(list.slice(-MAX_DISMISSED))) } catch { /* yaddaş bağlıdır */ }
}

export function shownThisSession(storage = ss()) {
  try { return storage?.getItem(RESUME_SESSION_KEY) === '1' } catch { return false }
}
export function markShown(storage = ss()) {
  try { storage?.setItem(RESUME_SESSION_KEY, '1') } catch { /* gizli rejim */ }
}
