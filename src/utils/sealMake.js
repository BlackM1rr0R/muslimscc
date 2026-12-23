// ═══════════════════════════════════════════════════════
// Möhürdən «əl işi» faylları (/seal → «Düzəldin») — saf funksiyalar, kitabxana yoxdur
//
//   reliefGrid(params, opts)  → { h:Uint8Array, W, H, pitch, … } — 0 boş, 1 lövhə, 2 qabarıq naxış
//   reliefMesh(grid)          → { tris:Uint32Array (təpə indeksləri, üçlük), verts(id) } — su keçirməz səth
//   meshToStl(mesh, grid)     → ArrayBuffer (ikili STL, mm)
//   sealStl(params, opts)     → { buffer, triangles, grid }
//   laserSvg(params, opts)    → SVG sətri: mm vahidi, yalnız xətt (fill yoxdur); qırmızı — kəsmə, göy — oyma
//
// • 3D: disk lövhə (susmaya görə Ø60 mm, qalınlıq 3 mm) + naxış 1.5 mm qabarıq. Naxış hündürlük xəritəsi
//   kimidir: hər xana (0.25 mm) ya lövhədir, ya qabarıq. Möhürün hissələri (utils/seal.sealParts) SVG-dəki
//   sıra ilə «rənglənir»: mürəkkəb və vurğu rəngi — qabarıq, fon rəngi — oyuq (hörgü zolağının içi).
//   Çox nazik xətlər çap olunmur — qabarıq xətt ən azı 0.6 mm; 0.45 mm-dən nazik oyuqlar atılır.
//   Açarlıq deşiyi (istəyə görə) — diskin yuxarısında halqa (Ø10 mm, deşik Ø4 mm).
// • Səth su keçirməzdir (manifold): hər kənar düz iki üçbucağa aiddir (testdə yoxlanır). Bunun üçün
//   (1) iki xana yalnız küncdən toxunanda (şahmat 2×2) biri doldurulur; (2) üfüqi üzlər sətir-sətir
//   zolaqlarla üçbucaqlanır — sərhəddə hər xananın təpəsi var, iç hissədə yox (üçbucaq sayı az olsun).
// • Lazer: kəsmə — xarici kontur (və açarlıq deşiyi), oyma — naxışın xətləri (fill yoxdur, filtr yoxdur).
//   Rənglər LightBurn / RDWorks / Inkscape-də qat kimi tanınır.
// ═══════════════════════════════════════════════════════
import { SEAL_PALETTES, sealParts } from './seal.js'
import { prepParts, insideFill, nearStroke, transformPath } from './sealGeom.js'

export const MAKE_DEFAULTS = { diameter: 60, base: 3, relief: 1.5, keyring: false, cells: 240 }
export const DIAMETERS = [40, 60, 80]
const MIN_RAISE = 0.6, MIN_GROOVE = 0.45            // mm
const LUG = { r: 5, hole: 2, gap: 3 }                // açarlıq halqası: radius, deşik, diskdən çıxıntı (mm)

// Hissənin rolu: 'high' (qabarıq), 'low' (oyuq) və ya null (nəzərə alınmır — məs. solğun fon doldurması)
function roles(parts, pal) {
  const role = (col, op) => {
    if (!col || col === 'none') return null
    if (col === pal.bg) return 'low'
    if ((col === pal.ink || col === pal.accent) && op >= 0.5) return 'high'
    return null
  }
  return parts.map(p => ({ fill: role(p.fill, p.op ?? 1), stroke: p.sw > 0 ? role(p.stroke, p.op ?? 1) : null }))
}

/** Lug mərkəzinin diskin mərkəzindən məsafəsi (mm, yuxarı) */
const lugC = (R) => R + LUG.gap

