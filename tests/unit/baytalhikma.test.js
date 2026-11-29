// /bayt-al-hikma — «Beytül-Hikmə və tərcümə hərəkatı»: mətn strukturu (5 dil), hər iddianın mənbəsi, mübahisənin
// iki tərəfi (Gutas daxil), xəritə həndəsəsi (nöqtələr quruda, yollar xəritənin içində), əyri riyaziyyatı, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { BH_T } from '../../src/components/baytalhikma/bhText.js'
import {
  BH_SRC, BH_LANGS, BH_NODES, BH_PATHS, BH_ERAS, BH_DEBATE, BH_FACTS, MAP, SEAS, ISLANDS, project, onLand, inPoly,
  nodePoint, quad, quadAt, pathSegments, pointAlong, srcList,
} from '../../src/components/baytalhikma/bhData.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])
const all = () => LANGS.flatMap(l => strings(BH_T[l])).join('\n')

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(BH_T.az)
    for (const l of LANGS) {
      expect(shape(BH_T[l]), l).toEqual(ref)
      for (const s of strings(BH_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('yol, dil, nöqtə, mübahisə və fakt mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = BH_T[l]
      expect(Object.keys(t.paths).sort()).toEqual(BH_PATHS.map(p => p.id).sort())
      expect(Object.keys(t.langs).sort()).toEqual([...BH_LANGS].sort())
      expect(Object.keys(t.nodes).sort()).toEqual(Object.keys(BH_NODES).sort())
      expect(Object.keys(t.eras).sort()).toEqual([...BH_ERAS].sort())
      expect(Object.keys(t.debate).sort()).toEqual(BH_DEBATE.map(d => d.id).sort())
      expect(Object.keys(t.facts).sort()).toEqual(BH_FACTS.map(d => d.id).sort())
      expect(t.pathOf(2, 9)).toMatch(/2/)
    }
  })
  it('ərəbcə mətndə latın hərfi yoxdur; azərbaycanca mətndə türkcə apostrof şəkilçisi yoxdur', () => {
    for (const s of strings(BH_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(BH_T.az)) expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
  })
})

describe('mənbələr və neytrallıq', () => {
  const ids = Object.keys(BH_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set()
    for (const list of [BH_PATHS, BH_DEBATE, BH_FACTS]) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https, yalnız ensiklopediya; ad xarici dildədir və lang atributu var', () => {
    for (const s of Object.values(BH_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(en\.wikipedia\.org\/wiki|islamansiklopedisi\.org\.tr|www\.iranicaonline\.org\/articles|plato\.stanford\.edu\/entries)\//)
      expect(['en', 'tr']).toContain(s.lang)
      expect(s.label.length).toBeGreaterThan(5)
    }
  })
  it('mübahisə: hər iki baxış var, tənqidi baxışda Gutas adı və SEP mənbəsi, hökm verilmir', () => {
    expect(BH_DEBATE.map(d => d.id)).toEqual(['tradition', 'critique', 'common'])
    expect(BH_DEBATE.find(d => d.id === 'critique').src).toContain('sep')
    expect(BH_DEBATE.find(d => d.id === 'tradition').src).toContain('tdvBh')
    for (const l of LANGS) expect(BH_T[l].debate.critique.text).toMatch(/Qutas|Gutas|Гутас|غوتاس/)
  })
  it('rəvayətlər fakt kimi yazılmayıb (qızılla çəkmək, 300 000 dinar); hədis/ayə yoxdur', () => {
    const noNote = LANGS.flatMap(l => strings({ ...BH_T[l], note: '' })).join('\n')
    expect(noNote).not.toMatch(/qızıl|in gold|золот|altınla|ağırlığınca altın|ذهبًا|بالذهب/i)
    expect(all()).not.toMatch(/300[ ,.]?000|ثلاثمئة ألف/)
    expect(all()).not.toMatch(/(^|[^\p{L}])(hədis|hadith|хадис|hadis|ayə|ayah|аят|ayet)([^\p{L}]|$)/iu)
  })
  it('Kəlilə yolu Bəsrədə bitir (İbn əl-Müqəffə Bağdad tikilməzdən əvvəl vəfat edib); Optika — yalnız Palermo', () => {
    expect(BH_PATHS.find(p => p.id === 'kalila').nodes.at(-1)).toBe('basra')
    expect(BH_PATHS.find(p => p.id === 'optics').nodes).toEqual(['palermo'])
    for (const l of LANGS) expect(BH_T[l].paths.kalila.note).toMatch(/757/)
  })
})

