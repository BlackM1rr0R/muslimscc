// /kiswa və /hilye: məlumat ↔ spec uyğunluğu (content-review 2026-11-28), ayə mətni saytın nəşrindən
// hərfi-hərfinə (generator), mətnlərdə qadağan iddialar yoxdur, marşrut/meta/naviqasiya, SSR, statik blok.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { KS_PARTS, KS_FACTS, KS_MUSEUM, KS_SRC, HL_PARTS, HL_CALIPHS, HL_TDV, HL_HADITH, KH_REFS, expandRange } from '../../src/data/kiswaHilye.js'
import { KH_AR } from '../../src/data/kiswaHilyeAyahs.gen.js'
import { KS_T } from '../../src/components/kiswa/kiswaText.js'
import { HL_T } from '../../src/components/hilye/hilyeText.js'
import { rangeLabel, arNum } from '../../src/components/kiswa/khRefs.js'
import { abstractStroke } from '../../src/components/kiswa/KiswaArt.jsx'
import { GOBEK_LINES } from '../../src/components/hilye/HilyeArt.jsx'
import { displayAyah } from '../../src/utils/quranText.js'
import { PAGES, pathFor } from '../../src/seo/routes.js'
import { META } from '../../src/seo/meta.js'
import { NAV_ITEMS } from '../../src/data/navigation.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const read = (ed) => JSON.parse(fs.readFileSync(`seo-data/quran/${ed}.json`, 'utf8'))
const at = (d, r) => { const [s, a] = r.split(':').map(Number); return d.ayahs[s - 1][a - 1] }
const EDITION = { az: 'az.mammadaliyev', en: 'en.asad', ru: 'ru.kuliev', tr: 'tr.diyanet' }
// Bütün mətn sətirləri (funksiyalar çağırılır)
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('ayələr — saytın Quran mətni, hərfi-hərfinə', () => {
  const uth = read('quran-uthmani')
  it('lazım olan bütün istinadlar (spec) generatorda var', () => {
    const need = ['112:1', '112:2', '112:3', '112:4', '3:95', '3:96', '3:97', '22:26', '22:27', '22:28', '22:29', '2:125',
      '106:1', '106:4', '27:30', '17:80', '48:27', '1:1', '21:107']
    for (const r of need) expect(KH_REFS, r).toContain(r)
    expect(Object.keys(KH_AR).sort()).toEqual([...KH_REFS].sort())
  })
  it('ərəbcə = quran-uthmani + saytın göstərmə qaydası (displayAyah)', () => {
    for (const r of KH_REFS) {
      const [s, a] = r.split(':').map(Number)
      expect(KH_AR[r], r).toBe(displayAyah(at(uth, r), s, a - 1))
      expect(KH_AR[r].length).toBeGreaterThan(5)
    }
    // 112:1 — təkrar Bəsmələ gizlənib, ayənin özü qalıb
    expect(KH_AR['112:1'].startsWith('قُلْ')).toBe(true)
    expect(KH_AR['21:107']).toBe(at(uth, '21:107'))
  })
  it('tərcümə faylları: eyni nəşrlər, hər istinad dolu; az 21:107 tam (şərh kəsilməyib)', () => {
    for (const [lang, ed] of Object.entries(EDITION)) {
      const f = JSON.parse(fs.readFileSync(`public/data/kiswa-hilye-ayah/${lang}.json`, 'utf8'))
      const src = read(ed)
      expect(f.by).toBe(src.edition.name)
      for (const r of KH_REFS) expect(f.tr[r], `${lang} ${r}`).toBe(at(src, r))
    }
    const az = JSON.parse(fs.readFileSync('public/data/kiswa-hilye-ayah/az.json', 'utf8'))
    expect(az.tr['21:107'].length).toBeGreaterThan(400)
    expect(JSON.parse(fs.readFileSync('public/data/kiswa-hilye-ayah/tr.json', 'utf8')).tr['21:107']).toBe('Biz seni ancak alemlere rahmet olarak gönderdik.')
    // əlavə dillər də var (ingiliscəyə düşməsin)
    expect(fs.existsSync('public/data/kiswa-hilye-ayah/de.json')).toBe(true)
    expect(fs.existsSync('public/data/kiswa-hilye-ayah/ar.json')).toBe(false)
  })
  it('köməkçilər: aralıq, etiket, ərəb rəqəmi', () => {
    expect(expandRange('3:95-97')).toEqual(['3:95', '3:96', '3:97'])
    expect(expandRange('27:30')).toEqual(['27:30'])
    expect(rangeLabel('22:27-29', 'en')).toMatch(/22:27–29$/)
    expect(arNum(107)).toBe('١٠٧')
  })
})

