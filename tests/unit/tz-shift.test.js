// Saat dəyişən gecədə geri sayımın düzəlişi (utils/tzShift)
import { describe, it, expect } from 'vitest'
import { tzOffsetMs, dstShiftMs } from '../../src/utils/tzShift.js'

const H = 3600e3
describe('tzShift', () => {
  it('qurşağın fərqi: Bakı +4, Nyu-York qışda −5, yayda −4', () => {
    expect(tzOffsetMs('Asia/Baku', Date.UTC(2027, 1, 8))).toBe(4 * H)
    expect(tzOffsetMs('America/New_York', Date.UTC(2027, 1, 8))).toBe(-5 * H)
    expect(tzOffsetMs('America/New_York', Date.UTC(2027, 6, 1))).toBe(-4 * H)
  })
  it('saat irəli çəkilən gecə real müddət 1 saat azdır, geri çəkiləndə 1 saat çox', () => {
    // 14 mart 2027, 02:00 → 03:00
    const spring = Date.UTC(2027, 2, 14, 3, 0)   // 13 mart 22:00 EST
    expect(dstShiftMs('America/New_York', spring, spring + 8 * H)).toBe(-H)
    const autumn = Date.UTC(2027, 10, 7, 2, 0)   // 6 noyabr 22:00 EDT
    expect(dstShiftMs('America/New_York', autumn, autumn + 8 * H)).toBe(H)
  })
  it('saat dəyişmirsə — 0; naməlum qurşaqda çökmür', () => {
    const t = Date.UTC(2027, 1, 20, 18)
    expect(dstShiftMs('Asia/Baku', t, t + 9 * H)).toBe(0)
    expect(Number.isFinite(dstShiftMs('No/Where', t, t + 9 * H))).toBe(true)
  })
})
