// ═══════════════════════════════════════════════════════
// /mostar-bridge — «Mostar körpüsü»: məlumat, qurma qaydaları və tağın statikası (dildən asılı olmayan hissə).
// QAYDA: hər iddianın mənbəsi var (MB_SRC). Dağıdılma barədə bir neytral cümlə; siyasət, günahlandırma yoxdur.
//
// SXEM: 15 daş (hər tərəfdən 7 + açar daş) — əsl körpüdə daş qat-qat çoxdur. Aşırım 28,59 m, qalxma 12,02 m
// (TDV) → bir çevrə qövsü, R ≈ 14,5 m. TDV tağı «sivri» adlandırır — rəsmdə sadələşdirilib.
// QAYDALAR: daş yalnız altındakının üstünə qoyulur; açar daş — sonda; qəlib yalnız açar daşdan sonra çıxarılır.
// Qəlib tez çıxarılanda daşların yatağı FRICTION-dan dik olanlar sürüşüb düşür, ən aşağıdakılar qalır (sadə model:
// yalnız sürüşmə, məhlul və çevrilmə nəzərə alınmır).
// ═══════════════════════════════════════════════════════

export const MB_SRC = {
  tdv: { label: 'TDV İslâm Ansiklopedisi — Mostar Köprüsü', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/mostar-koprusu' },
  wEn: { label: 'Wikipedia — Stari Most', lang: 'en', url: 'https://en.wikipedia.org/wiki/Stari_Most' },
  wBs: { label: 'Wikipedia — Stari most', lang: 'bs', url: 'https://bs.wikipedia.org/wiki/Stari_most' },
  voussoir: { label: 'Wikipedia — Voussoir', lang: 'en', url: 'https://en.wikipedia.org/wiki/Voussoir' },
  centring: { label: 'Wikipedia — Centring', lang: 'en', url: 'https://en.wikipedia.org/wiki/Centring' },
  keystone: { label: 'Wikipedia — Keystone (architecture)', lang: 'en', url: 'https://en.wikipedia.org/wiki/Keystone_(architecture)' },
  arch: { label: 'Wikipedia — Arch', lang: 'en', url: 'https://en.wikipedia.org/wiki/Arch' },
}

// ── Həndəsə (viewBox 0 0 560 340) ──
export const SPAN_M = 28.59
export const RISE_M = 12.02
export const N_SIDE = 7
export const COUNT = N_SIDE * 2 + 1
const PX = 360 / SPAN_M
const R_M = (SPAN_M ** 2 / 4 + RISE_M ** 2) / (2 * RISE_M)
export const R = R_M * PX
export const RING = 30
export const C = { x: 280, y: 66 + RING + R }
export const ALPHA = Math.asin(SPAN_M / 2 / R_M) // yarım mərkəz bucağı (şaquldan)
const STEP = 2 * ALPHA / COUNT
export const SPRING_Y = C.y - R * Math.cos(ALPHA)

/** Çevrədəki nöqtə: a — şaquldan bucaq (− sol, + sağ) */
export const at = (a, r) => [+(C.x + r * Math.sin(a)).toFixed(1), +(C.y - r * Math.cos(a)).toFixed(1)]

export const IDS = [
  ...Array.from({ length: N_SIDE }, (_, i) => `L${i + 1}`),
  'K',
  ...Array.from({ length: N_SIDE }, (_, i) => `R${N_SIDE - i}`),
]
export const sideOf = (id) => id[0]
export const numOf = (id) => (id === 'K' ? N_SIDE + 1 : Number(id.slice(1)))

/** Daşın bucaqları: [a0, a1] (soldan sağa) */
export const anglesOf = (id) => { const i = IDS.indexOf(id); return [-ALPHA + i * STEP, -ALPHA + (i + 1) * STEP] }
export function stonePath(id) {
  const [a0, a1] = anglesOf(id)
  const p = (a, r) => at(a, r).join(' ')
  return `M${p(a0, R)} L${p(a0, R + RING)} A${(R + RING).toFixed(1)} ${(R + RING).toFixed(1)} 0 0 1 ${p(a1, R + RING)} L${p(a1, R)} A${R.toFixed(1)} ${R.toFixed(1)} 0 0 0 ${p(a0, R)} Z`
}
export const stoneMid = (id) => { const [a0, a1] = anglesOf(id); return at((a0 + a1) / 2, R + RING / 2) }

/** Daşın aşağı yatağının üfüqlə bucağı (radian) — dikdirsə daş sürüşür */
export const bedSlope = (id) => (id === 'K' ? Math.PI / 2 : Math.PI / 2 - ALPHA + (numOf(id) - 1) * STEP)
export const FRICTION = 30 * Math.PI / 180
/** Qəlibsiz yerində qalan (modeldə) daş */
export const staysAlone = (id) => id !== 'K' && bedSlope(id) < FRICTION

// ── Qurma ──
export const START = Object.freeze({ stones: Object.freeze([]), centering: true, event: 'start', id: null, fallen: Object.freeze([]), seq: 0 })
export const standing = (s) => !s.centering && s.stones.length === COUNT
const ev = (s, patch) => ({ ...s, fallen: [], id: null, ...patch, seq: s.seq + 1 })

/** Daşı qoymaq */
export function place(s, id) {
  if (!IDS.includes(id)) return s
  if (standing(s)) return ev(s, { event: 'done' })
  if (s.stones.includes(id)) return ev(s, { event: 'already', id })
  if (!s.centering) return ev(s, { event: 'noCentering', id })
  if (id === 'K') {
    if (s.stones.length < COUNT - 1) return ev(s, { event: 'keyEarly', id, fallen: ['K'] })
    return ev(s, { stones: [...s.stones, 'K'], event: 'keystone', id })
  }
  const n = numOf(id)
  if (n > 1 && !s.stones.includes(`${sideOf(id)}${n - 1}`)) return ev(s, { event: 'slid', id, fallen: [id] })
  const stones = [...s.stones, id]
  return ev(s, { stones, event: stones.length === COUNT - 1 ? 'readyKey' : 'placed', id })
}

/** Qəlibi çıxar / qaytar */
export function toggleCentering(s) {
  if (!s.centering) {
    if (standing(s)) return ev(s, { event: 'done' })
    return ev(s, { centering: true, event: 'centeringBack' })
  }
  if (s.stones.length === COUNT) return ev(s, { centering: false, event: 'stands' })
  const fallen = s.stones.filter(id => !staysAlone(id))
  const stones = s.stones.filter(staysAlone)
  return ev(s, { stones, centering: false, fallen, event: fallen.length ? 'collapse' : 'tooEarly' })
}

/** Növbəti düzgün addım: daş id-si, 'centering' və ya null */
export function nextStep(s) {
  if (standing(s)) return null
  if (!s.centering) return 'centering'
  for (let n = 1; n <= N_SIDE; n++) for (const side of ['L', 'R']) if (!s.stones.includes(`${side}${n}`)) return `${side}${n}`
  return s.stones.includes('K') ? 'centering' : 'K'
}

/** Addımın vəziyyəti dəyişib-dəyişmədiyi (geri al üçün) */
export const changed = (a, b) => a.centering !== b.centering || a.stones.length !== b.stones.length

// ── Statika: bərabər çəkili daşlar, yük yalnız öz çəkisi; itələmə tacın ortasından və dayağın ortasından keçir ──
/** { H, W, angle } — H: üfüqi itələmə, W: yarım tağın çəkisi (daş çəkisi = 1), angle: dayaqda itələmənin üfüqlə bucağı */
export function thrust() {
  const rm = R + RING / 2
  const half = [['K', 0.5], ...Array.from({ length: N_SIDE }, (_, i) => [`R${i + 1}`, 1])]
  const sx = rm * Math.sin(ALPHA)
  const rise = rm - rm * Math.cos(ALPHA)
  let W = 0, M = 0
  for (const [id, w] of half) {
    const [a0, a1] = anglesOf(id)
    // Açar daşın sağ yarısı: ağırlıq mərkəzi yarım bucağın ortasında
    const x = id === 'K' ? rm * Math.sin(a1 / 2) : rm * Math.sin((a0 + a1) / 2)
    W += w
    M += w * (sx - x)
  }
  const H = M / rise
  return { H: +H.toFixed(3), W, angle: Math.atan2(W, H) }
}

/** Dayaqlara ötürülən itələmə oxları və tağ boyunca sıxılma oxları (rəsm üçün) */
export function forceArrows() {
  const rm = R + RING / 2
  const { angle } = thrust()
  const [lx, ly] = at(-ALPHA, rm), [rx, ry] = at(ALPHA, rm)
  const len = 46
  const dx = len * Math.cos(angle), dy = len * Math.sin(angle)
  const line = [-0.8, -0.4, 0.4, 0.8].map(f => {
    const a = f * ALPHA, d = 0.11
    return f < 0 ? [...at(a + d, rm), ...at(a - d, rm)] : [...at(a - d, rm), ...at(a + d, rm)]
  })
  const r1 = (v) => +v.toFixed(1)
  return { line, left: [lx, ly, r1(lx - dx), r1(ly + dy)], right: [rx, ry, r1(rx + dx), r1(ry + dy)] }
}

// ── Tarix və faktlar ──
export const MB_HISTORY = [
  { id: 'y1557', year: '1557', src: ['tdv', 'wEn'] },
  { id: 'y1566', year: '1566', src: ['tdv', 'wEn'] },
  { id: 'y1993', year: '1993', src: ['tdv', 'wEn'] },
  { id: 'y2004', year: '2004', src: ['tdv', 'wEn'] },
  { id: 'y2005', year: '2005', src: ['wEn', 'wBs'] },
]
export const MB_FACTS = [
  { id: 'architect', src: ['tdv'] },
  { id: 'size', src: ['tdv', 'wEn'] },
  { id: 'stone', src: ['wEn', 'wBs'] },
  { id: 'name', src: ['tdv', 'wEn'] },
  { id: 'flood', src: ['tdv'] },
  { id: 'rebuild', src: ['wEn'] },
]
export const MB_HOW = [
  { id: 'wedge', src: ['voussoir'] },
  { id: 'centering', src: ['centring'] },
  { id: 'key', src: ['keystone'] },
  { id: 'push', src: ['arch', 'voussoir'] },
]
