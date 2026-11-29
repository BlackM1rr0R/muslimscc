// Müqərnəs qurucusu (/muqarnas) — planın həndəsəsi, simmetriya, nümunələr, 3D tor, proyeksiya, kölgə
import { describe, it, expect } from 'vitest'
import {
  N, MAX_TIER, SHAPES, PRESETS, cellAt, mkCell, ringOf, shapeFacets, symImages, autoDir, applyBrush,
  makePreset, stats, cornerHeights, buildMesh, makeCamera, project, fitView, frame, lightDir,
  downNormal, shade, progressAt, TIER_MS, baseColor, PALETTES,
} from '../../src/components/muqarnas/muqarnasGeom'

const area = (pts) => {
  let a = 0
  for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1] }
  return a / 2
}
const flat = (t = 1) => Array.from({ length: N * N }, () => mkCell('sq', t))

describe('müqərnəs — formalar', () => {
  it('hər formanın üzləri xananı tam örtür, hamısı eyni istiqamətdə (müsbət sahə)', () => {
    for (const s of SHAPES) {
      for (const d of [0, 1, 2, 3]) {
        const fs = shapeFacets(s, d)
        let sum = 0
        for (const f of fs) {
          const a = area(f.pts)
          expect(a, `${s}${d}`).toBeGreaterThan(0)
          sum += a
          for (const [x, y] of f.pts) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(1) }
          expect(['main', 'minor']).toContain(f.role)
        }
        expect(sum, `${s}${d}`).toBeCloseTo(1, 9)
      }
    }
  })
  it('romb — kənarların ortaları; səkkizbucaq düzgündür (8 bərabər tərəf)', () => {
    const [rh] = shapeFacets('rh')
    expect(rh.pts).toEqual([[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]])
    const [oct] = shapeFacets('oct')
    expect(oct.pts).toHaveLength(8)
    const sides = oct.pts.map((p, k) => { const q = oct.pts[(k + 1) % 8]; return Math.hypot(q[0] - p[0], q[1] - p[1]) })
    for (const s of sides) expect(s).toBeCloseTo(sides[0], 9)
  })
  it('yarım kvadrat: d küncü «aşağı» üçbucaqdadır, diaqonal iki üz arasındadır', () => {
    const C = [[0, 0], [1, 0], [1, 1], [0, 1]]
    for (const d of [0, 1, 2, 3]) {
      const [low, high] = shapeFacets('half', d)
      expect(low.role).toBe('minor')
      expect(high.role).toBe('main')
      expect(low.pts).toContainEqual(C[d])
      expect(high.pts).not.toContainEqual(C[d])
      expect(high.pts).toContainEqual(C[(d + 2) % 4])
    }
  })
})

describe('müqərnəs — simmetriya və fırça', () => {
  it('adi xananın 8, diaqonaldakının 4 surəti var; surətlər təkrarlanmır', () => {
    expect(symImages(1, 3)).toHaveLength(8)
    expect(symImages(2, 2)).toHaveLength(4)
    expect(symImages(3, 4)).toHaveLength(4)   // əks diaqonal
    const keys = symImages(0, 1).map((c) => `${c.i},${c.j}`)
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('yarım kvadratın istiqaməti simmetriyada düzgün çevrilir (təbii istiqamət surətdə də təbiidir)', () => {
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        for (const im of symImages(i, j, autoDir(i, j))) expect(im.d, `${i},${j} → ${im.i},${im.j}`).toBe(autoDir(im.i, im.j))
      }
    }
  })
  it('autoDir: «aşağı» künc mərkəzdən ən uzaqdır', () => {
    expect(autoDir(0, 0)).toBe(0)
    expect(autoDir(N - 1, 0)).toBe(1)
    expect(autoDir(N - 1, N - 1)).toBe(2)
    expect(autoDir(0, N - 1)).toBe(3)
  })
  it('fırça massivi dəyişmir, simmetriya ilə 8 xana boyanır, dəyişiklik yoxdursa eyni massiv qayıdır', () => {
    const a = flat()
    const b = applyBrush(a, 1, 0, { kind: 'shape', s: 'rh' }, true)
    expect(b).not.toBe(a)
    expect(a.every((c) => c.s === 'sq')).toBe(true)
    expect(b.filter((c) => c.s === 'rh')).toHaveLength(8)
    expect(applyBrush(b, 1, 0, { kind: 'shape', s: 'rh' }, true)).toBe(b)
    const c = applyBrush(a, 1, 0, { kind: 'shape', s: 'oct' }, false)
    expect(c.filter((x) => x.s === 'oct')).toHaveLength(1)
    expect(c[cellAt(1, 0)].s).toBe('oct')
  })
  it('pillə fırçası: forma qalır, pillə 1…MAX_TIER arasında', () => {
    let a = applyBrush(flat(), 2, 3, { kind: 'shape', s: 'rh' }, false)
    a = applyBrush(a, 2, 3, { kind: 'tier', t: 99 }, false)
    expect(a[cellAt(2, 3)]).toEqual({ s: 'rh', t: MAX_TIER, d: 0 })
    a = applyBrush(a, 2, 3, { kind: 'tier', t: 0 }, false)
    expect(a[cellAt(2, 3)].t).toBe(1)
  })
  it('yarım kvadrata yenidən vuranda döndərilir, sürüşdürmədə (rotate = false) yox', () => {
    let a = applyBrush(flat(), 0, 0, { kind: 'shape', s: 'half' }, false)
    expect(a[0].d).toBe(autoDir(0, 0))
    a = applyBrush(a, 0, 0, { kind: 'shape', s: 'half' }, false)
    expect(a[0].d).toBe((autoDir(0, 0) + 1) % 4)
    expect(applyBrush(a, 0, 0, { kind: 'shape', s: 'half' }, false, false)).toBe(a)
  })
})

