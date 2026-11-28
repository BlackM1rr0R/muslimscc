// ═══════════════════════════════════════════════════════
// Sinus rübü (rubʿ al-mujayyab, /sine-quadrant) — alətin öz həndəsəsi, saf hesab
// (tests/unit/sine-quadrant.test.js)
//
// Rüb: radiusu R = 60 hissə olan dörddəbir dairə. Mərkəz — küncdə; bir kənar (x) üfüqi
// oxlardır, nişangahlı kənar (y) ona perpendikulyardır. İp mərkəzdən qövsə doğru gedir;
// ipin x kənarı ilə bucağı = Günəşin hündürlüyü h. İpdəki muncuq (r hissə) şəbəkədə
// (r·cos h, r·sin h) nöqtəsinə düşür: sin h = y / 60, kölgə nisbəti = x / y = ctg h.
//
// Əsr: muncuq "çubuq xətti" y = G üzərinə qoyulur → x = G·L0 (günorta kölgəsi, G boyunda).
// Həmin xətt boyunca k·G əlavə olunur (k = 1 — Şafii/standart, k = 2 — Hənəfi); ipi bu
// nöqtədən keçirəndə ip əsrin hündürlüyünü göstərir: tg h = G / (G·L0 + k·G).
// Hündürlük → vaxt: cos t = (sin h − sin φ sin δ) / (cos φ cos δ), əsr = günorta + t / 15°.
// Günəşin yeri saytın Meeus kodundandır (utils/asrShadow → rasdQibla).
// ═══════════════════════════════════════════════════════
import { asrDay } from '../../utils/asrShadow'
import { sunEq } from '../../utils/rasdQibla'

export const R = 60
const RAD = Math.PI / 180
const H = 3600000

/** İpin h bucağında, mərkəzdən r hissə uzaqdakı nöqtə (şəbəkə koordinatı) */
export function pointOn(alt, r = R) {
  return { x: r * Math.cos(alt * RAD), y: r * Math.sin(alt * RAD) }
}

/** Şəbəkə nöqtəsindən ipin bucağı (0…90°) və radiusu */
export function polarOf(x, y) {
  const a = Math.atan2(Math.max(0, y), Math.max(0, x)) / RAD
  return { alt: Math.max(0, Math.min(90, a)), r: Math.hypot(x, y) }
}

/** sin h — 60 hissədə (rübün "cayb" oxunuşu) */
export const sineParts = (alt) => R * Math.sin(alt * RAD)
/** cos h — 60 hissədə */
export const cosineParts = (alt) => R * Math.cos(alt * RAD)

/** Kölgə nisbəti (çubuğun boyu = 1): ctg h; Günəş üfüqdədirsə null */
export const shadowRatio = (alt) => (alt > 0.05 ? 1 / Math.tan(alt * RAD) : null)

/** 60-lıq (altmışlıq) yazı: 30.5 → "30;30" */
export function sexagesimal(x) {
  if (x == null || !Number.isFinite(x)) return '—'
  let d = Math.floor(x), m = Math.round((x - d) * 60)
  if (m === 60) { d += 1; m = 0 }
  return `${d};${String(m).padStart(2, '0')}`
}

// Çubuq xəttinin hündürlüyü (hissə): əsr nöqtəsi (G·(L0 + k)) rübün içinə sığsın
const GNOMONS = [30, 24, 20, 15, 12, 10, 8, 6, 5, 4, 3, 2, 1]
export function gnomonFor(L0, k) {
  if (L0 == null || !Number.isFinite(L0)) return null
  for (const g of GNOMONS) {
    const x = g * (L0 + k)
    if (Math.hypot(x, g) <= R - 2) return g
  }
  return null
}

/** Əsrin hündürlüyü qaydadan (müqayisə üçün): ctg h = ctg h₀ + k */
export const asrAltitude = (altNoon, k) => Math.atan(1 / (1 / Math.tan(altNoon * RAD) + k)) / RAD

/**
 * Rübün həndəsəsi ilə əsr: günorta hündürlüyü → çubuq xətti, kölgə nöqtələri və əsrin hündürlüyü.
 * → { G, L0, xNoon, xAsr, altAsr, rNoon, rAsr } və ya null (Günəş çox alçaqdır)
 */
export function asrByQuadrant(altNoon, k) {
  if (!(altNoon > 0.3)) return null
  const L0 = 1 / Math.tan(altNoon * RAD)
  const G = gnomonFor(L0, k)
  if (!G) return null
  const xNoon = G * L0
  const xAsr = xNoon + k * G
  const altAsr = Math.atan2(G, xAsr) / RAD
  return { G, L0, xNoon, xAsr, altAsr, rNoon: Math.hypot(xNoon, G), rAsr: Math.hypot(xAsr, G) }
}

/** Saat bucağı t (°) — Günəş günortadan sonra h hündürlüyündə; mümkün deyilsə null */
export function hourAngle(alt, lat, dec) {
  const c = (Math.sin(alt * RAD) - Math.sin(lat * RAD) * Math.sin(dec * RAD)) / (Math.cos(lat * RAD) * Math.cos(dec * RAD))
  if (!Number.isFinite(c) || c < -1 || c > 1) return null
  return Math.acos(c) / RAD
}

/** Hündürlük → günortadan sonrakı an (ms). Meyl əvvəl günortada, sonra tapılan anda (bir təkrar). */
export function altToTime(alt, noon, lat) {
  let dec = sunEq(noon).dec
  let t = hourAngle(alt, lat, dec)
  if (t == null) return null
  dec = sunEq(noon + (t / 15) * H).dec
  t = hourAngle(alt, lat, dec)
  if (t == null) return null
  return { ms: Math.round(noon + (t / 15) * H), t, dec }
}

/**
 * Bugünkü bütün hesab (dayStart — şəhərin yerli gününün UTC başlanğıcı, utils/asrShadow.localDayStart).
 * → { noon, altNoon, dec, q: asrByQuadrant, asr: ms, t } və ya { noon, altNoon, polar: true }
 */
export function quadrantAsr(dayStart, lat, lng, k = 1) {
  const day = asrDay(dayStart, lat, lng)
  const q = asrByQuadrant(day.altNoon, k)
  if (!q) return { noon: day.noon, altNoon: day.altNoon, polar: true }
  const r = altToTime(q.altAsr, day.noon, lat)
  if (!r) return { noon: day.noon, altNoon: day.altNoon, polar: true }
  return { noon: day.noon, altNoon: day.altNoon, dec: sunEq(day.noon).dec, decAsr: r.dec, q, asr: r.ms, t: r.t }
}

/** 'HH:MM' fərqi dəqiqə ilə (a − b); biri yoxdursa null */
export function minutesDiff(a, b) {
  const m = (s) => { const x = /^(\d{1,2}):(\d{2})/.exec(s || ''); return x ? +x[1] * 60 + +x[2] : null }
  const A = m(a), B = m(b)
  if (A == null || B == null) return null
  let d = A - B
  if (d > 720) d -= 1440
  if (d < -720) d += 1440
  return d
}
