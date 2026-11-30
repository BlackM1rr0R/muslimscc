// /square-kufic — «Kvadrat kufi qurucusu»: mətn strukturu (5 dil, bütöv say ifadələri), şəbəkə məntiqi
// (rəngləmə, 4 qat dönmə, ölçü dəyişmə), hazır nümunələrin kvadrat kufi qaydaları, SVG ixracı, mənbələr, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { KF_T } from '../../src/components/squarekufic/kufiText.js'
import { KF_SRC, KF_ABOUT, KF_PLACES, srcList } from '../../src/components/squarekufic/kufiData.js'
import {
  SIZES, DEFAULT_SIZE, PRESETS, PRESET_IDS, PALETTES, PALETTE_IDS, presetSize, minSizeFor, placePreset, emptyGrid,
  countFilled, orbit, paint, rotate90, make4, isRot4, invert, resize, runs, toSVG,
} from '../../src/components/squarekufic/kufiGrid.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('mətnlər — 5 dil', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(KF_T.az)
    for (const l of LANGS) {
      expect(shape(KF_T[l]), l).toEqual(ref)
      for (const s of strings(KF_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
      expect(Object.keys(KF_T[l].presets).sort()).toEqual([...PRESET_IDS].sort())
      expect(Object.keys(KF_T[l].palettes).sort()).toEqual([...PALETTE_IDS].sort())
      expect(Object.keys(KF_T[l].about).sort()).toEqual(KF_ABOUT.map(a => a.id).sort())
      expect(Object.keys(KF_T[l].places).sort()).toEqual(KF_PLACES.map(p => p.id).sort())
      expect(KF_T[l].canvasLabel(15, KF_T[l].tiles(3))).toMatch(/15 × 15/)
      expect(KF_T[l].resized('X', 17)).toMatch(/17 × 17/)
    }
  })
  it('say ifadələri bütöv cümlədir (cəm formaları)', () => {
    expect(KF_T.en.tiles(1)).toBe('1 tile')
    expect(KF_T.en.tiles(5)).toBe('5 tiles')
    expect(KF_T.ru.tiles(1)).toBe('1 плитка')
    expect(KF_T.ru.tiles(3)).toBe('3 плитки')
    expect(KF_T.ru.tiles(11)).toBe('11 плиток')
    expect(KF_T.ru.tiles(21)).toBe('21 плитка')
    expect(KF_T.ar.tiles(2)).toBe('بلاطتان')
    expect(KF_T.ar.tiles(7)).toBe('7 بلاطات')
    expect(KF_T.ar.tiles(40)).toBe('40 بلاطة')
    for (const l of LANGS) expect(KF_T[l].tiles(0)).not.toMatch(/\d/)
  })
  it('hər dildə «sxematik bərpa» qeydi var', () => {
    expect(KF_T.az.schematic).toMatch(/sxematik bərpa/)
    expect(KF_T.en.schematic).toMatch(/schematic reconstructions/)
    expect(KF_T.ru.schematic).toMatch(/схематическая реконструкция/)
    expect(KF_T.tr.schematic).toMatch(/şematik/)
    expect(KF_T.ar.schematic).toMatch(/تخطيطية/)
  })
})

