// ═══════════════════════════════════════════════════════
// «Yaxınlarım harada» — adamlar / yerlər və onların namaz vaxtı (components/prayer/LovedPlaces.jsx, /prayer)
//
// • Saxlama: YALNIZ bu cihaz — 'loved_places_v1' = [{ id, name, city: 'Berlin' } | { id, name, place: {…} }].
//   Ad yaxın adamın adıdır: ehtiyat nüsxəyə və sinxronizasiyaya düşmür (utils/userBackup → EXCLUDE_KEYS), serverə getmir.
// • Vaxtlar şəbəkəsiz hesablanır (utils/prayCalc): Azərbaycan — Əbu Bəkr məscidinin cədvəli, qalan yerlər — Diyanət
//   (saytın həmin şəhər üçün göstərdiyi metodla eyni). Əsr — istifadəçinin məzhəb seçimi.
// • Bütün anlar epoch-dur: şəhərin öz təqvim günü (tarix xəttinin o tayı da) və yay/qış saatı nəzərə alınır.
// tests/unit/loved-places.test.js
// ═══════════════════════════════════════════════════════
import { resolvePlace, locationSig, asrOf } from './prayerLocation'
import { CALC_METHODS, METHOD_ABUBAKR, computeTimes, withAsr } from './prayCalc'
import { tzOffsetMs } from './tzShift'

export const LOVED_KEY = 'loved_places_v1'
export const LOVED_MAX = 8
export const LOVED_NAME_MAX = 40

const safeStorage = () => { try { return globalThis.localStorage } catch { return null } }
const cleanName = (v) => (typeof v === 'string'
  ? [...v.normalize('NFC').replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, LOVED_NAME_MAX).join('') : '')

/** Xam qeyd → { id, name, city | place } | null (tanınmayan şəhər, yararsız koordinat) */
function cleanEntry(e) {
  if (!e || typeof e !== 'object' || !resolvePlace(e.city || e.place)) return null
  return { id: String(e.id || '').slice(0, 24), name: cleanName(e.name), ...(e.city ? { city: String(e.city) } : { place: e.place }) }
}

export function cleanLoved(list) {
  if (!Array.isArray(list)) return []
  const seen = new Set()
  return list.map(cleanEntry).filter((e) => e && e.id && !seen.has(e.id) && seen.add(e.id)).slice(0, LOVED_MAX)
}

export function readLoved(storage = safeStorage()) {
  try { return cleanLoved(JSON.parse(storage.getItem(LOVED_KEY) || '[]')) } catch { return [] }
}

/** false — yaddaş bağlıdır / dolub (siyahı yalnız bu açılışda qalır) */
export function writeLoved(list, storage = safeStorage()) {
  try {
    if (list.length) storage.setItem(LOVED_KEY, JSON.stringify(list))
    else storage.removeItem(LOVED_KEY)
    return true
  } catch { return false }
}

/** CityPicker-in seçimi (loc) + ad → siyahı (hədd dolubsa dəyişmir) */
export function addLoved(list, { name, loc }, id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)) {
  if (list.length >= LOVED_MAX || !loc) return list
  const where = loc.isCustom ? { place: { lat: loc.lat, lng: loc.lng, tz: loc.tz, label: loc.city, country: loc.country } } : { city: loc.id }
  return cleanLoved([...list, { id, name, ...where }])
}

export const lovedLocation = (e) => resolvePlace(e.city || e.place)

// ── Vaxtlar ──────────────────────────────────────────
const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
const MIN = 60000
const DAY = 864e5
const cache = new Map()

/** Şəhərin təqvim günü (utc — həmin günün Date.UTC gecəyarısı) → [{ key, at }] zamanla; hesablanmırsa null (qütb gecəsi/günü) */
function dayEvents(loc, utc) {
  const ck = `${locationSig(loc)}|${loc.tz}|${utc}`
  if (cache.has(ck)) return cache.get(ck)
  const d = new Date(utc)
  // prayCalc kimi günorta anının UTC fərqi: 'HH:MM' bu fərqlədir, ona görə epoch-a da onunla qayıdırıq
  const off = tzOffsetMs(loc.tz, utc + DAY / 2)
  const base = Number(loc.method) === METHOD_ABUBAKR ? CALC_METHODS.abubakr : CALC_METHODS.diyanet
  const t = computeTimes({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() },
    loc.lat, loc.lng, off / 3600e3, withAsr(base, asrOf(loc)))
  let out = []
  let prev = -1
  let wrap = 0
  for (const key of KEYS) {
    const m = /^(\d{2}):(\d{2})$/.exec(t[key] || '')
    if (!m) { out = null; break }
    const min = +m[1] * 60 + +m[2]
    if (min < prev) wrap += DAY   // gecə yarısını keçdi (şimalda yay: işa 00:20)
    prev = min
    out.push({ key, at: utc + min * MIN + wrap - off })
  }
  if (cache.size > 200) cache.clear()
  cache.set(ck, out)
  return out
}

/**
 * Yerin indiki vəziyyəti:
 *   { hhmm, dateUtc, current: 'maghrib' | null, next: { key, hhmm, at, leftMin } | null }
 * dateUtc — şəhərin təqvim günü (Date.UTC gecəyarısı). current — vaxtı davam edən fərz (günəş çıxandan zöhrədək — null).
 * Hesablanmayan yerdə (qütb) current və next null-dur.
 */
export function lovedStatus(loc, now) {
  const wall = now + tzOffsetMs(loc.tz, now)
  const today = Math.floor(wall / DAY) * DAY
  const hhmm = (at) => new Date(at + tzOffsetMs(loc.tz, at)).toISOString().slice(11, 16)
  const days = [-1, 0, 1].map((n) => dayEvents(loc, today + n * DAY))
  const out = { hhmm: hhmm(now), dateUtc: today, current: null, next: null }
  if (days.some((x) => !x)) return out
  const all = days.flat()
  let i = -1
  while (i + 1 < all.length && all[i + 1].at <= now) i++
  const cur = all[i]
  const next = all.slice(i + 1).find((e) => e.key !== 'sunrise')
  if (cur && cur.key !== 'sunrise') out.current = cur.key
  if (next) out.next = { key: next.key, hhmm: hhmm(next.at), at: next.at, leftMin: Math.max(1, Math.ceil((next.at - now) / MIN)) }
  return out
}
