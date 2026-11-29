// /zamzam — «Zəmzəm quyusu»: mətn strukturu (5 dil), hər iddianın mənbəsi, mətnlərdəki rəqəmlər = ZZ_NUM,
// kəsiyin həndəsəsi (laylar SGS-dən), paylama sxemi, hədis yalnız istinad (mətn/dərəcə/fiqh yoxdur), SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { ZZ_T } from '../../src/components/zamzam/zamzamText.js'
import {
  ZZ_SRC, ZZ_NUM, ZZ_PARTS, ZZ_SUPPLY, ZZ_HISTORY, ZZ_FACTS, ZZ_HADITH, ZZ_HADITH_LINKS, ART, LEVEL, NODES, SEGMENTS,
  depthY, layerBands, fmtNum, srcList,
} from '../../src/components/zamzam/zamzamData.js'
import { WATER_PATHS, DRAWDOWN_PX } from '../../src/components/zamzam/WellArt.jsx'
import { BOOK_DATA } from '../../src/data/hadithLibrary.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])
// Rəqəmlərin içindəki ayırıcıları sil: «10 000», «10,000», «10.000», «18,5» → 10000 / 185
const digits = (s) => s.replace(/(\d)[\s., ](?=\d)/g, '$1')
const has = (s, x) => digits(s).includes(String(x).replace('.', ''))

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(ZZ_T.az)
    for (const l of LANGS) {
      expect(shape(ZZ_T[l]), l).toEqual(ref)
      for (const s of strings(ZZ_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('hissə, addım, tarix və fakt mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = ZZ_T[l]
      expect(Object.keys(t.parts).sort()).toEqual(ZZ_PARTS.map(p => p.id).sort())
      expect(Object.keys(t.supply).sort()).toEqual(ZZ_SUPPLY.map(p => p.id).sort())
      expect(Object.keys(t.history).sort()).toEqual(ZZ_HISTORY.map(p => p.id).sort())
      expect(Object.keys(t.facts).sort()).toEqual(ZZ_FACTS.map(p => p.id).sort())
      expect(t.partOf(2, 6)).toMatch(/2/)
      expect(t.stepOf(3, 7)).toMatch(/3/)
    }
  })
  it('ərəbcə mətndə latın hərfi yoxdur; azərbaycanca mətndə türkcə apostrof şəkilçisi yoxdur', () => {
    for (const s of strings(ZZ_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(ZZ_T.az)) expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
  })
})

