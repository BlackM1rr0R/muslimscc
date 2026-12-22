// Səhifəyə xas paylaşma kartları (src/seo/ogCards.js) — surə/ad kartı, hədis toplusunun kartı
import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect } from 'vitest'
import { OG_HADITH_BOOKS, hadithBookOf, ogCardFile } from '../../src/seo/ogCards.js'
import { HADITHS } from '../../src/data/hadiths.js'
import { HADITH_IDS } from '../../src/seo/hadithIds.js'

const OG = path.resolve(__dirname, '../../public/og')

describe('hadithBookOf', () => {
  it('az mənbə sətrindən toplu', () => {
    expect(hadithBookOf('Buxari 6018')).toBe('bukhari')
    expect(hadithBookOf('Muslim 2626; Buxari 1')).toBe('muslim')
    expect(hadithBookOf('Malik, Muvatta 1')).toBe('malik')
    expect(hadithBookOf('Nəvəvi, Ərbəin 13')).toBe('nawawi')
    expect(hadithBookOf('İbn Macə 224')).toBe('ibnmajah')
    expect(hadithBookOf('Əbu Davud 5095')).toBe('abudawud')
  })
  it('naməlum / boş → null (ümumi kart qalır)', () => {
    expect(hadithBookOf('Təbərani 12')).toBeNull()
    expect(hadithBookOf('')).toBeNull()
    expect(hadithBookOf(undefined)).toBeNull()
    expect(hadithBookOf('Muslimlər 5')).toBeNull()
  })
})

describe('ogCardFile', () => {
  it('surə / ad / hədis / digər', () => {
    // surə kartı 2026-12-22-dən mətnlidir (scripts/gen-og-cards.mjs → og/c/s<n>.jpg, tests/unit/og-text-cards.test.js)
    expect(ogCardFile('quran', 2)).toBeNull()
    expect(ogCardFile('names', 99)).toBe('names-99.png')
    expect(ogCardFile('hadith', '1', 'Buxari 8')).toBe('hadith-bukhari.png')
    expect(ogCardFile('hadith', '1', 'Hakim 1')).toBeNull()
    expect(ogCardFile('sahaba', 'abu-bakr')).toBeNull()
    expect(ogCardFile('home')).toBeNull()
  })
  it('hər toplunun kartı public/og-dadır və kiçikdir (image limiti)', () => {
    let total = 0
    for (const k of Object.keys(OG_HADITH_BOOKS)) {
      const f = path.join(OG, `hadith-${k}.png`)
      expect(fs.existsSync(f), f).toBe(true)
      total += fs.statSync(f).size
    }
    expect(total).toBeLessThan(400 * 1024)
  })
  it('hər hədis səhifəsinin toplusu kartı olan toplulardandır', () => {
    const ids = new Set(HADITH_IDS)
    const miss = HADITHS.az.filter(h => ids.has(String(h.id)) && !hadithBookOf(h.source)).map(h => `${h.id}: ${h.source}`)
    expect(miss).toEqual([])
  })
})
