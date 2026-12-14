// Səhabə profillərinin hədisləri (/sahaba/<slug>) — YALNIZ hərfi mənbə (sahibin hədis qaydası, 2026-12-14):
// src/data/sahabaHadiths.js avtomatik yaradılır (scripts/build-sahaba-hadiths.mjs; qərarlar sahabaHadithSources.json,
// AI tərcümələri sahabaHadithMt.json). Burada yoxlanılır: ərəbcə hadith-api matnının ardıcıl hissəsidir (keş varsa —
// bayt-bayt), tərcümə yalnız HadeethEnc-dəndir (he) və ya etiketli AI faylındandır, çıxarılan mənbələr qalmayıb.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { SAHABA_HADITHS } from '../../src/data/sahabaHadiths.js'
import { SAHABA, slugOf } from '../../src/data/sahaba.js'
import { HADITHS } from '../../src/data/hadiths.js'
import { matnOf, stripMatnMarkers, dropMatnMarkers } from '../../src/utils/hadithMatn.js'
import { hadithTr } from '../../src/utils/hadithMt.js'

const ROOT = path.resolve(import.meta.dirname, '../..')
const TR = ['az', 'en', 'ru', 'tr']
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'))
const DEC = readJson('src/data/sahabaHadithSources.json')
const MT = readJson('src/data/sahabaHadithMt.json')
const SITE_MT = Object.fromEntries(TR.map((l) => [l, readJson(`src/data/hadithMt/${l}.json`)]))
const BOOK_AZ = { bukhari: 'Buxari', muslim: 'Muslim', tirmidhi: 'Tirmizi', abudawud: 'Əbu Davud', nasai: 'Nəsai', ibnmajah: 'İbn Macə' }
const site = new Map(HADITHS.en.map((h) => [h.id, h]))
const all = Object.values(SAHABA_HADITHS).flat()
const decAll = Object.values(DEC.items).flat()
const bare = (s) => String(s).replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا')
const ws = (s) => String(s).replace(/\s+/g, ' ').trim()

describe('sahabaHadiths.js — struktur', () => {
  it('fayl generatordandır; hər profil öz hədislərini oradan alır; hər profildə ən azı 1 hədis', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/data/sahabaHadiths.js'), 'utf8')
    expect(src.startsWith('// Avtomatik yaradılır: node scripts/build-sahaba-hadiths.mjs')).toBe(true)
    // sahaba.js-də əl yazısı hədis qalmayıb
    expect(fs.readFileSync(path.join(ROOT, 'src/data/sahaba.js'), 'utf8')).not.toMatch(/\n\s+hadiths:\s*\[/)
    expect(Object.keys(SAHABA_HADITHS).sort()).toEqual(SAHABA.map(slugOf).sort())
    for (const s of SAHABA) {
      expect(s.hadiths, slugOf(s)).toBe(SAHABA_HADITHS[slugOf(s)])
      expect(s.hadiths.length, slugOf(s)).toBeGreaterThan(0)
      expect(s.hadiths.length, slugOf(s)).toBe(DEC.items[slugOf(s)].length)
    }
    expect(all.length).toBeGreaterThan(50)
  })

  it('mənbə yalnız hadith-api kitabı + nömrə; çıxarılanlar (Əhməd, Hakim, İbn Kəsir, İbn Sad) qalmayıb', () => {
    for (const h of all) expect(h.source).toMatch(/^(Buxari|Muslim|Tirmizi|Əbu Davud|Nəsai|İbn Macə) \d+$/)
    expect(DEC.dropped.length).toBeGreaterThan(0)
    for (const d of DEC.dropped) {
      expect(d.why, `${d.slug}#${d.i}`).toBeTruthy()
      // çıxarılan köhnə (əl yazısı) mətn göstərilmir
      expect(all.some((h) => h.ar === d.ar), `${d.slug}#${d.i}`).toBe(false)
    }
    const shown = new Set(all.map((h) => h.source))
    for (const d of DEC.dropped) if (!/^(Buxari|Muslim|Tirmizi|Əbu Davud|İbn Macə) \d+$/.test(d.source)) expect(shown.has(d.source)).toBe(false)
  })

  it('nömrə mətnlə yoxlanıb: köhnə mətnin örtüyü ≥ 0.8, və ya 0.6–0.8 yalnız əl ilə yoxlanmış (ok səbəbi ilə)', () => {
    for (const d of decAll) {
      const k = d.id ? `id ${d.id}` : `${d.c} ${d.n}`
      expect(typeof d.cov, k).toBe('number')
      if (d.cov < 0.8) {
        expect(d.ok, k).toBeTruthy()
        expect(d.cov, k).toBeGreaterThanOrEqual(0.6)
      }
    }
  })
})

