// Müqərnəs qurucusu (/muqarnas) — 5 dilin yazıları eyni quruluşdadır, hər tarix iddiası mənbəlidir
import { describe, it, expect } from 'vitest'
import { MQ_T, MQ_SOURCES } from '../../src/components/muqarnas/muqarnasText'
import { SHAPES, PALETTES, PRESETS } from '../../src/components/muqarnas/muqarnasGeom'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'function' ? 'fn' : Array.isArray(v) ? `arr${v.length}` : typeof v === 'object' ? Object.keys(v).sort().join(',') : typeof v]))

describe('müqərnəs — yazılar', () => {
  it('beş dildə eyni açarlar və eyni sayda tarix abzası', () => {
    const ref = shape(MQ_T.az)
    for (const l of LANGS) expect(shape(MQ_T[l]), l).toEqual(ref)
  })
  it('forma, material və nümunə adları hər dildə var', () => {
    for (const l of LANGS) {
      for (const s of SHAPES) expect(MQ_T[l].shape[s], `${l} ${s}`).toBeTruthy()
      for (const p of PALETTES) expect(MQ_T[l].pal[p], `${l} ${p}`).toBeTruthy()
      for (const p of PRESETS) { expect(MQ_T[l].preset[p]).toBeTruthy(); expect(MQ_T[l].presetDesc[p]).toBeTruthy() }
    }
  })
  it('tarix abzaslarının mənbəsi var (son abzas — alətin özü haqqında), istinadlar siyahıdadır', () => {
    const ids = new Set(MQ_SOURCES.map((s) => s.id))
    for (const l of LANGS) {
      const h = MQ_T[l].hist
      h.forEach((x, k) => {
        if (k < h.length - 1) expect(x.src.length, `${l} #${k}`).toBeGreaterThan(0)
        for (const id of x.src) expect(ids.has(id)).toBe(true)
      })
      expect(h.map((x) => x.src)).toEqual(MQ_T.az.hist.map((x) => x.src))
    }
    for (const s of MQ_SOURCES) expect(s.url).toMatch(/^https:\/\//)
  })
  it('say ifadələri bütöv cümlədir (cəm formaları)', () => {
    expect(MQ_T.en.cellsN(1)).toBe('1 cell')
    expect(MQ_T.en.cellsN(64)).toBe('64 cells')
    expect(MQ_T.en.tiersN(1)).toBe('1 tier')
    expect(MQ_T.ru.cellsN(1)).toBe('1 ячейка')
    expect(MQ_T.ru.cellsN(3)).toBe('3 ячейки')
    expect(MQ_T.ru.cellsN(12)).toBe('12 ячеек')
    expect(MQ_T.ru.cellsN(64)).toBe('64 ячейки')
    expect(MQ_T.ru.tiersN(5)).toBe('5 ярусов')
    expect(MQ_T.ar.tiersN(2)).toBe('طبقتان')
    expect(MQ_T.ar.cellsN(64)).toBe('64 خلية')
    expect(MQ_T.az.cellsN(64)).toBe('64 hüceyrə')
  })
  it('nümunələrin «üslubunda» olduğu səhifədə deyilir', () => {
    expect(MQ_T.en.styleNote).toMatch(/not exact copies/)
    expect(MQ_T.az.styleNote).toMatch(/dəqiq surəti deyil/)
  })
})
