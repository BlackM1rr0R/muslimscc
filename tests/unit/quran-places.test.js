// /quran-places — hər yerin ayələri saytın Osmani Quran mətnində adın axtarışı ilə TAM tapılır (refs + skip),
// ərəbcə mətn və tərcümə generatorla hərfən köçürülüb, yer növləri qaydaya uyğundur, marşrut/meta/naviqasiya/statik blok, SSR.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { QP_PLACES, QP_REFS, placeRefs, placesOfSurah } from '../../src/data/quranPlaces.js'
import { QP_AR } from '../../src/data/quranPlacesAyahs.gen.js'
import { QPL_T } from '../../src/components/quranplaces/qpText.js'
import { qpPos, markForms } from '../../src/components/quranplaces/qpGeo.js'
import { normalizeArabic } from '../../src/utils/hifzSrs.js'
import { displayAyah } from '../../src/utils/quranText.js'
import { PAGES, pathFor } from '../../src/seo/routes.js'
import { navLabel, NAV_ITEMS } from '../../src/data/navigation.js'
import { META } from '../../src/seo/meta.js'
import { OWN_RELATED } from '../../src/data/nextSteps.js'
import { QURAN_GUIDE } from '../../src/data/guides/QuranPage.js'
import { staticBodyFor } from '../../scripts/seo-body.mjs'

const ROOT = path.resolve(__dirname, '..', '..')
const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const Q = JSON.parse(read('seo-data/quran/quran-uthmani.json'))
const raw = (r) => { const [s, a] = r.split(':').map(Number); return Q.ayahs[s - 1][a - 1] }

// Müstəqil axtarış: söz sərhədi, önündə 0–2 bitişik hərf (و ف ب ل), çoxsözlü forma ardıcıl sözlərdə
function scan(form) {
  const f = normalizeArabic(form).split(' ')
  const out = []
  Q.ayahs.forEach((sur, si) => sur.forEach((txt, ai) => {
    const w = normalizeArabic(txt).split(' ')
    const ok = w.some((_, i) => f.every((x, k) => {
      const y = w[i + k]
      if (y == null) return false
      return k > 0 ? y === x : new RegExp(`^[وفبل]{0,2}${x}$`).test(y)
    }))
    if (ok) out.push(`${si + 1}:${ai + 1}`)
  }))
  return out
}

describe('ayələr — saytın Quran mətnində adın axtarışı', () => {
  for (const p of QP_PLACES) {
    for (const part of p.parts) {
      it(`${p.id}/${part.id}: tapılanlar = refs + skip`, () => {
        const found = [...new Set(part.forms.flatMap(scan))].sort()
        const expected = [...new Set([...part.refs, ...Object.keys(part.skip || {})])].sort()
        expect(found).toEqual(expected)
        for (const r of part.refs) expect(markForms(QP_AR[r], part.forms).some(x => x.mark), `${part.id} ${r}`).toBe(true)
        expect(new Set(part.refs).size).toBe(part.refs.length)
      })
    }
  }

  it('skip səbəbləri: «əl-həcər» (daş) hərəkələrlə «əl-Hicr»dən fərqlənir; başqa şəhər', () => {
    const hijr = QP_PLACES.find(p => p.id === 'hijr').parts[0]
    expect(raw('15:80')).toContain('ٱلْحِجْرِ')
    for (const r of Object.keys(hijr.skip)) { expect(raw(r)).toContain('ٱلْحَجَرَ'); expect(raw(r)).not.toContain('ٱلْحِجْرِ') }
    const mad = QP_PLACES.find(p => p.id === 'madinah').parts[0]
    expect(Object.values(mad.skip).every(v => v === 'other-city')).toBe(true)
    // Peyğəmbərin şəhəri haqqında olanlar: münafiqlər (9:101, 33:60, 63:8) və Təbuk (9:120)
    expect(mad.refs).toEqual(['9:101', '9:120', '33:60', '63:8'])
  })

  it('markForms mətni dəyişmir; önlüklü və çoxsözlü adlar vurğulanır', () => {
    for (const r of QP_REFS) expect(markForms(QP_AR[r], ['x']).map(x => x.text).join('')).toBe(QP_AR[r])
    const bakkah = markForms(QP_AR['3:96'], ['بكة']).filter(x => x.mark).map(x => normalizeArabic(x.text))
    expect(bakkah).toEqual(['ببكه'])
    const haram = markForms(QP_AR['17:1'], ['المسجد الحرام']).filter(x => x.mark).map(x => normalizeArabic(x.text))
    expect(haram).toEqual(['المسجد الحرام'])
  })
})