describe('ərəbcə — hərfi matn (işarəsiz, şərhsiz, ikinci isnadsız)', () => {
  const BAD = [/‏"‏/, /"/, /‏/, /حدثنا/, /اخبرنا/, /قال ابو عيسى/, /قال ابو داود/, /وفي الباب عن/, /هذا حديث/]
  it('dırnaq işarəsi, حدثنا, şərh yoxdur; sonda boşluq / nöqtə yoxdur', () => {
    for (const h of all) {
      for (const re of BAD) expect(re.test(bare(h.ar)), `${h.source}: ${re}`).toBe(false)
      expect(h.ar, h.source).not.toMatch(/[\s.،,]$/)
      expect(h.ar.length, h.source).toBeGreaterThan(10)
    }
  })

  it('saytın hədisi (hid): mətn saytdakı matnın ardıcıl başlanğıcıdır, mənbə eynidir', () => {
    let n = 0
    for (const h of all) {
      if (!h.hid) continue
      const x = site.get(h.hid)
      expect(x, h.source).toBeTruthy()
      expect(h.source).toBe(x.source)
      expect(stripMatnMarkers(matnOf(x)).startsWith(h.ar), h.source).toBe(true)
      n++
    }
    expect(n).toBeGreaterThan(5)
  })

  // hadith-api keşi varsa (HADITH_API_DIR və ya node_modules/.cache/hadith-sources/fawaz) — mətn nəşrdəki rəvayətin
  // (c, n, h) ARDICIL hissəsidir (yalnız dırnaq işarələri atılıb)
  const DIR = process.env.HADITH_API_DIR || path.join(ROOT, 'node_modules/.cache/hadith-sources/fawaz')
  const books = [...new Set(decAll.filter((d) => d.c).map((d) => d.c))]
  const have = books.every((b) => fs.existsSync(path.join(DIR, `ara-${b}.json`)))
  it.skipIf(!have)('hadith-api: göstərilən ərəbcə həmin rəvayətin ardıcıl hissəsidir', () => {
    const ed = Object.fromEntries(books.map((b) => [b, new Map(JSON.parse(fs.readFileSync(path.join(DIR, `ara-${b}.json`), 'utf8')).hadiths.map((x) => [x.hadithnumber, x]))]))
    for (const [slug, list] of Object.entries(DEC.items)) {
      list.forEach((d, i) => {
        if (d.id) return
        const x = ed[d.c].get(d.h)
        expect(x, `${d.c} ${d.h}`).toBeTruthy()
        expect(Math.floor(d.c === 'muslim' ? x.arabicnumber : x.hadithnumber)).toBe(d.n)
        expect(ws(dropMatnMarkers(x.text)).includes(ws(SAHABA_HADITHS[slug][i].ar)), `${slug}#${i} ${d.c} ${d.n}`).toBe(true)
      })
    }
  })
})

