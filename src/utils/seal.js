// ═══════════════════════════════════════════════════════
// «Adının həndəsi möhürü» (/seal) — addan deterministik İslam həndəsi xatəmi (saf funksiyalar)
//
//   normalizeName(s)        → sabit forma (NFKC, kiçik hərf, ərəb hərəkələri/təvil silinir, həmzə formaları birləşir)
//   hashName(s)             → 32 bitlik FNV-1a (normallaşdırılmış adın kod nöqtələri üzrə) — istənilən əlifba
//   sealParams(name)        → { n, k, depth, petals, petalLen, petalW, ring, ringOrd, rim, beads, rot, pal, seed }
//   sealParts(params)       → SVG hissələri [{ d, fill, stroke, sw, op, draw }] (komponent və ixrac EYNİ siyahını çəkir)
//   sealSvg(params, size)   → tam SVG sətri (PNG ixracı üçün — <img> → canvas)
//
// • Hərflər quruluşu idarə edir: heşdən sabit toxumlu PRNG (mulberry32, utils/photoPalette) ardıcıl
//   olaraq ulduzun sırasını (8/10/12), atlamanı ({n/k}), iç-içə ulduz qatlarını (hörgü dərinliyi),
//   rozetin ləçək sayını, kiçik ulduzlar həlqəsini, haşiyəni, rəng cütünü və dönməni seçir.
//   Eyni ad → eyni möhür; bir hərf fərqi → başqa heş → başqa möhür.
// • Rənglər — saytın palitralarından (utils/palette PALETTE_SWATCH: fon, brend, vurğu).
// • Mətn yoxdur: ad möhürün altında HTML/canvas mətni kimi yazılır (şrift və RTL düzgün qurulsun).
// • Ad heç yerə göndərilmir və saxlanmır — hesab yalnız brauzerdədir.
// ═══════════════════════════════════════════════════════
import { mulberry32 } from './photoPalette.js'
import { PALETTE_SWATCH } from './palette.js'

const TAU = Math.PI * 2

// Saytın palitralarından rəng cütləri: [fon, əsas xətt, vurğu]
export const SEAL_PALETTES = Object.entries(PALETTE_SWATCH).flatMap(([id, sw]) => [
  { id: `${id || 'emerald'}-light`, bg: sw.light[0], ink: sw.light[1], accent: sw.light[2], dark: false },
  { id: `${id || 'emerald'}-dark`, bg: sw.dark[0], ink: sw.dark[1], accent: sw.dark[2], dark: true },
])

// Ərəb hərəkələri, Quran işarələri, təvil (ـ), görünməz birləşdiricilər
const AR_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200B-\u200F\u2060\uFEFF]/g

/** Adın sabit forması — "Əli", " əli ", "ƏLİ" eyni; "أحمد" və "احمد" eyni */
export function normalizeName(input) {
  let s = String(input ?? '').normalize('NFKC')
  s = s.replace(AR_MARKS, '')
  s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  // «İ».toLowerCase() → i + U+0307 — nöqtəni at (ƏLİ = əli)
  s = s.toLowerCase().replace(/i\u0307/g, 'i').replace(/\s+/g, ' ').trim()
  return s.slice(0, 60)
}

/** FNV-1a 32 bit — kod nöqtələri üzrə (surroqat cütləri bir hərf sayılır) */
export function hashName(input) {
  let h = 0x811c9dc5
  for (const ch of normalizeName(input)) {
    let c = ch.codePointAt(0)
    // Kod nöqtəsini baytlara böl (4 bayta qədər)
    do { h ^= c & 0xff; h = Math.imul(h, 0x01000193) >>> 0; c >>>= 8 } while (c > 0)
  }
  return h >>> 0
}

// [sıra, mümkün atlamalar] — {8/2} iki kvadrat (xatəm), {8/3} klassik səkkizguşəli ulduz
const ORDERS = [
  { n: 8, ks: [2, 3], w: 2 },
  { n: 10, ks: [3, 4], w: 1 },
  { n: 12, ks: [4, 5], w: 1 },
]
const pickW = (rnd, list) => {
  const total = list.reduce((s, x) => s + x.w, 0)
  let r = rnd() * total
  for (const x of list) { r -= x.w; if (r < 0) return x }
  return list[list.length - 1]
}
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length) % arr.length]

