// /tawheed — «Tövhid»: mətn strukturu (5 dil), mənbələr, ayələr yalnız generatordan (saytın Osmani mətni ilə
// hərfi-hərfinə eyni), hədis yalnız istinad (Buxari/Müslim, kitabxananın bölmə aralığında), dərs və lüğət
// keçidləri mövcuddur, marşrut/meta/naviqasiya, SSR = ilk render, statik SEO bloku.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { TW_T } from '../../src/components/tawheed/tawheedText.js'
import {
  TW_SRC, TW_KINDS, TW_ALL_THREE, TW_MEANING, TW_NAFY, TW_HADITH, TW_CONDS, TW_LESSONS, TW_GLOSS,
  TW_RANGES, TW_REFS, KALIMA, KALIMA_FULL, srcList, expandRange,
} from '../../src/components/tawheed/tawheedData.js'
import { TW_AR } from '../../src/data/tawheedAyahs.gen.js'
import { displayAyah } from '../../src/utils/quranText.js'
import { BOOK_DATA } from '../../src/data/hadithLibrary.js'
import { GLOSSARY_SLUGS, LESSON_SLUGS } from '../../src/seo/detailSlugs.js'
import { pathFor, PAGES } from '../../src/seo/routes.js'
import { pickMeta } from '../../src/seo/meta.js'
import { navGroupOf } from '../../src/data/navigation.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Array.isArray(o) ? o.map(shape)
    : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o('X'))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar (massivlərin uzunluğu da), boş sətir yoxdur', () => {
    const ref = shape(TW_T.az)
    for (const l of LANGS) {
      expect(shape(TW_T[l]), l).toEqual(ref)
      for (const s of strings(TW_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('növ, şərt, hissə, dərs, lüğət və nəfy-isbat mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = TW_T[l]
      expect(Object.keys(t.kinds).sort(), l).toEqual(TW_KINDS.map(k => k.id).sort())
      expect(Object.keys(t.conds).sort(), l).toEqual(TW_CONDS.map(c => c.id).sort())
      expect(Object.keys(t.parts).sort(), l).toEqual(['all', 'ithbat', 'nafy'])
      expect(Object.keys(t.lessons).sort(), l).toEqual([...TW_LESSONS].sort())
      expect(Object.keys(t.nafyEv).sort(), l).toEqual([...TW_NAFY.refs].sort())
      for (const g of TW_GLOSS) expect(t.gloss[g.id], `${l}/${g.id}`).toBeTruthy()
      for (const k of TW_KINDS) for (const g of k.gloss) expect(t.gloss[g], `${l}/${g}`).toBeTruthy()
      expect(t.trOf('Asad')).toContain('Asad')
    }
  })
  it('ərəbcə mətndə latın hərfi yoxdur; azərbaycanca mətndə türkcə apostrof şəkilçisi yoxdur', () => {
    for (const s of strings(TW_T.ar).filter(x => x !== 'X' && !x.includes('X'))) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(TW_T.az)) expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
  })
  it('ayə mətni, hədis mətni və dərəcəsi yazılmayıb; Peyğəmbərin adı ilə ﷺ', () => {
    for (const l of LANGS) {
      const all = strings(TW_T[l]).join('\n')
      expect(all, l).toContain('ﷺ')
      // «تصحيح» (düzgün saymaq) dərəcə sözü deyil — yalnız ayrıca söz kimi «صحيح» yoxlanır
      expect(all, l).not.toMatch(/\bsahih\b|səhih|сахих|(?<!\p{L})صحيح|zəif|zayıf|ضعيف|Albani|Albânî|\bhasan\b|həsən/iu)
      // generatorun ayə mətnindən heç bir parça mətn modulunda yoxdur
      for (const r of TW_REFS) expect(all, `${l} ${r}`).not.toContain(TW_AR[r].slice(0, 24))
    }
  })
  it('şəxsə hökm yoxdur: «bu səhifədə hökm verilmir» qeydi hər dildə var və «Təkfir» terminə keçid var', () => {
    for (const l of LANGS) expect(TW_T[l].note.length, l).toBeGreaterThan(80)
    expect(TW_GLOSS.map(g => g.id)).toContain('takfir')
  })
})

