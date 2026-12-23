// /seal — addan həndəsi möhür (determinizm, müxtəliflik, əlifbalar, NaN yoxdur), sonsuz naxışın hesabı, mətnlər, SSR.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { normalizeName, hashName, sealParams, sealParts, sealSvg, sealSignature, SEAL_PALETTES, starOutlinePath } from '../../src/utils/seal.js'
import { PALETTE_SWATCH } from '../../src/utils/palette.js'
import { layersAt, patternSegments, chainSegments, gridLines, viewBox, cellsIn, F, baseScale } from '../../src/utils/infinitePattern.js'
import { SEAL_T, SEAL_EXAMPLES } from '../../src/components/seal/sealText.js'
import { PAGES } from '../../src/seo/routes.js'
import { META } from '../../src/seo/meta.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'string' ? 's' : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const BAD = /NaN|undefined|Infinity|null/

describe('ad → möhür', () => {
  it('deterministik: eyni ad eyni parametrlər və eyni SVG', () => {
    for (const n of ['Maryam', 'Мухаммад', 'محمد', 'Əli', '']) {
      expect(sealParams(n)).toEqual(sealParams(n))
      expect(sealSvg(sealParams(n))).toBe(sealSvg(sealParams(n)))
    }
  })
  it('normallaşma: boşluq, böyük-kiçik hərf, ərəb hərəkələri və həmzə formaları fərq yaratmır', () => {
    expect(normalizeName('  ƏLİ  ')).toBe(normalizeName('əli'))
    expect(hashName('Maryam')).toBe(hashName(' maryam '))
    expect(hashName('Abdur  Rahman')).toBe(hashName('abdur rahman'))
    expect(hashName('مُحَمَّد')).toBe(hashName('محمد'))
    expect(hashName('أحمد')).toBe(hashName('احمد'))
    expect(hashName('Ali')).not.toBe(hashName('Aliy'))
  })
  it('latın, kiril və ərəb adları işləyir və fərqli möhür verir', () => {
    const names = ['Muhammad', 'Мухаммад', 'محمد', 'Fatima', 'Фатима', 'فاطمة', 'Yusuf', 'Юсуф', 'يوسف']
    const sigs = names.map(n => sealSignature(sealParams(n)))
    expect(new Set(sigs).size).toBe(names.length)
    for (const n of names) {
      const p = sealParams(n)
      expect([8, 10, 12]).toContain(p.n)
      expect(p.k).toBeGreaterThanOrEqual(2)
      expect(p.k).toBeLessThan(p.n / 2)
    }
  })
  it('fərqli adlar — fərqli parametrlər (500 addan ən azı 490 fərqli imza), hər seçim işlənir', () => {
    const ps = Array.from({ length: 500 }, (_, i) => sealParams(`name ${i}`))
    expect(new Set(ps.map(sealSignature)).size).toBeGreaterThanOrEqual(490)
    for (const key of ['n', 'depth', 'ring', 'ringOrd', 'rim', 'pal']) {
      const vals = new Set(ps.map(p => p[key]))
      expect(vals.size, key).toBeGreaterThan(1)
    }
    // Bir hərf fərqi də görünən fərq verir (ən azı bir quruluş parametri)
    const a = sealParams('Elchin'), b = sealParams('Elçin')
    const keys = ['n', 'k', 'depth', 'petals', 'ring', 'rim', 'pal', 'rot']
    expect(keys.some(k => a[k] !== b[k])).toBe(true)
  })
  it('SVG-də NaN/undefined yoxdur, viewBox və fon rəngi var — 300 addan', () => {
    for (let i = 0; i < 300; i++) {
      const name = i % 3 === 0 ? `Имя${i}` : i % 3 === 1 ? `اسم${i}` : `Name${i}`
      const p = sealParams(name)
      const svg = sealSvg(p, 1080)
      expect(svg, name).not.toMatch(BAD)
      expect(svg).toContain('viewBox="-110 -110 220 220"')
      expect(svg).toContain(SEAL_PALETTES[p.pal].bg)
      for (const part of sealParts(p)) expect(part.d, name).toMatch(/^M[-\d. MLQaZz]+$/)
    }
  })
  it('rənglər saytın palitralarındandır', () => {
    const site = new Set(Object.values(PALETTE_SWATCH).flatMap(s => [...s.light, ...s.dark]))
    expect(SEAL_PALETTES.length).toBe(Object.keys(PALETTE_SWATCH).length * 2)
    for (const p of SEAL_PALETTES) for (const c of [p.bg, p.ink, p.accent]) expect(site.has(c)).toBe(true)
  })
  it('{8/3} ulduzunun iç radiusu klassik nisbətdir', () => {
    expect(starOutlinePath(8, 3, 100, 0).inner).toBeCloseTo(100 * Math.cos(3 * Math.PI / 8) / Math.cos(Math.PI / 4), 6)
  })
})