describe('şəbəkə məntiqi', () => {
  it('rəngləmə: tək xana və dörd qat dönmə orbiti', () => {
    const n = 15
    let g = paint(emptyGrid(n), n, 2, 3, 1)
    expect(countFilled(g)).toBe(1)
    g = paint(emptyGrid(n), n, 2, 3, 1, 'rot4')
    expect(countFilled(g)).toBe(4)
    for (const [r, c] of orbit(n, 2, 3)) expect(g[r * n + c]).toBe(1)
    expect(isRot4(g, n)).toBe(true)
    // mərkəz xanası — orbit tək xanadır
    expect(countFilled(paint(emptyGrid(n), n, 7, 7, 1, 'rot4'))).toBe(1)
    // dəyişiklik yoxdursa eyni obyekt qayıdır; sərhəddən kənar — toxunulmur
    expect(paint(g, n, 2, 3, 1, 'rot4')).toBe(g)
    expect(paint(g, n, -1, 3, 1)).toBe(g)
  })
  it('90° döndərmə: dörd dəfə — əvvəlki naxış; make4 simmetrik nəticə verir', () => {
    const n = 17
    const g = placePreset('muhammad', n)
    let r = g
    for (let i = 0; i < 4; i++) r = rotate90(r, n)
    expect(r).toEqual(g)
    expect(isRot4(g, n)).toBe(false)
    const m = make4(g, n)
    expect(isRot4(m, n)).toBe(true)
    expect(countFilled(m)).toBeGreaterThanOrEqual(countFilled(g))
    expect(countFilled(invert(g))).toBe(n * n - countFilled(g))
  })
  it('ölçü dəyişmə: naxış ortada qalır, say saxlanır', () => {
    const g = placePreset('allah', 15)
    const big = resize(g, 15, 21)
    expect(countFilled(big)).toBe(countFilled(g))
    expect(resize(big, 21, 15)).toEqual(g)
  })
  it('run-lar bütün kaşıları əhatə edir', () => {
    const g = placePreset('shahada', 17)
    expect(runs(g, 17).reduce((s, [, , len]) => s + len, 0)).toBe(countFilled(g))
  })
})