describe('kisva — spec qaydaları', () => {
  it('5 adlı hissə, hər birinin mənbəyi; ayə yalnız künc panellərində (İxlas)', () => {
    expect(KS_PARTS.map(p => p.id)).toEqual(['hizam', 'sitara', 'corners', 'qanadil', 'dedication'])
    for (const p of KS_PARTS) for (const s of p.src) expect(KS_SRC[s], `${p.id} ${s}`).toBeTruthy()
    expect(KS_PARTS.filter(p => p.refs).map(p => [p.id, p.refs])).toEqual([['corners', ['112:1-4']]])
  })
  it('muzey nümunələri: 6 tarixli əşya, ayələri spec-dəki kimi, hər birinə «bugünkü deyil» etiketi', () => {
    const m = Object.fromEntries(KS_MUSEUM.map(x => [x.id, x.refs]))
    expect(m.khalili39a).toEqual(['3:95-97'])
    expect(m.akm823).toEqual(['22:27-29'])
    expect(m.khaliliCairo).toEqual(['22:26-27'])
    expect(m.abdulaziz1278).toEqual(['22:27-28', '112:1-4'])
    expect(m.qnlZuhdi).toEqual(['2:125'])
    expect(m.curtain1272).toEqual(['112:1-4', '106:1-4', '27:30', '17:80', '48:27'])
    for (const l of LANGS) {
      expect(KS_T[l].notCurrent.length).toBeGreaterThan(10)
      for (const x of KS_MUSEUM) expect(KS_T[l].museum[x.id]?.title, `${l} ${x.id}`).toBeTruthy()
    }
    expect(KS_T.en.notCurrent).toContain('not the current kiswa')
  })
  it('5 dildə bütün hissə və faktlar var; çəki, karat, say (qənadil) yoxdur', () => {
    for (const l of LANGS) {
      for (const p of KS_PARTS) expect(KS_T[l].parts[p.id]?.text, `${l} ${p.id}`).toBeTruthy()
      for (const f of KS_FACTS) expect(KS_T[l].facts[f.id], `${l} ${f.id}`).toBeTruthy()
      const all = strings(KS_T[l]).join('\n')
      expect(all).not.toMatch(/karat|carat|карат|ayar|قيراط|\bkg\b|\bкг\b|كغ|كيلوغرام|kilogram/i)
      expect(all).not.toMatch(/\b(1927|1962|1397)\b/)
    }
    expect(KS_T.en.parts.hizam.text).toContain('gold-plated silver thread')
    expect(KS_T.en.parts.hizam.text).toContain('sources vary')
    expect(KS_T.en.parts.corners.text).toContain('Surah al-Ikhlas')
    expect(KS_T.en.parts.qanadil.note).toContain('no count')
    expect(KS_T.en.facts.mahdi).toContain('reportedly')
  })
  it('Kaaba3D: kəmər yuxarıdan 0.33-də (yerdən ~üçdə iki)', () => {
    const src = fs.readFileSync('src/components/media/Kaaba3D.jsx', 'utf8')
    expect(src).toMatch(/const y = h \* 0\.33, bh = h \* 0\.1/)
  })
  it('şəkildəki «yazı» mücərrəd xətdir (ərəb hərfi yoxdur)', () => {
    const d = abstractStroke(20, 90, 100, 20, 1)
    expect(d).toMatch(/^M[\d.]+ [\d.]+/)
    expect(d).not.toMatch(/[؀-ۿ]/)
    const art = fs.readFileSync('src/components/kiswa/KiswaArt.jsx', 'utf8').replace(/\/\/.*$/gm, '')
    expect(art).not.toMatch(/[؀-ۿ]/)
  })
})

