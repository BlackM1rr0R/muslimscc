// scripts/check-replacement-chars.mjs (U+FFFD qoruması) və scripts/report-unused-i18n.mjs (köhnəlmiş açar hesabatı)
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { findReplacementChars, KNOWN } from '../../scripts/check-replacement-chars.mjs'
import { unusedKeys, bytesOf, langFiles } from '../../scripts/report-unused-i18n.mjs'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const BAD = '\uFFFD'

describe('check-replacement-chars', () => {
  it('U+FFFD-ləri yerləri ilə tapır, təmiz mətndə heç nə', () => {
    expect(findReplacementChars('salam dünya — بِهِنَّ')).toEqual([])
    const hits = findReplacementChars(`abc${BAD}${BAD}def`)
    expect(hits.map((h) => h.at)).toEqual([3, 4])
    expect(hits[0].ctx).toContain('abc')
  })

  it('istisnalar real fayllardır və gözlənilən say faylda olandan az deyil', () => {
    for (const [file, n] of Object.entries(KNOWN)) {
      const text = fs.readFileSync(ROOT + file, 'utf8')
      expect(findReplacementChars(text).length, file).toBeLessThanOrEqual(n)
    }
  })
})

describe('report-unused-i18n', () => {
  it('istifadə olunmayan açarlar — live və keep çıxılır, sıralı', () => {
    const dict = { b: 'B', a: 'A', keep: 'K', live: 'L' }
    expect(unusedKeys(dict, new Set(['live']), new Set(['keep']))).toEqual(['a', 'b'])
    expect(unusedKeys(dict, new Set(Object.keys(dict)))).toEqual([])
  })

  it('bayt payı açar + dəyərin JSON uzunluğudur', () => {
    expect(bytesOf({ ab: 'çx' }, ['ab'])).toBe(Buffer.byteLength('"ab"') + Buffer.byteLength('"çx"') + 4)
    expect(bytesOf({}, [])).toBe(0)
  })

  it('44 əlavə dilin faylını tapır (5 əsas dil JSON-da deyil)', () => {
    const langs = langFiles()
    expect(langs.length).toBe(44)
    for (const l of ['az', 'en', 'ru', 'ar', 'tr']) expect(langs).not.toContain(l)
  })
})
