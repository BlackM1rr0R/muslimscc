// /minbar — «Minbər»: mətn strukturu (5 dil), hər iddianın mənbəsi, pillə həndəsəsi, kündəkari lövhəsi
// (qonşu parçaların lifi əks), hədis yalnız istinad (mətn/dərəcə yoxdur), SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { MB_T } from '../../src/components/minbar/minbarText.js'
import {
  MB_SRC, MB_FORMS, MB_IMITATIONS, MB_HISTORY, MB_FACTS, MB_HADITH, partAt, srcList,
} from '../../src/components/minbar/minbarData.js'
import { FLOOR, GEOM, stepPoint, stairPath, kundekariPieces, explodeOffset, PANEL } from '../../src/components/minbar/minbarGeom.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(MB_T.az)
    for (const l of LANGS) {
      expect(shape(MB_T[l]), l).toEqual(ref)
      for (const s of strings(MB_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('forma, hissə, təqlid, tarix və fakt mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = MB_T[l]
      expect(Object.keys(t.forms).sort()).toEqual(MB_FORMS.map(f => f.id).sort())
      for (const f of MB_FORMS) expect(Object.keys(t.parts[f.id]).sort(), `${l}/${f.id}`).toEqual(f.parts.map(p => p.id).sort())
      expect(Object.keys(t.kTypes).sort()).toEqual(MB_IMITATIONS.map(x => x.id).sort())
      expect(Object.keys(t.hist).sort()).toEqual(MB_HISTORY.map(x => x.id).sort())
      expect(Object.keys(t.facts).sort()).toEqual(MB_FACTS.map(x => x.id).sort())
      expect(t.stepOf(3, 9)).toMatch(/3/)
      expect(t.stepOf(3, 9)).toMatch(/9/)
    }
  })
  it('ərəbcə mətndə latın hərfi yoxdur; azərbaycanca mətndə türkcə şəkilçi və â/î/û yoxdur', () => {
    for (const s of strings(MB_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(MB_T.az)) {
      expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
      expect(s, s).not.toMatch(/[âîû]/u)
    }
  })
  it('Peyğəmbərin adı ilə ﷺ', () => {
    for (const l of LANGS) expect(strings(MB_T[l]).join('\n'), l).toContain('ﷺ')
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(MB_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set(['tdvKundekari', 'metDoors']) // Kündəkari bloku birbaşa göstərir
    for (const list of [MB_FORMS, MB_IMITATIONS, MB_HISTORY, MB_FACTS]) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https, yalnız ensiklopediya / muzey; lang atributu var', () => {
    for (const s of Object.values(MB_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(en\.wikipedia\.org\/wiki|islamansiklopedisi\.org\.tr|www\.metmuseum\.org\/art\/collection\/search)\//)
      expect(['en', 'tr']).toContain(s.lang)
    }
  })
  it('«üç pillə» Peyğəmbərin ﷺ minbərinə aid edilmir (TDV: iki pillə və oturacaq)', () => {
    expect(MB_FORMS.find(f => f.id === 'nabawi').steps).toBe(3) // 2 pillə + oturacaq
    for (const l of LANGS) {
      const n = MB_T[l]
      expect(strings(n.parts.nabawi).join(' ') + n.forms.nabawi.text, l).not.toMatch(/üç pillə|three steps|три ступени|üç basamak|ثلاث درجات/i)
    }
  })
})

describe('hədis — yalnız istinad', () => {
  it('Buxari nömrələri və hadith-api bölmələri (yoxlanıb)', () => {
    const all = [...MB_HADITH.sahl, ...MB_HADITH.jabir]
    const want = { 917: 11, 2094: 34, 449: 8, 3584: 61 }
    expect(Object.fromEntries(all.map(x => [x.n, x.sec]))).toEqual(want)
    for (const x of all) { expect(x.book).toBe('bukhari'); expect(x.label).toBe(`Buxari ${x.n}`) }
  })
  it('mətnlərdə hədisin özü və dərəcəsi yazılmayıb', () => {
    const all = LANGS.flatMap(l => strings(MB_T[l])).join('\n')
    // «Həsən» — Sultan Həsənin adıdır, dərəcə kimi yoxlanmır
    expect(all).not.toMatch(/sahih\b(?! al-Bukhari)|səhih\b(?! əl-Buxari)|zəif|zayıf|ضعيف|Albani|Albânî/i)
    expect(all).not.toMatch(/athl|ghaba|الغابة|أثل الغابة|forest|pregnant|she-camel|crying|ağladı|плакал|بكى/i)
  })
})

describe('pillə həndəsəsi', () => {
  it('pillədən pilləyə nişançı yuxarı və irəli gedir; 0 — minbərin önü', () => {
    for (const f of MB_FORMS) {
      let [px, py] = stepPoint(f.id, 0)
      expect(py).toBeGreaterThan(FLOOR - 20)
      for (let k = 1; k <= f.steps; k++) {
        const [x, y] = stepPoint(f.id, k)
        expect(x, `${f.id} ${k}`).toBeGreaterThan(px); expect(y).toBeLessThan(py)
        px = x; py = y
      }
      expect(stairPath(f.id, f.steps).match(/V/g).length).toBe(f.steps + 1)
      expect(GEOM[f.id]).toBeTruthy()
    }
  })
  it('hissələr pillə sırası ilə, birincisi 0-da, sonuncusu yuxarıda; partAt', () => {
    for (const f of MB_FORMS) {
      expect(f.parts[0].at).toBe(0)
      expect(f.parts.at(-1).at).toBe(f.steps)
      for (let i = 1; i < f.parts.length; i++) expect(f.parts[i].at).toBeGreaterThan(f.parts[i - 1].at)
      for (const p of f.parts) expect(partAt(f, p.at).id).toBe(p.id)
    }
    const ott = MB_FORMS.find(f => f.id === 'ottoman')
    expect(partAt(ott, 4).id).toBe('rail')
    expect(MB_FORMS.find(f => f.id === 'kutubiyya').steps).toBe(9)
  })
})

describe('kündəkari lövhəsi', () => {
  const pieces = kundekariPieces()
  it('16 səkkizbucaq və 9 kvadrat, hamısı lövhənin içində', () => {
    expect(pieces.filter(p => p.kind === 'oct')).toHaveLength(16)
    expect(pieces.filter(p => p.kind === 'sq')).toHaveLength(9)
    for (const p of pieces) {
      for (const [, x, y] of p.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)) {
        expect(Number(x)).toBeGreaterThanOrEqual(-0.5); expect(Number(x)).toBeLessThanOrEqual(PANEL.w + 0.5)
        expect(Number(y)).toBeGreaterThanOrEqual(-0.5); expect(Number(y)).toBeLessThanOrEqual(PANEL.h + 0.5)
      }
    }
  })
  it('qonşu səkkizbucaqların lifi əks istiqamətdədir', () => {
    const oct = pieces.filter(p => p.kind === 'oct')
    for (const a of oct) {
      for (const b of oct) {
        const d = Math.hypot(a.cx - b.cx, a.cy - b.cy)
        if (Math.abs(d - PANEL.s) < 0.01) expect(a.grain, `${a.id}/${b.id}`).toBe(-b.grain)
      }
    }
  })
  it('hissələrə ayırma: parça mərkəzdən uzaqlaşır, ±24 px-dən çox deyil (viewBox kənarı)', () => {
    for (const p of pieces) {
      const [dx, dy] = explodeOffset(p)
      const ox = p.cx - PANEL.w / 2, oy = p.cy - PANEL.h / 2
      expect(dx * ox).toBeGreaterThanOrEqual(0); expect(dy * oy).toBeGreaterThanOrEqual(0)
      expect(Math.abs(dx)).toBeLessThanOrEqual(24); expect(Math.abs(dy)).toBeLessThanOrEqual(24)
    }
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/minbar', 'en'], ['/ar/minbar', 'ar']]) {
    it(`${lang}: Osmanlı forması, pillə 0, lövhə yığılmış, hədis keçidləri`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: MinbarPage } = await import('../../src/pages/MinbarPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(MinbarPage, { setPage: () => {} }))))
      expect((html.match(/data-testid="mb-form"/g) || []).length).toBe(MB_FORMS.length)
      expect((html.match(/data-testid="mb-chip"/g) || []).length).toBe(MB_FORMS.find(f => f.id === 'ottoman').parts.length)
      expect((html.match(/data-testid="mb-hist"/g) || []).length).toBe(MB_HISTORY.length)
      expect(html).toContain('data-testid="mb-art" data-form="ottoman" data-k="0" data-part="door"')
      expect(html).toContain('data-open="off" data-humid="off"')
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="mb-reduced"')
      for (const s of Object.values(MB_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).toMatch(/<bdi lang="tr">TDV İslâm Ansiklopedisi — Kündekârî<\/bdi>/)
      expect(html).toContain(`href="/${lang}/hadith-library#bukhari/11/917"`)
      expect((html.match(/data-testid="mb-hadith-link"/g) || []).length).toBe(4)
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})
