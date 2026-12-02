// /ulugh-beg-observatory, /silk-road, /makkah-then-now, /earthen-mosques: mətn strukturu (5 dil), mənbələr,
// qövsün riyaziyyatı, xəritə süzgəci, foto lisenziyası və ölçüsü, divarın vəziyyəti, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { UB_T } from '../../src/components/ulughbeg/ulughText.js'
import * as UB from '../../src/components/ulughbeg/ulughData.js'
import { sunForDay } from '../../src/components/astrolabe/astroMath.js'
import { SR_T } from '../../src/components/silkroad/silkText.js'
import * as SR from '../../src/components/silkroad/silkData.js'
import { MAP, proj, smoothPath } from '../../src/components/silkroad/silkGeo.js'
import { SILK_LAND } from '../../src/components/silkroad/silkMap.gen.js'
import { IBN_BATTUTA_STOPS } from '../../src/data/ibnBattuta.js'
import { MTN_T } from '../../src/components/makkahthennow/mtnText.js'
import * as MTN from '../../src/components/makkahthennow/mtnData.js'
import { EM_T } from '../../src/components/earthenmosques/earthText.js'
import * as EM from '../../src/components/earthenmosques/earthData.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const ALL = { UB_T, SR_T, MTN_T, EM_T }
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o('3', '4'))] : Object.values(o).flatMap(strings))

