// /sebil — «Səbil: Osmanlı su çeşməsi»: mətn strukturu (5 dil), hər iddianın mənbəsi, xəritə proyeksiyası
// (nöqtələr qurudadır), kəsiyin su yolu, hədis yalnız istinad (mətn/dərəcə yoxdur), SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { SB_T } from '../../src/components/sebil/sebilText.js'
import {
  SB_SRC, SB_PARTS, SB_WAQF, SB_PLACES, SB_FACTS, SB_BRANCH, SB_HADITH_ID, SB_HADITH_LINKS, MAP, LAND, project, srcList,
} from '../../src/components/sebil/sebilData.js'
import { WATER_PATHS } from '../../src/components/sebil/SebilArt.jsx'
import { HADITHS } from '../../src/data/hadiths.js'
import { HADITH_IDS } from '../../src/seo/hadithIds.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
// Obyektin «forması»: açarlar ağacı (funksiya → 'fn', sətir → 's')
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

// Nöqtə çoxbucaqlının içindədirmi (ray casting); path yalnız M/L/H/V/Z mütləq əmrləri ilə
function polygon(d) {
  const pts = []
  let x = 0, y = 0
  for (const [, c, args] of d.matchAll(/([MLHVZ])\s*([^MLHVZ]*)/g)) {
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number)
    if (c === 'M' || c === 'L') { for (let i = 0; i < n.length; i += 2) { x = n[i]; y = n[i + 1]; pts.push([x, y]) } }
    else if (c === 'H') { x = n[0]; pts.push([x, y]) }
    else if (c === 'V') { y = n[0]; pts.push([x, y]) }
  }
  return pts
}
function inside([px, py], poly) {
  let ok = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ok = !ok
  }
  return ok
}

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(SB_T.az)
    for (const l of LANGS) {
      expect(shape(SB_T[l]), l).toEqual(ref)
      for (const s of strings(SB_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('hissə, addım, yer və fakt mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = SB_T[l]
      expect(Object.keys(t.parts).sort()).toEqual(SB_PARTS.map(p => p.id).sort())
      expect(Object.keys(t.waqf).sort()).toEqual(SB_WAQF.map(p => p.id).sort())
      expect(Object.keys(t.places).sort()).toEqual(SB_PLACES.map(p => p.id).sort())
      expect(Object.keys(t.facts).sort()).toEqual(SB_FACTS.map(p => p.id).sort())
      expect(t.partOf(2, 7)).toMatch(/2/)
      expect(t.stepOf(3, 6)).toMatch(/3/)
    }
  })
  it('ərəbcə mətndə latın hərfi yoxdur; azərbaycanca mətndə türkcə apostrof şəkilçisi yoxdur', () => {
    for (const s of strings(SB_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(SB_T.az)) expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(SB_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set()
    for (const list of [SB_PARTS, SB_WAQF, SB_PLACES, SB_FACTS]) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https, yalnız ensiklopediya; ad xarici dildədir və lang atributu var', () => {
    for (const s of Object.values(SB_SRC)) {
      expect(s.url).toMatch(/^https:\/\/((en|tr)\.wikipedia\.org\/wiki|islamansiklopedisi\.org\.tr)\//)
      expect(['en', 'tr']).toContain(s.lang)
      if (s.url.includes('wikipedia.org')) expect(s.url.startsWith(`https://${s.lang}.`), s.label).toBe(true)
      expect(s.label.length).toBeGreaterThan(5)
    }
  })
  it('mətnlərdə memar adı yoxdur (mənbələr fərqli ad verir)', () => {
    const all = LANGS.flatMap(l => strings(SB_T[l])).join('\n')
    expect(all).not.toMatch(/Kayserili|Qeysərili|Кайсерили|Ahmet Ağa|Ahmed Ağa|Davud Ağa|Çuhadar/i)
  })
})

describe('hədis — yalnız istinad', () => {
  it('saytdakı hədis səhifəsi (varsa) Nəsai 3664-dür; sunnah.com keçidləri', () => {
    // 2026-12-11: /hadith/553 gizlədildi (hərfi təsdiqlənmədi) — SB_HADITH_ID null, yalnız sunnah.com istinadı
    if (SB_HADITH_ID) {
      expect(HADITH_IDS).toContain(SB_HADITH_ID)
      expect(HADITHS.en.find(x => String(x.id) === SB_HADITH_ID)?.source).toBe('Nəsai 3664')
    } else expect(HADITH_IDS).not.toContain('553')
    for (const l of SB_HADITH_LINKS) { expect(l.url).toMatch(/^https:\/\/sunnah\.com\/[a-z]+:\d+$/); expect(l.lang).toBe('en') }
  })
  it('mətnlərdə hədisin özü və dərəcəsi yazılmayıb', () => {
    const all = LANGS.flatMap(l => strings(SB_T[l])).join('\n')
    expect(all).not.toMatch(/sahih|səhih|сахих|صحيح|\bhasan\b|həsən|хасан|daif|zəif|zayıf|слаб|ضعيف|إسناده|Albani|Albânî|Албани|الألباني/i)
    // ərəbcə «حسن» — yalnız dərəcə kimi (المحسن «xeyirxah» sözü deyil)
    expect(strings(SB_T.ar).join(' ')).not.toMatch(/(?:^|\s)حسن(?:\s|$)/)
    expect(all).not.toMatch(/أفضل الصدقة|أَفْضَلُ/)
    expect(all).not.toMatch(/best charity|ən fəzilətlisi|лучшая милостыня|en faziletlisi/i)
  })
})

describe('xəritə — sxematik proyeksiya', () => {
  const polys = LAND.map(polygon)
  it('bərabər miqyas: 1° en = 1° uzunluq / cos(41°)', () => {
    expect(MAP.ky / MAP.kx).toBeCloseTo(1 / Math.cos((41 * Math.PI) / 180), 6)
    expect(project(MAP.lat0, MAP.lon0)).toEqual([0, 0])
  })
  it('hər yer xəritənin içində və quruda', () => {
    for (const p of SB_PLACES) {
      const pt = project(p.lat, p.lon)
      expect(pt[0], p.id).toBeGreaterThan(10); expect(pt[0]).toBeLessThan(MAP.w - 10)
      expect(pt[1], p.id).toBeGreaterThan(10); expect(pt[1]).toBeLessThan(MAP.h - 10)
      expect(polys.some(poly => inside(pt, poly)), `${p.id} quruda`).toBe(true)
    }
  })
  it('sahil: Topqapı və Hekimoğlu yarımadada, Taksim/Tophane şimalda, Üsküdar Asiya tərəfində', () => {
    const on = (id) => polys.findIndex(poly => inside(project(...['lat', 'lon'].map(k => SB_PLACES.find(p => p.id === id)[k])), poly))
    expect(on('ahmed3')).toBe(0); expect(on('kocasinan')).toBe(0); expect(on('hekimoglu')).toBe(0)
    expect(on('taksim')).toBe(1); expect(on('tophane')).toBe(1)
    expect(on('uskudar')).toBe(2)
  })
  it('qol Taksimdən Tophanəyə; illər rəqəmlə', () => {
    expect(SB_BRANCH).toEqual(['taksim', 'tophane'])
    for (const p of SB_PLACES) expect(p.years).toMatch(/^\d{4}(–\d{4})?$/)
    expect(SB_PLACES.find(p => p.id === 'ahmed3').years).toBe('1728')
  })
})

describe('kəsik — suyun yolu', () => {
  it('su xətləri artan gecikmə ilə: maksem → su yolu → qalxan boru → kran → axın', () => {
    const order = ['inlet', 'channel', 'riser', 'tap', 'stream']
    expect(Object.keys(WATER_PATHS)).toEqual(order)
    const ds = order.map(k => WATER_PATHS[k].delay)
    for (let i = 1; i < ds.length; i++) expect(ds[i]).toBeGreaterThan(ds[i - 1])
    for (const k of order) expect(WATER_PATHS[k].d).toMatch(/^M\d/)
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/sebil', 'en'], ['/ar/sebil', 'ar']]) {
    it(`${lang}: su bağlı, 7 hissə, 6 addım, 6 yer, mənbələr lang ilə`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: SebilPage } = await import('../../src/pages/SebilPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(SebilPage, { setPage: () => {} }))))
      expect((html.match(/data-testid="sb-chip"/g) || []).length).toBe(SB_PARTS.length)
      expect((html.match(/data-testid="sb-waqf-step"/g) || []).length).toBe(SB_WAQF.length)
      expect((html.match(/data-testid="sb-place"/g) || []).length).toBe(SB_PLACES.length)
      expect(html).toContain('data-flow="off"')
      expect(html).toContain('data-testid="sb-panel" data-part="maksem"')
      expect(html).toContain('aria-pressed="false" data-testid="sb-flow"')
      expect(html).not.toMatch(/class="sb-svg is-flow/)
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="sb-reduced"')
      for (const s of Object.values(SB_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).toMatch(/<bdi lang="tr">TDV İslâm Ansiklopedisi — Taksim Suları<\/bdi>/)
      expect(html).not.toMatch(/href="\/(ar|en)\/hadith\/553"/)
      expect(html).toContain('https://sunnah.com/nasai:3664')
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})
