// Günbəzin akustikası (/dome-acoustics) — sintetik impuls cavabları və səs şüaları
import { describe, it, expect } from 'vitest'
import {
  SPACES, SPACE_IDS, ENERGY, C_SOUND, makeImpulse, earlyReflections, estimateRt60, irSeconds, mixGains, levelOf, mulberry32,
} from '../../src/components/domeacoustics/impulse'
import { SHAPES, hitSegment, traceRay, raysFor } from '../../src/components/domeacoustics/domeGeometry'

const SR = 16000

describe('impuls cavabı', () => {
  it('toxumlu küy təkrarlanır, fərqli toxum fərqli verir', () => {
    const a = mulberry32(5), b = mulberry32(5), c = mulberry32(6)
    const x = [a(), a(), a()], y = [b(), b(), b()]
    expect(x).toEqual(y)
    expect(c()).not.toBe(x[0])
    expect(makeImpulse('small', SR, 3)[0]).toEqual(makeImpulse('small', SR, 3)[0])
  })
  it('uzunluq: həyət < kiçik məscid < böyük günbəz; böyük günbəz 5–8 s', () => {
    const lens = SPACE_IDS.map((id) => makeImpulse(id, SR)[0].length / SR)
    expect(lens[0]).toBeLessThan(lens[1])
    expect(lens[1]).toBeLessThan(lens[2])
    expect(lens[2]).toBeGreaterThanOrEqual(5)
    expect(lens[2]).toBeLessThanOrEqual(8)
    for (const id of SPACE_IDS) expect(makeImpulse(id, SR)[0].length).toBe(Math.round(irSeconds(SPACES[id]) * SR))
  })
  it('hədəf əks-səda müddəti (Schroeder T20) ±20%: ≈0,45 s, ≈1,2 s, ≈6 s', () => {
    for (const id of SPACE_IDS) {
      for (const ch of makeImpulse(id, SR, 2)) {
        const rt = estimateRt60(ch, SR)
        expect(rt, id).not.toBeNull()
        expect(Math.abs(rt - SPACES[id].rt60) / SPACES[id].rt60, `${id}: ${rt}`).toBeLessThan(0.2)
      }
    }
    expect(SPACES.small.rt60).toBeCloseTo(1.2, 5)
    expect(SPACES.dome.rt60).toBeGreaterThanOrEqual(5)
    expect(SPACES.dome.rt60).toBeLessThanOrEqual(7)
  })
  it('enerji normallaşdırılıb, NaN yoxdur, |h| ≤ 1, birbaşa səs IR-də yoxdur', () => {
    for (const id of SPACE_IDS) {
      for (const ch of makeImpulse(id, SR)) {
        let e = 0, max = 0, bad = 0
        for (const v of ch) { if (!Number.isFinite(v)) bad++; e += v * v; max = Math.max(max, Math.abs(v)) }
        expect(bad).toBe(0)
        expect(e).toBeCloseTo(ENERGY, 3)
        expect(max).toBeLessThanOrEqual(1)
        expect(ch[0]).toBe(0)
      }
    }
  })
  it('sönmə: son 10% ilk 10%-dən çox zəifdir', () => {
    for (const id of SPACE_IDS) {
      const h = makeImpulse(id, SR)[0]
      const rms = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += h[i] * h[i]; return Math.sqrt(s / (b - a)) }
      const n = h.length, p = Math.floor(n / 10)
      expect(rms(n - p, n)).toBeLessThan(rms(0, p) / 30)
    }
  })
  it('erkən əks olunmalar həndəsədən: gecikmə = (əks yol − birbaşa yol) / c; həyətdə tavan yoxdur', () => {
    const sp = SPACES.small
    const er = earlyReflections(sp)
    const d0 = Math.hypot(sp.src.x - sp.lis.x, sp.src.z - sp.lis.z)
    const floor = er.find((e) => e.kind === 'floor')
    expect(floor.t).toBeCloseTo((Math.hypot(sp.src.x - sp.lis.x, sp.src.z + sp.lis.z) - d0) / C_SOUND, 9)
    const ceil = er.find((e) => e.kind === 'ceil')
    expect(ceil.t).toBeCloseTo((Math.hypot(sp.src.x - sp.lis.x, 2 * sp.H - sp.src.z - sp.lis.z) - d0) / C_SOUND, 9)
    expect(er.every((e, i) => i === 0 || e.t >= er[i - 1].t)).toBe(true)
    expect(earlyReflections(SPACES.courtyard).some((e) => e.kind.startsWith('ceil'))).toBe(false)
    // Böyük günbəz: toplanan (focus) dəstə var və ilk əks olunmalar daha gec gəlir (böyük məkan)
    const dome = earlyReflections(SPACES.dome)
    expect(dome.filter((e) => e.kind === 'focus')).toHaveLength(SPACES.dome.focus.repeats)
    expect(dome.find((e) => e.kind === 'ceil').t).toBeGreaterThan(ceil.t * 3)
  })
  it('erkən əks olunma IR-də zirvə kimi görünür', () => {
    const h = makeImpulse('small', SR)[0]
    const e = earlyReflections(SPACES.small)[0]
    const i = Math.round(e.t * SR)
    const near = Math.max(...Array.from(h.slice(Math.max(1, i - 40), i - 5)).map(Math.abs))
    expect(Math.abs(h[i])).toBeGreaterThan(near * 2)
  })
  it('quru/əks-səda qarışığı bərabər güclüdür; səviyyə 0…1', () => {
    for (const p of [0, 0.3, 0.5, 1]) {
      const g = mixGains(p)
      expect(g.dry * g.dry + g.wet * g.wet).toBeCloseTo(1, 9)
    }
    expect(mixGains(0)).toEqual({ dry: 1, wet: 0 })
    expect(levelOf(new Float32Array(128))).toBe(0)
    expect(levelOf(new Float32Array(128).fill(1))).toBe(1)
    expect(levelOf(null)).toBe(0)
  })
})

describe('səs şüaları', () => {
  it('seqmentə dəyən şüa və güzgü əks olunması', () => {
    const h = hitSegment([0, 0], [1, 0], [[5, -1], [5, 1]])
    expect(h.t).toBeCloseTo(5, 9)
    const r = traceRay([0, 0], 0, [[[5, -1], [5, 1]], [[-5, -1], [-5, 1]]], 2)
    expect(r.pts).toHaveLength(4)
    expect(r.pts[1][0]).toBeCloseTo(5, 9)
    expect(r.pts[2][0]).toBeCloseTo(-5, 9)
    expect(r.len).toBeCloseTo(5 + 10 + 10, 6)
  })
  it('açıq həyətdə yuxarı gedən şüa göyə çıxır; qapalı məkanda şüalar içəridə qalır', () => {
    const up = traceRay(SHAPES.courtyard.src, -90, SHAPES.courtyard.segs, 3)
    expect(up.pts).toHaveLength(2)
    expect(up.pts[1][1]).toBeLessThan(0)
    for (const id of ['small', 'dome']) {
      for (const ray of raysFor(id)) {
        const nums = ray.d.match(/-?\d+(\.\d+)?/g).map(Number)
        for (let i = 0; i < nums.length; i += 2) {
          expect(nums[i]).toBeGreaterThanOrEqual(30)
          expect(nums[i]).toBeLessThanOrEqual(370)
          expect(nums[i + 1]).toBeGreaterThanOrEqual(0)
          expect(nums[i + 1]).toBeLessThanOrEqual(250)
        }
        expect(ray.bounces).toBe(SHAPES[id].bounces)
      }
    }
  })
})
