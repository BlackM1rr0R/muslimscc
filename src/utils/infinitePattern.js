// ═══════════════════════════════════════════════════════
// «Sonsuz naxış» — yavaş, ucu-bucağı olmayan zoom (components/seal/InfinitePattern.jsx) — saf hesab
//
//   layersAt(u)                 → [{ v, scale, alpha, rot }]  (u — dövrün hissəsi 0..1; scale — nisbi)
//   patternSegments(maxR)       → 4.8.8 səkkizguşəli ulduz naxışının seqmentləri (mərkəz — səkkizbucaqlı)
//   chainSegments(segs)         → seqmentlər qısa sınıq xətlərə (miter birləşmə, ucuz çəkiliş)
//   gridLines(lines, G)         → sınıq xətlər kvadrat xanalara (yalnız ekrana düşəni çəkmək üçün)
//   viewBox(w, h, k, rot)       → ekranın naxış vahidindəki qutusu · cellsIn(grid, box) → görünən xanalar
//
// • Həndəsə — utils/girih (Hankin: 4.8.8 → səkkizguşəli ulduzlar), θ = 67.5°.
// • Sonsuzluq: eyni naxış iki qatda çəkilir, qatların ölçü nisbəti F = 1+√2 (gümüş nisbət — səkkizguşəli
//   həndəsənin öz nisbəti). Qat v ∈ [0, 2) yaşayır: ölçüsü F^v, şəffaflığı sin²(πv/2), yavaş dönmə ω·v.
//   İki qatın şəffaflıqlarının cəmi həmişə 1-dir; u 1-ə çatanda qatlar bir pillə sürüşür — tikiş görünmür.
// ═══════════════════════════════════════════════════════
import { tiling, hankin } from './girih.js'

export const F = 1 + Math.SQRT2
export const PERIOD_MS = 36000          // bir F dəfə yaxınlaşma (çox yavaş)
export const SPIN = Math.PI / 24        // bir qat ömründə (v: 0 → 1) dönmə, radian
export const THETA = (67.5 * Math.PI) / 180
export const CELL = 1 + Math.SQRT2      // tilin addımı (tərəf = 1)

/** u ∈ [0,1) üçün görünən iki qat */
export function layersAt(u) {
  const w = ((u % 1) + 1) % 1
  return [w, w + 1].map(v => ({ v, scale: F ** v, alpha: Math.sin((Math.PI * v) / 2) ** 2, rot: SPIN * v }))
}

/** Mərkəzi (0,0) səkkizbucaqlının mərkəzi olan naxış — maxR radiusunda (tərəf = 1 vahid) */
export function patternSegments(maxR) {
  const span = Math.ceil(maxR / CELL) + 2
  const off = span * CELL
  const polys = tiling('8', 1, 2 * off, 2 * off).map(p => ({ ...p, c: [p.c[0] - off, p.c[1] - off] }))
    .filter(p => Math.hypot(p.c[0], p.c[1]) <= maxR + CELL)
  return hankin(polys, THETA)
}

/**
 * Seqmentləri qısa sınıq xətlərə birləşdir (uc-uca): kəsişmə nöqtəsində döngə, tərəfin ortasında düz davam.
 * Ayrı seqmentlərin «butt» ucları künclərdə kəsik qoyurdu, «round» uclar isə telefonda bahadır —
 * sınıq xəttin birləşmələri (miter) həm təmiz, həm ucuzdur. maxLen — xananın içində qalsın deyə.
 */
export function chainSegments(segs, maxLen = 6) {
  const key = (x, y) => `${Math.round(x * 1e3)},${Math.round(y * 1e3)}`
  const at = new Map()
  segs.forEach((g, i) => {
    for (const [x, y] of [[g[0], g[1]], [g[2], g[3]]]) {
      const k = key(x, y)
      if (!at.has(k)) at.set(k, [])
      at.get(k).push(i)
    }
  })
  const used = new Uint8Array(segs.length)
  const other = (g, x, y) => (key(g[0], g[1]) === key(x, y) ? [g[2], g[3]] : [g[0], g[1]])
  const out = []
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue
    used[i] = 1
    const g = segs[i]
    const line = [[g[0], g[1]], [g[2], g[3]]]
    // Yalnız irəli uzat (ən düz davam edən istifadə olunmamış seqment)
    while (line.length <= maxLen) {
      const [px, py] = line[line.length - 2], [x, y] = line[line.length - 1]
      const dx = x - px, dy = y - py, dl = Math.hypot(dx, dy) || 1
      let best = -1, bestDot = -2
      for (const j of at.get(key(x, y)) || []) {
        if (used[j]) continue
        const [nx, ny] = other(segs[j], x, y)
        const ex = nx - x, ey = ny - y, el = Math.hypot(ex, ey) || 1
        const dot = (dx * ex + dy * ey) / (dl * el)
        if (dot > bestDot) { bestDot = dot; best = j }
      }
      if (best < 0) break
      used[best] = 1
      line.push(other(segs[best], x, y))
    }
    out.push(line)
  }
  return out
}

/** Sınıq xətləri ilk nöqtəsinə görə kvadrat xanalara böl (xananın tərəfi G vahid) → { G, cells: Map("i,j" → xətlər) } */
export function gridLines(lines, G) {
  const cells = new Map()
  for (const l of lines) {
    const k = `${Math.floor(l[0][0] / G)},${Math.floor(l[0][1] / G)}`
    let list = cells.get(k)
    if (!list) { list = []; cells.set(k, list) }
    list.push(l)
  }
  return { G, cells }
}

/**
 * Ekranın (w×h, mərkəz — naxışın mərkəzi) naxış vahidindəki sərhəd qutusu: miqyas k, dönmə rot.
 * Dönmüş düzbucaqlının künclərindən; pad — xətlər xana sərhədindən çıxa bilər (bir til addımı).
 */
export function viewBox(w, h, k, rot, pad = CELL) {
  const c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot))
  const hx = (w / 2 * c + h / 2 * s) / k + pad, hy = (w / 2 * s + h / 2 * c) / k + pad
  return [-hx, -hy, hx, hy]
}

/** Qutuya düşən xanaların açarları */
export function cellsIn(grid, [x0, y0, x1, y1]) {
  const out = []
  const G = grid.G
  for (let j = Math.floor(y0 / G); j <= Math.floor(y1 / G); j++) {
    for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) {
      const key = `${i},${j}`
      if (grid.cells.has(key)) out.push(key)
    }
  }
  return out
}

/** Ekran ölçüsünə görə əsas miqyas: orta qatda (v = 1) qısa tərəfdə ~4.5 til görünsün */
export function baseScale(w, h) {
  return Math.min(w, h) / 4.5 / CELL / F
}
