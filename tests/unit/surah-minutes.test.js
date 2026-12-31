// «Neçə dəqiqəniz var?» — təxmini oxu müddəti həqiqi söz sayından (src/utils/surahMinutes.js)
import { describe, it, expect } from 'vitest'
import { surahMinutes, surahsWithin } from '../../src/utils/surahMinutes.js'
import { WORDS_PER_MIN, MINUTE_CHOICES } from '../../src/utils/readingPace.js'
import { surahWords } from '../../src/utils/quranMosaic.js'

describe('surahMinutes', () => {
  it('söz sayı ÷ sürət, yuxarı yuvarlaq, ən azı 1', () => {
    expect(surahMinutes(1)).toBe(1)                       // Fatihə — 29 söz
    expect(surahMinutes(108)).toBe(1)
    expect(surahMinutes(67)).toBe(Math.ceil(surahWords(67) / WORDS_PER_MIN))
    expect(surahMinutes(2)).toBeGreaterThan(100)
  })
  it('hər seçimdə yalnız sığan surələr, vaxta ən yaxın əvvəl; böyük seçim kiçiyi əhatə edir', () => {
    let prev = []
    for (const m of MINUTE_CHOICES) {
      const fit = surahsWithin(m)
      const nums = [...fit.keys()]
      expect(nums.length).toBeGreaterThan(5)
      for (const [n, min] of fit) { expect(min, String(n)).toBeLessThanOrEqual(m); expect(surahWords(n)).toBeLessThanOrEqual(m * WORDS_PER_MIN) }
      const words = nums.map(surahWords)
      expect(words).toEqual([...words].sort((a, b) => b - a))
      expect(nums).toEqual(expect.arrayContaining(prev))
      for (let n = 1; n <= 114; n++) if (!fit.has(n)) expect(surahWords(n)).toBeGreaterThan(m * WORDS_PER_MIN)
      prev = nums
    }
    expect(surahsWithin(2).has(112)).toBe(true)
    expect(surahsWithin(10).has(67)).toBe(true)
    expect(surahsWithin(10).has(36)).toBe(false)
  })
})