describe('xəritə — sxematik proyeksiya', () => {
  it('proyeksiya: başlanğıc nöqtə (0,0), en miqyası 1/cos(35°)', () => {
    expect(project(MAP.lat0, MAP.lon0)).toEqual([0, 0])
    expect(MAP.ky / MAP.kx).toBeCloseTo(1 / Math.cos((35 * Math.PI) / 180), 6)
    expect(MAP.h).toBe(Math.round((MAP.lat0 - MAP.lat1) * MAP.ky))
  })
  it('hər nöqtə xəritənin içində və quruda (Palermo — Siciliya adasında)', () => {
    for (const id of Object.keys(BH_NODES)) {
      const [x, y] = nodePoint(id)
      expect(x, id).toBeGreaterThan(10); expect(x).toBeLessThan(MAP.w - 10)
      expect(y, id).toBeGreaterThan(10); expect(y).toBeLessThan(MAP.h - 10)
      expect(onLand([x, y]), `${id} quruda`).toBe(true)
    }
    expect(inPoly(nodePoint('palermo'), ISLANDS.sicily)).toBe(true)
    expect(inPoly(nodePoint('palermo'), SEAS.mediterranean)).toBe(true)
  })
  it('dənizlərin nöqtələri: Aralıq dənizinin ortası, Qara dəniz, Xəzər, Ərəbistan dənizi — suda', () => {
    for (const [lat, lon] of [[35, 18], [43, 34], [42, 51], [16, 62], [27, 51]]) expect(onLand(project(lat, lon)), `${lat},${lon}`).toBe(false)
    for (const [lat, lon] of [[24, 45], [35, 38], [32, 53]]) expect(onLand(project(lat, lon)), `${lat},${lon}`).toBe(true)
  })
  it('yollar: nöqtələr mövcuddur, dil sayı = nöqtə sayı (tək nöqtədə 2 dil), dövr məlumdur', () => {
    for (const p of BH_PATHS) {
      expect(BH_ERAS).toContain(p.era)
      for (const n of p.nodes) expect(BH_NODES[n], `${p.id}/${n}`).toBeTruthy()
      for (const l of p.langs) expect(BH_LANGS).toContain(l)
      expect(p.langs.length, p.id).toBe(p.nodes.length === 1 ? 2 : p.nodes.length)
      if (p.era === 'abbasid') expect(p.langs.at(-1)).toBe('arb')
      else expect(p.langs.at(-1)).toBe('la')
    }
  })
  it('əyrilər: uclar düz, orta nöqtə xəritənin içində; pointAlong uclarda başlayıb bitir', () => {
    const a = [0, 0], b = [100, 0]
    const q = quad(a, b, 0.2)
    expect(quadAt(q, 0)).toEqual(a); expect(quadAt(q, 1)).toEqual(b)
    expect(q.d).toMatch(/^M0 0 Q50 20 100 0$/)
    for (const p of BH_PATHS) {
      const segs = pathSegments(p)
      expect(segs.length).toBe(Math.max(0, p.nodes.length - 1))
      if (!segs.length) { expect(pointAlong(segs, 0.5)).toBeNull(); continue }
      expect(pointAlong(segs, 0)).toEqual(nodePoint(p.nodes[0]))
      expect(pointAlong(segs, 1)).toEqual(nodePoint(p.nodes.at(-1)))
      for (let u = 0; u <= 1; u += 0.05) {
        const [x, y] = pointAlong(segs, u)
        expect(x, `${p.id}@${u}`).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(MAP.w)
        expect(y, `${p.id}@${u}`).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(MAP.h)
      }
    }
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/bayt-al-hikma', 'en'], ['/ar/bayt-al-hikma', 'ar']]) {
    it(`${lang}: birinci kitab seçilib, animasiya sinfi yoxdur, 9 kitab, 3 baxış, mənbələr lang ilə`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/BaytAlHikmaPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect((html.match(/data-testid="bh-chip"/g) || []).length).toBe(BH_PATHS.length)
      expect((html.match(/data-view="/g) || []).length).toBe(BH_DEBATE.length)
      expect(html).toContain('data-testid="bh-map" data-path="euclid"')
      expect(html).toContain('data-testid="bh-panel" data-path="euclid"')
      expect(html).not.toContain('is-anim')
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="bh-reduced"')
      for (const s of Object.values(BH_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).toMatch(/<bdi lang="tr">TDV İslâm Ansiklopedisi — Beytülhikme<\/bdi>/)
      expect(html).toMatch(/href="\/(ar|en)\/history"/)
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})
