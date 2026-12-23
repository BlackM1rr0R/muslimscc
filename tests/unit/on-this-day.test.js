// «Tarixdə bu gün» — hər hadisənin hicri günü/ayı/ili saytın göstərilən faylında, göstərilən sətirdə
// hərfən yazılıb; alim adları alim məlumatı ilə eynidir; «bu gün» və «ən yaxın» hesabı; ana səhifə bölməsi; SSR.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { OTD_EVENTS } from '../../src/data/onThisDay.js'
import { OTD_T } from '../../src/components/onthisday/otdText.js'
import { onThisDay, nextEvents, eventsOn, sortByHijriDay } from '../../src/utils/onThisDay.js'
import { hijriToGregorian, hijriMonthLength, addGDays, gregorianToHijri } from '../../src/utils/hijri.js'
import { SCHOLARS } from '../../src/data/scholars.js'
import { PAGES } from '../../src/seo/routes.js'
import { HOME_SECTIONS, applyOrder } from '../../src/utils/homeLayout.js'
import { HOME_TXT } from '../../src/components/my/homeText.js'

const ROOT = path.resolve(__dirname, '..', '..')
const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
// Saytın ingiliscə mətnində ay adlarının yazılışları → ay nömrəsi
const MONTH = {
  Muharram: 1, Safar: 2, 'Rabi‘ al-Awwal': 3, 'Rabi‘ al-Akhir': 4, 'Jumada al-Akhirah': 6, Rajab: 7, 'Sha‘ban': 8,
  Ramadan: 9, Shawwal: 10, 'Dhu al-Qa‘da': 11, 'Dhu al-Qa‘dah': 11, 'Dhul-Qa‘dah': 11, 'Dhu al-Hijja': 12, 'Dhu al-Hijjah': 12, 'Dhul-Hijjah': 12,
}
const DATE_RE = new RegExp(`(\\d{1,2}) (${Object.keys(MONTH).sort((a, b) => b.length - a.length).join('|')}) (\\d{3,4})`)
const lines = new Map()
const lineOf = (f, n) => {
  if (!lines.has(f)) lines.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n'))
  return lines.get(f)[n - 1] || ''
}

