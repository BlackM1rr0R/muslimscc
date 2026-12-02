// ═══════════════════════════════════════════════════════
// /water-clock — əl-Cəzərinin «qala saatı»: məlumat və saf fizika modeli (dildən asılı olmayan hissə).
// QAYDA: hər iddianın mənbəsi var (WC_SRC). Canlı fiqurlar (qapılardakı fiqurlar, quşlar, musiqiçilər) çəkilmir —
// yalnız mexanizm. Namaz vaxtı barədə iddia yoxdur.
//
// MODEL: d — üzgəcin endiyi yolun payı (0..1), çəndəki su səviyyəsi = 1 − d (çən silindrdir).
// • Klapan kamerası işləyir: kamerada səviyyə sabit → axın sabit → dd/dt = 1/D (D — günün uzunluğu, dəqiqə).
// • Klapan çıxarılıb (müqayisə): su adi deşikdən axır, Torriçelli: axın ∝ √səviyyə →
//   dd/dt = (2/D)·√(1−d); yəni s = √(1−d) xətti azalır, çən yenə D müddətinə boşalır.
// • Saat n vurulur, d = n/12 olanda (arabanın yolu = üzgəcin yolu; diskin fırlanması 180°·d).
// Sadələşdirmə: sürtünmə, suyun istiliyi, üzgəcin həcmi və iplərin uzanması nəzərə alınmır.
// ═══════════════════════════════════════════════════════

export const WC_SRC = {
  castle: { label: 'Muslim Heritage — Al-Jazari’s Castle Water Clock: Analysis of its Components and Functioning', lang: 'en', url: 'https://muslimheritage.com/al-jazaris-castle-water-clock/' },
  tdv: { label: 'TDV İslâm Ansiklopedisi — Cezerî, İsmâil b. Rezzâz', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/cezeri-ismail-b-rezzaz' },
  jayrun: { label: 'Muslim Heritage — When Ridhwan al-Sa’ati Anteceded Big Ben by More than Six Centuries', lang: 'en', url: 'https://muslimheritage.com/ridhwan-al-saati-anteceded-big-ben/' },
  fez: { label: 'Wikipedia — Dar al-Magana', lang: 'en', url: 'https://en.wikipedia.org/wiki/Dar_al-Magana' },
}

export const HOURS = 12
/** Günün uzunluğu (dəqiqə) — yalnız nümunə dəyərlər */
export const DAYS = { short: 600, equal: 720, long: 840 }
export const DAY_IDS = ['short', 'equal', 'long']
const EPS = 1e-9

export const START = Object.freeze({ d: 0, min: 0, log: Object.freeze([]) })

/** d-dən d2-yə enmək üçün lazım olan dəqiqə */
export function minutesTo(d, d2, D, valve) {
  if (d2 <= d) return 0
  return valve ? (d2 - d) * D : (Math.sqrt(1 - d) - Math.sqrt(Math.max(0, 1 - d2))) * D
}

/** dt dəqiqə sonra üzgəcin yolu */
export function dropAfter(d, dt, D, valve) {
  if (valve) return Math.min(1, d + dt / D)
  const s = Math.max(0, Math.sqrt(1 - d) - dt / D)
  return 1 - s * s
}

/** Vəziyyəti dt dəqiqə irəli aparır. log — hər saatın uzunluğu (dəqiqə), vurulma anı dəqiq hesablanır. */
export function advance(state, dt, { day = 'equal', valve = true } = {}) {
  if (dt <= 0 || state.d >= 1 - EPS) return state
  const D = DAYS[day] || DAYS.equal
  let { d, min } = state
  const log = [...state.log]
  let left = dt
  while (log.length < HOURS) {
    const target = (log.length + 1) / HOURS
    const need = minutesTo(d, target, D, valve)
    if (need > left + 1e-7) break
    left -= need
    min += need
    d = target
    log.push({ at: min, len: min - (log.length ? log[log.length - 1].at : 0) })
  }
  if (log.length < HOURS) { d = dropAfter(d, left, D, valve); min += left }
  return { d, min, log }
}

/** Növbəti vuruşa qədər irəli */
export function toNextHour(state, { day = 'equal', valve = true } = {}) {
  if (state.log.length >= HOURS) return state
  const D = DAYS[day] || DAYS.equal
  return advance(state, minutesTo(state.d, (state.log.length + 1) / HOURS, D, valve) + 1e-7, { day, valve })
}

/** 6, 9 və 12-ci saatda novdan buraxılan su təkəri fırladır */
export const WHEEL_HOURS = [6, 9, 12]

// ── SVG həndəsəsi (viewBox 0 0 560 500) ──
export const TRAVEL = 204 // üzgəcin yolu = arabanın yolu = diskin yarım çevrəsi
export const G = {
  tank: { x: 24, w: 100, top: 72, full: 96, bottom: 330 },
  pulley: { x: 84, y: 50, r: 10 },
  disc: { x: 392, y: 105, r: +(TRAVEL / Math.PI).toFixed(1) },
  track: { x: 176, y: 170 },
  door: { w: 17, y: 198, h: 34 },
}
/** Tənzimləyicinin çıxış nöqtəsi: qısa gün — aşağıda (sürətli axın), uzun gün — yuxarıda; təzyiq ∝ axın² ∝ 1/D² */
export const outletDy = (day) => +(26 * (DAYS.short / (DAYS[day] || DAYS.equal)) ** 2 - 14).toFixed(1)

export const WC_PARTS = [
  { id: 'tank', src: ['castle'] },
  { id: 'float', src: ['castle'] },
  { id: 'valve', src: ['castle', 'tdv'] },
  { id: 'regulator', src: ['castle'] },
  { id: 'disc', src: ['castle'] },
  { id: 'cart', src: ['castle'] },
  { id: 'balls', src: ['castle'] },
  { id: 'wheel', src: ['castle'] },
]
export const WC_OTHERS = [
  { id: 'jayrun', src: ['jayrun'] },
  { id: 'fez', src: ['fez'] },
]
export const WC_FACTS = [
  { id: 'book', src: ['tdv', 'jayrun'] },
  { id: 'size', src: ['castle'] },
  { id: 'hours', src: ['castle'] },
  { id: 'servant', src: ['castle'] },
  { id: 'rebuilt', src: ['tdv'] },
]