describe('rəqəmlər — yalnız mənbədəki (ZZ_NUM), hər dildə eyni', () => {
  it('laylar, diametr, nasos, boru, anbarlar, sisternlər, hədd', () => {
    for (const l of LANGS) {
      const t = ZZ_T[l]
      expect(has(t.parts.alluvium.name, ZZ_NUM.alluvium), l).toBe(true)
      expect(has(t.parts.weathered.name, ZZ_NUM.weathered), l).toBe(true)
      expect(has(t.parts.bedrock.name, ZZ_NUM.bedrock), l).toBe(true)
      expect(has(t.parts.opening.text, ZZ_NUM.diaMin) && has(t.parts.opening.text, ZZ_NUM.diaMax), l).toBe(true)
      expect(has(t.parts.alluvium.note, ZZ_NUM.wadiKm2), l).toBe(true)
      expect(digits(t.parts.pump.text + t.supply.well.text), l).not.toMatch(/18[.,]5/)
      expect(t.supply.pipe.note, l).toMatch(/4/)
      expect(has(t.supply.pipe.text, ZZ_NUM.pipeKm), l).toBe(true)
      expect(has(t.supply.reservoir.name, ZZ_NUM.kudaiM3) && has(t.supply.reservoir.text, ZZ_NUM.kudaiM3), l).toBe(true)
      expect(has(t.supply.madinah.text, ZZ_NUM.madinahM3), l).toBe(true)
      expect(has(t.supply.tankers.text, ZZ_NUM.tankerL), l).toBe(true)
      expect(has(t.facts.limit, ZZ_NUM.annualM3) && has(t.facts.limit, ZZ_NUM.extra1432), l).toBe(true)
      expect(has(t.facts.place, ZZ_NUM.eastOfKaaba) && has(t.facts.place, ZZ_NUM.eastOfKaabaSp), l).toBe(true)
      // dərinlik qeydi: «təxminən 30,5 m» və laylar 13,5 + 0,5 + 17 = 31
      for (const x of [ZZ_NUM.depth, ZZ_NUM.alluvium, ZZ_NUM.weathered, ZZ_NUM.bedrock, 31]) expect(has(t.depthNote, x), `${l} ${x}`).toBe(true)
    }
    expect(ZZ_NUM.alluvium + ZZ_NUM.weathered + ZZ_NUM.bedrock).toBe(31)
  })
  it('mənbələrin fərqli verdiyi rəqəmlər göstərilmir: zirzəminin dərinliyi, açılış ili tək rəqəm kimi', () => {
    for (const l of LANGS) {
      const all = digits(strings(ZZ_T[l]).join('\n'))
      expect(all, l).not.toMatch(/\b2[.,]?[57]\s?(m|м|م|metr|metre|метр)/)
      expect(ZZ_T[l].history.kudai.when, l).not.toMatch(/\d{4}/)
    }
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(ZZ_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set()
    for (const list of [ZZ_PARTS, ZZ_SUPPLY, ZZ_HISTORY, ZZ_FACTS]) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https, yalnız rəsmi/elmi və Səudiyyə mətbuatı; ad xarici dildədir və lang atributu var', () => {
    for (const s of Object.values(ZZ_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(web\.archive\.org\/web\/\d+\/http:\/\/www\.sgs\.org\.sa\/|saudipedia\.com\/en\/|www\.arabnews\.com\/)/)
      expect(s.lang).toBe('en')
      expect(s.label.length).toBeGreaterThan(5)
    }
  })
})

describe('hədis — yalnız istinad; fiqh və sağlamlıq iddiası yoxdur', () => {
  it('Buxari 3364 saytın hədis kitabxanasında «Peyğəmbərlər» (60) bölməsindədir; sunnah.com keçidi', () => {
    const hd = ZZ_HADITH.bukhari3364
    const sec = BOOK_DATA.bukhari.sections.find(s => s[0] === hd.sec)
    expect(sec?.[1]).toBe('Prophets')
    expect(hd.n).toBeGreaterThanOrEqual(sec[2]); expect(hd.n).toBeLessThanOrEqual(sec[3])
    expect(ZZ_HISTORY.find(x => x.id === 'origin').hadith).toEqual(['bukhari3364'])
    for (const l of ZZ_HADITH_LINKS) { expect(l.url).toBe('https://sunnah.com/bukhari:3364'); expect(l.lang).toBe('en') }
  })
  it('mətnlərdə hədisin sözləri, dərəcəsi, fiqh və şəfa iddiası yoxdur', () => {
    const all = LANGS.flatMap(l => strings(ZZ_T[l])).join('\n')
    expect(all).not.toMatch(/sahih (hadith|isnad)|\bhasan\b|həsən|хасан|daif|zəif|zayıf|слаб|ضعيف|إسناده|Albani|Albânî|Албани|الألباني/i)
    expect(all).not.toMatch(/Jibril|Gabriel|Cəbrayıl|Cəbrail|Джибрил|Cebrail|جبريل|angel|ангел|mələk|\bmelek/i)
    expect(all).not.toMatch(/\bsunnah\b|sünnə|сунн|sünnet|niyyət|intention|намерен|\bniyet|qiblə|qibla|кибл|kıble|القبلة|يُسنّ|يسن /i)
    expect(all).not.toMatch(/\bcure\b|heal|şəfa|исцел|лечеб|şifa|شفاء|detox|antioxid/i)
    expect(all).not.toMatch(/زمّي|zummi|zomë|zome/i)
  })
  it('istinad cümləsi yalnız neytral: «İslam mənbələri … bağlayır», kitabın adı', () => {
    expect(ZZ_T.az.history.origin.text).toMatch(/Səhih əl-Buxari/)
    expect(ZZ_T.en.history.origin.text).toMatch(/Sahih al-Bukhari/)
    expect(ZZ_T.ar.history.origin.text).toMatch(/صحيح البخاري/)
    for (const l of LANGS) expect(ZZ_T[l].history.origin.text.length, l).toBeLessThan(170)
  })
})

describe('kəsik — həndəsə (SGS layları)', () => {
  const bands = layerBands()
  it('laylar bitişikdir, qalınlıqları mənbədəki kimi, dib viewBox-un içindədir', () => {
    expect(bands.map(b => b.id)).toEqual(['alluvium', 'weathered', 'bedrock'])
    expect(bands[0].from).toBe(0)
    for (let i = 1; i < bands.length; i++) { expect(bands[i].from).toBe(bands[i - 1].to); expect(bands[i].y0).toBe(bands[i - 1].y1) }
    expect(bands.map(b => b.to - b.from)).toEqual([ZZ_NUM.alluvium, ZZ_NUM.weathered, ZZ_NUM.bedrock])
    expect(depthY(0)).toBe(ART.top)
    expect(bands[2].y1).toBeLessThan(ART.h)
    expect(ART.surface).toBeLessThan(ART.top)
  })
  it('şərti su səviyyəsi: nasosla enir, boru suyun içində qalır, hədd allüviumda', () => {
    const low = LEVEL.rest + LEVEL.drawdown
    expect(low).toBeLessThan(LEVEL.pipeEnd)
    expect(LEVEL.pipeEnd).toBeLessThan(LEVEL.threshold)
    expect(LEVEL.threshold).toBeLessThan(ZZ_NUM.alluvium)
    expect(DRAWDOWN_PX).toBe(LEVEL.drawdown * ART.k)
  })
  it('su xətləri artan gecikmə ilə: quyu → nasos → Kudai', () => {
    expect(Object.keys(WATER_PATHS)).toEqual(['riser', 'outlet'])
    expect(WATER_PATHS.outlet.delay).toBeGreaterThan(WATER_PATHS.riser.delay)
    for (const w of Object.values(WATER_PATHS)) expect(w.d).toMatch(/^M\d/)
  })
})

describe('paylama sxemi', () => {
  it('düyünlər ZZ_SUPPLY ilə eyni, viewBox-un içində; seqmentlər üfüqi və ya şaquli', () => {
    expect(Object.keys(NODES)).toEqual(ZZ_SUPPLY.map(s => s.id))
    for (const { x, y } of Object.values(NODES)) { expect(x).toBeGreaterThan(20); expect(x).toBeLessThan(470); expect(y).toBeGreaterThan(30); expect(y).toBeLessThan(190) }
    for (const s of SEGMENTS) expect(s.x0 === s.x1 || s.y0 === s.y1).toBe(true)
  })
})

describe('fmtNum — dilə görə rəqəm (Intl yoxdur)', () => {
  it('ondalıq və minliklər', () => {
    expect(fmtNum(13.5, 'az')).toBe('13,5')
    expect(fmtNum(13.5, 'en')).toBe('13.5')
    expect(fmtNum(13.5, 'ar')).toBe('13.5')
    expect(fmtNum(10000, 'en')).toBe('10,000')
    expect(fmtNum(10000, 'tr')).toBe('10.000')
    expect(fmtNum(10000, 'az')).toBe('10 000')
    expect(fmtNum(31, 'ru')).toBe('31')
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/zamzam', 'en'], ['/ar/zamzam', 'ar'], ['/zamzam', 'az']]) {
    it(`${lang}: nasos dayanıb, 6 hissə, 7 addım, 9 tarix, mənbələr lang ilə`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: ZamzamPage } = await import('../../src/pages/ZamzamPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(ZamzamPage, { setPage: () => {} }))))
      expect((html.match(/data-testid="zz-chip"/g) || []).length).toBe(ZZ_PARTS.length)
      expect((html.match(/data-testid="zz-supply-step"/g) || []).length).toBe(ZZ_SUPPLY.length)
      expect((html.match(/data-testid="zz-hist"/g) || []).length).toBe(ZZ_HISTORY.length)
      expect(html).toContain('data-pump="off"')
      expect(html).toContain('data-testid="zz-panel" data-part="opening"')
      expect(html).toContain('data-testid="zz-supply-panel" data-step="well"')
      expect(html).toContain('aria-pressed="false" data-testid="zz-pump"')
      expect(html).not.toMatch(/class="zz-svg is-pump/)
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="zz-reduced"')
      for (const s of Object.values(ZZ_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).toMatch(/<bdi lang="en">Saudi Geological Survey — Zamzam Studies and Research Centre \(archive, 2013\)<\/bdi>/)
      expect(html).toMatch(/href="\/(ar\/|en\/)?hadith-library#bukhari\/60\/3364"/)
      expect(html).toContain('https://sunnah.com/bukhari:3364')
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})