/** Hündürlük xəritəsi (SVG oxları: y aşağı; sətir jj = 0 — ən aşağı sətir, STL-də y yuxarı) */
export function reliefGrid(params, opts = {}) {
  const o = { ...MAKE_DEFAULTS, ...opts }
  const R = o.diameter / 2, s = R / 100              // mm / möhür vahidi
  const pitch = o.diameter / o.cells
  const m = 2 * pitch
  const xmin = -R - m, xmax = R + m
  const ymin = o.keyring ? -(lugC(R) + LUG.r) - m : -R - m, ymax = R + m
  const W = Math.ceil((xmax - xmin) / pitch), H = Math.ceil((ymax - ymin) / pitch)
  const pal = SEAL_PALETTES[params.pal] || SEAL_PALETTES[0]
  const parts = sealParts(params)
  const rl = roles(parts, pal)
  const prep = prepParts(parts, {
    widthOf: (p) => {
      const i = parts.indexOf(p)
      if (rl[i].stroke === 'high') return Math.max(p.sw, MIN_RAISE / s)
      if (rl[i].stroke === 'low') return p.sw * s >= MIN_GROOVE ? p.sw : 0
      return 0
    },
  })
  const h = new Uint8Array(W * H)
  const c = lugC(R)
  for (let jj = 0; jj < H; jj++) {
    const y = ymax - (jj + 0.5) * pitch               // SVG y (mm)
    for (let i = 0; i < W; i++) {
      const x = xmin + (i + 0.5) * pitch
      const inDisc = Math.hypot(x, y) <= R
      if (!inDisc) {
        if (o.keyring) {
          const d = Math.hypot(x, y + c)
          if (d <= LUG.r && d > LUG.hole) h[jj * W + i] = 1
        }
        continue
      }
      const ux = x / s, uy = y / s
      let high = false
      for (let k = 1; k < prep.length; k++) {      // 0 — diskin özü (lövhə)
        const p = prep[k], b = p.box, r = rl[k]
        if (ux < b[0] || ux > b[2] || uy < b[1] || uy > b[3]) continue
        if (r.fill && insideFill(p.subs, ux, uy)) high = r.fill === 'high'
        if (r.stroke && p.half > 0 && nearStroke(p.subs, ux, uy, p.half)) high = r.stroke === 'high'
      }
      h[jj * W + i] = high ? 2 : 1
    }
  }
  fixDiagonals(h, W, H)
  return { h, W, H, pitch, x0: xmin, y0: -ymax, z: [0, o.base, o.base + o.relief], diameter: o.diameter, keyring: o.keyring }
}

/** İki xana yalnız küncdən toxunmasın (şahmat 2×2) — yoxsa kənar dörd üçbucağa düşür */
export function fixDiagonals(h, W, H) {
  const at = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? 0 : h[j * W + i])
  for (const k of [1, 2]) {
    for (let guard = 0; guard < 50; guard++) {
      let changed = false
      for (let j = 0; j < H - 1; j++) {
        for (let i = 0; i < W - 1; i++) {
          const a = at(i, j) >= k, b = at(i + 1, j) >= k, c = at(i, j + 1) >= k, d = at(i + 1, j + 1) >= k
          let empty = null, full = null
          if (a && d && !b && !c) { empty = [[i + 1, j], [i, j + 1]]; full = [i, j] }
          else if (b && c && !a && !d) { empty = [[i, j], [i + 1, j + 1]]; full = [i + 1, j] }
          if (!empty) continue
          changed = true
          // Boş xanalardan birini doldur (incə diaqonal xətt qopmasın); mümkün deyilsə — doluların birini sil
          const ok = empty.find(([x, y]) => x > 0 && y > 0 && x < W - 1 && y < H - 1 && at(x, y) === k - 1)
          if (ok) h[ok[1] * W + ok[0]] = k
          else h[full[1] * W + full[0]] = k - 1
        }
      }
      if (!changed) break
    }
  }
}

