// /bimaristan — «Bimaristan: İslam xəstəxanaları»: mətn strukturu (5 dil), hər iddianın mənbəsi, planın həndəsəsi
// (nişanlar öz hissəsinin içində, başqa hissəyə düşmür), məşhur mənbəsiz iddialar yoxdur, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { BM_T } from '../../src/components/bimaristan/bimaristanText.js'
import {
  BM_SRC, PLANS, HOSPITALS, HOSP_SRC, BM_WAQF, BM_FACTS, srcList, inRect, zoneIds,
} from '../../src/components/bimaristan/bimaristanData.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const KINDS = ['court', 'pool', 'iwan', 'room', 'hall', 'portal', 'ruin', 'passage']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])
const all = () => LANGS.flatMap(l => strings(BM_T[l])).join('\n')

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(BM_T.az)
    for (const l of LANGS) {
      expect(shape(BM_T[l]), l).toEqual(ref)
      for (const s of strings(BM_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('hissə, addım və fakt mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = BM_T[l]
      expect(Object.keys(t.hosp).sort()).toEqual([...HOSPITALS].sort())
      for (const k of HOSPITALS) {
        expect(Object.keys(t.zones[k]).sort(), `${l}/${k}`).toEqual([...zoneIds(k)].sort())
        expect(t.statusOn[k]).toBeTruthy()
      }
      expect(Object.keys(t.waqf).sort()).toEqual(BM_WAQF.map(p => p.id).sort())
      expect(Object.keys(t.facts).sort()).toEqual(BM_FACTS.map(p => p.id).sort())
      expect(t.partOf(2, 7)).toMatch(/2/)
      expect(t.stepOf(3, 6)).toMatch(/3/)
    }
  })
  it('ərəbcə mətndə latın hərfi yoxdur; azərbaycanca mətndə türkcə apostrof şəkilçisi yoxdur', () => {
    for (const s of strings(BM_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(BM_T.az)) expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(BM_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set()
    const lists = [BM_WAQF, BM_FACTS, ...HOSPITALS.map(k => PLANS[k].zones), HOSPITALS.map(k => ({ id: k, src: HOSP_SRC[k] }))]
    for (const list of lists) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https, yalnız ensiklopediya / arxiv / elmi jurnal; ad xarici dildədir və lang atributu var', () => {
    for (const s of Object.values(BM_SRC)) {
      expect(s.url).toMatch(/^https:\/\/((en|ar)\.wikipedia\.org\/wiki|islamansiklopedisi\.org\.tr|www\.iranicaonline\.org\/articles|www\.archnet\.org\/sites|pmc\.ncbi\.nlm\.nih\.gov\/articles)\//)
      expect(['en', 'tr', 'ar']).toContain(s.lang)
      if (s.url.includes('wikipedia.org')) expect(s.url.startsWith(`https://${s.lang}.`), s.label).toBe(true)
      expect(s.label.length).toBeGreaterThan(5)
    }
  })
  it('mənbəsiz məşhur iddialar yazılmayıb (8000 çarpayı, milyon dirhəm, çıxanda pul, gündə 4000 xəstə)', () => {
    const txt = all()
    // «8000» yalnız «yazılmayıb» qeydində ola bilər — iddia kimi yox
    const noNote = LANGS.flatMap(l => strings({ ...BM_T[l], note: '' })).join('\n')
    expect(noNote).not.toMatch(/8[ ,.]?000|ثمانية آلاف|milyon|million|миллион|مليون|4[ ,.]?000|أربعة آلاف/i)
    expect(txt).not.toMatch(/beş qızıl|five gold|пять золот|beş altın|خمس قطع/i)
  })
  it('musiqi yalnız istinadla (Dols), hədis/ayə yoxdur', () => {
    for (const l of LANGS) expect(BM_T[l].facts.music).toMatch(/Dols|Долс|دولز/)
    expect(BM_FACTS.find(f => f.id === 'music').src).toEqual(['dols'])
    expect(all()).not.toMatch(/(^|[^\p{L}])(hədis|hadith|хадис|hadis|ayə|ayah|аят|ayet)([^\p{L}]|$)/iu)
    // ərəbcə: «حديث» yalnız «müasir» (الحديث/حديثة) mənasında ola bilər — «الحديث الشريف» və «آية» yoxdur
    expect(strings(BM_T.ar).join(' ')).not.toMatch(/الحديث الشريف|حديث النبي|آية|الآية/)
  })
})

describe('plan — sxematik həndəsə', () => {
  for (const key of HOSPITALS) {
    const plan = PLANS[key]
    it(`${key}: düzbucaqlılar sahədə, növlər məlum, hər zona öz düzbucaqlılarına istinad edir`, () => {
      for (const [x, y, w, hh, kind] of plan.rects) {
        expect(KINDS).toContain(kind)
        expect(x).toBeGreaterThanOrEqual(0); expect(y).toBeGreaterThanOrEqual(0)
        expect(x + w).toBeLessThanOrEqual(420); expect(y + hh).toBeLessThanOrEqual(300)
      }
      const seen = new Set()
      for (const z of plan.zones) {
        expect(z.rects.length, z.id).toBeGreaterThan(0)
        for (const i of z.rects) { expect(plan.rects[i], `${z.id}#${i}`).toBeTruthy(); expect(seen.has(i), `${i} iki zonada`).toBe(false); seen.add(i) }
      }
    })
    it(`${key}: nömrə nişanı öz hissəsinin içində və başqa hissəyə düşmür`, () => {
      for (const z of plan.zones) {
        expect(z.rects.some(i => inRect(z.mark, plan.rects[i])), `${z.id} öz yerində`).toBe(true)
        for (const o of plan.zones) {
          if (o === z) continue
          expect(o.rects.some(i => inRect(z.mark, plan.rects[i])), `${z.id} nişanı ${o.id} üstündə`).toBe(false)
        }
      }
    })
  }
  it('Nur əd-Din: giriş qərbdə (həyətdən solda), böyük eyvan şərqdə — girişin qarşısında', () => {
    const p = PLANS.nuri
    const r = (id) => p.rects[p.zones.find(z => z.id === id).rects[0]]
    expect(r('portal')[0]).toBeLessThan(r('courtyard')[0])
    expect(r('eastIwan')[0]).toBeGreaterThan(r('courtyard')[0] + r('courtyard')[2] - 1)
    expect(r('eastIwan')[2] * r('eastIwan')[3]).toBeGreaterThan(Math.max(...[2, 3, 4].map(i => p.rects[i][2] * p.rects[i][3])))
    expect(p.north).toBe(0)
  })
  it('Qalavun: dörd eyvan, cənub-qərb dağılıb və ən genişdir, şimal oxu 45°', () => {
    const p = PLANS.mansuri
    const sw = p.rects[p.zones.find(z => z.id === 'swIwan').rects[0]]
    expect(sw[4]).toBe('ruin')
    const iwans = ['nwIwan', 'seIwan', 'neIwan'].map(id => p.rects[p.zones.find(z => z.id === id).rects[0]])
    for (const iw of iwans) expect(sw[3]).toBeGreaterThan(Math.min(iw[2], iw[3]))
    expect(p.north).toBe(45)
    expect(p.channels).toHaveLength(2)
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/bimaristan', 'en'], ['/ar/bimaristan', 'ar']]) {
    it(`${lang}: Nur əd-Din, su bağlı, 7 hissə, 6 addım, mənbələr lang ilə`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/BimaristanPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect((html.match(/data-testid="bm-chip"/g) || []).length).toBe(PLANS.nuri.zones.length)
      expect((html.match(/data-testid="bm-waqf-step"/g) || []).length).toBe(BM_WAQF.length)
      expect(html).toContain('data-water="off"')
      expect(html).toContain('data-hosp="nuri"')
      expect(html).toMatch(/data-testid="bm-panel" data-zone="portal"/)
      expect(html).toContain('aria-pressed="false" data-testid="bm-water"')
      expect(html).not.toMatch(/class="bm-svg is-water/)
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="bm-reduced"')
      for (const s of Object.values(BM_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).toMatch(/<bdi lang="tr">TDV İslâm Ansiklopedisi — Bîmâristan<\/bdi>/)
      expect(html).toMatch(/<bdi lang="ar">ويكيبيديا — البيمارستان النوري<\/bdi>/)
      expect(html).toMatch(/href="\/(ar|en)\/history"/)
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})