describe('müqərnəs — nümunələr', () => {
  it('hər nümunə 8 tərəfə simmetrikdir və pillələri 1…MAX_TIER arasındadır', () => {
    for (const p of PRESETS) {
      const cells = makePreset(p)
      expect(cells).toHaveLength(N * N)
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const c = cells[cellAt(i, j)]
          expect(c.t).toBeGreaterThanOrEqual(1)
          expect(c.t).toBeLessThanOrEqual(MAX_TIER)
          for (const im of symImages(i, j, c.d)) {
            const o = cells[cellAt(im.i, im.j)]
            expect(o.s).toBe(c.s)
            expect(o.t).toBe(c.t)
            if (c.s === 'half') expect(o.d).toBe(im.d)
          }
        }
      }
    }
  })
  it('Əlhəmra üslubu: mərkəz ən ucadır, künclər ən aşağı; sadə pillələr = halqa + 1', () => {
    const al = makePreset('alhambra')
    expect(al[cellAt(3, 3)].t).toBe(5)
    expect(al[cellAt(0, 0)].t).toBe(1)
    expect(stats(al).tiers).toBe(5)
    const rings = makePreset('rings')
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) expect(rings[cellAt(i, j)]).toEqual({ s: 'sq', t: ringOf(i, j) + 1, d: 0 })
    expect(stats(rings)).toEqual({ cells: 64, tiers: 4 })
  })
  it('nümunələr sabitdir (prerender = ilk render)', () => {
    for (const p of PRESETS) expect(makePreset(p)).toEqual(makePreset(p))
  })
})

describe('müqərnəs — hündürlük və tor', () => {
  it('düyün: divarda 0, içəridə toxunan xanaların ən kiçik pilləsi', () => {
    const cells = makePreset('rings')
    const h = cornerHeights(cells)
    const M = N + 1
    for (let k = 0; k <= N; k++) { expect(h[k]).toBe(0); expect(h[N * M + k]).toBe(0); expect(h[k * M]).toBe(0); expect(h[k * M + N]).toBe(0) }
    expect(h[1 * M + 1]).toBe(1)
    expect(h[4 * M + 4]).toBe(4)
    expect(h[3 * M + 4]).toBe(3)
  })
  it('üz sayı statistika ilə eynidir; qonşu xanaların ortaq kənarında hündürlük eynidir (səth kəsilməzdir)', () => {
    for (const p of PRESETS) {
      const cells = makePreset(p)
      const mesh = buildMesh(cells)
      expect(mesh.facets).toHaveLength(stats(cells).cells)
      expect(mesh.top).toBeGreaterThan(0)
      // Hər plan nöqtəsində bütün üzlərin düyünləri eyni hündürlükdədir
      const at = new Map()
      for (const f of mesh.facets) {
        for (const v of f.v) {
          const key = `${v.x.toFixed(6)},${v.y.toFixed(6)}`
          if (!at.has(key)) at.set(key, v.h)
          else if (Number.isInteger(v.x) && Number.isInteger(v.y)) expect(v.h, `${p} ${key}`).toBeCloseTo(at.get(key), 9)
        }
      }
    }
  })
  it('hüceyrə ortası kənarlarının ortalamasından yuxarıdadır (taxça içəri batır)', () => {
    const mesh = buildMesh(makePreset('rings'))
    for (const f of mesh.facets) {
      const avg = f.v.reduce((s, v) => s + v.h, 0) / f.v.length
      expect(f.c.b + f.c.l).toBeGreaterThan(avg)
      for (const r of f.rings) for (const q of r) expect(q.l).toBeGreaterThan(0)
    }
  })
  it('qonşularından uca tək xana görünür — ortası dərinə çökür', () => {
    const base = flat(1)
    const one = applyBrush(base, 3, 3, { kind: 'tier', t: 5 }, false)
    const a = buildMesh(base).facets.find((f) => f.i === 3 && f.j === 3)
    const b = buildMesh(one).facets.find((f) => f.i === 3 && f.j === 3)
    expect(b.c.b).toBeGreaterThan(a.c.b + 0.5)
  })
})

