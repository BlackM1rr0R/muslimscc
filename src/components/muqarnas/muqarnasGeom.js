// ═══════════════════════════════════════════════════════
// Müqərnəs qurucusu (/muqarnas) — planın həndəsəsi və aşağıdan görünüş, saf hesab
// (tests/unit/muqarnas.test.js). DOM, window, Intl yoxdur — prerender-də də, testdə də işləyir.
//
// Plan: N × N kvadrat şəbəkə — tağın aşağıdan (yuxarıya) proyeksiyası. Kənar — divar,
// mərkəz — tağın ən uca yeri. Hər xananın forması (s) və pilləsi (t, 1…MAX_TIER) var:
//   sq   — kvadrat (bir hüceyrə)
//   rh   — romb: kənarların ortalarından keçən romb + 4 künc üçbucağı
//   oct  — səkkizbucaq + 4 künc üçbucağı
//   half — yarım kvadrat: diaqonalla iki üçbucaq; d (0…3) — «aşağı» küncün nömrəsi
// Takht-i Sulayman lövhəsindəki kimi plan kvadrat, üçbucaq və rombdan ibarətdir.
//
// Hündürlük (pillə vahidi ilə):
//   • şəbəkə düyünü: divarda 0, içəridə ona toxunan xanaların ən kiçik pilləsi — hüceyrə aşağı
//     pillənin xəttindən yuxarı pillənin xəttinə qalxır (səth kəsilməzdir);
//   • xananın içindəki nöqtə: dörd küncün bilinear qarışığı (kənarda qonşu ilə eyni);
//   • hər hüceyrənin ortası yuxarı çökür (taxça kimi «kasa», aşağıdan baxanda içəri batıq),
//     pilləsi qonşularından ucadırsa daha da dərinə gedir.
// Qurulma: p (0 → ən uca pillə) — nöqtənin hündürlüyü min(h, p): pillələr bir-bir oturur.
//
// Görünüş: kamera aşağıdadır, yuxarı baxır; tilt — şaquldan meyl, rot — şaquli ox ətrafında
// dönmə. Perspektiv proyeksiya, uzaqdan yaxına çəkmə (rəssam alqoritmi), arxası dönük üzlər
// atılır. İşıq dünyaya bağlıdır (pəncərədən gəlir), Lambert + ətraf işığı.
// ═══════════════════════════════════════════════════════

export const N = 8
export const MAX_TIER = 5
export const SHAPES = ['sq', 'rh', 'oct', 'half']
export const PALETTES = ['plaster', 'white', 'brick']
export const PRESETS = ['alhambra', 'isfahan', 'rings']

const RAD = Math.PI / 180
const A = 1 - Math.SQRT1_2   // səkkizbucağın kənardakı nöqtəsi (düzgün səkkizbucaq)
const H = 1.25               // bir pillənin hündürlüyü (xana = 1)
const DIST = N * 1.05        // kameranın hədəfdən məsafəsi (yaxın — güclü perspektiv)
const C0 = [[0, 0], [1, 0], [1, 1], [0, 1]]

export const cellAt = (i, j) => j * N + i
export const mkCell = (s = 'sq', t = 1, d = 0) => ({ s, t, d })
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const lerp2 = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]

/** Xananın ən aşağı pilləsi (halqa): 0 — divar boyu, N/2 − 1 — mərkəz */
export const ringOf = (i, j) => Math.min(i, j, N - 1 - i, N - 1 - j)

function signedArea(pts) {
  let a = 0
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k], q = pts[(k + 1) % pts.length]
    a += p[0] * q[1] - q[0] * p[1]
  }
  return a / 2
}
const ccw = (pts) => (signedArea(pts) < 0 ? pts.slice().reverse() : pts)

/**
 * Formanın üzləri (xananın yerli koordinatında, 0…1).
 * → [{ pts: [[x, y]…], role: 'main' | 'minor', cup }] — cup: ortanın çökməsi (pillə vahidi)
 */
