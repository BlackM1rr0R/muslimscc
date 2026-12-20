// ═══════════════════════════════════════════════════════
// «Mənim irəliləyişim» (/my-progress) — mövcud yerli qeydlərdən XÜLASƏ (saf, React-sız)
//
// Heç nə yeni saxlanmır və heç nə uydurulmur: hər göstərici istifadəçinin öz qeydindən sayılır
// (hesabla sinxronlanan açarlar da eyni localStorage-dadır). Sıralama, müqayisə, «başqaları» yoxdur.
// Bölmələr (id → ətraflı səhifə):
//   quran   — ömürlük oxu mozaikası (quran_life_v1: fərqli ayələr, tamamlanan xətmlər),
//             xətm planı (quran_khatm_plan: səhifə), xətm şəhadətnamələri (quran_khatm_certs_v1)
//   prayer  — namaz izləyicisi: indiki və ən uzun seriya, son 30 günün faizi (utils/prayerTracker)
//   qada    — qəza: qılınan / qalan (muslim_cc_qada_v1, utils/qada)
//   khatm   — ümmətin xətmi: oxuduğunuz səhifələr (world_khatm_v1)
//   hifz    — əzbər surələr və davam edənlər (hifz_progress), təkrar kartları (hifz_srs)
//   dhikr   — zikrlərin ümumi sayı (dhikr_count_total)
// tests/unit/my-progress.test.js
// ═══════════════════════════════════════════════════════
import { readLife, countBits, TOTAL } from './quranLife'
import { sanitizeKhatm } from './worldKhatm'
import { normQada, qadaTotals, QADA_V1_KEY } from './qada'
import {
  STATS_KEY, TRACKER_KEY, STATUS_KEY, HAYD_KEY, normHayd, computeStreak, bestStreak, rangeSummary, lastNDays, earliestDate,
} from './prayerTracker'

export const MUSHAF_PAGES = 604
export const PROGRESS_SECTIONS = ['quran', 'prayer', 'qada', 'khatm', 'hifz', 'dhikr']
// Bölmə → ətraflı səhifənin marşrut açarı (seo/routes)
export const SECTION_PAGE = { quran: 'quran', prayer: 'tracker', qada: 'qada', khatm: 'khatm', hifz: 'hifz', dhikr: 'dhikr' }

const safe = () => { try { return globalThis.localStorage } catch { return null } }
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null)
function parse(storage, key, fallback) {
  try { const raw = storage?.getItem(key); return raw ? JSON.parse(raw) : fallback } catch { return fallback }
}
const int = (v, max = 1e9) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0 }
const pad = (n) => String(n).padStart(2, '0')
export const todayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Hər bölmə: { id, page, has, ...rəqəmlər } — has: istifadəçinin bu bölmədə qeydi varmı */
export function gatherProgress(storage = safe(), today = todayKey()) {
  // Quran
  const life = readLife(storage)
  const ayahs = countBits(life.e)
  const certsRaw = parse(storage, 'quran_khatm_certs_v1', [])
  const certs = Array.isArray(certsRaw) ? certsRaw.length : 0
  const plan = obj(parse(storage, 'quran_khatm_plan', null))
  const planPages = plan ? Math.min(MUSHAF_PAGES, int(plan.done)) : 0
  const quran = { id: 'quran', ayahs, ayahsTotal: TOTAL, khatms: int(life.k), certs, plan: Boolean(plan), planPages }
  quran.has = ayahs > 0 || quran.khatms > 0 || certs > 0 || quran.plan

  // Namaz izləyicisi
  const snap = {
    stats: obj(parse(storage, STATS_KEY, {})) || {},
    tracker: obj(parse(storage, TRACKER_KEY, {})) || {},
    status: obj(parse(storage, STATUS_KEY, {})) || {},
  }
  const periods = normHayd(parse(storage, HAYD_KEY, null)).periods
  const hasPrayer = Boolean(earliestDate(snap))
  const r30 = hasPrayer ? rangeSummary(snap, periods, lastNDays(today, 30), today) : null
  const prayer = {
    id: 'prayer', has: hasPrayer,
    streak: hasPrayer ? computeStreak(snap, periods, today) : 0,
    best: hasPrayer ? bestStreak(snap, periods, today) : 0,
    pct30: r30 ? r30.pct : 0,
    performed30: r30 ? r30.prayed + r30.qada : 0,
  }

  // Qəza
  const qt = qadaTotals(normQada(parse(storage, QADA_V1_KEY, null)))
  const qada = { id: 'qada', owed: qt.owed, done: qt.done, pct: qt.pct, fastsOwed: qt.fastsOwed, fastsDone: qt.fastsDone }
  qada.has = qt.owed + qt.done + qt.fastsOwed + qt.fastsDone > 0

  // Ümmətin xətmi — yalnız bu cihazın/hesabın öz oxuduğu səhifələr
  const wk = sanitizeKhatm(parse(storage, 'world_khatm_v1', null))
  let pages = 0, rounds = 0
  for (const x of Object.values(wk.r)) { if (x.p.length) { pages += x.p.length; rounds++ } }
  const khatm = { id: 'khatm', has: pages > 0, pages, rounds }

  // Hifz
  const hp = obj(parse(storage, 'hifz_progress', {})) || {}
  let memorized = 0, learning = 0
  for (const [s, v] of Object.entries(hp)) {
    const n = Number(s)
    if (!Number.isInteger(n) || n < 1 || n > 114) continue
    if (Number(v) === 2) memorized++
    else if (Number(v) === 1) learning++
  }
  const srs = obj(parse(storage, 'hifz_srs', null))
  const cards = obj(srs?.items) ? Object.keys(srs.items).length : 0
  const hifz = { id: 'hifz', has: memorized + learning + cards > 0, memorized, learning, cards }

  // Zikr
  const total = int(storage?.getItem?.('dhikr_count_total'))
  const dhikr = { id: 'dhikr', has: total > 0, total }

  return [quran, prayer, qada, khatm, hifz, dhikr].map((x) => ({ ...x, page: SECTION_PAGE[x.id] }))
}

/** Ən azı bir bölmədə qeyd varmı */
export const anyProgress = (list) => Array.isArray(list) && list.some((x) => x.has)
