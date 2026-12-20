// «Günün Quran sözü» (utils/wordOfDay, components/home/ArabicWordOfDay) — saf seçim + data uyğunluğu
import { describe, it, expect } from 'vitest'
import { localDayNumber, wordIndexFor, wordOfDay, parseRef, WORD_STEP } from '../../src/utils/wordOfDay.js'
import { QURAN_WORDS } from '../../src/data/quranWords.js'
import { HOME_SECTIONS, applyOrder } from '../../src/utils/homeLayout.js'
import { HOME_TXT } from '../../src/components/my/homeText.js'

describe('wordOfDay', () => {
  it('eyni yerli gün — eyni söz (saatdan asılı deyil)', () => {
    const a = new Date(2026, 11, 20, 0, 5), b = new Date(2026, 11, 20, 23, 55)
    expect(localDayNumber(a)).toBe(localDayNumber(b))
    expect(wordOfDay(QURAN_WORDS, a)).toBe(wordOfDay(QURAN_WORDS, b))
  })
  it('növbəti gün başqa söz; 100 gündə hər söz bir dəfə', () => {
    const n = QURAN_WORDS.length
    expect(n).toBe(100)
    const seen = new Set()
    for (let d = 20000; d < 20000 + n; d++) seen.add(wordIndexFor(d, n))
    expect(seen.size).toBe(n)
    expect(wordIndexFor(20000, n)).not.toBe(wordIndexFor(20001, n))
    expect(100 % WORD_STEP).not.toBe(0)
  })
  it('mənfi gün nömrəsi və boş siyahı', () => {
    expect(wordIndexFor(-3, 100)).toBeGreaterThanOrEqual(0)
    expect(wordIndexFor(5, 0)).toBe(-1)
    expect(wordOfDay([], new Date())).toBeNull()
  })
  it('hər sözün ayə istinadı və 5 dildə mənası var', () => {
    for (const w of QURAN_WORDS) {
      expect(parseRef(w.ref), w.ar).not.toBeNull()
      for (const l of ['az', 'en', 'ru', 'ar', 'tr']) expect(w.m[l], `${w.r}/${l}`).toBeTruthy()
      expect(['noun', 'verb', 'particle']).toContain(w.cat)
    }
  })
  it('parseRef', () => {
    expect(parseRef('2:255')).toEqual({ s: 2, a: 255 })
    expect(parseRef('115:1')).toBeNull()
    expect(parseRef('x')).toBeNull()
  })
})

describe('ana səhifə bölməsi', () => {
  it('arabicword HOME_SECTIONS-dadır, köhnə sırada öz yerinə düşür, redaktorda adı var', () => {
    expect(HOME_SECTIONS).toContain('arabicword')
    const old = HOME_SECTIONS.filter((x) => x !== 'arabicword')
    const o = applyOrder(old, HOME_SECTIONS)
    expect(o.indexOf('arabicword')).toBe(o.indexOf('collections') + 1)
    for (const l of ['az', 'en', 'ru', 'ar', 'tr']) expect(HOME_TXT[l].s.arabicword).toBeTruthy()
  })
})