export function shapeFacets(s, d = 0) {
  if (s === 'rh') {
    const m = [0, 1, 2, 3].map((k) => lerp2(C0[k], C0[(k + 1) % 4], 0.5))
    return [
      { pts: m, role: 'main', cup: 0.34 },
      ...[0, 1, 2, 3].map((k) => ({ pts: ccw([C0[k], m[k], m[(k + 3) % 4]]), role: 'minor', cup: 0.1 })),
    ]
  }
  if (s === 'oct') {
    const e1 = [0, 1, 2, 3].map((k) => lerp2(C0[k], C0[(k + 1) % 4], A))
    const e2 = [0, 1, 2, 3].map((k) => lerp2(C0[k], C0[(k + 1) % 4], 1 - A))
    const oct = []
    for (let k = 0; k < 4; k++) oct.push(e1[k], e2[k])
    return [
      { pts: oct, role: 'main', cup: 0.36 },
      ...[0, 1, 2, 3].map((k) => ({ pts: ccw([C0[k], e1[k], e2[(k + 3) % 4]]), role: 'minor', cup: 0.08 })),
    ]
  }
  if (s === 'half') {
    const k = ((d % 4) + 4) % 4
    const c = (n) => C0[(k + n) % 4]
    return [
      { pts: ccw([c(0), c(1), c(3)]), role: 'minor', cup: 0.16 },
      { pts: ccw([c(1), c(2), c(3)]), role: 'main', cup: 0.28 },
    ]
  }
  return [{ pts: C0, role: 'main', cup: 0.3 }]
}

// ── Simmetriya (kvadratın 8 simmetriyası, D4) — nöqtə [0, N]² daxilində ──
const OPS = [
  (x, y) => [x, y], (x, y) => [N - x, y], (x, y) => [x, N - y], (x, y) => [N - x, N - y],
  (x, y) => [y, x], (x, y) => [N - y, N - x], (x, y) => [N - y, x], (x, y) => [y, N - x],
]

/** Xananın (i, j) və yarım kvadratın istiqamətinin (d) simmetrik surətləri — təkrarsız */
export function symImages(i, j, d = 0) {
  const out = []
  const seen = new Set()
  for (const op of OPS) {
    const [cx, cy] = op(i + 0.5, j + 0.5)
    const ni = Math.floor(cx), nj = Math.floor(cy)
    const key = nj * N + ni
    if (seen.has(key)) continue
    seen.add(key)
    const [px, py] = op(i + C0[d][0], j + C0[d][1])
    const lx = Math.round(px - ni), ly = Math.round(py - nj)
    const nd = C0.findIndex((c) => c[0] === lx && c[1] === ly)
    out.push({ i: ni, j: nj, d: nd })
  }
  return out
}

/** Yarım kvadratın təbii istiqaməti: «aşağı» künc — mərkəzdən ən uzaq künc (divara, küncə doğru) */
export function autoDir(i, j) {
  let best = 0, bd = -1
  for (let k = 0; k < 4; k++) {
    const dx = i + C0[k][0] - N / 2, dy = j + C0[k][1] - N / 2
    const dd = dx * dx + dy * dy + k * 1e-9   // bərabərlikdə sabit seçim
    if (dd > bd) { bd = dd; best = k }
  }
  return best
}

/**
 * Fırça: { kind: 'shape', s } və ya { kind: 'tier', t }. sym — 8 tərəfə əks etdir.
 * Yarım kvadrata yenidən «forma» fırçası vurulanda döndərilir (rotate = false — sürüşdürərək boyamada yox).
 * → yeni massiv (köhnəsi dəyişmir) və ya dəyişiklik yoxdursa eyni massiv
 */
export function applyBrush(cells, i, j, brush, sym = true, rotate = true) {
  const cur = cells[cellAt(i, j)]
  let next
  if (brush.kind === 'tier') next = { ...cur, t: clamp(Math.round(brush.t), 1, MAX_TIER) }
  else if (brush.s === 'half') next = { ...cur, s: 'half', d: cur.s === 'half' ? (rotate ? (cur.d + 1) % 4 : cur.d) : autoDir(i, j) }
  else next = { ...cur, s: brush.s, d: 0 }
  const targets = sym ? symImages(i, j, next.d) : [{ i, j, d: next.d }]
  let changed = false
  const out = cells.slice()
  for (const tg of targets) {
    const k = cellAt(tg.i, tg.j)
    const old = out[k]
    const c = brush.kind === 'tier' ? { ...old, t: next.t } : { s: next.s, t: old.t, d: next.s === 'half' ? tg.d : 0 }
    if (c.s !== old.s || c.t !== old.t || c.d !== old.d) { out[k] = c; changed = true }
  }
  return changed ? out : cells
}

