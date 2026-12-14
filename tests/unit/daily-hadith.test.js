import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
import { HADITH_IDS } from '../../src/seo/hadithIds.js'
import { HADITHS } from '../../src/data/hadiths.js'
import { gradeOf } from '../../src/utils/hadithGrade.js'
import { SUNAN_GRADES } from '../../src/data/hadithGrades.js'
import { shortMatn } from '../../src/utils/hadithMatn.js'

const require = createRequire(import.meta.url)
const dh = require('../../server/daily-hadith.js')
const MT = Object.fromEntries(['az', 'en', 'ru', 'tr'].map(l => [l, require(`../../src/data/hadithMt/${l}.json`)]))
const { validPrefs } = require('../../server/push.js')

describe('Günün hədisi (server/daily-hadith.js)', () => {
  it('siyahı: yalnız səhih, saytda səhifəsi olan; ərəbcə — matn, tərcümə — HadeethEnc (OLDUĞU KİMİ, kəsilmədən)', () => {
    expect(dh.LIST.length).toBeGreaterThan(60)
    const ids = new Set(HADITH_IDS.map(String))
    const by = Object.fromEntries(['az', 'en', 'ru', 'tr', 'ar'].map(l => [l, new Map(HADITHS[l].map(h => [String(h.id), h]))]))
    for (const h of dh.LIST) {
      const id = String(h.id)
      expect(ids.has(id)).toBe(true)
      expect(gradeOf(by.az.get(id), SUNAN_GRADES).g).toBe('s')   // saytın öz qiymət qaydası (Sünən: Albani)
      for (const l of ['az', 'en', 'ru', 'tr', 'ar']) expect(h.src[l]).toBeTruthy()
      // ərəbcə — matn, sonu şərh / ikinci isnaddan əvvəl kəsilib, dırnaq işarələri atılıb (shortMatn)
      expect(h.t.ar).toBe(shortMatn(by.ar.get(id)))
      for (const l of ['az', 'en', 'ru', 'tr']) {
        const x = by[l].get(id)
        if (x.text && x.he) {
          // HadeethEnc — olduğu kimi; AI tərcüməsi HE-ni əvəz etmir
          expect(h.t[l]).toBe(x.text)
          expect(x.he).toBe(h.he)
          expect(h.mt?.[l]).toBeUndefined()
        } else {
          // HE yoxdursa — AI tərcüməsi ayrıca sahədə (2026-12-14), t-də yoxdur
          expect(h.t[l]).toBeUndefined()
          expect(h.mt[l]).toBe(MT[l][id])
        }
      }
    }
    for (const l of ['az', 'en', 'ru', 'tr']) expect(dh.LIST.HE_VERSION[l]).toMatch(/^\d+\.\d+\.\d+$/)
  })
  it('tarixə görə deterministik, ardıcıl günlər fərqli', () => {
    const a = dh.hadithForDate('2026-11-15'), b = dh.hadithForDate('2026-11-15'), c = dh.hadithForDate('2026-11-16')
    expect(a.id).toBe(b.id)
    expect(a.id).not.toBe(c.id)
  })
  it('bildiriş: AI tərcüməsi (HE yoxdursa) etiket sətri ilə; əlavə dil → ingiliscə', () => {
    const h = dh.LIST.find(x => x.mt?.az && x.mt?.en)
    expect(dh.buildHadithMessage('az', h).body).toBe(`${h.mt.az}\n— Süni intellekt tərcüməsi — əsli ərəbcədir`)
    expect(dh.buildHadithMessage('de', h).body).toBe(`${h.mt.en}\n— AI translation — the Arabic is the original`)
    expect(dh.buildHadithMessage('ar', h).body).toBe(h.t.ar)
    // HE olan dildə AI işlənmir
    const mix = dh.LIST.find(x => x.mt?.az && x.t.en)
    if (mix) expect(dh.buildHadithMessage('en', mix).body).toBe(`${mix.t.en}\n— Translation: HadeethEnc.com (v${dh.LIST.HE_VERSION.en})`)
  })
  it('bildiriş: başlıq + mənbə, keçid dilə görə; əlavə dil → ingiliscə', () => {
    const h = dh.LIST.find(x => !x.mt)
    const az = dh.buildHadithMessage('az', h)
    expect(az.title).toContain('Günün hədisi')
    expect(az.link).toBe(`/hadith/${h.id}`)
    expect(dh.buildHadithMessage('ru', h).link).toBe(`/ru/hadith/${h.id}`)
    const de = dh.buildHadithMessage('de', h)
    expect(de.link).toBe(`/en/hadith/${h.id}`)
    // Tərcümə kəsilmir və HadeethEnc istinadı ilə gəlir (versiya ilə); ərəbcədə — yalnız matn
    expect(az.body).toBe(`${h.t.az}\n— Tərcümə: HadeethEnc.com (v${dh.LIST.HE_VERSION.az})`)
    expect(de.body.startsWith(h.t.en)).toBe(true)
    expect(de.body).toContain('Translation: HadeethEnc.com')
    expect(dh.buildHadithMessage('ar', h).body).toBe(h.t.ar)
    expect(dh.heUrl('ru', h.he)).toBe(`https://hadeethenc.com/ru/browse/hadith/${h.he}`)
  })
  it('prefs.daily.hadith qəbul olunur, yanlış tip rədd', () => {
    expect(validPrefs({ daily: { ayah: false, hadith: true, hour: 8 } })).toEqual({ daily: { ayah: false, hadith: true, hour: 8 } })
    expect(validPrefs({ daily: { hadith: 'yes' } })).toBeUndefined()
  })
})
