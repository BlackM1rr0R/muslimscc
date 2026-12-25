// 2026-12-26: /hadith-sources — «Hədislərin mənbələri» (bütün hədis mənbələri bir səhifədə).
// Mətnlər 5 dildə eyni quruluşda, faktlar repodakı mənbələrlə üst-üstə düşür (versiyalar, AI dilləri, nəşrlər),
// marşrut / meta / naviqasiya / ikon / statik blok yerindədir, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { HSRC_T, HSRC_EDITIONS, HSRC_LINKS } from '../../src/components/hadithsources/hadithSourcesText.js'
import { HADITH_HE_VERSION } from '../../src/data/hadithFull.js'
import { MT_LANGS, MT2_LANGS } from '../../src/utils/hadithMt.js'
import { BOOK_AZ } from '../../src/data/hadiths.js'
import { BOOKS } from '../../src/data/hadithLibrary.js'
import { PAGES, LANGS, pathFor } from '../../src/seo/routes.js'
import { navLabel, NAV_ITEMS } from '../../src/data/navigation.js'
import { META } from '../../src/seo/meta.js'
import { PAGE_DATES } from '../../src/data/pageDates.js'
import { staticBodyFor } from '../../scripts/seo-body.mjs'

const read = (p) => fs.readFileSync(p, 'utf8')
const shape = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.length : (v && typeof v === 'object') ? shape(v) : typeof v]))

describe('mətnlər', () => {
  it('5 dildə eyni açarlar və eyni sayda bənd', () => {
    const base = shape(HSRC_T.en)
    for (const l of LANGS) expect(shape(HSRC_T[l]), l).toEqual(base)
  })
  it('hədis mətni yoxdur (Peyğəmbərin ﷺ sözü sitat gətirilmir), boş sətir yoxdur', () => {
    const all = JSON.stringify(HSRC_T)
    expect(all).not.toMatch(/ﷺ|رسول الله|صلى الله عليه وسلم/)
    expect(all).not.toMatch(/""/)
  })
})

describe('faktlar repodakı mənbələrlədir', () => {
  it('ərəbcə nəşrlər — hədislər və kitabxananın kitabları', () => {
    const keys = new Set([...Object.keys(BOOK_AZ), ...BOOKS.map(b => b.key)])
    expect(new Set(HSRC_EDITIONS)).toEqual(new Set([...keys].map(k => `ara-${k}`)))
  })
  it('ünvanlar https-dir', () => {
    for (const u of Object.values(HSRC_LINKS)) expect(u).toMatch(/^https:\/\//)
  })
})

describe('marşrut, meta, naviqasiya, ikon, statik blok', () => {
  it('hamısı yerindədir', () => {
    expect(pathFor('hadithsources', 'az')).toBe('/hadith-sources')
    expect(pathFor('hadithsources', 'en')).toBe('/en/hadith-sources')
    expect(pathFor('hadithsources', 'ar')).toBe('/ar/hadith-sources')
    expect(PAGES.find(p => p.key === 'hadithsources').noindex).toBeFalsy()
    for (const l of LANGS) { expect(META.hadithsources[l].t).toBeTruthy(); expect(META.hadithsources[l].d).toBeTruthy() }
    expect(PAGE_DATES.hadithsources).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(navLabel('hadithsources', 'en')).toBe('Hadith sources')
    expect(NAV_ITEMS.find(i => i.key === 'hadithsources').group).toBe(NAV_ITEMS.find(i => i.key === 'hadeethenc').group)
    expect(read('src/components/Icon.jsx')).toMatch(/\n {2}hadithsources: /)
    expect(read('src/App.jsx')).toMatch(/case 'hadithsources': return <HadithSourcesPage/)
  })
  it('statik blok: hər versiya, AI dilləri, mənbə keçidləri', () => {
    for (const l of LANGS) {
      const html = staticBodyFor('hadithsources', l)
      expect(html, l).toContain(`<h1>${HSRC_T[l].title}</h1>`)
      for (const v of new Set(Object.values(HADITH_HE_VERSION))) expect(html, `${l} ${v}`).toContain(v)
      expect(html).toContain('href="https://hadeethenc.com/"')
      expect(html).toContain('href="https://github.com/fawazahmed0/hadith-api"')
      expect(html).toContain(`href="${pathFor('hadithbooks', l)}"`)
    }
    expect(staticBodyFor('hadithsources', 'en')).toContain('lang="de"')
    expect([...MT_LANGS, ...MT2_LANGS].every(c => staticBodyFor('hadithsources', 'en').includes(`lang="${c}"`))).toBe(true)
  })
})

describe('SSR — ilk render', () => {
  beforeAll(() => { globalThis.React = React })
  for (const lang of ['az', 'en', 'ar']) {
    it(`/hadith-sources (${lang}): başlıq, 49 versiya, 48 AI dili, boş role="alert" yoxdur`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/HadithSourcesPage.jsx')
      const url = lang === 'az' ? '/hadith-sources' : `/${lang}/hadith-sources`
      const html = renderToString(h(MemoryRouter, { initialEntries: [url] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect(html).toContain(HSRC_T[lang].title)
      const vers = html.match(/data-testid="hs-versions"[\s\S]*?<\/ul>/)[0]
      expect(vers.match(/<li/g)).toHaveLength(Object.keys(HADITH_HE_VERSION).length)
      const ai = html.match(/data-testid="hs-ai-langs"[\s\S]*?<\/ul>/)[0]
      expect(ai.match(/<li/g)).toHaveLength(MT_LANGS.length + MT2_LANGS.length)
      expect(html).toContain('href="https://hadeethenc.com/"')
      expect(html).not.toContain('role="alert"')
      if (lang !== 'ar') expect(vers).toContain('is-current')
    }, 30_000)
  }
})
