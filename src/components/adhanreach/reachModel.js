// ═══════════════════════════════════════════════════════
// /adhan-reach — «Azanın səsi şəhərdə»: səsin yayılmasının SADƏLƏŞDİRİLMİŞ modeli (təmiz funksiyalar)
//
// Səviyyə (dB(A)) dinləyicidə:
//   L(r) = L1 − 20·lg(r / 1 m)            — sferik yayılma: məsafə ikiqat → −6 dB
//          − α·r                          — havada udulma (~5 dB/km, nitqin orta tezlikləri)
//          − A_yer                        — yumşaq torpaq (bağ, tarla, həyət; payı G): ISO 9613-2 sadə düstur
//                                           4,8 − (2·h_m/r)·(17 + 300/r) ≥ 0; mənbə hündürdürsə itki azdır
//          − A_bina                       — binaların arasından keçən yol (ISO 9613-2, əlavə A:
//                                           0,1·B dB hər metr üçün, ən çox 10 dB). Yolun damlardan
//                                           aşağıda qalan hissəsi minarənin hündürlüyündən asılıdır:
//                                           şərəfə nə qədər hündürdürsə, xətt damların üstündən o qədər uzun gedir.
//          − A_külək                      — küləyin sadə düzəlişi: küləyin aşağısında bir az güclü,
//                                           yuxarısında «kölgə zonası» (mənbə hündürdürsə gec başlayır)
// Eşidilmə: siqnal fon küyündən (N) yuxarı və ya az aşağıdırsa (tonlu, melodik səs küyün içində
// −5 dB-də də seçilir) — «eşidilir»; +5 dB və yuxarı — «aydın eşidilir».
//
// Bu, təhsil məqsədli təxmini modeldir: əks olunmalar, temperatur qatları, divarların əks-sədası,
// səsin istiqaməti və insanın eşitməsi nəzərə alınmır. Rəqəmlər real şəhər üçün ölçü deyil.
// ═══════════════════════════════════════════════════════

export const VOICE_DB = 88        // güclü, təlimli səs 1 m-də (dB(A)) — fərziyyə
export const AIR_DB_PER_M = 0.005 // ~5 dB/km
export const EAR_H = 1.5          // dinləyicinin qulağı (m)
export const AUDIBLE_SNR = -5     // «eşidilir» həddi (dB)
export const CLEAR_SNR = 5        // «aydın eşidilir» həddi (dB)
export const HOUSING_CAP = 10     // ISO 9613-2: binalar üçün ən çox 10 dB
export const MAX_R = 6000         // axtarış sərhədi (m)

// Binalar: hündürlük (m), sıxlıq B (sahənin bina ilə örtülmüş payı, 0…1), soft — yumşaq torpağın payı G (0…1)
export const BUILDINGS = {
  open: { h: 0, density: 0, soft: 1 },
  low: { h: 5, density: 0.4, soft: 0.6 },
  dense: { h: 12, density: 0.6, soft: 0 },
}
export const BUILDING_IDS = Object.keys(BUILDINGS)

// Fon küyü (dB(A)) — tipik səviyyələr, fərziyyə
export const NOISE = {
  night: 30,
  day: 45,
  market: 60,
}
export const NOISE_IDS = Object.keys(NOISE)

// Küləyin istiqaməti: dinləyiciyə tərəf əsir (0°), yandan (90°), minarəyə tərəf (180°)
export const WIND_DIRS = { toListener: 0, across: 90, toMinaret: 180 }
export const WIND_IDS = Object.keys(WIND_DIRS)

const clamp = (x, a, b) => Math.min(b, Math.max(a, x))

/** Sferik yayılma itkisi (dB), r ≥ 1 m. */
export function spreadingLoss(r) {
  return 20 * Math.log10(Math.max(1, r))
}

/** Mənbədən dinləyiciyə düz xəttin damlardan aşağıda qalan üfüqi uzunluğu (m). */
export function pathBelowRoofs(r, balconyH, roofH, earH = EAR_H) {
  if (!(roofH > earH) || r <= 0) return 0
  if (balconyH <= roofH) return r
  return (r * (roofH - earH)) / (balconyH - earH)
}

/** Yumşaq torpağın itkisi (dB) — ISO 9613-2 sadə düstur (A-çəkili), yumşaq torpağın payına (G) vurulur. */
export function groundLoss(r, balconyH, buildingId) {
  const b = BUILDINGS[buildingId] || BUILDINGS.open
  if (!b.soft || r <= 0) return 0
  const hm = (balconyH + EAR_H) / 2
  return b.soft * Math.max(0, 4.8 - ((2 * hm) / r) * (17 + 300 / r))
}

/** Binaların əlavə itkisi (dB) — ISO 9613-2 əlavə A: 0,1·B·d_b, ən çox 10 dB. */
export function housingLoss(r, balconyH, buildingId) {
  const b = BUILDINGS[buildingId] || BUILDINGS.open
  if (!b.density) return 0
  return Math.min(HOUSING_CAP, 0.1 * b.density * pathBelowRoofs(r, balconyH, b.h))
}

/**
 * Küləyin düzəlişi (dB; mənfi = səs güclənir).
 * cosφ = 1 — dinləyici küləyin aşağısında, −1 — yuxarısında. speed: m/s.
 * Aşağıda: ən çox −0,5 dB hər m/s üçün; yuxarıda: +1,5 dB hər m/s üçün, «kölgə zonası»
 * 12·√H m-dən sonra başlayır və 300 m ərzində tam gücə çatır.
 */
