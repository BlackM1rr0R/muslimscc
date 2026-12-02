// /hourglass — qumun payı, qalan vaxt, telefonun çevrilməsi, mətnlər, SSR = vaxtdan asılı olmayan ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { HG_T } from '../../src/components/hourglass/hourglassText.js'
import { remainingShare, splitLeft, topLevel, bottomLevel, flipFromBeta } from '../../src/components/hourglass/hourglassModel.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's' : Array.isArray(o) ? o.length
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))

describe('hesab', () => {
  it('pay: əvvəlki azanda 1, növbətidə 0, sərhəddən kənara çıxmır', () => {
    expect(remainingShare(0, 100, 0)).toBe(1)
    expect(remainingShare(75, 100, 0)).toBe(0.25)
    expect(remainingShare(150, 100, 0)).toBe(0)
    expect(remainingShare(-50, 100, 0)).toBe(1)
    expect(remainingShare(50, 100, null)).toBe(null)
    expect(remainingShare(50, 100, 100)).toBe(null)
  })
  it('qalan vaxt yuxarı yuvarlaqlanır', () => {
    expect(splitLeft(60 * 60000)).toEqual({ h: 1, m: 0 })
    expect(splitLeft(59 * 60000 + 1)).toEqual({ h: 1, m: 0 })
    expect(splitLeft(1)).toEqual({ h: 0, m: 1 })
    expect(splitLeft(-5)).toEqual({ h: 0, m: 0 })
  })
  it('qumun həcmi saxlanır: yuxarı konus + aşağı konus = 1', () => {
    for (const s of [0, 0.1, 0.5, 0.9, 1]) {
      const top = topLevel(s) ** 3
      const bottom = 1 - (1 - bottomLevel(s)) ** 3
      expect(top + bottom).toBeCloseTo(1, 9)
    }
    expect(topLevel(1)).toBe(1)
    expect(bottomLevel(1)).toBe(0)
  })
  it('telefonun çevrilməsi: histerezis, dönmüş ekran, üfüqi vəziyyət', () => {
    expect(flipFromBeta(80, false)).toBe(false)
    expect(flipFromBeta(-80, false)).toBe(true)
    expect(flipFromBeta(0, true)).toBe(true)
    expect(flipFromBeta(0, false)).toBe(false)
    expect(flipFromBeta(60, true)).toBe(false)
    expect(flipFromBeta(-80, false, 180)).toBe(false)
    expect(flipFromBeta(-80, false, 90)).toBe(false)
    expect(flipFromBeta(null, true)).toBe(true)
  })
})

describe('mətnlər və SSR', () => {
  beforeAll(() => { globalThis.React = React })
  it('5 dil: eyni açarlar, qalan vaxt bütöv ifadədir', () => {
    for (const l of LANGS) expect(shape(HG_T[l]), l).toEqual(shape(HG_T.az))
    expect(HG_T.en.leftH(2, 5)).toBe('2 h 5 min left')
    expect(HG_T.en.leftM(1)).toBe('1 min left')
    expect(HG_T.az.leftM(7)).toBe('7 dəq qalıb')
  })
  it('SSR: vaxt və şəhər yoxdur, «yüklənir»', async () => {
    const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
    const { default: Page } = await import('../../src/pages/HourglassPage.jsx')
    const html = renderToString(h(MemoryRouter, { initialEntries: ['/en/hourglass'] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
    expect(html).toContain('data-testid="hgl-loading"')
    expect(html).toContain('data-share=""')
    expect(html).toContain('data-tilt="off"')
    expect(html).not.toMatch(/\d{1,2}:\d{2}/)
    expect(html).not.toContain('role="alert"')
  })
})
