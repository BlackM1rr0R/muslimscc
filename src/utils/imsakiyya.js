// ═══════════════════════════════════════════════════════
// Çap olunan imsakiyyə (/ramadan) — məscidin adı, qısa sətir və paylaşma keçidi (saf hissə)
//
//   muslim_cc_imsakiyya_v1 { n: ad, l: sətir } — YALNIZ bu cihaz (utils/userBackup → EXCLUDE_KEYS)
//   Keçid: /ramadan#imsakiyya?c=Baku&n=…&l=…  (siyahıda olmayan yer: p=lat,lng,tz,ölkə & t=yerin adı; a=2 — Hənəfi əsri)
//
// Mətn #hissədədir — serverə (və jurnala) getmir. Ad və sətir uzunluqla məhdudlaşır, idarəedici və
// istiqamət (bidi) simvolları silinir; React onu adi mətn kimi göstərir (HTML / keçid yaranmır).
// tests/unit/imsakiyya.test.js
// ═══════════════════════════════════════════════════════
export const IMS_KEY = 'muslim_cc_imsakiyya_v1'
export const IMS_HASH = 'imsakiyya'
export const NAME_MAX = 60
export const LINE_MAX = 90
const PLACE_MAX = 80

const safeStorage = () => { try { return globalThis.localStorage } catch { return null } }

/** Bir sətirlik təmiz mətn: idarəedici / sıfır enli / bidi simvolları silinir, boşluqlar yığılır */
export function cleanLine(v, max) {
  if (typeof v !== 'string') return ''
  // Uzunluq simvol üzrə kəsilir — surroqat cütü yarıda qalmasın
  return [...v.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '').replace(/\s+/g, ' ').trim()]
    .slice(0, max).join('').trim()
}

export const cleanSheet = (o) => ({ n: cleanLine(o?.n, NAME_MAX), l: cleanLine(o?.l, LINE_MAX) })

export function readSheet(storage = safeStorage()) {
  try { return cleanSheet(JSON.parse(storage?.getItem(IMS_KEY) || 'null')) } catch { return { n: '', l: '' } }
}

export function writeSheet(o, storage = safeStorage()) {
  const v = cleanSheet(o)
  try { if (v.n || v.l) storage?.setItem(IMS_KEY, JSON.stringify(v)); else storage?.removeItem(IMS_KEY) } catch { /* yaddaş bağlıdır */ }
  return v
}

/** Paylaşma keçidinin #hissəsi (başında # yoxdur). loc — getPrayerLocation() formatı */
export function sheetHash(sheet, loc, placeName = '') {
  const s = cleanSheet(sheet)
  const q = new URLSearchParams()
  if (loc?.id && !loc.isCustom) q.set('c', loc.id)
  else if (loc) {
    // MƏXFİLİK: yer GPS-dən ola bilər — keçiddə 2 onluq (~1 km), api/push ilə eyni; vaxta təsiri saniyələrdir
    const r2 = (v) => Math.round(Number(v) * 100) / 100
    q.set('p', [r2(loc.lat), r2(loc.lng), loc.tz, loc.country || ''].join(','))
    q.set('t', cleanLine(placeName, PLACE_MAX))
  }
  if (Number(loc?.asr) === 2) q.set('a', '2')
  if (s.n) q.set('n', s.n)
  if (s.l) q.set('l', s.l)
  return `${IMS_HASH}?${q}`
}

/** location.hash → { city?, place?, asr, sheet } | null (keçid deyil / yer yoxdur) */
export function parseSheetHash(hash) {
  const m = new RegExp(`^#?${IMS_HASH}\\?(.{1,1500})$`).exec(String(hash || ''))
  if (!m) return null
  const q = new URLSearchParams(m[1])
  const out = { asr: q.get('a') === '2' ? 2 : 1, sheet: cleanSheet({ n: q.get('n') || '', l: q.get('l') || '' }) }
  const city = q.get('c') || ''
  if (/^[\p{L}\d .'_-]{1,40}$/u.test(city)) return { ...out, city }
  const p = (q.get('p') || '').split(',')
  const lat = Number(p[0]), lng = Number(p[1])
  if (p.length !== 4 || !p[0] || !p[1] || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || !/^[\w+/-]{1,64}$/.test(p[2])) return null
  const name = cleanLine(q.get('t') || '', PLACE_MAX)
  return name ? { ...out, place: { lat, lng, tz: p[2], country: /^[A-Z]{2}$/.test(p[3]) ? p[3] : '', name } } : null
}
