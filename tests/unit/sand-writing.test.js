// /sand-writing — silinmə və külək hesabı, izin çəkilişi, hörmət cümləsi /square-kufic ilə eyni, SSR.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { SW_T } from '../../src/components/sandwriting/sandText.js'
import { KF_T } from '../../src/components/squarekufic/kufiText.js'
import { ASPECT, WIDTHS, FADE_HOLD_MS, FADE_MS, clampPoint, fadeAlpha, strokeAlpha, freeze, thaw, windFrame, paintStroke } from '../../src/components/sandwriting/sandModel.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'string' ? 's' : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))

describe('hesab', () => {
  it('yavaş silinmə: əvvəl toxunulmaz, sonra sıfıra qədər azalır', () => {
    expect(fadeAlpha(0)).toBe(1)
    expect(fadeAlpha(FADE_HOLD_MS)).toBe(1)
    expect(fadeAlpha(FADE_HOLD_MS + FADE_MS / 2)).toBeCloseTo(0.5, 9)
    expect(fadeAlpha(FADE_HOLD_MS + FADE_MS)).toBe(0)
  })
  it('söndürüləndə yarıya qədər solmuş iz olduğu kimi qalır, açılanda oradan davam edir', () => {
    const st = { at: 0 }
    const half = FADE_HOLD_MS + FADE_MS / 2
    freeze(st, half)
    expect(strokeAlpha(st, half + 60_000, false)).toBeCloseTo(0.5, 9)
    thaw(st, 100_000)
    expect(strokeAlpha(st, 100_000, true)).toBeCloseTo(0.5, 9)
    expect(strokeAlpha(st, 100_000 + FADE_MS / 4, true)).toBeCloseTo(0.25, 9)
    const fresh = { at: 0 }
    expect(strokeAlpha(fresh, 1e6, false)).toBe(1)
    thaw(fresh, 1e6)
    expect(fresh.at).toBe(1e6)
    freeze(fresh, 1e6 + half, true)
    expect(fresh.alpha).toBe(1)
  })
  it('külək: başda tam görünür, sonda yoxdur', () => {
    expect(windFrame(0)).toEqual({ alpha: 1, shift: 0 })
    expect(windFrame(1).alpha).toBe(0)
    expect(windFrame(0.5).alpha).toBeGreaterThan(windFrame(0.8).alpha)
  })
  it('nöqtə vərəqin içində qalır', () => {
    expect(clampPoint({ x: -1, y: 9, w: 2 })).toEqual({ x: 0.01, y: ASPECT - 0.01, w: 2 })
  })
  it('iz üç qatdır (kənar, şırım, kölgə); tək nöqtə də çəkilir', () => {
    const calls = []
    const ctx = { beginPath() {}, moveTo: (...a) => calls.push(['m', ...a]), lineTo: (...a) => calls.push(['l', ...a]), stroke: () => calls.push(['s', ctx.lineWidth]) }
    paintStroke(ctx, { w: 0.03, pts: [{ x: 0.5, y: 0.5 }] }, 100)
    const widths = calls.filter(c => c[0] === 's').map(c => c[1])
    expect(widths).toHaveLength(3)
    expect(widths[0]).toBeGreaterThan(widths[1])
    expect(widths[1]).toBeGreaterThan(widths[2])
    expect(calls.filter(c => c[0] === 'l')).toHaveLength(3)
  })
})

describe('mətnlər', () => {
  it('5 dil: eyni açarlar; hörmət cümləsi /square-kufic qeydinin sonuncu cümləsidir', () => {
    for (const l of LANGS) {
      expect(shape(SW_T[l]), l).toEqual(shape(SW_T.az))
      expect(KF_T[l].note.endsWith(SW_T[l].respect), l).toBe(true)
      expect(Object.keys(SW_T[l].widths).sort()).toEqual(WIDTHS.map(w => w.id).sort())
    }
  })
  it('heç nə saxlanmır və göndərilmir', () => {
    const src = fs.readFileSync('src/components/sandwriting/SandCanvas.jsx', 'utf8')
    expect(src).not.toMatch(/localStorage|sessionStorage|indexedDB|fetch\(|sendBeacon|XMLHttpRequest/)
  })
})

describe('SSR', () => {
  beforeAll(() => { globalThis.React = React })
  it('boş qum, yavaş silinmə söndürülüb', async () => {
    const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
    const { default: Page } = await import('../../src/pages/SandWritingPage.jsx')
    const html = renderToString(h(MemoryRouter, { initialEntries: ['/en/sand-writing'] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
    expect(html).toContain('data-strokes="0" data-auto="false"')
    expect(html).toContain('do not use them where they could end up underfoot.')
    // Hörmət cümləsi kətanın yanındadır (düymələrdən əvvəl)
    expect(html.indexOf('data-testid="sw-respect"')).toBeGreaterThan(html.indexOf('data-testid="sw-canvas"'))
    expect(html.indexOf('data-testid="sw-respect"')).toBeLessThan(html.indexOf('data-testid="sw-wind"'))
    expect(html).not.toContain('role="alert"')
  })
})
