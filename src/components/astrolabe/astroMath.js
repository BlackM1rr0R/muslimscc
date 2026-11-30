// ═══════════════════════════════════════════════════════
// /astrolabe — usturlabın riyaziyyatı (saf funksiyalar, DOM yoxdur; vahid testi: tests/unit/astrolabe.test.js).
//
// • Stereoqrafik proyeksiya: cənub səma qütbündən göy ekvatoru müstəvisinə (klassik şimal usturlabı).
//   Meyl δ olan nöqtə mərkəzdən r(δ) = R_EQ · tan((90° − δ) / 2) məsafəyə düşür (TDV «Usturlap», Şəkil 3–4).
// • Lövhədə yuxarı = cənub meridianı (günorta), sol = şərq, sağ = qərb; örümçək saat əqrəbi istiqamətində
//   fırlanır. «Saat bucağı» (yuxarıdan saat əqrəbi ilə) — SVG-də rotate(θ) ilə eynidir.
// • Örümçəyin bucağı = yerli ulduz vaxtı (LST); ulduzun saat bucağı H = LST − α.
// • Günəş: il günü üçün qısa düstur (Almanax tipli, ~0.01° dəqiqlik) — sabit il (2025), prerender = ilk render.
// • Hündürlük dairəsi (almukantar) analitik çəkilir: meridiandakı iki nöqtəsi → mərkəz və radius.
// ═══════════════════════════════════════════════════════

export const RAD = Math.PI / 180
export const EPS = 23.44            // ekliptikanın meyli (dərəcə)
export const R_EQ = 100             // ekvatorun radiusu (SVG vahidi)

export const norm360 = (x) => ((x % 360) + 360) % 360
export const wrap180 = (x) => norm360(x + 180) - 180
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))

/** Meyl δ → lövhədə mərkəzdən məsafə */
export const rOfDec = (dec) => R_EQ * Math.tan(((90 - dec) / 2) * RAD)
export const R_CAN = rOfDec(EPS)     // Xərçəng tropiki
export const R_CAP = rOfDec(-EPS)    // Oğlaq tropiki — lövhənin kənarı

/** Saat bucağı (dərəcə, yuxarıdan saat əqrəbi ilə) və radius → [x, y] */
export function polar(ang, r) {
  return [r * Math.sin(ang * RAD), -r * Math.cos(ang * RAD)]
}
/** Ekvatorial (saat bucağı H, meyl δ) → lövhə nöqtəsi */
export const platePt = (H, dec) => polar(H, rOfDec(dec))

/**
 * Hündürlük dairəsi (almukantar): alt hündürlüyü, φ enliyi üçün { cy, r } (mərkəz həmişə şaquli xətt üzərindədir).
 * Meridian boyunca şimal qütbündən cənuba doğru «işarəli qütb məsafəsi» p: cənub nöqtəsi p = 180 − φ − alt,
 * şimal nöqtəsi p = alt − φ (mənfi — qütbün o tayında); y = −R_EQ · tan(p / 2).
 */
export function almucantar(alt, phi) {
  const ys = -R_EQ * Math.tan(((180 - phi - alt) / 2) * RAD)
  const yn = -R_EQ * Math.tan(((alt - phi) / 2) * RAD)
  return { cy: (ys + yn) / 2, r: Math.abs(ys - yn) / 2 }
}

/** Zenit nöqtəsi lövhədə */
export const zenithPt = (phi) => [0, -R_EQ * Math.tan(((90 - phi) / 2) * RAD)]

/** Üfüqi (alt, az — cənubdan qərbə) → ekvatorial [H, δ] */
export function altazToEq(alt, az, phi) {
  const a = alt * RAD, A = az * RAD, p = phi * RAD
  const sd = Math.sin(a) * Math.sin(p) - Math.cos(a) * Math.cos(p) * Math.cos(A)
  const d = Math.asin(clamp(sd, -1, 1))
  const H = Math.atan2(Math.sin(A) * Math.cos(a), Math.cos(p) * Math.sin(a) + Math.sin(p) * Math.cos(a) * Math.cos(A))
  return [H / RAD, d / RAD]
}

/** Azimut xətti (zenitdən üfüqə qədər) — SVG yolu. az: şimaldan saat əqrəbi ilə (0 = şimal, 90 = şərq). */
export function azimuthPath(azN, phi) {
  const pts = []
  for (let alt = 0; alt <= 90; alt += 3) {
    const [H, d] = altazToEq(alt, norm360(azN + 180), phi)
    if (d < -EPS - 1) continue
    pts.push(platePt(H, d))
  }
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')
}

