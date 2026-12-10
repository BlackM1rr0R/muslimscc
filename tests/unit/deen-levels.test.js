// /islam-iman-ihsan — «İslam, İman, İhsan»: mətn strukturu (5 dil), mənbələr, ayələr yalnız generatordan (saytın
// Osmani mətni ilə hərfi-hərfinə eyni), hədis yalnız istinad (Buxari/Müslim, kitabxananın bölmə aralığında), dərs və
// lüğət keçidləri mövcuddur, marşrut/meta/naviqasiya, SSR = ilk render, statik SEO bloku.
// + ana səhifənin «Bu günün şərti» kartı: tarixə görə fırlanma, prerender-də tarixdən asılı HTML yoxdur.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { DL_T } from '../../src/components/deen/deenText.js'
import {
  DL_SRC, DL_HADITH, DL_JIBRIL, DL_LEVELS, DL_ISLAM, DL_ISLAM_HADITH, DL_IMAN, DL_IHSAN, DL_RELATION,
  DL_LESSONS, DL_GLOSS, DL_RANGES, DL_REFS, expandRange,
} from '../../src/components/deen/deenData.js'
import { DL_AR } from '../../src/data/deenAyahs.gen.js'
import { displayAyah } from '../../src/utils/quranText.js'
import { BOOK_DATA } from '../../src/data/hadithLibrary.js'
import { GLOSSARY_SLUGS, LESSON_SLUGS } from '../../src/seo/detailSlugs.js'
import { pathFor, PAGES } from '../../src/seo/routes.js'
import { pickMeta } from '../../src/seo/meta.js'
import { navGroupOf } from '../../src/data/navigation.js'
import { TW_CONDS } from '../../src/components/tawheed/tawheedData.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Array.isArray(o) ? o.map(shape)
    : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o('X'))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(DL_T.az)
    for (const l of LANGS) {
      expect(shape(DL_T[l]), l).toEqual(ref)
      for (const s of strings(DL_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('mərtəbə, rükn, dərəcə, rejim, dərs və lüğət mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = DL_T[l]
      expect(Object.keys(t.levels).sort(), l).toEqual(DL_LEVELS.map(x => x.id).sort())
      expect(Object.keys(t.pillars).sort(), l).toEqual(DL_ISLAM.map(x => x.id).sort())
      expect(Object.keys(t.imanPillars).sort(), l).toEqual(DL_IMAN.map(x => x.id).sort())
      expect(Object.keys(t.degrees).sort(), l).toEqual(DL_IHSAN.map(x => x.id).sort())
      expect(Object.keys(t.relModes).sort(), l).toEqual(Object.keys(DL_RELATION).sort())
      expect(Object.keys(t.lessons).sort(), l).toEqual([...DL_LESSONS].sort())
      for (const g of DL_GLOSS) expect(t.gloss[g.id], `${l}/${g.id}`).toBeTruthy()
      for (const x of [...DL_LEVELS.flatMap(v => v.gloss), ...DL_ISLAM.map(p => p.gloss), ...DL_IMAN.map(p => p.gloss)]) expect(t.gloss[x], `${l}/${x}`).toBeTruthy()
      expect(t.trOf('Asad')).toContain('Asad')
    }
  })
  it('ərəbcə mətndə latın hərfi yoxdur; azərbaycanca mətndə türkcə apostrof şəkilçisi yoxdur', () => {
    for (const s of strings(DL_T.ar).filter(x => !x.includes('X'))) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(DL_T.az)) expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
  })
  it('ayə mətni, hədis mətni və dərəcəsi yazılmayıb; Peyğəmbərin adı ilə ﷺ', () => {
    for (const l of LANGS) {
      const all = strings(DL_T[l]).join('\n')
      expect(all, l).toContain('ﷺ')
      expect(all, l).not.toMatch(/zəif|zayıf|ضعيف|слаб|Albani|Albânî|\bhasan\b|həsən|\bweak\b/iu)
      for (const r of DL_REFS) expect(all, `${l} ${r}`).not.toContain(DL_AR[r].slice(0, 24))
      // Cəbrayıl hədisinin ifadələri (ihsanın tərifi, Qiyamət əlamətləri) sitat kimi yazılmayıb
      expect(all, l).not.toMatch(/كأنك تراه|أن تلد الأمة|ولدت الأمة|slave-woman|kəniz|cariye|рабыня/u)
    }
  })
  it('şəxsə hökm yoxdur: «hökm verilmir» qeydi hər dildə və «Təkfir» terminə keçid; fərqli fikir neytral (əl-Mərvəzi)', () => {
    for (const l of LANGS) {
      expect(DL_T[l].note.length, l).toBeGreaterThan(120)
      expect(DL_T[l].differ, l).toMatch(/Mərvəzi|Marwazi|Марвази|Mervezî|المروزي/)
      expect(DL_T[l].talazum, l).toMatch(/2625/)
      expect(DL_T[l].scholars.ibnRajab.text, l).toMatch(/2623/)
    }
    expect(DL_GLOSS.map(g => g.id)).toContain('takfir')
  })
})

