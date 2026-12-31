import { describe, it, expect } from 'vitest'
import { diffPartners, diffWords } from '../../src/utils/wordDiff'

describe('diffWords', () => {
  it('ortaq sözlər same, fərqli sözlər işarəli', () => {
    const r = diffWords('Rəhmli, Mərhəmətli Allahın adı ilə!', 'Mərhəmətli, Rəhmli Allahın adı ilə')
    expect(r.map(x => x.w).join('')).toBe('Mərhəmətli, Rəhmli Allahın adı ilə')
    expect(r.filter(x => !x.same).length).toBe(1)
  })
  it('eyni mətn — fərq yoxdur', () => {
    expect(diffWords('a b c', 'a b c').every(x => x.same)).toBe(true)
  })
  it('boş', () => { expect(diffWords('', 'x y')).toHaveLength(2) })
  it('uzun ayə (400+ söz) də müqayisə olunur; mətn dəyişmir', () => {
    const a = Array.from({ length: 450 }, (_, i) => `s${i}`), b = [...a]
    b[200] = 'başqa'
    const r = diffWords(a.join(' '), b.join(' '))
    expect(r.map((x) => x.w).join('')).toBe(b.join(' '))
    expect(r.filter((x) => !x.same).map((x) => x.w.trim())).toEqual(['başqa'])
  })
  it('dil: az/tr böyük-kiçik İ/ı', () => {
    expect(diffWords('İman ISTI', 'iman ıstı', 'tr').every((x) => x.same)).toBe(true)
  })
  it('diffPartners — yalnız eyni dil', () => {
    expect(diffPartners(['az', 'az'])).toEqual([1, 0])
    expect(diffPartners(['az', 'en'])).toEqual([-1, -1])
    expect(diffPartners(['az', 'en', 'az'])).toEqual([2, -1, 0])
    expect(diffPartners(['en', 'en', 'en'])).toEqual([-1, 0, 0])
  })
})
