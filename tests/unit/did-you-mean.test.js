// "Bəlkə bunu axtarırdınız?" (src/utils/didYouMean.js) — 404 səhifəsi və GlobalSearch-in boş nəticəsi
import { describe, it, expect } from 'vitest'
import { editDistance, allowedTypos, wordsOf, pathQuery, fuzzyPages, buildTerms, mergeKeys } from '../../src/utils/didYouMean.js'
import { INDEXABLE, ALL_LANGS, LANGS } from '../../src/seo/routes.js'
import { navLabel } from '../../src/data/navigation.js'
import { META, shortName } from '../../src/seo/meta.js'

// GlobalSearch.jsx → pageTerms ilə eyni quruluş: ad, SEO başlığı, ad 5 dildə + ünvan
const terms = (lang) => buildTerms(INDEXABLE.map(p => ({
  key: p.key, texts: [navLabel(p.key, lang), META[p.key] ? shortName(p.key, lang) : '', ...LANGS.map(l => navLabel(p.key, l)), p.path],
})))

describe('editDistance', () => {
  it('Levenshtein, max-dan sonra dayanır', () => {
    expect(editDistance('zakat', 'zakat')).toBe(0)
    expect(editDistance('zakaat', 'zakat')).toBe(1)
    expect(editDistance('kible', 'qibla')).toBe(2)
    expect(editDistance('abc', 'xyzxyzxyz', 2)).toBe(3)
    expect(editDistance('quran', 'hadith', 2)).toBe(3)
  })
  it('səhv həddi sözün uzunluğuna görə', () => {
    expect(allowedTypos(4)).toBe(1)
    expect(allowedTypos(6)).toBe(2)
    expect(allowedTypos(12)).toBe(3)
  })
})

describe('pathQuery / wordsOf', () => {
  it('dil prefiksini, rəqəmləri atır, tire → boşluq', () => {
    expect(pathQuery('/en/zakaat-calc', ALL_LANGS)).toBe('zakaat calc')
    expect(pathQuery('/qurann/2', ALL_LANGS)).toBe('qurann')
    expect(pathQuery('/ru/%D0%BD%D0%B0%D0%BC%D0%B0%D0%B7?x=1#y', ALL_LANGS)).toBe('намаз')
    expect(pathQuery('/%E0%A4%A', ALL_LANGS)).toBe('%E0%A4%A') // pozuq kodlaşdırma — olduğu kimi
    expect(pathQuery('/', ALL_LANGS)).toBe('')
  })
  it('wordsOf normallaşdırır və təkrarı atır', () => {
    expect(wordsOf('Namaz vaxtları — namaz')).toEqual(['namaz', 'vaxtlari'])
  })
})

describe('fuzzyPages — saytın həqiqi səhifələri ilə', () => {
  it('hərf səhvi ilə yazılmış ünvan ən yaxın bölməni tapır', () => {
    const t = terms('en')
    expect(fuzzyPages('zakaat', t)[0]).toBe('zakat')
    expect(fuzzyPages('qurann', t)[0]).toBe('quran')
    expect(fuzzyPages('hadis', t)[0]).toBe('hadith')
    expect(fuzzyPages('qiblah', t)[0]).toBe('qibla')
    expect(fuzzyPages('prayer times baku', t)[0]).toBe('prayer')
    expect(fuzzyPages('zakaat calculator', t)[0]).toBe('zakat')
    expect(fuzzyPages('namaz vaxti', terms('ru'))[0]).toBe('prayer')
  })
  it('mənasız sorğu və ümumi sözlər heç nə tapmır', () => {
    const t = terms('az')
    expect(fuzzyPages('xyzxyz', t)).toEqual([])
    expect(fuzzyPages('the', t)).toEqual([])
    expect(fuzzyPages('', t)).toEqual([])
  })
  it('max-a qədər qaytarır', () => {
    expect(fuzzyPages('quran', terms('en'), 2)).toHaveLength(2)
  })
})

describe('mergeKeys', () => {
  it('sıranı saxlayır, təkrarı və istisnanı atır', () => {
    expect(mergeKeys([['a', 'b'], ['b', 'home', 'c', 'd']], 3, ['home'])).toEqual(['a', 'b', 'c'])
    expect(mergeKeys([[], null], 3)).toEqual([])
  })
})
