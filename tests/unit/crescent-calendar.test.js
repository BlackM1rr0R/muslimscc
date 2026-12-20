// Hilal təqvimi (utils/crescentCalendar) — növbəti 3 birləşmə, hər birindən sonra 3 axşam, crescentVis ilə eyni zona
import { describe, it, expect } from 'vitest'
import { nextConjunctions, crescentMonths, hijriMonthAfter, firstNakedEye, MAKKAH } from '../../src/utils/crescentCalendar.js'
import { makeEphemeris, crescentAt, utcDay, crescentEvenings } from '../../src/utils/crescentVis.js'

const DAY = 86400000
const NOW = Date.UTC(2026, 11, 20, 12)

describe('crescentCalendar', () => {
  it('3 birləşmə ~29.5 gün aralıqla, birincisi xəritə ilə eynidir', () => {
    const c = nextConjunctions(NOW, 3)
    expect(c).toHaveLength(3)
    for (let i = 1; i < 3; i++) {
      const gap = (c[i] - c[i - 1]) / DAY
      expect(gap).toBeGreaterThan(29.1)
      expect(gap).toBeLessThan(29.95)
    }
    expect(c[0]).toBe(crescentEvenings(NOW).conj)
  })
  it('hər ay üçün 3 axşam; zona crescentAt ilə eynidir', () => {
    const months = crescentMonths({ m: MAKKAH, b: { lat: 40.4093, lng: 49.8671 } }, NOW, 3)
    expect(months).toHaveLength(3)
    for (const mo of months) {
      expect(mo.evenings).toHaveLength(3)
      expect(mo.evenings[0].day).toBe(utcDay(mo.conj))
      const eph = makeEphemeris(mo.evenings[1].day - 2 * 3600000, mo.evenings[1].day + 38 * 3600000)
      expect(mo.evenings[1].z.m.zone).toBe(crescentAt(eph, mo.conj, mo.evenings[1].day, MAKKAH.lat, MAKKAH.lng).zone)
      for (const e of mo.evenings) expect(['A', 'B', 'C', 'D']).toContain(e.z.b.zone)
      // Üçüncü axşam hilal artıq ən azı cihazla görünür (zona birinci axşamdan pis olmur)
      const rank = { A: 0, B: 1, C: 2, D: 3 }
      expect(rank[mo.evenings[2].z.m.zone]).toBeLessThanOrEqual(rank[mo.evenings[0].z.m.zone])
    }
  })
  it('hicri ay adı birləşmədən sonrakı ayındır və ardıcıldır', () => {
    const c = nextConjunctions(NOW, 3).map(hijriMonthAfter)
    for (let i = 1; i < 3; i++) {
      const prev = c[i - 1], cur = c[i]
      expect(cur.month === prev.month + 1 || (prev.month === 12 && cur.month === 1 && cur.year === prev.year + 1)).toBe(true)
    }
  })
  it('yanlış nöqtə atılır; firstNakedEye', () => {
    const [mo] = crescentMonths({ x: { lat: NaN, lng: 1 }, m: MAKKAH }, NOW, 1)
    expect(Object.keys(mo.evenings[0].z)).toEqual(['m'])
    const i = firstNakedEye(mo, 'm')
    expect(i === -1 || mo.evenings[i].z.m.zone === 'A').toBe(true)
  })
})
