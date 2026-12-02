// /mostar-bridge — «Mostar körpüsü»: mətn strukturu (5 dil), mənbələr, qurma qaydaları, tağın həndəsəsi və statikası,
// dağıdılma barədə bir neytral cümlə, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { MB_T } from '../../src/components/mostar/mostarText.js'
import {
  MB_SRC, MB_HOW, MB_HISTORY, MB_FACTS, ALPHA, C, COUNT, IDS, N_SIDE, R, RISE_M, SPAN_M, SPRING_Y, START,
  anglesOf, at, bedSlope, changed, forceArrows, nextStep, place, standing, staysAlone, stonePath, thrust, toggleCentering,
} from '../../src/components/mostar/mostarModel.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(3))] : Object.values(o).flatMap(strings))
const build = (ids, s = START) => ids.reduce((x, id) => place(x, id), s)
const ORDER = Array.from({ length: N_SIDE }, (_, i) => [`L${i + 1}`, `R${i + 1}`]).flat()

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('eyni açarlar, boş sətir yoxdur, məlumatla uyğundur', () => {
    const ref = shape(MB_T.az)
    for (const l of LANGS) {
      expect(shape(MB_T[l]), l).toEqual(ref)
      for (const s of strings(MB_T[l])) expect(s.trim().length, l).toBeGreaterThan(0)
      expect(Object.keys(MB_T[l].hows)).toEqual(MB_HOW.map(x => x.id))
      expect(Object.keys(MB_T[l].history)).toEqual(MB_HISTORY.map(x => x.id))
      expect(Object.keys(MB_T[l].facts)).toEqual(MB_FACTS.map(x => x.id))
    }
  })
  it('ərəbcə və rusca latın sözü yoxdur', () => {
    for (const l of ['ar', 'ru']) for (const s of strings(MB_T[l])) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
  })
  it('dağıdılma: bir neytral cümlə, tərəflərin adı yoxdur', () => {
    for (const l of LANGS) {
      const all = strings(MB_T[l]).join('\n')
      expect(all, l).not.toMatch(/Croat|Serb|Bosniak|Xorvat|Serb|Hırvat|Sırp|Хорват|Серб|كروات|صرب/i)
      expect(MB_T[l].history.y1993.split(/[.!؟]\s/).length, l).toBe(1)
    }
  })
})

describe('məzmun yoxlamasının düzəlişləri', () => {
  it('1566 — üstün rəy; memar «sübut olunub» deyil', () => {
    expect(MB_T.en.history.y1566).toContain('prevailing view is 974 AH (1566–67)')
    expect(MB_T.en.facts.architect).toContain('is clear from')
    for (const l of LANGS) expect(MB_T[l].facts.architect, l).not.toMatch(/proved|sübut|доказан|ispat|ثبت/)
  })
})

