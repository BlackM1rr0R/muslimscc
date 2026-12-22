// "Aşağı çək — yenilə" (src/utils/pullRefresh.js): jestin təsnifatı, rezin məsafə, hədd, yumşaq yeniləmə reyestri
import { describe, it, expect, vi } from 'vitest'
import {
  PTR, classifyPull, pullDistance, pullProgress, shouldRefresh, registerSoftRefresh, hasSoftRefresh, runRefresh, ptrEligible,
} from '../../src/utils/pullRefresh.js'

describe('classifyPull', () => {
  it('kiçik hərəkətdə gözləyir', () => {
    expect(classifyPull(0, 0)).toBe('wait')
    expect(classifyPull(4, 8)).toBe('wait')
  })
  it('aşağı çəkmə', () => {
    expect(classifyPull(2, 30)).toBe('pull')
    expect(classifyPull(-5, 18)).toBe('pull')
  })
  it('yuxarı scroll — ləğv', () => {
    expect(classifyPull(0, -20)).toBe('cancel')
  })
  it('üfüqi sürüşmə (mushaf vərəqi, karusel) — ləğv', () => {
    expect(classifyPull(40, 20)).toBe('cancel')
    expect(classifyPull(-25, 25)).toBe('cancel')
  })
  it('çəp hərəkət (dy üstün, amma az) hələ qərar vermir', () => {
    expect(classifyPull(9, 10.5)).toBe('wait')
  })
})

describe('pullDistance / pullProgress / shouldRefresh', () => {
  it('0 və mənfi → 0', () => {
    expect(pullDistance(0)).toBe(0)
    expect(pullDistance(-30)).toBe(0)
    expect(pullDistance(NaN)).toBe(0)
  })
  it('monoton artır və max-ı keçmir', () => {
    let prev = 0
    for (const dy of [10, 50, 100, 200, 400, 2000, 1e6]) {
      const d = pullDistance(dy)
      expect(d).toBeGreaterThan(prev)
      expect(d).toBeLessThan(PTR.max)
      prev = d
    }
  })
  it('müqavimət: göstərici barmaqdan az enir', () => {
    expect(pullDistance(100)).toBeLessThan(100)
  })
  it('hədd təxminən 1.5 × max × 0.8 barmaq yolunda çatılır', () => {
    const k = PTR.max * 0.8
    const need = k * PTR.threshold / (PTR.max - PTR.threshold)   // tərs funksiya
    expect(shouldRefresh(pullDistance(need + 1))).toBe(true)
    expect(shouldRefresh(pullDistance(need - 1))).toBe(false)
    expect(need).toBeGreaterThan(100)
    expect(need).toBeLessThan(200)
  })
  it('progress 0…1', () => {
    expect(pullProgress(0)).toBe(0)
    expect(pullProgress(PTR.threshold / 2)).toBeCloseTo(0.5)
    expect(pullProgress(PTR.threshold)).toBe(1)
    expect(pullProgress(PTR.max)).toBe(1)
  })
})

describe('yumşaq yeniləmə reyestri', () => {
  it('qeyd yoxdursa tam yükləmə', async () => {
    const reload = vi.fn()
    expect(hasSoftRefresh()).toBe(false)
    expect(await runRefresh(reload)).toBe('reload')
    expect(reload).toHaveBeenCalledOnce()
  })
  it('son qeyd olunan işləyir, ləğvdən sonra əvvəlki', async () => {
    const a = vi.fn(), b = vi.fn(async () => {}), reload = vi.fn()
    const offA = registerSoftRefresh(a)
    const offB = registerSoftRefresh(b)
    expect(await runRefresh(reload)).toBe('soft')
    expect(b).toHaveBeenCalledOnce()
    expect(a).not.toHaveBeenCalled()
    offB()
    expect(await runRefresh(reload)).toBe('soft')
    expect(a).toHaveBeenCalledOnce()
    offA()
    expect(hasSoftRefresh()).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })
  it('yumşaq yeniləmə xəta atsa — tam yükləmə', async () => {
    const reload = vi.fn()
    const off = registerSoftRefresh(() => { throw new Error('x') })
    expect(await runRefresh(reload)).toBe('reload')
    expect(reload).toHaveBeenCalledOnce()
    off()
  })
  it('funksiya olmayan qəbul olunmur', () => {
    registerSoftRefresh(null)()
    expect(hasSoftRefresh()).toBe(false)
  })
})

describe('ptrEligible', () => {
  const win = (q, extra = {}) => ({ matchMedia: (m) => ({ matches: q.includes(m) }), navigator: {}, ...extra })
  it('yalnız quraşdırılmış tətbiq + toxunuş', () => {
    expect(ptrEligible(win(['(display-mode: standalone)', '(pointer: coarse)']))).toBe(true)
    expect(ptrEligible(win(['(pointer: coarse)']))).toBe(false)          // brauzer tabı — öz jesti var
    expect(ptrEligible(win(['(display-mode: standalone)']))).toBe(false)  // masaüstü PWA
    expect(ptrEligible(win([], { navigator: { standalone: true, maxTouchPoints: 5 } }))).toBe(true) // iOS
    expect(ptrEligible(null)).toBe(false)
  })
})
