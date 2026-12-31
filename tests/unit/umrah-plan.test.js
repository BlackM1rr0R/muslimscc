// Ümrə planı (src/utils/umrahPlan.js): xarab dəyər, gün hesabı, cəm, yalnız cihaz (nüsxəyə düşmür), mətnlərin tamlığı
import { describe, it, expect } from 'vitest'
import { normPlan, emptyPlan, dayDate, totals, nextId, UMRAH_KEY, MAX_DAYS, PACKING, PACK_IDS, BUDGET_IDS, PLACES } from '../../src/utils/umrahPlan.js'
import { isBackupKey } from '../../src/utils/userBackup.js'
import { UP } from '../../src/components/hajj/umrahText.js'

describe('normPlan', () => {
  it('xarab / köhnə dəyər → boş plan', () => {
    for (const v of [null, 5, 'x', [], { n: 'a', days: 3, k: {}, b: [null, { i: '<x>' }] }]) expect(normPlan(v)).toEqual(emptyPlan())
  })
  it('gün sayı sərhədlənir, günlər ona uyğunlaşır, ümrə günü aralıqda qalır', () => {
    const p = normPlan({ n: 99, days: [{ p: 'makkah', t: 'a'.repeat(500) }, { p: 'mars' }], u: 40, d: '2027-02-30' })
    expect(p.n).toBe(MAX_DAYS)
    expect(p.days).toHaveLength(MAX_DAYS)
    expect(p.days[0]).toEqual({ p: 'makkah', t: 'a'.repeat(200) })
    expect(p.days[1].p).toBe('')
    expect(p.u).toBe(-1)
    expect(p.d).toBe('')
  })
  it('təkrar id və boş adlı öz sətirləri atılır', () => {
    const p = normPlan({ x: [{ i: 'c1', t: 'Çətir' }, { i: 'c1', t: 'B' }, { i: 'c2', t: '' }], b: [{ i: 'visa', p: '10' }, { i: 'c1', t: '', p: '5' }] })
    expect(p.x).toEqual([{ i: 'c1', t: 'Çətir' }])
    expect(p.b.map((r) => r.i)).toEqual(['visa'])
    expect(nextId(p.x)).toBe('c2')
  })
})

describe('hesablama', () => {
  it('dayDate: ay və il keçidi', () => {
    expect(dayDate('2027-12-30', 3)).toBe('2028-01-02')
    expect(dayDate('', 1)).toBe('')
  })
  it('cəm: vergül, boşluq, boş və mənfi dəyərlər', () => {
    expect(totals([{ p: '1 500,50', s: '200' }, { p: '99,5', s: '' }, { p: 'abc', s: '-5' }])).toEqual({ planned: 1600, spent: 200, left: 1400 })
    expect(totals([{ p: '0,1', s: '0,3' }, { p: '0,2', s: '' }])).toEqual({ planned: 0.3, spent: 0.3, left: 0 })
    expect(totals([])).toEqual({ planned: 0, spent: 0, left: 0 })
  })
})

describe('məxfilik və mətn', () => {
  it('plan ehtiyat nüsxəyə / sinxronizasiyaya düşmür', () => expect(isBackupKey(UMRAH_KEY)).toBe(false))
  it('5 dildə bütün əşya, büdcə və yer adları var; qiymət yoxdur', () => {
    expect(new Set(PACK_IDS).size).toBe(PACK_IDS.length)
    for (const l of ['az', 'en', 'ru', 'tr', 'ar']) {
      for (const id of PACK_IDS) expect(UP[l].items[id], `${l} ${id}`).toBeTruthy()
      for (const g of PACKING) expect(UP[l].groups[g.id], `${l} ${g.id}`).toBeTruthy()
      for (const id of BUDGET_IDS) { expect(UP[l].budget[id], `${l} ${id}`).toBeTruthy(); expect(UP[l].budget[id]).not.toMatch(/\d/) }
      for (const id of PLACES) expect(UP[l].places[id], `${l} ${id}`).toBeTruthy()
      expect(Object.keys(UP[l]).sort()).toEqual(Object.keys(UP.en).sort())
    }
  })
})
