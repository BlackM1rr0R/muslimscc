// Şam işığı (utils/candleLight) — mərkəz, transform, AA kontrast zəmanəti, seçim
import { describe, it, expect, beforeEach } from 'vitest'
import {
  glowCenter, veilTransform, worstContrast, contrast, hexRgb, readCandleOn, writeCandleOn, CANDLE_KEY, VEIL_MAX, GLOW_MAX,
} from '../../src/utils/candleLight'


// Node mühiti: sadə localStorage əvəzi
const mem = new Map()
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k), clear: () => mem.clear() }

describe('glowCenter', () => {
  it('hədəf yoxdursa — ekranın ortası', () => {
    expect(glowCenter(null, 400, 800)).toEqual({ x: 200, y: 400 })
  })
  it('kartın mərkəzi', () => {
    expect(glowCenter({ left: 20, top: 100, width: 360, height: 200 }, 400, 800)).toEqual({ x: 200, y: 200 })
  })
  it('ekrandan uzun ayə — görünən hissənin ortası', () => {
    expect(glowCenter({ left: 0, top: -500, width: 400, height: 2000 }, 400, 800)).toEqual({ x: 200, y: 400 })
    expect(glowCenter({ left: 0, top: 600, width: 400, height: 900 }, 400, 800)).toEqual({ x: 200, y: 700 })
  })
  it('ekrandan tam kənardakı hədəf — mərkəz ekranın daxilinə sıxılır (qat ekranı tam örtür)', () => {
    const c = glowCenter({ left: 0, top: -900, width: 400, height: 100 }, 400, 800)
    expect(c.y).toBe(0)
    const d = glowCenter({ left: 900, top: 1200, width: 100, height: 100 }, 400, 800)
    expect(d).toEqual({ x: 400, y: 800 })
  })
})

describe('veilTransform', () => {
  it('2×ekran qatın mərkəzini nöqtəyə gətirir', () => {
    expect(veilTransform({ x: 200, y: 400 }, 400, 800)).toBe('translate3d(-200px, -400px, 0)')
    expect(veilTransform({ x: 0, y: 0 }, 400, 800)).toBe('translate3d(-400px, -800px, 0)')
  })
})

describe('kontrast (WCAG)', () => {
  it('ağ/qara — 21:1', () => {
    expect(contrast(hexRgb('#fff'), hexRgb('#000'))).toBeCloseTo(21, 1)
  })
  it('ən tünd qat və işıq altında ayə mətni AA (≥ 4.5) qalır — açıq və tünd mövzu', () => {
    // globals.css: --text-strong / --text-body · --surface-1 (açıq: ink-900/ink-800 · paper-0; tünd: #f3efe6/#e3dfd5 · night-850)
    for (const [t, b] of [['#0f1d19', '#ffffff'], ['#45534d', '#ffffff'], ['#f3efe6', '#111921'], ['#e3dfd5', '#111921'], ['#e3dfd5', '#17212b']]) {
      expect(worstContrast(t, b)).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('sabitlər CSS ilə razılaşdırılıb (CandleLight.css)', () => {
    expect(VEIL_MAX).toBe(0.38)
    expect(GLOW_MAX).toBe(0.1)
  })
})

describe('seçim (localStorage)', () => {
  beforeEach(() => { try { localStorage.clear() } catch { /* */ } })
  it('susmaya görə sönülü, yazılanı oxuyur', () => {
    expect(readCandleOn()).toBe(false)
    writeCandleOn(true)
    expect(localStorage.getItem(CANDLE_KEY)).toBe('1')
    expect(readCandleOn()).toBe(true)
    writeCandleOn(false)
    expect(readCandleOn()).toBe(false)
  })
})