/** Hündürlük: sin a = sin φ sin δ + cos φ cos δ cos H */
export function altitude(H, dec, phi) {
  const s = Math.sin(phi * RAD) * Math.sin(dec * RAD) + Math.cos(phi * RAD) * Math.cos(dec * RAD) * Math.cos(H * RAD)
  return Math.asin(clamp(s, -1, 1)) / RAD
}

/** Verilmiş hündürlüyə çatan saat bucağı |H| (dərəcə); çatmırsa null */
export function hourAngleFor(alt, dec, phi) {
  const c = (Math.sin(alt * RAD) - Math.sin(phi * RAD) * Math.sin(dec * RAD)) / (Math.cos(phi * RAD) * Math.cos(dec * RAD))
  if (c < -1 || c > 1) return null
  return Math.acos(c) / RAD
}

/** İlin n-ci günü (1–365, 2025-ci il, günorta) üçün Günəş: { lon, ra, dec } dərəcə ilə */
export function sunForDay(n) {
  const d = 9131 + n // J2000-dən gün (2025-01-01 = 9132-nin günortası)
  const g = (357.529 + 0.98560028 * d) * RAD
  const q = 280.459 + 0.98564736 * d
  const L = norm360(q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g))
  const e = 23.439 * RAD
  const ra = norm360(Math.atan2(Math.cos(e) * Math.sin(L * RAD), Math.cos(L * RAD)) / RAD)
  const dec = Math.asin(Math.sin(e) * Math.sin(L * RAD)) / RAD
  return { lon: L, ra, dec }
}

/** Ekliptika üzərində λ uzunluqlu nöqtə — örümçəyin öz koordinatında (LST = 0) */
export function eclPt(lon) {
  const e = EPS * RAD, L = lon * RAD
  const ra = norm360(Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / RAD)
  const dec = Math.asin(Math.sin(e) * Math.sin(L)) / RAD
  return platePt(-ra, dec)
}
/** Ekliptika dairəsi örümçəkdə: { cx, r } (y = 0) */
export const ECLIPTIC = { cx: (R_CAP - R_CAN) / 2, r: (R_CAP + R_CAN) / 2 }

/** Ulduz (α, δ) örümçəyin öz koordinatında */
export const retePt = (ra, dec) => platePt(-ra, dec)

/** Nöqtəni saat əqrəbi ilə θ dərəcə fırlat */
export function rotPt([x, y], th) {
  const c = Math.cos(th * RAD), s = Math.sin(th * RAD)
  return [x * c - y * s, x * s + y * c]
}

/** Həqiqi günəş vaxtı (saat, 0–24): günorta = Günəş meridianda */
export const solarHours = (Hsun) => norm360(Hsun + 180) / 15
/** Saat (0–24) → «HH:MM» */
export function hhmm(h) {
  let m = Math.round(norm360(h * 15) / 15 * 60) % 1440
  if (m < 0) m += 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
/** Kənar şkala: xətkeşin (rule) bucağı → günəş vaxtı. Yuxarı = 12, sağ = 18, aşağı = 24, sol = 6. */
export const ruleHours = (ang) => solarHours(ang)

/** Yerli ulduz vaxtı: ulduz verilmiş hündürlükdə, şərqdə (east=true) və ya qərbdə */
export function lstForStarAlt(star, alt, phi, east) {
  const H = hourAngleFor(alt, star.dec, phi)
  if (H == null) return null
  return norm360(star.ra + (east ? -H : H))
}

/**
 * Əsrin hündürlüyü (tarixi qayda, TDV «İlm-i mîkāt»): kölgə = k · boy + günorta kölgəsi.
 * Günorta hündürlüyü h0 = 90 − |φ − δ|; günorta kölgəsi = cot h0; əsr: tan a = 1 / (k + cot h0).
 */
export function asrAltitude(k, phi, dec) {
  const h0 = 90 - Math.abs(phi - dec)
  const s0 = 1 / Math.tan(h0 * RAD)
  return Math.atan(1 / (k + s0)) / RAD
}
export const noonAltitude = (phi, dec) => 90 - Math.abs(phi - dec)

/** İl günü → [ay (0–11), gün] (2025, sıçrayışsız il) */
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
export function dayToMonthDay(n) {
  let d = Math.max(1, Math.min(365, Math.round(n)))
  for (let m = 0; m < 12; m++) {
    if (d <= MONTH_DAYS[m]) return [m, d]
    d -= MONTH_DAYS[m]
  }
  return [11, 31]
}
