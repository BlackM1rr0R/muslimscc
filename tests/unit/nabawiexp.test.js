// /nabawi-expansions — «Məscidi-Nəbəvinin genişlənməsi»: mətn strukturu (5 dil), sahələr mənbədəki rəqəmlə,
// sxematik formanın sahəsi mənbəyə uyğun (shoelace), işarələr, hədis yalnız istinad, foto yoxdur, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { NX_T } from '../../src/components/nabawiexp/nxText.js'
import {
  NX_SRC, NX_ERAS, NX_MARKS, NX_HADITH, NX_FACTS, polyArea, ringArea, bbox, eraIndex, hujrahInside, fmtNum, srcList,
} from '../../src/components/nabawiexp/nxData.js'
import { frameFor, scaleBar } from '../../src/components/nabawiexp/nxData.js'
import { BOOK_DATA } from '../../src/data/hadithLibrary.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(2, 12))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])
const inPoly = ([x, y], poly) => {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur; dövrlər məlumatla uyğundur', () => {
    const ref = shape(NX_T.az)
    for (const l of LANGS) {
      expect(shape(NX_T[l]), l).toEqual(ref)
      for (const s of strings(NX_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
      expect(Object.keys(NX_T[l].eras)).toEqual(NX_ERAS.map(e => e.id))
      expect(Object.keys(NX_T[l].facts).sort()).toEqual(NX_FACTS.map(f => f.id).sort())
    }
  })
  it('say ifadəsi bütöv cümlədir; rus dilində «раза/раз» düzgün', () => {
    expect(NX_T.ru.times(2)).toMatch(/2 раза/)
    expect(NX_T.ru.times(5)).toMatch(/5 раз /)
    expect(NX_T.ru.times(12)).toMatch(/12 раз /)
    expect(NX_T.ru.times(96)).toMatch(/96 раз /)
    for (const l of LANGS) expect(NX_T[l].times(16), l).toMatch(/16/)
    expect(NX_T.ar.times(2)).not.toMatch(/\d/)
  })
  it('ərəbcə mətndə latın sözü yoxdur; azərbaycanca mətndə türkcə şəkilçi və â/î/û yoxdur; ﷺ var', () => {
    // ərəbcədə yeganə latın sözü mənbənin qısaltmasıdır: «موسوعة الإسلام (TDV)»
    for (const s of strings(NX_T.ar)) expect(s.replace(/\(TDV\)/g, ''), s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(NX_T.az)) {
      expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
      expect(s, s).not.toMatch(/[âîû]/u)
    }
    for (const l of LANGS) expect(strings(NX_T[l]).join('\n'), l).toContain('ﷺ')
  })
  it('content-review: qiblə faktı, Hücrə — Aişənin otağı (TDV), «qəbir» yoxdur, Səudiyyə başlıqları neytral', () => {
    expect(NX_T.en.facts.qibla).not.toMatch(/himself/)
    expect(NX_T.en.facts.qibla).toMatch(/sixteen or seventeen months/)
    for (const l of LANGS) expect(NX_T[l].hujrahIn, l).toMatch(/Aiş|Aisha|Аиш|Âişe|عائشة/)
    expect(LANGS.flatMap(l => strings(NX_T[l])).join('\n')).not.toMatch(/\bgrave|qəbir|могил|kabir|قبر/i)
    expect(NX_T.en.eras.fahd.name).toBe('The 1984–1994 expansion (King Fahd)')
    for (const l of LANGS) for (const id of ['saudi1', 'faisal', 'fahd']) expect(NX_T[l].eras[id].nameNote, `${l} ${id}`).toMatch(/Vikip|Wikip|Википед|ويكيبيديا/)
    for (const l of LANGS) for (const id of ['saudi1', 'faisal', 'fahd']) expect(NX_T[l].eras[id].name, `${l} ${id}`).toMatch(/19\d\d/)
  })
  it('hədisin özü və dərəcəsi yazılmayıb; «mənbələr fərqlidir» qeydləri var', () => {
    const all = LANGS.flatMap(l => strings(NX_T[l])).join('\n')
    expect(all).not.toMatch(/sahih\b(?! al-Bukhari)|səhih\b(?! əl-Buxari)|zəif|zayıf|ضعيف|Albani/i)
    expect(all).not.toMatch(/garden(s)? of Paradise|cənnət bağ|сад(ов)? рая|رياض الجنة|cennet bahçe/i)
    for (const l of LANGS) {
      const t = NX_T[l]
      for (const id of ['mahdi', 'saudi1', 'faisal', 'fahd']) expect(t.eras[id].text.length, `${l} ${id}`).toBeGreaterThan(60)
      expect(t.areaAlt('1'), l).toMatch(/1/)
    }
  })
})

