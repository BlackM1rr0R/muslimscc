// Namaz dualarını əzbərləmə (utils/prayerMemo, components/prayer/PrayerMemorize) və
// sözbəsöz Fatihə (components/prayer/FatihaWords): Leitner qutuları, gizlətmə maskası,
// sinxronizasiya birləşməsi, mətn yalnız ZIKR-dəndir, SSR ilk render yaddaşdan asılı deyil.
import { describe, it, expect, afterEach, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import {
  MEMO_KEY, sanitizeMemo, gradeMemo, dueMemo, memoSummary, hiddenMask, memoTokens, mergeMemo,
  suggestedLevel, daysBetween, readMemo, writeMemo,
} from '../../src/utils/prayerMemo.js'
import { MERGERS } from '../../src/utils/syncMergers.js'
import { PROFILE_KEYS } from '../../src/utils/profileCore.js'
import { ZIKR } from '../../src/data/prayerGuide.js'
import { PRAYER_TRANSLIT } from '../../src/data/prayerTranslit.gen.js'

globalThis.React = React
const origError = console.error
console.error = (...a) => { if (String(a[0]).includes('useLayoutEffect does nothing on the server')) return; origError(...a) }

const fakeStorage = (init = {}) => {
  const m = new Map(Object.entries(init))
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size } }
}
afterEach(() => { delete globalThis.localStorage })

describe('Leitner qutuları', () => {
  it('«Bildim» növbəti qutuya, «Çətin» birinci qutuya və bu günə', () => {
    let s = gradeMemo({}, 'ruku', true, '2026-11-29', 1000)
    expect(s.ruku).toEqual({ b: 0, due: '2026-11-30', t: 1000 })
    s = gradeMemo(s, 'ruku', true, '2026-11-30', 2000)
    expect(s.ruku).toEqual({ b: 1, due: '2026-12-03', t: 2000 })
    s = gradeMemo(s, 'ruku', false, '2026-12-03', 3000)
    expect(s.ruku).toEqual({ b: 0, due: '2026-12-03', t: 3000 })
  })
  it('ən yuxarı qutudan yuxarı getmir', () => {
    let s = {}
    for (let i = 0; i < 10; i++) s = gradeMemo(s, 'takbir', true, '2026-01-01', i + 1)
    expect(s.takbir.b).toBe(5)
    expect(s.takbir.due).toBe('2026-03-02')
  })
  it('bu günün növbəsi: vaxtı keçənlər əvvəl, sonra yenilər; gələcəkdəkilər yox', () => {
    const st = { a: { b: 1, due: '2026-11-28', t: 1 }, b: { b: 2, due: '2026-12-10', t: 1 }, c: { b: 0, due: '2026-11-20', t: 1 } }
    expect(dueMemo(['a', 'b', 'c', 'd'], st, '2026-11-29')).toEqual(['c', 'a', 'd'])
    expect(memoSummary(['a', 'b', 'c', 'd'], st, '2026-11-29')).toEqual({ learned: 0, started: 3, due: 2, total: 4 })
  })
  it('tövsiyə olunan səviyyə və gün fərqi', () => {
    expect(suggestedLevel(undefined)).toBe(0)
    expect(suggestedLevel({ b: 0 })).toBe(1)
    expect(suggestedLevel({ b: 1 })).toBe(2)
    expect(suggestedLevel({ b: 4 })).toBe(3)
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3)
  })
  it('yanlış məlumat atılır', () => {
    expect(sanitizeMemo({ ok: { b: 2, due: '2026-01-01', t: 5 }, bad1: { b: 9, due: '2026-01-01' }, bad2: { b: 1, due: 'x' }, 'x y': { b: 1, due: '2026-01-01' } }))
      .toEqual({ ok: { b: 2, due: '2026-01-01', t: 5 } })
    expect(sanitizeMemo([])).toEqual({})
  })
  it('yaddaş: oxu/yaz (try/catch), boş vəziyyət açarı silir', () => {
    globalThis.localStorage = fakeStorage()
    expect(readMemo()).toEqual({})
    writeMemo({ takbir: { b: 0, due: '2026-01-02', t: 1 } })
    expect(readMemo().takbir.b).toBe(0)
    writeMemo({})
    expect(globalThis.localStorage.getItem(MEMO_KEY)).toBeNull()
    globalThis.localStorage.setItem(MEMO_KEY, '{oops')
    expect(readMemo()).toEqual({})
  })
})

describe('gizlətmə', () => {
  it('səviyyələr: 0 heç nə, 1 hər 3-cü, 2 hər 2-ci, 3 hamısı', () => {
    expect(hiddenMask(6, 0)).toEqual([false, false, false, false, false, false])
    expect(hiddenMask(6, 1)).toEqual([false, false, true, false, false, true])
    expect(hiddenMask(6, 2)).toEqual([false, true, false, true, false, true])
    expect(hiddenMask(3, 3)).toEqual([true, true, true])
  })
  it('qısa zikrdə də ən azı bir söz gizlənir', () => {
    expect(hiddenMask(2, 1)).toEqual([false, true])
    expect(hiddenMask(1, 2)).toEqual([true])
  })
  it('ərəb mətni ZIKR-dəndir; «۝» söz sayılmır', () => {
    const tk = memoTokens(ZIKR.fatiha.ar)
    expect(tk.filter(x => !x.word).map(x => x.text)).toEqual(Array(6).fill('۝'))
    expect(tk.filter(x => x.word).map(x => x.text).join(' ')).toBe(ZIKR.fatiha.ar.replace(/ ۝ /g, ' '))
    expect(memoTokens(ZIKR.takbir.ar).map(x => x.text)).toEqual(['اللَّهُ', 'أَكْبَرُ'])
  })
  it('transliterasiya prayerTranslit.gen.js-dəndir', () => {
    const tk = memoTokens(PRAYER_TRANSLIT['az-Latn'].ruku, { arabic: false })
    expect(tk.map(x => x.text).join(' ')).toBe(PRAYER_TRANSLIT['az-Latn'].ruku)
    expect(tk.every(x => x.word)).toBe(true)
  })
})

