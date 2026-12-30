// Lüğət termini ↔ səhabə profili daxili keçidləri (src/seo/crossLinks.js → scripts/seo-body.mjs).
// Cütlər saytın öz ingiliscə tərifindən tapılır; bu siyahı dəyişsə (yeni termin, yeni ad), əl ilə yoxla:
// ad həqiqətən həmin səhabəyə aiddirmi (məs. "Umar ibn Abd al-Aziz" Ömər ibn əl-Xəttab deyil).
import { describe, it, expect } from 'vitest'
import { GLOSSARY } from '../../src/data/glossary.js'
import { SAHABA, slugOf } from '../../src/data/sahaba.js'
import { buildCrossLinks, SAHABA_NAME_PATTERNS } from '../../src/seo/crossLinks.js'
import { staticBodyFor } from '../../scripts/seo-body.mjs'
import { pathFor } from '../../src/seo/routes.js'

const XL = buildCrossLinks(GLOSSARY, SAHABA.map(slugOf))

describe('termin ↔ səhabə keçidləri', () => {
  it('hər nümunə mövcud səhabə profilinə aiddir', () => {
    const slugs = new Set(SAHABA.map(slugOf))
    for (const s of Object.keys(SAHABA_NAME_PATTERNS)) expect(slugs.has(s), s).toBe(true)
  })

  it('tapılan cütlər yoxlanmış siyahı ilə eynidir', () => {
    expect(Object.fromEntries(XL.termToSahaba)).toEqual({
      'sajdah-tilawah': ['umar-ibn-al-khattab'],
      khawarij: ['ali-ibn-abi-talib'],
      mushaf: ['abu-bakr-as-siddiq', 'uthman-ibn-affan'],
      'rasm-uthmani': ['uthman-ibn-affan'],
      'al-khulafa-ar-rashidun': ['abu-bakr-as-siddiq', 'umar-ibn-al-khattab', 'uthman-ibn-affan', 'ali-ibn-abi-talib'],
      'ahl-al-bayt': ['ali-ibn-abi-talib', 'fatimah-bint-muhammad'],
      'ummahat-al-muminin': ['khadijah-bint-khuwaylid', 'aisha-bint-abi-bakr'],
      'al-asharah-al-mubashsharun': ['saad-ibn-abi-waqqas', 'talha-ibn-ubaydullah', 'zubayr-ibn-al-awwam', 'abu-ubaidah-ibn-al-jarrah'],
      'al-hajar-al-aswad': ['umar-ibn-al-khattab'],
      'at-taqwim-al-hijri': ['umar-ibn-al-khattab'],
      'hurub-ar-riddah': ['abu-bakr-as-siddiq'],
    })
  })

  it('ad nümunələri qohum adları tutmur', () => {
    const P = SAHABA_NAME_PATTERNS
    expect(P['umar-ibn-al-khattab'].test('Umar ibn Abd al-Aziz')).toBe(false)
    expect(P['ali-ibn-abi-talib'].test("Surah Ali 'Imran")).toBe(false)
    expect(P['ali-ibn-abi-talib'].test('Alif Lam Mim')).toBe(false)
    expect(P['uthman-ibn-affan'].test('copied under ‘Uthman')).toBe(true)
    expect(P['aisha-bint-abi-bakr'].test('Aishah narrated')).toBe(true)
  })

  it('statik HTML: termin səhifəsi səhabəyə, səhabə səhifəsi terminə link verir (5 dil)', () => {
    for (const lang of ['az', 'en', 'ru', 'ar', 'tr']) {
      const term = staticBodyFor('glossary', lang, 'hurub-ar-riddah')
      expect(term, lang).toContain(`href="${pathFor('sahaba', lang, 'abu-bakr-as-siddiq')}"`)
      const prof = staticBodyFor('sahaba', lang, 'abu-bakr-as-siddiq')
      expect(prof, lang).toContain(`href="${pathFor('glossary', lang, 'hurub-ar-riddah')}"`)
    }
    // adı heç bir tərifdə keçməyən səhabədə bölmə yoxdur
    expect(staticBodyFor('sahaba', 'en', 'bilal-ibn-rabah')).not.toContain('href="/en/glossary/')
  })
})