/** Su keçirməz üçbucaq səthi. Təpə id = (səviyyə·(H+1) + gy)·(W+1) + gx */
export function reliefMesh(grid) {
  const { h, W, H } = grid
  const VW = W + 1, VH = H + 1
  const vid = (gx, gy, l) => (l * VH + gy) * VW + gx
  const at = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? 0 : h[j * W + i])
  const out = []
  const tri = (a, b, c) => out.push(a, b, c)

  // Üfüqi üzlər: set(i,j) — bu üzə aid xanalar; l — səviyyə; up — normal yuxarı
  const faces = (set, l, up) => {
    for (let j = 0; j < H; j++) {
      let i = 0
      while (i < W) {
        if (!set(i, j)) { i++; continue }
        const x0 = i
        while (i < W && set(i, j)) i++
        const x1 = i
        const B = [x0], T = [x0]
        for (let x = x0 + 1; x < x1; x++) {
          if (!(set(x - 1, j - 1) && set(x, j - 1))) B.push(x)
          if (!(set(x - 1, j + 1) && set(x, j + 1))) T.push(x)
        }
        B.push(x1); T.push(x1)
        let a = 0, b = 0
        while (a < B.length - 1 || b < T.length - 1) {
          const adv = b === T.length - 1 || (a < B.length - 1 && B[a + 1] <= T[b + 1])
          if (adv) {
            const p = vid(B[a], j, l), q = vid(B[a + 1], j, l), r = vid(T[b], j + 1, l)
            if (up) tri(p, q, r); else tri(p, r, q)
            a++
          } else {
            const p = vid(B[a], j, l), q = vid(T[b + 1], j + 1, l), r = vid(T[b], j + 1, l)
            if (up) tri(p, q, r); else tri(p, r, q)
            b++
          }
        }
      }
    }
  }
  const inSet = (pred) => (i, j) => pred(at(i, j))
  faces(inSet(v => v >= 1), 0, false)               // alt üz (z = 0)
  faces(inSet(v => v === 1), 1, true)               // lövhənin üstü
  faces(inSet(v => v === 2), 2, true)               // naxışın üstü

  // Divarlar — hər səviyyə ayrıca (şaquli kənarlar səviyyələrdə bölünür)
  for (const k of [1, 2]) {
    for (let j = 0; j < H; j++) {
      for (let X = 0; X <= W; X++) {
        const L = at(X - 1, j) >= k, Rr = at(X, j) >= k
        if (L === Rr) continue
        const a = vid(X, j, k - 1), b = vid(X, j + 1, k - 1), c = vid(X, j + 1, k), d = vid(X, j, k)
        if (L) { tri(a, b, c); tri(a, c, d) } else { tri(a, c, b); tri(a, d, c) }   // normal +x / −x
      }
    }
    for (let Y = 0; Y <= H; Y++) {
      for (let i = 0; i < W; i++) {
        const D = at(i, Y - 1) >= k, U = at(i, Y) >= k
        if (D === U) continue
        const a = vid(i, Y, k - 1), b = vid(i + 1, Y, k - 1), c = vid(i + 1, Y, k), d = vid(i, Y, k)
        if (D) { tri(a, c, b); tri(a, d, c) } else { tri(a, b, c); tri(a, c, d) }   // normal +y / −y
      }
    }
  }
  const tris = Uint32Array.from(out)
  const pos = (id) => {
    const gx = id % VW, r = Math.floor(id / VW), gy = r % VH, l = Math.floor(r / VH)
    return [grid.x0 + gx * grid.pitch, grid.y0 + gy * grid.pitch, grid.z[l]]
  }
  return { tris, pos, count: tris.length / 3 }
}

/** İkili STL (little-endian): 80 bayt başlıq, say, hər üçbucaq 50 bayt */
export function meshToStl(mesh) {
  const n = mesh.count
  const buf = new ArrayBuffer(84 + n * 50)
  const dv = new DataView(buf)
  const head = 'muslims.cc geometric seal relief (mm)'
  for (let i = 0; i < 80; i++) dv.setUint8(i, i < head.length ? head.charCodeAt(i) : 32)
  dv.setUint32(80, n, true)
  let o = 84
  for (let t = 0; t < n; t++) {
    const A = mesh.pos(mesh.tris[3 * t]), B = mesh.pos(mesh.tris[3 * t + 1]), C = mesh.pos(mesh.tris[3 * t + 2])
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2]
    const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2]
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const L = Math.hypot(nx, ny, nz) || 1
    nx /= L; ny /= L; nz /= L
    for (const v of [nx, ny, nz, ...A, ...B, ...C]) { dv.setFloat32(o, v, true); o += 4 }
    dv.setUint16(o, 0, true); o += 2
  }
  return buf
}

