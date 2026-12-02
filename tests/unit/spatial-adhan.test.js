// /spatial-adhan — plan modeli (yer, istiqamət, panner koordinatları), başqa səslərin dayanması, mətnlər, SSR.
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { SA_T } from '../../src/components/spatialadhan/spatialText.js'
import { PLAN, MINARET, EAR, STEP, START, MOVE_IDS, DIRS, PANNER, clampPos, move, distanceTo, directionOf, placeOf, relSource, pointToPlan } from '../../src/components/spatialadhan/spatialModel.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's' : Array.isArray(o) ? o.length
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))

describe('plan', () => {
  it('addım və planın sərhədi', () => {
    expect(move(START, 'up')).toEqual({ x: START.x, y: START.y - STEP })
    expect(move(START, 'left')).toEqual({ x: START.x - STEP, y: START.y })
    let p = START
    for (let i = 0; i < 100; i++) p = move(p, 'right')
    expect(p.x).toBeLessThan(PLAN.w)
    expect(clampPos({ x: -50, y: 500 }).y).toBeLessThan(PLAN.h)
  })
  it('yer: salon, həyət, çöl', () => {
    expect(placeOf({ x: 22, y: 12 })).toBe('hall')
    expect(placeOf(START)).toBe('court')
    expect(placeOf({ x: 2, y: 58 })).toBe('outside')
  })
  it('istiqamət: dinləyici qibləyə (yuxarı) baxır', () => {
    const at = (dx, dy) => directionOf({ x: MINARET.x - dx, y: MINARET.y - dy })
    expect(at(0, -10)).toBe('front')
    expect(at(10, -10)).toBe('frontRight')
    expect(at(10, 0)).toBe('right')
    expect(at(0, 10)).toBe('back')
    expect(at(-10, 0)).toBe('left')
    expect(at(-10, -10)).toBe('frontLeft')
    expect(at(0, 0)).toBe('above')
    expect(new Set(DIRS).size).toBe(8)
  })
  it('panner: sağ = +x, arxa = +z, hündürlük = +y; güc ≤ 1', () => {
    const p = { x: MINARET.x - 10, y: MINARET.y - 5 }
    expect(relSource(p)).toEqual({ x: 10, y: MINARET.height - EAR, z: 5 })
    expect(distanceTo(p)).toBeCloseTo(Math.hypot(10, 5), 9)
    expect(PANNER.panningModel).toBe('HRTF')
    const d = Math.max(PANNER.refDistance, 80)
    expect(PANNER.refDistance / (PANNER.refDistance + PANNER.rolloffFactor * (d - PANNER.refDistance))).toBeLessThanOrEqual(1)
  })
  it('ekran nöqtəsi → plan', () => {
    const rect = { left: 10, top: 20, width: PLAN.w * 10, height: PLAN.h * 10 }
    expect(pointToPlan(10 + 220, 20 + 400, rect)).toEqual({ x: 22, y: 40 })
  })
})

describe('başqa səslər', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('başlayanda Quran pleyerinə «claim» göndərilir, səssiz olmayan media dayanır; başqası başlayanda bu dayanır', async () => {
    const win = new EventTarget()
    const doc = new EventTarget()
    class HTMLMediaElement extends EventTarget {}
    const loud = { muted: false, pause: vi.fn() }, quiet = { muted: true, pause: vi.fn() }
    doc.querySelectorAll = () => [loud, quiet]
    vi.stubGlobal('window', win)
    vi.stubGlobal('document', doc)
    vi.stubGlobal('HTMLMediaElement', HTMLMediaElement)
    const { pauseOtherAudio, onOtherAudio } = await import('../../src/utils/otherAudio.js')
    const me = {}, stop = vi.fn(), seen = []
    win.addEventListener('qm-quran-audio-claim', e => seen.push(e.detail))
    const off = onOtherAudio(me, stop)
    pauseOtherAudio(me)
    expect(seen).toEqual([me])
    expect(loud.pause).toHaveBeenCalledOnce()
    expect(quiet.pause).not.toHaveBeenCalled()
    expect(stop).not.toHaveBeenCalled()
    win.dispatchEvent(new CustomEvent('qm-quran-audio-claim', { detail: {} }))
    expect(stop).toHaveBeenCalledOnce()
    off()
    win.dispatchEvent(new CustomEvent('qm-quran-audio-claim', { detail: {} }))
    expect(stop).toHaveBeenCalledOnce()
  })
  it('«claim» hadisəsinin adı QuranPlayer ilə eynidir', async () => {
    const fs = await import('node:fs')
    expect(fs.readFileSync('src/components/QuranPlayer.jsx', 'utf8')).toContain("const CLAIM_EVENT = 'qm-quran-audio-claim'")
  })
})

describe('mətnlər və SSR', () => {
  beforeAll(() => { globalThis.React = React })
  it('5 dil: eyni açarlar; model sadələşdirilmiş adlanır', () => {
    for (const l of LANGS) {
      expect(shape(SA_T[l]), l).toEqual(shape(SA_T.az))
      expect(Object.keys(SA_T[l].dirs).sort()).toEqual([...DIRS, 'above'].sort())
      expect(Object.keys(SA_T[l].move).sort()).toEqual([...MOVE_IDS].sort())
    }
    expect(SA_T.en.adhanNote).toBe('The adhan is the call to prayer. There is no music on this page — only the site’s adhan recording.')
    expect(SA_T.en.modelTitle).toBe('This is a simplified model')
    expect(SA_T.en.readout('Courtyard', 'ahead', 12)).toBe('Courtyard. The minaret is ahead, about 12 m away.')
  })
  it('SSR: sakit vəziyyət, başlanğıc yer', async () => {
    const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
    const { default: Page } = await import('../../src/pages/SpatialAdhanPage.jsx')
    const html = renderToString(h(MemoryRouter, { initialEntries: ['/en/spatial-adhan'] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
    expect(html).toContain('data-state="idle" data-place="court"')
    expect(html).toContain('href="/en/adhan-reach"')
    expect(html).toContain('href="/en/dome-acoustics"')
    expect(html).not.toContain('role="alert"')
  })
})