describe('hadisələr saytın öz mətnindəndir', () => {
  it('id unikal, gün/ay/il düzgün aralıqda', () => {
    expect(new Set(OTD_EVENTS.map(e => e.id)).size).toBe(OTD_EVENTS.length)
    for (const e of OTD_EVENTS) {
      expect(e.m, e.id).toBeGreaterThanOrEqual(1); expect(e.m, e.id).toBeLessThanOrEqual(12)
      expect(e.d, e.id).toBeGreaterThanOrEqual(1); expect(e.d, e.id).toBeLessThanOrEqual(30)
      expect(['died', 'born', 'event']).toContain(e.kind)
    }
  })

  for (const e of OTD_EVENTS) {
    it(`${e.id}: «${e.src.text}» — ${e.src.file}:${e.src.line}`, () => {
      const line = lineOf(e.src.file, e.src.line)
      expect(line, `${e.src.file}:${e.src.line}`).toContain(e.src.text)
      const m = DATE_RE.exec(e.src.text)
      expect(m, e.src.text).toBeTruthy()
      expect(Number(m[1])).toBe(e.d)
      expect(MONTH[m[2]]).toBe(e.m)
      expect(Number(m[3])).toBe(e.y)
      // Miladi il: ya həmin sətirdə (və ya src.gLine-da) mötərizədə yazılıb, ya alimin məlumatındadır; yazılmayıbsa — null
      const s = e.param && SCHOLARS.find(x => x.slug === e.param)
      if (e.g) {
        const dataG = s && (e.kind === 'died' ? s.died?.g : e.kind === 'born' ? s.born?.g : null)
        const gLine = e.src.gLine ? lineOf(e.src.file, e.src.gLine) : line
        expect(new RegExp(`\\b${e.g}\\b`).test(gLine) || String(dataG) === e.g, `${e.id} g=${e.g}`).toBe(true)
      }
      // «… görə» — mənbədəki kimi
      if (e.per) {
        expect(line).toContain(e.per.en)
        for (const l of LANGS) expect(e.per[l], l).toBeTruthy()
      }
    })
  }

  it('alim: ad data/scholars-dakı ilə eyni, il alimin doğum/vəfat ilidir, keçid alimin səhifəsinədir', () => {
    for (const e of OTD_EVENTS.filter(x => x.page === 'scholars')) {
      const s = SCHOLARS.find(x => x.slug === e.param)
      expect(s, e.param).toBeTruthy()
      if (e.kind === 'died') expect(s.died.h, e.id).toBe(e.y)
      if (e.kind === 'born') expect(s.born.h, e.id).toBe(e.y)
      if (e.kind !== 'event') for (const l of LANGS) expect(e.name[l], `${e.id} ${l}`).toBe(s.name[l])
      // Sətir həmin alimin blokundadır (faylda ondan əvvəlki son slug)
      const all = fs.readFileSync(path.join(ROOT, e.src.file), 'utf8').split('\n').slice(0, e.src.line)
      const slug = all.map(x => /slug: '([^']+)'/.exec(x)?.[1]).filter(Boolean).at(-1)
      expect(slug, e.id).toBe(e.param)
    }
  })

  it('digər hadisələr: başlıq 5 dildə, keçid mövcud səhifəyə', () => {
    const keys = new Set(PAGES.map(p => p.key))
    for (const e of OTD_EVENTS) {
      expect(keys.has(e.page), e.page).toBe(true)
      if (e.kind === 'event') for (const l of LANGS) expect(e.title[l], `${e.id} ${l}`).toBeTruthy()
    }
  })

  it('gün yazılmayan hadisələr (Bədr, Merac və s.) siyahıda yoxdur', () => {
    const t = JSON.stringify(OTD_EVENTS)
    expect(t).not.toMatch(/Badr|Mi‘raj|Hijrah/)
  })
})

describe('bu gün / ən yaxın', () => {
  const nawawi = OTD_EVENTS.find(e => e.id === 'nawawi-died')
  it('24 Rəcəb 1448 — ən-Nəvəvinin vəfatı «bu gün»dür', () => {
    const g = hijriToGregorian({ year: 1448, month: 7, day: 24 })
    const s = onThisDay(OTD_EVENTS, g)
    expect(s.h).toEqual({ year: 1448, month: 7, day: 24 })
    expect(s.today.map(e => e.id)).toContain('nawawi-died')
    expect(s.next).toBeNull()
    expect(eventsOn(OTD_EVENTS, s.h)).toContain(nawawi)
  })
  it('3 gün əvvəl — «3 gün sonra», həmin gün', () => {
    const g = addGDays(hijriToGregorian({ year: 1448, month: 7, day: 24 }), -3)
    const s = onThisDay(OTD_EVENTS, g)
    expect(s.today).toEqual([])
    expect(s.next.days).toBe(3)
    expect(s.next.h).toEqual({ year: 1448, month: 7, day: 24 })
    expect(s.next.events.map(e => e.id)).toEqual(['nawawi-died'])
  })
  it('ilin sonundan sonrakı ilə keçir (28 Zülhiccə → 1 Məhərrəm)', () => {
    const g = hijriToGregorian({ year: 1447, month: 12, day: 28 })
    const s = onThisDay(OTD_EVENTS, g)
    expect(s.today.map(e => e.id)).toContain('ibn-hajar-died')
    const n = nextEvents(OTD_EVENTS, addGDays(g, 1))
    expect(n.h).toEqual({ year: 1448, month: 1, day: 1 })
    expect(n.events.map(e => e.id)).toEqual(['kiswa-muharram'])
  })
  it('29 günlük ayda 30-cu gün yoxdur — növbəti hadisəyə keçir', () => {
    let y = 1440
    while (hijriMonthLength(y, 4) !== 29) y++
    const g = hijriToGregorian({ year: y, month: 4, day: 29 })
    const n = nextEvents(OTD_EVENTS, g)
    expect(n.h.month).toBe(6)
    expect(n.h.day).toBe(22)
    expect(n.days).toBeGreaterThan(20)
  })
  it('sıralama ay-gün üzrə; nəticə gregorianToHijri ilə üst-üstə düşür', () => {
    const s = sortByHijriDay(OTD_EVENTS)
    for (let i = 1; i < s.length; i++) expect(s[i].m * 31 + s[i].d).toBeGreaterThanOrEqual(s[i - 1].m * 31 + s[i - 1].d)
    const g = { year: 2026, month: 12, day: 23 }
    const n = onThisDay(OTD_EVENTS, g)
    if (n.next) expect(gregorianToHijri(n.next.g)).toEqual(n.next.h)
  })
})