export function sealStl(params, opts = {}) {
  const grid = reliefGrid(params, opts)
  const mesh = reliefMesh(grid)
  return { buffer: meshToStl(mesh), triangles: mesh.count, grid, mesh }
}

const r3 = (v) => (Math.round(v * 1000) / 1000).toString()

/** Lazer üçün SVG: mm, yalnız xətt; <g id="cut"> qırmızı, <g id="engrave"> göy */
export function laserSvg(params, opts = {}) {
  const o = { ...MAKE_DEFAULTS, ...opts }
  const R = o.diameter / 2, s = R / 100, m = 2
  const top = o.keyring ? lugC(R) + LUG.r : R
  const w = 2 * (R + m), hgt = R + top + 2 * m
  const tx = R + m, ty = top + m                       // mərkəz (mm)
  const pal = SEAL_PALETTES[params.pal] || SEAL_PALETTES[0]
  const parts = sealParts(params)
  const rl = roles(parts, pal)
  const cut = []
  if (o.keyring) {
    // Disk ∪ halqa konturu: iki çevrənin kəsişməsi
    const c = lugC(R), rl2 = LUG.r
    const y = (rl2 * rl2 - R * R - c * c) / (2 * c), x = Math.sqrt(R * R - y * y)
    const large = y + c > 0 ? 1 : 0
    cut.push(`M${r3(tx + x)} ${r3(ty + y)}A${r3(R)} ${r3(R)} 0 1 1 ${r3(tx - x)} ${r3(ty + y)}A${rl2} ${rl2} 0 ${large} 1 ${r3(tx + x)} ${r3(ty + y)}Z`)
    const hy = ty - c, hr = LUG.hole
    cut.push(`M${r3(tx - hr)} ${r3(hy)}A${hr} ${hr} 0 1 0 ${r3(tx + hr)} ${r3(hy)}A${hr} ${hr} 0 1 0 ${r3(tx - hr)} ${r3(hy)}Z`)
  } else {
    cut.push(`M${r3(tx - R)} ${r3(ty)}A${r3(R)} ${r3(R)} 0 1 0 ${r3(tx + R)} ${r3(ty)}A${r3(R)} ${r3(R)} 0 1 0 ${r3(tx - R)} ${r3(ty)}Z`)
  }
  const seen = new Set(), engrave = []
  parts.forEach((p, i) => {
    if (i === 0) return                                 // disk — kəsmə konturudur
    const r = rl[i]
    // Oyma: qabarıq hissələrin konturu (xətt və ya doldurma); fon rəngli iç zolaq — ikinci xətt deyil
    if (r.fill !== 'high' && r.stroke !== 'high') return
    if (seen.has(p.d)) return
    seen.add(p.d)
    engrave.push(transformPath(p.d, s, tx, ty))
  })
  const path = (d) => `<path d="${d}"/>`
  return `<?xml version="1.0" encoding="UTF-8"?>\n`
    + `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${r3(w)}mm" height="${r3(hgt)}mm" viewBox="0 0 ${r3(w)} ${r3(hgt)}">\n`
    + `<title>muslims.cc geometric seal — laser (red: cut, blue: engrave)</title>\n`
    + `<g id="engrave" inkscape:groupmode="layer" inkscape:label="Engrave" fill="none" stroke="#0000ff" stroke-width="0.1">${engrave.map(path).join('')}</g>\n`
    + `<g id="cut" inkscape:groupmode="layer" inkscape:label="Cut" fill="none" stroke="#ff0000" stroke-width="0.1">${cut.map(path).join('')}</g>\n`
    + `</svg>\n`
}
