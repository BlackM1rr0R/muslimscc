import { describe, it, expect } from 'vitest'
import { HADITH_IDS, HADITH_TL, HADITH_REDIRECTS } from '../../src/seo/hadithIds.js'
import { HADITH_MERGED } from '../../src/data/hadiths.js'
import { HADITHS } from '../../src/data/hadiths.js'
import { uniqueHadithsFor } from '../../src/utils/uniqueHadiths.js'
import { isNotHadith } from '../../src/utils/search.js'
import { detailMeta, hadithInfo, hadithGradeText } from '../../src/seo/detailData.js'
import { pathFor, parsePath, DETAILS, hadithIndexLangs, detailNoindex, seoLangsFor, xDefaultLang } from '../../src/seo/routes.js'

describe('/hadith/<id> səhifələri', () => {
  it('id siyahısı data ilə sinxrondur (dəyişibsə: node scripts/build-hadith-sources.mjs)', () => {
    const L = uniqueHadithsFor(HADITHS, 'az')
    const all = new Set((L.list || L).filter(h => !isNotHadith(h.source)).map(h => String(h.id)))
    for (const id of HADITH_IDS) expect(all.has(id), id).toBe(true)
    expect(new Set(HADITH_IDS.map(id => detailMeta('hadith', 'az', id).t)).size).toBe(HADITH_IDS.length)
    expect(HADITH_IDS.length).toBeGreaterThan(600)   // 2026-12-11: yalnız hərfi mənbəli, birləşmədən sonra
    expect(DETAILS.hadith.coreOnly).toBe(true)
  })
  it('hər hədisin 5 dildə başlığı, təsviri və mənbəyi var; yoxlanmayan id yoxdur', () => {
    for (const id of HADITH_IDS) for (const l of ['az', 'en', 'ru', 'ar', 'tr']) {
      const m = detailMeta('hadith', l, id)
      expect(m, `${id} ${l}`).toBeTruthy()
      expect(m.t.length).toBeGreaterThan(10)
      expect(m.d.length).toBeLessThanOrEqual(160)
      expect(hadithInfo(id, l).src).toMatch(/\d/)
    }
    expect(HADITH_IDS).not.toContain('12')   // "Buxari, Muvatta" — gizlədilib
  })
  it('URL: /hadith/8 ↔ parsePath; dərəcə mətni', () => {
    expect(pathFor('hadith', 'en', '8')).toBe('/en/hadith/8')
    expect(parsePath('/ru/hadith/8')).toMatchObject({ lang: 'ru', key: 'hadith', param: '8' })
    expect(parsePath('/hadith/12').known).toBe(false)
    expect(hadithGradeText(hadithInfo('8', 'az').grade, 'az')).toBe('Səhih (Buxari)')
  })
})

describe('/hadith/<id> — birləşmə, gizlədilənlər, noindex (2026-12-11)', () => {
  const pages = new Set(HADITH_IDS)
  it('yönləndirmə: köhnə səhifə → saxlanılan səhifə (eyni kitab + nömrə) və ya siyahı (0)', () => {
    const e = Object.entries(HADITH_REDIRECTS)
    expect(e.length).toBeGreaterThan(100)
    for (const [from, to] of e) {
      expect(pages.has(from), `${from} həm səhifə, həm yönləndirmə`).toBe(false)
      if (to) {
        expect(pages.has(String(to)), `${from} → ${to}`).toBe(true)
        expect(HADITH_MERGED[from]).toBe(to)
        expect(parsePath(`/en/hadith/${from}`)).toMatchObject({ key: 'hadith', known: true, param: String(to) })
      } else {
        expect(parsePath(`/hadith/${from}`)).toMatchObject({ key: 'hadith', known: true, removed: true, param: null })
      }
    }
  })
  it('indekslənən dillər: ərəbcə həmişə; az/en/ru/tr yalnız HadeethEnc tərcüməsi varsa', () => {
    expect(HADITH_TL.length).toBe(HADITH_IDS.length)
    const bit = { az: 1, en: 2, ru: 4, tr: 8 }
    HADITH_IDS.forEach((id, i) => {
      const langs = hadithIndexLangs(id)
      expect(langs).toContain('ar')
      for (const l of ['az', 'en', 'ru', 'tr']) {
        const has = Boolean(HADITH_TL[i] & bit[l])
        expect(langs.includes(l), `${id} ${l}`).toBe(has)
        expect(detailNoindex('hadith', l, id)).toBe(!has)
        const text = HADITHS[l].find(h => String(h.id) === id)?.text
        expect(Boolean(text), `${id} ${l} mətn`).toBe(has)
      }
      expect(detailNoindex('hadith', 'ar', id)).toBe(false)
      expect(seoLangsFor('hadith', id)).toEqual(langs)
      expect(langs).toContain(xDefaultLang('hadith', id))
    })
  })
})
