// ═══════════════════════════════════════════════════════
// Brauzer əlavəsinin saf məntiqi (DOM və chrome.* yoxdur) — tests/unit/extension.test.js
//
// Hesablama saytın öz modullarındandır, surət YOXDUR: utils/prayCalc (vaxtlar), seo/prayerCity (şəhər → metod),
// data/prayerCities. Azərbaycan şəhərləri — Əbu Bəkr məscidinin parametrləri, qalanları — Diyanət (saytdakı qayda).
// ═══════════════════════════════════════════════════════
import { PRAYER_CITIES } from '../../src/data/prayerCities.js'
import { CALC_METHODS, computeTimes, tzOffsetHours, withAsr } from '../../src/utils/prayCalc.js'
import { methodOf, PRAYER_KEYS } from '../../src/seo/prayerCity.js'

export const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
export const STORE_KEY = 'mcc_ext_settings'
export const DEFAULTS = Object.freeze({ lang: 'auto', theme: 'auto', asr: 1, place: null })
/** Tapılan koordinat siyahıdakı şəhərə bu qədər yaxındırsa (km), şəhərin özü götürülür */
export const NEAR_CITY_KM = 25
/** Siyahıda olmayan yerin hesab metodu bu məsafəyə qədər ən yaxın şəhərdən götürülür */
export const NEAR_METHOD_KM = 60

const DAY = 86400000
const CITY_BY_ID = new Map(PRAYER_CITIES.map((c) => [c.id, c]))

// ── Ayarlar ──
export function validTz(tz) {
  if (typeof tz !== 'string' || !tz) return false
  try { return Boolean(new Intl.DateTimeFormat('en', { timeZone: tz })) } catch { return false }
}

/** Yazılmış ədəd ("40,39" da olar) → ədəd və ya null; boş sətir 0 SAYILMIR */
export function parseCoord(v, limit) {
  const s = String(v ?? '').trim().replace(',', '.').replace('−', '-')
  if (!/^[+-]?\d+(\.\d+)?$/.test(s)) return null
  const n = Number(s)
  return Math.abs(n) <= limit ? n : null
}

export function normPlace(p) {
  if (!p || typeof p !== 'object') return null
  if (CITY_BY_ID.has(p.id)) return { id: p.id }
  const lat = parseCoord(p.lat, 90)
  const lng = parseCoord(p.lng, 180)
  if (lat === null || lng === null || !validTz(p.tz)) return null
  // ~100 m dəqiqlik namaz vaxtı üçün artıqlaması ilə bəs edir — dəqiq ünvan saxlanılmır
  const r3 = (n) => Math.round(n * 1000) / 1000
  return { lat: r3(lat), lng: r3(lng), tz: p.tz, name: String(p.name || '').trim().slice(0, 60) }
}

export function normSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {}
  return {
    lang: LANGS.includes(s.lang) ? s.lang : 'auto',
    theme: ['light', 'dark'].includes(s.theme) ? s.theme : 'auto',
    asr: Number(s.asr) === 2 ? 2 : 1,
    place: normPlace(s.place),
  }
}

export function readSettings(storage) {
  try { return normSettings(JSON.parse(storage.getItem(STORE_KEY))) } catch { return { ...DEFAULTS } }
}
export function writeSettings(storage, s) {
  try { storage.setItem(STORE_KEY, JSON.stringify(normSettings(s))); return true } catch { return false }
}

/** Dil: seçilibsə o; yoxsa brauzerin dil siyahısında ilk dəstəklənən; heç biri — ingiliscə */
export function pickLang(setting, browserLangs = []) {
  if (LANGS.includes(setting)) return setting
  for (const l of browserLangs) {
    const code = String(l || '').toLowerCase().split(/[-_]/)[0]
    if (LANGS.includes(code)) return code
  }
  return 'en'
}

// ── Yer ──
function haversineKm(a, b, c, d) {
  const R = Math.PI / 180
  const h = Math.sin((c - a) * R / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin((d - b) * R / 2) ** 2
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)))
}
export function nearest(lat, lng) {
  let best = null
  for (const city of PRAYER_CITIES) {
    const km = haversineKm(lat, lng, city.lat, city.lng)
    if (!best || km < best.km) best = { city, km }
  }
  return best
}