describe('generator: ərəbcə mətn və tərcümə hərfən saytın nəşrlərindəndir', () => {
  it('QP_AR — hər istinad, displayAyah(Osmani) ilə eyni', () => {
    expect(Object.keys(QP_AR).sort()).toEqual([...QP_REFS].sort())
    for (const r of QP_REFS) { const [s, a] = r.split(':').map(Number); expect(QP_AR[r], r).toBe(displayAyah(raw(r), s, a - 1)) }
  })
  it('tərcümə faylları: az/en/ru/tr — oxuyucunun nəşri; ən azı 45 dil', () => {
    const ED = { az: 'az.mammadaliyev', en: 'en.asad', ru: 'ru.kuliev', tr: 'tr.diyanet' }
    for (const [l, ed] of Object.entries(ED)) {
      const d = JSON.parse(read(`public/data/quranplaces-ayah/${l}.json`))
      const src = JSON.parse(read(`seo-data/quran/${ed}.json`))
      for (const r of QP_REFS) { const [s, a] = r.split(':').map(Number); expect(d.tr[r], `${l} ${r}`).toBe(src.ayahs[s - 1][a - 1]) }
      expect(d.by).toBeTruthy()
    }
    expect(fs.readdirSync(path.join(ROOT, 'public/data/quranplaces-ayah')).length).toBeGreaterThanOrEqual(45)
  })
})

describe('yerlər: növ, qeyd, xəritə', () => {
  it('id unikal; ad və qeyd 5 dildə; mübahisəlilər işarələnib, saxta dəqiqlik yoxdur', () => {
    expect(new Set(QP_PLACES.map(p => p.id)).size).toBe(QP_PLACES.length)
    for (const p of QP_PLACES) {
      for (const l of LANGS) { expect(p.name[l], `${p.id} ${l}`).toBeTruthy(); expect(p.note[l], `${p.id} ${l}`).toBeTruthy() }
      for (const part of p.parts) if (part.name) for (const l of LANGS) expect(part.name[l]).toBeTruthy()
      expect(['exact', 'area', 'none']).toContain(p.loc)
      if (p.loc === 'none') { expect(p.at).toBeUndefined(); expect(p.disputed).toBe(true) }
      else {
        const { x, y } = qpPos(p.at)
        expect(x, p.id).toBeGreaterThan(1); expect(x, p.id).toBeLessThan(99)
        expect(y, p.id).toBeGreaterThan(1); expect(y, p.id).toBeLessThan(99)
      }
      if (p.loc === 'area') expect(p.r, p.id).toBeGreaterThan(0)
      if (p.disputed) expect(p.loc, p.id).not.toBe('exact')
    }
    const disputed = QP_PLACES.filter(p => p.disputed).map(p => p.id).sort()
    expect(disputed).toEqual(['ahqaf', 'aykah', 'iram', 'judi', 'rass', 'tur'])
    expect(QP_PLACES.filter(p => p.loc === 'none').map(p => p.id).sort()).toEqual(['aykah', 'iram', 'rass'])
  })
  it('istiqamət: şimal yuxarıda, şərq sağda', () => {
    const at = (id) => qpPos(QP_PLACES.find(p => p.id === id).at)
    expect(at('judi').y).toBeLessThan(at('makkah').y)
    expect(at('saba').y).toBeGreaterThan(at('makkah').y)
    expect(at('misr').x).toBeLessThan(at('babil').x)
  })
})

