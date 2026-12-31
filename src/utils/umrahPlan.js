// ═══════════════════════════════════════════════════════
// Ümrə planı (/hajjguide → components/hajj/UmrahPlanner) — saf funksiyalar + localStorage
//
// • Açar umrah_plan_v1 — YALNIZ BU CİHAZ: ehtiyat nüsxəyə və sinxronizasiyaya düşmür (utils/userBackup → EXCLUDE_KEYS).
// • Şəkli: { d: 'YYYY-MM-DD'|'', n: 0–30, days: [{ p, t }], u: ümrə günü (0-dan) | -1, k: [yığılmış əşya id-ləri],
//            x: [{ i, t }] öz əşyaları, c: valyuta, b: [{ i, t, p, s }] büdcə (p — nəzərdə tutulan, s — xərclənən; mətn) }
// • Büdcədə məbləğləri YALNIZ istifadəçi yazır — təklif olunan qiymət və məzənnə yoxdur.
// tests/unit/umrah-plan.test.js
// ═══════════════════════════════════════════════════════
import { parseAmount } from './parseAmount'

export const UMRAH_KEY = 'umrah_plan_v1'
export const MAX_DAYS = 30
export const NOTE_MAX = 200
export const ITEM_MAX = 60
export const MAX_CUSTOM = 40
export const PLACES = ['travel', 'makkah', 'madinah', 'other']
// Dünyəvi əşyalar; ihramla bağlı iki sətir saytın "İhram" bölməsinə keçid verir (link: 'ihram')
export const PACKING = [
  { id: 'docs', items: ['passport', 'visa', 'tickets', 'insurance', 'copies', 'contacts'] },
  { id: 'clothes', items: ['ihramwear', 'everyday', 'sandals', 'warm', 'laundry'] },
  { id: 'health', items: ['medicine', 'firstaid', 'sun', 'toiletries'] },
  { id: 'things', items: ['charger', 'bottle', 'smallbag', 'lock', 'money'] },
]
export const IHRAM_ITEMS = ['ihramwear', 'toiletries']
export const PACK_IDS = PACKING.flatMap((g) => g.items)
export const BUDGET_IDS = ['visa', 'flight', 'hotelMakkah', 'hotelMadinah', 'transport', 'food', 'insurance', 'gifts', 'other']

export const emptyPlan = () => ({ d: '', n: 0, days: [], u: -1, k: [], x: [], c: '', b: [] })

const str = (v, max) => (typeof v === 'string' ? [...v].slice(0, max).join('') : '')
const validDay = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const t = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === s
}
const idOk = (v) => typeof v === 'string' && /^[a-z0-9]{1,16}$/i.test(v)
const uniq = (list) => { const seen = new Set(); return list.filter((x) => !seen.has(x.i) && seen.add(x.i)) }

/** İstənilən (o cümlədən xarab) dəyər → düzgün plan */
export function normPlan(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  const n = Number.isInteger(o.n) ? Math.max(0, Math.min(MAX_DAYS, o.n)) : 0
  const days = Array.isArray(o.days) ? o.days : []
  const rows = (a) => (Array.isArray(a) ? uniq(a.filter((x) => x && idOk(x.i))) : [])
  return {
    d: validDay(o.d) ? o.d : '', n,
    days: Array.from({ length: n }, (_, i) => ({ p: PLACES.includes(days[i]?.p) ? days[i].p : '', t: str(days[i]?.t, NOTE_MAX) })),
    u: Number.isInteger(o.u) && o.u >= 0 && o.u < n ? o.u : -1,
    k: Array.isArray(o.k) ? [...new Set(o.k.filter(idOk))] : [],
    x: rows(o.x).slice(0, MAX_CUSTOM).map((x) => ({ i: x.i, t: str(x.t, ITEM_MAX) })).filter((x) => x.t),
    c: /^[A-Z]{3}$/.test(o.c || '') ? o.c : '',
    b: rows(o.b).slice(0, BUDGET_IDS.length + MAX_CUSTOM).map((x) => ({ i: x.i, t: str(x.t, ITEM_MAX), p: str(x.p, 24), s: str(x.s, 24) }))
      .filter((x) => BUDGET_IDS.includes(x.i) || x.t),
  }
}

export function readPlan() {
  try { return normPlan(JSON.parse(globalThis.localStorage?.getItem(UMRAH_KEY) || 'null')) } catch { return emptyPlan() }
}
/** → yazıldımı */
export function writePlan(plan) {
  try { globalThis.localStorage.setItem(UMRAH_KEY, JSON.stringify(plan)); return true } catch { return false }
}
export function clearPlan() {
  try { globalThis.localStorage?.removeItem(UMRAH_KEY) } catch { /* yaddaş bağlıdır */ }
}

/** Başlanğıc gün + i → 'YYYY-MM-DD' ('' — tarix seçilməyib) */
export function dayDate(start, i) {
  if (!validDay(start)) return ''
  const t = new Date(`${start}T00:00:00Z`)
  t.setUTCDate(t.getUTCDate() + i)
  return t.toISOString().slice(0, 10)
}

const amount = (s) => { const v = parseAmount(s); return Number.isFinite(v) && v > 0 ? v : 0 }
/** Cəm → { planned, spent, left } (qəpik dəqiqliyi ilə) */
export function totals(rows) {
  const sum = (k) => Math.round((rows || []).reduce((a, r) => a + amount(r[k]), 0) * 100) / 100
  const planned = sum('p'), spent = sum('s')
  return { planned, spent, left: Math.round((planned - spent) * 100) / 100 }
}

/** Yeni öz sətri üçün boş id ('c1', 'c2' …) */
export function nextId(rows) {
  let n = 1
  const has = new Set((rows || []).map((r) => r.i))
  while (has.has(`c${n}`)) n++
  return `c${n}`
}
export const isEmpty = (p) => !p.d && !p.n && !p.k.length && !p.x.length && !p.b.length