export function windLoss(r, cosPhi, speed, balconyH) {
  if (!speed) return 0
  if (cosPhi >= 0) return -0.5 * speed * cosPhi * clamp(r / 300, 0, 1)
  const start = 12 * Math.sqrt(Math.max(1, balconyH))
  return 1.5 * speed * -cosPhi * clamp((r - start) / 300, 0, 1)
}

/** Dinləyicidə azanın səviyyəsi, dB(A). */
// r — yerdə üfüqi məsafə (minarənin dibindən); yayılma çəp məsafə ilə hesablanır.
export function levelAt(r, { balconyH, buildings, windSpeed = 0, cosPhi = 1 }) {
  const d = Math.max(1, r)
  const slant = Math.hypot(d, Math.max(0, balconyH - EAR_H))
  return VOICE_DB - spreadingLoss(slant) - AIR_DB_PER_M * slant - groundLoss(d, balconyH, buildings)
    - housingLoss(d, balconyH, buildings) - windLoss(d, cosPhi, windSpeed, balconyH)
}

/** Siqnal/küy nisbəti (dB). */
export function snrAt(r, p) {
  return levelAt(r, p) - (NOISE[p.noise] ?? NOISE.day)
}

// Loqarifmik şəbəkə 1 m … MAX_R (addım 5%) — bir dəfə hesablanır
const GRID = (() => { const g = []; for (let r = 1; r < MAX_R; r *= 1.05) g.push(r); g.push(MAX_R); return g })()

/**
 * Azanın `minSnr`-dən yuxarı eşidildiyi ƏN UZAQ məsafə (m); heç yerdə eşidilmirsə 0.
 * Şəbəkə ilə son uyğun nöqtə tapılır, sonra ikiyə bölmə ilə dəqiqləşdirilir
 * (minarənin dibində səs çəp məsafəyə görə zəif ola bilər — ona görə «ilk kəsişmə» yox, «son»).
 */
export function radiusFor(p, minSnr = AUDIBLE_SNR) {
  const ok = (r) => snrAt(r, p) >= minSnr
  let last = -1
  for (let i = 0; i < GRID.length; i++) if (ok(GRID[i])) last = i
  if (last < 0) return 0
  if (last === GRID.length - 1) return MAX_R
  let lo = GRID[last], hi = GRID[last + 1]
  for (let i = 0; i < 30 && hi - lo > 0.25; i++) {
    const mid = (lo + hi) / 2
    if (ok(mid)) lo = mid; else hi = mid
  }
  return lo
}

/**
 * Yuxarıdan görünüş üçün kontur: `steps` istiqamət üzrə radius (m).
 * Bucaq 0° — şərq (dinləyici tərəfi), saat əqrəbi istiqamətində (SVG-də y aşağı).
 * windDeg — küləyin əsdiyi istiqamət (eyni bucaq sistemi).
 */
export function contour(p, windDeg, minSnr = AUDIBLE_SNR, steps = 72) {
  const out = new Array(steps)
  const w = (windDeg * Math.PI) / 180
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * 2 * Math.PI
    out[i] = { a, r: radiusFor({ ...p, cosPhi: Math.cos(a - w) }, minSnr) }
  }
  return out
}

/** Göstərmək üçün yuvarlaq rəqəm: <100 → 5 m, <1000 → 10 m, sonra 50 m. */
export function roundMeters(r) {
  if (r < 100) return Math.round(r / 5) * 5
  if (r < 1000) return Math.round(r / 10) * 10
  return Math.round(r / 50) * 50
}

/** Dinləyicinin vəziyyəti: 'clear' | 'audible' | 'masked'. */
export function verdict(snr) {
  if (snr >= CLEAR_SNR) return 'clear'
  if (snr >= AUDIBLE_SNR) return 'audible'
  return 'masked'
}

// ── Səs (WebAudio) parametrləri ──
// İstinad: açıq yerdə 20 m-də səviyyə = 1,0 (tam səs). Siqnal və küy eyni şkalada — nisbət qorunur.
export const REF_DB = VOICE_DB - spreadingLoss(20) - AIR_DB_PER_M * 20
const MIN_GAIN = 0.001 // −60 dB

/** Azanın səs gücü (xətti, 0,001…1). */
export function voiceGain(levelDb) {
  return clamp(10 ** ((levelDb - REF_DB) / 20), MIN_GAIN, 1)
}
/** Fon küyünün səs gücü (xətti, ən çox 0,5 — qulağı yormasın). */
export function noiseGain(noiseDb) {
  return clamp(0.5 * 10 ** ((noiseDb - REF_DB) / 20), 0, 0.5)
}
/** Məsafə ilə yumşaq aşağı keçirici süzgəc (Hz): yüksək tezliklər havada daha çox udulur. */
export function lowpassHz(r) {
  return clamp(12000 / (1 + Math.max(0, r) / 150), 700, 12000)
}

// ── Toxumlu küy (sintetik fon küyü, «çəhrayı» küy; xarici fayl yoxdur) ──
export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
/** Çəhrayı küy (Paul Kellet süzgəci), |x| ≤ 1, orta güc ~ −15 dBFS. */
export function pinkNoise(n, seed = 7) {
  const rnd = mulberry32(seed)
  const out = new Float32Array(n)
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  for (let i = 0; i < n; i++) {
    const w = rnd() * 2 - 1
    b0 = 0.99886 * b0 + w * 0.0555179
    b1 = 0.99332 * b1 + w * 0.0750759
    b2 = 0.969 * b2 + w * 0.153852
    b3 = 0.8665 * b3 + w * 0.3104856
    b4 = 0.55 * b4 + w * 0.5329522
    b5 = -0.7616 * b5 - w * 0.016898
    out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
    b6 = w * 0.115926
  }
  let peak = 0
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]))
  if (peak > 1) for (let i = 0; i < n; i++) out[i] /= peak
  return out
}
