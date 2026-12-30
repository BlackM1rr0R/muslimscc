// Əlavə dildə daxili keçidlər öz dilində qalır (src/seo/routes.js → setLinkLang)
import { describe, it, expect, afterEach } from 'vitest'
import { pathFor, exactPathFor, urlFor, setLinkLang } from '../../src/seo/routes.js'

afterEach(() => setLinkLang(''))

describe('pathFor + setLinkLang', () => {
  it('əsas dildə heç nə dəyişmir', () => {
    setLinkLang('ru')
    expect(pathFor('zakat', 'en')).toBe('/en/zakat')
    expect(pathFor('zakat', 'ru')).toBe('/ru/zakat')
  })
  it('/fr saytında menyu və mətn keçidləri /fr-də qalır', () => {
    setLinkLang('fr')
    expect(pathFor('home', 'en')).toBe('/fr')
    expect(pathFor('zakat', 'en')).toBe('/fr/zakat')
    expect(pathFor('quran', 'en', 36)).toMatch(/^\/fr\/quran\/36-/)
  })
  it('canonical-ı /en olan detal səhifəsi, digər dillər, canonical/hreflang — dəqiq', () => {
    setLinkLang('fr')
    expect(pathFor('learn', 'en', 'new-muslim')).toBe('/en/learn/new-muslim')
    expect(pathFor('hisn', 'ar')).toBe('/ar/hisnul-muslim')
    expect(exactPathFor('zakat', 'en')).toBe('/en/zakat')
    expect(urlFor('zakat', 'en')).toMatch(/\/en\/zakat$/)
  })
  it('yalnız Quranı olan dildə (ff) qalan səhifələr ingiliscədir', () => {
    setLinkLang('ff')
    expect(pathFor('zakat', 'en')).toBe('/en/zakat')
    expect(pathFor('quran', 'en')).toBe('/ff/quran')
  })
})
