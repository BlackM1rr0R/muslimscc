// /dome-of-the-rock — «Qübbətüs-Səxra»: mətn strukturu (5 dil), hər iddianın mənbəsi, Creswell-in
// konstruksiyasının həndəsəsi (ölçü cədvəli ilə), ayələr yalnız generatordan, hədis yalnız istinad, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { DR_T } from '../../src/components/domerock/drText.js'
import { DR_SRC, DR_STEPS, DR_HISTORY, DR_FACTS, DR_HADITH, DR_RANGES, DR_REFS, expandRef, srcList } from '../../src/components/domerock/drData.js'
import {
  CRESWELL, TDV_DIM, K1, K2, construction, crossedSquares, octagonFromSquares, prolongedSides, bigSquares, supports, doors, ngon, meet,
} from '../../src/components/domerock/drGeom.js'
import { DR_AR } from '../../src/data/domeRockAyahs.gen.js'
import { displayAyah } from '../../src/utils/quranText.js'
import { BOOK_DATA } from '../../src/data/hadithLibrary.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps
const dist = (p) => Math.hypot(p[0], p[1])

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(DR_T.az)
    for (const l of LANGS) {
      expect(shape(DR_T[l]), l).toEqual(ref)
      for (const s of strings(DR_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('addım, tarix və fakt mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = DR_T[l]
      expect(Object.keys(t.steps)).toEqual(DR_STEPS.map(s => s.id))
      expect(Object.keys(t.hist)).toEqual(DR_HISTORY.map(x => x.id))
      expect(Object.keys(t.facts).sort()).toEqual(DR_FACTS.map(x => x.id).sort())
      expect(t.stepOf(3, 9)).toMatch(/3/)
      expect(t.stepOf(3, 9)).toMatch(/9/)
    }
  })
  it('ərəbcə mətndə latın sözü yoxdur; azərbaycanca mətndə türkcə şəkilçi və â/î/û yoxdur', () => {
    // ərəbcədə yeganə latın sözü mənbənin qısaltmasıdır: «موسوعة الإسلام (TDV)»
    for (const s of strings(DR_T.ar)) expect(s.replace(/\(TDV\)/g, ''), s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(DR_T.az)) {
      expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
      expect(s, s).not.toMatch(/[âîû]/u)
    }
  })
  it('tarix: Əbdülməlik, h. 72 (691–692) kitabəyə görə; Əqsa ilə fərq hər dildə deyilir', () => {
    for (const l of LANGS) {
      const t = DR_T[l]
      expect(t.hist.build.text, l).toMatch(/72/)
      expect(t.hist.build.text, l).toMatch(/691–692/)
      expect(t.aqsaText.length, l).toBeGreaterThan(120)
      // Süleymanın kaşıları və XX əsr bərpaları
      expect(t.hist.ottoman.text, l).toMatch(/1545|952/)
      expect(t.hist.modern.text, l).toMatch(/1993/)
      expect(t.hist.modern.text, l).toMatch(/1995/)
      // daxili üzdə də 33:56 (TDV)
      expect((t.steps.inscription.note.match(/33:56/g) || []).length, l).toBe(2)
    }
  })
  it('siyasi şərh, fiqh hökmü və canlı varlıq təsviri yoxdur', () => {
    const all = LANGS.flatMap(l => strings(DR_T[l])).join('\n')
    expect(all).not.toMatch(/Hashemite|Haşimi|хашимит|الهاشمي|Haşimî/i)
    expect(all).not.toMatch(/1967|occupation|işğal|оккупац|احتلال|intifada|Israeli|İsrail|Израил|إسرائيل/i)
    expect(all).not.toMatch(/sahih\b(?! al-Bukhari)|səhih\b(?! əl-Buxari)|zəif|zayıf|ضعيف|Albani/i)
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(DR_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set(['tdvAqsa', 'creswell']) // Əqsa bloku və nisbət kartı birbaşa göstərir
    for (const list of [DR_STEPS, DR_HISTORY, DR_FACTS]) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https, ensiklopediya / arxiv; lang atributu var', () => {
    for (const s of Object.values(DR_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(islamansiklopedisi\.org\.tr|www\.britannica\.com\/topic|archive\.org\/details|en\.wikipedia\.org\/wiki)\//)
      expect(['en', 'tr']).toContain(s.lang)
    }
  })
})

describe('Creswell-in konstruksiyası (1969, s. 72–74)', () => {
  const C = construction()
  it('R′ = √(2+√2)·R, R″ = (1+√2)·R; Creswell-in cədvəli ilə 0,01 m dəqiqliklə üst-üstə düşür', () => {
    expect(C.R).toBe(11.15)
    expect(near(C.r1, 20.603, 0.01)).toBe(true)
    expect(near(C.r2, 26.919, 0.01)).toBe(true)
    expect(near(C.ab, 15.769, 0.01)).toBe(true)
    expect(near(C.de, 20.603, 0.01)).toBe(true)
    // ölçülmüş: AB = 15,70; DE = 20,59 — fərq 0,5%-dən az
    expect(Math.abs(C.ab / CRESWELL.AB - 1)).toBeLessThan(0.005)
    expect(Math.abs(C.de / CRESWELL.DE - 1)).toBeLessThan(0.005)
    expect(near(K1 ** 2, 2 + Math.SQRT2)).toBe(true)
    expect(near(K2, 1 + Math.SQRT2)).toBe(true)
  })
  it('iki çarpaz kvadratın bütün küncləri R dairəsindədir', () => {
    const sq = crossedSquares(C.R)
    for (const p of [...sq.a, ...sq.b]) expect(near(dist(p), C.R)).toBe(true)
  })
  it('uzadılmış tərəflərin kəsişmələri düzgün səkkizbucaq verir (R′ radiusunda, 22,5° + k·45°)', () => {
    const v = octagonFromSquares(C.R)
    expect(v).toHaveLength(8)
    const angs = v.map(p => ((Math.atan2(p[1], p[0]) * 180) / Math.PI + 360) % 360).sort((a, b) => a - b)
    angs.forEach((a, k) => expect(near(a, 22.5 + k * 45, 1e-6), `${a}`).toBe(true))
    for (const p of v) expect(near(dist(p), C.r1)).toBe(true)
    // hər uzadılmış xəttin iki ucu səkkizbucağın təpəsidir
    for (const l of prolongedSides(C.R)) {
      expect(near(dist(l.from), C.r1)).toBe(true)
      expect(near(dist(l.to), C.r1)).toBe(true)
    }
  })
  it('orta səkkizbucağın tərəfləri uzadılanda alınan iki kvadratın küncləri R″ dairəsindədir; xarici səkkizbucaq ona çəkilir', () => {
    const big = bigSquares(C.R)
    for (const p of [...big.a, ...big.b]) expect(near(dist(p), C.r2)).toBe(true)
    // kvadrat A-nın tərəfi orta səkkizbucağın tərəfinin uzantısıdır: x = R′·cos22,5°
    expect(near(big.a[0][0], C.a1)).toBe(true)
    // xəttin kəsişməsi köməkçisi
    const [x, y] = meet(0, 1, 90, 1)
    expect(near(x, 1) && near(y, 1)).toBe(true)
  })
  it('rotonda: 4 dayaq + 12 sütun; dayaqlar uzadılmış xətlərin dairəni kəsdiyi 45° + k·90° nöqtələrində', () => {
    const { arcade, rotunda } = supports()
    expect(rotunda.filter(s => s.kind === 'pier').map(s => s.deg)).toEqual([45, 135, 225, 315])
    expect(rotunda.filter(s => s.kind === 'col')).toHaveLength(12)
    // dayaq kvadrat A-nın küncü ilə eyni nöqtədir (uzadılmış tərəf dairəni orada kəsir)
    const sqA = crossedSquares(C.R).a
    for (const p of rotunda.filter(s => s.kind === 'pier')) expect(sqA.some(q => near(q[0], p.p[0]) && near(q[1], p.p[1]))).toBe(true)
    // arkada: 8 dayaq + 16 sütun = 24 (Britannica)
    expect(arcade).toHaveLength(24)
    expect(arcade.filter(s => s.kind === 'pier')).toHaveLength(8)
  })
  it('dörd qapı əsas istiqamətlərdə, xarici divarın üstündə; TDV ölçüləri', () => {
    const d = doors()
    expect(d.map(x => x.id)).toEqual(['n', 'e', 's', 'w'])
    for (const x of d) expect(near(dist(x.p), C.a2)).toBe(true)
    expect(TDV_DIM.domeD).toBe(20.44)
    expect(TDV_DIM.domeTop - TDV_DIM.domeBase).toBeGreaterThan(TDV_DIM.domeD / 2)
    expect(ngon(8, 1, 0)).toHaveLength(8)
  })
})

describe('ayələr — yalnız generatordan, saytın Quran mətni ilə hərfi-hərfinə eyni', () => {
  const uth = JSON.parse(fs.readFileSync('seo-data/quran/quran-uthmani.json', 'utf8'))
  it('4:171–172 və İxlas (112:1–4) — TDV-yə görə yazı qurşağında', () => {
    expect(DR_RANGES).toEqual(['4:171-172', '112:1-4'])
    expect(DR_REFS).toEqual(['4:171', '4:172', '112:1', '112:2', '112:3', '112:4'])
    expect(DR_REFS).toEqual(DR_RANGES.flatMap(expandRef))
    expect(Object.keys(DR_AR).sort()).toEqual([...DR_REFS].sort())
    for (const r of DR_REFS) {
      const [s, a] = r.split(':').map(Number)
      expect(DR_AR[r], r).toBe(displayAyah(uth.ayahs[s - 1][a - 1], s, a - 1))
    }
  })
  it('mətn modulunda ayə mətni yoxdur; tərcümə faylları saytın nəşrlərindən', () => {
    const all = LANGS.flatMap(l => strings(DR_T[l])).join('\n')
    for (const r of DR_REFS) expect(all.includes(DR_AR[r].slice(0, 12)), r).toBe(false)
    for (const l of ['az', 'en', 'ru', 'tr']) {
      const d = JSON.parse(fs.readFileSync(`public/data/domerock-ayah/${l}.json`, 'utf8'))
      for (const r of DR_REFS) expect(d.tr[r]?.length, `${l} ${r}`).toBeGreaterThan(5)
    }
    expect(fs.readdirSync('public/data/domerock-ayah').length).toBeGreaterThanOrEqual(45)
  })
})

describe('hədis — yalnız istinad', () => {
  it('Buxari 1189 — hadith-api bölmə 20 aralığında; etiket = nömrə', () => {
    for (const x of DR_HADITH) {
      expect(x.book).toBe('bukhari')
      const sec = BOOK_DATA.bukhari.sections.find(s => s[0] === x.sec)
      expect(x.n).toBeGreaterThanOrEqual(sec[2])
      expect(x.n).toBeLessThanOrEqual(sec[3])
      expect(x.label).toBe(`Buxari ${x.n}`)
    }
    expect(DR_HADITH.map(x => x.n)).toEqual([1189])
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/dome-of-the-rock', 'en'], ['/ar/dome-of-the-rock', 'ar']]) {
    it(`${lang}: 1-ci addım (qaya), xətlər açıq, tarix, mənbələr, hədis keçidi`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/DomeOfTheRockPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect((html.match(/data-testid="dr-step"/g) || []).length).toBe(DR_STEPS.length)
      expect((html.match(/data-testid="dr-hist"/g) || []).length).toBe(DR_HISTORY.length)
      expect(html).toContain('data-testid="dr-art" data-step="rock" data-lines="on"')
      expect(html).not.toContain('data-testid="dr-ayahs"')
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="dr-reduced"')
      for (const s of Object.values(DR_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).toContain(`href="/${lang}/hadith-library#bukhari/20/1189"`)
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})

describe('marşrut, meta və naviqasiya', () => {
  it('/dome-of-the-rock marşrutu, 5 dildə meta və menyu adı var', async () => {
    const { META } = await import('../../src/seo/meta.js')
    const { PAGES, pathFor } = await import('../../src/seo/routes.js')
    const { navGroupOf } = await import('../../src/data/navigation.js')
    expect(PAGES.find(p => p.key === 'domeoftherock')?.path).toBe('dome-of-the-rock')
    expect(pathFor('domeoftherock', 'ar')).toBe('/ar/dome-of-the-rock')
    for (const l of LANGS) { expect(META.domeoftherock[l].t, l).toBeTruthy(); expect(META.domeoftherock[l].d.length, l).toBeGreaterThan(80) }
    expect(navGroupOf('domeoftherock')).toBeTruthy()
  })
})