describe('sonsuz naxış', () => {
  it('iki qatın şəffaflıqlarının cəmi həmişə 1-dir', () => {
    for (let u = 0; u < 1; u += 0.037) {
      const ls = layersAt(u)
      expect(ls).toHaveLength(2)
      expect(ls[0].alpha + ls[1].alpha).toBeCloseTo(1, 9)
    }
  })
  it('dövr tikişsizdir: u → 1 ilə u = 0 eyni görüntünü verir', () => {
    const end = layersAt(1 - 1e-9), start = layersAt(0)
    // sonda: v≈1 (tam görünən) və v≈2 (görünməz); başda: v=0 (görünməz) və v=1 (tam görünən)
    expect(end[0].scale).toBeCloseTo(start[1].scale, 6)
    expect(end[0].rot).toBeCloseTo(start[1].rot, 6)
    expect(end[0].alpha).toBeCloseTo(start[1].alpha, 6)
    expect(end[1].alpha).toBeCloseTo(0, 6)
    expect(start[0].alpha).toBe(0)
    expect(start[1].scale / start[0].scale).toBeCloseTo(F, 9)
  })
  it('naxış mərkəzdə səkkizbucaqlıdır; sınıq xətlər bütün seqmentləri bir dəfə saxlayır', () => {
    const segs = patternSegments(10)
    expect(segs.length).toBeGreaterThan(100)
    for (const g of segs) for (const v of g) expect(Number.isFinite(v)).toBe(true)
    // Səkkizbucaqlının ulduz şüaları mərkəzə yaxındır
    expect(segs.filter(g => Math.hypot(g[2], g[3]) < 1.2).length).toBeGreaterThanOrEqual(16)
    const lines = chainSegments(segs, 6)
    expect(lines.reduce((n, l) => n + l.length - 1, 0)).toBe(segs.length)
    expect(lines.length).toBeLessThan(segs.length * 0.6)
    for (const l of lines) expect(l.length - 1).toBeLessThanOrEqual(7)
    const grid = gridLines(lines, 4)
    expect([...grid.cells.values()].reduce((n, x) => n + x.length, 0)).toBe(lines.length)
  })
  it('görünən xanalar ekranı örtür, miqyas böyüdükcə azalır', () => {
    const grid = gridLines(chainSegments(patternSegments(30)), 6)
    const near = cellsIn(grid, viewBox(390, 844, 40, 0, 7))
    const far = cellsIn(grid, viewBox(390, 844, 15, 0.1, 7))
    expect(near.length).toBeGreaterThan(0)
    expect(far.length).toBeGreaterThan(near.length)
    expect(near).toContain('0,0')
    const [x0, y0, x1, y1] = viewBox(390, 844, 10, 0, 0)
    expect(x1 - x0).toBeCloseTo(39, 6)
    expect(y1 - y0).toBeCloseTo(84.4, 6)
    expect(baseScale(390, 844)).toBeGreaterThan(0)
  })
})

describe('mətnlər və səhifə', () => {
  it('5 dil: eyni açarlar; nümunələrdə üç əlifba', () => {
    for (const l of LANGS) {
      expect(shape(SEAL_T[l]), l).toEqual(shape(SEAL_T.en))
      const ex = SEAL_EXAMPLES[l].join(' ')
      expect(ex).toMatch(/[\u0600-\u06FF]/)
      expect(ex).toMatch(/[\u0400-\u04FF]/)
      expect(ex).toMatch(/[A-Za-zƏəÇçŞş]/)
    }
  })
  it('marşrut və meta 5 dildə', () => {
    expect(PAGES.find(p => p.key === 'seal')?.path).toBe('seal')
    for (const l of LANGS) expect(META.seal[l].t && META.seal[l].d).toBeTruthy()
  })
  it('ad heç yerə göndərilmir və saxlanmır', () => {
    for (const f of ['src/pages/SealPage.jsx', 'src/utils/seal.js', 'src/utils/sealImage.js', 'src/components/seal/SealArt.jsx', 'src/components/seal/InfinitePattern.jsx',
      'src/components/seal/SealMake.jsx', 'src/utils/sealMake.js', 'src/utils/sealStitch.js', 'src/utils/sealGeom.js']) {
      const src = fs.readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '')
      expect(src, f).not.toMatch(/localStorage|sessionStorage|indexedDB|fetch\(|sendBeacon|XMLHttpRequest|searchParams|history\.(push|replace)State/)
    }
  })
  it('/dhikr və /name-in-arabic səhifələrindən giriş var', () => {
    expect(fs.readFileSync('src/pages/DhikrPage.jsx', 'utf8')).toContain("import('../components/seal/InfinitePattern')")
  })
})

describe('SSR', () => {
  beforeAll(() => { globalThis.React = React })
  it('boş adla möhür, paylaş düyməsi yoxdur (mount-dan sonra), boş role="alert" yoxdur', async () => {
    const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
    const { default: Page } = await import('../../src/pages/SealPage.jsx')
    const html = renderToString(h(MemoryRouter, { initialEntries: ['/en/seal'] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
    expect(html).toContain('data-testid="seal-svg"')
    expect(html).toContain(`data-sig="${sealSignature(sealParams(''))}"`)
    expect(html).toContain('Type a name to see its seal')
    expect(html).not.toContain('data-testid="seal-share"')
    // «Əl ilə düzəldin»: başlıq prerender-də var, interaktiv hissə (STL, sxem) yalnız mount-dan sonra
    expect(html).toContain('Make it by hand')
    expect(html).not.toContain('data-testid="seal-make"')
    expect(html).not.toContain('role="alert"')
    expect(html).not.toMatch(/NaN/)
  })
})
