// /badgir — «Badgir» (SSR testi: tam paketdə yük altında ilk import yavaşdır — 30 s limit): mətn strukturu (5 dil), hər iddianın mənbəsi, hava axını modeli (külək / küləksiz gündüz /
// gecə / kəhriz), ox işarələri, plan həndəsəsi, temperatur rəqəmi yoxdur, mübahisəli hündürlük ikisi ilə, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { BG_T } from '../../src/components/badgir/badgirText.js'
import {
  BG_SRC, BG_TYPES, BG_EXAMPLES, BG_FACTS, AB_PARTS, FLOW_SRC, FLOW_KEY_SRC, ROUTES, ROUTE_KIND, WINDS, TIMES, flowFor, chevrons, planEdges, srcList,
} from '../../src/components/badgir/badgirData.js'


const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(4))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(BG_T.az)
    for (const l of LANGS) {
      expect(shape(BG_T[l]), l).toEqual(ref)
      for (const s of strings(BG_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('növ, nümunə, anbar, fakt və axın mətnləri məlumatla uyğundur', () => {
    const keys = new Set(WINDS.flatMap(w => TIMES.flatMap(tm => [false, true].map(q => flowFor({ wind: w, time: tm, qanat: q }).key))))
    for (const l of LANGS) {
      const t = BG_T[l]
      expect(Object.keys(t.types).sort()).toEqual(BG_TYPES.map(x => x.id).sort())
      expect(Object.keys(t.examples).sort()).toEqual(BG_EXAMPLES.map(x => x.id).sort())
      expect(Object.keys(t.ab).sort()).toEqual(AB_PARTS.map(x => x.id).sort())
      expect(Object.keys(t.facts).sort()).toEqual(BG_FACTS.map(x => x.id).sort())
      expect(Object.keys(t.winds).sort()).toEqual([...WINDS].sort())
      expect(Object.keys(t.times).sort()).toEqual([...TIMES].sort())
      expect(Object.keys(t.flow).sort()).toEqual([...keys].sort())
      expect(t.typeSides(8)).toMatch(/8/)
    }
  })
  it('ərəbcədə və rusca latın sözü yoxdur; azərbaycancada â/î/û yoxdur', () => {
    for (const s of strings(BG_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(BG_T.ru)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(BG_T.az)) expect(s, s).not.toMatch(/[âîû]/)
  })
  it('temperatur rəqəmi, fiqh və dini mətn yoxdur', () => {
    const all = LANGS.flatMap(l => strings(BG_T[l])).join('\n')
    expect(all).not.toMatch(/\d\s*°|°\s*[CF]|\d+\s*(degrees|dərəcə|градус|درجة|derece)/i)
    expect(all).not.toMatch(/hadith|hədis|хадис|حديث|hadis|﴿/i)
  })
  it('kəhrizli hallar Vikipediyaya aid edilir, «mənbə lazımdır» qeydi var; hər axın halının mənbə sətri', () => {
    expect(BG_T.en.flow.qanatWind).toMatch(/^According to Wikipedia.*citation needed.*only the leeward side/)
    expect(BG_T.en.flow.qanatCalm).toMatch(/schematic combination/)
    expect(FLOW_KEY_SRC.qanatWind).toContain('wWind')
    for (const k of Object.keys(BG_T.en.flow)) expect(FLOW_KEY_SRC[k], k).toBeTruthy()
  })
  it('Dövlətabadın hündürlüyü — iki mənbənin rəqəmi birlikdə (33,35 və 33,8)', () => {
    for (const l of LANGS) {
      const n = BG_T[l].examples.dowlatabad.note
      expect(n, l).toMatch(/33[.,]35/)
      expect(n, l).toMatch(/33[.,]8/)
    }
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(BG_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set()
    for (const list of [BG_TYPES, BG_EXAMPLES, BG_FACTS, AB_PARTS, [{ id: 'flow', src: FLOW_SRC }], Object.entries(FLOW_KEY_SRC).map(([id, src]) => ({ id, src }))]) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https və etibarlı domenlər', () => {
    for (const s of Object.values(BG_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(en\.wikipedia\.org\/wiki\/|www\.iranicaonline\.org\/articles\/|whc\.unesco\.org\/)/)
      expect(s.lang).toBe('en')
    }
  })
})

describe('hava axını modeli', () => {
  it('külək soldan: sol şaxtadan içəri, sağdan çıxır; sağdan — əksinə', () => {
    expect(flowFor({ wind: 'left' }).routes).toEqual(['inL', 'outR', 'hallToCourt'])
    expect(flowFor({ wind: 'right' }).routes).toEqual(['inR', 'outL', 'hallToCourt'])
    expect(flowFor({ wind: 'left', time: 'night' }).routes).toEqual(flowFor({ wind: 'left' }).routes)
  })
  it('küləksiz gündüz: hər iki şaxtadan çıxır, həyətdən və zirzəmidən çəkilir; gecə: sərin hava həyətə enir', () => {
    expect(flowFor({ wind: 'calm', time: 'day' })).toMatchObject({ routes: ['outL', 'outR', 'courtToHall', 'baseToHall'], key: 'calmDay' })
    expect(flowFor({ wind: 'calm', time: 'night' })).toMatchObject({ routes: ['nightSink', 'courtToHall'], key: 'calmNight' })
  })
  it('kəhriz: küləyə baxan tərəf bağlı, hava kəhrizdən zirzəmiyə, qarşı şaxtadan çıxır', () => {
    expect(flowFor({ wind: 'left', qanat: true })).toEqual({ routes: ['qanat', 'baseToHall', 'outR'], faint: [], closed: 'left', key: 'qanatWind' })
    expect(flowFor({ wind: 'right', qanat: true })).toEqual({ routes: ['qanat', 'baseToHall', 'outL'], faint: [], closed: 'right', key: 'qanatWind' })
    expect(flowFor({ wind: 'calm', qanat: true }).closed).toBeNull()
    for (const w of WINDS) expect(flowFor({ wind: w, qanat: true }).routes).toContain('qanat')
    // kəhriz + küləksiz: sxematik birləşmə — kəhriz yolu yalnız solğun (mənbə miqdar vermir)
    expect(flowFor({ wind: 'calm', qanat: true })).toMatchObject({ faint: ['qanat', 'baseToHall'], key: 'qanatCalm' })
    for (const w of ['left', 'right']) expect(flowFor({ wind: w }).faint).toEqual([])
  })
  it('tanınmayan dəyər → standart; hər yolun nöqtələri və növü var', () => {
    expect(flowFor({ wind: 'x', time: 'y' })).toEqual(flowFor({}))
    for (const [id, pts] of Object.entries(ROUTES)) {
      expect(pts.length, id).toBeGreaterThanOrEqual(2)
      expect(['cool', 'warm']).toContain(ROUTE_KIND[id])
      for (const [x, y] of pts) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(560); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(340) }
    }
  })
  it('ox işarələri yol boyunca bərabər aralıqla və istiqamətlə', () => {
    const c = chevrons([[0, 0], [100, 0], [100, 100]], 25)
    expect(c.length).toBe(8)
    expect(c[0]).toMatchObject({ x: 12.5, y: 0, a: 0, i: 0 })
    expect(c[c.length - 1].a).toBe(90)
    for (let i = 1; i < c.length; i++) expect(c[i].i).toBe(i)
  })
  it('plan: bir tərəfli — 1 açıqlıq, arakəsmə yox; dörd — 4; səkkiz — 8 (səkkizbucaq)', () => {
    expect(planEdges(1)).toMatchObject({ open: 1, parts: [] })
    expect(planEdges(1).walls).toHaveLength(5)
    expect(planEdges(4)).toMatchObject({ open: 4 })
    expect(planEdges(4).parts).toHaveLength(4)
    expect(planEdges(8)).toMatchObject({ open: 8 })
    expect(planEdges(8).top).toHaveLength(8)
    // yuxarı kənar üfüqi (v0 və v1 eyni y-də)
    for (const n of [1, 4, 8]) { const [a, b] = planEdges(n).top; expect(a[1]).toBeCloseTo(b[1], 1) }
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/badgir', 'en'], ['/ar/badgir', 'ar']]) {
    it(`${lang}: külək soldan, gündüz, kəhriz bağlı, 3 növ, 4 nümunə, mənbələr`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/BadgirPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect(html).toContain('data-wind="left" data-time="day" data-qanat="off"')
      expect((html.match(/data-testid="bg-route"/g) || []).length).toBe(3)
      expect((html.match(/data-testid="bg-type"/g) || []).length).toBe(BG_TYPES.length)
      expect((html.match(/data-testid="bg-example"/g) || []).length).toBe(BG_EXAMPLES.length)
      expect(html).toContain('data-testid="bg-type-card" data-type="four"')
      expect(html).toContain('data-testid="bg-example-card" data-example="dowlatabad"')
      expect(html).toContain(BG_T[lang].flow.wind)
      expect(html).toContain(`/${lang}/charbagh`)
      expect(html).not.toContain('data-testid="bg-closed"')
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="bg-reduced"')
      for (const s of Object.values(BG_SRC)) expect(html).toContain(s.url)
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    }, 30_000)
  }
})
