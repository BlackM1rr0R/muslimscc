// /caravanserai — «Karvansara»: mətn strukturu (5 dil), hər iddianın mənbəsi, xəritə proyeksiyası və məsafələr
// (mənbədəki «təxminən 22 km», «təxminən 40 km» ilə uyğunluq), plan hissələri, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { CV_T } from '../../src/components/caravanserai/caravanText.js'
import {
  CV_SRC, CV_STOPS, CV_PLANS, CV_VARIANTS, CV_FACTS, CV_WAQF_SRC, MAP, project, haversineKm, legs, kmToPx, clampStep, srcList,
} from '../../src/components/caravanserai/caravanData.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(0, 1)), String(o(3, 6))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(CV_T.az)
    for (const l of LANGS) {
      expect(shape(CV_T[l]), l).toEqual(ref)
      for (const s of strings(CV_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('dayanacaq, plan, vəqf və fakt mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = CV_T[l]
      expect(Object.keys(t.stops).sort()).toEqual(CV_STOPS.map(s => s.id).sort())
      for (const v of CV_VARIANTS) expect(Object.keys(t.plan[v]).sort(), `${l}/${v}`).toEqual(CV_PLANS[v].map(p => p.id).sort())
      expect(Object.keys(t.variants).sort()).toEqual([...CV_VARIANTS].sort())
      expect(Object.keys(t.facts).sort()).toEqual(CV_FACTS.map(f => f.id).sort())
      expect(Object.keys(t.waqf)).toHaveLength(8)
      expect(t.day(2)).toMatch(/2/)
      expect(t.day(0)).not.toMatch(/\d/)
      expect(t.kmFrom(70)).toMatch(/70/)
      expect(t.legKm(48)).toMatch(/48/)
      expect(t.partOf(2, 6)).toMatch(/2/)
    }
  })
  it('ərəbcədə latın hərfi yoxdur; azərbaycancada â/î/û və türkcə apostrof şəkilçisi yoxdur', () => {
    for (const s of strings(CV_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(CV_T.az)) {
      expect(s, s).not.toMatch(/[âîû]/)
      expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
    }
    // Rum rəqəmləri (XIII əsr) istisnadır
    for (const s of strings(CV_T.ru)) expect(s.replace(/(^| )[IVXLC]+(?= |$)/g, ' '), s).not.toMatch(/[A-Za-z]{2,}/)
  })
  it('dini mətn yoxdur (ayə/hədis/hökm), canlı varlıq təsviri haqqında söz yoxdur', () => {
    const all = LANGS.flatMap(l => strings(CV_T[l])).join('\n')
    expect(all).not.toMatch(/hadith|hədis|хадис|حديث|hadis|ayah|ayə|аят|آية|ayet|﴿/i)
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(CV_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set()
    const lists = [CV_STOPS, ...Object.values(CV_PLANS), CV_FACTS]
    for (const list of lists) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    for (const s of CV_WAQF_SRC) { expect(ids).toContain(s); used.add(s) }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https, yalnız ensiklopediya/UNESCO; ad xarici dildədir və lang atributu var', () => {
    for (const s of Object.values(CV_SRC)) {
      expect(s.url).toMatch(/^https:\/\/((en|tr)\.wikipedia\.org\/wiki\/|islamansiklopedisi\.org\.tr\/|whc\.unesco\.org\/en\/list\/)/)
      expect(['en', 'tr']).toContain(s.lang)
      if (s.url.includes('wikipedia.org')) expect(s.url.startsWith(`https://${s.lang}.`), s.label).toBe(true)
      expect(s.label.length).toBeGreaterThan(5)
    }
  })
  it('mübahisəli tarixlər göstərilmir: Obruk Han ili yoxdur, Alay Han tarixi işlədilmir', () => {
    expect(CV_STOPS.find(s => s.id === 'obruk').years).toBeNull()
    expect(CV_STOPS.find(s => s.id === 'sultanhan').years).toBe('1229')
    for (const s of CV_STOPS) if (s.years) expect(s.years).toMatch(/^\d{4}(–\d{4})?$/)
    const all = LANGS.flatMap(l => strings(CV_T[l])).join('\n')
    expect(all).not.toMatch(/Alay|Алай|ألاي/)
    expect(all).not.toMatch(/1192/)
  })
})

describe('xəritə və məsafələr', () => {
  it('bərabər məsafəli proyeksiya: 1° en = 1° uzunluq / cos(38.1°)', () => {
    expect(MAP.ky / MAP.kx).toBeCloseTo(1 / Math.cos((38.1 * Math.PI) / 180), 6)
    expect(project(MAP.lat0, MAP.lon0)).toEqual([0, 0])
  })
  it('hər dayanacaq xəritənin içində; yol qərbdən şərqə gedir', () => {
    let prevX = -1
    for (const s of CV_STOPS) {
      const [x, y] = project(s.lat, s.lon)
      expect(x, s.id).toBeGreaterThan(10); expect(x).toBeLessThan(MAP.w - 10)
      expect(y, s.id).toBeGreaterThan(10); expect(y).toBeLessThan(MAP.h - 10)
      expect(x).toBeGreaterThan(prevX); prevX = x
    }
    expect(CV_STOPS[0].id).toBe('konya')
    expect(CV_STOPS.at(-1).id).toBe('aksaray')
  })
  it('haversine: simmetrik, sıfır məsafə, 1° en ≈ 111 km', () => {
    const a = CV_STOPS[1], b = CV_STOPS[3]
    expect(haversineKm(a, b)).toBeCloseTo(haversineKm(b, a), 9)
    expect(haversineKm(a, a)).toBe(0)
    expect(haversineKm({ lat: 38, lon: 33 }, { lat: 39, lon: 33 })).toBeCloseTo(111.19, 1)
  })
  it('mənbələrlə uyğunluq: Zazadin Konyadan ≈22 km, Sultan Han Aksaraydan ≈40 km', () => {
    const L = legs()
    expect(L.map(l => l.id)).toEqual(CV_STOPS.map(s => s.id))
    expect(L[0]).toEqual({ id: 'konya', leg: 0, total: 0 })
    expect(Math.abs(L[1].leg - 22)).toBeLessThanOrEqual(2)
    expect(Math.abs(L[4].leg - 40)).toBeLessThanOrEqual(6)
    for (const l of L.slice(1)) { expect(l.leg).toBeGreaterThan(15); expect(l.leg).toBeLessThan(60) }
    for (let i = 1; i < L.length; i++) expect(L[i].total).toBeGreaterThan(L[i - 1].total)
    expect(L.at(-1).total).toBe(147)
  })
  it('miqyas xətti və addım sərhədi', () => {
    expect(kmToPx(20)).toBeGreaterThan(40)
    expect(kmToPx(40)).toBeCloseTo(kmToPx(20) * 2, 0)
    expect(clampStep(-3)).toBe(0)
    expect(clampStep(99)).toBe(CV_STOPS.length - 1)
    expect(clampStep(2)).toBe(2)
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/caravanserai', 'en'], ['/ar/caravanserai', 'ar']]) {
    it(`${lang}: Konya (yola çıxış), 5 dayanacaq, Selcuqlu planı, mənbələr lang ilə`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/CaravanseraiPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect((html.match(/data-testid="cv-stop"/g) || []).length).toBe(CV_STOPS.length)
      expect((html.match(/data-testid="cv-part"/g) || []).length).toBe(CV_PLANS.seljuk.length)
      expect(html).toContain('data-testid="cv-route" data-step="konya"')
      expect(html).toContain('data-testid="cv-plan" data-variant="seljuk"')
      expect(html).toContain('data-testid="cv-plan-panel" data-part="gate"')
      expect(html).toContain(`>${CV_T[lang].day(0)}<`)
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="cv-reduced"')
      for (const s of Object.values(CV_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).toMatch(/<bdi lang="tr">TDV İslâm Ansiklopedisi — Kervansaray<\/bdi>/)
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})
