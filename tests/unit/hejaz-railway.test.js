// /hejaz-railway — «Hicaz dəmir yolu»: mətn strukturu (5 dil), hər iddianın mənbəsi, xəritə həndəsəsi,
// tikinti illəri (TDV), qatarın hərəkət modeli, karvan/qatar müqayisəsi (yalnız mənbə rəqəmləri), SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { HJ_T } from '../../src/components/hejaz/hejazText.js'
import {
  HJ_SRC, HJ_STATIONS, HJ_ORDER, HJ_YEARS, HJ_FACTS, HJ_TODAY, HJ_COMPARE, MAP, proj, builtIndex, haifaBuilt,
  pointAt, stationIndexAt, STATION_AT, LINE_PTS, raceAt, TRAIN_SHARE, srcList,
} from '../../src/components/hejaz/hejazData.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o('X', 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(HJ_T.az)
    for (const l of LANGS) {
      expect(shape(HJ_T[l]), l).toEqual(ref)
      for (const s of strings(HJ_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('stansiya, il, fakt və «bu gün» mətnləri məlumatla uyğundur; qatarın yeri bütöv ifadədir', () => {
    for (const l of LANGS) {
      const t = HJ_T[l]
      expect(Object.keys(t.stations).sort()).toEqual([...HJ_ORDER].sort())
      expect(Object.keys(t.years).map(Number).sort()).toEqual(HJ_YEARS.map(y => y.year).sort())
      expect(Object.keys(t.facts).sort()).toEqual(HJ_FACTS.map(f => f.id).sort())
      expect(Object.keys(t.today).sort()).toEqual(HJ_TODAY.map(f => f.id).sort())
      for (const y of HJ_YEARS) expect(t.years[y.year], `${l} ${y.year}`).toMatch(new RegExp(`^${y.year}:`))
      expect(t.trainAt(t.stations.maan.name)).toContain(t.stations.maan.name)
      expect(t.km(460)).toMatch(/460/)
      expect(t.stationOf(2, 9)).toMatch(/2/)
    }
  })
  it('ərəbcədə və rusca latın sözü yoxdur', () => {
    for (const s of strings(HJ_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    // Rum rəqəmləri (II, XX) istisnadır
    for (const s of strings(HJ_T.ru)) expect(s.replace(/(^|[ (])[IVXLC]+(?=[ ,.)]|$)/g, ' '), s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(HJ_T.az)) expect(s, s).not.toMatch(/[âîû]/)
  })
  it('neytral tarix: siyasi qiymət, şəxs mühakiməsi və hədis/ayə yoxdur', () => {
    const all = LANGS.flatMap(l => strings(HJ_T[l])).join('\n')
    expect(all).not.toMatch(/Lawrence|Лоуренс|لورنس|Pan-?Islam|панислам|panislam|الجامعة الإسلامية|propaganda|пропаганд/i)
    expect(all).not.toMatch(/hadith|hədis|хадис|حديث|hadis|﴿/i)
  })
  it('rəy düzəlişləri: mənbəsiz Qadam/2004/2008 və «2011-ə qədər» yoxdur; tarixlər öz mənbəsinə aid edilir', () => {
    const all = LANGS.flatMap(l => strings(HJ_T[l])).join('\n')
    expect(all).not.toMatch(/Qadam|Qədəm|Кадам|Kadem|القدم|2011|2004|вакуф/)
    expect(HJ_T.en.stations.medina.text).toMatch(/Jordan Hejaz Railway dates the first pilgrim train to 24 August 1908.*Tentative List.*28 August/)
    expect(HJ_TODAY.find(x => x.id === 'damascus').src).toEqual(['wDamascus'])
    expect(HJ_STATIONS.find(s => s.id === 'tabuk')).toMatchObject({ year: 1906 })
    expect(HJ_STATIONS.find(s => s.id === 'tabuk').src).toContain('unescoTl')
    expect(HJ_FACTS.find(f => f.id === 'war').src).toContain('unescoTl')
    expect(HJ_STATIONS.find(s => s.id === 'medina').src).toContain('jhr')
  })
  it('rəqəmlər mənbədəki kimi və fərqlər açıq yazılır', () => {
    for (const l of LANGS) {
      const t = HJ_T[l]
      expect(t.caravanValue).toMatch(/40/)
      expect(t.trainValue).toMatch(/72/)
      expect(t.compareNote).toMatch(/45/)
      expect(t.compareNote).toMatch(/4–5/)
      expect(t.stations.medina.text).toMatch(/24/)
      expect(t.stations.medina.text).toMatch(/28/)
      expect(t.facts.funding).toMatch(/18/)
    }
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(HJ_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set()
    const cmp = Object.values(HJ_COMPARE).map((c, i) => ({ id: `cmp${i}`, src: c.src }))
    for (const list of [HJ_STATIONS, HJ_FACTS, HJ_TODAY, cmp]) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https, lang atributu var', () => {
    for (const s of Object.values(HJ_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(en\.wikipedia\.org\/wiki\/|islamansiklopedisi\.org\.tr\/|www\.britannica\.com\/|whc\.unesco\.org\/|jhr\.gov\.jo\/)/)
      expect(['en', 'tr', 'ar']).toContain(s.lang)
    }
  })
})

describe('xəritə və tikinti illəri', () => {
  it('proyeksiya: bütün stansiyalar xəritənin içindədir, cənuba doğru düzülüb', () => {
    for (const s of HJ_STATIONS) {
      const [x, y] = proj(s.ll)
      expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(MAP.w)
      expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(MAP.h)
    }
    for (let i = 1; i < LINE_PTS.length; i++) expect(LINE_PTS[i][1]).toBeGreaterThan(LINE_PTS[i - 1][1])
    expect(HJ_ORDER[0]).toBe('damascus')
    expect(HJ_ORDER[HJ_ORDER.length - 1]).toBe('medina')
  })
  it('TDV illəri: Əmman 1903, Maan 1904 (km 460), Müdəvvərə 1905, Mədain-Saleh 1906, əl-Üla 1907, Mədinə 1908', () => {
    const y = Object.fromEntries(HJ_STATIONS.map(s => [s.id, s.year]))
    expect(y).toMatchObject({ amman: 1903, maan: 1904, mudawwara: 1905, madain: 1906, ula: 1907, medina: 1908 })
    expect(HJ_STATIONS.find(s => s.id === 'maan').km).toBe(460)
    for (const s of HJ_STATIONS) if (s.year) expect(HJ_YEARS.find(x => x.reach === s.id)?.year ?? s.year).toBe(s.year)
    for (let i = 1; i < HJ_YEARS.length; i++) expect(HJ_YEARS[i].year).toBeGreaterThan(HJ_YEARS[i - 1].year)
  })
  it('builtIndex: il artdıqca xətt uzanır; Hayfa qolu 1905-dən', () => {
    expect(builtIndex(1900)).toBe(0)
    expect(builtIndex(1904)).toBe(HJ_ORDER.indexOf('maan'))
    expect(builtIndex(1908)).toBe(HJ_ORDER.length - 1)
    expect(builtIndex(1999)).toBe(HJ_ORDER.length - 1)
    for (let i = 1; i < HJ_YEARS.length; i++) expect(builtIndex(HJ_YEARS[i].year)).toBeGreaterThan(builtIndex(HJ_YEARS[i - 1].year))
    expect(haifaBuilt(1904)).toBe(false)
    expect(haifaBuilt(1905)).toBe(true)
  })
  it('qatar: pointAt kənarlarda stansiyalara düşür, stationIndexAt monotondur', () => {
    expect(pointAt(0)).toMatchObject({ x: LINE_PTS[0][0], y: LINE_PTS[0][1] })
    const end = pointAt(1)
    expect(end.x).toBeCloseTo(LINE_PTS[LINE_PTS.length - 1][0], 0)
    expect(end.y).toBeCloseTo(LINE_PTS[LINE_PTS.length - 1][1], 0)
    expect(pointAt(-1)).toEqual(pointAt(0))
    expect(STATION_AT[0]).toBe(0)
    expect(STATION_AT[STATION_AT.length - 1]).toBeCloseTo(1, 6)
    let last = 0
    for (let p = 0; p <= 1.0001; p += 0.01) { const k = stationIndexAt(p); expect(k).toBeGreaterThanOrEqual(last); last = k }
    expect(stationIndexAt(1)).toBe(HJ_ORDER.length - 1)
  })
  it('karvan və qatar: eyni miqyas, qatar 3/40-da çatır, karvan 40-cı gündə', () => {
    expect(TRAIN_SHARE).toBeCloseTo(3 / 40, 6)
    expect(raceAt(0)).toMatchObject({ caravan: 0, train: 0, trainIn: false, done: false, day: 1 })
    expect(raceAt(0.05).trainIn).toBe(false)
    expect(raceAt(0.08)).toMatchObject({ trainIn: true, done: false })
    expect(raceAt(0.5).train).toBeCloseTo(TRAIN_SHARE, 6)
    expect(raceAt(1)).toMatchObject({ caravan: 1, done: true, day: 40 })
    expect(raceAt(2).caravan).toBe(1)
    expect(HJ_COMPARE.train.hours).toBe(72)
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/hejaz-railway', 'en'], ['/ar/hejaz-railway', 'ar']]) {
    it(`${lang}: 1908, qatar Dəməşqdə, 9 stansiya, 7 il, zolaqlar tam, mənbələr`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/HejazRailwayPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect((html.match(/data-testid="hj-chip"/g) || []).length).toBe(HJ_STATIONS.length)
      expect((html.match(/data-testid="hj-year"/g) || []).length).toBe(HJ_YEARS.length)
      expect(html).toContain('data-year="1908" data-running="no"')
      expect(html).toContain('data-testid="hj-panel" data-station="damascus"')
      expect(html).toContain('data-phase="idle"')
      const [x, y] = proj(HJ_STATIONS[0].ll)
      expect(html).toContain(`transform="translate(${x} ${y})" data-testid="hj-train"`)
      expect(html).toContain(HJ_T[lang].trainIdle)
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="hj-reduced"')
      for (const s of Object.values(HJ_SRC)) expect(html).toContain(s.url)
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    }, 30_000)
  }
})