/** Addan möhürün parametrləri — deterministik */
export function sealParams(name) {
  const seed = hashName(name)
  const rnd = mulberry32(seed)
  const o = pickW(rnd, ORDERS)
  const n = o.n
  const k = pick(rnd, o.ks)
  const depth = 1 + Math.floor(rnd() * 3)                  // 1..3 iç-içə ulduz
  const petals = n * pick(rnd, [1, 2])                     // rozet: n və ya 2n ləçək
  const petalLen = pick(rnd, [0.62, 0.78, 0.92])
  const petalW = pick(rnd, [0.16, 0.22, 0.3])
  const ring = pick(rnd, [0, 1, 2])                        // kiçik ulduzlar həlqəsi: yox / n / 2n
  const ringOrd = pick(rnd, [4, 6, 8])                     // kiçik ulduzun guşə sayı
  const rim = pick(rnd, ['beads', 'scallop', 'double'])
  const beads = n * pick(rnd, [2, 3, 4])
  const rot = pick(rnd, [0, 0.25, 0.5]) * (360 / n)        // dərəcə
  const pal = Math.floor(rnd() * SEAL_PALETTES.length)
  return { seed, n, k, depth, petals, petalLen, petalW, ring, ringOrd, rim, beads, rot, pal }
}

// ── Həndəsə köməkçiləri ──
const f = (v) => (Math.round(v * 100) / 100).toString()
const pt = (r, a) => [r * Math.cos(a), r * Math.sin(a)]
const poly = (pts) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`
const gcd = (a, b) => (b ? gcd(b, a % b) : a)

/** {n/k} ulduz çoxbucaqlısı — gcd(n,k) > 1 olanda bir neçə qapalı fiqur (məs. {8/2} = 2 kvadrat) */
export function starPolygonPath(n, k, R, rot) {
  const g = gcd(n, k)
  const parts = []
  for (let s = 0; s < g; s++) {
    const pts = []
    for (let j = s, c = 0; c < n / g; c++, j = (j + k) % n) pts.push(pt(R, rot + (TAU * j) / n))
    parts.push(poly(pts))
  }
  return parts.join('')
}

/** {n/k} ulduzunun xarici konturu (doldurmaq üçün): uclar R, iç künclər r */
export function starOutlinePath(n, k, R, rot) {
  const r = (R * Math.cos((Math.PI * k) / n)) / Math.cos((Math.PI * (k - 1)) / n)
  const pts = []
  for (let j = 0; j < n; j++) {
    pts.push(pt(R, rot + (TAU * j) / n))
    pts.push(pt(r, rot + (TAU * (j + 0.5)) / n))
  }
  return { d: poly(pts), inner: r }
}

/** Vesika ləçəyi: mərkəzdən r0-dan r1-ə, a bucağı istiqamətində */
function petalPath(r0, r1, w, a) {
  const [x0, y0] = pt(r0, a), [x1, y1] = pt(r1, a)
  const mid = (r0 + r1) / 2
  const [cx1, cy1] = pt(Math.hypot(mid, w), a + Math.atan2(w, mid))
  const [cx2, cy2] = pt(Math.hypot(mid, w), a - Math.atan2(w, mid))
  return `M${f(x0)} ${f(y0)}Q${f(cx1)} ${f(cy1)} ${f(x1)} ${f(y1)}Q${f(cx2)} ${f(cy2)} ${f(x0)} ${f(y0)}Z`
}

// Kiçik ulduz (həlqə üçün): ord guşə, iç radius nisbəti klassik {n/k} ulduzlarındakı kimi
const SMALL_INNER = { 4: 0.42, 6: 0.577, 8: 0.541 }
function smallStar(ord, R, cx, cy, a) {
  const r = R * (SMALL_INNER[ord] || 0.5), pts = []
  for (let j = 0; j < ord; j++) {
    const [x1, y1] = pt(R, a + (TAU * j) / ord), [x2, y2] = pt(r, a + (TAU * (j + 0.5)) / ord)
    pts.push([cx + x1, cy + y1], [cx + x2, cy + y2])
  }
  return poly(pts)
}

const circle = (r, cx = 0, cy = 0) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`

/**
 * Möhürün SVG hissələri (koordinatlar: mərkəz 0,0; xarici radius 100).
 * draw: true — qurulma animasiyasında xətt kimi "çəkilir" (pathLength=1).
 */
