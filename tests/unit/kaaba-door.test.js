// /kaaba-door: məlumat ↔ mənbə uyğunluğu, ayə mətni saytın nəşrindən hərfi-hərfinə (generator), mətnlərdə
// qadağan iddialar (rəvayətin sözləri, çəki/qiymət) yoxdur, şəkildə yazı yoxdur, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { KD_SRC, KD_PARTS, KD_DOORS, KD_KEEPERS, KD_KEY_FACTS, KD_BAGS, KD_FACTS, KD_HADITH, KD_SIZE, KD_REFS, expandRange } from '../../src/data/kaabaDoor.js'
import { KD_AR } from '../../src/data/kaabaDoorAyahs.gen.js'
import { KD_T } from '../../src/components/kaabadoor/kaabaDoorText.js'
import { DOOR, GROUND, MEDALLIONS } from '../../src/components/kaabadoor/DoorArt.jsx'
import { displayAyah } from '../../src/utils/quranText.js'
import { PAGES } from '../../src/seo/routes.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const read = (ed) => JSON.parse(fs.readFileSync(`seo-data/quran/${ed}.json`, 'utf8'))
const at = (d, r) => { const [s, a] = r.split(':').map(Number); return d.ayahs[s - 1][a - 1] }
const EDITION = { az: 'az.mammadaliyev', en: 'en.asad', ru: 'ru.kuliev', tr: 'tr.diyanet' }
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(1, 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('ayələr — saytın Quran mətni, hərfi-hərfinə', () => {
  const uth = read('quran-uthmani')
  it('lazım olan istinadlar generatorda var (4:58, qapıdakı ayələr, Fatihə, 2013 qıfılı, kisə)', () => {
    const need = ['4:58', '15:46', '17:80', '6:54', '40:60', '39:53', '5:97', '1:1', '1:7', '3:96', '27:30']
    for (const r of need) expect(KD_REFS, r).toContain(r)
    expect(Object.keys(KD_AR).sort()).toEqual([...KD_REFS].sort())
  })
  it('ərəbcə = quran-uthmani + displayAyah', () => {
    for (const r of KD_REFS) {
      const [s, a] = r.split(':').map(Number)
      expect(KD_AR[r], r).toBe(displayAyah(at(uth, r), s, a - 1))
    }
    expect(KD_AR['4:58']).toContain('ٱلْأَمَٰنَٰتِ')
    expect(KD_AR['15:46']).toContain('بِسَلَٰمٍ')
  })
  it('tərcümə faylları: eyni nəşrlər, hər istinad dolu; ərəbcə fayl yoxdur, əlavə dillər var', () => {
    for (const [lang, ed] of Object.entries(EDITION)) {
      const f = JSON.parse(fs.readFileSync(`public/data/kaaba-door-ayah/${lang}.json`, 'utf8'))
      const src = read(ed)
      expect(f.by).toBe(src.edition.name)
      for (const r of KD_REFS) expect(f.tr[r], `${lang} ${r}`).toBe(at(src, r))
    }
    expect(fs.existsSync('public/data/kaaba-door-ayah/de.json')).toBe(true)
    expect(fs.existsSync('public/data/kaaba-door-ayah/ar.json')).toBe(false)
  })
  it('ortaq kisva/hilyə çıxışına toxunulmayıb (ayrıca fayl)', () => {
    const kh = fs.readFileSync('src/data/kiswaHilyeAyahs.gen.js', 'utf8')
    expect(kh).not.toContain('"4:58"')
  })
})

describe('mənbələr və məlumat', () => {
  const all = [...KD_PARTS, ...KD_DOORS, ...KD_KEEPERS, ...KD_KEY_FACTS, ...KD_BAGS, ...KD_FACTS]
  it('hər iddianın mənbəyi var, URL https, dil işarəsi var', () => {
    for (const x of all) {
      const ids = x.src || []
      expect(ids.length + (x.hadith?.length || 0), x.id).toBeGreaterThan(0)
      for (const id of ids) expect(KD_SRC[id], `${x.id} ${id}`).toBeTruthy()
    }
    for (const [id, s] of Object.entries(KD_SRC)) {
      expect(s.url, id).toMatch(/^https:\/\//)
      expect(['ar', 'en'], id).toContain(s.lang)
      // ərəbcə ad ərəb hərfləri ilə, ingiliscə — latınca
      if (s.lang === 'ar') expect(s.label, id).toMatch(/[؀-ۿ]/)
    }
    for (const k of KD_KEEPERS) for (const hid of k.hadith || []) expect(KD_HADITH[hid], hid).toBeTruthy()
  })
  it('Buxari: Məğazi (64) və Cihad (56) bölmələri', () => {
    expect(KD_HADITH.bukhari4289).toMatchObject({ book: 'bukhari', sec: 64, n: 4289 })
    expect(KD_HADITH.bukhari2988).toMatchObject({ book: 'bukhari', sec: 56, n: 2988 })
  })
  it('ölçülər mənbədəki kimi: yerdən 222, hündürlük 318, en 171 sm; şəkil də bu miqyasdadır', () => {
    expect(KD_SIZE).toEqual({ above: 222, h: 318, w: 171 })
    expect(DOOR.w).toBe(171)
    expect(DOOR.h).toBe(318)
    expect(GROUND - (DOOR.y + DOOR.h)).toBe(222)
    expect(MEDALLIONS).toHaveLength(15)
  })
  it('qapılar xronologiyası: yalnız yoxlanmış qeydlər, sıra ilə; bugünkü — 1399', () => {
    expect(KD_DOORS.map(d => d.id)).toEqual(['tubba', 'quraysh', 'zubayr', 'suleiman', 'murad', 'abdulaziz', 'khalid'])
    expect(KD_DOORS.filter(d => d.current).map(d => d.id)).toEqual(['khalid'])
    expect(KD_T.en.doors.murad.when).toContain('1045')
    expect(KD_T.en.doors.abdulaziz.when).toContain('1363')
    expect(KD_T.en.doors.khalid.when).toContain('1399')
    // mənbələr fərqli deyəndə — qeyd
    expect(KD_T.en.doors.murad.note).toMatch(/differ/)
    expect(KD_T.en.doors.abdulaziz.note).toMatch(/differently/)
  })
})

describe('mətnlər — 5 dil, qadağan iddialar yoxdur', () => {
  it('bütün hissə, qapı, açar və kisə mətnləri 5 dildə var', () => {
    for (const l of LANGS) {
      const t = KD_T[l]
      for (const p of KD_PARTS) expect(t.parts[p.id]?.text, `${l} ${p.id}`).toBeTruthy()
      for (const d of KD_DOORS) expect(t.doors[d.id]?.text, `${l} ${d.id}`).toBeTruthy()
      for (const k of KD_KEEPERS) expect(t.keepers[k.id]?.text, `${l} ${k.id}`).toBeTruthy()
      for (const f of KD_KEY_FACTS) expect(t.keyFacts[f.id], `${l} ${f.id}`).toBeTruthy()
      for (const f of KD_FACTS) expect(t.facts[f.id], `${l} ${f.id}`).toBeTruthy()
      for (const b of KD_BAGS) expect(t.bags[b.id]?.title, `${l} ${b.id}`).toBeTruthy()
    }
  })
  it('açarın qaytarılması: yalnız «rəvayət olunur», rəvayətin sözləri yoxdur', () => {
    expect(KD_KEEPERS.filter(k => k.reported).map(k => k.id)).toEqual(['returned'])
    expect(KD_T.en.keepers.returned.text).toMatch(/^It is reported in the sira and tafsir sources/)
    expect(KD_T.az.keepers.returned.text).toMatch(/^Siyər və təfsir mənbələrində rəvayət olunur/)
    expect(KD_T.ar.keepers.returned.text).toMatch(/^يُروى في كتب السيرة والتفسير/)
    for (const l of LANGS) {
      const s = strings(KD_T[l]).join('\n')
      // «خذوها … خالدة تالدة لا ينزعها منكم إلا ظالم» və tərcümələri
      expect(s).not.toMatch(/خالدة|تالدة|ينزعها|ظالم|eternal|tyrant|oppressor|əbədi|zalım|zalim|вечно|притеснит|тиран|угнетат/i)
      // «اليوم يوم بر ووفاء» (İbn İshaq) də yoxdur
      expect(s).not.toMatch(/يوم بر|يوم وفاء|day of (piety|loyalty)/i)
      // hədis dərəcəsi yazılmır
      expect(s).not.toMatch(/sahih|səhih|daif|zəif|ضعيف|صحيح|достоверн|слаб/i)
    }
  })
  it('çəki, qiymət, karat yoxdur', () => {
    for (const l of LANGS) {
      const s = strings(KD_T[l]).join('\n')
      expect(s).not.toMatch(/karat|carat|карат|ayar|عيار|قيراط|\bkg\b|\bкг\b|كيلو|kilogram|riyal|ريال|риал|\b280\b|\b300\b/i)
    }
  })
  it('Peyğəmbərin adından sonra ﷺ; 4:58 və Buxari istinadları mətndə', () => {
    for (const l of LANGS) {
      for (const k of ['qusayy', 'conquest', 'returned']) expect(KD_T[l].keepers[k].text, `${l} ${k}`).toContain('ﷺ')
      expect(KD_T[l].keepers.returned.text, l).toContain('4:58')
      expect(KD_T[l].parts.arch.text, l).toContain('ﷺ')
    }
  })
  it('şəkillərdə yazı yoxdur (ərəb hərfi yoxdur), canlı varlıq adı yoxdur', () => {
    for (const f of ['src/components/kaabadoor/DoorArt.jsx', 'src/components/kaabadoor/KeyArt.jsx']) {
      const src = fs.readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
      expect(src, f).not.toMatch(/[؀-ۿ]/)
    }
  })
})

describe('marşrut (lead qoşandan sonra işə düşür)', () => {
  const page = PAGES.find(p => p.key === 'kaabadoor')
  it.skipIf(!page)('/kaaba-door qeydiyyatdadır', async () => {
    expect(page.path).toBe('kaaba-door')
    const { META } = await import('../../src/seo/meta.js')
    for (const l of LANGS) { expect(META.kaabadoor[l].t).toBeTruthy(); expect(META.kaabadoor[l].d.length).toBeGreaterThan(80) }
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [lang, path] of [['en', '/en/kaaba-door'], ['ar', '/ar/kaaba-door'], ['az', '/kaaba-door']]) {
    it(`${lang}: qapı bağlı, 8 düymə, ilk hissə açıq, xronologiya, açar; tərcümə mount-dan sonra`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: KaabaDoorPage } = await import('../../src/pages/KaabaDoorPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(KaabaDoorPage, { setPage: () => {} }))))
      expect(html).toContain(KD_T[lang].title)
      expect((html.match(/data-testid="kd-chip"/g) || []).length).toBe(8)
      expect(html).toContain('data-testid="kd-panel" data-part="leaves"')
      expect(html).toContain('data-open="0"')
      expect((html.match(/data-testid="kd-door"/g) || []).length).toBe(KD_DOORS.length)
      expect((html.match(/data-testid="kd-keeper"/g) || []).length).toBe(KD_KEEPERS.length)
      expect((html.match(/data-testid="kd-bag"/g) || []).length).toBe(KD_BAGS.length)
      expect(html).toContain(KD_AR['4:58'])
      expect(html).not.toContain('role="alert"')
      expect(html).toContain(KD_SRC.gph.url.replace(/&/g, '&amp;'))
      // ərəbcə interfeysdə tərcümə bloku yoxdur; digərlərində — mount-dan sonra (gözləmə yazısı)
      if (lang === 'ar') expect(html).not.toContain('kh-ayah__wait')
      else expect(html).toContain('kh-ayah__wait')
    })
  }
  it('expandRange köməkçisi', () => {
    expect(expandRange('1:1-7')).toHaveLength(7)
  })
})
