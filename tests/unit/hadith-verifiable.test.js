import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { HADITHS, BOOK_AZ } from '../../src/data/hadiths.js'
import { HADITH_COUNT } from '../../src/data/siteStats.js'
import { isNotHadith } from '../../src/utils/search.js'
import { uniqueHadithsFor } from '../../src/utils/uniqueHadiths.js'

// 2026-12-11: mənbə sətri generatordan gəlir (scripts/build-hadith-sources.mjs) — "<kitab> <nömrə>", hadith-api-dəki
// kitab + nömrə ilə eyni. Nömrəsiz / tapılmayan qeydlər saytda yoxdur (src/data/hadithSources.json → hidden).
const SOURCE_RE = new RegExp(`^(${Object.values(BOOK_AZ).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}) \\d+$`)

describe('Hədis mənbələri', () => {
  it('saytda yalnız kitab + nömrə ilə yoxlanıla bilən rəvayətlər', () => {
    for (const l of ['az', 'en', 'ru', 'tr', 'ar']) for (const h of HADITHS[l]) expect(SOURCE_RE.test(h.source), `${h.id} ${h.source}`).toBe(true)
    const dec = JSON.parse(fs.readFileSync('src/data/hadithSources.json', 'utf8'))
    expect(Object.keys(dec.hidden).length).toBeGreaterThan(0)
    expect(HADITHS.az.some(h => h.id === 12)).toBe(false)     // "Buxari, Muvatta" — səhv aidiyyət
  })
  it('mənbə adlarında kiril/latın qarışığı yoxdur', () => {
    for (const h of HADITHS.az) expect(/[A-Za-zƏəİıÖöÜüŞşÇçĞğ][А-Яа-я]|[А-Яа-я][A-Za-z]/.test(h.source), h.source).toBe(false)
  })
  it('saytdakı say iddiası şişirdilməyib (HADITH_COUNT ≤ həqiqi hədis sayı)', () => {
    const L = uniqueHadithsFor(HADITHS, 'az')
    const n = (L.list || L).filter(h => !isNotHadith(h.source)).length
    expect(HADITH_COUNT).toBeLessThanOrEqual(n)
    expect(n - HADITH_COUNT).toBeLessThan(100)
  })
})
