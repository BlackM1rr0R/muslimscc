// /sea-depth — «Dənizin dərinliyi»: zonalar (NOAA), dərinlik/işıq hesabı, mətnlər, ayə yalnız generatordan, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { SEA_T } from '../../src/components/seadepth/seaDepthText.js'
import { SEA_REF, SEA_SRC, SEA_ZONES, MAX_DEPTH, depthAt, zoneIndexAt, lightAt, fmtMeters, srcList } from '../../src/components/seadepth/seaDepthData.js'
import { SEA_AR } from '../../src/data/seaDepthAyahs.gen.js'
import { displayAyah } from '../../src/utils/quranText.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('zonalar və hesab', () => {
  it('NOAA sərhədləri, boşluqsuz ardıcıllıq', () => {
    expect(SEA_ZONES.map(z => [z.from, z.to])).toEqual([[0, 200], [200, 1000], [1000, 4000], [4000, 6000], [6000, 10935]])
    for (const z of SEA_ZONES) expect(srcList(z.src).every(Boolean)).toBe(true)
    for (const s of Object.values(SEA_SRC)) expect(s.url).toMatch(/^https:\/\/oceanservice\.noaa\.gov\/facts\//)
  })
  it('sürüşmə → dərinlik: 0 → 0, 1 → ən dərin, artan', () => {
    expect(depthAt(-1)).toBe(0)
    expect(depthAt(0.2)).toBe(200)
    expect(depthAt(0.4)).toBe(1000)
    expect(depthAt(2)).toBe(MAX_DEPTH)
    let prev = -1
    for (let p = 0; p <= 1; p += 0.01) { expect(depthAt(p)).toBeGreaterThanOrEqual(prev); prev = depthAt(p) }
  })
  it('zona və işıq: 1000 m-dən aşağı tam qaranlıq', () => {
    expect([0, 199, 200, 1000, 4000, 6000, 10935].map(zoneIndexAt)).toEqual([0, 0, 1, 2, 3, 4, 4])
    expect(lightAt(0)).toBe(1)
    expect(lightAt(200)).toBeCloseTo(0.2, 6)
    expect(lightAt(500)).toBeLessThan(lightAt(200))
    for (const d of [1000, 4000, 10935]) expect(lightAt(d)).toBe(0)
  })
  it('rəqəmin yazılışı', () => {
    expect(fmtMeters(10935, 'en')).toBe('10,935')
    expect(fmtMeters(10935, 'tr')).toBe('10.935')
    expect(fmtMeters(10935, 'az')).toBe('10 935')
    expect(fmtMeters(200, 'az')).toBe('200')
  })
})

describe('mətnlər', () => {
  it('5 dil: eyni açarlar, boş sətir yoxdur, «təsvirdir, izah deyil» yazılıb', () => {
    for (const l of LANGS) {
      expect(shape(SEA_T[l]), l).toEqual(shape(SEA_T.az))
      for (const s of strings(SEA_T[l])) expect(s.trim().length).toBeGreaterThan(0)
      expect(SEA_T[l].note.startsWith(SEA_T[l].illustration.replace(/\.$/, ''))).toBe(true)
    }
    expect(SEA_T.en.illustration).toBe('This page is an illustration, not an explanation of the verse.')
  })
  it('giriş cümləsində də «təsvirdir» var; ayənin yanında yalnız 39-cu ayəyə yönəltmə və təfsir', () => {
    for (const l of LANGS) {
      expect(SEA_T[l].lead.endsWith(SEA_T[l].illustration), l).toBe(true)
      expect(SEA_T[l].ayahLead).toMatch(/39|٣٩/)
      expect(SEA_T[l].ayahLead).toMatch(/təfsir|tafsir|тафсир|التفسير|tefsir/)
    }
    expect(SEA_T.en.ayahLead).toBe('This verse begins with “or” and follows verse 39 — read the two together. For its explanation, see a tafsir.')
  })
  it('elmi möcüzə iddiası yoxdur', () => {
    expect(strings(SEA_T).join(' ')).not.toMatch(/möcüz|miracle|чудо|معجز|إعجاز|mucize/i)
  })
})

describe('ayə yalnız saytın məlumatındandır', () => {
  const q = (ed) => JSON.parse(fs.readFileSync(`seo-data/quran/${ed}.json`, 'utf8'))
  it('ərəbcə və tərcümələr hərfi-hərfinə', () => {
    expect(Object.keys(SEA_AR)).toEqual([SEA_REF])
    expect(SEA_AR[SEA_REF]).toBe(displayAyah(q('quran-uthmani').ayahs[23][39], 24, 39))
    for (const [l, ed] of [['az', 'az.mammadaliyev'], ['en', 'en.asad'], ['ru', 'ru.kuliev'], ['tr', 'tr.diyanet']]) {
      const d = JSON.parse(fs.readFileSync(`public/data/seadepth-ayah/${l}.json`, 'utf8'))
      expect(d.tr[SEA_REF]).toBe(q(ed).ayahs[23][39])
      expect(d.by).toBeTruthy()
    }
  })
})

describe('SSR', () => {
  beforeAll(() => { globalThis.React = React })
  it.each([['/en/sea-depth', 'en'], ['/ar/sea-depth', 'ar']])('%s: 0 m, beş zona, ayə görünür', async (path, lang) => {
    const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
    const { default: Page } = await import('../../src/pages/SeaDepthPage.jsx')
    const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
    expect(html).toContain('data-zone="sunlight"')
    expect((html.match(/class="sd-zone /g) || []).length).toBe(5)
    expect(html).toContain(SEA_AR[SEA_REF])
    expect(html).toContain('data-lit="true"')
    expect(html).toContain(SEA_T[lang].illustration)
    expect(html).not.toContain('role="alert"')
  })
  it('statik blok (JS-siz): ayə və nəşr tərcüməsi', async () => {
    const { staticBodyFor } = await import('../../scripts/seo-body.mjs')
    const en = staticBodyFor('seadepth', 'en', null)
    expect(en).toContain(SEA_AR[SEA_REF])
    expect(en).toContain('abysmal sea')
    expect(en).toContain(SEA_T.en.illustration)
    expect(staticBodyFor('seadepth', 'ar', null)).toContain(SEA_AR[SEA_REF])
  })
})
