// /arabic-clock — «Ərəbcə söz-saat»: 144 beşdəqiqəlik pillənin hamısı (müstəqil gözlənilən cədvəllə),
// şəbəkədə oxu sırası, aşağı yuvarlaqlaşdırma və nöqtələr, 5 dildə məna, marşrut/meta/naviqasiya/ikon, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { AWC_TOKENS, arabicTime, to12, fmtLeft, clockParts } from '../../src/components/wordclock/arabicTime.js'
import { AWC_T } from '../../src/components/wordclock/wordClockText.js'
import { PAGES, pathFor } from '../../src/seo/routes.js'
import { navLabel, NAV_ITEMS } from '../../src/data/navigation.js'
import { META } from '../../src/seo/meta.js'
import { staticBodyFor } from '../../scripts/seo-body.mjs'

const ROOT = path.resolve(__dirname, '..', '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const LANGS = ['az', 'en', 'ru', 'tr', 'ar']

// Müstəqil cədvəl (moduldan götürülmür): qadın cinsli sıra sayları və 12 dəqiqə ifadəsi
const HOURS = ['الواحدة', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشرة', 'الثانية عشرة']
const MINUTES = [
  [0, ''], [5, ' وخمس دقائق'], [10, ' وعشر دقائق'], [15, ' والربع'], [20, ' والثلث'],
  [25, ' والنصف إلا خمس دقائق'], [30, ' والنصف'], [35, ' والنصف وخمس دقائق'],
  [40, ' إلا ثلثًا', 1], [45, ' إلا ربعًا', 1], [50, ' إلا عشر دقائق', 1], [55, ' إلا خمس دقائق', 1],
]
const expected = (h24, m) => {
  const [, words, next] = MINUTES[m / 5]
  const base = ((h24 % 12) + 12) % 12 || 12
  const hour = next ? (base % 12) + 1 : base
  return `الساعة ${HOURS[hour - 1]}${words}`
}

describe('144 pillə — sxem', () => {
  it('hər saat (1–12) × hər 5 dəqiqə müstəqil cədvəllə eynidir', () => {
    let n = 0
    for (let hh = 1; hh <= 12; hh++) {
      for (const [m] of MINUTES) {
        expect(arabicTime(hh, m).ar, `${hh}:${m}`).toBe(expected(hh, m))
        n++
      }
    }
    expect(n).toBe(144)
  })
  it('24 saatlıq giriş: 0 və 12 — الثانية عشرة, 13 — الواحدة; 11:40 → 12, 12:40 → 1, 23:55 → 12', () => {
    expect(to12(0)).toBe(12); expect(to12(12)).toBe(12); expect(to12(13)).toBe(1); expect(to12(23)).toBe(11)
    expect(arabicTime(0, 0).ar).toBe('الساعة الثانية عشرة')
    expect(arabicTime(13, 15).ar).toBe('الساعة الواحدة والربع')
    expect(arabicTime(11, 40).ar).toBe('الساعة الثانية عشرة إلا ثلثًا')
    expect(arabicTime(12, 40).ar).toBe('الساعة الواحدة إلا ثلثًا')
    expect(arabicTime(23, 55).ar).toBe('الساعة الثانية عشرة إلا خمس دقائق')
    for (let h24 = 0; h24 < 24; h24++) for (const [m] of MINUTES) expect(arabicTime(h24, m).ar).toBe(expected(h24, m))
  })
  it('aşağı yuvarlaqlaşdırma və nöqtələr: 4:17 → والربع + 2, 4:59 → إلا خمس + 4', () => {
    expect(arabicTime(4, 17)).toMatchObject({ slot: 3, dots: 2, hour: 4, base: 4, ar: 'الساعة الرابعة والربع' })
    expect(arabicTime(16, 59)).toMatchObject({ slot: 11, dots: 4, hour: 5, base: 4 })
    expect(arabicTime(4, 44).ar).toBe('الساعة الخامسة إلا ثلثًا')
  })
  it('şəbəkə: 24 söz, təkrarsız, hər söz işlənir, hər ifadənin sözləri şəbəkədə oxu sırasındadır', () => {
    expect(AWC_TOKENS).toHaveLength(24)
    expect(new Set(AWC_TOKENS.map(t => t.id)).size).toBe(24)
    const idx = Object.fromEntries(AWC_TOKENS.map((t, i) => [t.id, i]))
    const used = new Set()
    for (let hh = 1; hh <= 12; hh++) {
      for (const [m] of MINUTES) {
        const a = arabicTime(hh, m)
        a.ids.forEach(id => used.add(id))
        for (let i = 1; i < a.ids.length; i++) expect(idx[a.ids[i]], `${hh}:${m}`).toBeGreaterThan(idx[a.ids[i - 1]])
        expect(a.lat.split(' ').length).toBe(a.ids.length)
      }
    }
    expect(used.size).toBe(24)
  })
  it('transliterasiya nümunələri', () => {
    expect(arabicTime(4, 15).lat).toBe('as-sāʿa ar-rābiʿa wa-r-rubʿ')
    expect(arabicTime(4, 45).lat).toBe('as-sāʿa al-khāmisa illā rubʿan')
    expect(arabicTime(11, 0).lat).toBe('as-sāʿa al-ḥādiya ʿashra')
  })
  it('köməkçilər: qalan vaxt rəqəmlə, şəhər qurşağında saat', () => {
    expect(fmtLeft(0)).toBe('0:00')
    expect(fmtLeft(65_000)).toBe('1:05')
    expect(fmtLeft(3_725_000)).toBe('1:02:05')
    expect(fmtLeft(-5)).toBe('0:00')
    const at = Date.UTC(2026, 0, 1, 10, 7, 9)
    expect(clockParts('Asia/Baku', at)).toEqual({ h: 14, m: 7, s: 9 })
    expect(clockParts('UTC', at)).toEqual({ h: 10, m: 7, s: 9 })
  })
})

describe('məna — 5 dil', () => {
  const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's' : Array.isArray(o) ? 'a' : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
  it('eyni quruluş', () => {
    for (const l of LANGS) expect(shape(AWC_T[l]), l).toEqual(shape(AWC_T.az))
  })
  it('az/en/ru/tr: 144 pillənin hamısında boş və «undefined» olmayan məna və hərfi tərcümə', () => {
    for (const l of ['az', 'en', 'ru', 'tr']) {
      for (let hh = 1; hh <= 12; hh++) {
        for (const [m] of MINUTES) {
          const a = arabicTime(hh, m)
          const mean = AWC_T[l].meaning(a.base, a.hour, a.slot)
          const lit = AWC_T[l].literal(a.hour, a.slot)
          expect(mean, `${l} ${hh}:${m}`).toMatch(/\S/)
          expect(lit, `${l} ${hh}:${m}`).toMatch(/\S/)
          expect(`${mean} ${lit}`).not.toMatch(/undefined|\s{2}/)
          expect(mean[0]).toBe(mean[0].toUpperCase())
        }
      }
    }
    expect(AWC_T.ar.meaning(4, 4, 3)).toBe('')
  })
  const say = (l, hh, m) => { const a = arabicTime(hh, m); return AWC_T[l].meaning(a.base, a.hour, a.slot) }
  const lit = (l, hh, m) => { const a = arabicTime(hh, m); return AWC_T[l].literal(a.hour, a.slot) }
  it('nümunələr', () => {
    expect(say('en', 4, 0)).toBe('Four o’clock')
    expect(say('en', 4, 15)).toBe('Quarter past four')
    expect(say('en', 4, 25)).toBe('Twenty-five past four')
    expect(say('en', 4, 40)).toBe('Twenty to five')
    expect(say('en', 12, 55)).toBe('Five to one')
    expect(lit('en', 4, 25)).toBe('The fourth hour and a half, less five minutes')
    expect(lit('en', 4, 45)).toBe('The fifth hour less a quarter')
    expect(say('ru', 4, 15)).toBe('Четверть пятого')
    expect(say('ru', 4, 30)).toBe('Половина пятого')
    expect(say('ru', 4, 45)).toBe('Без четверти пять')
    expect(say('ru', 12, 50)).toBe('Без десяти час')
    expect(say('ru', 1, 0)).toBe('Ровно час')
    expect(say('tr', 4, 15)).toBe('Dördü çeyrek geçiyor')
    expect(say('tr', 4, 30)).toBe('Dört buçuk')
    expect(say('tr', 4, 45)).toBe('Beşe çeyrek var')
    expect(say('az', 4, 10)).toBe('Beşə on dəqiqə işləyib')
    expect(say('az', 4, 30)).toBe('Beşin yarısı')
    expect(say('az', 4, 50)).toBe('Beşə on dəqiqə qalıb')
    expect(say('az', 4, 0)).toBe('Saat dörd')
  })
})

describe('marşrut, meta, naviqasiya, ikon, kurs keçidi, statik blok', () => {
  it('hamısı yerindədir', () => {
    expect(pathFor('arabicclock', 'az')).toBe('/arabic-clock')
    expect(pathFor('arabicclock', 'en')).toBe('/en/arabic-clock')
    expect(PAGES.find(p => p.key === 'arabicclock').noindex).toBeFalsy()
    for (const l of LANGS) { expect(META.arabicclock[l].t).toBeTruthy(); expect(META.arabicclock[l].d).toBeTruthy() }
    expect(navLabel('arabicclock', 'en')).toBe('Arabic word clock')
    expect(NAV_ITEMS.find(i => i.key === 'arabicclock').group).toBe(NAV_ITEMS.find(i => i.key === 'arabic').group)
    expect(read('src/components/Icon.jsx')).toMatch(/\n {2}arabicclock: /)
    expect(read('src/App.jsx')).toMatch(/case 'arabicclock': return <ArabicClockPage/)
    expect(read('src/pages/ArabicCoursePage.jsx')).toMatch(/to="arabicclock"/)
    const html = staticBodyFor('arabicclock', 'en')
    expect(html).toContain('<h1>Arabic word clock</h1>')
    expect(html).toContain('الساعة الرابعة والنصف إلا خمس دقائق')
  })
})

describe('SSR — ilk render', () => {
  beforeAll(() => { globalThis.React = React })
  for (const lang of ['en', 'ar']) {
    it(`/arabic-clock (${lang}): heç bir söz yanmır, vaxt yoxdur, boş role="alert" yoxdur`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/ArabicClockPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [`/${lang}/arabic-clock`] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect(html).toContain(AWC_T[lang].title)
      expect(html).toContain('data-slot=""')
      expect(html).not.toContain('is-on')
      expect(html).toContain('--:--')
      expect(html).not.toContain('role="alert"')
      expect(html).toContain('dir="rtl"')
      expect(html).toContain('الساعة الرابعة والربع')   // sxem cədvəli statikdir
    }, 30_000)
  }
})
