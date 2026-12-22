// /architecture — vitrinin məlumatı saytın öz səhifələrindəndir: tarix və yer həmin səhifənin mətnində yazılıb,
// zaman xətti düzgün düzülür, xəritənin nöqtələri çərçivədədir, marşrut/naviqasiya/meta/statik blok var, SSR işləyir.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { ARCH_ITEMS, ARCH_PLACES, ARCH_CATS, timelineLayout, centuryTicks, placesOf, yearOf, TIMELINE_FROM, TIMELINE_TO } from '../../src/data/architecture.js'
import { ARCH_T } from '../../src/components/architecture/archText.js'
import { pinPos } from '../../src/components/architecture/archGeo.js'
import { PAGES, pathFor } from '../../src/seo/routes.js'
import { navLabel } from '../../src/data/navigation.js'
import { META } from '../../src/seo/meta.js'
import { staticBodyFor } from '../../scripts/seo-body.mjs'
import { OWN_RELATED } from '../../src/data/nextSteps.js'

const ROOT = path.resolve(__dirname, '..', '..')
const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
// Hər səhifənin mətn faylları (tarix və yer bu fayllarda axtarılır)
const SOURCES = {
  nabawiexpansion: ['src/components/nabawiexp/nxText.js'],
  domeoftherock: ['src/components/domerock/drText.js'],
  mihrab: ['src/components/mihrab/mihrabText.js'],
  roundcity: ['src/components/roundcity/rcText.js'],
  cordoba: ['src/components/cordoba/cordobaText.js'],
  muqarnas: ['src/components/muqarnas/muqarnasText.js'],
  silkroad: ['src/components/silkroad/silkText.js'],
  minbar: ['src/components/minbar/minbarText.js'],
  bimaristan: ['src/components/bimaristan/bimaristanText.js'],
  caravanserai: ['src/components/caravanserai/caravanText.js'],
  sebil: ['src/components/sebil/sebilText.js'],
  ulughbeg: ['src/components/ulughbeg/ulughText.js'],
  mostarbridge: ['src/components/mostar/mostarText.js'],
  underdome: ['src/components/underdome/udText.js'],
  makkahthennow: ['src/components/makkahthennow/mtnText.js'],
  hammam: ['src/components/hammam/hammamText.js'],
  charbagh: ['src/components/charbagh/charbaghText.js'],
  badgir: ['src/components/badgir/badgirText.js'],
  hejazrailway: ['src/components/hejaz/hejazText.js'],
  earthenmosques: ['src/components/earthenmosques/earthText.js'],
  kaabadoor: ['src/components/kaabadoor/kaabaDoorText.js'],
  kiswa: ['src/components/kiswa/kiswaText.js'],
  zamzam: ['src/components/zamzam/zamzamText.js'],
  nashtifan: ['src/components/nashtifan/nashtifanText.js'],
}
// Yerin adı səhifədə necə yazılıb (ingiliscə) — ARCH_PLACES adı ilə eyni deyilsə
const PLACE_IN_TEXT = {
  quds: 'Jerusalem', aksaray: 'Aksaray', djenne: 'Djenné', makkah: /Makkah|Kaaba|Masjid al-Haram/, madinah: /Madinah|Medina/,
}
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')

describe('vitrinin məlumatı səhifələrin özündəndir', () => {
  const KEYS = new Set(PAGES.map(p => p.key))
  it('hər element mövcud, indekslənən səhifədir; adı 5 dildə və xətt ikonu var', () => {
    const icons = read('src/components/Icon.jsx')
    expect(new Set(ARCH_ITEMS.map(it => it.page)).size).toBe(ARCH_ITEMS.length)
    for (const it of ARCH_ITEMS) {
      expect(KEYS.has(it.page), it.page).toBe(true)
      expect(PAGES.find(p => p.key === it.page).noindex, it.page).toBeFalsy()
      for (const l of LANGS) expect(navLabel(it.page, l), `${it.page} ${l}`).not.toBe('')
      expect(icons, it.page).toMatch(new RegExp(`\\n  ${it.page}: `))
      expect(ARCH_PLACES[it.place], it.place).toBeTruthy()
      expect(ARCH_CATS).toContain(it.cat)
      expect(SOURCES[it.page], it.page).toBeTruthy()
    }
  })

  it('tarix (when) həmin səhifənin ingiliscə mətnində hərfən yazılıb; yer adı da orada var', () => {
    for (const it of ARCH_ITEMS) {
      const src = SOURCES[it.page].map(read).join('\n')
      // Faylın ingiliscə hissəsi: «en: {» ilə növbəti dil arasında (yoxdursa — bütün fayl)
      const en = src.slice(Math.max(0, src.indexOf('\n  en: {')))
      const place = PLACE_IN_TEXT[it.place] || ARCH_PLACES[it.place].name.en
      if (place instanceof RegExp) expect(src, `${it.page}: ${place}`).toMatch(place)
      else expect(src, `${it.page}: ${place}`).toContain(place)
      if (it.when == null) continue
      expect(en, `${it.page}: ${it.when}`).toContain(it.when)
      expect(yearOf(it)).toBeGreaterThanOrEqual(TIMELINE_FROM)
      expect(yearOf(it)).toBeLessThanOrEqual(TIMELINE_TO)
    }
  })

  it('tarixi olmayan səhifə zaman xəttinə düşmür', () => {
    const { items } = timelineLayout()
    const undated = ARCH_ITEMS.filter(it => !it.when).map(it => it.page)
    expect(undated.sort()).toEqual(['kiswa', 'nashtifan', 'zamzam'])
    for (const p of undated) expect(items.some(x => x.page === p)).toBe(false)
    expect(items).toHaveLength(ARCH_ITEMS.length - undated.length)
  })
})