describe('content-review düzəlişləri (2026-11-30)', () => {
  it('ihsanın dərəcələrində Cəbrayıl hədisinin öz ifadəsi yoxdur; ihsanLead-də əl-Hakəmi/İbn Rəcəb yoxdur', () => {
    for (const l of LANGS) {
      const d = strings(DL_T[l].degrees).join(' ')
      expect(d, l).not.toMatch(/as if (seeing|you see)|sees (him|you)|görürmüş|görüyormuş|видит|будто|يراك|تراه|كأنه يشاهد/iu)
      expect(d, l).toMatch(/8/)
      expect(DL_T[l].ihsanLead, l).not.toMatch(/Hakəmi|Hakami|Хаками|Hakemî|الحكمي|Rəcəb|Rajab|Раджаб|Receb|رجب/u)
      expect(DL_T[l].levels.ihsan.count, l).not.toMatch(/1/)
      expect(DL_T[l].relNote.length, l).toBeGreaterThan(40)
    }
    expect(DL_T.ar.ihsanBase).toBe('الدرجة الأساسية')
    expect(DL_T.ar.imanNote).not.toContain('أجمع')
    expect(DL_T.ar.imanNote.startsWith('ذكر علماء السلف')).toBe(true)
  })
  it('Dürər 230 iddiası və mənbəsi yoxdur; Allaha imanın mənbə sətri boşdur; mələklər — 2:285', () => {
    expect(DL_SRC.dorarAllah).toBeUndefined()
    expect(Object.values(DL_SRC).map(x => x.url)).not.toContain('https://dorar.net/aqeeda/230')
    expect(DL_IMAN.find(p => p.id === 'allah').src).toEqual([])
    expect(DL_IMAN.find(p => p.id === 'malaikah').ref).toBe('2:285')
    for (const l of LANGS) expect(strings(DL_T[l]).join(' '), l).not.toMatch(/230/)
  })
  it('ikinci əldən sitatlar «Dürərdə nəql edildiyi kimi» formasındadır; nömrələr yoxlanılıb (2623, 2625, 1066, 1429, 1666)', () => {
    const e = DL_T.en
    for (const k of ['jibrilLead', 'circleNote']) expect(e[k], k).toContain('as cited in Dorar (aqidah 2623)')
    expect(e.scholars.ibnRajab.text.startsWith('Ibn Rajab, as cited in Dorar (aqidah 2623)')).toBe(true)
    expect(e.scholars.ibnBaz.text.startsWith('Ibn Baz, as cited in Dorar (aqidah 2623)')).toBe(true)
    expect(e.talazum).toContain('as cited in Dorar (aqidah 2625)')
    expect(e.differ).toBe('Dorar (aqidah 2623) reports that scholars differed: some distinguish the two names when they are mentioned together, and some, such as Muhammad ibn Nasr al-Marwazi, used them with one meaning.')
    expect(e.imanPillars.malaikah.text).toContain('Dorar (aqidah 1066) states that iman is not valid without it')
  })
  it('rüknlərin mətni göstərilən ayəyə uyğundur (salah 98:5, zakat 2:43, sawm 2:183); ru: «Намаз», «Рамадан»', () => {
    for (const l of LANGS) {
      const p = DL_T[l].pillars
      expect(p.salah.text, l).toContain('98:5'); expect(p.salah.text, l).not.toContain('24:56')
      expect(p.zakat.text, l).toContain('2:43'); expect(p.zakat.text, l).not.toContain('9:11')
      expect(p.sawm.text, l).toContain('2:183'); expect(p.sawm.text, l).not.toContain('2:183–185')
    }
    const ru = strings(DL_T.ru).join(' ')
    expect(ru).not.toMatch(/олитв/)
    expect(ru).not.toContain('рамадан')
    expect(DL_T.ru.pillars.salah.name).toBe('Намаз')
  })
})

