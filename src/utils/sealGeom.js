// ═══════════════════════════════════════════════════════
// Möhürün həndəsəsi — SVG yolunu (sealParts-ın `d` sətirləri) oxumaq, sınıq xəttə çevirmək,
// ölçüsünü dəyişmək və nöqtə-nöqtə «rəngləmək» (saf funksiyalar; canvas lazım deyil — testdə də işləyir)
//
//   parsePath(d)              → mütləq əmrlər [{ c:'M'|'L'|'Q'|'A'|'Z', … }]
//   flattenPath(d)            → [{ pts:[[x,y]…], closed }] (əyrilər və qövslər qısa düz xətlərə)
//   transformPath(d, s, tx, ty) → eyni yol, x' = s·x + tx (qövslər dəqiq qalır — lazer SVG-si üçün)
//   prepParts(parts)          → rəngləmə üçün hazır hissələr (sınıq xətt + çərçivə)
//   paintAt(prep, x, y)       → { rgb:[r,g,b], a } — həmin nöqtədə hissələrin üst-üstə rəngi (rəssam alqoritmi)
//   insideFill(sub, x, y) · nearStroke(sub, x, y, half)
//
// İşlədənlər: utils/sealMake.js (3D çap üçün STL, lazer SVG), utils/sealStitch.js (tikmə sxemi).
// Dəstəklənən əmrlər: M m L l H h V v Q q A a Z z (sealParts yalnız M L Q a Z yazır).
// ═══════════════════════════════════════════════════════

const NUM = /[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/y
const ARGS = { M: 2, L: 2, H: 1, V: 1, Q: 4, A: 7, Z: 0, C: 6 }

/** SVG yol sətri → mütləq əmrlər */
export function parsePath(d) {
  const s = String(d || '')
  const out = []
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0
  const ws = () => { while (i < s.length && /[\s,]/.test(s[i])) i++ }
  const num = () => {
    ws()
    NUM.lastIndex = i
    const m = NUM.exec(s)
    if (!m) throw new Error(`path: rəqəm gözlənilirdi (${i})`)
    i = NUM.lastIndex
    return +m[0]
  }
  // Qövs bayraqları bitişik yazıla bilər ("a1 1 0 10 2 0")
  const flag = () => { ws(); const c = s[i++]; if (c !== '0' && c !== '1') throw new Error('path: bayraq'); return +c }
  for (;;) {
    ws()
    if (i >= s.length) break
    if (/[a-zA-Z]/.test(s[i])) cmd = s[i++]
    else if (!cmd) throw new Error('path: əmr yoxdur')
    const C = cmd.toUpperCase(), rel = cmd !== C
    if (!(C in ARGS)) throw new Error(`path: dəstəklənməyən əmr ${cmd}`)
    if (C === 'Z') { out.push({ c: 'Z' }); x = sx; y = sy; continue }
    if (C === 'M') {
      const nx = num() + (rel ? x : 0), ny = num() + (rel ? y : 0)
      out.push({ c: 'M', x: nx, y: ny }); x = sx = nx; y = sy = ny
      cmd = rel ? 'l' : 'L'                                 // M-dən sonrakı cütlər — L
    } else if (C === 'L') {
      const nx = num() + (rel ? x : 0), ny = num() + (rel ? y : 0)
      out.push({ c: 'L', x: nx, y: ny }); x = nx; y = ny
    } else if (C === 'H') {
      const nx = num() + (rel ? x : 0); out.push({ c: 'L', x: nx, y }); x = nx
    } else if (C === 'V') {
      const ny = num() + (rel ? y : 0); out.push({ c: 'L', x, y: ny }); y = ny
    } else if (C === 'Q') {
      const x1 = num() + (rel ? x : 0), y1 = num() + (rel ? y : 0)
      const nx = num() + (rel ? x : 0), ny = num() + (rel ? y : 0)
      out.push({ c: 'Q', x1, y1, x: nx, y: ny }); x = nx; y = ny
    } else if (C === 'C') {
      const x1 = num() + (rel ? x : 0), y1 = num() + (rel ? y : 0)
      const x2 = num() + (rel ? x : 0), y2 = num() + (rel ? y : 0)
      const nx = num() + (rel ? x : 0), ny = num() + (rel ? y : 0)
      out.push({ c: 'C', x1, y1, x2, y2, x: nx, y: ny }); x = nx; y = ny
    } else if (C === 'A') {
      const rx = num(), ry = num(), rot = num(), large = flag(), sweep = flag()
      const nx = num() + (rel ? x : 0), ny = num() + (rel ? y : 0)
      out.push({ c: 'A', rx, ry, rot, large, sweep, x: nx, y: ny }); x = nx; y = ny
    }
  }
  return out
}

// SVG qövsü: son nöqtələrdən mərkəzə (SVG 1.1, F.6.5)
function arcPoints(x0, y0, a, step) {
  let { rx, ry } = a
  const { x, y } = a
  if (!rx || !ry || (x0 === x && y0 === y)) return [[x, y]]
  rx = Math.abs(rx); ry = Math.abs(ry)
  const phi = (a.rot * Math.PI) / 180, cp = Math.cos(phi), sp = Math.sin(phi)
  const dx = (x0 - x) / 2, dy = (y0 - y) / 2
  const x1 = cp * dx + sp * dy, y1 = -sp * dx + cp * dy
  const lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry)
  if (lam > 1) { const k = Math.sqrt(lam); rx *= k; ry *= k }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1
  let co = Math.sqrt(Math.max(0, num / den))
  if (a.large === a.sweep) co = -co
  const cx1 = (co * rx * y1) / ry, cy1 = (-co * ry * x1) / rx
  const cx = cp * cx1 - sp * cy1 + (x0 + x) / 2, cy = sp * cx1 + cp * cy1 + (y0 + y) / 2
  const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
  const t1 = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry)
  let dt = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry)
  if (!a.sweep && dt > 0) dt -= 2 * Math.PI
  if (a.sweep && dt < 0) dt += 2 * Math.PI
  const n = Math.max(6, Math.min(96, Math.ceil((Math.abs(dt) * Math.max(rx, ry)) / step)))
  const pts = []
  for (let k = 1; k <= n; k++) {
    const t = t1 + (dt * k) / n
    const ex = rx * Math.cos(t), ey = ry * Math.sin(t)
    pts.push(k === n ? [x, y] : [cp * ex - sp * ey + cx, sp * ex + cp * ey + cy])
  }
  return pts
}