// ── Nümunələr (simmetrik, mərkəzdən |dx|, |dy| ilə) — sadələşdirilmiş həndəsi rekonstruksiya ──
export function makePreset(name) {
  const out = []
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const a = Math.abs(i + 0.5 - N / 2), b = Math.abs(j + 0.5 - N / 2)
      const hi = Math.max(a, b), lo = Math.min(a, b)
      const ring = ringOf(i, j)
      let s = 'sq', t = ring + 1
      if (name === 'alhambra') {
        // Səkkizbucaqlı (oktaqonal) yüksəliş: künclər aşağı, mərkəzdə 8 guşəli ulduz
        t = clamp(ring + 1 + (lo < 1 ? 1 : 0), 1, MAX_TIER)
        if (hi < 1) s = 'half'                       // mərkəz: 4 yarım kvadrat + kvadrat = ulduz
        else if (hi < 2) s = lo < 1 ? 'rh' : 'oct'
        else if (hi < 3) s = lo < 2 ? 'oct' : 'half'
        else s = lo < 2 ? 'sq' : lo < 3 ? 'rh' : 'half'
      } else if (name === 'isfahan') {
        // Dördkünc otaqdan günbəzə keçid: künclərdə tromp kimi diaqonal, sonra halqalar
        t = ring + 1
        if (a === b) s = 'half'                       // diaqonal boyu — künc tağı (tromp) xətti
        else if (ring === 0) s = 'sq'                 // divar boyu taxçalar
        else if (ring === 1) s = 'rh'
        else s = 'oct'
        if (ring === 0 && lo > 2) t = 1
      }
      out.push(mkCell(s, t, s === 'half' ? autoDir(i, j) : 0))
    }
  }
  return out
}

/** Hüceyrə və pillə sayı (statistika) */
export function stats(cells) {
  let facets = 0, tiers = 0
  for (const c of cells) {
    facets += shapeFacets(c.s, c.d).length
    if (c.t > tiers) tiers = c.t
  }
  return { cells: facets, tiers }
}

/** Şəbəkə düyünlərinin hündürlüyü ((N+1)² massiv): divarda 0, içəridə toxunan xanaların ən kiçik pilləsi */
export function cornerHeights(cells) {
  const M = N + 1
  const h = new Float64Array(M * M)
  for (let vj = 0; vj <= N; vj++) {
    for (let vi = 0; vi <= N; vi++) {
      if (vi === 0 || vj === 0 || vi === N || vj === N) { h[vj * M + vi] = 0; continue }
      let m = Infinity
      for (let dj = -1; dj <= 0; dj++) for (let di = -1; di <= 0; di++) m = Math.min(m, cells[cellAt(vi + di, vj + dj)].t)
      h[vj * M + vi] = m
    }
  }
  return h
}

/**
 * Plandan 3D tor: hər üz — { i, j, s, role, tier, v: [{x, y, h}], rings: [[{x, y, b, l}]…], c: {x, y, b, l} }.
 * v — kənar düyünləri (hündürlük h), rings — kənardan ortaya ara halqalar (iri üzlərdə 2, kiçiklərdə 0),
 * c — orta. b — əsas hündürlük, l — taxçanın əlavə çökməsi (qurulmanın sonunda tam olur).
 * Taxça profili: kənardan ortaya hündürlük əvvəl dik, sonra yastı qalxır (1 − (1 − u)²) —
 * aşağıdan baxanda hüceyrə aşağı pillənin xəttindən dik başlayıb yuxarı pillənin altında tağlanır.
 */
export function buildMesh(cells) {
  const M = N + 1
  const hc = cornerHeights(cells)
  const facets = []
  let top = 0
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const cell = cells[cellAt(i, j)]
      const h00 = hc[j * M + i], h10 = hc[j * M + i + 1], h11 = hc[(j + 1) * M + i + 1], h01 = hc[(j + 1) * M + i]
      const bil = (u, w) => h00 * (1 - u) * (1 - w) + h10 * u * (1 - w) + h11 * u * w + h01 * (1 - u) * w
      for (const f of shapeFacets(cell.s, cell.d)) {
        const v = f.pts.map(([u, w]) => ({ x: i + u, y: j + w, h: bil(u, w) }))
        const cx = i + f.pts.reduce((s, p) => s + p[0], 0) / f.pts.length
        const cy = j + f.pts.reduce((s, p) => s + p[1], 0) / f.pts.length
        let lo = Infinity, hi = -Infinity, avg = 0
        for (const p of v) { lo = Math.min(lo, p.h); hi = Math.max(hi, p.h); avg += p.h / v.length }
        const prof = (x) => (hi - lo < 1e-9 ? x : lo + (hi - lo) * (1 - (1 - (x - lo) / (hi - lo)) ** 2))
        // Hüceyrə qonşularından ucadırsa, ortası daha dərinə çökür (dərin taxça)
        const pop = Math.min(0.9, Math.max(0, cell.t - hi) * 0.4)
        const big = Math.abs(signedArea(f.pts)) > 0.2
        const fr = big ? [1 / 3, 2 / 3] : []
        const rings = fr.map((k) => v.map((p) => {
          const lin = p.h + (avg - p.h) * k
          return { x: p.x + (cx - p.x) * k, y: p.y + (cy - p.y) * k, b: prof(lin) + pop * k, l: f.cup * (1 - (1 - k) ** 2) }
        }))
        const c = { x: cx, y: cy, b: prof(avg) + pop, l: f.cup }
        facets.push({ i, j, s: cell.s, role: f.role, tier: cell.t, v, rings, c })
        top = Math.max(top, c.b + c.l)
      }
    }
  }
  let maxTier = 0
  for (const c of cells) maxTier = Math.max(maxTier, c.t)
  return { facets, top, maxTier }
}