describe('mənbələr', () => {
  it('hər iddianın mənbəsi var, hər mənbə işlədilir, URL-lər https', () => {
    const used = new Set([...MB_HOW, ...MB_HISTORY, ...MB_FACTS].flatMap(x => { expect(x.src.length, x.id).toBeGreaterThan(0); return x.src }))
    expect([...used].sort()).toEqual(Object.keys(MB_SRC).sort())
    for (const s of Object.values(MB_SRC)) { expect(s.url).toMatch(/^https:\/\//); expect(['en', 'tr', 'bs']).toContain(s.lang) }
  })
})

describe('həndəsə', () => {
  it('aşırım və qalxma TDV ölçüləri ilə uyğundur; 15 daş simmetrik', () => {
    const [x0] = at(-ALPHA, R), [x1] = at(ALPHA, R)
    const px = (x1 - x0) / SPAN_M
    expect((SPRING_Y - (C.y - R)) / px).toBeCloseTo(RISE_M, 1)
    expect(IDS).toHaveLength(COUNT)
    expect(new Set(IDS).size).toBe(COUNT)
    expect(anglesOf('K')[0]).toBeCloseTo(-anglesOf('K')[1], 9)
    expect(anglesOf('L3')[0]).toBeCloseTo(-anglesOf('R3')[1], 9)
    for (const id of IDS) expect(stonePath(id)).not.toMatch(/NaN/)
  })
  it('yataq aşağıdan yuxarı dikləşir; yalnız ən aşağıdakılar qəlibsiz qalır', () => {
    for (let n = 2; n <= N_SIDE; n++) expect(bedSlope(`L${n}`)).toBeGreaterThan(bedSlope(`L${n - 1}`))
    expect(IDS.filter(staysAlone)).toEqual(['L1', 'L2', 'R2', 'R1'])
  })
})

describe('qurma qaydaları', () => {
  it('düzgün sıra → açar daş → qəlib çıxır → tağ dayanır', () => {
    let s = build(ORDER)
    expect(s.event).toBe('readyKey')
    s = place(s, 'K')
    expect(s.event).toBe('keystone')
    s = toggleCentering(s)
    expect(s.event).toBe('stands')
    expect(standing(s)).toBe(true)
    expect(place(s, 'L1').event).toBe('done')
    expect(nextStep(s)).toBeNull()
  })
  it('bir sahil tam, sonra o biri — bu da olar', () => {
    const s = build([...ORDER.filter(x => x[0] === 'L'), ...ORDER.filter(x => x[0] === 'R'), 'K'])
    expect(s.stones).toHaveLength(COUNT)
  })
  it('səhv sıra: daş sürüşür, düzülənlər qalır; açar daş tez — düşür', () => {
    const a = build(['L1', 'R1'])
    const b = place(a, 'L3')
    expect(b).toMatchObject({ event: 'slid', fallen: ['L3'], stones: ['L1', 'R1'] })
    expect(changed(a, b)).toBe(false)
    expect(place(a, 'K')).toMatchObject({ event: 'keyEarly', fallen: ['K'], stones: ['L1', 'R1'] })
    expect(place(a, 'L1').event).toBe('already')
    expect(place(a, 'X')).toBe(a)
  })
  it('qəlib tez çıxarılır: yarımçıq tağ düşür, aşağıdakılar qalır; qəlibsiz daş qoyulmur', () => {
    const s = build(ORDER.slice(0, 10))
    const f = toggleCentering(s)
    expect(f.event).toBe('collapse')
    expect(f.stones.sort()).toEqual(['L1', 'L2', 'R1', 'R2'])
    expect(f.fallen).toHaveLength(6)
    expect(place(f, 'L3').event).toBe('noCentering')
    expect(nextStep(f)).toBe('centering')
    const b = toggleCentering(f)
    expect(b).toMatchObject({ event: 'centeringBack', centering: true })
    expect(place(b, 'L3').event).toBe('placed')
    // açar daşsız 14 daş da dayanmır
    expect(toggleCentering(build(ORDER)).event).toBe('collapse')
    expect(toggleCentering(START).event).toBe('tooEarly')
  })
  it('növbəti addım həmişə düzgün nəticəyə aparır', () => {
    let s = START
    for (let i = 0; i < 40 && nextStep(s); i++) { const n = nextStep(s); s = n === 'centering' ? toggleCentering(s) : place(s, n) }
    expect(standing(s)).toBe(true)
  })
})

describe('statika', () => {
  it('itələmə: H müsbət, şaquli reaksiya yarım tağın çəkisi, oxlar simmetrik və aşağı-kənara', () => {
    const { H, W, angle } = thrust()
    expect(W).toBe(COUNT / 2)
    expect(H).toBeGreaterThan(1)
    expect(H).toBeLessThan(W)
    expect(Math.tan(angle)).toBeCloseTo(W / H, 2)
    const { left, right, line } = forceArrows()
    expect(left[2]).toBeLessThan(left[0])
    expect(left[3]).toBeGreaterThan(left[1])
    expect(left[0] + right[0]).toBeCloseTo(2 * C.x, 0)
    expect(line).toHaveLength(4)
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const lang of ['en', 'ar']) {
    it(`${lang}: qəlib yerindədir, daş yoxdur`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/MostarBridgePage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [`/${lang}/mostar-bridge`] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect(html).toContain('data-count="0" data-centering="on" data-standing="no" data-event="start"')
      expect((html.match(/data-testid="mbr-stone"/g) || []).length).toBe(COUNT)
      expect(html).toContain(MB_T[lang].event.start)
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="mbr-reduced"')
      for (const s of Object.values(MB_SRC)) expect(html).toContain(s.url)
      expect(html).not.toMatch(/<img/)
    }, 30_000)
  }
})
