// /mihrab — «Mehrab və qiblə»: mətn strukturu (5 dil), hər iddianın mənbəsi, ənənəvi istiqamətlərin
// astronomik hesabı (mənbədəki rəqəmlərlə üst-üstə düşür), bugünkü qiblə saytın ortaq düsturu ilə,
// mehrab həndəsəsi, ayələr yalnız generatordan, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { MH_T } from '../../src/components/mihrab/mihrabText.js'
import {
  MH_SRC, MH_STEPS, MH_STYLES, MH_REGIONS, MH_METHODS, MH_CASES, MH_FACTS, MH_REFS, srcList,
} from '../../src/components/mihrab/mihrabData.js'
import {
  riseAzimuth, folkBearing, modernQibla, angleGap, roundDeg, polar, sectorPath, archPath, archApex,
  muqarnasCells, voussoirs, planPath, ELEV, CANOPUS_DEC,
} from '../../src/components/mihrab/mihrabGeom.js'
import { qiblaBearing } from '../../src/utils/paperDial.js'
import { MH_AR } from '../../src/data/mihrabAyahs.gen.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(MH_T.az)
    for (const l of LANGS) {
      expect(shape(MH_T[l]), l).toEqual(ref)
      for (const s of strings(MH_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('addım, üslub, bölgə, üsul, hal və fakt mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = MH_T[l]
      expect(Object.keys(t.steps).sort()).toEqual(MH_STEPS.map(p => p.id).sort())
      expect(Object.keys(t.styles).sort()).toEqual(MH_STYLES.map(p => p.id).sort())
      expect(Object.keys(t.regions).sort()).toEqual(MH_REGIONS.map(p => p.id).sort())
      expect(Object.keys(t.methods).sort()).toEqual(MH_METHODS.map(p => p.id).sort())
      expect(Object.keys(t.cases).sort()).toEqual(MH_CASES.map(p => p.id).sort())
      expect(Object.keys(t.facts).sort()).toEqual(MH_FACTS.map(p => p.id).sort())
      for (const c of MH_CASES) expect(Object.keys(t.cases[c.id].dirs).sort(), `${l}/${c.id}`).toEqual(c.dirs.map(d => d.id).sort())
      for (const r of MH_REGIONS) expect(t.kinds[r.kind], `${l}/${r.kind}`).toBeTruthy()
      for (const s of MH_STYLES) expect(t.planShapes[s.plan]).toBeTruthy()
      expect(t.stepOf(2, 8)).toMatch(/2/)
      expect(t.stepOf(2, 8)).toMatch(/8/)
    }
  })
  it('ərəbcə mətndə latın hərfi yoxdur; azərbaycanca mətndə türkcə apostrof şəkilçisi yoxdur', () => {
    for (const s of strings(MH_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(MH_T.az)) expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
  })
  it('Peyğəmbərin adı ilə ﷺ; qeyri-elmi nəzəriyyə (Petra) yoxdur; hədis mətni və dərəcəsi yoxdur', () => {
    for (const l of LANGS) {
      const all = strings(MH_T[l]).join('\n')
      expect(all, l).toContain('ﷺ')
      expect(all, l).not.toMatch(/Petra|Петра|بترا|Gibson|Гибсон/i)
      // «Həsən» burada Sultan Həsənin adıdır — dərəcə kimi yoxlanmır
      expect(all, l).not.toMatch(/sahih|səhih|сахих|صحيح|zəif|zayıf|ضعيف|Albani|Albânî/i)
    }
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(MH_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set()
    for (const list of [MH_STEPS, MH_STYLES, MH_REGIONS, MH_METHODS, MH_CASES, MH_FACTS]) {
      for (const it of list) {
        expect(it.src.length, it.id).toBeGreaterThan(0)
        for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
        expect(srcList(it.src)).toHaveLength(it.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https, yalnız ensiklopediya / akademik məqalə / muzey; ad xarici dildədir və lang atributu var', () => {
    for (const s of Object.values(MH_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(en\.wikipedia\.org\/wiki|islamansiklopedisi\.org\.tr|muslimheritage\.com|www\.metmuseum\.org\/art\/collection\/search)\//)
      expect(['en', 'tr']).toContain(s.lang)
      expect(s.label.length).toBeGreaterThan(5)
    }
  })
})

describe('ənənəvi istiqamətlər — astronomik hesab mənbədəki rəqəmlərlə üst-üstə düşür', () => {
  const cairo = MH_CASES.find(c => c.id === 'cairo')
  it('Süheylin meyli saytın ulduz kataloqundandır', () => {
    expect(CANOPUS_DEC).toBeCloseTo(-52.7, 1)
  })
  it('Qahirə: qış gündoğanı ≈ 117°, Süheylin doğuşu ≈ 156°, batışı ≈ 204° (əl-Məqrizi)', () => {
    const deg = (id) => cairo.dirs.find(d => d.id === id).deg
    expect(Math.abs(folkBearing('winterSunrise', cairo.lat) - deg('sahaba'))).toBeLessThan(1)
    expect(Math.abs(folkBearing('canopusRise', cairo.lat) - deg('canopusRise'))).toBeLessThan(1.5)
    expect(Math.abs(folkBearing('canopusSet', cairo.lat) - deg('canopusSet'))).toBeLessThan(1.5)
  })
  it('bugünkü hesab mənbədəki rəqəmlərlə: Qahirə ≈ 135°, Mərakeş 91°, Təncə 97°, Tunis 110°–113°', () => {
    expect(Math.abs(modernQibla(cairo.lat, cairo.lng) - 135)).toBeLessThan(1.5)
    expect(Math.round(modernQibla(31.6295, -7.9811))).toBe(91)
    expect(Math.round(modernQibla(35.7595, -5.834))).toBe(97)
    const tun = MH_CASES.find(c => c.id === 'tunisia')
    const q = modernQibla(tun.lat, tun.lng)
    expect(q).toBeGreaterThan(110 - 0.5); expect(q).toBeLessThan(113.5)
  })
  it('bugünkü qiblə saytın ortaq düsturu ilədir (/qibla ilə eyni)', () => {
    for (const r of MH_REGIONS) expect(modernQibla(r.lat, r.lng)).toBeCloseTo(qiblaBearing(r.lat, r.lng), 9)
  })
  it('bölgələr: hər birinin ənənəvi istiqaməti hesablanır, Suriyada Süheyl qibləyə yaxındır', () => {
    for (const r of MH_REGIONS) {
      const b = folkBearing(r.kind, r.lat)
      expect(b, r.id).not.toBeNull()
      expect(b).toBeGreaterThanOrEqual(0); expect(b).toBeLessThan(360)
    }
    const sy = MH_REGIONS.find(r => r.id === 'syria')
    expect(angleGap(folkBearing(sy.kind, sy.lat), modernQibla(sy.lat, sy.lng))).toBeLessThan(5)
    const iq = MH_REGIONS.find(r => r.id === 'iraq')
    expect(folkBearing(iq.kind, iq.lat)).toBeGreaterThan(235)
  })
  it('Süheyl 37°-dən şimalda doğmur (null), bucaq köməkçiləri', () => {
    expect(riseAzimuth(CANOPUS_DEC, 40)).toBeNull()
    expect(angleGap(350, 10)).toBe(20)
    expect(angleGap(10, 350)).toBe(20)
    expect(roundDeg(359.6)).toBe(0)
    expect(polar(100, 100, 50, 0)).toEqual([100, 50])
    expect(polar(100, 100, 50, 90)).toEqual([150, 100])
    expect(sectorPath(0, 0, 10, 0, 200)).toMatch(/ 0 1 1 /)
  })
  it('hallar: dərəcələr 0–360, aralıqlar artan', () => {
    for (const c of MH_CASES) {
      for (const d of c.dirs) {
        if (d.range) { expect(d.range[0]).toBeLessThan(d.range[1]) } else { expect(d.deg).toBeGreaterThanOrEqual(0); expect(d.deg).toBeLessThan(360) }
      }
    }
  })
})

describe('mehrab həndəsəsi', () => {
  const { x0, x1, spring } = ELEV
  it('sivri tağ yarımdairədən hündürdür; tağ yolu dayaqlardan başlayır və bitir', () => {
    expect(archApex('pointed', x0, x1, spring)).toBeLessThan(archApex('round', x0, x1, spring))
    for (const k of ['round', 'pointed']) {
      const d = archPath(k, x0, x1, spring)
      expect(d.startsWith(`M${x0} ${spring}`)).toBe(true)
      expect(d.endsWith(`${x1} ${spring}`)).toBe(true)
    }
  })
  it('müqərnəs: 4 pillə, yuxarı getdikcə azalan hücrə sayı (7, 5, 3, 1)', () => {
    const cells = muqarnasCells(x0, x1, spring, archApex('pointed', x0, x1, spring), 4)
    const per = [0, 1, 2, 3].map(k => cells.filter(c => c.tier === k).length)
    expect(per).toEqual([7, 5, 3, 1])
  })
  it('ablaq: növbəli iki rəng', () => {
    const v = voussoirs('pointed', x0, x1, spring, 11, 13)
    expect(v).toHaveLength(13)
    expect(v.filter(x => x.alt)).toHaveLength(6)
  })
  it('plan: hər üslubun planı qapalı konturdur', () => {
    for (const s of MH_STYLES) expect(planPath(s.plan)).toMatch(/^M.*Z$/)
    expect(new Set(MH_STYLES.map(s => s.plan)).size).toBe(3)
  })
})

describe('ayələr — yalnız generatordan (saytın Quran mətni)', () => {
  it('2:144 və 3:37 ərəbcə mətni gen faylındadır, tərcümə faylları var', () => {
    expect(MH_REFS).toEqual(['2:144', '3:37'])
    for (const r of MH_REFS) expect(MH_AR[r]?.length, r).toBeGreaterThan(40)
    expect(MH_AR['3:37']).toContain('ٱلْمِحْرَابَ')
    for (const l of ['az', 'en', 'ru', 'tr']) {
      const d = JSON.parse(fs.readFileSync(`public/data/mihrab-ayah/${l}.json`, 'utf8'))
      for (const r of MH_REFS) expect(d.tr[r]?.length, `${l} ${r}`).toBeGreaterThan(20)
      expect(d.by.length).toBeGreaterThan(2)
    }
  })
  it('mətn modullarında ayə mətni yazılmayıb', () => {
    const all = LANGS.flatMap(l => strings(MH_T[l])).join('\n')
    expect(all).not.toContain(MH_AR['2:144'].slice(0, 20))
    expect(all).not.toMatch(/شَطْرَ|قَدْ نَرَىٰ/)
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/mihrab', 'en'], ['/ar/mihrab', 'ar']]) {
    it(`${lang}: erkən üslub, 1-ci addım, 8 addım, 5 bölgə, 5 hal, mənbələr lang ilə`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: MihrabPage } = await import('../../src/pages/MihrabPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(MihrabPage, { setPage: () => {} }))))
      expect((html.match(/data-testid="mh-step"/g) || []).length).toBe(MH_STEPS.length)
      expect((html.match(/data-testid="mh-style"/g) || []).length).toBe(MH_STYLES.length)
      expect((html.match(/data-testid="mh-region"/g) || []).length).toBe(MH_REGIONS.length)
      expect((html.match(/data-testid="mh-case"/g) || []).length).toBe(MH_CASES.length)
      expect(html).toContain('data-testid="mh-panel" data-step="wall"')
      expect(html).toContain('data-style="early" data-step="0"')
      expect(html).toContain('data-testid="mh-region-card" data-region="maghrib"')
      expect(html).toContain('data-testid="mh-case-card" data-case="cairo"')
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="mh-reduced"')
      expect(html).not.toContain('data-testid="mh-ayahs"')
      for (const s of Object.values(MH_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).toMatch(/<bdi lang="tr">TDV İslâm Ansiklopedisi — Mihrap<\/bdi>/)
      expect(html).toMatch(new RegExp(`href="/${lang}/qibla"`))
      expect(html).toMatch(new RegExp(`href="/${lang}/sine-quadrant"`))
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})