describe('hilyə — spec qaydaları', () => {
  it('8 hissə TDV sırası ilə, 4 xəlifə, bəsmələ və 21:107', () => {
    expect(HL_PARTS.map(p => p.id)).toEqual(['basmakam', 'gobek', 'hilal', 'halife', 'ayet', 'etek', 'koltuk', 'pervaz'])
    expect(HL_PARTS.find(p => p.id === 'basmakam').refs).toEqual(['1:1'])
    expect(HL_PARTS.find(p => p.id === 'ayet').refs).toEqual(['21:107'])
    expect(HL_CALIPHS.map(c => c.id)).toEqual(['abubakr', 'umar', 'uthman', 'ali'])
    expect([HL_T.az.caliphs.abubakr, HL_T.az.caliphs.umar, HL_T.az.caliphs.uthman, HL_T.az.caliphs.ali]).toEqual(['Əbu Bəkr', 'Ömər', 'Osman', 'Əli'])
    expect(HL_TDV.url).toBe('https://islamansiklopedisi.org.tr/hilye')
  })
  it('göbək qeydi: Tirmizi 3638, zəif (Albani, Şakir, Zübeyr Əli Zəi), həsən qərib, dəlil deyil — 5 dildə', () => {
    expect(HL_HADITH.n).toBe(3638)
    expect(HL_T.en.gobekNote).toContain('Tirmidhi 3638')
    expect(HL_T.en.grade).toContain('Daif')
    for (const n of ['Al-Albani', 'Ahmad Shakir', 'Zubair Ali Zai', 'hasan gharib', 'not connected']) expect(HL_T.en.grade).toContain(n)
    expect(HL_T.en.gobekWhy).toContain('not as evidence')
    expect(HL_T.tr.grade).toMatch(/zayıf/i)
    expect(HL_T.az.grade).toMatch(/zəif/i)
    expect(HL_T.ru.grade).toMatch(/слабый/i)
    expect(HL_T.ar.grade).toContain('ضعيف')
    for (const l of LANGS) {
      expect(HL_T[l].gobekNote).toContain('3638')
      for (const p of HL_PARTS) expect(HL_T[l].parts[p.id]?.text, `${l} ${p.id}`).toBeTruthy()
    }
  })
  it('Hafiz Osman «aid edilir»; «hilyəmi görən» sözü və hədis mətni yoxdur', () => {
    expect(HL_T.en.origin).toContain('attributed')
    expect(HL_T.tr.origin).toContain('nispet')
    for (const l of LANGS) {
      const all = strings(HL_T[l]).join('\n')
      expect(all).not.toMatch(/hilyemi|my hilye|hilyəmi|мою хилье|حليتي/i)
      // Tirmizi 3638-in ərəb mətnindən parçalar
      expect(all).not.toContain('الممغط')
      expect(all).not.toContain('بِالطَّوِيلِ')
    }
    // göbək şəkildə yalnız xətlərdir
    expect(GOBEK_LINES.length).toBeGreaterThan(10)
    const art = fs.readFileSync('src/components/hilye/HilyeArt.jsx', 'utf8').replace(/\/\/.*$/gm, '')
    expect(art).not.toMatch(/بالطويل|الممغط/)
  })
})

describe('marşrut, meta, naviqasiya', () => {
  it('/kiswa və /hilye qeydiyyatdadır, 5 dildə meta, menyuda', () => {
    for (const [key, path] of [['kiswa', 'kiswa'], ['hilye', 'hilye']]) {
      expect(PAGES.find(p => p.key === key)?.path).toBe(path)
      expect(pathFor(key, 'en')).toBe(`/en/${path}`)
      for (const l of LANGS) { expect(META[key][l].t, `${key} ${l}`).toBeTruthy(); expect(META[key][l].d.length).toBeGreaterThan(80) }
      expect(NAV_ITEMS.find(n => n.key === key)).toBeTruthy()
    }
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  it('kisva: şəkil, 5 düymə, ilk hissə (hizam) açıq, muzey kartları; tərcümə mount-dan sonra', async () => {
    const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
    const { default: KiswaPage } = await import('../../src/pages/KiswaPage.jsx')
    const html = renderToString(h(MemoryRouter, { initialEntries: ['/en/kiswa'] }, h(LangProvider, null, h(KiswaPage, { setPage: () => {} }))))
    expect(html).toContain(KS_T.en.title.replace('’', '’'))
    expect((html.match(/data-testid="ks-chip"/g) || []).length).toBe(5)
    expect(html).toContain('data-testid="ks-panel" data-part="hizam"')
    expect((html.match(/data-testid="ks-mcard"/g) || []).length).toBe(KS_MUSEUM.length)
    expect(html).not.toContain('role="alert"')
  })
  it('hilyə: lövhədə bəsmələ və 21:107, 8 addım, göbək qeydi', async () => {
    const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
    const { default: HilyePage } = await import('../../src/pages/HilyePage.jsx')
    const html = renderToString(h(MemoryRouter, { initialEntries: ['/en/hilye'] }, h(LangProvider, null, h(HilyePage, { setPage: () => {} }))))
    expect(html).toContain(KH_AR['1:1'])
    expect(html).toContain(KH_AR['21:107'])
    expect((html.match(/data-testid="hl-chip"/g) || []).length).toBe(8)
    expect(html).toContain('data-testid="hl-gobek-note"')
    expect(html).toContain('Daif')
  })
})

describe('seo-body — statik blok', () => {
  it('kisva və hilyə: hissələr, ayələr, mənbə linkləri; ərəbcədə tərcümə yoxdur', async () => {
    const { staticBodyFor } = await import('../../scripts/seo-body.mjs')
    const en = staticBodyFor('kiswa', 'en')
    for (const p of KS_PARTS) expect(en).toContain(`id="part-${p.id}"`)
    for (const m of KS_MUSEUM) expect(en).toContain(`id="m-${m.id}"`)
    expect(en).toContain(KH_AR['3:96'])
    expect(en).toContain(KS_SRC.aj2026.url)
    expect(en).toContain('Asad')
    const hl = staticBodyFor('hilye', 'az')
    expect(hl).toContain('Məmmədəliyev')
    expect(hl).toContain(HL_TDV.url)
    expect(staticBodyFor('hilye', 'ar')).not.toContain('Asad')
    expect(staticBodyFor('kiswa', 'en', 'x')).toBe('')
  })
})
