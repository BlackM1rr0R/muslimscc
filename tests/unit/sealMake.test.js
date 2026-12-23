// /seal → «Əl ilə düzəldin»: STL (su keçirməz, üçbucaq sayı, ikili format), lazer SVG (mm, yalnız xətt, iki qat),
// tikmə sxemi (≤ 6 rəng, saylar, simvollar, hazır ölçü), SVG yol oxuyucusu, mətnlər.
import { describe, it, expect } from 'vitest'
import { sealParams } from '../../src/utils/seal.js'
import { parsePath, flattenPath, transformPath, insideFill, nearStroke } from '../../src/utils/sealGeom.js'
import { reliefGrid, reliefMesh, meshToStl, sealStl, laserSvg, fixDiagonals } from '../../src/utils/sealMake.js'
import { sealStitch, girihStitch, stitchChart, finishedCm, threadRef, THREADS, SYMBOLS, MAX_COLORS } from '../../src/utils/sealStitch.js'
import { MAKE_T, THREAD_NAMES } from '../../src/components/seal/makeText.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const NAMES = ['Maryam', 'Yusuf', 'محمد', 'Айша', '']

/** Hər yönlü kənar düz bir dəfə, əksi də düz bir dəfə → hər kənar iki üçbucağa aiddir, yönlər ardıcıldır */
function edgeReport(tris) {
  const cnt = new Map()
  for (let i = 0; i < tris.length; i += 3) {
    for (const [a, b] of [[tris[i], tris[i + 1]], [tris[i + 1], tris[i + 2]], [tris[i + 2], tris[i]]]) {
      const k = `${a},${b}`
      cnt.set(k, (cnt.get(k) || 0) + 1)
    }
  }
  let bad = 0, degenerate = 0
  for (const [k, v] of cnt) {
    const [a, b] = k.split(',')
    if (a === b) degenerate++
    if (v !== 1 || cnt.get(`${b},${a}`) !== 1) bad++
  }
  return { bad, degenerate, edges: cnt.size / 2 }
}
const volume = (mesh) => {
  let v = 0
  for (let i = 0; i < mesh.tris.length; i += 3) {
    const A = mesh.pos(mesh.tris[i]), B = mesh.pos(mesh.tris[i + 1]), C = mesh.pos(mesh.tris[i + 2])
    v += (A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6
  }
  return v
}

describe('SVG yolu', () => {
  it('M L Q a Z oxunur; qövs çevrəni qapadır', () => {
    const c = parsePath('M-10 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z')
    expect(c.map(e => e.c).join('')).toBe('MAAZ')
    expect(c[1]).toMatchObject({ x: 10, y: 0, rx: 10, large: 1, sweep: 0 })
    const [sub] = flattenPath('M-10 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z')
    for (const [x, y] of sub.pts) expect(Math.hypot(x, y)).toBeCloseTo(10, 6)
    expect(insideFill([sub], 0, 0)).toBe(true)
    expect(insideFill([sub], 11, 0)).toBe(false)
    expect(nearStroke([sub], 0, 10.4, 0.5)).toBe(true)
    expect(nearStroke([sub], 0, 0, 0.5)).toBe(false)
  })
  it('transformPath ölçünü dəyişir, qövs qövs qalır', () => {
    expect(transformPath('M0 0L10 0Q10 10 0 10Z', 2, 1, 1)).toBe('M1 1L21 1Q21 21 1 21Z')
    expect(transformPath('M-1 0a1 1 0 1 0 2 0', 3, 0, 0)).toBe('M-3 0A3 3 0 1 0 3 0')
  })
})

describe('3D çap (STL)', () => {
  it('su keçirməz: hər kənar düz iki üçbucağa aiddir, yönlər ardıcıl, həcm müsbətdir', () => {
    for (const [n, o] of [['Maryam', {}], ['Yusuf', { keyring: true }], ['محمد', { diameter: 80 }], ['', { diameter: 40, keyring: true }]]) {
      const g = reliefGrid(sealParams(n), o)
      const m = reliefMesh(g)
      const r = edgeReport(m.tris)
      expect(r.bad, n).toBe(0)
      expect(r.degenerate, n).toBe(0)
      // Euler: qapalı səth — V − E + F = 2 − 2·cins (deşik/halqa varsa cins > 0); E = 3F/2
      expect(r.edges * 2).toBe(m.count * 3)
      const v = volume(m)
      const d = o.diameter || 60
      const plate = Math.PI * (d / 2) ** 2 * 3
      expect(v, n).toBeGreaterThan(plate * 0.95)
      expect(v, n).toBeLessThan(plate * 1.6)
    }
  })
  it('üçbucaq sayı ağlabatandır (< 120 000; fayl < 6 MB)', () => {
    for (const n of NAMES) {
      const { triangles, buffer } = sealStl(sealParams(n))
      expect(triangles).toBeGreaterThan(5000)
      expect(triangles).toBeLessThan(120000)
      expect(buffer.byteLength).toBe(84 + triangles * 50)
      expect(buffer.byteLength).toBeLessThan(6e6)
    }
  })
  it('ikili STL: başlıq, say, normal vahiddir, ölçülər mm-dir (Ø60, hündürlük 4.5)', () => {
    const { buffer, triangles } = sealStl(sealParams('Maryam'))
    const dv = new DataView(buffer)
    expect(new TextDecoder().decode(new Uint8Array(buffer, 0, 10))).toBe('muslims.cc')
    expect(dv.getUint32(80, true)).toBe(triangles)
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity
    for (let t = 0; t < triangles; t++) {
      const o = 84 + t * 50
      const nx = dv.getFloat32(o, true), ny = dv.getFloat32(o + 4, true), nz = dv.getFloat32(o + 8, true)
      expect(Math.abs(Math.hypot(nx, ny, nz) - 1)).toBeLessThan(1e-4)
      for (let k = 0; k < 3; k++) {
        const x = dv.getFloat32(o + 12 + k * 12, true), z = dv.getFloat32(o + 20 + k * 12, true)
        minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z)
      }
    }
    expect(maxX - minX).toBeGreaterThan(59)
    expect(maxX - minX).toBeLessThan(61)
    expect(minZ).toBe(0)
    expect(maxZ).toBeCloseTo(4.5, 5)
  })
  it('lövhə və naxış: həm qabarıq, həm düz xanalar var; açarlıq halqasında deşik boşdur', () => {
    const g = reliefGrid(sealParams('Yusuf'), { keyring: true })
    const c = [0, 0, 0]
    for (const v of g.h) c[v]++
    expect(c[2]).toBeGreaterThan(c[1] * 0.2)
    expect(c[1]).toBeGreaterThan(c[2] * 0.5)
    // Deşiyin mərkəzi: diskin mərkəzindən 33 mm yuxarı
    const i = Math.floor((0 - g.x0) / g.pitch), jj = Math.floor((33 - g.y0) / g.pitch)
    expect(g.h[jj * g.W + i]).toBe(0)
    expect(g.h[(jj + Math.round(3.5 / g.pitch)) * g.W + i]).toBe(1)
  })
  it('şahmat 2×2 (yalnız küncdən toxunan xanalar) aradan qalxır', () => {
    const W = 6, H = 6, h = new Uint8Array(W * H)
    h[2 * W + 2] = 1; h[3 * W + 3] = 1
    fixDiagonals(h, W, H)
    const m = reliefMesh({ h, W, H, pitch: 1, x0: 0, y0: 0, z: [0, 1, 2] })
    expect(edgeReport(m.tris).bad).toBe(0)
    expect(meshToStl(m).byteLength).toBe(84 + m.count * 50)
  })
})