describe('müqərnəs — kamera, kadr, işıq', () => {
  it('şaquli baxış: mərkəz ekranın ortasındadır, yuxarı nöqtələr mərkəzə sıxılır (perspektiv)', () => {
    const cam = makeCamera({ tilt: 0, rot: 0 }, 4)
    const [x0, y0, d0] = project(cam, N / 2, N / 2, 0)
    expect(x0).toBeCloseTo(0, 9)
    expect(y0).toBeCloseTo(0, 9)
    expect(d0).toBeGreaterThan(0)
    const low = project(cam, N, N / 2, 0)
    const high = project(cam, N, N / 2, 3)
    expect(Math.abs(high[0])).toBeLessThan(Math.abs(low[0]))
    expect(high[2]).toBeGreaterThan(low[2])
    // Ekranda planla eyni istiqamət: x sağa, y aşağı
    expect(project(cam, N, N / 2, 0)[0]).toBeGreaterThan(0)
    expect(project(cam, N / 2, N, 0)[1]).toBeGreaterThan(0)
  })
  it('dönmə 90°: x oxu y oxuna keçir', () => {
    const cam = makeCamera({ tilt: 0, rot: 90 }, 4)
    const [x, y] = project(cam, N, N / 2, 0)
    expect(x).toBeCloseTo(0, 9)
    expect(y).toBeGreaterThan(0)
  })
  it('fitView: bütün tağ kadra sığır', () => {
    const cells = makePreset('alhambra')
    const mesh = buildMesh(cells)
    for (const view of [{ tilt: 0, rot: 0, light: 135 }, { tilt: 40, rot: 33, light: 10 }]) {
      const cam = makeCamera(view, mesh.top)
      const fit = fitView(cam, mesh, 400, 400)
      const items = frame(mesh, Infinity, view, fit)
      for (const it of items) for (const t of it.tris) for (const v of t.pts) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(400) }
    }
  })
  it('kadr: uzaqdan yaxına sıralanıb; p = 0-da tağ düzdür (plan), şaquli baxışda heç bir üz atılmır', () => {
    const mesh = buildMesh(makePreset('isfahan'))
    const view = { tilt: 0, rot: 0, light: 135 }
    const fit = fitView(makeCamera(view, mesh.top), mesh, 300, 300)
    const items = frame(mesh, 0, view, fit, 'brick')
    expect(items).toHaveLength(mesh.facets.length)
    for (let k = 1; k < items.length; k++) expect(items[k - 1].depth).toBeGreaterThanOrEqual(items[k].depth)
    const done = frame(mesh, Infinity, view, fit, 'brick')
    expect(done).toHaveLength(mesh.facets.length)
    expect(done[0].tris[0].fill).toMatch(/^rgb\(\d+,\d+,\d+\)$/)
  })
  it('işıq: vahid vektor, aşağıdan gəlir; işığa baxan üz daha parlaqdır', () => {
    const L = lightDir(135)
    expect(Math.hypot(...L)).toBeCloseTo(1, 9)
    expect(L[2]).toBeLessThan(0)
    const n = downNormal([0, 0, 0], [1, 0, 0], [0, 1, 0])
    expect(n[0]).toBeCloseTo(0, 9)
    expect(n[1]).toBeCloseTo(0, 9)
    expect(n[2]).toBeCloseTo(-1, 9)
    const toward = [L[0] * 0.6, L[1] * 0.6, -0.8]
    const away = [-L[0] * 0.6, -L[1] * 0.6, -0.8]
    expect(shade(toward, L, 0, 4)).toBeGreaterThan(shade(away, L, 0, 4))
    expect(shade(toward, L, 4, 4)).toBeLessThan(shade(toward, L, 0, 4))
  })
  it('qurulma vaxtı: 0-dan ən uca pilləyə, artan', () => {
    expect(progressAt(0, 4)).toBe(0)
    expect(progressAt(TIER_MS * 4, 4)).toBe(4)
    expect(progressAt(TIER_MS * 1.5, 4)).toBeCloseTo(1.5, 9)
    let prev = -1
    for (let ms = 0; ms <= TIER_MS * 4; ms += 37) { const p = progressAt(ms, 4); expect(p).toBeGreaterThanOrEqual(prev); prev = p }
  })
  it('materialların rəngi var', () => {
    for (const p of PALETTES) for (const role of ['main', 'minor']) for (let t = 1; t <= MAX_TIER; t++) expect(baseColor(p, role, t)).toHaveLength(3)
  })
})
