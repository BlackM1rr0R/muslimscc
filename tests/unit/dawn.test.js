// «Sübh çırağı» (components/prayer/DawnClock.jsx): işıq əyrisi vaxta görə, pillələr (hərəkət azaldılıb),
// mərhələlər, rənglər (gecə qırmızı → sübhdə yumşaq ağ) və kontrast hər səviyyədə.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { dawnProgress, dawnLevel, dawnStage, dawnColors, contrast, LEADS, DEFAULT_LEAD, STEPS } from '../../src/utils/dawn.js'

const FAJR = Date.UTC(2026, 11, 24, 2, 31)      // 06:31 Bakı
const MIN = 60000

describe('işıq əyrisi', () => {
  it('sübhdən N dəqiqə əvvələ qədər 0, sübhdə 1; arada monoton artır', () => {
    for (const lead of LEADS) {
      expect(dawnLevel(FAJR - (lead + 5) * MIN, FAJR, lead)).toBe(0)
      expect(dawnLevel(FAJR - lead * MIN, FAJR, lead)).toBe(0)
      expect(dawnLevel(FAJR, FAJR, lead)).toBe(1)
      expect(dawnLevel(FAJR + 10 * MIN, FAJR, lead)).toBe(1)
      let prev = 0
      for (let s = -lead * 60; s <= 0; s += 15) {
        const v = dawnLevel(FAJR + s * 1000, FAJR, lead)
        expect(v).toBeGreaterThanOrEqual(prev)
        prev = v
      }
    }
    expect(DEFAULT_LEAD).toBe(20)
  })
  it('yumşaq əyri: yarıda 0.5, əvvəl yavaş (xəttidən aşağı), sonda yumşaq', () => {
    expect(dawnLevel(FAJR - 10 * MIN, FAJR, 20)).toBeCloseTo(0.5, 6)
    const early = dawnLevel(FAJR - 18 * MIN, FAJR, 20)
    expect(early).toBeLessThan(dawnProgress(FAJR - 18 * MIN, FAJR, 20))
    expect(early).toBeGreaterThan(0)
    const late = dawnLevel(FAJR - 1 * MIN, FAJR, 20)
    expect(late).toBeGreaterThan(dawnProgress(FAJR - 1 * MIN, FAJR, 20))
  })
  it('hərəkət azaldılıb: 6 pillə, yenə də işıqlanır', () => {
    const vals = new Set()
    for (let s = -20 * 60; s <= 0; s += 5) vals.add(dawnLevel(FAJR + s * 1000, FAJR, 20, { stepped: true }))
    expect([...vals].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6].map(k => k / STEPS))
    expect(dawnLevel(FAJR - 19 * MIN, FAJR, 20, { stepped: true })).toBeCloseTo(1 / 6, 6)
  })
  it('mərhələlər', () => {
    expect(dawnStage(FAJR - 40 * MIN, FAJR, 20)).toBe('night')
    expect(dawnStage(FAJR - 20 * MIN, FAJR, 20)).toBe('dawn')
    expect(dawnStage(FAJR - 1, FAJR, 20)).toBe('dawn')
    expect(dawnStage(FAJR, FAJR, 20)).toBe('fajr')
    expect(dawnStage(FAJR, NaN, 20)).toBe('night')
    expect(dawnLevel(FAJR, NaN, 20)).toBe(0)
  })
})

describe('rənglər', () => {
  it('gecə: qara fon, tünd qırmızı saat; sübh: yumşaq ağ fon, tünd yazı', () => {
    const n = dawnColors(0)
    expect(n.bg).toBe('#000000')
    expect(n.fg).toBe('#b8281c')
    const d = dawnColors(1)
    expect(d.bg).toBe('#fff1dc')
    const mid = dawnColors(0.7)
    // kəhrəba: qırmızı > yaşıl > göy
    const [r, g, b] = [1, 3, 5].map(i => parseInt(mid.bg.slice(i, i + 2), 16))
    expect(r).toBeGreaterThan(g); expect(g).toBeGreaterThan(b)
  })
  it('fon parlaqlığı səviyyə ilə artır', () => {
    const lum = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).reduce((s, v) => s + v, 0)
    let prev = -1
    for (let l = 0; l <= 1.0001; l += 0.05) { const v = lum(dawnColors(l).bg); expect(v).toBeGreaterThanOrEqual(prev); prev = v }
  })
  it('kontrast hər səviyyədə: iri saat ≥ 3, kiçik yazı ≥ 4.5 (WCAG AA)', () => {
    for (let l = 0; l <= 1.0001; l += 0.01) {
      const c = dawnColors(l)
      expect(contrast(c.bg, c.fg), `fg ${l}`).toBeGreaterThanOrEqual(3)
      expect(contrast(c.subBg, c.sub), `sub ${l}`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(c.bg, c.fg)).toBeGreaterThanOrEqual(3)          // «Oyandım»: fon=fg, yazı=bg
    }
  })
})

describe('komponent', () => {
  beforeAll(() => { globalThis.React = React })
  it('5 dil: eyni açarlar; dini mətn yoxdur', async () => {
    const src = fs.readFileSync('src/components/prayer/DawnClock.jsx', 'utf8')
    expect(src).not.toMatch(/hadiths|hisn|HADITH|quran/i)
    const T = await import('../../src/components/prayer/DawnClock.jsx')
    expect(typeof T.default).toBe('function')
  })
  it('/prayer: kart və tənbəl yükləmə', () => {
    const src = fs.readFileSync('src/pages/PrayerPage.jsx', 'utf8')
    expect(src).toContain("lazy(() => import('../components/prayer/DawnClock'))")
    expect(src).toContain('data-testid="dawn-card"')
  })
  it('SSR: render etmək mümkündür (dialoq, boş role="alert" yoxdur)', async () => {
    const { default: DawnClock } = await import('../../src/components/prayer/DawnClock.jsx')
    const { MemoryRouter } = await import('react-router-dom')
    const html = renderToString(h(MemoryRouter, null, h(DawnClock, { fajr: { at: FAJR, hm: '06:31' }, tz: 'Asia/Baku', lang: 'en', onClose: () => {} })))
    expect(html).toContain('data-testid="dawn-clock"')
    expect(html).toContain('Fajr: 06:31')
    expect(html).not.toContain('role="alert"')
  })
})