describe('lazer SVG', () => {
  it('mm vahidi, viewBox ölçü ilə eyni, yalnız xətt (fill yoxdur), filtr yoxdur', () => {
    for (const d of [40, 60, 80]) {
      const svg = laserSvg(sealParams('Maryam'), { diameter: d })
      const m = svg.match(/<svg[^>]*width="([\d.]+)mm" height="([\d.]+)mm" viewBox="0 0 ([\d.]+) ([\d.]+)"/)
      expect(m, String(d)).toBeTruthy()
      expect(+m[1]).toBe(+m[3]); expect(+m[2]).toBe(+m[4])
      expect(+m[1]).toBe(d + 4)
      expect(svg).not.toMatch(/<filter|<image|<text|style=|fill="(?!none)/)
      expect(svg).not.toMatch(/NaN|undefined|Infinity/)
    }
  })
  it('iki qat: kəsmə qırmızı, oyma göy; kəsmə — xarici kontur (Ø = diametr)', () => {
    const svg = laserSvg(sealParams('Yusuf'), { diameter: 60 })
    const cut = svg.match(/<g id="cut"[^>]*stroke="#ff0000"[^>]*>(.*?)<\/g>/)
    const eng = svg.match(/<g id="engrave"[^>]*stroke="#0000ff"[^>]*>(.*?)<\/g>/)
    expect(cut && eng).toBeTruthy()
    expect(cut[1].match(/<path/g)).toHaveLength(1)
    expect(cut[1]).toContain('A30 30 0 1 0')
    expect((eng[1].match(/<path/g) || []).length).toBeGreaterThan(10)
    // Bütün oyma koordinatları lövhənin içində (0..64 mm)
    const nums = (eng[1].match(/-?\d+(\.\d+)?/g) || []).map(Number)
    expect(Math.min(...nums)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...nums)).toBeLessThanOrEqual(64)
  })
  it('açarlıq: kontur disk ∪ halqa və deşik — iki kəsmə yolu', () => {
    const svg = laserSvg(sealParams('Yusuf'), { keyring: true })
    const cut = svg.match(/<g id="cut"[^>]*>(.*?)<\/g>/)[1]
    expect(cut.match(/<path/g)).toHaveLength(2)
    expect(svg).toMatch(/height="72mm"/)          // 30 (aşağı) + 33 + 5 (halqa) + 2·2 kənar
  })
})

