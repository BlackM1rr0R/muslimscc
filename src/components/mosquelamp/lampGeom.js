// ═══════════════════════════════════════════════════════
// /mosque-lamp — lampanın saf həndəsəsi (JSX-siz: testlər də işlədir).
// • Profil: genişlənən boğaz → bel → çiyin → kürəvi gövdə → ayaq. Sağ yarı kubik Bezye seqmentləridir,
//   sol yarı onun güzgü əksidir (lampa simmetrikdir).
// • Halqa, medalyon kimi «gövdənin üstündəki» nöqtələr bucaqla verilir və öndən baxışa proyeksiya olunur
//   (x = cx + r·sin a, üfüqi sıxılma = cos a).
// • Yazıya bənzər xətlər — MÜCƏRRƏD bəzəkdir, heç bir hərf/söz deyil (deterministik psevdo-təsadüfi).
// • Addımlar: hər addım bir qat əlavə edir (layersFor).
// ═══════════════════════════════════════════════════════

export const VIEW = { w: 400, h: 460 }
export const CX = 200
export const RIM_Y = 96
export const FLOOR_Y = 396
export const HOOK = { x: CX, y: 14 }

// Sağ profil: başlanğıc (dx, y) və seqmentlər. C — [c1, c2, son], L — [son]
export const START = [70, RIM_Y]
export const SEGS = [
  ['C', [64, 124], [46, 148], [42, 170]], // boğaz → bel
  ['C', [40, 186], [60, 198], [76, 212]], // çiyin
  ['C', [92, 226], [96, 266], [80, 288]], // kürəvi gövdə
  ['C', [70, 302], [50, 312], [30, 314]], // gövdənin altı
  ['L', [26, 318]],
  ['C', [28, 328], [38, 334], [46, 338]], // ayağın genişlənməsi
  ['L', [46, 342]],
]
export const BASE_Y = 342

const f = (n) => +n.toFixed(2)
const pt = (side, [dx, y]) => `${f(CX + side * dx)} ${f(y)}`

/** Lampanın qapalı konturu (SVG path) */
export function lampPath() {
  let d = `M${pt(1, START)}`
  for (const [c, ...p] of SEGS) d += c === 'C' ? ` C${pt(1, p[0])} ${pt(1, p[1])} ${pt(1, p[2])}` : ` L${pt(1, p[0])}`
  d += ` L${pt(-1, SEGS[SEGS.length - 1].slice(-1)[0])}`
  // sol yarı: seqmentlər tərsinə, güzgü əksi ilə
  for (let i = SEGS.length - 1; i >= 0; i--) {
    const [c, ...p] = SEGS[i]
    const from = i === 0 ? START : SEGS[i - 1].slice(-1)[0]
    d += c === 'C' ? ` C${pt(-1, p[1])} ${pt(-1, p[0])} ${pt(-1, from)}` : ` L${pt(-1, from)}`
  }
  return `${d} Z`
}

// Profilin sıx nümunəsi: [[dx, y], …] yuxarıdan aşağı (radiusAt üçün)
function sample() {
  const out = [START]
  let p0 = START
  for (const [c, ...p] of SEGS) {
    if (c === 'L') { out.push(p[0]); p0 = p[0]; continue }
    const [p1, p2, p3] = p
    for (let i = 1; i <= 24; i++) {
      const t = i / 24, u = 1 - t
      const a = u * u * u, b = 3 * u * u * t, cc = 3 * u * t * t, e = t * t * t
      out.push([a * p0[0] + b * p1[0] + cc * p2[0] + e * p3[0], a * p0[1] + b * p1[1] + cc * p2[1] + e * p3[1]])
    }
    p0 = p3
  }
  return out
}
const PROFILE = sample()

/** y hündürlüyündə lampanın radiusu (yarım eni); kənarda — 0 */
export function radiusAt(y) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [x0, y0] = PROFILE[i - 1], [x1, y1] = PROFILE[i]
    if ((y >= y0 && y <= y1) || (y >= y1 && y <= y0)) {
      if (y1 === y0) return Math.max(x0, x1)
      return x0 + ((y - y0) / (y1 - y0)) * (x1 - x0)
    }
  }
  return 0
}

/** Gövdənin üstündə bucaq a (dərəcə, 0 — düz qabaq) və y hündürlüyündəki nöqtə, öndən baxış */
export function ringPoint(a, y, out = 0) {
  const r = radiusAt(y) + out
  const rad = (a * Math.PI) / 180
  return { x: f(CX + r * Math.sin(rad)), y, sx: f(Math.cos(rad)), front: Math.cos(rad) > 1e-6 }
}

// Altı asma halqası çiyində (Sultan Həsən lampasında olduğu kimi); görünənlər: qabaqdakı ±30° və yanlardakı ±90°
export const LOOP_Y = 214
export const LOOPS = [-90, -30, 30, 90].map(a => ({ a, ...ringPoint(a, LOOP_Y, Math.abs(a) === 90 ? 5 : 0), side: Math.abs(a) === 90 }))

// Medalyonlar: boğazda ±60°, gövdədə 0° və ±70° (növbəli düzülüş)
export const NECK_BAND = { y0: 108, y1: 160 }
export const BODY_BAND = { y0: 216, y1: 286 }
export const ROUNDELS = [
  { id: 'n-l', ...ringPoint(-60, 134), r: 16 },
  { id: 'n-r', ...ringPoint(60, 134), r: 16 },
  { id: 'b-c', ...ringPoint(0, 251), r: 22 },
  { id: 'b-l', ...ringPoint(-70, 251), r: 20 },
  { id: 'b-r', ...ringPoint(70, 251), r: 20 },
]

