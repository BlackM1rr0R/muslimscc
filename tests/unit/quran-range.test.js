// Quran pleyerinin A–B aralığı (utils/quranRange): dövrə sayı, aralıqdan kənar başlanğıc, sonsuz rejim, nişan
import { describe, it, expect } from 'vitest'
import { rangeNext, validRange, normTimes, rangeBadge, RANGE_TIMES } from '../../src/utils/quranRange.js'

const has7 = n => n >= 1 && n <= 7

describe('rangeNext', () => {
  it('aralıq yoxdur: ardıcıl, surənin sonunda null', () => {
    expect(rangeNext(3, null, 1, has7)).toEqual({ next: 4, pass: 1, done: false })
    expect(rangeNext(7, null, 1, has7)).toEqual({ next: null, pass: 1, done: false })
  })
  it('sonsuz (times 0): sonda başlanğıca qayıdır, heç vaxt bitmir', () => {
    const rg = { from: 3, to: 5, times: 0 }
    let n = 3, pass = 1
    const seen = []
    for (let i = 0; i < 12; i++) { const s = rangeNext(n, rg, pass, has7); expect(s.done).toBe(false); seen.push(s.next); n = s.next; pass = s.pass }
    expect(seen.slice(0, 6)).toEqual([4, 5, 3, 4, 5, 3])
  })
  it('times yoxdursa (köhnə forma { from, to }) — sonsuz', () => {
    expect(rangeNext(5, { from: 3, to: 5 }, 40, has7)).toEqual({ next: 3, pass: 41, done: false })
  })
  it('2 dövrə: 3,4,5,3,4,5 sonra done', () => {
    const rg = { from: 3, to: 5, times: 2 }
    const order = [3]
    let n = 3, pass = 1, s
    while (!(s = rangeNext(n, rg, pass, has7)).done) { order.push(s.next); n = s.next; pass = s.pass }
    expect(order).toEqual([3, 4, 5, 3, 4, 5])
    expect(s).toEqual({ next: null, pass: 2, done: true })
  })
  it('1 dövrə: aralıq bir dəfə oxunur', () => {
    expect(rangeNext(5, { from: 3, to: 5, times: 1 }, 1, has7).done).toBe(true)
  })
  it('tək ayəlik aralıq (from = to) × 3', () => {
    const rg = { from: 4, to: 4, times: 3 }
    expect(rangeNext(4, rg, 1, has7)).toEqual({ next: 4, pass: 2, done: false })
    expect(rangeNext(4, rg, 2, has7)).toEqual({ next: 4, pass: 3, done: false })
    expect(rangeNext(4, rg, 3, has7).done).toBe(true)
  })
  it('aralıqdan kənarda (əvvəl və ya sonra) — başlanğıca, dövrə 1-dən', () => {
    const rg = { from: 3, to: 5, times: 2 }
    expect(rangeNext(1, rg, 2, has7)).toEqual({ next: 3, pass: 1, done: false })
    expect(rangeNext(6, rg, 2, has7)).toEqual({ next: 3, pass: 1, done: false })
  })
  it('pozuq pass → 1 sayılır', () => {
    expect(rangeNext(5, { from: 3, to: 5, times: 2 }, 0, has7)).toEqual({ next: 3, pass: 2, done: false })
    expect(rangeNext(5, { from: 3, to: 5, times: 2 }, NaN, has7).pass).toBe(2)
  })
  it('naməlum times → sonsuz', () => {
    expect(normTimes(4)).toBe(0)
    expect(normTimes('3')).toBe(0)
    expect(RANGE_TIMES.every(t => normTimes(t) === t)).toBe(true)
    expect(rangeNext(5, { from: 3, to: 5, times: 7 }, 99, has7).done).toBe(false)
  })
})

describe('validRange / rangeBadge', () => {
  it('validRange', () => {
    expect(validRange(3, 5, 7)).toBe(true)
    expect(validRange(5, 5, 7)).toBe(true)
    expect(validRange(6, 5, 7)).toBe(false)
    expect(validRange(0, 5, 7)).toBe(false)
    expect(validRange(3, 8, 7)).toBe(false)
    expect(validRange(2.5, 5, 7)).toBe(false)
  })
  it('rangeBadge', () => {
    expect(rangeBadge(null, 1)).toBe('')
    expect(rangeBadge({ from: 3, to: 5 }, 1)).toBe('3–5')
    expect(rangeBadge({ from: 3, to: 5, times: 0 }, 4)).toBe('3–5')
    expect(rangeBadge({ from: 3, to: 5, times: 3 }, 2)).toBe('3–5 · 2/3')
    expect(rangeBadge({ from: 3, to: 5, times: 3 }, 9)).toBe('3–5 · 3/3')
  })
})