describe('məlumat — mənbələr, rüknlər, ayələr', () => {
  it('istifadə olunan hər mənbə mövcuddur, https, lang var', () => {
    const used = new Set([...DL_LEVELS.flatMap(x => x.src), ...DL_ISLAM.flatMap(x => x.src), ...DL_IMAN.flatMap(x => x.src),
      ...Object.values(DL_RELATION).flatMap(x => x.src)])
    for (const id of used) expect(DL_SRC[id], id).toBeTruthy()
    for (const s of Object.values(DL_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(islamqa\.info|dorar\.net)\//)
      expect(['ar', 'en']).toContain(s.lang)
    }
  })
  it('üç mərtəbə: İslam (5) ⊃ İman (6) ⊃ İhsan (1); İslamın 5, imanın 6 rüknü', () => {
    expect(DL_LEVELS.map(l => [l.id, l.count])).toEqual([['islam', 5], ['iman', 6], ['ihsan', 1]])
    expect(DL_ISLAM.map(p => p.id)).toEqual(['shahadah', 'salah', 'zakat', 'sawm', 'hajj'])
    expect(DL_IMAN.map(p => p.id)).toEqual(['allah', 'malaikah', 'kutub', 'rusul', 'akhir', 'qadar'])
    expect(DL_IMAN.find(p => p.id === 'qadar').ref).toBe('54:49')
    expect(DL_LEVELS.find(l => l.id === 'iman').refs).toEqual(['2:177', '4:136'])
    expect(DL_LEVELS.find(l => l.id === 'islam').refs).toEqual(['3:19', '3:85'])
    expect(DL_IHSAN.map(d => d.id)).toEqual(['mushahadah', 'muraqabah'])
    expect(DL_RELATION.together.refs).toContain('49:14')
  })
})

describe('ayələr — yalnız generatordan, saytın Quran mətni ilə hərfi-hərfinə eyni', () => {
  const uth = JSON.parse(fs.readFileSync('seo-data/quran/quran-uthmani.json', 'utf8'))
  it('hər aralıq ayə-ayə açılıb, gen faylında mətn saytın Osmani mətninin göstərilən formasıdır', () => {
    expect(DL_REFS).toEqual([...new Set(DL_RANGES.flatMap(expandRange))])
    expect(Object.keys(DL_AR).sort()).toEqual([...DL_REFS].sort())
    for (const r of DL_REFS) {
      const [s, a] = r.split(':').map(Number)
      expect(DL_AR[r], r).toBe(displayAyah(uth.ayahs[s - 1][a - 1], s, a - 1))
    }
  })
  it('tərcümə faylları saytın nəşrlərindən; 4 əsas dil + əlavə dillər', () => {
    for (const l of ['az', 'en', 'ru', 'tr']) {
      const d = JSON.parse(fs.readFileSync(`public/data/deen-ayah/${l}.json`, 'utf8'))
      for (const r of DL_REFS) expect(d.tr[r]?.length, `${l} ${r}`).toBeGreaterThan(10)
      expect(d.by.length).toBeGreaterThan(2)
    }
    expect(JSON.parse(fs.readFileSync('public/data/deen-ayah/az.json', 'utf8')).by).toMatch(/Məmmədəliyev/)
    expect(fs.readdirSync('public/data/deen-ayah').length).toBeGreaterThanOrEqual(45)
  })
})

describe('hədis — yalnız istinad, Buxari/Müslim, kitabxananın bölmə aralığında', () => {
  it('hər istinadın bölməsi və nömrəsi hadith-api aralığındadır; Buxari nömrəsi = etiket', () => {
    for (const [id, x] of Object.entries(DL_HADITH)) {
      expect(['bukhari', 'muslim'], id).toContain(x.book)
      const sec = BOOK_DATA[x.book].sections.find(s => s[0] === x.sec)
      expect(sec, id).toBeTruthy()
      expect(x.n, id).toBeGreaterThanOrEqual(sec[2])
      expect(x.n, id).toBeLessThanOrEqual(sec[3])
      expect(x.label, id).toMatch(x.book === 'bukhari' ? new RegExp(`^Buxari ${x.n}$`) : /^Müslim \d+$/)
    }
    // Müslim: Fuad Əbdülbaqi nömrəsi → hadith-api nömrəsi (ara-muslim, mətnlə yoxlanılıb — deenData.js)
    expect(DL_HADITH.m8.n).toBe(93)
    expect(DL_HADITH.m9.n).toBe(97)
    expect(DL_JIBRIL).toEqual({ umar: ['m8'], abuHurayrah: ['b50', 'm9'] })
    for (const id of [...DL_ISLAM_HADITH, ...Object.values(DL_RELATION).flatMap(x => x.hadith)]) expect(DL_HADITH[id], id).toBeTruthy()
  })
})

describe('keçidlər, marşrut, meta, naviqasiya', () => {
  it('dərslər və lüğət terminləri saytda mövcuddur', () => {
    for (const s of DL_LESSONS) expect(LESSON_SLUGS, s).toContain(s)
    for (const g of DL_GLOSS) expect(GLOSSARY_SLUGS, g.id).toContain(g.id)
    for (const x of [...DL_LEVELS.flatMap(v => v.gloss), ...DL_ISLAM.map(p => p.gloss), ...DL_IMAN.map(p => p.gloss)]) expect(GLOSSARY_SLUGS, x).toContain(x)
  })
  it('/islam-iman-ihsan marşrutu, 5 dildə meta, «Hədis və bilik» qrupu', () => {
    expect(PAGES.find(p => p.key === 'deenlevels')?.path).toBe('islam-iman-ihsan')
    expect(pathFor('deenlevels', 'az')).toBe('/islam-iman-ihsan')
    expect(pathFor('deenlevels', 'ar')).toBe('/ar/islam-iman-ihsan')
    for (const l of LANGS) {
      const m = pickMeta('deenlevels', l)
      expect(m.t.length, l).toBeGreaterThan(20)
      expect(m.d.length, l).toBeGreaterThan(80)
    }
    expect(navGroupOf('deenlevels')).toBe('knowledge')
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/islam-iman-ihsan', 'en'], ['/ar/islam-iman-ihsan', 'ar'], ['/islam-iman-ihsan', 'az']]) {
    it(`${lang}: 1-ci sekmə (İslam), «birlikdə» rejimi, rüknlər bağlı, mənbələr lang ilə, alert yoxdur`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/DeenLevelsPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect((html.match(/data-testid="dl-tab"/g) || []).length).toBe(3)
      expect(html).toMatch(/aria-selected="true"[^>]*data-level="islam"/)
      expect(html).toContain('data-testid="dl-rings" data-level="islam"')
      expect(html).toContain('data-testid="dl-rel" data-mode="together"')
      expect((html.match(/data-testid="dl-pillar"/g) || []).length).toBe(11)
      expect((html.match(/data-testid="dl-pillar-toggle"[^>]*aria-expanded="false"/g) || []).length).toBe(11)
      expect(html).not.toContain('role="alert"')
      for (const s of Object.values(DL_SRC)) expect(html).toContain(s.url)
      const pre = lang === 'az' ? '' : `/${lang}`
      expect(html).toContain(`href="${pre}/learn/usul-ath-thalatha"`)
      expect(html).toContain(`href="${pre}/glossary/takfir"`)
      expect(html).toContain(`href="${pre}/tawheed"`)
      expect(html).toContain(`href="${pathFor('hadithbooks', lang)}#muslim/1/93"`)
      expect(html).toContain(`href="${pathFor('hadithbooks', lang)}#bukhari/2/50"`)
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
    })
  }
})

describe('seo-body — statik blok', () => {
  it('başlıq, mərtəbələr, rüknlər, ayələr, hədis keçidləri, mənbələr; ərəbcədə tərcümə yoxdur', { timeout: 30_000 }, async () => {
    const { staticBodyFor } = await import('../../scripts/seo-body.mjs')
    const az = staticBodyFor('deenlevels', 'az')
    expect(az).toContain(DL_T.az.title)
    for (const p of DL_ISLAM) expect(az).toContain(DL_T.az.pillars[p.id].name)
    for (const p of DL_IMAN) expect(az).toContain(DL_T.az.imanPillars[p.id].name)
    expect(az).toContain(DL_AR['54:49'])
    expect(az).toContain('Məmmədəliyev')
    expect(az).toContain('#muslim/1/93')
    expect(az).toContain('dorar.net/aqeeda/2623')
    expect(staticBodyFor('deenlevels', 'en')).toContain('Asad')
    expect(staticBodyFor('deenlevels', 'ar')).not.toContain('Asad')
    expect(staticBodyFor('deenlevels', 'en', 'x')).toBe('')
  })
})

describe('ana səhifə — «Bu günün şərti»', () => {
  beforeAll(() => { globalThis.React = React })
  it('yerli tarixə görə 8 şərt növbə ilə; eyni gün — eyni şərt; ardıcıl 8 gün — hamısı', async () => {
    const { condForDate } = await import('../../src/components/home/TawDailyCard.jsx')
    const seen = new Set()
    for (let i = 0; i < 8; i++) seen.add(condForDate(new Date(2026, 10, 30 + i, 9)).id)
    expect(seen.size).toBe(8)
    expect(condForDate(new Date(2026, 10, 30, 0, 5)).id).toBe(condForDate(new Date(2026, 10, 30, 23, 55)).id)
    expect(TW_CONDS.map(c => c.id)).toContain(condForDate(new Date(2026, 10, 30)).id)
  })
  it('SSR: kart tarixdən asılı heç nə çıxarmır — yalnız yer tutucu', async () => {
    const { default: TawDailyCard } = await import('../../src/components/home/TawDailyCard.jsx')
    const html = renderToString(h(MemoryRouter, null, h(TawDailyCard, { lang: 'en' })))
    expect(html).toContain('data-testid="hp-twd-ph"')
    expect(html).not.toContain('data-testid="hp-twd"')
    expect(html).not.toMatch(/data-cond=/)
  })
})
