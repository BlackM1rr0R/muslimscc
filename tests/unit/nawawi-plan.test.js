// 40 hədis — gündə bir hədis planı (utils/nawawiPlan.js)
import { describe, it, expect } from 'vitest'
import { cleanPlan, planView, startPlan, stopPlan, togglePlan } from '../../src/utils/nawawiPlan'

const ns = [1, 2, 3, 5]   // 4-cünün bu dildə tərcüməsi yoxdur
describe('nawawiPlan', () => {
  it('sıra ilə, gündə bir; oxunan gün növbəti sabah', () => {
    let p = startPlan(cleanPlan(null), false, '2026-12-01')
    expect(planView(p, ns, '2026-12-01')).toMatchObject({ active: true, total: 4, count: 0, today: null, next: 1, gap: false })
    p = togglePlan(p, 1, '2026-12-01')
    expect(planView(p, ns, '2026-12-01')).toMatchObject({ today: 1, next: 2, count: 1 })
    expect(planView(p, ns, '2026-12-02')).toMatchObject({ today: null, next: 2, gap: false })
    expect(planView(togglePlan(p, 1, '2026-12-01'), ns, '2026-12-01')).toMatchObject({ today: null, next: 1 })
  })
  it('buraxılan gün: həmin hədisdən davam, heç nə silinmir', () => {
    const p = { start: '2026-12-01', done: { 1: '2026-12-01', 2: '2026-12-02' } }
    expect(planView(p, ns, '2026-12-03').gap).toBe(false)
    expect(planView(p, ns, '2026-12-10')).toMatchObject({ gap: true, next: 3, count: 2 })
    expect(planView({ ...p, done: { ...p.done, 3: '2026-12-03' } }, ns, '2026-12-04').next).toBe(5)
  })
  it('bitdi / dayandır / yenidən', () => {
    const p = { start: '2026-12-01', done: { 1: '2026-12-01', 2: '2026-12-02', 3: '2026-12-03', 5: '2026-12-04' } }
    expect(planView(p, ns, '2027-01-01')).toMatchObject({ next: null, gap: false, count: 4 })
    expect(startPlan(p, true, '2027-01-01')).toEqual({ start: '2027-01-01', done: {} })
    expect(planView(stopPlan(p), ns)).toMatchObject({ active: false, count: 4 })
    expect(startPlan(stopPlan(p), false, '2027-01-01').done).toEqual(p.done)
  })
  it('pozuq yaddaş', () => {
    expect(cleanPlan('x')).toEqual({ start: '', done: {} })
    expect(cleanPlan({ start: 'dünən', done: { 1: '2026-12-01', 99: '2026-12-01', 2: 5 } })).toEqual({ start: '', done: { 1: '2026-12-01' } })
  })
})
