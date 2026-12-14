// ═══════════════════════════════════════════════════════
// Dilə görə tarix və rəqəm formatı — Intl-in "az" boşluğunu bağlayan ortaq köməkçi.
//
// Chromium-un yığcam ICU-sunda 'az' lokalı yoxdur: new Intl.DateTimeFormat('az', …) "M12 14, Mon",
// "2026 M12", "Tue 17:26" yazır, rəqəmlər isə "36,472" / "1,419.88" çıxır. Bu modul az üçün
// ay/həftə günü adlarını və rəqəm ayırıcılarını əl ilə qurur (utils/hijri.js-in cədvəlləri,
// viz/format.js ilə eyni qısaltmalar); qalan dillərdə Intl-ə ötürür (davranış dəyişmir).
//
//   dateFormatter(lang, opts).format(date)   — Intl.DateTimeFormat əvəzi (keşlənir; dövrdə yaradılmır)
//   fmtDate(date, lang, opts)                — tək çağırış
//   fmtNum(n, lang, opts, locale?)           — "36 472", "1 419,88", "12,5" (az: NO-BREAK SPACE)
//   numLocale(lang)                          — az olmayan dillər üçün rəqəm lokalı
//
// Dəstəklənən seçimlər (az): weekday, day, month (numeric | 2-digit | short | long), year,
// hour, minute, second, timeZone, dateStyle/timeStyle. az-da həmişə 24 saat.
// ═══════════════════════════════════════════════════════
import { G_MONTHS, WEEKDAYS } from './hijri'

const AZ_MON_SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek']
const AZ_MON_LONG = G_MONTHS.az
const AZ_WD_LONG = WEEKDAYS.az
const AZ_WD_SHORT = ['B.', 'B.e.', 'Ç.a.', 'Ç.', 'C.a.', 'C.', 'Ş.']
// Təqvim başlığı (dar sütun) — CalendarPage-in qısaltmaları
const AZ_WD_NARROW = ['B', 'Be', 'Ça', 'Ç', 'Ca', 'C', 'Ş']
const EN_WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Dil kodu Azərbaycan dilidirmi ('az', 'az-AZ', 'az-Latn-AZ') */
export const isAz = (lang) => typeof lang === 'string' && /^az(?:$|[-_])/i.test(lang)

const pad2 = (n) => String(n).padStart(2, '0')
const cap = (s) => (s ? s.charAt(0).toLocaleUpperCase('az') + s.slice(1) : s)

const STYLE = {
  full: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  long: { day: 'numeric', month: 'long', year: 'numeric' },
  medium: { day: 'numeric', month: 'short', year: 'numeric' },
  short: { day: '2-digit', month: '2-digit', year: 'numeric' },
}
const TSTYLE = { full: { hour: '2-digit', minute: '2-digit', second: '2-digit' }, long: { hour: '2-digit', minute: '2-digit', second: '2-digit' }, medium: { hour: '2-digit', minute: '2-digit', second: '2-digit' }, short: { hour: '2-digit', minute: '2-digit' } }

// Saat qurşağında tarixin hissələri (az üçün) — formatlayıcı qurşaq başına bir dəfə
const tzParts = new Map()
function partsIn(d, timeZone) {
  if (!timeZone) {
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), wd: d.getDay(), h: d.getHours(), mi: d.getMinutes(), s: d.getSeconds() }
  }
  let f = tzParts.get(timeZone)
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    } catch { f = null }
    tzParts.set(timeZone, f)
  }
  if (!f) return partsIn(d, null)
  const o = {}
  for (const p of f.formatToParts(d)) o[p.type] = p.value
  return { y: +o.year, m: +o.month, d: +o.day, wd: Math.max(0, EN_WD.indexOf(o.weekday)), h: (+o.hour) % 24, mi: +o.minute, s: +o.second }
}

