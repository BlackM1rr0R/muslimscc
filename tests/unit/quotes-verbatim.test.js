// Sitatlar (/quotes, günün zolağı) — YALNIZ hərfi mənbə (sahibin qərarı, 2026-12-11):
// src/data/quotes.js avtomatik yaradılır (scripts/build-quotes.mjs); burada mətnin mənbə faylı ilə
// hərfən eyni olduğu yoxlanılır — öz yazdığımız / tərcümə etdiyimiz mətn qalmamalıdır.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { QUOTES } from '../../src/data/quotes.js'
import { HADITHS } from '../../src/data/hadiths.js'
import { matnOf } from '../../src/utils/hadithMatn.js'
import { stripTranslationNotes } from '../../src/utils/quranText.js'

const ROOT = path.resolve(import.meta.dirname, '../..')
const TR = ['az', 'en', 'ru', 'tr']
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'))
const Q_ED = { ar: 'quran-uthmani', az: 'az.mammadaliyev', en: 'en.asad', ru: 'ru.kuliev', tr: 'tr.diyanet' }
const quran = Object.fromEntries(Object.entries(Q_ED).map(([l, ed]) => [l, readJson(`seo-data/quran/${ed}.json`).ayahs]))
const hisn = Object.fromEntries(['ar', ...TR].map((l) => [l, readJson(`public/data/hisn/${l}.json`).chapters]))

describe('quotes.js — hərfi mənbə', () => {
  it('fayl generatordandır; yalnız quran / hadith / dua (hikmət yoxdur)', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/data/quotes.js'), 'utf8')
    expect(src.startsWith('// Avtomatik yaradılır: node scripts/build-quotes.mjs')).toBe(true)
    expect(QUOTES.length).toBeGreaterThan(100)
    for (const q of QUOTES) {
      expect(['quran', 'hadith', 'dua']).toContain(q.cat)
      expect(q.ar, q.source).toBeTruthy()
      expect(q.source, q.source).toBeTruthy()
    }
  })

  it('Quran: ərəb mətni və 4 tərcümə seo-data/quran nəşrləri ilə eynidir (tam ayə)', () => {
    for (const q of QUOTES) {
      const m = /^Quran (\d+):(\d+)(?:-(\d+))?$/.exec(q.source)
      if (!m) continue
      const s = +m[1], a = +m[2], b = m[3] ? +m[3] : a
      const list = Array.from({ length: b - a + 1 }, (_, i) => a + i)
      const ar = list.map((n) => {
        const t = quran.ar[s - 1][n - 1].replace(/^﻿/, '')
        return n === 1 && s !== 1 && s !== 9 && t.startsWith('بِسْمِ') ? t.split(' ').slice(4).join(' ') : t
      }).join(' ')
      expect(q.ar, q.source).toBe(ar)
      for (const l of TR) expect(q.text[l], `${q.source} ${l}`).toBe(list.map((n) => stripTranslationNotes(quran[l][s - 1][n - 1])).join(' '))
    }
  })

  it('Hisnul-Müslim duaları: mətn public/data/hisn bəndi ilə eynidir', () => {
    let n = 0
    for (const q of QUOTES) {
      const m = /^Hisnul-Müslim (\d+)$/.exec(q.source)
      if (!m) continue
      const k = hisn.ar.findIndex((c) => c.id === +m[1])
      expect(k, q.source).toBeGreaterThanOrEqual(0)
      const i = hisn.ar[k].items.findIndex((it) => it.ar.trim() === q.ar)
      expect(i, q.source).toBeGreaterThanOrEqual(0)
      for (const l of TR) {
        const t = String(hisn[l][k].items[i]?.text || '').trim()
        if (t) expect(q.text[l], `${q.source} ${l}`).toBe(t)
        else expect(q.text[l], `${q.source} ${l}`).toBeUndefined()
      }
      n++
    }
    expect(n).toBeGreaterThan(10)
  })

  it('hədis: tərcümə yalnız HadeethEnc-dən (he id), saytın hədisi isə saytdakı mətnlə eynidir', () => {
    const site = new Map(HADITHS.en.map((h) => [h.id, h]))
    for (const q of QUOTES) {
      const isHadith = !/^(Quran|Hisnul-Müslim) /.test(q.source)
      if (!isHadith) continue
      if (Object.keys(q.text).length) expect(q.he, q.source).toMatch(/^\d+$/)
      expect(q.text.ar, q.source).toBeUndefined()
      if (q.hid) {
        const h = site.get(q.hid)
        expect(h, q.source).toBeTruthy()
        expect(q.ar, q.source).toBe(matnOf(h))
        for (const l of TR) if (q.text[l]) expect(q.text[l]).toBe(String(HADITHS[l].find((x) => x.id === q.hid).text).trim())
      }
    }
  })
})