describe('mətnlər — 5 dil, eyni quruluş', () => {
  for (const [name, T] of Object.entries(ALL)) {
    it(`${name}: eyni açarlar, boş sətir yoxdur, ərəb/rus mətnində latın sözü yoxdur`, () => {
      const ref = shape(T.az)
      for (const l of LANGS) {
        expect(shape(T[l]), l).toEqual(ref)
        for (const s of strings(T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
      }
      for (const s of strings(T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
      for (const s of strings(T.ru)) expect(s.replace(/(^|[ (–])[IVXLC]+(?=[ ,.–)]|$)/g, ' '), s).not.toMatch(/[A-Za-z]{2,}/)
    })
  }
  it('neytral: ayə/hədis mətni, müqəddəs-qəbir və münaqişə qrup adı yoxdur; münaqişə bir cümlədir', () => {
    const all = Object.values(ALL).flatMap(T => LANGS.flatMap(l => strings(T[l]))).join('\n')
    expect(all).not.toMatch(/﴿|Ansar Dine|jihad|Xinjiang|Uyghur|al-Qaeda/i)
    expect((strings(EM_T.en).join(' ').match(/were broken in 2012/g) || []).length).toBe(1)
  })
})

describe('mənbələr — hər istinad mövcuddur, hər mənbə işlədilir', () => {
  const CASES = [
    ['ulughbeg', UB.UB_SRC, [UB.UB_ARC_FACTS, UB.UB_ZIJ_FACTS, UB.UB_HISTORY], { arcFacts: UB.UB_ARC_FACTS, zij: UB.UB_ZIJ_FACTS, hist: UB.UB_HISTORY }, UB_T],
    ['silkroad', SR.SR_SRC, [SR.SR_PLACES, SR.SR_ROUTES, SR.SR_FACTS], { places: SR.SR_PLACES, routes: SR.SR_ROUTES, facts: SR.SR_FACTS }, SR_T],
    ['makkah', MTN.MTN_SRC, [MTN.MTN_MARKS, MTN.MTN_CHANGES, MTN.MTN_PHOTO_FACTS], { marks: MTN.MTN_MARKS, changes: MTN.MTN_CHANGES, photos: MTN.MTN_PHOTO_FACTS }, MTN_T],
    ['earthen', EM.EM_SRC, [EM.EM_STEPS, EM.EM_YEAR, EM.EM_HEAT, EM.EM_MOSQUES, EM.EM_FACTS], { mosques: EM.EM_MOSQUES, facts: EM.EM_FACTS }, EM_T],
  ]
  for (const [name, SRC, lists, keyed, T] of CASES) {
    it(name, () => {
      const used = new Set()
      for (const it of lists.flat()) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(Object.keys(SRC), `${it.id} → ${s}`).toContain(s); used.add(s) }
      }
      expect([...used].sort()).toEqual(Object.keys(SRC).sort())
      for (const s of Object.values(SRC)) expect(s.url).toMatch(/^https:\/\//)
      for (const [k, list] of Object.entries(keyed)) expect(Object.keys(T.en[k]).sort(), k).toEqual(list.map(x => x.id).sort())
    })
  }
})

describe('Uluğbəy — meridian qövsü', () => {
  it('günorta hündürlüyü = 90 − φ + δ; hədlər gündönümlərindədir', () => {
    for (const d of [1, 79, 120, 172, 265, 355]) expect(UB.noonOf(d).alt).toBeCloseTo(90 - UB.UB_LAT + sunForDay(d).dec, 6)
    expect(UB.DAY_MAX).toBe(172)
    expect(UB.DAY_MIN).toBe(355)
    expect(UB.OBLIQUITY).toBeCloseTo(23.44, 1)
    expect(UB.LAT_FROM_READINGS).toBeCloseTo(UB.UB_LAT, 1)
  })
  it('hündürlük → iki gün; gündönümündə bir gün', () => {
    expect(UB.daysFor(UB.noonOf(120).alt)).toEqual({ up: 120, down: 224 })
    const p = UB.daysFor(UB.noonOf(79).alt)
    expect(p.up).toBe(79)
    expect(p.down).toBe(265)
    const s = UB.daysFor(UB.ALT_MAX)
    expect(s).toEqual({ up: 172, down: 172 })
    for (let d = 1; d <= 365; d += 7) {
      const q = UB.daysFor(UB.noonOf(d).alt)
      expect(Math.min(Math.abs(q.up - d), Math.abs(q.down - d)), d).toBeLessThanOrEqual(1)
    }
  })
  it('1° ≈ 70 sm (R = 40 m); bərabərlikdə sürüşmə ~28 sm, gündönümündə ~0; istiqamət', () => {
    expect(UB.M_PER_DEG).toBeCloseTo(0.698, 3)
    expect(UB.shiftCm(79)).toBeGreaterThan(25)
    expect(Math.abs(UB.shiftCm(172))).toBeLessThan(1)
    expect(UB.trend(79)).toBe(1)
    expect(UB.trend(265)).toBe(-1)
  })
  it('qövs həndəsəsi: 90° dəliyin altındadır, 0° eyni səviyyədə', () => {
    const [x90, y90] = UB.arcPt(90), [x0, y0] = UB.arcPt(0)
    expect(x90).toBeCloseTo(UB.C.x, 1)
    expect(y90).toBeGreaterThan(UB.GROUND_Y)
    expect(y0).toBeCloseTo(UB.C.y, 1)
    expect(x0).toBeLessThan(UB.VIEW.w)
    for (const f of Object.values(UB.UB_FORMS)) { expect(f[0]).toBeLessThan(UB.ALT_MIN); expect(f[1]).toBeGreaterThan(UB.ALT_MAX) }
    expect(UB.degMin(39.67)).toBe('39° 40′')
    expect(UB.degMin(-0.5)).toBe('−0° 30′')
  })
})

describe('İpək yolu — xəritə', () => {
  it('bütün nöqtələr xəritənin içindədir; yolların dayanacaqları tanınır və adı var', () => {
    for (const p of SR.SR_PLACES) {
      const [x, y] = proj(p.ll)
      expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(MAP.w)
      expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(MAP.h)
      expect(p.types.every(v => SR.SR_TYPES.includes(v))).toBe(true)
    }
    for (const r of SR.SR_ROUTES) for (const id of r.stops) {
      expect(SR.stopLL(id), id).toBeTruthy()
      for (const l of LANGS) if (id !== 'seaexit') expect((SR_T[l].places[id]?.name) || SR_T[l].way[id], `${l} ${id}`).toBeTruthy()
    }
    expect(SILK_LAND).toMatch(/^M/)
    expect(SILK_LAND.length).toBeLessThan(8000)
    expect(smoothPath([[0, 0], [1, 1], [2, 0]])).toMatch(/^M0 0 C/)
  })
  it('bizim əlavə etdiyimiz dayanacaqlar «sxematik»dir, mətn bunu deyir', () => {
    for (const id of ['nishapur', 'damghan', 'rayy', 'hamadan', 'baghdad', 'aleppo', 'konya']) expect(SR.SR_SCHEMATIC.has(id), id).toBe(true)
    for (const id of ['samarkand', 'bukhara', 'merv', 'kashgar', 'khotan', 'antioch']) expect(SR.SR_SCHEMATIC.has(id), id).toBe(false)
    for (const r of SR.SR_ROUTES) { for (const id of r.schematic) expect(r.stops).toContain(id); if (r.dashFrom) expect(r.stops).toContain(r.dashFrom) }
    expect(SR_T.en.routes.main.text).toContain('are not an attested itinerary')
    expect(SR_T.en.routes.anatolia.text).toContain('is not an attested itinerary')
    for (const l of LANGS) expect(SR_T[l].schematic).toContain('*')
  })
  it('süzgəc: hər tipdə yer var, hamısı = 15', () => {
    expect(SR.filterPlaces('all')).toHaveLength(15)
    for (const v of SR.SR_TYPES) { const l = SR.filterPlaces(v); expect(l.length).toBeGreaterThan(3); expect(l.every(p => p.types.includes(v))).toBe(true) }
  })
  it('İbn Bəttutə işarəsi saytın öz məlumatı ilə uyğundur', () => {
    const places = new Set(IBN_BATTUTA_STOPS.map(s => s.place))
    for (const p of SR.SR_PLACES) expect(!!p.ib, p.id).toBe(places.has(p.id))
  })
})

describe('Məkkə — fotolar', () => {
  it('lisenziya sərbəstdir, fayllar var və ≤ 150 KB, müəllif yazılıb', () => {
    expect(MTN.MTN_PHOTOS.then.license).toBe('Public domain (published 1889; Commons: PD US)')
    expect(MTN.MTN_PHOTOS.then.year).toBe('1889')
    expect(MTN.MTN_PHOTOS.then.page2).toBe(MTN.MTN_SRC.loc.url)
    expect(MTN.MTN_PHOTOS.now).toMatchObject({ license: 'CC0', author: 'Wurzelgnohm', year: '2012' })
    for (const p of Object.values(MTN.MTN_PHOTOS)) {
      expect(p.author.length).toBeGreaterThan(3)
      expect(p.page).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
      for (const w of [800, 1600]) {
        const f = `public${MTN.imgUrl(p.key, w)}`
        expect(fs.statSync(f).size, f).toBeLessThanOrEqual(151 * 1024)
        expect(p.sizes[w].w / p.sizes[w].h).toBeCloseTo(p.year === '1889' ? 4 / 3 : 3 / 2, 1)
      }
    }
  })
  it('nişanlar kadrın içindədir, Kəbə FOCUS nöqtəsindədir', () => {
    for (const m of MTN.MTN_MARKS) { expect(m.x).toBeGreaterThan(5); expect(m.x).toBeLessThan(95); expect(m.y).toBeGreaterThan(5); expect(m.y).toBeLessThan(95) }
    expect(MTN.MTN_MARKS[0]).toMatchObject({ id: 'kaaba', ...MTN.FOCUS })
    // 2012 kəsimi: şəklin içindədir və Kəbə eyni nöqtədədir
    const { left, top, width } = MTN.NOW_CROP, [kx, ky] = MTN.NOW_KAABA
    expect(left + width).toBeLessThanOrEqual(1600)
    expect(top + width * 0.75).toBeLessThanOrEqual(1067)
    expect((kx - left) / width * 100).toBeCloseTo(MTN.FOCUS.x, 0)
    expect((ky - top) / (width * 0.75) * 100).toBeCloseTo(MTN.FOCUS.y, 0)
  })
})

describe('torpaq divar — vəziyyətlər', () => {
  it('qurma: qatlar bir-bir əlavə olunur', () => {
    expect(EM.wallState('build', 0)).toMatchObject({ brick: false, toron: false, plaster: 0, gutter: false })
    expect(EM.wallState('build', 3)).toMatchObject({ brick: true, mortar: true, toron: true, plaster: 0 })
    expect(EM.wallState('build', EM.EM_STEPS.length - 1)).toMatchObject({ plaster: 1, gutter: true, cracks: false })
  })
  it('il: yağış suvağı azaldır, yeni suvaq bərpa edir; istilik rejimi', () => {
    const y = EM.EM_YEAR.map((_, i) => EM.wallState('year', i))
    expect(y[2]).toMatchObject({ rain: true, cracks: true })
    expect(y[2].plaster).toBeLessThan(y[0].plaster)
    expect(y[3]).toMatchObject({ plaster: 1, cracks: false, pit: true })
    expect(EM.wallState('heat', 1).heat).toBe('night')
    for (const l of LANGS) for (const [m, items] of Object.entries(EM.EM_MODES)) expect(Object.keys(EM_T[l].steps[m])).toEqual(items.map(x => x.id))
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  const PAGES = [
    ['UlughBegPage', 'ulugh-beg-observatory', UB_T, ['data-day="79" data-form="sextant"']],
    ['SilkRoadPage', 'silk-road', SR_T, ['data-type="all" data-route="main"', 'data-testid="slk-panel" data-place="xian"']],
    ['MakkahThenNowPage', 'makkah-then-now', MTN_T, ['data-pct="50"', '/images/places/makkah-1889-800.webp', '/images/places/masjid-al-haram-800.webp']],
    ['EarthenMosquesPage', 'earthen-mosques', EM_T, ['data-mode="build" data-step="gutter"', 'data-plaster="1"']],
  ]
  for (const [P, path, T, marks] of PAGES) {
    for (const lang of ['en', 'ar']) {
      it(`${path} (${lang})`, async () => {
        const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
        const { default: Page } = await import(`../../src/pages/${P}.jsx`)
        const html = renderToString(h(MemoryRouter, { initialEntries: [`/${lang}/${path}`] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
        for (const m of marks) expect(html).toContain(m)
        expect(html).toContain(T[lang].noteTitle)
        expect(html).not.toContain('role="alert"')
        const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1])
        expect(new Set(ids).size).toBe(ids.length)
      }, 30_000)
    }
  }
})
