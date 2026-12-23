// ═══════════════════════════════════════════════════════
// «Məkkənin üstündə səma — indi» (v7.4, components/MakkahSky.jsx, /qibla → «Səmada»)
//
// • Məkkə vaxtı: Səudiyyə Ərəbistanında yay vaxtı yoxdur — həmişə UTC+3 (Intl lazım deyil).
// • Namaz vaxtları: saytın öz hesabı (utils/prayCalc → computeTimes). Məkkənin rəsmi təqvimi
//   Ümmül-Qura: sübh 18.5°, işa = məğrib + 90 dəq (Ramazanda + 120 dəq), əsr — Şafii (1).
//   CALC_METHODS.abubakr elə bu parametrlərdir (prayCalc.js başlığına bax); Ramazan qaydası burada.
//   Diqqət: /prayer/mecca səhifəsi dünya şəhərləri kimi Diyanət metodu ilə hesablanır — burada
//   məqsədli olaraq Məkkənin öz (Ümmül-Qura) metodu göstərilir.
// • Kəbənin kölgəsi: Günəşin hündürlüyü və azimutu (utils/rasdQibla → shadowAt, Meeus) — kölgə
//   ucunun yerdəyişməsi = hündürlük / tan(alt), Günəşin əks tərəfinə. Kəbə sxematik qutudur
//   (təxmini ölçülər; dəqiq memarlıq planı deyil).
// tests/unit/makkah-sky.test.js
// ═══════════════════════════════════════════════════════
import { computeTimes, CALC_METHODS } from './prayCalc.js'
import { shadowAt, KAABA } from './rasdQibla.js'
import { gregorianToHijri } from './hijri.js'

export { KAABA }
export const MAKKAH_UTC_H = 3
const H = 3600000
const RAD = Math.PI / 180
export const FARD_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']

/** Kəbənin sxematik ölçüləri (m, təxmini): uzun oxu ~330° (şimal-şimal-qərb), hündürlük ~13 m */
export const KAABA_BOX = { long: 12, short: 11, h: 13.1, axis: 330 }

const pad = (n) => String(n).padStart(2, '0')

/** Məkkə saatı: { year, month, day, hh, mm, hm, wd } (UTC+3) */
export function makkahClock(ms) {
  const d = new Date(ms + MAKKAH_UTC_H * H)
  const hh = d.getUTCHours(), mm = d.getUTCMinutes()
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hh, mm, hm: `${pad(hh)}:${pad(mm)}`, wd: d.getUTCDay() }
}

/** Ümmül-Qura metodu həmin Məkkə günü üçün (Ramazanda işa = məğrib + 120 dəq) */
export function ummAlQuraFor(g) {
  let ramadan = false
  try { ramadan = gregorianToHijri(g).month === 9 } catch { /* təqvim yoxdur — adi qayda */ }
  return ramadan ? { ...CALC_METHODS.abubakr, ishaMin: 120 } : CALC_METHODS.abubakr
}

/** Məkkə gününün vaxtları ('HH:MM', Məkkə saatı) */
export function makkahTimes(g) {
  return computeTimes(g, KAABA.lat, KAABA.lng, MAKKAH_UTC_H, ummAlQuraFor(g))
}

/** Məkkə günü + 'HH:MM' → epoch ms */
export function makkahMs(g, hm) {
  const [h, m] = String(hm).split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null
  return Date.UTC(g.year, g.month - 1, g.day, h, m) - MAKKAH_UTC_H * H
}

/** Məkkədə növbəti fərz namazı: { key, hm, ms, times } (bu gün bitibsə — sabahın sübhü) */
export function nextMakkahPrayer(ms) {
  const c = makkahClock(ms)
  const today = { year: c.year, month: c.month, day: c.day }
  const times = makkahTimes(today)
  for (const key of FARD_KEYS) {
    const t = makkahMs(today, times[key])
    if (t != null && t > ms) return { key, hm: times[key], ms: t, times }
  }
  const n = makkahClock(Date.UTC(c.year, c.month - 1, c.day, 12) - MAKKAH_UTC_H * H + 24 * H)
  const tomorrow = { year: n.year, month: n.month, day: n.day }
  const tt = makkahTimes(tomorrow)
  return { key: 'fajr', hm: tt.fajr, ms: makkahMs(tomorrow, tt.fajr), times, tomorrow: true }
}

/** Qabarıq örtük (Andrew monotone chain) — [[x, y], …] saat əqrəbinin əksinə */
export function convexHull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (p.length < 3) return p
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower = [], upper = []
  for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q) }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q) }
  upper.pop(); lower.pop()
  return lower.concat(upper)
}

/** Kəbənin oturacağının künclər (m; x — şərq, y — şimal), mərkəz 0,0 */
export function kaabaBase(box = KAABA_BOX) {
  const a = box.axis * RAD
  const u = [Math.sin(a), Math.cos(a)]          // uzun ox
  const v = [Math.cos(a), -Math.sin(a)]         // ona dik
  const L = box.long / 2, S = box.short / 2
  return [[L, S], [L, -S], [-L, -S], [-L, S]].map(([p, q]) => [u[0] * p + v[0] * q, u[1] * p + v[1] * q])
}

/**
 * Kəbənin kölgəsi bu an. Günəş üfüqdən aşağıdırsa (və ya ≤0.5°) null.
 * → { dir (°, kölgənin istiqaməti), ratio (kölgə / hündürlük), lengthM (yuxarı kənarın kölgəsi divardan neçə m),
 *     alt, az, base, hull } — base/hull metrlə (x şərq, y şimal)
 */
export function kaabaShadow(ms, box = KAABA_BOX) {
  const s = shadowAt(ms, KAABA.lat, KAABA.lng)
  if (!s) return null
  const lengthM = box.h * s.len
  const dx = Math.sin(s.dir * RAD) * lengthM, dy = Math.cos(s.dir * RAD) * lengthM
  const base = kaabaBase(box)
  const hull = convexHull([...base, ...base.map(([x, y]) => [x + dx, y + dy])])
  return { dir: s.dir, ratio: s.len, lengthM, alt: s.alt, az: s.az, base, hull }
}
