// Hero səması (components/home/skyFx): bulud miqdarı, günəşin hündürlüyü, göy qurşağının şərtləri
import { describe, it, expect } from 'vitest'
import { cloudAmount, showRainbow, startSkyFx, sunAltitude } from '../../src/components/home/skyFx.js'

describe('skyFx', () => {
  it('bulud örtüyü faizə uyğundur, yağıntıda səma həmişə tutqundur', () => {
    expect(cloudAmount({ cover: 0 })).toBe(0)
    expect(cloudAmount({ cover: 40 })).toBeCloseTo(0.4)
    expect(cloudAmount({ cover: 400 })).toBe(1)
    expect(cloudAmount({ cover: 10, kind: 'rain' })).toBe(0.85)
    expect(cloudAmount()).toBe(0)
  })
  it('günəşin hündürlüyü: Bakı, gün dönümləri (90 − enlik ± 23.44)', () => {
    const at = (m, d, min = 720) => sunAltitude({ lat: 40.4, date: new Date(2026, m, d), min, noon: 720 })
    expect(at(5, 21)).toBeCloseTo(73, 0)
    expect(at(11, 21)).toBeCloseTo(26.2, 0)
    expect(at(11, 21, 0)).toBeLessThan(0)
    expect(sunAltitude({ lat: NaN, min: 1, noon: 1 })).toBeNaN()
  })
  it('göy qurşağı yalnız yağış kəsəndən sonra, günəş 42°-dən aşağı olanda', () => {
    const ok = { kind: null, rained: 1, cover: 50, alt: 20 }
    expect(showRainbow(ok)).toBe(true)
    for (const bad of [{ kind: 'rain' }, { rained: 0 }, { cover: 100 }, { alt: 60 }, { alt: -5 }, { alt: NaN }]) expect(showRainbow({ ...ok, ...bad })).toBe(false)
    expect(showRainbow()).toBe(false)
  })
  it('canvas dəstəyi yoxdursa xəta vermir', () => {
    const fx = startSkyFx({ getContext: () => null })
    expect(() => { fx.update({}); fx.stop() }).not.toThrow()
  })
})
