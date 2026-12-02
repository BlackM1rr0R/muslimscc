// Dörd 3D səhifə (/universe-to-kaaba, /cordoba-mosque, /round-city-baghdad, /under-the-dome): mətn quruluşu (5 dil),
// mənbələr, miqyas və həndəsə hesabı, telefon istiqaməti, SSR = ilk render (SVG, three.js yüklənmir).
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { S3_T } from '../../src/components/space3d/s3Text.js'
import { num } from '../../src/components/space3d/num.js'
import { UV_T } from '../../src/components/universe/uvText.js'
import { UV_SRC, UV_STAGES, UV_FACTS, UV_LAST, LY, widthAt, stageAt, widthUnit } from '../../src/components/universe/uvData.js'
import { CORD_T } from '../../src/components/cordoba/cordobaText.js'
import { CB_SRC, CB_PHASES, CB_FACTS, rowXs, columnCount, hallLength, voussoirAngles, LOWER, UPPER } from '../../src/components/cordoba/cordobaData.js'
import { RC_T } from '../../src/components/roundcity/rcText.js'
import { RC_SRC, RC_STEPS, RC_GATES, RC_FACTS, RC, atAz, ringSlots } from '../../src/components/roundcity/rcData.js'
import { UD_T } from '../../src/components/underdome/udText.js'
import { UD_SRC, UD_DOMES, UD_VIEWS, UD_FACTS, springY, norm360, clampPitch, orientBasis } from '../../src/components/underdome/udData.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's' : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(4, 5))] : Object.values(o).flatMap(strings))
const SETS = [
  { id: 'ortaq', T: S3_T }, { id: 'kainat', T: UV_T, src: UV_SRC, refs: [...UV_STAGES, ...UV_FACTS], facts: UV_FACTS },
  { id: 'kordova', T: CORD_T, src: CB_SRC, refs: [...CB_PHASES, ...CB_FACTS], facts: CB_FACTS },
  { id: 'bağdad', T: RC_T, src: RC_SRC, refs: [...RC_STEPS, ...RC_FACTS, ...RC_GATES], facts: RC_FACTS },
  { id: 'günbəz', T: UD_T, src: UD_SRC, refs: [...UD_DOMES, ...UD_FACTS], facts: UD_FACTS },
]