describe('sahələr və sxematik formalar', () => {
  it('TDV rəqəmləri: 1022 → 2433 → 4088 → 5378 → ~7500 → 9309 → 9429 → 10 939 → 16 326 → 98 326', () => {
    expect(NX_ERAS.map(e => e.area)).toEqual([1022, 2433, 4088, 5378, 7500, 9309, 9429, 10939, 16326, 16326, 98326, 98326])
    expect(NX_ERAS.find(e => e.id === 'uthman').areaAlt).toBe(5061.5)
  })
  it('hər formanın sahəsi mənbədəki rəqəmdən ±2%-dən çox fərqlənmir; sahə azalmır', () => {
    let prev = 0
    for (const e of NX_ERAS) {
      const a = polyArea(e.poly)
      expect(Math.abs(a / e.area - 1), e.id).toBeLessThan(0.02)
      expect(a, e.id).toBeGreaterThanOrEqual(prev - 1)
      prev = a
    }
  })
  it('əlavə sahələr: qərbdə 35 000 m² kölgəlik, 235 000 m² həyət zolağı', () => {
    const faisal = NX_ERAS.find(e => e.id === 'faisal'), later = NX_ERAS.find(e => e.id === 'later')
    expect(Math.abs(polyArea(faisal.extra.poly) - 35000)).toBeLessThan(10)
    expect(bbox([faisal.extra.poly]).x1).toBeLessThanOrEqual(bbox([faisal.poly]).x0)
    expect(Math.abs(ringArea(later.extra.poly, later.poly) / 235000 - 1)).toBeLessThan(0.001)
  })
  it('Rövzə ~22 × 15 m (TDV), Hücrə əl-Vəliddən əvvəl kənarda, sonra içəridə; minbər h. 7-dən', () => {
    const r = bbox([NX_MARKS.rawdah.poly])
    expect(r.x1 - r.x0).toBe(22)
    expect(r.y1 - r.y0).toBe(15)
    const hj = [NX_MARKS.hujrah.x, NX_MARKS.hujrah.y]
    NX_ERAS.forEach((e, i) => {
      expect(inPoly(hj, e.poly), e.id).toBe(hujrahInside(i))
      if (i >= eraIndex('prophet7')) expect(inPoly([NX_MARKS.minbar.x, NX_MARKS.minbar.y], e.poly), e.id).toBe(true)
    })
    expect(eraIndex(NX_MARKS.minbar.from)).toBe(1)
  })
  it('kamera hər dövrdə formanı kadra sığdırır; miqyas xətti 40 px-dən uzun', () => {
    for (let i = 0; i < NX_ERAS.length; i++) {
      const { s, tx, ty } = frameFor(i)
      const b = bbox([NX_ERAS[i].poly])
      for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y1]]) {
        const X = s * x + tx, Y = s * y + ty
        expect(X).toBeGreaterThanOrEqual(0); expect(X).toBeLessThanOrEqual(360)
        expect(Y).toBeGreaterThanOrEqual(0); expect(Y).toBeLessThanOrEqual(380)
      }
      expect(s * scaleBar(s)).toBeGreaterThanOrEqual(40)
    }
    expect(frameFor(0).s).toBeGreaterThan(frameFor(NX_ERAS.length - 1).s * 5)
  })
  it('rəqəm yazılışı dilə görə (Intl-siz)', () => {
    expect(fmtNum(98326, 'en')).toBe('98,326')
    expect(fmtNum(98326, 'tr')).toBe('98.326')
    expect(fmtNum(98326, 'az')).toBe(`98${String.fromCharCode(160)}326`)
    expect(fmtNum(5061.5, 'ru')).toBe('5061,5')
    expect(fmtNum(1022, 'en')).toBe('1022')
  })
})

