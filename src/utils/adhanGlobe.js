// ═══════════════════════════════════════════════════════
// Azan qlobusu (components/prayer/AdhanGlobe.jsx) — saf astronomik hesab (tests/unit/adhan-globe.test.js)
//
// «İndi harada azan oxunur» xətləri — günəşin hündürlüyü həmin vaxtın bucağına bərabər olan nöqtələr:
//   sübh    — günəş −18°-dən yuxarı qalxır (səhər tərəfi, günəşdən qərbdə)
//   zöhr    — günəşin meridianı (günorta)
//   əsr     — kölgə = cismin hündürlüyü + günorta kölgəsi (Şafii, k=1; Hənəfi, k=2) — günortadan sonra
//   məğrib  — günəş −0.833°-dən aşağı enir (axşam tərəfi, günəşdən şərqdə)
//   işa     — günəş −17°-dən aşağı enir
// Bucaqlar utils/solar.adhanAt və utils/prayCalc ilə eynidir; günəşin yeri utils/solar.subsolar-dandır.
// Şəbəkə yoxdur. Xətlər GeoJSON MultiLineString kimi qaytarılır (d3-geo böyük dairə ilə çəkir —
// 180° meridianında «sıçrayış» olmur).
// ═══════════════════════════════════════════════════════
import { subsolar, sunAltitude, adhanAt } from './solar'

const RAD = Math.PI / 180
export const GLOBE_PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
export const PRAYER_ALT = { fajr: -18, maghrib: -0.833, isha: -17 }

const norm = (lng) => ((((lng + 180) % 360) + 360) % 360) - 180

/** Əsr anında günəşin hündürlüyü (dərəcə): cot(h) = k + tan|φ − δ| */
export function asrAltitude(lat, decl, k = 1) {
  return Math.atan(1 / (k + Math.tan(Math.abs(lat - decl) * RAD))) / RAD
}

/** Günəş `alt` hündürlüyündə olanda saat bucağı (dərəcə, 0…180); heç vaxt olmursa — null */
export function hourAngle(alt, lat, decl) {
  const c = (Math.sin(alt * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) / (Math.cos(lat * RAD) * Math.cos(decl * RAD))
  if (!Number.isFinite(c) || c < -1 || c > 1) return null
  return Math.acos(c) / RAD
}

/** Verilmiş enlikdə namaz xəttinin uzunluğu (dərəcə) və ya null (qütb gecəsi/günü) */
export function lineLngAt(prayer, ms, lat, asrFactor = 1) {
  const [sl, decl] = subsolar(ms)
  if (prayer === 'dhuhr') return 90 - Math.abs(lat - decl) > 0 ? norm(sl) : null
  if (prayer === 'asr') {
    const h = hourAngle(asrAltitude(lat, decl, asrFactor), lat, decl)
    return h == null ? null : norm(sl + h)
  }
  const h = hourAngle(PRAYER_ALT[prayer], lat, decl)
  if (h == null) return null
  // Saat bucağı şərqə müsbətdir: şərqdəki yer günortanı keçib (axşam), qərbdəki — səhərdədir
  return norm(prayer === 'fajr' ? sl - h : sl + h)
}

/**
 * Bu an bütün xətlər: { fajr|dhuhr|asr|maghrib|isha: MultiLineString }
 * step — enlik addımı (dərəcə); qütb yaxınında xətt kəsilirsə ayrı hissələrə bölünür.
 */
export function adhanLines(ms, { step = 2, asrFactor = 1, maxLat = 84 } = {}) {
  const out = {}
  for (const p of GLOBE_PRAYERS) {
    const parts = []
    let cur = []
    for (let lat = -maxLat; lat <= maxLat + 1e-9; lat += step) {
      const lng = lineLngAt(p, ms, lat, asrFactor)
      if (lng == null) { if (cur.length > 1) parts.push(cur); cur = []; continue }
      cur.push([+lng.toFixed(3), +lat.toFixed(3)])
    }
    if (cur.length > 1) parts.push(cur)
    out[p] = { type: 'MultiLineString', coordinates: parts }
  }
  return out
}

/**
 * Şəhərdə hazırda (±win dəq) hansı azan oxunur — adhanAt + əsr.
 * Əsr: günəş günortadan sonra əsr hündürlüyündən aşağı enir.
 */
export function callingAt(ms, lat, lng, { win = 3, asrFactor = 1 } = {}) {
  const a = adhanAt(ms, lat, lng, win)
  if (a) return a
  const [, decl] = subsolar(ms)
  const h = asrAltitude(lat, decl, asrFactor)
  const a0 = sunAltitude(ms - win * 60000, lat, lng), a1 = sunAltitude(ms + win * 60000, lat, lng)
  return a0 >= h && a1 < h ? 'asr' : null
}

/** Qlobusun mərkəzi: məğrib xətti öndə (günəşin ~90° şərqi) + istifadəçinin fırlatması */
export function globeCenter(ms, spinDeg = 0, tilt = 18) {
  const [sl] = subsolar(ms)
  return [norm(sl + 90 + spinDeg), Math.max(-60, Math.min(60, tilt))]
}