/** az tarix/vaxt sətri (CLDR az nümunələri: "14 dekabr 2026, bazar ertəsi", "14.12.2026", "17:26") */
function azFormat(date, opts) {
  const o = { ...(opts.dateStyle ? STYLE[opts.dateStyle] : null), ...(opts.timeStyle ? TSTYLE[opts.timeStyle] : null), ...opts }
  const p = partsIn(date, o.timeZone)
  let ds = ''
  const numMonth = o.month === 'numeric' || o.month === '2-digit'
  if (numMonth) {
    const dd = o.day ? (o.day === '2-digit' || o.year ? pad2(p.d) : String(p.d)) : ''
    const mm = pad2(p.m)
    const yy = o.year ? (o.year === '2-digit' ? pad2(p.y % 100) : String(p.y)) : ''
    ds = [dd, mm, yy].filter(Boolean).join('.')
  } else {
    const mon = o.month === 'long' ? AZ_MON_LONG[p.m - 1] : o.month ? AZ_MON_SHORT[p.m - 1] : ''
    const dd = o.day ? (o.day === '2-digit' ? pad2(p.d) : String(p.d)) : ''
    const yy = o.year ? (o.year === '2-digit' ? pad2(p.y % 100) : String(p.y)) : ''
    ds = [dd, mon, yy].filter(Boolean).join(' ')
    // Tək ay adı və ya "ay il" (təqvim başlığı) — böyük hərflə: "Dekabr 2026"
    if (mon && !dd) ds = cap(ds)
  }
  if (o.weekday) {
    const wd = o.weekday === 'long' ? AZ_WD_LONG[p.wd] : o.weekday === 'narrow' ? AZ_WD_NARROW[p.wd] : AZ_WD_SHORT[p.wd]
    ds = ds ? `${ds}, ${wd}` : wd
  }
  let ts = ''
  if (o.hour !== undefined || o.minute !== undefined) {
    ts = `${pad2(p.h)}:${pad2(p.mi)}`
    if (o.second !== undefined) ts += `:${pad2(p.s)}`
  }
  return [ds, ts].filter(Boolean).join(', ')
}

const dtCache = new Map()
/**
 * Intl.DateTimeFormat əvəzi: { format(date) }. az — əl ilə; başqa dil — Intl (xəta olsa 'en').
 * Formatlayıcı dil+seçim başına keşlənir.
 */
export function dateFormatter(lang, opts = {}) {
  const key = `${lang}|${JSON.stringify(opts)}`
  let f = dtCache.get(key)
  if (f) return f
  if (isAz(lang)) {
    f = { format: (d) => azFormat(d instanceof Date ? d : new Date(d), opts) }
  } else {
    let i
    try { i = new Intl.DateTimeFormat(lang, opts) } catch { i = new Intl.DateTimeFormat('en', opts) }
    f = { format: (d) => i.format(d) }
  }
  if (dtCache.size > 200) dtCache.clear()
  dtCache.set(key, f)
  return f
}

/**
 * Tək tarix: fmtDate(new Date(), 'az', { day: 'numeric', month: 'long' }) → "14 dekabr".
 * locale — az olmayan dillər üçün (verilməsə lang). Başqa dildə Date#toLocaleString ilə gedir —
 * əlavə dilin lokal yamağı (utils/uiText.js → installDateLocale) işləsin. Dövrdə dateFormatter işlət.
 */
export function fmtDate(date, lang, opts = {}, locale) {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(+d)) return ''
  if (isAz(lang)) return dateFormatter('az', opts).format(d)
  try { return d.toLocaleString(locale || lang, opts) } catch { return d.toLocaleString('en', opts) }
}

// ── Rəqəmlər ──
const NUM_LOCALES = { en: 'en-US', ru: 'ru-RU', tr: 'tr-TR', ar: 'ar-u-nu-latn' }
/** az olmayan dillər üçün rəqəm lokalı (ərəbcədə latın rəqəmləri — saytın qalan hissəsi kimi) */
export const numLocale = (lang) => NUM_LOCALES[lang] || lang || 'en-US'

const nfCache = new Map()
function nf(locale, opts) {
  const k = `${locale}|${JSON.stringify(opts || {})}`
  let f = nfCache.get(k)
  if (!f) {
    try { f = new Intl.NumberFormat(locale, opts) } catch { f = new Intl.NumberFormat('en-US', opts) }
    if (nfCache.size > 200) nfCache.clear()
    nfCache.set(k, f)
  }
  return f
}

/**
 * Rəqəm: az — "36 472", "1 419,88", "12,5" (min ayırıcısı NO-BREAK SPACE U+00A0 — sətir
 * "25" ilə "000" arasında qırılmır); başqa dil — Intl (locale verilməsə numLocale(lang)).
 */
export function fmtNum(n, lang, opts, locale) {
  const v = Number(n)
  if (!Number.isFinite(v)) return '—'
  if (isAz(lang)) {
    return nf('en-US', opts).format(v).replace(/,/g, ' ').replace('.', ',')
  }
  return nf(locale || numLocale(lang), opts).format(v)
}