describe('sinxronizasiya', () => {
  it('açar profilə aiddir və birləşdiricisi var', () => {
    expect(PROFILE_KEYS).toContain(MEMO_KEY)
    expect(typeof MERGERS[MEMO_KEY]).toBe('function')
  })
  it('dua üzrə 3 tərəfli: bir tərəfdə dəyişən götürülür; ikisində — sonra cavablanan', () => {
    const B = { takbir: { b: 0, due: '2026-11-02', t: 10 }, ruku: { b: 1, due: '2026-11-05', t: 10 } }
    const L = { takbir: { b: 1, due: '2026-11-05', t: 20 }, ruku: { b: 1, due: '2026-11-05', t: 10 }, sami: { b: 0, due: '2026-11-03', t: 15 } }
    const R = { takbir: { b: 0, due: '2026-11-04', t: 30 }, ruku: { b: 2, due: '2026-11-12', t: 25 } }
    expect(mergeMemo(L, R, B)).toEqual({
      takbir: { b: 0, due: '2026-11-04', t: 30 },
      ruku: { b: 2, due: '2026-11-12', t: 25 },
      sami: { b: 0, due: '2026-11-03', t: 15 },
    })
  })
  it('bir tərəfdə silinmə (sıfırlama) keçir; baza yoxdursa — birlik', () => {
    const B = { takbir: { b: 0, due: '2026-11-02', t: 10 } }
    expect(mergeMemo({}, B, B)).toEqual({})
    expect(mergeMemo({}, B, undefined)).toEqual(B)
  })
  it('MERGERS: xam sətirlər; hamısı silinibsə — undefined; korlanmış JSON — ziddiyyət', () => {
    const B = JSON.stringify({ takbir: { b: 0, due: '2026-11-02', t: 10 } })
    expect(MERGERS[MEMO_KEY]('{}', B, B)).toBeUndefined()
    const out = JSON.parse(MERGERS[MEMO_KEY](JSON.stringify({ ruku: { b: 1, due: '2026-11-05', t: 1 } }), B, undefined))
    expect(Object.keys(out).sort()).toEqual(['ruku', 'takbir'])
    expect(typeof MERGERS[MEMO_KEY]('{oops', B, B)).toBe('symbol')
  })
})

describe('komponentlər (SSR)', () => {
  let LangProvider, PrayerMemorize, MEMO_ITEMS, FatihaWords, fatihaWords
  beforeAll(async () => {
    ;({ LangProvider } = await import('../../src/contexts/LangContext.jsx'))
    ;({ default: PrayerMemorize, MEMO_ITEMS } = await import('../../src/components/prayer/PrayerMemorize.jsx'))
    ;({ default: FatihaWords, fatihaWords } = await import('../../src/components/prayer/FatihaWords.jsx'))
  })
  const render = (el, url = '/prayerguide') => renderToString(h(MemoryRouter, { initialEntries: [url] }, h(LangProvider, null, el)))

  it('əzbər siyahısı: hamısı ZIKR-də var və istənilən 12 dua', () => {
    expect(MEMO_ITEMS).toEqual(['takbir', 'istiftah', 'taawwudh', 'fatiha', 'ruku', 'sami', 'rabbana', 'sujud', 'jalsa', 'tashahhud', 'salawat', 'arba'])
    for (const id of MEMO_ITEMS) expect(ZIKR[id]?.ar).toBeTruthy()
  })
  it('ilk render yaddaşdan asılı deyil (hidratasiya uyğunsuzluğu yoxdur), 5 dildə', () => {
    for (const lang of ['az', 'en', 'ru', 'tr', 'ar']) {
      const a = render(h(PrayerMemorize, { lang }))
      globalThis.localStorage = fakeStorage({ [MEMO_KEY]: JSON.stringify({ takbir: { b: 3, due: '2000-01-01', t: 1 } }) })
      const b = render(h(PrayerMemorize, { lang }))
      delete globalThis.localStorage
      expect(b).toBe(a)
      expect(a).toContain('data-memo="arba"')
      // Təkbirin səsi var (ilk kart); ərəbcədə transliterasiya yoxdur
      expect(a).toContain('pg-audio')
      if (lang === 'ar') expect(a).not.toContain('data-testid="memo-tl"')
      else expect(a).toContain('data-testid="memo-tl"')
    }
  })
  it('Fatihə sözləri Quran.com söz nömrələri ilə: 4, 4, 2, 3, 4, 3, 9', () => {
    const ay = fatihaWords()
    expect(ay.map(a => a.length)).toEqual([4, 4, 2, 3, 4, 3, 9])
    expect(ay[1][0]).toEqual({ text: 'ٱلْحَمْدُ', pos: 1 })
    const html = render(h(FatihaWords, { lang: 'az' }))
    expect((html.match(/class="pg-fw-w /g) || []).length).toBe(29)
    expect(html).toContain('data-key="1:7:9"')
  })
})