describe('content-review düzəlişləri', () => {
  it('yoxlanıla bilməyən hərfi sitat yoxdur; «böyük şirk» iddiası yoxdur; tağutu inkarın «əksi» yoxdur', () => {
    for (const l of LANGS) {
      const all = strings(TW_T[l]).join('\n')
      expect(all, l).not.toMatch(/صفة مضمرة|كان تشهّده كذبًا|لما نفيتَ الإلهية|ابن جرير|Ibn Jarir|İbn Cərir|Ибн Джарир|İbn Cerîr/)
      expect(all, l).not.toMatch(/major shirk|böyük şirk|большой ширк|büyük şirk|شرك أكبر/i)
      expect(TW_T[l].conds.kufr.opp, l).toBeUndefined()
      expect(TW_T[l].conds.ikhlas.opp, l).toMatch(/^(Şirk|Shirk|Ширк|الشرك)$/)
      expect(TW_T[l].hadithNote, l).toMatch(/12295/)
      expect(TW_T[l].allThree, l).toMatch(/236/)
    }
    expect(TW_T.en.wrongH).toBe('Why not “there is no god (existing) except Allah”?')
    expect(TW_T.ar.wrongH).toContain('لا موجود إلا الله')
    expect(TW_T.tr.nafyEv['2:256']).not.toContain('nefiy')
  })
})

