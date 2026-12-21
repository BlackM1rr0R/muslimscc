// ═══════════════════════════════════════════════════════
// İlk gəliş qurulumu (dil → şəhər → məqsəd) — kiçik, əsas paketə düşən hissə (React-sız).
// Kart: components/home/HomeNudge → PathCard; ana səhifədə, məzmunun axınında, heç nəyi örtmür.
//
//   home_nudge_v1 = { g: məqsəd | null, pAt: ms (ilk göstəriliş), pd: true (bitib / bağlanıb),
//                     s: 0 dil | 1 şəhər | 2 məqsəd, w: son görülən həftə («Ötən həftəniz») }
// Cihaza aiddir, serverə getmir.
//
// KİMƏ göstərilir (setupEligible):
//   • yalnız BİRİNCİ gəlişdə, cihazda istifadə izi yoxdursa (hasUserData) və hesaba girilməyibsə;
//   • başlayandan sonra 24 saat ərzində qaldığı addımdan davam edir, sonra (seçilməsə də) çıxmır;
//   • bitəndə və ya bağlananda — bir daha yox. Robotlara göstərilmir (isBot); prerender-də yoxdur.
// TUR İLƏ BİRLİKDƏ (components/tour/TourHost): yalnız BİRİ təklif olunur, birinci görünən qalır —
//   ana səhifədən başlayan qurulum kartını görür (tur təklifi çıxmır), başqa səhifədən başlayan
//   tur təklifini görə bilər (onda qurulum çıxmır). Tur həmişə düymədən açılır.
// tests/unit/home-nudge.test.js
// ═══════════════════════════════════════════════════════
import { visitCount } from './promptCoordinator'
import { TOUR_KEY } from './tour'

export const NUDGE_KEY = 'home_nudge_v1'
export const NUDGE_EVENT = 'mcc-homenudge'
export const GOALS = ['pray', 'learnpray', 'quran', 'adhkar', 'learn', 'new']
export const SETUP_STEPS = 3
const PATH_WINDOW_MS = 24 * 3600e3
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Bu açarlardan biri varsa — ziyarətçi saytı artıq işlədib (hər səhifənin özü yazdığı açarlar burada YOXDUR)
export const USER_DATA_KEYS = [
  'home_layout_v1', 'nav_personal_v1', 'mcc_profiles', 'muslim_cc_prayer_stats', 'muslim_cc_prayer_status', 'daily_tracker',
  'muslim_cc_qada_v1', 'quran_bookmark', 'quran_khatm_plan', 'hifz_progress', 'hifz_srs', 'wird_v1', 'dhikr_count_total',
  'dua_journal', 'learn_path_v1', 'learn_progress_v1', 'new_muslim_path_v1', 'learn_goal_v1', 'muslim_cc_ramadan_fasts_v1',
  'muslim_cc_push_endpoint', 'simple_mode_v1',
]

const BOT_RE = /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|embedly/i
export const isBot = (nav = globalThis.navigator) => !nav || BOT_RE.test(String(nav.userAgent || ''))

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
    s: Number.isInteger(o.s) && o.s > 0 && o.s < SETUP_STEPS ? o.s : 0,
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

/** Cihazda istifadə izi varmı (hesaba giriş ipucu da sayılır) */
export function hasUserData(storage = ls()) {
  const has = (k) => { const v = storage?.getItem(k); return v != null && v !== '' && v !== 'null' && v !== '{}' && v !== '[]' }
  try { return storage?.getItem('mcc_logged_in') === '1' || USER_DATA_KEYS.some(has) } catch { return false }
}

/** Yaddaş yazılmırsa kart hər açılışda qayıdardı — onda ümumiyyətlə göstərilmir */
function canStore(storage) {
  try {
    const k = `${NUDGE_KEY}_t`
    storage.setItem(k, '1')
    storage.removeItem(k)
    return true
  } catch { return false }
}

/** Saf qayda: vəziyyət + ziyarətçi haqqında faktlar → kart göstərilsinmi */
export function pathEligible(state, { now = Date.now(), returning = false } = {}) {
  const s = sanitizeNudge(state)
  if (s.pd || s.g) return false
  if (!s.pAt) return !returning
  return now - s.pAt < PATH_WINDOW_MS && now >= s.pAt
}

/** Qurulum kartı indi göstərilə bilərmi (yaddaşdan) */
export function setupEligible(storage = ls(), { now = Date.now(), visits = visitCount(), bot = isBot() } = {}) {
  if (bot || !storage) return false
  const st = readNudge(storage)
  if (st.pAt || st.pd || st.g) return pathEligible(st, { now })
  let tour = {}
  try { tour = obj(JSON.parse(storage.getItem(TOUR_KEY) || 'null')) } catch { tour = {} }
  const returning = visits > 1 || Boolean(tour.offered || tour.done || tour.dismissed) || hasUserData(storage)
  return pathEligible(st, { now, returning }) && canStore(storage)
}

/** Tur təklifi susmalıdırmı: qurulum göstərilib (pAt) və ya indi ana səhifədə göstərilir */
export const setupOwnsFirstVisit = (page) => readNudge().pAt > 0 || (page === 'home' && setupEligible())