describe('tərcümə — yalnız HadeethEnc və ya etiketli AI tərcüməsi', () => {
  it('hər əsas dildə tərcümə var: HE (he id ilə) və ya AI (mt); ikisi eyni dildə yoxdur', () => {
    for (const h of all) {
      if (h.text) expect(h.he, h.source).toMatch(/^\d+$/)
      for (const l of TR) {
        const he = !!(h.he && h.text?.[l])
        const mt = !!h.mt?.[l]
        expect(he || mt, `${h.source} ${l}`).toBe(true)
        expect(he && mt, `${h.source} ${l}`).toBe(false)
        expect(hadithTr(h, l)?.kind, `${h.source} ${l}`).toBe(he ? 'he' : 'mt')
      }
      // ərəbcədə tərcümə göstərilmir; 44 əlavə dil — ingiliscə (HE və ya etiketli AI)
      expect(hadithTr(h, 'ar')).toBeNull()
      expect(hadithTr(h, 'de', 'en')?.lang, h.source).toBe('en')
    }
  })

  it('saytın hədisi: HE saytdakı mətndir, AI — src/data/hadithMt/<dil>.json', () => {
    for (const h of all) {
      if (!h.hid) continue
      for (const l of TR) {
        if (h.text?.[l]) expect(h.text[l]).toBe(String(HADITHS[l].find((x) => x.id === h.hid).text).trim())
        if (h.mt?.[l]) expect(h.mt[l]).toBe(SITE_MT[l][h.hid])
      }
    }
  })

  it('saytda olmayan hədis: AI tərcüməsi src/data/sahabaHadithMt.json-dandır («<kitab>:<nömrə>»), mötərizəli izah yoxdur', () => {
    const used = new Set()
    for (const [slug, list] of Object.entries(DEC.items)) {
      list.forEach((d, i) => {
        if (d.id) return
        const h = SAHABA_HADITHS[slug][i]
        const key = `${d.c}:${d.n}`
        if (h.mt) used.add(key)
        expect(h.source).toBe(`${BOOK_AZ[d.c]} ${d.n}`)
        for (const l of TR) if (h.mt?.[l]) expect(h.mt[l], `${key} ${l}`).toBe(MT[key][l].trim())
        if (d.he) expect(h.he).toBe(d.he)
        else expect(h.text, key).toBeUndefined()
      })
    }
    expect(Object.keys(MT).sort()).toEqual([...used].sort())
    for (const [key, o] of Object.entries(MT)) {
      for (const [l, t] of Object.entries(o)) {
        expect(TR, key).toContain(l)
        expect(t, `${key} ${l}`).not.toMatch(/[()[\]<>]/)
        expect(t.trim().length, `${key} ${l}`).toBeGreaterThan(5)
      }
    }
  })

  // HadeethEnc keşi varsa — tərcümə CSV-dəki mətnlə eynidir (dəyişdirilmədən)
  const HE_DIR = path.join(ROOT, 'node_modules/.cache/hadith-sources/he')
  const haveHe = TR.every((l) => fs.existsSync(path.join(HE_DIR, `${l}.csv`)))
  it.skipIf(!haveHe)('HE tərcüməsi HadeethEnc CSV-si ilə hərfən eynidir', async () => {
    const { loadHeLang } = await import('../../scripts/he-csv-lib.mjs')
    // yalnız HTML escape açılır (&lt; → <) və «<…>» → „…“, söz dəyişmir — scripts/build-sahaba-hadiths.mjs → heText
    const heText = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/<([^<>]*)>/g, '„$1“')
    const he = {}
    for (const l of TR) he[l] = (await loadHeLang(l, HE_DIR)).map
    for (const h of all) {
      if (!h.he || h.hid) continue
      for (const l of TR) if (h.text?.[l]) expect(h.text[l], `${h.source} ${l}`).toBe(heText(he[l].get(h.he).t))
    }
  }, 60000)
})

describe('göstəriş — SahabePage və statik HTML tərcüməni HE istinadı / AI etiketi ilə verir', () => {
  it('SahabePage HadithTr işlədir (köhnə pick(h, lang) yoxdur); seo-body hadithTr + mtLabel', () => {
    const page = fs.readFileSync(path.join(ROOT, 'src/pages/SahabePage.jsx'), 'utf8')
    expect(page).toMatch(/<HadithTr h=\{featured\}/)
    expect(page).toMatch(/<HadithTr h=\{h\}/)
    expect(page).not.toMatch(/pick\(featured, lang\)|pick\(h, lang\)/)
    const body = fs.readFileSync(path.join(ROOT, 'scripts/seo-body.mjs'), 'utf8')
    expect(body).toMatch(/const tr = hadithTr\(h, lang/)
    expect(body).toMatch(/mtLabel\(tr\.lang\)/)
  })
})