describe('hazır nümunələr — kvadrat kufi qaydaları', () => {
  it('ölçülər, ən kiçik şəbəkə, ortada yerləşmə', () => {
    expect(presetSize('allah')).toEqual({ w: 9, h: 9 })
    expect(presetSize('shahada')).toEqual({ w: 16, h: 12 })
    expect(minSizeFor('allah')).toBe(15)
    expect(minSizeFor('shahada')).toBe(19)
    expect(placePreset('shahada', 15)).toBeNull()
    expect(DEFAULT_SIZE).toBe(15)
    for (const id of PRESET_IDS) {
      const n = minSizeFor(id)
      expect(SIZES).toContain(n)
      const g = placePreset(id, n)
      // kənarda haşiyə: birinci və sonuncu sətir/sütun boşdur
      for (let i = 0; i < n; i++) {
        expect(g[i], id).toBe(0); expect(g[(n - 1) * n + i], id).toBe(0)
        expect(g[i * n], id).toBe(0); expect(g[i * n + n - 1], id).toBe(0)
      }
    }
  })
  it('hər sətir eyni enlidir, yalnız «#» və «.»; hər kaşı başqa kaşıya qonşudur (qırıq piksel yoxdur)', () => {
    for (const id of PRESET_IDS) {
      const rows = PRESETS[id].rows
      const w = rows[0].length
      for (const s of rows) { expect(s).toMatch(/^[#.]+$/); expect(s.length, id).toBe(w) }
      const at = (r, c) => rows[r]?.[c] === '#'
      for (let r = 0; r < rows.length; r++) for (let c = 0; c < w; c++) {
        if (!at(r, c)) continue
        expect(at(r - 1, c) || at(r + 1, c) || at(r, c - 1) || at(r, c + 1), `${id} ${r},${c}`).toBe(true)
      }
      // 2×2 dolu blok yoxdur — xətt bir xana qalınlığındadır
      for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < w - 1; c++) {
        expect(at(r, c) && at(r + 1, c) && at(r, c + 1) && at(r + 1, c + 1), `${id} blok ${r},${c}`).toBe(false)
      }
    }
  })
  it('«الله»: üç şaquli (əlif + iki lam) tam hündürlükdə; əlif ayrıdır (alt xəttə qoşulmur)', () => {
    const rows = PRESETS.allah.rows
    for (const c of [4, 6, 8]) for (const s of rows) expect(s[c]).toBe('#')
    expect(rows.at(-1)[7]).toBe('.')
    expect(PRESETS.allah.text).toBe('الله')
    expect(PRESETS.muhammad.text).toBe('محمد')
  })
})

describe('SVG ixracı', () => {
  it('müstəqil, kiçik və rəng dəstinə uyğun SVG', () => {
    const g = placePreset('allah', 15)
    const svg = toSVG(g, 15, 'cobalt', 20)
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"')).toBe(true)
    expect(svg).toContain(`fill="${PALETTES.cobalt[2]}"`)
    expect(svg).toContain(`fill="${PALETTES.cobalt[0]}"`)
    expect((svg.match(/<rect /g) || []).length).toBe(runs(g, 15).length + 2)
    expect(svg).not.toMatch(/<script|href=|on\w+=/i)
    expect(svg.length).toBeLessThan(8000)
  })
})

describe('mənbələr', () => {
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const ids = Object.keys(KF_SRC)
    const used = new Set()
    for (const it of [...KF_ABOUT, ...KF_PLACES]) {
      expect(it.src.length, it.id).toBeGreaterThan(0)
      for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
      expect(srcList(it.src)).toHaveLength(it.src.length)
    }
    expect([...used].sort()).toEqual([...ids].sort())
    for (const s of Object.values(KF_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(en\.wikipedia\.org|islamansiklopedisi\.org\.tr|www\.iranicaonline\.org|whc\.unesco\.org)\//)
      expect(['en', 'tr']).toContain(s.lang)
    }
  })
  it('məzmun rəyi: İsfahan — yalnız tağ küncləri; Yəsəvi yarımçıq; Kəlan təxminən 1515; Səmərqənd — bənnai mənbəsi', () => {
    expect(KF_PLACES.find(p => p.id === 'yasawi').years).toBe('1389')
    expect(KF_PLACES.find(p => p.id === 'bukhara').years).toBe('≈ 1515')
    expect(KF_PLACES.find(p => p.id === 'samarkand').src).toEqual(['wTimurid', 'wBannai'])
    expect(KF_PLACES.find(p => p.id === 'shah').src).toContain('wShah')
    expect(KF_T.en.places.isfahanjameh.text).not.toMatch(/Seljuk|border/i)
    expect(KF_T.tr.places.isfahanjameh.text).not.toMatch(/Selçuklu|bordür/)
    expect(KF_T.en.places.yasawi.text).toMatch(/Begun in 1389[^.]*left unfinished at his death in 1405/)
    expect(KF_T.en.places.bukhara.text).toMatch(/about 1515/)
    expect(KF_T.en.places.samarkand.text).not.toMatch(/Bibi/)
    expect(KF_T.en.places.shah.text).toMatch(/1630 \(Wikipedia, Shah Mosque\)/)
    expect(KF_T.en.about.origin).toMatch(/^Wikipedia’s articles date it differently:/)
    for (const l of LANGS) {
      expect(KF_T[l].lead).toContain('ﷺ')
      expect(KF_T[l].note.length).toBeGreaterThan(KF_T[l].schematic.length)
    }
    expect(KF_T.az.note).toContain('ayaq altına düşə biləcək yerlərdə istifadə etməyin')
    expect(KF_T.en.note).toMatch(/with respect/)
    expect(strings(KF_T.az).join(' ')).not.toMatch(/Məhəmməd/)
    expect(KF_T.az.about.term).toContain('bannāʾ')
  })
  it('TDV tarixləri mətndə: İsfahan 515/1121, Nətənz 726/1326', () => {
    expect(KF_PLACES.find(p => p.id === 'isfahanjameh').years).toBe('515/1121')
    expect(KF_PLACES.find(p => p.id === 'natanz').years).toBe('726/1326')
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/square-kufic', 'en'], ['/ar/square-kufic', 'ar']]) {
    it(`${lang}: 15 × 15, «Allah» nümunəsi, sxematik qeyd, mənbələr`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/SquareKuficPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect(html).toContain('data-testid="kf-editor" data-size="15" data-preset="allah"')
      expect(html).toContain('data-testid="kf-schematic"')
      expect((html.match(/data-testid="kf-preset"/g) || []).length).toBe(PRESET_IDS.length)
      expect((html.match(/data-testid="kf-place"/g) || []).length).toBe(0)
      expect((html.match(/data-place="/g) || []).length).toBe(KF_PLACES.length)
      expect(html).toContain(KF_T[lang].tiles(countFilled(placePreset('allah', 15))))
      expect(html).not.toContain('role="alert"')
      for (const s of Object.values(KF_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;').replace(/'/g, '&#x27;'))
      expect(html).not.toMatch(/<img/)
    })
  }
})