describe('məlumat — mənbələr, kəlmə, şərtlər', () => {
  it('istifadə olunan hər mənbə mövcuddur, https, lang var', () => {
    const used = new Set([...TW_KINDS.flatMap(k => k.src), ...TW_MEANING.src, ...TW_NAFY.src, ...TW_CONDS.flatMap(c => c.src), 'dorarKinds'])
    for (const id of used) expect(TW_SRC[id], id).toBeTruthy()
    for (const s of Object.values(TW_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(binbaz\.org\.sa|islamqa\.info|dorar\.net)\//)
      expect(['ar', 'en']).toContain(s.lang)
    }
    for (const c of TW_CONDS) expect(srcList(c.src).length, c.id).toBeGreaterThan(0)
  })
  it('kəlmə tam olaraq «لَا إِلَٰهَ إِلَّا ٱللَّهُ», iki hissə: nəfy və isbat', () => {
    expect(KALIMA_FULL).toBe('لَا إِلَٰهَ إِلَّا ٱللَّهُ')
    expect(KALIMA.nafy).toBe('لَا إِلَٰهَ')
    expect(KALIMA.ithbat).toBe('إِلَّا ٱللَّهُ')
  })
  it('şərtlər: 7 (Hafiz əl-Hakəmi) + səkkizinci (İbn Baz, tağutu inkar); hər birinin bir dəlil ayəsi var', () => {
    expect(TW_CONDS.map(c => c.id)).toEqual(['ilm', 'yaqin', 'qabul', 'inqiyad', 'sidq', 'ikhlas', 'mahabbah', 'kufr'])
    expect(TW_CONDS.filter(c => c.extra).map(c => c.id)).toEqual(['kufr'])
    for (const c of TW_CONDS) {
      expect(expandRange(c.ref).length, c.id).toBeGreaterThan(0)
      expect(c.tl.length).toBeGreaterThan(2)
    }
    expect(TW_CONDS.find(c => c.id === 'kufr').ref).toBe('2:256')
  })
  it('nəfy və isbat dəlilləri: 2:256, 43:26–28 (İbrahim), 16:36; üç növ bir ayədə — 19:65', () => {
    expect(TW_NAFY.refs).toEqual(['2:256', '43:26-28', '16:36'])
    expect(TW_ALL_THREE).toBe('19:65')
    expect(TW_KINDS.find(k => k.id === 'asma').refs).toContain('42:11')
  })
})

describe('ayələr — yalnız generatordan, saytın Quran mətni ilə hərfi-hərfinə eyni', () => {
  const uth = JSON.parse(fs.readFileSync('seo-data/quran/quran-uthmani.json', 'utf8'))
  it('hər aralıq ayə-ayə açılıb, gen faylında mətn saytın Osmani mətninin göstərilən formasıdır', () => {
    expect(TW_REFS).toEqual([...new Set(TW_RANGES.flatMap(expandRange))])
    expect(Object.keys(TW_AR).sort()).toEqual([...TW_REFS].sort())
    for (const r of TW_REFS) {
      const [s, a] = r.split(':').map(Number)
      expect(TW_AR[r], r).toBe(displayAyah(uth.ayahs[s - 1][a - 1], s, a - 1))
    }
  })
  it('tərcümə faylları saytın nəşrlərindən; 4 əsas dil + əlavə dillər', () => {
    for (const l of ['az', 'en', 'ru', 'tr']) {
      const d = JSON.parse(fs.readFileSync(`public/data/tawheed-ayah/${l}.json`, 'utf8'))
      for (const r of TW_REFS) expect(d.tr[r]?.length, `${l} ${r}`).toBeGreaterThan(10)
      expect(d.by.length).toBeGreaterThan(2)
    }
    expect(JSON.parse(fs.readFileSync('public/data/tawheed-ayah/az.json', 'utf8')).by).toMatch(/Məmmədəliyev/)
    expect(fs.readdirSync('public/data/tawheed-ayah').length).toBeGreaterThanOrEqual(45)
  })
})

describe('hədis — yalnız istinad, Buxari/Müslim, kitabxananın bölmə aralığında', () => {
  it('hər istinadın bölməsi və nömrəsi hadith-api aralığındadır; Buxari nömrəsi = etiket', () => {
    for (const [id, x] of Object.entries(TW_HADITH)) {
      expect(['bukhari', 'muslim'], id).toContain(x.book)
      const sec = BOOK_DATA[x.book].sections.find(s => s[0] === x.sec)
      expect(sec, id).toBeTruthy()
      expect(x.n, id).toBeGreaterThanOrEqual(sec[2])
      expect(x.n, id).toBeLessThanOrEqual(sec[3])
      expect(x.label, id).toMatch(x.book === 'bukhari' ? new RegExp(`^Buxari ${x.n}$`) : /^Müslim \d+$/)
    }
    // Müslim: Fuad Əbdülbaqi nömrəsi → hadith-api nömrəsi (eng-muslim, bölmə 1, arabicnumber ilə yoxlanılıb)
    expect(TW_HADITH.m26.n).toBe(136)
    expect(TW_HADITH.m23.n).toBe(130)
    for (const c of TW_CONDS) for (const id of c.hadith) expect(TW_HADITH[id], `${c.id}/${id}`).toBeTruthy()
  })
})

describe('keçidlər, marşrut, meta, naviqasiya', () => {
  it('dərslər və lüğət terminləri saytda mövcuddur', () => {
    for (const s of TW_LESSONS) expect(LESSON_SLUGS, s).toContain(s)
    for (const g of TW_GLOSS) expect(GLOSSARY_SLUGS, g.id).toContain(g.id)
    for (const k of TW_KINDS) for (const g of k.gloss) expect(GLOSSARY_SLUGS, g).toContain(g)
  })
  it('/tawheed marşrutu, 5 dildə meta, «Hədis və bilik» qrupu', () => {
    expect(PAGES.find(p => p.key === 'tawheed')?.path).toBe('tawheed')
    expect(pathFor('tawheed', 'az')).toBe('/tawheed')
    expect(pathFor('tawheed', 'ar')).toBe('/ar/tawheed')
    for (const l of LANGS) {
      const m = pickMeta('tawheed', l)
      expect(m.t.length, l).toBeGreaterThan(20)
      expect(m.d.length, l).toBeGreaterThan(80)
    }
    expect(navGroupOf('tawheed')).toBe('knowledge')
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/tawheed', 'en'], ['/ar/tawheed', 'ar'], ['/tawheed', 'az']]) {
    it(`${lang}: 1-ci sekmə, kəlmə «bütöv», 8 şərt bağlı, mənbələr lang ilə, alert yoxdur`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: TawheedPage } = await import('../../src/pages/TawheedPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(TawheedPage, { setPage: () => {} }))))
      expect((html.match(/data-testid="tw-tab"/g) || []).length).toBe(3)
      expect(html).toMatch(/aria-selected="true"[^>]*data-kind="rub"/)
      expect(html).toContain('data-testid="tw-kind-panel" data-kind="rub"')
      expect(html).toContain('data-testid="tw-split" data-part="all"')
      expect((html.match(/data-testid="tw-cond"/g) || []).length).toBe(8)
      expect((html.match(/data-testid="tw-cond-toggle"[^>]*aria-expanded="false"/g) || []).length).toBe(8)
      expect(html).not.toContain('role="alert"')
      expect(html).toContain('لَا إِلَٰهَ')
      for (const s of Object.values(TW_SRC)) expect(html).toContain(s.url)
      expect(html).toMatch(/<bdi lang="ar">ابن باز/)
      const pre = lang === 'az' ? '' : `/${lang}`
      expect(html).toContain(`href="${pre}/learn/kitab-at-tawhid"`)
      expect(html).toContain(`href="${pre}/glossary/takfir"`)
      expect(html).toContain(`href="${pathFor('hadithbooks', lang)}#muslim/1/136"`)
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})

describe('seo-body — statik blok', () => {
  it('başlıq, üç növ, şərtlər, ayələr, hədis keçidləri, mənbələr; ərəbcədə tərcümə yoxdur', async () => {
    const { staticBodyFor } = await import('../../scripts/seo-body.mjs')
    const az = staticBodyFor('tawheed', 'az')
    expect(az).toContain(TW_T.az.title)
    for (const k of TW_KINDS) expect(az).toContain(TW_T.az.kinds[k.id].name)
    for (const c of TW_CONDS) expect(az).toContain(TW_T.az.conds[c.id].name)
    expect(az).toContain(TW_AR['43:26'])
    expect(az).toContain('Məmmədəliyev')
    expect(az).toContain('#muslim/1/136')
    expect(az).toContain('dorar.net/aqeeda/302')
    expect(staticBodyFor('tawheed', 'en')).toContain('Asad')
    expect(staticBodyFor('tawheed', 'ar')).not.toContain('Asad')
    expect(staticBodyFor('tawheed', 'en', 'x')).toBe('')
  })
})
