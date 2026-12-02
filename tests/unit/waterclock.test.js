// /water-clock — «Su saatı»: mətn strukturu (5 dil), hər iddianın mənbəsi, saatın fizikası (sabit axın / Torriçelli),
// canlı fiqur və namaz vaxtı iddiası yoxdur, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { WC_T } from '../../src/components/waterclock/waterClockText.js'
import {
  WC_SRC, WC_PARTS, WC_OTHERS, WC_FACTS, DAYS, G, HOURS, START, TRAVEL, advance, dropAfter, minutesTo, outletDy, toNextHour,
} from '../../src/components/waterclock/waterClockModel.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : Object.values(o).flatMap(strings))

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('eyni açarlar, boş sətir yoxdur, məlumatla uyğundur', () => {
    const ref = shape(WC_T.az)
    for (const l of LANGS) {
      expect(shape(WC_T[l]), l).toEqual(ref)
      for (const s of strings(WC_T[l])) expect(s.trim().length, l).toBeGreaterThan(0)
      expect(Object.keys(WC_T[l].parts)).toEqual(WC_PARTS.map(p => p.id))
      expect(Object.keys(WC_T[l].others)).toEqual(WC_OTHERS.map(p => p.id))
      expect(Object.keys(WC_T[l].facts)).toEqual(WC_FACTS.map(p => p.id))
    }
  })
  it('ərəbcə və rusca latın sözü yoxdur', () => {
    for (const l of ['ar', 'ru']) for (const s of strings(WC_T[l])) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
  })
  it('namaz vaxtı barədə iddia yoxdur', () => {
    const all = LANGS.flatMap(l => strings(WC_T[l])).join('\n')
    expect(all).not.toMatch(/prayer|namaz|намаз|молитв|الصلاة|صلاة/i)
  })
})

describe('məzmun yoxlamasının düzəlişləri', () => {
  it('600 h. ≈ 1203–04, 602 h. = 1205–06; köhnə çevirmə yoxdur', () => {
    for (const l of LANGS) {
      expect(WC_T[l].others.jayrun.text, l).toMatch(/600.*1203–(12)?04/)
      expect(WC_T[l].facts.book, l).toMatch(/602.*1205–(12)?06/)
      expect(strings(WC_T[l]).join('\n'), l).not.toMatch(/1202/)
    }
    expect(WC_T.en.facts.servant).toContain('could have been disturbing')
    expect(WC_T.en.parts.regulator.text).toContain('simplification')
  })
})

describe('mənbələr', () => {
  it('hər iddianın mənbəsi var, hər mənbə işlədilir, URL-lər https', () => {
    const used = new Set([...WC_PARTS, ...WC_OTHERS, ...WC_FACTS].flatMap(x => { expect(x.src.length, x.id).toBeGreaterThan(0); return x.src }))
    expect([...used].sort()).toEqual(Object.keys(WC_SRC).sort())
    for (const s of Object.values(WC_SRC)) { expect(s.url).toMatch(/^https:\/\//); expect(['en', 'tr']).toContain(s.lang) }
  })
})

describe('saatın fizikası', () => {
  it('klapanla: 12 bərabər saat, gün üç uzunluqda', () => {
    for (const [day, D] of Object.entries(DAYS)) {
      const s = advance(START, D + 1, { day, valve: true })
      expect(s.d).toBe(1)
      expect(s.log).toHaveLength(HOURS)
      for (const x of s.log) expect(x.len).toBeCloseTo(D / 12, 4)
      expect(s.log[11].at).toBeCloseTo(D, 4)
    }
  })
  it('klapansız: hər saat əvvəlkindən uzun, cəmi yenə gün qədər (Torriçelli)', () => {
    const s = advance(START, 10_000, { day: 'equal', valve: false })
    expect(s.log).toHaveLength(12)
    for (let i = 1; i < 12; i++) expect(s.log[i].len).toBeGreaterThan(s.log[i - 1].len)
    expect(s.log[0].len).toBeCloseTo(720 * (1 - Math.sqrt(11 / 12)), 3)
    expect(s.log[11].at).toBeCloseTo(720, 3)
  })
  it('kiçik addımların cəmi bir böyük addıma bərabərdir; dayananda dəyişmir', () => {
    for (const valve of [true, false]) {
      let s = START
      for (let i = 0; i < 300; i++) s = advance(s, 1, { valve })
      const one = advance(START, 300, { valve })
      expect(s.d).toBeCloseTo(one.d, 6)
      expect(s.log.length).toBe(one.log.length)
    }
    expect(advance(START, 0)).toBe(START)
    const end = advance(START, 5000)
    expect(advance(end, 10)).toBe(end)
    expect(toNextHour(end)).toBe(end)
  })
  it('toNextHour düz bir saat vurur; yolda klapanı çıxarmaq olar', () => {
    let s = toNextHour(START)
    expect(s.log).toHaveLength(1)
    expect(s.d).toBeCloseTo(1 / 12, 5)
    s = toNextHour(s, { valve: false })
    expect(s.log).toHaveLength(2)
    for (let i = 0; i < 12; i++) s = toNextHour(s, { valve: i % 2 === 0, day: 'long' })
    expect(s.log).toHaveLength(12)
    expect(s.d).toBeCloseTo(1, 6)
    expect(minutesTo(0.5, 0.4, 720, true)).toBe(0)
    expect(dropAfter(0, 720, 720, false)).toBe(1)
  })
  it('həndəsə: üzgəcin yolu = diskin yarım çevrəsi = 12 qapı; qısa gündə deşik aşağıda', () => {
    expect(Math.PI * G.disc.r).toBeCloseTo(TRAVEL, 0)
    expect(G.door.w * HOURS).toBe(TRAVEL)
    expect(G.disc.y + G.disc.r).toBeCloseTo(G.track.y, 0)
    expect(G.track.x + TRAVEL).toBeLessThan(G.disc.x)
    expect(outletDy('short')).toBeGreaterThan(outletDy('equal'))
    expect(outletDy('equal')).toBeGreaterThan(outletDy('long'))
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const lang of ['en', 'ar']) {
    it(`${lang}: çən dolu, kran bağlı, 12 qapı bağlı`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/WaterClockPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [`/${lang}/water-clock`] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect(html).toContain('data-hour="0" data-open="no" data-day="equal" data-valve="on"')
      expect((html.match(/data-testid="wck-door" data-open="no"/g) || []).length).toBe(12)
      expect(html).not.toContain('data-testid="wck-strike"')
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="wck-reduced"')
      expect(html).toContain(`/${lang}/history`)
      for (const s of Object.values(WC_SRC)) expect(html).toContain(s.url)
      expect(html).not.toMatch(/<img/)
    }, 30_000)
  }
})
