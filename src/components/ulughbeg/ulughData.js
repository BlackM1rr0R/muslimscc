// ═══════════════════════════════════════════════════════
// /ulugh-beg-observatory — məlumat, mənbələr və meridian qövsünün riyaziyyatı (saf funksiyalar).
// • Günəşin meyli: astrolabe/astroMath.js → sunForDay (il günü, 2025). Günorta hündürlüyü: noonAltitude = 90° − |φ − δ|.
// • Qövs: mərkəzi (dəlik) cənub ucundadır; hündürlüyü a olan Günəşin şüası mərkəzdən şimala və aşağı gedir →
//   qövsdəki nöqtə (R·cos a şimala, R·sin a aşağı). 90° — dəliyin düz altı (yerin altı), 0° — dəliklə eyni səviyyə.
// • Radius: TDV «təxminən 40 m» (başqa mənbələr 40,04 və ~36 m) → hesablar R = 40 m ilə, «təxminən».
// • Enlik: Vikipediyanın koordinatı 39°40′30″, yuvarlaq 39,67° (TDV: rəsədxananın öz ölçüsü 39°37′33″).
// • Mübahisə: «sekstant» (60°) yoxsa «kvadrant» (90°) — hər ikisi göstərilir, seçim istifadəçinindir.
// Mənbələr fərqlidirsə mətndə hər ikisi deyilir. Mətnlər: ulughText.js.
// ═══════════════════════════════════════════════════════
import { RAD, sunForDay, noonAltitude } from '../astrolabe/astroMath.js'