// ── Kamera ──
/** view: { tilt (°, 0…60), rot (°) }; top — tağın ən uca nöqtəsi (pillə vahidi) */
export function makeCamera(view, top = MAX_TIER) {
  const th = clamp(view.tilt, 0, 75) * RAD, ph = (view.rot || 0) * RAD
  return {
    st: Math.sin(th), ct: Math.cos(th), sp: Math.sin(ph), cp: Math.cos(ph),
    tx: N / 2, ty: N / 2, tz: top * H * 0.4, D: DIST,
  }
}

/** Dünya nöqtəsi (x, y — plan, z — pillə vahidi) → [sx, sy, dərinlik] (kamera müstəvisində) */
export function project(cam, x, y, z) {
  const dx = x - cam.tx, dy = y - cam.ty
  const xr = cam.cp * dx - cam.sp * dy
  const yr = cam.sp * dx + cam.cp * dy
  const zr = z * H - cam.tz
  const depth = -yr * cam.st + zr * cam.ct + cam.D
  return [xr / depth, (yr * cam.ct + zr * cam.st) / depth, depth]
}

/** Kadra sığdırma: qurulmuş tağın bütün düyünləri (son hündürlükdə) → piksel çevirməsi { s, ox, oy } */
export function fitView(cam, mesh, w, h, margin = 0.05) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  const add = (x, y, z) => {
    const [sx, sy] = project(cam, x, y, z)
    if (sx < x0) x0 = sx; if (sx > x1) x1 = sx
    if (sy < y0) y0 = sy; if (sy > y1) y1 = sy
  }
  for (const f of mesh.facets) {
    for (const v of f.v) add(v.x, v.y, v.h)
    add(f.c.x, f.c.y, f.c.b + f.c.l)
  }
  if (!(x1 > x0) || !(y1 > y0)) return { s: 1, ox: w / 2, oy: h / 2 }
  const s = Math.min((w * (1 - 2 * margin)) / (x1 - x0), (h * (1 - 2 * margin)) / (y1 - y0))
  return { s, ox: w / 2 - s * (x0 + x1) / 2, oy: h / 2 - s * (y0 + y1) / 2 }
}

// ── Rənglər (sabit «material» rəngləri — açıq və tünd mövzuda eyni, sənət əsəri kimi) ──
const PAL = {
  plaster: { main: [[238, 229, 210], [229, 218, 194], [244, 237, 222]], minor: [[78, 112, 164], [170, 78, 58], [196, 154, 64]] },
  white: { main: [[241, 237, 229], [235, 230, 220], [246, 243, 236]], minor: [[226, 219, 205], [221, 214, 200], [230, 224, 212]] },
  brick: { main: [[196, 139, 94], [184, 126, 84], [206, 152, 108]], minor: [[46, 146, 146], [38, 82, 150], [232, 214, 178]] },
}
export const baseColor = (palette, role, tier) => {
  const p = PAL[palette] || PAL.plaster
  const list = p[role] || p.main
  return list[(tier - 1) % list.length]
}

/** İşığın istiqaməti: azimut (°) planda, üfüqdən 28° aşağıdan (pəncərələr tağdan aşağıdadır) */
export function lightDir(az) {
  const e = 28 * RAD, a = az * RAD
  return [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), -Math.sin(e)]
}

/** Üçbucağın aşağıya baxan vahid normalı (plan saat əqrəbinin əksinə düzülüb) */
export function downNormal(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = (b[2] - a[2]) * H
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = (c[2] - a[2]) * H
  let nx = -(uy * vz - uz * vy), ny = -(uz * vx - ux * vz), nz = -(ux * vy - uy * vx)
  const l = Math.hypot(nx, ny, nz) || 1
  nx /= l; ny /= l; nz /= l
  return [nx, ny, nz]
}

