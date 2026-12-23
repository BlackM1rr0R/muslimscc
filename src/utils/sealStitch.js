// ═══════════════════════════════════════════════════════
// Tikmə (xaç tikişi) sxemi — möhürdən və ya girih naxışından (saf funksiyalar, canvas lazım deyil)
//
//   stitchChart(parts, extent, n, opts) → { n, cells:Uint8Array (0 — tikilmir, 1..k — rəng), colors:[{ hex, ref, count, symbol }] }
//   sealStitch(params, n)               → möhürün sxemi (dairədən kənar — parça boş qalır)
//   girihParts(params)                  → səkkizguşəli ulduz naxışı (utils/infinitePattern) kvadratda, möhürün rəngləri ilə
//   threadRef(hex)                      → ən yaxın ümumi sap rəngi açarı (adlar — components/seal/makeText.js)
//   finishedCm(n, count = 14)           → hazır ölçü (Aida 14: 14 tikiş / düym)
//
// • Hər xana 3×3 nöqtədə «rənglənir» (utils/sealGeom.paintAt), xananın rəngi — ən çox düşən rəng.
// • Palitra ≤ 6 rəng: rənglər sayına görə sıralanır, yaxınları (qırmızı-ortalı RGB məsafəsi < 48) birləşir.
// • Rəngə simvol: rəngi ayırd etməyən də sxemi oxuya bilsin (çapda ağ-qara da işləyir).
// • DMC nömrələri YOXDUR — dəqiq uyğunluğu bilmədən nömrə yazmırıq; yalnız ümumi sap adları.
// ═══════════════════════════════════════════════════════
import { SEAL_PALETTES, sealParts } from './seal.js'
import { prepParts, paintAt, hexRgb, rgbHex } from './sealGeom.js'
import { patternSegments, CELL } from './infinitePattern.js'

export const STITCH_SIZES = [40, 60, 80]
export const MAX_COLORS = 6
export const SYMBOLS = ['dot', 'square', 'triangle', 'cross', 'diamond', 'ring']
const MERGE = 48
const SS = 3

// Ümumi sap rəngləri (ad yox — açar; adlar 5 dildə makeText.js-dədir)
export const THREADS = [
  ['white', '#ffffff'], ['cream', '#f3ead2'], ['paleGrey', '#e3e8ee'], ['grey', '#8c9096'], ['black', '#141414'],
  ['darkNavy', '#0b1230'], ['navy', '#1d2c5c'], ['royalBlue', '#1f4ea0'], ['lightBlue', '#93b2f5'],
  ['teal', '#0e7f86'], ['aqua', '#62cfd5'], ['darkGreen', '#0f5a47'], ['mint', '#62c6a4'], ['paleGreen', '#cfe6dc'],
  ['oldGold', '#a57a22'], ['lightGold', '#e3c26c'], ['beige', '#e4d3b0'], ['brickRed', '#a13d1c'], ['coral', '#ef946d'],
  ['darkBrown', '#24160e'], ['brown', '#6e4626'], ['paleBlue', '#dbe5f5'], ['blush', '#f3dccf'],
  ['gold', '#cdaa55'], ['slateBlue', '#7080c0'], ['charcoal', '#2f2f3a'],
]

// «Qırmızı-ortalı» RGB məsafəsi (insan gözünə sadə RGB-dən yaxın, ucuzdur)
export function colorDist(a, b) {
  const rm = (a[0] + b[0]) / 2
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2]
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db)
}

/** Ən yaxın sap rəngi; used — artıq verilmiş adlar (bir sxemdə iki sətir eyni adı daşımasın) */
export function threadRef(hex, used = null) {
  const c = hexRgb(hex)
  let best = THREADS[0][0], bd = Infinity
  for (const [k, h] of THREADS) {
    if (used?.has(k)) continue
    const d = colorDist(c, hexRgb(h))
    if (d < bd) { bd = d; best = k }
  }
  return best
}

export const finishedCm = (n, count = 14) => Math.round((n / count) * 2.54 * 10) / 10

/**
 * Sxem: extent — [x0, y0, x1, y1] (hissələrin vahidində, kvadrat), n — tikiş sayı (en və hündürlük).
 */
