// ═══════════════════════════════════════════════════════
// «Günəşi sürüşdür» (components/home/SunDrag) — saf riyaziyyat; tests/unit/sun-drag.test.js
//
// Qövsün eni (0–100 %) günün dəqiqələrinə çevrilir: 8 % — günəş çıxır, 92 % — məğrib
// (PrayerSky → arcPos ilə eyni); kənarlarda şəfəq/alaqaranlıq və gecənin əvvəli.
// Vaxtlar artan sırada deyilsə (yüksək enliklər: işa gecə yarısından sonra) — null: önizləmə yoxdur.
// ═══════════════════════════════════════════════════════
const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
const toMin = (s) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(s || ''))
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN
}
const EDGE = 30          // kənarda gecədən görünən dəqiqələr
export const SUN_STEP = 5

/** { m: {fajr…isha dəqiqə}, start, end, pts } | null */
export function sunRange(times) {
  const m = {}
  let prev = -1
  for (const k of KEYS) {
    m[k] = toMin(times?.[k])
    if (!(m[k] > prev)) return null
    prev = m[k]
  }
  const start = Math.max(0, m.fajr - EDGE)
  const end = start + Math.floor((Math.min(1439, m.isha + EDGE) - start) / SUN_STEP) * SUN_STEP
  if (end <= m.isha) return null
  return { m, start, end, pts: [[0, start], [2, m.fajr], [8, m.sunrise], [92, m.maghrib], [98, m.isha], [100, end]] }
}

const lerp = (v, pts, a, b) => {
  const first = pts[0], last = pts[pts.length - 1]
  if (v <= first[a]) return first[b]
  if (v >= last[a]) return last[b]
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i]
    if (v <= q[a]) return q[a] === p[a] ? q[b] : p[b] + ((v - p[a]) / (q[a] - p[a])) * (q[b] - p[b])
  }
  return last[b]
}
/** Qövsdəki yer (0..100) → dəqiqə; dəqiqə → yer */
export const xToMin = (x, range) => Math.round(lerp(x, range.pts, 0, 1))
export const minToX = (min, range) => lerp(min, range.pts, 1, 0)

/** Sürüşdürgəcin dəyəri: aralıqda və addıma uyğun */
export function clampStep(min, range) {
  const v = Math.min(range.end, Math.max(range.start, min))
  return range.start + Math.round((v - range.start) / SUN_STEP) * SUN_STEP
}

/** Həmin an hansı vaxta düşür: 'night' (sübhdən əvvəl) | 'fajr' | 'sunrise' (zöhrə qədər) | 'dhuhr' | 'asr' | 'maghrib' | 'isha' */
export function windowAt(min, range) {
  let w = 'night'
  for (const k of KEYS) if (min >= range.m[k]) w = k
  return w
}

const p2 = (n) => String(n).padStart(2, '0')
export const hm = (min) => `${p2(Math.floor(min / 60) % 24)}:${p2(min % 60)}`
