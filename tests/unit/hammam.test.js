// /hammam — «Hamam»: mətn strukturu (5 dil), hər iddianın mənbəsi, istilik modeli (otaqların sırası, gecikmələr),
// temperatur rəqəmi və fiqh yoxdur, mübahisəli məlumat göstərilmir, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { HM_T } from '../../src/components/hammam/hammamText.js'
import {
  HM_SRC, HM_PARTS, HM_EXAMPLES, HM_FACTS, HM_ROOMS, HEAT_STEPS, roomState, heatDelay, srcList,
} from '../../src/components/hammam/hammamData.js'
import { GAS_PATHS } from '../../src/components/hammam/HammamArt.jsx'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(HM_T.az)
    for (const l of LANGS) {
      expect(shape(HM_T[l]), l).toEqual(ref)
      for (const s of strings(HM_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('hissə, nümunə, otaq və fakt mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = HM_T[l]
      expect(Object.keys(t.parts).sort()).toEqual(HM_PARTS.map(p => p.id).sort())
      expect(Object.keys(t.examples).sort()).toEqual(HM_EXAMPLES.map(e => e.id).sort())
      expect(Object.keys(t.facts).sort()).toEqual(HM_FACTS.map(f => f.id).sort())
      expect(Object.keys(t.rooms).sort()).toEqual(HM_ROOMS.map(r => r.id).sort())
      expect(Object.keys(t.heat).sort()).toEqual(['cool', 'hot', 'off', 'warm'])
      expect(t.partOf(2, 8)).toMatch(/2/)
    }
  })
  it('ərəbcədə və rusca latın sözü yoxdur; azərbaycancada â/î/û və türkcə apostrof şəkilçisi yoxdur', () => {
    for (const s of strings(HM_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    // Rum rəqəmləri (Mustafa III) istisnadır
    for (const s of strings(HM_T.ru)) expect(s.replace(/(^| )[IVXLC]+(?= |$)/g, ' '), s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(HM_T.az)) {
      expect(s, s).not.toMatch(/[âîû]/)
      expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
    }
  })
  it('yalnız memarlıq: fiqh, dini mətn və temperatur rəqəmi yoxdur', () => {
    const all = LANGS.flatMap(l => strings(HM_T[l])).join('\n')
    expect(all).not.toMatch(/ghusl|wudu|qüsl|dəstəmaz|abdest|gusül|гусль|омовен|غسل|وضوء|awrah|övrət|avret|аврат|عورة|haram|halal|fard|fərz|farz|фард|فرض/i)
    expect(all).not.toMatch(/hadith|hədis|хадис|حديث|hadis|﴿/i)
    expect(all).not.toMatch(/\d\s*°|°\s*[CF]|\d+\s*(degrees|dərəcə|градус|درجة)/i)
  })
  it('mübahisəli məlumat yoxdur: Çemberlitaş memarı yazılmır, Sultan Han hamamının ili yoxdur', () => {
    for (const l of LANGS) expect(HM_T[l].examples.cemberlitas.text, l).not.toMatch(/Sinan|Синан|سنان/)
    expect(HM_EXAMPLES.find(e => e.id === 'sultanhan').years).toBeNull()
    expect(HM_EXAMPLES.find(e => e.id === 'cemberlitas').years).toBe('1584')
    for (const e of HM_EXAMPLES) if (e.years) expect(e.years).toMatch(/^\d{4}$/)
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(HM_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set()
    for (const list of [HM_PARTS, HM_EXAMPLES, HM_FACTS]) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https, yalnız ensiklopediya; ad xarici dildədir və lang atributu var; termin türkcədir', () => {
    for (const s of Object.values(HM_SRC)) {
      expect(s.url).toMatch(/^https:\/\/((en|tr)\.wikipedia\.org\/wiki\/|islamansiklopedisi\.org\.tr\/)/)
      expect(['en', 'tr']).toContain(s.lang)
      if (s.url.includes('wikipedia.org')) expect(s.url.startsWith(`https://${s.lang}.`), s.label).toBe(true)
    }
    for (const p of HM_PARTS) expect(p.term.length, p.id).toBeGreaterThan(3)
  })
})

describe('istilik modeli', () => {
  it('külhan sönük — bütün otaqlar «off»', () => {
    for (const r of HM_ROOMS) expect(roomState(r.id, false)).toBe('off')
  })
  it('külhan yanır — isti otaq «hot», ılıq otaq «warm», soyunma zalı «cool» (altı isidilmir)', () => {
    expect(roomState('sicaklik', true)).toBe('hot')
    expect(roomState('iliklik', true)).toBe('warm')
    expect(roomState('camekan', true)).toBe('cool')
    expect(HM_ROOMS.find(r => r.id === 'camekan').heated).toBe(false)
    expect(HM_ROOMS.map(r => r.id)).toEqual(['sicaklik', 'iliklik', 'camekan'])
  })
  it('istiliyin yolu: gecikmələr artan sıra ilə (od → su → döşəmə altı → otaqlar → baca → tüstü)', () => {
    for (let i = 1; i < HEAT_STEPS.length; i++) expect(HEAT_STEPS[i].delay).toBeGreaterThan(HEAT_STEPS[i - 1].delay)
    expect(heatDelay('roomHot')).toBeLessThan(heatDelay('roomWarm'))
    expect(heatDelay('underHot')).toBeLessThan(heatDelay('underWarm'))
    expect(heatDelay('nope')).toBe(0)
    const order = ['underHot', 'underWarm', 'flue']
    expect(Object.keys(GAS_PATHS)).toEqual(order)
    for (let i = 1; i < order.length; i++) expect(GAS_PATHS[order[i]].delay).toBeGreaterThan(GAS_PATHS[order[i - 1]].delay)
    for (const k of order) expect(GAS_PATHS[k].d).toMatch(/^M\d/)
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/hammam', 'en'], ['/ar/hammam', 'ar']]) {
    it(`${lang}: külhan sönük, 8 hissə, 4 nümunə, otaqlar isidilmir, mənbələr lang ilə`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/HammamPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect((html.match(/data-testid="hm-chip"/g) || []).length).toBe(HM_PARTS.length)
      expect((html.match(/data-testid="hm-example"/g) || []).length).toBe(HM_EXAMPLES.length)
      expect(html).toContain('data-lit="off"')
      expect(html).toContain('data-testid="hm-panel" data-part="kulhan"')
      expect(html).toContain('aria-pressed="false" data-testid="hm-light"')
      expect((html.match(/data-state="off"/g) || []).length).toBe(HM_ROOMS.length)
      expect(html).not.toMatch(/class="hm-svg is-lit/)
      expect(html).toContain('<bdi lang="tr">külhan</bdi>')
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="hm-reduced"')
      for (const s of Object.values(HM_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})