/** Kölgə əmsalı: Lambert + aşağıdan ətraf işığı, yuxarı pillələr bir az tutqun */
export function shade(n, L, z, top) {
  const diff = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2])
  const amb = Math.max(0, -n[2])
  const k = (0.26 + 0.66 * diff + 0.12 * amb) * (1 - 0.2 * clamp(z / Math.max(top, 1e-6), 0, 1))
  return clamp(k, 0, 1.15)
}

const rgb = (c, k) => `rgb(${Math.min(255, Math.round(c[0] * k))},${Math.min(255, Math.round(c[1] * k))},${Math.min(255, Math.round(c[2] * k))})`

/**
 * Bir kadr: p — qurulma (0 … maxTier), view — { tilt, rot, light }, fit — fitView nəticəsi.
 * → uzaqdan yaxına sıralanmış üzlər: [{ depth, tris: [{ pts: [x0,y0,x1,y1,x2,y2], fill }], edge: [x, y, …] }]
 */
export function frame(mesh, p, view, fit, palette = 'plaster') {
  const cam = makeCamera(view, mesh.top)
  const L = lightDir(view.light ?? 135)
  const top = mesh.top
  const items = []
  const camPos = [0, cam.D * cam.st, -cam.D * cam.ct]   // dönmüş kamera koordinatı (hədəfə nisbətən)
  const px = (q) => [fit.ox + fit.s * q[0], fit.oy + fit.s * q[1]]
  for (const f of mesh.facets) {
    const sk = clamp(p - (f.tier - 1), 0, 1)
    const at = (q) => [q.x, q.y, Math.min(q.b, p) + q.l * sk]
    const P = f.v.map((v) => [v.x, v.y, Math.min(v.h, p)])
    const loops = [P, ...f.rings.map((r) => r.map(at))]
    const Cc = at(f.c)
    const tris = []
    const k = P.length
    for (let r = 0; r + 1 < loops.length; r++) {
      const A0 = loops[r], B0 = loops[r + 1]
      for (let e = 0; e < k; e++) {
        const e1 = (e + 1) % k
        tris.push([A0[e], A0[e1], B0[e1]], [A0[e], B0[e1], B0[e]])
      }
    }
    const last = loops[loops.length - 1]
    for (let e = 0; e < k; e++) tris.push([last[e], last[(e + 1) % k], Cc])
    const base = baseColor(palette, f.role, f.tier)
    const out = []
    let dsum = 0, dn = 0
    for (const t of tris) {
      const n = downNormal(t[0], t[1], t[2])
      // Arxası dönük üz: normal kameraya baxmır (dönmüş koordinatda)
      const mx = (t[0][0] + t[1][0] + t[2][0]) / 3 - cam.tx, my = (t[0][1] + t[1][1] + t[2][1]) / 3 - cam.ty
      const mz = ((t[0][2] + t[1][2] + t[2][2]) / 3) * H - cam.tz
      const xr = cam.cp * mx - cam.sp * my, yr = cam.sp * mx + cam.cp * my
      const nxr = cam.cp * n[0] - cam.sp * n[1], nyr = cam.sp * n[0] + cam.cp * n[1]
      if (nxr * (camPos[0] - xr) + nyr * (camPos[1] - yr) + n[2] * (camPos[2] - mz) <= 0) continue
      const q = t.map((v) => project(cam, v[0], v[1], v[2]))
      dsum += q[0][2] + q[1][2] + q[2][2]; dn += 3
      const s0 = px(q[0]), s1 = px(q[1]), s2 = px(q[2])
      out.push({ pts: [s0[0], s0[1], s1[0], s1[1], s2[0], s2[1]], fill: rgb(base, shade(n, L, (t[0][2] + t[1][2] + t[2][2]) / 3, top)), d: q[0][2] + q[1][2] + q[2][2] })
    }
    if (!out.length) continue
    out.sort((x, y) => y.d - x.d)
    const edge = []
    for (const v of P) { const q = px(project(cam, v[0], v[1], v[2])); edge.push(q[0], q[1]) }
    items.push({ depth: dsum / dn, tris: out, edge })
  }
  items.sort((x, y) => y.depth - x.depth)
  return items
}

/** Qurulmanın vaxt cədvəli: hər pillə ms ərzində; t (ms) → p. Hər pillədə yumşaq başlayıb yumşaq bitir. */
export const TIER_MS = 520
export function progressAt(ms, maxTier) {
  if (ms <= 0) return 0
  const x = ms / TIER_MS
  if (x >= maxTier) return maxTier
  const k = Math.floor(x), f = x - k
  return k + f * f * (3 - 2 * f)
}
