// /nashtifan — «Nəştifan yel dəyirmanları»: mətn strukturu (5 dil), mənbələr, külək modeli, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { NS_T } from '../../src/components/nashtifan/nashtifanText.js'
import {
  NS_SRC, NS_PARTS, NS_FACTS, DIRS, MATS, MAX_WIND, BLADES, blade, dirAngle, drive, stateFor, turnRate,
} from '../../src/components/nashtifan/nashtifanModel.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(35))] : Object.values(o).flatMap(strings))

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('eyni açarlar, boş sətir yoxdur, məlumatla uyğundur', () => {
    const ref = shape(NS_T.az)
    for (const l of LANGS) {
      expect(shape(NS_T[l]), l).toEqual(ref)
      for (const s of strings(NS_T[l])) expect(s.trim().length, l).toBeGreaterThan(0)
      expect(Object.keys(NS_T[l].parts)).toEqual(NS_PARTS.map(p => p.id))
      expect(Object.keys(NS_T[l].facts)).toEqual(NS_FACTS.map(p => p.id))
      expect(Object.keys(NS_T[l].dirs)).toEqual(DIRS)
      expect(Object.keys(NS_T[l].mats)).toEqual(MATS)
    }
  })
  it('ərəbcə və rusca latın sözü yoxdur', () => {
    for (const l of ['ar', 'ru']) for (const s of strings(NS_T[l])) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
  })
  it('modelin verdiyi hər vəziyyətin cümləsi var', () => {
    const states = new Set()
    for (const dir of DIRS) for (const mat of MATS) for (let speed = 0; speed <= MAX_WIND; speed += 5) states.add(stateFor({ dir, speed, mat }))
    expect([...states].sort()).toEqual(Object.keys(NS_T.az.status).sort())
  })
})

describe('mənbələr', () => {
  it('hər iddianın mənbəsi var, hər mənbə işlədilir, URL-lər https', () => {
    const used = new Set([...NS_PARTS, ...NS_FACTS].flatMap(x => { expect(x.src.length, x.id).toBeGreaterThan(0); return x.src }))
    expect([...used].sort()).toEqual(Object.keys(NS_SRC).sort())
    for (const s of Object.values(NS_SRC)) { expect(s.url).toMatch(/^https:\/\//); expect(['en', 'fa']).toContain(s.lang) }
  })
})

describe('külək modeli', () => {
  it('yalnız girişə düşən külək təsir edir, kosinusla azalır, həsir azaldır', () => {
    expect(drive({ dir: 'n', speed: 40 })).toBe(40)
    expect(drive({ dir: 'ne', speed: 40 })).toBeCloseTo(40 * Math.SQRT1_2, 1)
    expect(drive({ dir: 'nw', speed: 40 })).toBe(drive({ dir: 'ne', speed: 40 }))
    for (const dir of ['e', 'se', 's', 'sw', 'w']) expect(drive({ dir, speed: 100 }), dir).toBe(0)
    expect(drive({ dir: 'n', speed: 40, mat: 'half' })).toBe(20)
    expect(drive({ dir: 'n', speed: 40, mat: 'closed' })).toBe(0)
  })
  it('vəziyyətlər və dönmə', () => {
    expect(stateFor({ dir: 'n', speed: 0 })).toBe('calm')
    expect(stateFor({ dir: 'n', speed: 5 })).toBe('weak')
    expect(stateFor({ dir: 'n', speed: 35 })).toBe('steady')
    expect(stateFor({ dir: 'n', speed: 35, mat: 'half' })).toBe('slow')
    expect(stateFor({ dir: 'n', speed: 100 })).toBe('fast')
    expect(stateFor({ dir: 's', speed: 50 })).toBe('behind')
    expect(stateFor({ dir: 'w', speed: 50 })).toBe('side')
    expect(turnRate({ dir: 'n', speed: 5 })).toBe(0)
    expect(turnRate({ dir: 'n', speed: 100 })).toBeGreaterThan(turnRate({ dir: 'n', speed: 35 }))
  })
  it('pərlər bərabər aralıqla', () => {
    expect(BLADES).toBe(8)
    expect(blade(0, 0, 50)).toEqual({ x: 50, z: 0 })
    expect(blade(0, 2, 50)).toEqual({ x: 0, z: 1 })
    expect(dirAngle('e')).toBe(90)
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const lang of ['en', 'ar']) {
    it(`${lang}: şimaldan 35 km/saat, həsir açıq`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/NashtifanPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [`/${lang}/nashtifan`] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect(html).toContain('data-state="steady" data-turning="yes"')
      expect(html).toContain(NS_T[lang].status.steady)
      expect(html).toContain(`/${lang}/badgir`)
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="nst-reduced"')
      expect(html).not.toContain('data-testid="nst-mat"')
      for (const s of Object.values(NS_SRC)) expect(html).toContain(s.url)
      expect(html).not.toMatch(/<img/)
    }, 30_000)
  }
})