describe('tikmə sxemi', () => {
  it('N×N, ≤ 6 rəng, saylar xanalarla üst-üstə düşür, simvollar fərqlidir', () => {
    for (const name of NAMES) {
      for (const n of [40, 60, 80]) {
        for (const ch of [sealStitch(sealParams(name), n), girihStitch(sealParams(name), n)]) {
          expect(ch.cells).toHaveLength(n * n)
          expect(ch.colors.length).toBeGreaterThanOrEqual(2)
          expect(ch.colors.length).toBeLessThanOrEqual(MAX_COLORS)
          const counts = new Array(ch.colors.length + 1).fill(0)
          for (const v of ch.cells) counts[v]++
          ch.colors.forEach((c, k) => expect(c.count).toBe(counts[k + 1]))
          // Sayına görə sıralanıb; simvol və sap adı təkrarlanmır
          for (let k = 1; k < ch.colors.length; k++) expect(ch.colors[k - 1].count).toBeGreaterThanOrEqual(ch.colors[k].count)
          expect(new Set(ch.colors.map(c => c.symbol)).size).toBe(ch.colors.length)
          expect(new Set(ch.colors.map(c => c.ref)).size).toBe(ch.colors.length)
          for (const c of ch.colors) { expect(SYMBOLS).toContain(c.symbol); expect(c.hex).toMatch(/^#[0-9a-f]{6}$/) }
        }
      }
    }
  }, 30000) // çox ad × 3 ölçü × 2 sxem — CI-da 5 san-dən uzun çəkir
  it('möhür dairədir: künclər tikilmir, mərkəz tikilir; girih bütün kvadratı doldurur', () => {
    const n = 40, ch = sealStitch(sealParams('Maryam'), n)
    expect(ch.cells[0]).toBe(0)
    expect(ch.cells[n * n - 1]).toBe(0)
    expect(ch.cells[(n / 2) * n + n / 2]).toBeGreaterThan(0)
    const g = girihStitch(sealParams('Maryam'), n)
    expect(g.cells.every(v => v > 0)).toBe(true)
  })
  it('sadə fiqur: iki rəngin sayı dəqiqdir', () => {
    // 10×10: sol yarı qırmızı, sağ yarı göy
    const parts = [
      { d: 'M0 0L5 0L5 10L0 10Z', fill: '#cc0000', stroke: 'none', sw: 0, op: 1 },
      { d: 'M5 0L10 0L10 10L5 10Z', fill: '#0000cc', stroke: 'none', sw: 0, op: 1 },
    ]
    const ch = stitchChart(parts, [0, 0, 10, 10], 10)
    expect(ch.colors.map(c => c.count)).toEqual([50, 50])
    expect(ch.colors.map(c => c.hex).sort()).toEqual(['#0000cc', '#cc0000'])
  })
  it('maxColors aşılmır — yaxın rənglər birləşir', () => {
    const parts = Array.from({ length: 10 }, (_, i) => ({ d: `M${i} 0L${i + 1} 0L${i + 1} 10L${i} 10Z`, fill: `#${(20 + i * 23).toString(16).padStart(2, '0')}3060`, stroke: 'none', sw: 0, op: 1 }))
    const ch = stitchChart(parts, [0, 0, 10, 10], 10, { maxColors: 3 })
    expect(ch.colors.length).toBeLessThanOrEqual(3)
    expect(ch.colors.reduce((s, c) => s + c.count, 0)).toBe(100)
  })
  it('hazır ölçü — Aida 14: 40 → 7.3 sm, 60 → 10.9 sm, 80 → 14.5 sm', () => {
    expect(finishedCm(40)).toBe(7.3)
    expect(finishedCm(60)).toBe(10.9)
    expect(finishedCm(80)).toBe(14.5)
  })
  it('sap adları: hər açarın 5 dildə adı var; ən yaxın rəng', () => {
    expect(threadRef('#ffffff')).toBe('white')
    expect(threadRef('#0f5a47')).toBe('darkGreen')
    expect(threadRef('#ffffff', new Set(['white']))).not.toBe('white')
    for (const l of LANGS) for (const [k] of THREADS) expect(THREAD_NAMES[l][k], `${l}.${k}`).toBeTruthy()
  })
})

describe('mətnlər', () => {
  const shape = (o) => Object.fromEntries(Object.keys(o).sort().map(k => [k, typeof o[k]]))
  it('5 dil: eyni açarlar, boş yazı və NaN yoxdur; say ifadələri bütövdür', () => {
    for (const l of LANGS) {
      expect(shape(MAKE_T[l]), l).toEqual(shape(MAKE_T.en))
      for (const [k, v] of Object.entries(MAKE_T[l])) {
        const s = typeof v === 'function' ? v(60, 4) : v
        expect(s, `${l}.${k}`).toBeTruthy()
        expect(s).not.toMatch(/NaN|undefined/)
      }
    }
    expect(MAKE_T.en.total(1)).toBe('1 stitch in total')
    expect(MAKE_T.en.total(1234)).toBe('1234 stitches in total')
    expect(MAKE_T.ru.total(21)).toBe('Всего 21 стежок')
    expect(MAKE_T.ru.total(3)).toBe('Всего 3 стежка')
    expect(MAKE_T.ru.total(11)).toBe('Всего 11 стежков')
    expect(MAKE_T.ar.total(2)).toBe('المجموع: غرزتان')
  })
  it('möhürə məna/bərəkət aid edilmir', () => {
    for (const l of LANGS) expect(JSON.stringify(MAKE_T[l])).not.toMatch(/bərəkət|blessing|благодат|bereket|بركة|amulet|talisman|tilsim|hamayıl/i)
  })
})