describe('mətnlər və mənbələr', () => {
  for (const s of SETS) {
    it(`${s.id}: 5 dildə eyni quruluş, boş sətir yox, ar/ru-da latın sözü yox`, () => {
      const ref = shape(s.T.az)
      for (const l of LANGS) {
        expect(shape(s.T[l]), l).toEqual(ref)
        for (const x of strings(s.T[l])) expect(x.trim().length, `${l}: ${x}`).toBeGreaterThan(0)
      }
      for (const l of ['ar', 'ru']) for (const x of strings(s.T[l])) expect(x.replace(/[IVX]{2,}/g, ''), x).not.toMatch(/[A-Za-z]{2,}/)   // rum rəqəmləri istisna
      for (const x of strings(s.T.az)) expect(x, x).not.toMatch(/[âîû]/)
    })
    if (s.src) {
      it(`${s.id}: hər istinad mövcud mənbəyədir, hər mənbə işlənir, faktların mətni var`, () => {
        const used = new Set(s.refs.flatMap(r => r.src))
        expect([...used].sort()).toEqual(Object.keys(s.src).sort())
        for (const r of s.refs) expect(r.src.length, r.id).toBeGreaterThan(0)
        for (const x of Object.values(s.src)) expect(x.url).toMatch(/^https:\/\//)
        expect(Object.keys(s.T.en.facts).sort()).toEqual(s.facts.map(f => f.id).sort())
      })
    }
  }
  it('ayə, hədis və «elmi möcüzə» yoxdur; «fiziki mərkəz» yalnız inkar kimi', () => {
    const all = SETS.flatMap(s => LANGS.flatMap(l => strings(s.T[l]))).join('\n')
    expect(all).not.toMatch(/﴿|miracle|möcüzə|чудо|معجزة|mucize|hadith|hədis|хадис|حديث نبوي/i)
    expect(UV_T.en.note).toMatch(/it does not say that Makkah is the physical centre/)
    expect(UV_T.az.note).toMatch(/fiziki mərkəzi olduğunu bildirmir/)
  })
  it('mərhələ / pillə / addım / darvaza / günbəz açarları məlumatla eynidir', () => {
    const ids = (a) => a.map(x => x.id).sort()
    expect(Object.keys(UV_T.en.stages).sort()).toEqual(ids(UV_STAGES))
    expect(Object.keys(CORD_T.en.phases).sort()).toEqual(ids(CB_PHASES))
    expect(Object.keys(RC_T.en.steps).sort()).toEqual(ids(RC_STEPS))
    expect(Object.keys(RC_T.en.gates).sort()).toEqual(ids(RC_GATES))
    expect(Object.keys(UD_T.en.domes).sort()).toEqual(ids(UD_DOMES))
    expect(Object.keys(UD_T.en.views).sort()).toEqual(ids(UD_VIEWS))
  })
})

describe('kainat: miqyas', () => {
  it('uclar və pillələr mənbə ölçüsüdür, arada monoton azalır', () => {
    UV_STAGES.forEach((s, i) => expect(widthAt(i) / s.w).toBeCloseTo(1, 6))
    for (let u = 0.05; u <= UV_LAST; u += 0.05) expect(widthAt(u)).toBeLessThan(widthAt(u - 0.05))
    expect(widthAt(-1)).toBeCloseTo(widthAt(0), 0)
    expect(stageAt(2.4)).toBe(2); expect(stageAt(9)).toBe(UV_LAST)
  })
  it('vahid seçimi — hər vahidin tam cümləsi var', () => {
    expect(widthUnit(93e9 * LY)).toMatchObject({ unit: 'bly' })
    expect(widthUnit(1e5 * LY).unit).toBe('ly')
    expect(widthUnit(9e12)).toEqual({ unit: 'bkm', n: 9 })
    expect(widthUnit(1.2756e7).unit).toBe('km')
    expect(widthUnit(120)).toEqual({ unit: 'm', n: 120 })
    for (let u = 0; u <= UV_LAST; u += 0.1) expect(UV_T.en.w[widthUnit(widthAt(u)).unit](num(widthUnit(widthAt(u)).n, 'en'))).toMatch(/^Width of the view: about [\d.,]+ /)
  })
  it('rəqəm yazılışı: dil ayırıcıları, 2 mənalı rəqəm', () => {
    expect(num(12756, 'en')).toBe('13,000')
    expect(num(12756, 'tr', true)).toBe('12.756')
    expect(num(4.53, 'az')).toBe('4,5')
    expect(num(42.25, 'en', true)).toBe('42.25')
  })
})

describe('Kordova: plan və tağ', () => {
  it('TDV sayları: 11 → 19 nef, 12 → 20 → 32 göz', () => {
    expect(CB_PHASES.map(p => [p.naves, p.bays])).toEqual([[11, 12], [11, 20], [11, 32], [19, 32]])
    expect(rowXs(11)).toHaveLength(10)
    expect(rowXs(19)).toHaveLength(18)
    expect(Math.min(...rowXs(19))).toBeLessThan(Math.min(...rowXs(11)))   // əlavə şərqdə (−x)
    expect(Math.max(...rowXs(19))).toBe(Math.max(...rowXs(11)))
    expect(columnCount(CB_PHASES[0])).toBe(130)
    expect(columnCount(CB_PHASES[3])).toBeLessThan(850)
    expect(hallLength(32)).toBeGreaterThan(hallLength(12))
  })
  it('nal tağı üfüqdən aşağı düşür, yarımdairə yox; rənglər növbələşir, uclar qırmızı', () => {
    const lo = voussoirAngles(LOWER.n, LOWER.below), up = voussoirAngles(UPPER.n, UPPER.below)
    expect(lo[0].a0).toBeLessThan(0); expect(up[0].a0).toBeCloseTo(0)
    expect(up[up.length - 1].a1).toBeCloseTo(Math.PI)
    for (const v of [lo, up]) { expect(v[0].red).toBe(true); expect(v[v.length - 1].red).toBe(true); v.slice(1).forEach((x, i) => expect(x.red).not.toBe(v[i].red)) }
  })
})

describe('dairəvi şəhər', () => {
  it('dörd darvaza 90° aralıqla; şimal = −z, şərq = +x', () => {
    const az = RC_GATES.map(g => g.az)
    expect(az).toEqual([45, 135, 225, 315])
    const [x, z] = atAz(45, 10)
    expect(x).toBeGreaterThan(0); expect(z).toBeLessThan(0)
  })
  it('radiuslar içəriyə doğru azalır; yollar boş qalır', () => {
    const r = [RC.moatOut, RC.moatIn, RC.wall1, RC.main, RC.ringOut, RC.ringIn, RC.inner]
    r.slice(1).forEach((x, i) => expect(x).toBeLessThan(r[i]))
    expect(RC.ringOut - RC.ringIn).toBeCloseTo(1.7, 5)   // 170 m (TDV)
    for (const a of ringSlots(96, 5)) for (const g of RC_GATES) expect(Math.abs(((a - g.az + 540) % 360) - 180)).toBeGreaterThan(5)
  })
  it('Kufə / Bəsrə fərqi hər dildə deyilir', () => {
    for (const l of LANGS) for (const g of ['basra', 'kufa']) expect(RC_T[l].gates[g].text.length).toBeGreaterThan(30)
    expect(RC_T.en.gates.basra.text).toMatch(/TDV writes south-west/)
    expect(RC_T.en.gates.basra.text).toMatch(/History of Baghdad/)
    for (const g of RC_GATES) expect(g.src).toContain('wHist')
    expect(RC_T.en.schematic).toMatch(/al-Duri/)
  })
})

describe('günbəzin altı', () => {
  it('künclər mənbə fərqi ilə, «dörddəbir günbəz» və UNESCO 31,5 yoxdur; Fatir 41 — ana günbəzin ortasında', () => {
    expect(UD_T.en.domes.selimiye.text).toMatch(/The sources describe the four corners differently.*The corner half-domes in the model are symbolic\./)
    expect(UD_T.en.facts.writing).toMatch(/in the centre of the main dome/)
    for (const l of LANGS) {
      expect(strings(UD_T[l]).join(' '), l).not.toMatch(/quarter|dörddəbir|четверть|أرباع|çeyrek|31[.,]5(?![0-9])/)
      expect(strings(UD_T[l]).join(' '), l).not.toMatch(/UNESCO|ЮНЕСКО|اليونسكو/)
    }
    expect(UD_FACTS.find(f => f.id === 'selPiers').src).toContain('mwnf')
  })
  it('ölçülər: başlanğıc hündürlüyü = zirvə − radius; bucaqlar', () => {
    expect(springY(UD_DOMES[0])).toBeCloseTo(42.25 - 15.65, 5)
    expect(springY(UD_DOMES[1])).toBeCloseTo(53 - 13.7, 5)
    expect(norm360(-30)).toBe(330); expect(clampPitch(120)).toBe(90); expect(clampPitch(-5)).toBe(8)
  })
  it('telefon: dik — üfüqə, şimala; ekranı aşağı (arxası göyə) — zirvəyə', () => {
    const near = (v, w) => v.forEach((x, i) => expect(x).toBeCloseTo(w[i], 6))
    const up = orientBasis(0, 90, 0)
    near(up.f, [0, 0, -1]); near(up.u, [0, 1, 0])
    near(orientBasis(0, 180, 0).f, [0, 1, 0])
    near(orientBasis(90, 90, 0).f, [-1, 0, 0])
    const land = orientBasis(0, 90, 0, 90)
    near(land.u, [1, 0, 0])
    for (const a of [10, 130, 300]) { const b = orientBasis(a, 60, 20, 0); expect(b.f.reduce((s, x, i) => s + x * b.u[i], 0)).toBeCloseTo(0, 6) }
  })
})

describe('SSR — prerender ilk render ilə eyni (yalnız SVG)', () => {
  beforeAll(() => { globalThis.React = React })
  const PAGES = [
    ['universe-to-kaaba', () => import('../../src/pages/UniverseToKaabaPage.jsx'), UV_T, 'uv-svg', UV_SRC, '/qibla'],
    ['cordoba-mosque', () => import('../../src/pages/CordobaPage.jsx'), CORD_T, 'cb-svg', CB_SRC, '/history'],
    ['round-city-baghdad', () => import('../../src/pages/RoundCityPage.jsx'), RC_T, 'rc-svg', RC_SRC, '/bayt-al-hikma'],
    ['under-the-dome', () => import('../../src/pages/UnderDomePage.jsx'), UD_T, 'ud-svg', UD_SRC, '/dome-acoustics'],
  ]
  for (const [path, load, T, svg, src, link] of PAGES) {
    for (const lang of ['en', 'ar']) {
      it(`${path} (${lang})`, async () => {
        const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
        const { default: Page } = await load()
        const html = renderToString(h(MemoryRouter, { initialEntries: [`/${lang}/${path}`] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
        expect(html).toContain(T[lang].title)
        expect(html).toContain(`data-testid="${svg}"`)
        expect(html).toContain('data-mode="svg"')
        expect(html).not.toContain('<canvas')
        expect(html).not.toContain('role="alert"')
        expect(html).toContain(link)
        for (const s of Object.values(src)) expect(html.replaceAll('&amp;', '&')).toContain(s.url)
      }, 30_000)
    }
  }
})