// Deterministik psevdo-təsadüfi ədədlər (LCG) — prerender və brauzer eyni şəkli çəkir
export function rng(seed) {
  let s = (seed >>> 0) || 1
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
}

/** Yazıya bənzər MÜCƏRRƏD xətlər: əsas xətt boyunca şaquli ştrixlər, aşağı qövslər və kiçik dişlər.
 *  skip — bu x aralıqlarında (medalyonlar) xətt çəkilmir. Bir path qaytarır. */
export function scriptStrokes(x0, x1, base, h, seed = 7, skip = []) {
  const r = rng(seed)
  const parts = []
  let x = x0
  let pen = null // əsas xəttin davam edən hissəsinin başlanğıcı
  const flush = (to) => { if (pen != null && to - pen > 1) parts.push(`M${f(pen)} ${f(base)} H${f(to)}`); pen = null }
  while (x < x1) {
    const hole = skip.find(([a, b]) => x >= a && x <= b)
    if (hole) { flush(x); x = hole[1] + 2; continue }
    if (pen == null) pen = x
    const k = r()
    if (k < 0.42) { // şaquli ştrix (bir az maili)
      const hh = h * (0.55 + r() * 0.45)
      parts.push(`M${f(x)} ${f(base)} L${f(x + 1.6)} ${f(base - hh)}`)
      x += 5 + r() * 4
    } else if (k < 0.7) { // aşağı qövs
      const w = 8 + r() * 6
      parts.push(`M${f(x)} ${f(base)} q${f(w / 2)} ${f(h * 0.42)} ${f(w)} 0`)
      x += w + 2
    } else { // kiçik diş
      parts.push(`M${f(x)} ${f(base)} l1.5 ${f(-h * 0.22)} l1.5 ${f(h * 0.22)}`)
      x += 5
    }
  }
  flush(Math.min(x, x1))
  return parts.join(' ')
}

/** Hörgü zolağı: yMid ətrafında sinus dalğası (strap) */
export function wave(x0, x1, yMid, amp, period, phase = 0) {
  const pts = []
  for (let x = x0; x <= x1 + 0.01; x += 4) pts.push(`${f(x)} ${f(yMid + amp * Math.sin(((x - x0) / period) * 2 * Math.PI + phase))}`)
  return `M${pts.join(' L')}`
}

// Gövdə zolağı: iki qarşı fazalı dalğa — hörgü; aralarında qırmızı «yarpaq» nöqtələri
export const STRAPS = [0, Math.PI].map(ph => wave(CX - 100, CX + 100, (BODY_BAND.y0 + BODY_BAND.y1) / 2, 22, 64, ph))
export const LEAVES = (() => {
  const out = []
  const mid = (BODY_BAND.y0 + BODY_BAND.y1) / 2
  for (let i = 0; i <= 6; i++) {
    const x = CX - 96 + i * 32
    out.push({ x: f(x), y: f(mid + (i % 2 ? 26 : -26)) })
  }
  return out
})()

// Boğazdakı yazı: medalyonların yerini boş saxlayır
export const NECK_SCRIPT = scriptStrokes(CX - 72, CX + 72, NECK_BAND.y1 - 10, 34, 11,
  ROUNDELS.filter(r => r.y < 200).map(r => [r.x - r.r * r.sx - 3, r.x + r.r * r.sx + 3]))
// Altdakı kiçik yazı zolağı (gövdənin aşağısında)
export const LOW_SCRIPT = scriptStrokes(CX - 70, CX + 70, 300, 9, 23)

// Fitil: yağın üzündə üzən fitil qabı və alov — belin altında, bəzəksiz şəffaf hissədə görünür
export const OIL_Y = 208
export const FLAME = { x: CX, base: 203, h: 22 }

/** Lampa yananda divara və döşəməyə düşən işıq ləkələri (yalnız opacity/transform ilə görünür).
 *  tone: warm | blue | red | gold — CSS rəngi. Hamısı səhnənin içindədir. */
export function lightSpots() {
  const spots = [
    { id: 'halo', cx: CX, cy: 240, rx: 190, ry: 175, tone: 'warm' },
    { id: 'floor', cx: CX, cy: FLOOR_Y + 32, rx: 150, ry: 24, tone: 'warm' },
  ]
  const tones = ['blue', 'red', 'gold']
  for (let k = 1; k <= 3; k++) {
    for (const s of [-1, 1]) {
      spots.push({ id: `w${s * k}`, cx: f(CX + s * (70 + k * 36)), cy: f(250 - k * 34 + (k === 2 ? 40 : 0)), rx: 26 - k * 3, ry: 40 - k * 5, tone: tones[(k + (s > 0 ? 1 : 0)) % 3] })
    }
  }
  for (const s of [-1, 1]) spots.push({ id: `f${s}`, cx: f(CX + s * 70), cy: FLOOR_Y + 30, rx: 34, ry: 9, tone: s < 0 ? 'blue' : 'red' })
  return spots
}

// ── Addımlar → görünən qatlar ──
export const STEP_COUNT = 5
/** i — addım indeksi (0 üfürmək … 4 yandırmaq); lit — son addımda lampa yanırmı (söndürüləndə hazır, yanmayan lampa) */
export function layersFor(i, lit = i === STEP_COUNT - 1) {
  return { glass: i >= 0, gold: i >= 1, enamel: i >= 2, fired: i >= 3, kiln: i === 3, lit: i === STEP_COUNT - 1 && lit }
}
export function clampStep(i) { return Math.max(0, Math.min(STEP_COUNT - 1, i | 0)) }