export function sealParts(p) {
  const pal = SEAL_PALETTES[p.pal] || SEAL_PALETTES[0]
  const { bg, ink, accent } = pal
  const rot = (p.rot * Math.PI) / 180 - Math.PI / 2
  const parts = []
  const add = (o) => parts.push({ fill: 'none', stroke: 'none', sw: 0, op: 1, draw: false, ...o })

  // Disk və haşiyə
  add({ d: circle(100), fill: bg })
  add({ d: circle(97), stroke: ink, sw: 1.6, draw: true })
  add({ d: circle(88), stroke: ink, sw: 1, draw: true })
  if (p.rim === 'beads') {
    for (let j = 0; j < p.beads; j++) {
      const [x, y] = pt(92.5, rot + (TAU * j) / p.beads)
      add({ d: circle(1.6, x, y), fill: accent })
    }
  } else if (p.rim === 'scallop') {
    const m = p.beads, pts = []
    for (let j = 0; j <= m; j++) pts.push(pt(88, rot + (TAU * j) / m))
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
    for (let j = 1; j <= m; j++) {
      const [cx, cy] = pt(95, rot + (TAU * (j - 0.5)) / m)
      d += `Q${f(cx)} ${f(cy)} ${f(pts[j][0])} ${f(pts[j][1])}`
    }
    add({ d, stroke: accent, sw: 1.1, draw: true })
  } else {
    add({ d: circle(92.5), stroke: accent, sw: 0.8, draw: true })
  }

  // Kiçik ulduzlar həlqəsi (r = 77)
  const mainR = p.ring ? 64 : 76
  if (p.ring) {
    const m = p.n * p.ring
    const size = p.ring === 1 ? 7.5 : 5
    for (let j = 0; j < m; j++) {
      const a = rot + (TAU * (j + 0.5)) / m
      const [x, y] = pt(77, a)
      const d = smallStar(p.ringOrd, size, x, y, a)
      add({ d, fill: accent, op: 0.9 })
    }
    add({ d: circle(69), stroke: ink, sw: 0.7, op: 0.7, draw: true })
  }

  // Əsas ulduz: kontur doldurulur, sonra iç-içə qatlar zolaq (strapwork) kimi
  const outline = starOutlinePath(p.n, p.k, mainR, rot)
  add({ d: outline.d, fill: accent, op: pal.dark ? 0.16 : 0.12 })
  let R = mainR, inner = outline.inner
  for (let i = 0; i < p.depth; i++) {
    const a = rot + (i % 2 ? Math.PI / p.n : 0)
    const d = starPolygonPath(p.n, p.k, R, a)
    add({ d, stroke: ink, sw: 5.2 - i * 0.9, draw: true })
    add({ d, stroke: bg, sw: 2 - i * 0.35 })                   // zolağın içi — hörgü görünüşü
    add({ d, stroke: accent, sw: 0.7, op: 0.9, draw: true })
    const o = starOutlinePath(p.n, p.k, R, a)
    inner = o.inner
    R = inner * 0.98
  }

  // Rozet: ən içdəki ulduzun içində ləçəklər
  const rr = inner * p.petalLen
  for (let j = 0; j < p.petals; j++) {
    const a = rot + (TAU * j) / p.petals + (p.depth % 2 ? 0 : Math.PI / p.petals)
    add({ d: petalPath(rr * 0.18, rr, rr * p.petalW * (p.petals > p.n ? 0.7 : 1), a), fill: accent, stroke: ink, sw: 0.6, op: 0.92, draw: true })
  }
  add({ d: circle(Math.max(2.2, rr * 0.2)), fill: bg, stroke: ink, sw: 0.8, draw: true })
  add({ d: circle(Math.max(0.9, rr * 0.07)), fill: accent })
  return parts
}

/** Tam SVG sətri — ixrac üçün (size×size, şəffaf künclər əvəzinə fon rəngi) */
export function sealSvg(p, size = 1000, { square = true } = {}) {
  const pal = SEAL_PALETTES[p.pal] || SEAL_PALETTES[0]
  const body = sealParts(p).map(x =>
    `<path d="${x.d}" fill="${x.fill}" stroke="${x.stroke}" stroke-width="${x.sw}"${x.op !== 1 ? ` opacity="${x.op}"` : ''} stroke-linejoin="round" stroke-linecap="round"/>`).join('')
  const bgRect = square ? `<rect x="-110" y="-110" width="220" height="220" fill="${pal.bg}"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -110 220 220" width="${size}" height="${size}">${bgRect}${body}</svg>`
}

/** Möhürün qısa "imzası" — testlər və data-* atributu üçün */
export const sealSignature = (p) => `${p.n}/${p.k}·d${p.depth}·p${p.petals}·r${p.ring}${p.ringOrd}·${p.rim}${p.beads}·${p.rot}·${SEAL_PALETTES[p.pal].id}`
