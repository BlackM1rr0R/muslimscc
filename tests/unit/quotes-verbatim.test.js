// Sitatlar (/quotes, günün zolağı) — YALNIZ hərfi mənbə (sahibin qərarı, 2026-12-11):
// src/data/quotes.js avtomatik yaradılır (scripts/build-quotes.mjs); burada mətnin mənbə faylı ilə
// hərfən eyni olduğu yoxlanılır — öz yazdığımız / tərcümə etdiyimiz mətn qalmamalıdır.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { QUOTES } from '../../src/data/quotes.js'
import { HADITHS } from '../../src/data/hadiths.js'
import { matnOf, stripMatnMarkers } from '../../src/utils/hadithMatn.js'
import { ASR_HADITH } from '../../src/data/asrHadith.js'
import { HADITH_SNIPPETS } from '../../src/data/hadithSnippets.js'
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
      const m = /^Hisnul-Müslim, fəsil (\d+)$/.exec(q.source)
      if (!m) continue
      const k = hisn.ar.findIndex((c) => c.id === +m[1])
      expect(k, q.source).toBeGreaterThanOrEqual(0)
      const i = hisn.ar[k].items.findIndex((it) => it.ar.trim() === q.ar)
      expect(i, q.source).toBeGreaterThanOrEqual(0)
      // rəvayət çərçivəli bənd («وزاد الترمذي …», «وقال صلى الله عليه وسلم …») dua kimi göstərilmir
      expect(q.ar, q.source).not.toMatch(/^(وزاد|وقال)\s/)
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
      const isHadith = !/^(Quran |Hisnul-Müslim,)/.test(q.source)
      if (!isHadith) continue
      if (Object.keys(q.text).length) expect(q.he, q.source).toMatch(/^\d+$/)
      expect(q.text.ar, q.source).toBeUndefined()
      if (q.hid) {
        const h = site.get(q.hid)
        expect(h, q.source).toBeTruthy()
        // matnın ardıcıl başlanğıcı (sonu şərh / ikinci isnaddan əvvəl kəsilib), hadith-api dırnaq işarələri atılıb
        expect(stripMatnMarkers(matnOf(h)).startsWith(q.ar), q.source).toBe(true)
        expect(q.ar.length, q.source).toBeGreaterThan(10)
        for (const l of TR) if (q.text[l]) expect(q.text[l]).toBe(String(HADITHS[l].find((x) => x.id === q.hid).text).trim())
      }
    }
  })
})

// content-review 2026-12-11: hadith-api mətni matndan sonra da davam edir (‏"‏ ‏.‏ işarələri, «قال أبو عيسى …» şərhi,
// «حدثنا …» ikinci isnad). Göstərilən hədis ərəbcəsi matnın sonunda kəsilməlidir (src/utils/hadithMatn.js → cutMatn).
describe('hədis ərəbcəsi — yalnız matn (işarəsiz, şərhsiz, ikinci isnadsız)', () => {
  const bare = (s) => String(s).replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا')
  const BAD = [/\u200f"\u200f/, /"/, /\u200f/, /حدثنا/, /اخبرنا/, /قال ابو عيسى/, /قال ابو داود/, /وفي الباب عن/]
  const shown = [
    ...QUOTES.filter((q) => !/^(Quran |Hisnul-Müslim,)/.test(q.source)).map((q) => [`quotes ${q.source}`, q.ar]),
    ['asrHadith', ASR_HADITH.ar],
    ...Object.values(HADITH_SNIPPETS).map((s) => [`snippet ${s.id} ${s.source}`, s.ar]),
  ]
  it('quotes / asrHadith / hadithSnippets: ‏"‏, حدثنا, قال أبو عيسى / قال أبو داود yoxdur', () => {
    expect(shown.length).toBeGreaterThan(80)
    for (const [k, ar] of shown) {
      const t = bare(ar)
      for (const re of BAD) expect(re.test(t), `${k}: ${re}`).toBe(false)
      expect(ar, k).not.toMatch(/[\s.،,]$/)
    }
  })
  it('nümunələr: Tirmizi 1987 şərhsiz, Əbu Davud 4777 «قال أبو داود»suz, Buxari 5027 Həccac əhvalatsız', () => {
    const by = (src) => QUOTES.find((q) => q.source === src)
    expect(bare(by('Tirmizi 1987').ar).endsWith('وخالق الناس بخلق حسن')).toBe(true)
    expect(bare(by('Əbu Davud 4777').ar)).not.toContain('مرحوم')
    expect(bare(by('Buxari 5027').ar)).toBe('خيركم من تعلم القران وعلمه')
    expect(bare(by('Əbu Davud 4344').ar)).toBe('افضل الجهاد كلمة عدل عند سلطان جائر او امير جائر')
  })
})
