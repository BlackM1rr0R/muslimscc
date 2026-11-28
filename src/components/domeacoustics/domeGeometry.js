// ═══════════════════════════════════════════════════════
// Günbəzin akustikası — üç məkanın kəsik şəkli (SVG, viewBox 0 0 400 260) və səs şüaları
// (güzgü əks olunması, saf hesab — tests/unit/dome-acoustics.test.js)
//
// Hər məkan: əks etdirən seqmentlər (döşəmə, divarlar, tavan/günbəz — qövslər çoxbucaqlı kimi),
// şəkil üçün kontur (outline), mənbə nöqtəsi. Açıq həyətdə yuxarı gedən şüa göyə çıxır.
// ═══════════════════════════════════════════════════════

export const VIEW = { w: 400, h: 260 }
const FLOOR = 245

/** Qövs nöqtələri: mərkəz (cx, cy), radius r, bucaqlar dərəcə ilə (SVG: y aşağı, 0° — sağ, −90° — yuxarı) */
export function arcPoints(cx, cy, r, a0, a1, n = 24) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
  }
  return pts
}
const segsOf = (pts) => pts.slice(1).map((p, i) => [pts[i], p])
const pathOf = (pts, close = false) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') + (close ? 'Z' : '')

function courtyard() {
  // Həyət: iki tərəfdə tağlı qalereya (revaq), yuxarı açıq
  const L = 40, Rr = 360, top = 160
  const inner = [[L, top], [L, FLOOR], [Rr, FLOOR], [Rr, top]]
  const arches = []
  for (const x0 of [L - 30, Rr]) {
    for (let i = 0; i < 2; i++) {
      const x = x0 + 3 + i * 13.5
      arches.push(pathOf([[x, FLOOR], [x, 195], ...arcPoints(x + 5, 195, 5, 180, 360, 8).slice(1), [x + 10, FLOOR]]))
    }
  }
  return {
    id: 'courtyard', bounces: 3,
    src: [92, 222],
    segs: segsOf(inner),
    outline: pathOf([[L - 30, top - 8], [L, top - 8], [L, top], [L, FLOOR], [Rr, FLOOR], [Rr, top], [Rr, top - 8], [Rr + 30, top - 8], [Rr + 30, FLOOR], [L - 30, FLOOR]], true),
    interior: pathOf([[L, 0], [L, FLOOR], [Rr, FLOOR], [Rr, 0]], true),
    // Açıq həyət: yalnız qalereyaların iç üzü və döşəmə (tavan yoxdur)
    room: pathOf(inner), open: true,
    deco: arches,
  }
}

function smallMosque() {
  // Kiçik məhəllə məscidi: düz dam + kiçik günbəz, yanda minarə (yalnız şəkil)
  const L = 105, Rr = 295, roof = 150
  const dome = arcPoints(200, roof, 62, 180, 360, 20)
  const inner = [[L, roof], [L, FLOOR], [Rr, FLOOR], [Rr, roof], [262, roof], ...dome.slice().reverse(), [L, roof]]
  return {
    id: 'small', bounces: 7,
    src: [140, 225],
    segs: segsOf(inner),
    outline: pathOf([[L - 8, FLOOR], [L - 8, roof - 6], [130, roof - 6], ...arcPoints(200, roof - 6, 70, 180, 360, 20), [Rr + 8, roof - 6], [Rr + 8, FLOOR]], true),
    interior: pathOf(inner, true),
    room: pathOf(inner, true),
    deco: [
      pathOf([[318, FLOOR], [318, 70], [323, 58], [328, 70], [328, FLOOR]], true),
      pathOf([[200, roof - 76], [200, roof - 90]]),
    ],
  }
}

function greatDome() {
  // Böyük mərkəzi günbəz + iki yarımgünbəz; günbəzin altında pəncərə halqası
  const L = 40, Rr = 360, wall = 165
  const semiL = arcPoints(110, wall, 70, 180, 270, 12)   // (40,165) → (110,95)
  const main = arcPoints(200, 95, 90, 180, 360, 28)      // (110,95) → (290,95)
  const semiR = arcPoints(290, wall, 70, 270, 360, 12)   // (290,95) → (360,165)
  const ceiling = [...semiL, ...main.slice(1), ...semiR.slice(1)]
  const inner = [[L, FLOOR], [Rr, FLOOR], [Rr, wall], ...ceiling.slice().reverse(), [L, FLOOR]]
  const windows = arcPoints(200, 95, 84, 190, 350, 10).slice(1, -1)
  return {
    id: 'dome', bounces: 10,
    src: [120, 222],
    segs: segsOf(inner),
    outline: pathOf([[L - 8, FLOOR], [L - 8, wall], ...arcPoints(110, wall, 78, 180, 270, 12), ...arcPoints(200, 95, 98, 180, 360, 28).slice(1), ...arcPoints(290, wall, 78, 270, 360, 12).slice(1), [Rr + 8, FLOOR]], true),
    interior: pathOf(inner, true),
    room: pathOf(inner, true),
    deco: windows.map(([x, y]) => `M${(x - 2).toFixed(1)} ${(y + 3).toFixed(1)}h4v-5a2 2 0 0 0-4 0z`),
  }
}

export const SHAPES = { courtyard: courtyard(), small: smallMosque(), dome: greatDome() }

/** Şüa və seqmentin kəsişməsi: { t, n } (t — şüa üzrə məsafə, n — vahid normal) və ya null */
export function hitSegment(o, d, [a, b]) {
  const ex = b[0] - a[0], ey = b[1] - a[1]
  const den = d[0] * ey - d[1] * ex
  if (Math.abs(den) < 1e-12) return null
  const ax = a[0] - o[0], ay = a[1] - o[1]
  const t = (ax * ey - ay * ex) / den
  const u = (ax * d[1] - ay * d[0]) / den
  if (t <= 1e-6 || u < 0 || u > 1) return null
  const len = Math.hypot(ex, ey)
  return { t, n: [-ey / len, ex / len] }
}

/**
 * Şüanın yolu: mənbədən `angle` (dərəcə) istiqamətində, `bounces` dəfə güzgü əks olunması ilə.
 * Heç nəyə dəymirsə (açıq səma) `escape` məsafəsinə qədər gedib dayanır. → { pts, len }
 */
export function traceRay(src, angle, segs, bounces, escape = 320) {
  let o = src.slice()
  let d = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)]
  const pts = [o]
  let len = 0
  for (let k = 0; k <= bounces; k++) {
    let best = null
    for (const s of segs) {
      const h = hitSegment(o, d, s)
      if (h && (!best || h.t < best.t)) best = h
    }
    if (!best) {
      pts.push([o[0] + d[0] * escape, o[1] + d[1] * escape])
      len += escape
      break
    }
    const p = [o[0] + d[0] * best.t, o[1] + d[1] * best.t]
    pts.push(p)
    len += best.t
    if (k === bounces) break
    const dot = d[0] * best.n[0] + d[1] * best.n[1]
    d = [d[0] - 2 * dot * best.n[0], d[1] - 2 * dot * best.n[1]]
    o = p
  }
  return { pts, len }
}

/** Məkanın şüaları (SVG path + uzunluq) — mənbədən yuxarı yarımkürəyə bərabər paylanmış */
export function raysFor(id, count = 13) {
  const sh = SHAPES[id]
  const out = []
  for (let i = 0; i < count; i++) {
    const a = -172 + (164 * i) / (count - 1)
    const r = traceRay(sh.src, a, sh.segs, sh.bounces)
    out.push({ d: pathOf(r.pts), len: r.len, bounces: r.pts.length - 2 })
  }
  return out
}