/** Cihazın koordinatı → saxlanacaq yer: yaxın şəhər ({ id }) və ya koordinatın özü */
export function placeFromCoords(lat, lng, tz) {
  const n = nearest(lat, lng)
  return n.km <= NEAR_CITY_KM ? { id: n.city.id } : normPlace({ lat, lng, tz })
}

/** Saxlanan yer → hesab üçün { lat, lng, tz, method, city | null, name } və ya null (seçilməyib) */
export function resolvePlace(place, asr = 1) {
  const p = normPlace(place)
  if (!p) return null
  if (p.id) {
    const city = CITY_BY_ID.get(p.id)
    return { lat: city.lat, lng: city.lng, tz: city.tz, method: withAsr(methodOf(city), asr), city, name: '' }
  }
  const n = nearest(p.lat, p.lng)
  const base = n.km <= NEAR_METHOD_KM ? methodOf(n.city) : CALC_METHODS.diyanet
  return { ...p, method: withAsr(base, asr), city: null }
}

// ── Vaxt ──
/** Anın həmin saat qurşağındakı təqvim günü: { year, month, day } */
export function dateIn(tz, now) {
  const parts = {}
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
  for (const p of f.formatToParts(now)) parts[p.type] = p.value
  return { year: +parts.year, month: +parts.month, day: +parts.day }
}
const shiftDay = (g, n) => {
  const d = new Date(Date.UTC(g.year, g.month - 1, g.day) + n * DAY)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
}
const toMin = (s) => (s ? +s.slice(0, 2) * 60 + +s.slice(3) : null)

/**
 * Bir günün vaxtları: [{ key, time: 'HH:MM' | '', at: ms | null }].
 * computeTimes yalnız saat verir: işa gecəyarısından sonraya düşəndə (yay, şimal) `at` növbəti günə keçir.
 */
export function dayTimes(place, g) {
  const off = tzOffsetHours(place.tz, g.year, g.month, g.day)
  const t = computeTimes(g, place.lat, place.lng, off, place.method)
  const base = Date.UTC(g.year, g.month - 1, g.day) - off * 3600000
  const noon = toMin(t.dhuhr)
  return PRAYER_KEYS.map((key) => {
    let m = toMin(t[key])
    if (m !== null && noon !== null) {
      const morning = key === 'fajr' || key === 'sunrise'
      if (morning && m > noon) m -= 1440
      if (!morning && m < noon) m += 1440
    }
    return { key, time: t[key], at: m === null ? null : base + m * 60000 }
  })
}

/**
 * Bu günün cədvəli və növbəti namaz. Günəşin çıxması cədvəldədir, amma namaz sayılmır.
 * next: { key, time, at, dayOffset } — 1 = sabah; −1 = dünənki işa hələ girməyib.
 */
export function schedule(place, now) {
  const today = dateIn(place.tz, now)
  const rows = dayTimes(place, today)
  let next = null
  for (const dayOffset of [-1, 0, 1]) {
    for (const r of dayOffset === 0 ? rows : dayTimes(place, shiftDay(today, dayOffset))) {
      if (r.key === 'sunrise' || r.at === null || r.at <= now) continue
      if (!next || r.at < next.at) next = { ...r, dayOffset }
    }
  }
  return { today, rows, next }
}

/** Qalan vaxt 'SS:DD:SS' — saniyə yuxarı yuvarlanır: sıfıra düşəndə vaxt artıq girib */
export function countdown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const p = (n) => String(n).padStart(2, '0')
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`
}

/** Günün ayəsi — saytla eyni seçim (utils/dailyItems.js: günün nömrəsi % hovuzun uzunluğu) */
export function ayahOfDay(pool, g) {
  const day = Math.floor(Date.UTC(g.year, g.month - 1, g.day) / DAY)
  return pool[((day % pool.length) + pool.length) % pool.length]
}
