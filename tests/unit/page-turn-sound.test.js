// Mushafda vərəq səsi (utils/pageTurnSound) — seçim və səs planı (saf)
import { describe, it, expect, beforeEach } from 'vitest'
import { pageSoundOn, pageTurnPlan, readPageSound, writePageSound, PAGE_SOUND_KEY } from '../../src/utils/pageTurnSound'


// Node mühiti: sadə localStorage əvəzi
const mem = new Map()
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k), clear: () => mem.clear() }

describe('pageSoundOn', () => {
  it('yalnız istifadəçinin açıq seçimi ("1") — susmaya görə sönülü', () => {
    expect(pageSoundOn(null)).toBe(false)
    expect(pageSoundOn(undefined)).toBe(false)
    expect(pageSoundOn('0')).toBe(false)
    expect(pageSoundOn('true')).toBe(false)
    expect(pageSoundOn('1')).toBe(true)
  })
  it('yaddaşa yazılır və oxunur', () => {
    try { localStorage.clear() } catch { /* */ }
    expect(readPageSound()).toBe(false)
    writePageSound(true)
    expect(localStorage.getItem(PAGE_SOUND_KEY)).toBe('1')
    expect(readPageSound()).toBe(true)
    writePageSound(false)
    expect(readPageSound()).toBe(false)
  })
})

describe('pageTurnPlan', () => {
  beforeEach(() => {})
  it('xışıltı yuxarı sürüşür, oturma sonda, çırtıltılar müddətin içində', () => {
    for (const r of [0, 0.3, 0.7, 1]) {
      const p = pageTurnPlan(0, r)
      expect(p.sweep[1]).toBeGreaterThan(p.sweep[0])
      expect(p.thump.at).toBeGreaterThan(p.dur * 0.5)
      expect(p.thump.at).toBeLessThan(p.dur)
      expect(p.ticks.length).toBeGreaterThanOrEqual(2)
      for (const k of p.ticks) { expect(k.at).toBeGreaterThan(0); expect(k.at).toBeLessThan(p.dur) }
    }
  })
  it('sürətli atma — qısa və bir az uca, amma heç vaxt ucadan deyil', () => {
    const slow = pageTurnPlan(0, 0.5)
    const fast = pageTurnPlan(5, 0.5)
    expect(fast.dur).toBeLessThan(slow.dur)
    expect(fast.gain).toBeGreaterThan(slow.gain)
    expect(fast.gain).toBeLessThanOrEqual(0.2)
    expect(pageTurnPlan(-5, 0.5)).toEqual(fast)       // istiqamət fərq etmir
  })
  it('səhv giriş — təhlükəsiz dəyərlər', () => {
    const p = pageTurnPlan('x', NaN)
    expect(Number.isFinite(p.dur)).toBe(true)
    expect(p.dur).toBeGreaterThan(0.2)
  })
})