describe('zaman xətti', () => {
  it('xronoloji sıra, x 0–100, eyni sətirdə qonşular ən azı gap qədər aralı', () => {
    const gap = 11
    const { items, lanes } = timelineLayout(ARCH_ITEMS, { gap })
    for (let i = 1; i < items.length; i++) expect(items[i].year).toBeGreaterThanOrEqual(items[i - 1].year)
    expect(items[0].page).toBe('nabawiexpansion')
    expect(items[0].x).toBeCloseTo(((622 - 600) / 1400) * 100, 1)
    const byLane = {}
    for (const it of items) {
      expect(it.x).toBeGreaterThanOrEqual(0); expect(it.x).toBeLessThanOrEqual(100)
      expect(it.lane).toBeLessThan(lanes);
      (byLane[it.lane] ||= []).push(it.x)
    }
    for (const xs of Object.values(byLane)) for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(gap - 1e-9)
    expect(lanes).toBeLessThanOrEqual(7)
  })
  it('süzgəc: yalnız seçilmiş qrup; əsr xətləri 600…2000', () => {
    const only = timelineLayout(ARCH_ITEMS.filter(it => it.cat === 'elements')).items.map(x => x.page)
    expect(only).toEqual(['mihrab', 'muqarnas', 'minbar', 'underdome', 'kaabadoor'])
    const ticks = centuryTicks()
    expect(ticks.map(c => c.year)).toEqual([600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900, 2000])
    expect(ticks[0].x).toBe(0); expect(ticks.at(-1).x).toBe(100)
  })
})

describe('xəritə', () => {
  it('yerlər qruplaşır, hər nöqtə çərçivənin içindədir', () => {
    const places = placesOf()
    expect(places.find(p => p.id === 'makkah').items.map(i => i.page).sort()).toEqual(['kaabadoor', 'kiswa', 'makkahthennow', 'zamzam'])
    for (const p of places) {
      const { x, y } = pinPos(p.lng, p.lat)
      expect(x, p.id).toBeGreaterThan(1); expect(x, p.id).toBeLessThan(99)
      expect(y, p.id).toBeGreaterThan(1); expect(y, p.id).toBeLessThan(99)
    }
    // Qərb solda, şərq sağda; şimal yuxarıda
    expect(pinPos(-4.78, 37.88).x).toBeLessThan(pinPos(78.04, 27.18).x)
    expect(pinPos(17.8, 43.3).y).toBeLessThan(pinPos(-4.55, 13.9).y)
  })
})

describe('mətnlər, marşrut, SEO', () => {
  const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's' : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
  it('5 dil, eyni quruluş; cəm formaları bütöv cümlədir', () => {
    for (const l of LANGS) expect(shape(ARCH_T[l]), l).toEqual(shape(ARCH_T.az))
    for (const p of Object.values(ARCH_PLACES)) for (const l of LANGS) expect(p.name[l], l).toBeTruthy()
    expect(ARCH_T.en.pages(1)).toBe('1 page')
    expect(ARCH_T.en.pages(4)).toBe('4 pages')
    expect(ARCH_T.ru.pages(1)).toBe('1 страница')
    expect(ARCH_T.ru.pages(3)).toBe('3 страницы')
    expect(ARCH_T.ru.pages(5)).toBe('5 страниц')
    expect(ARCH_T.ar.pages(2)).toBe('صفحتان')
  })
  it('marşrut, meta, naviqasiya, öz əlaqəli siyahısı və statik blok', () => {
    expect(pathFor('architecture', 'en')).toBe('/en/architecture')
    for (const l of LANGS) { expect(META.architecture[l].t).toBeTruthy(); expect(META.architecture[l].d).toBeTruthy() }
    expect(navLabel('architecture', 'en')).toBe('Islamic architecture')
    expect(OWN_RELATED.has('architecture')).toBe(true)
    expect(read('src/App.jsx')).toMatch(/case 'architecture': return <ArchitecturePage/)
    const html = staticBodyFor('architecture', 'en')
    expect(html).toContain('<h1>Islamic architecture</h1>')
    for (const it of ARCH_ITEMS) expect(html, it.page).toContain(`href="${pathFor(it.page, 'en')}"`)
    expect(html).toContain('<strong>691–692</strong>')
  })
})

describe('SSR — ilk render', () => {
  beforeAll(() => { globalThis.React = React })
  for (const lang of ['en', 'ar']) {
    it(`/architecture (${lang})`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/ArchitecturePage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [`/${lang}/architecture`] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect(html).toContain(ARCH_T[lang].title)
      expect(html).toContain('data-testid="arc-timeline"')
      expect(html).toContain('data-testid="arc-pin-makkah"')
      expect(html).not.toContain('role="alert"')
      const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1])
      expect(new Set(ids).size).toBe(ids.length)
    }, 30_000)
  }
})