export const UB_SRC = {
  tdvObs: { label: 'TDV İslâm Ansiklopedisi — Semerkant Rasathânesi', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/semerkant-rasathanesi' },
  tdvZij: { label: 'TDV İslâm Ansiklopedisi — Zîc-i Uluğ Bey', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/zic-i-ulug-bey' },
  uw: { label: 'University of Washington, Silk Road Seattle — Ulugh Beg and His Observatory', lang: 'en', url: 'https://depts.washington.edu/silkroad/cities/uz/samarkand/obser.html' },
  macTutor: { label: 'MacTutor (University of St Andrews) — Ulugh Beg', lang: 'en', url: 'https://mathshistory.st-andrews.ac.uk/Biographies/Ulugh_Beg/' },
  wObs: { label: 'Wikipedia — Ulugh Beg Observatory', lang: 'en', url: 'https://en.wikipedia.org/wiki/Ulugh_Beg_Observatory' },
  wUlugh: { label: 'Wikipedia — Ulugh Beg', lang: 'en', url: 'https://en.wikipedia.org/wiki/Ulugh_Beg' },
  wZij: { label: 'Wikipedia — Zij-i Sultani', lang: 'en', url: 'https://en.wikipedia.org/wiki/Zij-i_Sultani' },
  unesco: { label: 'UNESCO — Samarkand: Crossroad of Cultures', lang: 'en', url: 'https://whc.unesco.org/en/list/603/' },
}
export const srcList = (ids) => ids.map(id => UB_SRC[id]).filter(Boolean)

export const UB_LAT = 39.67
export const UB_R = 40
/** 1° qövsdə neçə metr (R = 40 m) */
export const M_PER_DEG = UB_R * RAD

/** İl günü → { dec, alt } (günorta, dərəcə) */
export function noonOf(day, lat = UB_LAT) {
  const { dec } = sunForDay(day)
  return { dec, alt: noonAltitude(lat, dec) }
}

const ALTS = Array.from({ length: 365 }, (_, i) => noonOf(i + 1).alt)
export const ALT_MIN = Math.min(...ALTS)
export const ALT_MAX = Math.max(...ALTS)
export const DAY_MIN = ALTS.indexOf(ALT_MIN) + 1
export const DAY_MAX = ALTS.indexOf(ALT_MAX) + 1

/**
 * Qövsdən oxunan hündürlük → ilin günləri (yüksələn və enən yarım ildə ən yaxın gün).
 * → { up, down }: up — Günəş yüksəlir (qışdan yaya), down — enir. Gündönümündə ikisi üst-üstə düşür.
 */
export function daysFor(alt) {
  let up = DAY_MIN, down = DAY_MAX
  const best = (from, n) => {
    let b = from, bd = Infinity
    for (let i = 0; i <= n; i++) {
      const d = ((from - 1 + i) % 365) + 1
      const diff = Math.abs(ALTS[d - 1] - alt)
      if (diff < bd - 1e-9) { bd = diff; b = d }
    }
    return b
  }
  const rise = (DAY_MAX - DAY_MIN + 365) % 365
  up = best(DAY_MIN, rise)
  down = best(DAY_MAX, 365 - rise)
  return { up, down }
}

/** Əvvəlki günə görə işıq ləkəsinin qövsdə sürüşməsi (sm, + yuxarı hündürlüyə doğru) */
export function shiftCm(day) {
  const prev = day === 1 ? 365 : day - 1
  return (ALTS[day - 1] - ALTS[prev - 1]) * M_PER_DEG * 100
}

/** Günəş yüksəlir (+1) ya enir (−1)? */
export const trend = (day) => (shiftCm(day) >= 0 ? 1 : -1)

/** İki gündönümü oxunuşundan: ekliptikanın meyli = fərqin yarısı; enlik = 90° − orta */
export const OBLIQUITY = (ALT_MAX - ALT_MIN) / 2
export const LAT_FROM_READINGS = 90 - (ALT_MAX + ALT_MIN) / 2

/** Onluq dərəcə → «39° 40′» */
export function degMin(x) {
  const s = x < 0 ? '−' : ''
  let m = Math.round(Math.abs(x) * 60)
  const d = Math.floor(m / 60)
  m -= d * 60
  return `${s}${d}° ${String(m).padStart(2, '0')}′`
}

// ── SVG həndəsəsi (1 m = K vahid). Dəlik C; sağ — şimal. ──
export const VIEW = { w: 520, h: 520 }
const K = 10.6
export const C = { x: 46, y: 56 }
export const GROUND_Y = C.y + 29 * K   // yer səthi: dəlikdən ~29 m aşağı (bina ~30 m — TDV; sxematik)
export function arcPt(alt, r = UB_R) {
  return [+(C.x + r * K * Math.cos(alt * RAD)).toFixed(1), +(C.y + r * K * Math.sin(alt * RAD)).toFixed(1)]
}
export function arcPath(a0, a1, r = UB_R) {
  const [x0, y0] = arcPt(a0, r), [x1, y1] = arcPt(a1, r)
  return `M${x0} ${y0} A${r * K} ${r * K} 0 0 1 ${x1} ${y1}`
}
// «sekstant» — 60°-lik qövs (20°–80°: yalnız şəkil seçimidir, mənbə dəqiq hədd vermir); «kvadrant» — 90°
export const UB_FORMS = { sextant: [20, 80], quadrant: [0, 90] }

// Hazır günlər (2025): yaz bərabərliyi, yay gündönümü, payız bərabərliyi, qış gündönümü
export const UB_PRESETS = [
  { id: 'spring', day: 79 },
  { id: 'summer', day: DAY_MAX },
  { id: 'autumn', day: 265 },
  { id: 'winter', day: DAY_MIN },
]

export const UB_ARC_FACTS = [
  { id: 'size', src: ['tdvObs', 'wObs', 'wUlugh'] },
  { id: 'debate', src: ['uw', 'wObs', 'macTutor', 'tdvObs'] },
  { id: 'scale', src: ['wObs', 'uw'] },
  { id: 'light', src: ['uw'] },
  { id: 'results', src: ['tdvObs', 'uw'] },
]
export const UB_ZIJ_FACTS = [
  { id: 'date', src: ['tdvObs', 'tdvZij', 'wZij'] },
  { id: 'books', src: ['tdvZij'] },
  { id: 'stars', src: ['tdvZij', 'macTutor', 'wZij', 'tdvObs'] },
  { id: 'sine', src: ['tdvZij'] },
  { id: 'people', src: ['tdvObs'] },
  { id: 'spread', src: ['tdvZij', 'tdvObs'] },
]
export const UB_HISTORY = [
  { id: 'build', src: ['tdvObs', 'macTutor'] },
  { id: 'building', src: ['tdvObs', 'macTutor'] },
  { id: 'end', src: ['tdvObs', 'wObs', 'uw'] },
  { id: 'found', src: ['tdvObs', 'wObs'] },
  { id: 'today', src: ['uw', 'unesco'] },
]