/** Yol → sınıq xətlər. step — qövsün təxmini addımı (yolun vahidində) */
export function flattenPath(d, step = 0.6) {
  const subs = []
  let cur = null, x = 0, y = 0
  for (const e of parsePath(d)) {
    if (e.c === 'M') { cur = { pts: [[e.x, e.y]], closed: false }; subs.push(cur); x = e.x; y = e.y; continue }
    if (!cur) { cur = { pts: [[x, y]], closed: false }; subs.push(cur) }
    if (e.c === 'Z') {
      cur.closed = true
      const [fx, fy] = cur.pts[0]
      x = fx; y = fy
      cur = null
      continue
    }
    if (e.c === 'L') cur.pts.push([e.x, e.y])
    else if (e.c === 'Q') {
      const n = 10
      for (let k = 1; k <= n; k++) {
        const t = k / n, u = 1 - t
        cur.pts.push([u * u * x + 2 * u * t * e.x1 + t * t * e.x, u * u * y + 2 * u * t * e.y1 + t * t * e.y])
      }
    } else if (e.c === 'C') {
      const n = 14
      for (let k = 1; k <= n; k++) {
        const t = k / n, u = 1 - t
        cur.pts.push([u * u * u * x + 3 * u * u * t * e.x1 + 3 * u * t * t * e.x2 + t * t * t * e.x,
          u * u * u * y + 3 * u * u * t * e.y1 + 3 * u * t * t * e.y2 + t * t * t * e.y])
      }
    } else if (e.c === 'A') cur.pts.push(...arcPoints(x, y, e, step))
    x = e.x; y = e.y
  }
  return subs.filter(s => s.pts.length > 0)
}

const r3 = (v) => (Math.round(v * 1000) / 1000).toString()

/** Yolun bütün koordinatlarını x' = s·x + tx, y' = s·y + ty ilə köçür (qövslər qövs qalır) */
export function transformPath(d, s, tx = 0, ty = 0) {
  const X = (v) => r3(v * s + tx), Y = (v) => r3(v * s + ty)
  return parsePath(d).map(e => {
    switch (e.c) {
      case 'M': case 'L': return `${e.c}${X(e.x)} ${Y(e.y)}`
      case 'Q': return `Q${X(e.x1)} ${Y(e.y1)} ${X(e.x)} ${Y(e.y)}`
      case 'C': return `C${X(e.x1)} ${Y(e.y1)} ${X(e.x2)} ${Y(e.y2)} ${X(e.x)} ${Y(e.y)}`
      case 'A': return `A${r3(e.rx * s)} ${r3(e.ry * s)} ${r3(e.rot)} ${e.large} ${e.sweep} ${X(e.x)} ${Y(e.y)}`
      default: return 'Z'
    }
  }).join('')
}