describe('mətnlər və ana səhifə', () => {
  const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's' : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
  it('5 dil, eyni quruluş; say ifadələri bütöv', () => {
    for (const l of LANGS) expect(shape(OTD_T[l]), l).toEqual(shape(OTD_T.az))
    expect(OTD_T.en.inDays(1)).toBe('Tomorrow')
    expect(OTD_T.en.inDays(3)).toBe('In 3 days')
    expect(OTD_T.en.ago(1)).toBe('1 lunar year ago')
    expect(OTD_T.ru.inDays(5)).toBe('Через 5 дней')
    expect(OTD_T.ru.inDays(2)).toBe('Через 2 дня')
    expect(OTD_T.ru.ago(21)).toBe('21 лунный год назад')
    expect(OTD_T.ar.inDays(2)).toBe('بعد يومين')
  })
  it('onthisday HOME_SECTIONS-dadır (arabicword-dan sonra), köhnə sırada öz yerinə düşür, redaktorda adı var', () => {
    expect(HOME_SECTIONS.indexOf('onthisday')).toBe(HOME_SECTIONS.indexOf('arabicword') + 1)
    const o = applyOrder(HOME_SECTIONS.filter(x => x !== 'onthisday'), HOME_SECTIONS)
    expect(o.indexOf('onthisday')).toBe(o.indexOf('arabicword') + 1)
    for (const l of LANGS) expect(HOME_TXT[l].s.onthisday).toBeTruthy()
  })
  it('ana səhifənin statik ilk ekranına və kritik CSS-ə toxunmur', () => {
    for (const f of ['scripts/seo-body.mjs', 'scripts/critical-css.mjs']) expect(fs.readFileSync(path.join(ROOT, f), 'utf8')).not.toMatch(/otd[-_]|OnThisDay/)
    const home = fs.readFileSync(path.join(ROOT, 'src/pages/HomePage.jsx'), 'utf8')
    expect(home).toMatch(/lazy\(\(\) => import\('\.\.\/components\/onthisday\/OnThisDayCard'\)\)/)
  })
})

describe('SSR — ilk render yer tutucudur, tarix mount-dan sonra', () => {
  beforeAll(() => { globalThis.React = React })
  for (const lang of ['en', 'ar']) {
    it(`kart və siyahı (${lang})`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Card } = await import('../../src/components/onthisday/OnThisDayCard.jsx')
      const { default: List } = await import('../../src/components/onthisday/OnThisDayList.jsx')
      const wrap = (C) => renderToString(h(MemoryRouter, { initialEntries: [`/${lang}/`] }, h(LangProvider, null, h(C))))
      const card = wrap(Card)
      expect(card).toContain(OTD_T[lang].title)
      expect(card).toContain('otd-card--sk')
      expect(card).not.toContain('data-testid="otd-item"')
      const list = wrap(List)
      expect(list).toContain(OTD_T[lang].listTitle)
      expect((list.match(/data-testid="otd-item"/g) || []).length).toBe(OTD_EVENTS.length)
      expect(list).not.toContain('is-today')
      expect(list).not.toContain('role="alert"')
    }, 30_000)
  }
})