export function stitchChart(parts, extent, n, { maxColors = MAX_COLORS, bg = null } = {}) {
  const [x0, y0, x1] = extent
  const step = (x1 - x0) / n
  // Xətlər ən azı bir tikiş enində (yoxsa incə haşiyə və zolaqlar itir); fon rəngli iç zolaq
  // tikişdən nazikdirsə — atılır (zolağı «yeyir»)
  const prep = prepParts(parts, {
    widthOf: (p) => (bg && p.stroke === bg ? (p.sw >= step ? p.sw : 0) : Math.max(p.sw, step * 0.85)),
  })
  const samples = new Array(n * n * SS * SS)
  const tally = new Map()
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      for (let v = 0; v < SS; v++) {
        for (let u = 0; u < SS; u++) {
          const px = x0 + (i + (u + 0.5) / SS) * step, py = y0 + (j + (v + 0.5) / SS) * step
          const { rgb, a } = paintAt(prep, px, py)
          let key = null
          if (a >= 0.5) {
            key = rgbHex(rgb)
            tally.set(key, (tally.get(key) || 0) + 1)
          }
          samples[((j * n + i) * SS + v) * SS + u] = key
        }
      }
    }
  }
  // Palitra: çox düşən rənglər əvvəl; yaxın rənglər birləşir; ≤ maxColors
  const pal = []
  const map = new Map()
  for (const [hex] of [...tally].sort((a, b) => b[1] - a[1])) {
    const c = hexRgb(hex)
    let bi = -1, bd = Infinity
    pal.forEach((p, k) => { const d = colorDist(c, p.rgb); if (d < bd) { bd = d; bi = k } })
    if (bi >= 0 && (bd < MERGE || pal.length >= maxColors)) map.set(hex, bi)
    else { map.set(hex, pal.length); pal.push({ rgb: c, hex }) }
  }
  // Xananın rəngi — alt nöqtələrdəki ən çox rəng (yarıdan çoxu boşdursa — tikilmir)
  const raw = new Uint8Array(n * n)
  const counts = new Array(pal.length).fill(0)
  const votes = new Array(pal.length + 1)
  for (let c = 0; c < n * n; c++) {
    votes.fill(0)
    for (let k = 0; k < SS * SS; k++) {
      const key = samples[c * SS * SS + k]
      votes[key == null ? 0 : map.get(key) + 1]++
    }
    let best = 0
    if (votes[0] * 2 < SS * SS) {
      best = 1
      for (let k = 2; k < votes.length; k++) if (votes[k] > votes[best]) best = k
    }
    raw[c] = best
    if (best) counts[best - 1]++
  }
  // İşlənməyən rənglər atılır; qalanlar sayına görə sıralanır və simvol alır
  const order = pal.map((p, k) => k).filter(k => counts[k] > 0).sort((a, b) => counts[b] - counts[a])
  const remap = new Uint8Array(pal.length + 1)
  order.forEach((k, idx) => { remap[k + 1] = idx + 1 })
  const cells = raw.map(v => remap[v])
  const used = new Set()
  const colors = order.map((k, idx) => {
    const ref = threadRef(pal[k].hex, used)
    used.add(ref)
    return { hex: pal[k].hex, ref, count: counts[k], symbol: SYMBOLS[idx] }
  })
  return { n, cells, colors }
}

export function sealStitch(params, n = 60) {
  const pal = SEAL_PALETTES[params.pal] || SEAL_PALETTES[0]
  return stitchChart(sealParts(params), [-100, -100, 100, 100], n, { bg: pal.bg })
}

/** Girih naxışı (4.8.8 → səkkizguşəli ulduzlar) kvadratda: fon + xətlər, möhürün rəngləri ilə */
export const GIRIH_HALF = CELL * 1.5
export function girihParts(params, n = 60) {
  const pal = SEAL_PALETTES[params.pal] || SEAL_PALETTES[0]
  const W = GIRIH_HALF
  const segs = patternSegments(W * 1.5)
  const f = (v) => (Math.round(v * 1000) / 1000).toString()
  const d = segs.map(g => `M${f(g[0])} ${f(g[1])}L${f(g[2])} ${f(g[3])}`).join('')
  const sw = Math.max((2 * W) / n, W * 0.045)          // ən azı bir tikiş qalınlığında
  return [
    { d: `M${-W} ${-W}L${W} ${-W}L${W} ${W}L${-W} ${W}Z`, fill: pal.bg, stroke: 'none', sw: 0, op: 1 },
    { d, fill: 'none', stroke: pal.ink, sw, op: 1 },
  ]
}
export function girihStitch(params, n = 60) {
  const pal = SEAL_PALETTES[params.pal] || SEAL_PALETTES[0]
  return stitchChart(girihParts(params, n), [-GIRIH_HALF, -GIRIH_HALF, GIRIH_HALF, GIRIH_HALF], n, { bg: pal.bg })
}