describe('mənbələr və hədis', () => {
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir; URL-lər https', () => {
    const ids = Object.keys(NX_SRC), used = new Set(['tdvRawdah'])
    for (const it of [...NX_ERAS, ...NX_FACTS, ...Object.values(NX_MARKS)]) {
      for (const s of it.src) { expect(ids).toContain(s); used.add(s) }
      expect(srcList(it.src)).toHaveLength(it.src.length)
    }
    expect([...used].sort()).toEqual([...ids].sort())
    for (const s of Object.values(NX_SRC)) expect(s.url).toMatch(/^https:\/\/(islamansiklopedisi\.org\.tr|en\.wikipedia\.org\/wiki)\//)
  })
  it('Buxari 1189, 1190, 1195, 1196 — hadith-api bölmə 20 aralığında; etiket = nömrə', () => {
    const all = [...NX_HADITH.rawdah, ...NX_HADITH.virtue]
    expect(all.map(x => x.n)).toEqual([1195, 1196, 1189, 1190])
    const sec = BOOK_DATA.bukhari.sections.find(s => s[0] === 20)
    for (const x of all) {
      expect(x.book).toBe('bukhari'); expect(x.sec).toBe(20)
      expect(x.n).toBeGreaterThanOrEqual(sec[2]); expect(x.n).toBeLessThanOrEqual(sec[3])
      expect(x.label).toBe(`Buxari ${x.n}`)
    }
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/nabawi-expansions', 'en'], ['/ar/nabawi-expansions', 'ar']]) {
    it(`${lang}: 1-ci dövr, oynatma dayanıb, hədis keçidləri, foto yoxdur`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/NabawiExpansionPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect((html.match(/data-testid="nx-era"/g) || []).length).toBe(NX_ERAS.length)
      expect(html).toContain('data-testid="nx-art" data-era="prophet1" data-i="0"')
      expect(html).toContain('data-testid="nx-hujrah" data-inside="no"')
      expect(html).not.toContain('data-testid="nx-minbar"')
      expect(html).toMatch(/data-testid="nx-play"[^>]*>|aria-pressed="false"[^>]*data-testid="nx-play"/)
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="nx-reduced"')
      expect((html.match(/data-testid="nx-hadith-link"/g) || []).length).toBe(4)
      expect(html).toContain(`href="/${lang}/hadith-library#bukhari/20/1196"`)
      for (const s of Object.values(NX_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})

describe('marşrut, meta və naviqasiya', () => {
  it('/nabawi-expansions marşrutu, 5 dildə meta və menyu adı var', async () => {
    const { META } = await import('../../src/seo/meta.js')
    const { PAGES, pathFor } = await import('../../src/seo/routes.js')
    const { navGroupOf } = await import('../../src/data/navigation.js')
    expect(PAGES.find(p => p.key === 'nabawiexpansion')?.path).toBe('nabawi-expansions')
    expect(pathFor('nabawiexpansion', 'en')).toBe('/en/nabawi-expansions')
    for (const l of LANGS) { expect(META.nabawiexpansion[l].t, l).toBeTruthy(); expect(META.nabawiexpansion[l].d.length, l).toBeGreaterThan(80) }
    expect(navGroupOf('nabawiexpansion')).toBeTruthy()
  })
})
