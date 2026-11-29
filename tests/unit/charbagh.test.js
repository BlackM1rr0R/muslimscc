// /charbagh — «Çahar bağ — İslam bağçası»: mətn strukturu (5 dil), hər iddianın mənbəsi, plan həndəsəsi
// (arxlar, hovuzlar, ləklər, ağaclar viewBox-da və bir-birinə girmir, suyun yolu ardıcıl), kəhriz kəsiyi,
// ayə/hədis yoxdur, canlı varlıq yoxdur, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { CB_T } from '../../src/components/charbagh/charbaghText.js'
import { CB_SRC, CB_PRESETS, CB_QANAT, CB_HISTORY, CB_FACTS, CB_PARADISE, srcList } from '../../src/components/charbagh/charbaghData.js'
import {
  VB, PRESET_IDS, layoutOf, initialState, toggleBed, dirOf, channelRect, poolBox, bedTrees, bedSubPath, jetDelay, runLine,
  QANAT, yAt, qanatShafts, polyPoints,
} from '../../src/components/charbagh/charbaghGeom.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])
const inside = (r, x, y, pad = 0) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad
// İki düzbucaqlı kəsişirmi (sərhəddə toxunmaq kəsişmə deyil)
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
// Düzbucaqlı dairə ilə kəsişirmi (dairəvi/çoxbucaqlı hovuzlar — xarici radius)
const hitsCircle = (b, cx, cy, r) => Math.hypot(Math.max(b.x - cx, 0, cx - b.x - b.w), Math.max(b.y - cy, 0, cy - b.y - b.h)) < r

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(CB_T.az)
    for (const l of LANGS) {
      expect(shape(CB_T[l]), l).toEqual(ref)
      for (const s of strings(CB_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('nümunə, kəhriz, tarix və fakt mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = CB_T[l]
      expect(Object.keys(t.presets)).toEqual(CB_PRESETS.map(p => p.id))
      expect(Object.keys(t.qanat)).toEqual(CB_QANAT.map(p => p.id))
      expect(Object.keys(t.hist)).toEqual(CB_HISTORY.map(p => p.id))
      expect(Object.keys(t.facts).sort()).toEqual(CB_FACTS.map(p => p.id).sort())
      expect(t.presetOf(2, 6)).toMatch(/2/)
      expect(t.bed(3)).toMatch(/3/)
      for (const id of PRESET_IDS) for (const k of ['name', 'short', 'place', 'text', 'note', 'flow']) expect(t.presets[id][k], `${l}.${id}.${k}`).toBeTruthy()
    }
  })
  it('ərəbcə və rusca mətndə latın sözü yoxdur; azərbaycanca mətndə â/î/û və türkcə apostrof şəkilçisi yoxdur', () => {
    for (const s of strings(CB_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(CB_T.ru)) expect(s, s).not.toMatch(/(^|[\s(«])(the|and|of)(?=[\s,.)»])/i)
    for (const s of strings(CB_T.az)) {
      expect(s, s).not.toMatch(/[âîû]/)
      expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
    }
    for (const s of strings(CB_T.en)) expect(s, s).not.toMatch(/[əƏ]|[а-яё]{3,}/iu)
  })
  it('status cümlələri sxemi təsvir edir («Bu sxemdə…»)', () => {
    const lead = { az: 'Bu sxemdə', en: 'In this scheme', ru: 'В этой схеме', tr: 'Bu şemada', ar: 'في هذا المخطط' }
    for (const l of LANGS) for (const id of PRESET_IDS) expect(CB_T[l].presets[id].flow.startsWith(lead[l]), `${l}.${id}`).toBe(true)
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(CB_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set()
    for (const list of [CB_PRESETS, CB_QANAT, CB_HISTORY, CB_FACTS, [{ id: 'paradise', ...CB_PARADISE }]]) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https və yalnız etibarlı mənbələr; ad xarici dildədir, lang atributu var', () => {
    for (const s of Object.values(CB_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(whc\.unesco\.org\/en\/list\/\d+\/|www\.iranicaonline\.org\/articles\/|islamansiklopedisi\.org\.tr\/|en\.wikipedia\.org\/wiki\/)/)
      expect(['en', 'tr']).toContain(s.lang)
      if (s.url.includes('wikipedia.org')) expect(s.url.startsWith(`https://${s.lang}.`), s.label).toBe(true)
      expect(s.label.length).toBeGreaterThan(5)
    }
  })
  it('fərqli mənbələr neytral göstərilir: Fin bağının banisi və suyu', () => {
    for (const l of LANGS) {
      const n = CB_T[l].presets.fin.note
      expect(n).toMatch(/1629–1642/)
      expect(CB_PRESETS.find(p => p.id === 'fin').src).toEqual(expect.arrayContaining(['irFin', 'wFin', 'tdvBahce']))
    }
  })
})

describe('dini mətn — ayə və hədis yoxdur, canlı varlıq çəkilmir', () => {
  const all = LANGS.flatMap(l => strings(CB_T[l])).join('\n')
  it('ayə/hədis mətni, istinadı və dərəcəsi yoxdur', () => {
    expect(all).not.toMatch(/[ً-ْ]{3,}|﴿|﴾/) // hərəkəli ayə mətni, ayə mötərizəsi
    expect(all).not.toMatch(/\b\d{1,3}:\d{1,3}\b/) // ayə istinadı (sura:ayə)
    expect(all).not.toMatch(/hədis|hadith|хадис|hadis|sahih|səhih|сахих|صحيح|zəif|ضعيف|Albani/i)
    // ərəbcə «حديث» — yalnız ayrıca söz kimi («حديثة» — «müasir» sözü deyil)
    expect(strings(CB_T.ar).join(' ')).not.toMatch(/(^|[\s«])(ال)?(حديث|أحاديث)(?=[\s»،.]|$)/)
    expect(all).not.toMatch(/Seyhan|Ceyhan|Sayhan|Jayhan|Сейхун|Джейхун|سيحان|جيحان/i)
  })
  it('Aslanlı həyətdə heykəllər çəkilmir — qeyd 5 dildə var', () => {
    const plain = { az: 'sadə hovuz', en: 'plain basin', ru: 'простая чаша', tr: 'sade bir havuz', ar: 'حوضًا بسيطًا' }
    for (const l of LANGS) expect(CB_T[l].presets.lions.note, l).toContain(plain[l])
  })
})

describe('plan həndəsəsi', () => {
  it('6 nümunə, ilkin vəziyyət nümunənin özünündür və yeni massivdir', () => {
    expect(PRESET_IDS).toEqual(CB_PRESETS.map(p => p.id))
    for (const id of PRESET_IDS) {
      const L = layoutOf(id), s = initialState(id)
      expect(s.beds).toHaveLength(L.beds.length)
      expect(s.beds).not.toBe(L.defaults.beds)
      expect(toggleBed(s.beds, 0)[0]).toBe(!s.beds[0])
      expect(toggleBed(s.beds, 0)).not.toBe(s.beds)
    }
    expect(layoutOf('yoxdur')).toBe(layoutOf('classic'))
    expect(initialState('lions').beds.every(b => !b)).toBe(true) // bu gün mərmər döşəmə
  })
  for (const id of PRESET_IDS) {
    it(`${id}: hər şey viewBox-da, ləklər arx/hovuz/köşklə kəsişmir, ağaclar ləkdədir`, () => {
      const L = layoutOf(id)
      const box = { x: 0, y: 0, w: VB, h: VB }
      const wet = [...L.channels.map(channelRect), ...L.pools.map(poolBox)]
      const wetRects = [...L.channels.map(channelRect), ...L.pools.filter(p => p.kind === 'rect').map(poolBox)]
      for (const r of wet) { expect(inside(box, r.x, r.y) && inside(box, r.x + r.w, r.y + r.h), id).toBe(true) }
      for (const c of L.channels) expect(c.x1 === c.x2 || c.y1 === c.y2, `${id}.${c.id} düzdür`).toBe(true)
      for (const f of L.feeds) for (const [x, y] of f.pts) expect(inside(box, x, y), `${id}.${f.id}`).toBe(true)
      L.beds.forEach((b, i) => {
        expect(inside(L.wall, b.x, b.y) && inside(L.wall, b.x + b.w, b.y + b.h), `${id} lək ${i} hasarın içində`).toBe(true)
        for (const r of wetRects) expect(overlap(b, r), `${id} lək ${i} suyla kəsişir`).toBe(false)
        for (const p of L.pools.filter(q => q.kind !== 'rect')) expect(hitsCircle(b, p.cx, p.cy, p.r), `${id} lək ${i} hovuz ${p.id}`).toBe(false)
        for (const v of L.pavilions) expect(overlap(b, { x: v.cx - v.w / 2, y: v.cy - v.h / 2, w: v.w, h: v.h }), `${id} lək ${i} köşklə`).toBe(false)
        const tr = bedTrees(b, L.plant)
        expect(tr.length).toBeGreaterThan(0)
        for (const p of tr) expect(inside(b, p.x, p.y), `${id} ağac`).toBe(true)
        expect(bedTrees(b, L.plant)).toEqual(tr) // deterministik
      })
      for (const j of L.jets) expect(wet.some(r => inside(r, j.x, j.y, 3)), `${id} fəvvarə (${j.x},${j.y}) suyun içində`).toBe(true)
    })
    it(`${id}: suyun yolu — mənbədən başlayır, gecikmələr ardıcıl, fəvvarələr ən sonda`, () => {
      const L = layoutOf(id)
      expect(L.feeds.length).toBeGreaterThan(0)
      expect(Math.min(...L.feeds.map(f => f.delay))).toBe(0)
      const first = L.feeds[0].pts[0]
      expect(first).toEqual([L.source.x, L.source.y])
      const later = [...L.channels, ...L.pools]
      for (const x of later) expect(x.delay, `${id}.${x.id}`).toBeGreaterThan(0)
      expect(jetDelay(L)).toBeGreaterThan(Math.max(...later.map(x => x.delay)))
      // hər arx ya bir qidalandırıcının sonundan, ya da ondan əvvəl dolan hovuzun kənarından başlayır
      for (const c of L.channels) {
        const fromFeed = L.feeds.some(f => { const [x, y] = f.pts[f.pts.length - 1]; return Math.hypot(x - c.x1, y - c.y1) <= 12 })
        const fromPool = L.pools.some(p => p.delay < c.delay && inside(poolBox(p), c.x1, c.y1, 4))
        const prevChan = L.channels.some(o => o !== c && o.delay < c.delay && Math.hypot(o.x2 - c.x1, o.y2 - c.y1) <= 30)
        expect(fromFeed || fromPool || prevChan, `${id}.${c.id} suyu haradan alır`).toBe(true)
      }
    })
  }
  it('istiqamət və axın ştrixi', () => {
    expect(dirOf({ x1: 0, y1: 5, x2: 10, y2: 5 })).toBe('e')
    expect(dirOf({ x1: 10, y1: 5, x2: 0, y2: 5 })).toBe('w')
    expect(dirOf({ x1: 5, y1: 0, x2: 5, y2: 10 })).toBe('s')
    expect(dirOf({ x1: 5, y1: 10, x2: 5, y2: 0 })).toBe('n')
    expect(runLine({ x1: 0, y1: 5, x2: 10, y2: 5 })).toBe('M-16 5 L10 5')
    expect(runLine({ x1: 5, y1: 10, x2: 5, y2: 0 })).toBe('M5 26 L5 0')
    expect(channelRect({ x1: 200, y1: 48, x2: 200, y2: 176, w: 10 })).toEqual({ x: 195, y: 48, w: 10, h: 128 })
    expect(polyPoints(0, 0, 10, 8).split(' ')).toHaveLength(8)
  })
  it('Tac: türbə bağın mərkəzində deyil, şimal ucundadır; ləklər 2×2 bölünür', () => {
    const L = layoutOf('taj')
    const tomb = L.pavilions.find(v => v.kind === 'tomb')
    expect(tomb.cy + tomb.h / 2).toBeLessThan(L.wall.y)
    expect(bedSubPath(L.beds[0]).match(/M/g)).toHaveLength(2)
    expect(bedSubPath(layoutOf('classic').beds[0])).toBe('')
  })
  it('Mərsin həyəti dörd hissəli deyil: iki lək, bir uzun hovuz', () => {
    const L = layoutOf('myrtles')
    expect(L.beds).toHaveLength(2)
    const long = L.pools.find(p => p.kind === 'rect')
    expect(long.h / long.w).toBeGreaterThan(3)
  })
})

describe('kəhriz kəsiyi', () => {
  it('quyular yer səthindən tunelə qədər; tunel yerdən az mailli və çıxışda yerlə görüşür', () => {
    for (const s of qanatShafts()) expect(s.bottom).toBeGreaterThan(s.top)
    const [[x0, y0], [x1, y1]] = QANAT.tunnel
    expect(yAt(QANAT.ground, x1)).toBeCloseTo(y1, 1)
    expect((y1 - y0) / (x1 - x0)).toBeLessThan((yAt(QANAT.ground, x1) - yAt(QANAT.ground, x0)) / (x1 - x0))
    expect(yAt(QANAT.ground, 0)).toBe(40)
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/charbagh', 'en'], ['/ar/charbagh', 'ar'], ['/charbagh', 'az']]) {
    it(`${lang}: su bağlı, klassik nümunə, 6 nümunə, 4 lək, mənbələr lang ilə`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: CharbaghPage } = await import('../../src/pages/CharbaghPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(CharbaghPage, { setPage: () => {} }))))
      expect((html.match(/data-testid="cb-preset"/g) || []).length).toBe(CB_PRESETS.length)
      expect((html.match(/data-testid="cb-bed"/g) || []).length).toBe(4)
      expect(html).toContain('data-flow="off"')
      expect(html).toContain('data-testid="cb-panel" data-preset="classic"')
      expect(html).toContain('aria-pressed="false" data-testid="cb-flow"')
      expect(html).not.toMatch(/class="cb-svg is-flow/)
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="cb-reduced"')
      for (const s of Object.values(CB_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).toMatch(/<bdi lang="tr">TDV İslâm Ansiklopedisi — Bahçe<\/bdi>/)
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})