// Alt yollardan seqment massivi [ax, ay, bx, by, …]; close — həmişə qapat (doldurma üçün)
function segArray(subs, close) {
  const out = []
  for (const { pts, closed } of subs) {
    const n = pts.length
    if (n === 1) { out.push(pts[0][0], pts[0][1], pts[0][0], pts[0][1]); continue }
    for (let i = 0; i < n - 1; i++) out.push(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])
    if (close || closed) out.push(pts[n - 1][0], pts[n - 1][1], pts[0][0], pts[0][1])
  }
  return Float64Array.from(out)
}
const SEGS = new WeakMap()
const segsOf = (subs, close) => {
  let c = SEGS.get(subs)
  if (!c) { c = {}; SEGS.set(subs, c) }
  const k = close ? 'f' : 's'
  return c[k] || (c[k] = segArray(subs, close))
}

/** Cüt-tək qaydası ilə doldurulan sahənin içindədirmi (bütün alt yollar qapalı sayılır) */
export function insideFill(subs, px, py) {
  const g = segsOf(subs, true)
  let inside = false
  for (let k = 0; k < g.length; k += 4) {
    const yi = g[k + 1], yj = g[k + 3]
    if ((yi > py) !== (yj > py)) {
      const xi = g[k], xj = g[k + 2]
      if (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
    }
  }
  return inside
}

/** Nöqtə xəttin (qalınlığı 2·half) üstündədirmi */
export function nearStroke(subs, px, py, half) {
  const g = segsOf(subs, false)
  const h2 = half * half
  for (let k = 0; k < g.length; k += 4) {
    const ax = g[k], ay = g[k + 1], bx = g[k + 2], by = g[k + 3]
    // Ucuz rədd: nöqtə seqmentin (qalınlıqla genişlənmiş) qutusundan kənardadır
    if ((px < ax - half && px < bx - half) || (px > ax + half && px > bx + half)
      || (py < ay - half && py < by - half) || (py > ay + half && py > by + half)) continue
    const vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay
    const L = vx * vx + vy * vy
    let t = L ? (wx * vx + wy * vy) / L : 0
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const dx = wx - t * vx, dy = wy - t * vy
    if (dx * dx + dy * dy <= h2) return true
  }
  return false
}

export const hexRgb = (hex) => {
  const h = String(hex).replace('#', '')
  const f = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)]
}
export const rgbHex = ([r, g, b]) => `#${[r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`

/**
 * Rəngləmə üçün hissələr. widthOf(part) — xəttin qalınlığını dəyişmək üçün (məs. 3D çapda minimum qalınlıq).
 * Hər hissə: { subs, box:[x0,y0,x1,y1], fill:rgb|null, stroke:rgb|null, half, op, src }
 */
export function prepParts(parts, { widthOf = (p) => p.sw } = {}) {
  return parts.map((p) => {
    const subs = flattenPath(p.d)
    const fill = p.fill && p.fill !== 'none' ? hexRgb(p.fill) : null
    const w = p.stroke && p.stroke !== 'none' && p.sw > 0 ? widthOf(p) : 0
    const stroke = w > 0 ? hexRgb(p.stroke) : null
    const half = w / 2
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const s of subs) for (const [x, y] of s.pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y }
    return { subs, box: [x0 - half, y0 - half, x1 + half, y1 + half], fill, stroke, half, op: p.op ?? 1, src: p }
  })
}

const over = (c, a, rgb, op) => {
  // «üstünə» qarışdırma: yeni rəng op şəffaflığı ilə
  const na = op + a * (1 - op)
  if (na <= 0) return [c, 0]
  const k = op / na
  return [[c[0] + (rgb[0] - c[0]) * k, c[1] + (rgb[1] - c[1]) * k, c[2] + (rgb[2] - c[2]) * k], na]
}

/** Nöqtədə hissələrin üst-üstə rəngi (SVG-dəki sıra ilə: əvvəl doldurma, sonra xətt) */
export function paintAt(prep, px, py) {
  let c = [0, 0, 0], a = 0
  for (const p of prep) {
    const b = p.box
    if (px < b[0] || px > b[2] || py < b[1] || py > b[3]) continue
    if (p.fill && insideFill(p.subs, px, py)) [c, a] = over(c, a, p.fill, p.op)
    if (p.stroke && nearStroke(p.subs, px, py, p.half)) [c, a] = over(c, a, p.stroke, p.op)
  }
  return { rgb: c, a }
}