describe('mətnlər, marşrut, SEO', () => {
  const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's' : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
  it('5 dil, eyni quruluş; cəm formaları bütöv', () => {
    for (const l of LANGS) expect(shape(QPL_T[l]), l).toEqual(shape(QPL_T.az))
    expect(QPL_T.en.ayahs(1)).toBe('1 ayah')
    expect(QPL_T.en.ayahs(19)).toBe('19 ayahs')
    expect(QPL_T.ru.ayahs(1)).toBe('1 аят')
    expect(QPL_T.ru.ayahs(4)).toBe('4 аята')
    expect(QPL_T.ru.ayahs(12)).toBe('12 аятов')
    expect(QPL_T.ar.ayahs(2)).toBe('آيتان')
  })
  it('marşrut, meta, naviqasiya (Quran), ikon, öz əlaqəli siyahısı, /quran və /architecture keçidi, statik blok', () => {
    expect(pathFor('quranplaces', 'az')).toBe('/quran-places')
    expect(pathFor('quranplaces', 'en')).toBe('/en/quran-places')
    expect(PAGES.find(p => p.key === 'quranplaces').noindex).toBeFalsy()
    for (const l of LANGS) { expect(META.quranplaces[l].t).toBeTruthy(); expect(META.quranplaces[l].d).toBeTruthy() }
    expect(navLabel('quranplaces', 'en')).toBe('Places in the Quran')
    expect(NAV_ITEMS.find(i => i.key === 'quranplaces').group).toBe('quran')
    expect(read('src/components/Icon.jsx')).toMatch(/\n {2}quranplaces: /)
    expect(OWN_RELATED.has('quranplaces')).toBe(true)
    expect(QURAN_GUIDE.related.items.some(i => i.key === 'quranplaces')).toBe(true)
    expect(read('src/pages/ArchitecturePage.jsx')).toMatch(/page: 'quranplaces'/)
    expect(read('src/App.jsx')).toMatch(/case 'quranplaces': return <QuranPlacesPage/)
    const html = staticBodyFor('quranplaces', 'en')
    expect(html).toContain('<h1>Places named in the Quran</h1>')
    for (const p of QP_PLACES) expect(html, p.id).toContain(`id="${p.id}"`)
    for (const r of QP_REFS) { const [s, a] = r.split(':'); expect(html, r).toContain(`href="${pathFor('quran', 'en', Number(s))}?a=${a}"`) }
  })
})

describe('placesOfSurah — surə səhifəsindən xəritəyə', () => {
  it('hər yer adının keçdiyi hər surədə var, ref həmin surədəndir', () => {
    const pairs = new Set()
    for (let n = 1; n <= 114; n++) for (const { place, ref } of placesOfSurah(n)) { expect(ref.startsWith(`${n}:`)).toBe(true); expect(placeRefs(place)).toContain(ref); pairs.add(`${place.id}:${n}`) }
    const want = new Set(QP_PLACES.flatMap(p => placeRefs(p).map(r => `${p.id}:${r.split(':')[0]}`)))
    expect(pairs).toEqual(want)
    expect(placesOfSurah(112)).toEqual([])
  })
})

describe('SSR — ilk render', () => {
  beforeAll(() => { globalThis.React = React })
  for (const lang of ['en', 'ar']) {
    it(`/quran-places (${lang})`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/QuranPlacesPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [`/${lang}/quran-places`] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect(html).toContain(QPL_T[lang].title)
      expect(html).toContain('data-testid="qpm-pin-makkah"')
      expect(html).not.toContain('data-testid="qpm-pin-iram"')
      expect(html).toContain('data-testid="qp-chip-iram"')
      expect(html).toContain('data-place="makkah"')
      expect((html.match(/data-testid="qp-ayah"/g) || []).length).toBe(placeRefs(QP_PLACES[0]).length + 1)   // 2:198 iki hissədə
      expect(html).not.toContain('role="alert"')
      if (lang === 'ar') expect(html).not.toContain(QPL_T.en.loading)
      const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1])
      expect(new Set(ids).size).toBe(ids.length)
    }, 30_000)
  }
})
