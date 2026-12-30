// Axtarışda ən çox soruşulan səhifələrin statik <body>-si (scripts/seo-body-guides.mjs, 2026-12-26) və il nişanları
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import { staticBodyFor, EXTRA_STATIC, bearing, haversineKm, KAABA } from '../../scripts/seo-body.mjs'
import { monthStartsIn, eventsIn, ramadanOf } from '../../scripts/seo-body-guides.mjs'
import { KAABA as KAABA_UI, bearing as bearingUi } from '../../src/utils/rasdQibla.js'
import { fillYears } from '../../src/seo/metaCore.js'
import { titleFor, descFor, shortName } from '../../src/seo/meta.js'
import { LANGS } from '../../src/seo/routes.js'
import { setUiDict } from '../../src/utils/uiText.js'
import { prayerCity } from '../../src/seo/prayerCity.js'
import { NAWAWI_40 } from '../../src/data/nawawi40.js'

const words = (h) => h.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length
const KEYS = ['prayerguide', 'duas', 'dhikr', 'hijri', 'ramadan', 'calendar', 'nawawi40', 'jamaat', 'hajjguide', 'hifz', 'history', 'arabic', 'fatwa', 'kids']
afterEach(() => setUiDict(null, null))

describe('statik bələdçilər', () => {
  it('5 dildə: bir h1, real mətn, pozuq dəyər yoxdur', () => {
    for (const k of KEYS) for (const l of LANGS) {
      const h = staticBodyFor(k, l)
      expect((h.match(/<h1/g) || []).length, `${k}/${l}`).toBe(1)
      expect(words(h), `${k}/${l}`).toBeGreaterThan(110)
      expect(h, `${k}/${l}`).not.toMatch(/undefined|\[object|NaN|Invalid Date/)
    }
  })
  it('hədis: bu dildə tərcüməsi olmayan göstərilmir, mənbə sətri yoxdur (sahibin qərarları)', () => {
    for (const l of LANGS) {
      const h = staticBodyFor('nawawi40', l)
      const own = NAWAWI_40.filter(x => l === 'ar' || x.text?.[l]).length
      expect((h.match(/<section id="n\d+"/g) || []).length).toBe(own)
      expect(h).not.toContain('hadeethenc.com')
    }
  })
  it('əlavə dil: təqvim, qiblə, məscid, adlar, çevirici — öz dilində tarixlə', () => {
    for (const l of ['de', 'ky', 'fa']) {
      setUiDict(l, JSON.parse(fs.readFileSync(`src/i18n/${l}.json`, 'utf8')))
      for (const k of EXTRA_STATIC) {
        const h = staticBodyFor(k, l)
        expect(words(h), `${k}/${l}`).toBeGreaterThan(400)
        expect(h).not.toMatch(/undefined|\[object|NaN|Invalid Date/)
      }
      expect(staticBodyFor('prayerguide', l)).toBe('')
    }
    setUiDict('de', JSON.parse(fs.readFileSync('src/i18n/de.json', 'utf8')))
    expect(staticBodyFor('calendar', 'de')).toMatch(/Montag, 8\. Februar 2027|Februar/)
  })
  it('99 ad: Qurandakı ayə surəyə keçidlə', () => {
    expect(staticBodyFor('names', 'en', 1)).toContain('#ayah-22')
    expect(staticBodyFor('names', 'az', 2)).toMatch(/112:1/)
  })
})

describe('təqvim hesabı', () => {
  it('2027: Ramazan 8 fevral – 8 mart, bayramlar 9 mart və 16 may (Ümmül-Qura)', () => {
    const r = ramadanOf(2027)
    expect([r.hy, r.start, r.end, r.eid]).toEqual([1448, { year: 2027, month: 2, day: 8 }, { year: 2027, month: 3, day: 8 }, { year: 2027, month: 3, day: 9 }])
    const adha = eventsIn(2027).find(x => x.e.en === 'Eid al-Adha')
    expect(adha.g).toEqual({ year: 2027, month: 5, day: 16 })
    expect(monthStartsIn(2027).length).toBeGreaterThanOrEqual(12)
    expect(ramadanOf(2028).start.year).toBe(2028)
  })
  it('il nişanları: noyabrdan növbəti il, Ramazan apreldən növbəti il', () => {
    const at = (s) => new Date(`${s}T12:00:00`)
    expect(fillYears('{Y} {H} {R}', at('2026-12-26'))).toBe('2027 1448–1449 2027')
    expect(fillYears('{Y} {R}', at('2027-02-10'))).toBe('2027 2027')
    expect(fillYears('{Y} {R}', at('2027-05-10'))).toBe('2027 2028')
    for (const l of LANGS) for (const k of ['calendar', 'ramadan']) {
      expect(titleFor(k, l) + descFor(k, l)).not.toMatch(/\{[YHR]\}/)
      expect(shortName(k, l)).not.toMatch(/\d/)
    }
  })
})

describe('şəhər səhifəsi', () => {
  it('iki ayın cədvəli və şəhərin öz faktları; qiblə saytın hesabı ilə eynidir', () => {
    expect(KAABA).toEqual(KAABA_UI)
    const c = prayerCity('jalilabad')
    expect(bearing(c, KAABA)).toBeCloseTo(bearingUi(c, KAABA_UI), 3)
    expect(haversineKm({ lat: 40.4093, lng: 49.8671 }, KAABA)).toBeGreaterThan(2200)
    const a = staticBodyFor('prayer', 'az', 'jalilabad'), b = staticBodyFor('prayer', 'az', 'sheki')
    expect((a.match(/data-ym=/g) || []).length).toBe(2)
    expect(a).toContain(`${Math.round(bearing(c, KAABA))}°`)
    const fact = (h) => /<dl[\s\S]*?<\/dl>/.exec(h)[0]
    expect(fact(a)).not.toBe(fact(b))
    expect(staticBodyFor('prayer', 'az', 'mecca')).not.toContain('0 km')
  })
})

describe('əlavə dillər — tərcüməsiz iqtibas', () => {
  it('hədis göstərilmir, ayə ingiliscə tərcümə ilə verilmir', async () => {
    const { staticBodyFor: body } = await import('../../scripts/seo-body.mjs')
    const en = body('qibla', 'en')
    const fr = body('qibla', 'fr')
    expect(en).toContain('We have seen the turning of your face')
    expect(en).toContain('Bukhari 6251')
    expect(fr).toContain('ٱلْمَسْجِدِ ٱلْحَرَامِ')
    expect(fr).not.toContain('We have seen the turning of your face')
    expect(fr).not.toContain('6251')
  })
})
