// Quranın ən çox işlənən sözləri: məlumat, gündəlik 5 söz və təkrar, sinxronizasiya
import React from 'react'
import { describe, it, expect } from 'vitest'
import { FREQ_SUM, FREQ_TOTAL, FREQ_WORDS } from '../../src/data/quranFreqWords'
import { answerWord, cleanState, newWords, PER_DAY, queueOf, WORDS, wordStats } from '../../src/utils/quranWordsSrs'
import { QWT } from '../../src/components/quranwords/quranWordsText'
import { META } from '../../src/seo/meta'

globalThis.React = React   // klassik JSX çevirməsi (vitest)

describe('məlumat', () => {
  it('təkrarsız, azalan sıra ilə, etibarlı ayə yeri; yazılardakı rəqəmlər real', () => {
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(FREQ_WORDS.length)
    for (const [i, w] of WORDS.entries()) {
      if (i) expect(w.n).toBeLessThanOrEqual(WORDS[i - 1].n)
      expect(w.s >= 1 && w.s <= 114 && w.a >= 1 && w.w >= 1 && 'NVP'.includes(w.tag)).toBe(true)
    }
    expect(WORDS.reduce((n, w) => n + w.n, 0)).toBe(FREQ_SUM)
    const pct = Math.round((FREQ_SUM / FREQ_TOTAL) * 100)
    for (const l of ['az', 'en', 'ru', 'tr']) {
      expect(QWT[l].title).toContain(String(FREQ_WORDS.length))
      expect(QWT[l].lead).toContain(String(pct))
      expect(Object.keys(QWT[l]).sort()).toEqual(Object.keys(QWT.ar).sort())
    }
    if (META?.quranwords) expect(META.quranwords.az.t).toContain(String(FREQ_WORDS.length))
  })
})

describe('gündəlik plan', () => {
  const D = '2026-12-31'
  it('5 yeni söz; eyni gün yenilənmir, sabah növbəti 5', () => {
    let st = cleanState(null)
    expect(queueOf(st, D).map((q) => q.id)).toEqual(WORDS.slice(0, PER_DAY).map((w) => w.id))
    for (const w of WORDS.slice(0, 5)) st = answerWord(st, w.id, true, D)
    expect(queueOf(st, D)).toEqual([])
    expect(newWords(st, '2027-01-01')[0]).toBe(WORDS[5].id)
    const q = queueOf(st, '2027-01-01')
    expect(q.filter((x) => !x.fresh)).toHaveLength(5)      // dünənki sözlərin təkrarı
    expect(q.filter((x) => x.fresh)).toHaveLength(5)
    expect(wordStats(st, D)).toMatchObject({ started: 5, learned: 0, next: '2027-01-01' })
  })
  it('səhv cavab bu gün qalır; buraxılan günlər heç nəyi silmir', () => {
    let st = answerWord(cleanState(null), WORDS[0].id, false, D)
    expect(queueOf(st, D)[0]).toEqual({ id: WORDS[0].id, fresh: false })
    st = answerWord(st, WORDS[0].id, true, D)
    const later = queueOf(st, '2027-03-01')
    expect(later.filter((x) => x.fresh)).toHaveLength(5)
    expect(later.filter((x) => !x.fresh).map((x) => x.id)).toEqual([WORDS[0].id])
  })
  it('pozuq yaddaş təmizlənir', () => {
    expect(cleanState([1])).toEqual({ s: {}, day: '', new: [] })
    expect(cleanState({ s: { x: { b: 1, due: D }, [WORDS[1].id]: { b: 'a' } }, new: ['x', WORDS[2].id, WORDS[2].id] })).toEqual({ s: {}, day: '', new: [WORDS[2].id] })
  })
})

describe('statik mətn və ilk render', () => {
  it('seo-body: ilk 100 söz, ayə keçidi, mənbə', async () => {
    const { staticBodyFor } = await import('../../scripts/seo-body.mjs')
    const html = staticBodyFor('quranwords', 'az')
    expect(html).toContain(QWT.az.title)
    expect(html.match(/<li><span lang="ar"/g)).toHaveLength(100)
    expect(html).toContain('Quranic Arabic Corpus')
  })
  it('SSR: tarix və irəliləyiş oxunmur', async () => {
    const [{ createElement: h }, { renderToString }, { MemoryRouter }, { LangProvider }, { default: Page }] = await Promise.all([
      import('react'), import('react-dom/server'), import('react-router-dom'), import('../../src/contexts/LangContext.jsx'), import('../../src/pages/QuranWordsPage')])
    const out = renderToString(h(MemoryRouter, { initialEntries: ['/quran-words'] }, h(LangProvider, null, h(Page))))
    expect(out).toContain('qw-row')
    expect(out).not.toContain('data-testid="qw-start"')
  })
})
