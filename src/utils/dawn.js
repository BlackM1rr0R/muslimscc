// ═══════════════════════════════════════════════════════
// «Sübh çırağı» — yataq başı saatının işıq əyrisi (components/prayer/DawnClock.jsx) — saf funksiyalar
//
//   dawnProgress(now, fajrAt, leadMin)   → 0..1 — işıqlanmanın xətti hissəsi (sübhdən leadMin dəqiqə əvvəl 0, sübhdə 1)
//   dawnLevel(now, fajrAt, leadMin, { stepped }) → 0..1 — yumşaq əyri (smoothstep): əvvəl çox yavaş, sonda da yumşaq.
//                                          stepped — hərəkət azaldılıbsa: 6 pillə (yenə də işıqlanır, amma axıcı deyil)
//   dawnStage(now, fajrAt, leadMin)      → 'night' | 'dawn' | 'fajr'
//   dawnColors(level)                    → { bg, glow, fg, sub, subBg } — gecə tünd qırmızı → kəhrəba → yumşaq ağ
//   contrast(a, b)                       → WCAG kontrast nisbəti (testdə: saat ≥ 3, kiçik yazı ≥ 4.5 — hər səviyyədə)
//
// Rənglər: gecə ekranı qaradır, saat tünd qırmızı (göz qamaşmasın, yuxu pozulmasın); işıqlanma
// qara → tünd qırmızı → narıncı-kəhrəba → yumşaq ağ (səhər səması kimi).
// ═══════════════════════════════════════════════════════

export const LEADS = [10, 20, 30]
export const DEFAULT_LEAD = 20
export const STEPS = 6

const clamp01 = (v) => (v <= 0 ? 0 : v > 1 ? 1 : v)

export function dawnProgress(now, fajrAt, leadMin = DEFAULT_LEAD) {
  if (!Number.isFinite(now) || !Number.isFinite(fajrAt)) return 0
  const lead = Math.max(1, leadMin) * 60000
  return clamp01((now - (fajrAt - lead)) / lead)
}

export function dawnLevel(now, fajrAt, leadMin = DEFAULT_LEAD, { stepped = false } = {}) {
  const t = dawnProgress(now, fajrAt, leadMin)
  const s = t * t * (3 - 2 * t)
  if (!stepped || s <= 0 || s >= 1) return s
  // Pillələr: işıqlanma başlayan kimi birinci pillə, sübhdə tam
  return Math.min(1, Math.ceil(s * STEPS) / STEPS)
}

export function dawnStage(now, fajrAt, leadMin = DEFAULT_LEAD) {
  if (!Number.isFinite(fajrAt)) return 'night'
  if (now >= fajrAt) return 'fajr'
  return now >= fajrAt - leadMin * 60000 ? 'dawn' : 'night'
}

// ── Rənglər ──
const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const toHex = (c) => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// [səviyyə, fon, parıltı] — səmanın rəngləri
const SKY = [
  [0, '#000000', '#000000'],
  [0.12, '#120201', '#2a0603'],
  [0.3, '#360803', '#6e1607'],
  [0.5, '#7a2108', '#c2480f'],
  [0.7, '#c8641a', '#f29a3a'],
  [0.86, '#f0b25e', '#ffd99a'],
  [1, '#fff1dc', '#fffaf0'],
]

function sky(level) {
  const l = clamp01(level)
  for (let i = 1; i < SKY.length; i++) {
    if (l <= SKY[i][0]) {
      const [a0, b0, g0] = SKY[i - 1], [a1, b1, g1] = SKY[i]
      const t = (l - a0) / (a1 - a0)
      return { bg: mix(hex(b0), hex(b1), t), glow: mix(hex(g0), hex(g1), t) }
    }
  }
  return { bg: hex(SKY[SKY.length - 1][1]), glow: hex(SKY[SKY.length - 1][2]) }
}

const lin = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
export function contrast(a, b) {
  const A = lum(typeof a === 'string' ? hex(a) : a), B = lum(typeof b === 'string' ? hex(b) : b)
  return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05)
}

const NIGHT_FG = hex('#b8281c')     // iri saat: qara fonda ~3.3:1 (iri yazı üçün kifayət), göz qamaşdırmır
const NIGHT_SUB = hex('#de4b33')    // kiçik yazı: ~5:1
const WARM_FG = hex('#ffb08a')
const WARM_SUB = hex('#ffc9ad')
const DARK = hex('#2a0a03')
const LIGHT = hex('#ffe6cc')

export function dawnColors(level) {
  const { bg, glow } = sky(level)
  let fg, sub, subBg
  if (level < 0.5) {
    // Səhərin əvvəli: saat qırmızı qalır, yalnız yavaş-yavaş isinir (birdən ağarmır)
    const t = level / 0.5
    fg = mix(NIGHT_FG, WARM_FG, t); sub = mix(NIGHT_SUB, WARM_SUB, t); subBg = bg
  } else {
    const dark = contrast(bg, DARK) >= contrast(bg, LIGHT)
    fg = dark ? DARK : LIGHT
    sub = fg
    // Kiçik yazının altında yarımşəffaf «lövhə» əvəzinə qatı qarışıq rəng — kontrast hər anda ≥ 4.5
    subBg = bg
    for (let k = 0.1; contrast(subBg, sub) < 4.6 && k <= 1; k += 0.1) subBg = mix(bg, dark ? [255, 255, 255] : [0, 0, 0], k)
  }
  return { bg: toHex(bg), glow: toHex(glow), fg: toHex(fg), sub: toHex(sub), subBg: toHex(subBg) }
}
