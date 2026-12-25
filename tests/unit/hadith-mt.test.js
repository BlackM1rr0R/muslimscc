// Hədislərin AI tərcüməsi (sahibin qərarı, 2026-12-14) və matnın əl ilə verilmiş sonu (content-review):
//  • src/data/hadithMt/<dil>.json — HE-dən AYRICA; yalnız HE tərcüməsi olmayan id-lər; «<» / «>» yoxdur;
//  • HE həmişə üstündür; AI mətni göstərilən hər yerdə etiket var; noindex yalnız HE-yə görədir (dəyişmir);
//  • src/data/hadithMatnEnd.js — qısa ərəbcə matnda bitir, tərcümə də orada bitir; heç bir göstərişdə <br> yoxdur.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import React, { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createRequire } from 'node:module'
import { HADITHS, HADITH_MERGED } from '../../src/data/hadiths.js'
import { HADITH_IDS } from '../../src/seo/hadithIds.js'
import { HADITH_SNIPPETS } from '../../src/data/hadithSnippets.js'
import { SUNAN_GRADES } from '../../src/data/hadithGrades.js'
import { HADITH_MATN_END } from '../../src/data/hadithMatnEnd.js'
import { QUOTES } from '../../src/data/quotes.js'
import { DUAS_DATA } from '../../src/data/duas.js'
import { hadithIndexLangs, detailNoindex } from '../../src/seo/routes.js'
import { detailMeta } from '../../src/seo/detailData.js'
import { staticBodyFor } from '../../scripts/seo-body.mjs'
import { buildHadithLangData, reviveHadithLangData } from '../../src/utils/uniqueHadiths.js'
import { buildDailyPools, localizeDailyPools } from '../../src/utils/dailyPools.js'
import { buildSources } from '../../src/utils/search.js'
import { shortMatn, splitHadithAr, noteText, dropMatnMarkers, matnOf } from '../../src/utils/hadithMatn.js'
import { MT_LABEL, MT_LANGS, hadithTr, mtLabel, mtWithLabel } from '../../src/utils/hadithMt.js'
import { mergeLang, trimMt, MT_TRIM, snippetMt } from '../../scripts/build-hadith-mt.mjs'

globalThis.React = React
const { HadithTr, HadithAr } = await import('../../src/components/HeCredit.jsx')

const require = createRequire(import.meta.url)
const ROOT = path.resolve(import.meta.dirname, '../..')
const MT = Object.fromEntries(MT_LANGS.map((l) => [l, JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/hadithMt', `${l}.json`), 'utf8'))]))
const BY = Object.fromEntries([...MT_LANGS, 'ar'].map((l) => [l, new Map(HADITHS[l].map((h) => [h.id, h]))]))
const hasHe = (l, id) => { const h = BY[l].get(Number(id)); return Boolean(h && h.he && String(h.text || '').trim()) }
const render = (el) => renderToStaticMarkup(el)
const bare = (s) => String(s).replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا')

describe('build-hadith-mt: yoxlamalar', () => {
  const ids = new Set(['1', '2', '3', '125'])
  const noHe = () => false
  it('düzgün giriş birləşir, id-yə görə sıralanır', () => {
    const r = mergeLang('en', [{ id: 3, text: ' C ' }, { id: 2, text: 'B' }], [2, 3], ids, noHe)
    expect(r.errors).toEqual([])
    expect(Object.entries(r.map)).toEqual([['2', 'B'], ['3', 'C']])
  })
  it('id HADITH_IDS-də yoxdur, boş mətn, «<» / «>», təkrar id — xəta', () => {
    const r = mergeLang('en', [
      { id: 999999, text: 'x' }, { id: 1, text: '  ' }, { id: 2, text: 'a <b> c' }, { id: 3, text: 'x > y' },
      { id: 125, text: 'ok. And he narrated the hadith similar to …' }, { id: 125, text: 'dup' },
    ], [], ids, noHe)
    expect(r.errors.join('\n')).toMatch(/999999: id HADITH_IDS-də yoxdur/)
    expect(r.errors.join('\n')).toMatch(/ 1: boş mətn/)
    expect(r.errors.join('\n')).toMatch(/ 2: «<» və ya «>» var/)
    expect(r.errors.join('\n')).toMatch(/ 3: «<» və ya «>» var/)
    expect(r.errors.join('\n')).toMatch(/125: təkrar id/)
    expect(r.map[125]).toBe('ok.')
  })
  it('HE tərcüməsi olan id atılır (HE üstündür)', () => {
    const r = mergeLang('az', [{ id: 1, text: 'AI' }, { id: 2, text: 'AI 2' }], [1, 2], ids, (id) => id === 1)
    expect(r.errors).toEqual([])
    expect(r.skipped).toEqual([1])
    expect(r.map).toEqual({ 2: 'AI 2' })
  })
  it('in/<dil>.json-dakı hər id tərcümə olunmalıdır', () => {
    const r = mergeLang('ru', [{ id: 1, text: 'x' }], [1, 2], ids, noHe)
    expect(r.errors).toEqual(['ru 2: tərcümə yoxdur (in/ru.json-da var)'])
  })
  it('MT_TRIM: ravi qeydi silinir, qoşa qalmayan bağlayan dırnaq atılır; nümunə tapılmasa — xəta', () => {
    expect(trimMt(1276, 'en', '“A group … like that.” The words “while they are like that” are not in it.')).toBe('“A group … like that.”')
    expect(trimMt(940, 'en', 'Whoever builds … in Paradise.” Ibn ‘Isa said in his narration: “…”')).toBe('Whoever builds … in Paradise.')
    expect(trimMt(1, 'en', 'unchanged')).toBe('unchanged')
    expect(() => trimMt(1276, 'en', 'no marker here')).toThrow(/MT_TRIM en 1276/)
  })
  it('snippetMt: yalnız HE-si olmayan dillər', () => {
    expect(snippetMt(35, { en: 'HE' }, { az: { 35: 'a' }, en: { 35: 'b' }, ru: {}, tr: { 35: 'd' } })).toEqual({ az: 'a', tr: 'd' })
  })
})

describe('src/data/hadithMt — məlumat', () => {
  const ids = new Set(HADITH_IDS.map(String))
  it('hər açar səhifəsi olan hədisdir, mətn boş deyil, «<» / «>» yoxdur, həmin dildə HE yoxdur', () => {
    for (const l of MT_LANGS) {
      expect(Object.keys(MT[l]).length, l).toBeGreaterThan(300)
      for (const [id, t] of Object.entries(MT[l])) {
        expect(ids.has(id), `${l} ${id}`).toBe(true)
        expect(String(t).trim(), `${l} ${id}`).not.toBe('')
        expect(/[<>]/.test(t), `${l} ${id}`).toBe(false)
        expect(hasHe(l, id), `${l} ${id}: HE var`).toBe(false)
      }
    }
  })
  it('AI tərcüməsi HE sahələrinə yazılmayıb: hadiths.js-də he-siz text yoxdur, AI mətni text-də yoxdur', () => {
    for (const l of MT_LANGS) {
      for (const h of HADITHS[l]) {
        if (String(h.text || '').trim()) expect(h.he, `${l} ${h.id}`).toBeTruthy()
        if (MT[l][h.id]) expect(h.text, `${l} ${h.id}`).not.toBe(MT[l][h.id])
      }
    }
  })
  it('hər səhifənin hər əsas dilində HE və ya AI tərcüməsi var', () => {
    for (const id of HADITH_IDS) for (const l of MT_LANGS) expect(hasHe(l, id) || Boolean(MT[l][id]), `${l} ${id}`).toBe(true)
  })
  it('etiket 4 dildə; server/daily-hadith.js ilə eyni; ərəbcədə yoxdur', () => {
    expect(MT_LABEL).toEqual({
      az: 'Süni intellekt tərcüməsi — əsli ərəbcədir',
      en: 'AI translation — the Arabic is the original',
      ru: 'Перевод ИИ — оригинал на арабском',
      tr: 'Yapay zekâ çevirisi — aslı Arapçadır',
    })
    expect(require('../../server/daily-hadith.js').MT_LABEL).toEqual(MT_LABEL)
    expect(mtLabel('ar')).toBe('')
    expect(mtLabel('de')).toBe(MT_LABEL.en)
  })
})

describe('HE üstündür, AI mətni həmişə etiketlə', () => {
  const he = HADITHS.en.find((h) => h.text && h.he)
  it('hadithTr: HE + mt → HE; yalnız mt → mt; heç biri → null; ərəbcə → null', () => {
    expect(hadithTr({ ...he, mt: 'AI' }, 'en')).toMatchObject({ kind: 'he', text: he.text })
    expect(hadithTr({ ar: 'x', text: '', mt: 'AI' }, 'en')).toEqual({ kind: 'mt', text: 'AI', lang: 'en' })
    expect(hadithTr({ ar: 'x', text: '' }, 'en')).toBeNull()
    expect(hadithTr({ ar: 'x', mt: 'AI' }, 'ar')).toBeNull()
    // obyekt (snippet): əlavə dil → ingiliscə AI
    expect(hadithTr({ ar: 'x', text: {}, mt: { en: 'E', az: 'A' } }, 'de')).toEqual({ kind: 'mt', text: 'E', lang: 'en' })
    expect(hadithTr({ ar: 'x', text: { ru: 'R' }, he: '5', mt: { ru: 'AI' } }, 'ru')).toMatchObject({ kind: 'he' })
    // əsas dildə həmin dilin AI-si yoxdursa ingiliscəyə düşmür
    expect(hadithTr({ ar: 'x', text: {}, mt: { en: 'E' } }, 'az')).toBeNull()
    expect(mtWithLabel({ kind: 'mt', text: 'T', lang: 'tr' })).toBe(`T\n— ${MT_LABEL.tr}`)
  })
  it('HadithTr: HE varsa HE mətni (AI etiketi yoxdur, istinad sətri də yoxdur — 2026-12-26); yoxdursa AI mətni + etiket; heç biri — heç nə', () => {
    const a = render(createElement(HadithTr, { h: { ...he, mt: 'SHOULD NOT SHOW' }, lang: 'en' }))
    expect(a).toContain(String(he.text).replace(/&/g, '&amp;').slice(0, 20))
    expect(a).not.toContain('he-credit')
    expect(a).not.toContain('SHOULD NOT SHOW')
    expect(a).not.toContain('hadith-mt')
    for (const l of MT_LANGS) {
      const b = render(createElement(HadithTr, { h: { id: 1, ar: 'x', text: '', mt: `AI-${l}` }, lang: l }))
      expect(b).toContain(`AI-${l}`)
      expect(b).toContain('data-testid="hadith-mt"')
      expect(b).toContain(MT_LABEL[l])
      expect(b).not.toContain('he-none')
    }
    // əlavə dil (sahibin qərarı, 2026-12-24): ingiliscə AI tərcüməsinə düşülmür — heç nə göstərilmir;
    // həmin dilin öz AI tərcüməsi (mtLang = dil) göstərilir
    expect(render(createElement(HadithTr, { h: { id: 1, ar: 'x', text: '', mt: 'EN', mtLang: 'en' }, lang: 'de' }))).toBe('')
    expect(render(createElement(HadithTr, { h: { id: 1, ar: 'x', text: '', mt: 'EN', mtLang: 'en' }, lang: 'en', trLang: 'de' }))).toBe('')
    const de = render(createElement(HadithTr, { h: { id: 1, ar: 'x', text: '', mt: 'DE', mtLang: 'de' }, lang: 'en', trLang: 'de' }))
    expect(de).toContain('DE')
    expect(de).toContain('lang="de"')
    expect(de).toContain('data-testid="hadith-mt"')
    // snippet ({ az, en, ru, tr }) əlavə dildə — öz tərcüməsi yoxdur
    expect(render(createElement(HadithTr, { h: { id: 1, ar: 'x', text: {}, mt: { en: 'E', az: 'A' } }, lang: 'en', trLang: 'fr' }))).toBe('')
    expect(render(createElement(HadithTr, { h: { id: 1, ar: 'x', text: '', mt: 'EN' }, lang: 'ar' }))).toBe('')
    // tərcümə yoxdur — "tərcümə yoxdur" qeydi də yoxdur
    const none = render(createElement(HadithTr, { h: { id: 1, ar: 'x', text: '' }, lang: 'az' }))
    expect(none).toBe('')
  })
  it('dil modulu (virtual:hadiths/<dil>): mt yalnız HE-siz sətirdə; hər mt sətri etiketlə göstərilir', () => {
    for (const l of MT_LANGS) {
      const { list } = reviveHadithLangData(buildHadithLangData(HADITHS, l, SUNAN_GRADES, HADITH_MERGED, MT[l]))
      const withMt = list.filter((h) => h.mt)
      expect(withMt.length, l).toBeGreaterThan(300)
      for (const h of list) if (h.mt) expect(Boolean(h.text && h.he), `${l} ${h.id}`).toBe(false)
      for (const h of withMt.slice(0, 40)) expect(render(createElement(HadithTr, { h, lang: l }))).toContain(MT_LABEL[l])
    }
    // ərəbcə modulda mt yoxdur
    const ar = buildHadithLangData(HADITHS, 'ar', SUNAN_GRADES, HADITH_MERGED, MT.en)
    expect(ar.list.some((h) => h.mt)).toBe(false)
  })
  it('kiçik vidjetlər (hadithSnippets): HE-si olmayan dildə mt, etiketlə', () => {
    for (const s of Object.values(HADITH_SNIPPETS)) {
      for (const l of MT_LANGS) {
        const html = render(createElement(HadithTr, { h: s, lang: l }))
        if (s.text?.[l]) expect(html, `${s.id} ${l}`).not.toContain('hadith-mt')
        else if (s.mt?.[l]) expect(html, `${s.id} ${l}`).toContain(MT_LABEL[l])
        if (s.mt?.[l]) expect(s.text?.[l], `${s.id} ${l}`).toBeFalsy()
      }
    }
    expect(Object.values(HADITH_SNIPPETS).some((s) => s.mt)).toBe(true)
  })
  it('axtarış: AI mətni olan nəticədə mt (etiket dili), he yoxdur', () => {
    const { list } = reviveHadithLangData(buildHadithLangData(HADITHS, 'tr', SUNAN_GRADES, HADITH_MERGED, MT.tr))
    const src = buildSources({ hadithList: list }, 'tr')
    const ai = src.hadith.filter((x) => x.mt)
    expect(ai.length).toBeGreaterThan(300)
    for (const x of ai) { expect(x.mt).toBe('tr'); expect(x.he).toBeUndefined() }
  })
  it('günün xatırlatmaları (dailyPools): AI tərcüməsi mənbə sətrində etiketlə; seçim dəyişmir', () => {
    const base = buildDailyPools(QUOTES, DUAS_DATA)
    const pools = buildDailyPools(QUOTES, DUAS_DATA, MT)
    expect(pools.HADITH_POOL.map((q) => q.ar)).toEqual(base.HADITH_POOL.map((q) => q.ar))
    // Sitatın ərəbcəsi saytın hədisinin qısa matnıdır — AI tərcüməsi eyni mətnin tərcüməsidir
    const byHid = new Map(QUOTES.filter((q) => q.hid != null).map((q) => [q.ar, q.hid]))
    for (const q of pools.HADITH_POOL) if (q.mt) expect(q.ar).toBe(shortMatn(BY.ar.get(byHid.get(q.ar))))
    for (const l of MT_LANGS) {
      const loc = localizeDailyPools(pools, l)
      pools.HADITH_POOL.forEach((q, i) => {
        if (q.text?.[l]) expect(loc.HADITH_POOL[i].t).toBe(q.text[l])
        else if (q.mt?.[l]) {
          expect(loc.HADITH_POOL[i].t).toBe(q.mt[l])
          expect(loc.HADITH_POOL[i].source).toBe(`${q.source} · ${MT_LABEL[l]}`)
        }
      })
    }
    expect(localizeDailyPools(pools, 'ar').HADITH_POOL.some((q) => q.t)).toBe(false)
  })
  it('günün hədisi (push / Telegram / Instagram): AI mətninə etiket sətri', () => {
    const dh = require('../../server/daily-hadith.js')
    const h = dh.LIST.find((x) => x.mt?.ru)
    expect(dh.buildHadithMessage('ru', h).body).toBe(`${h.mt.ru}\n— ${MT_LABEL.ru}`)
    for (const x of dh.LIST) for (const l of MT_LANGS) expect(Boolean(x.t[l] || x.mt?.[l]), `${x.id} ${l}`).toBe(true)
  })
})

describe('SEO: noindex yalnız HE-yə görədir; statik mətn AI tərcüməsini etiketlə göstərə bilər', () => {
  it('hadithIndexLangs / detailNoindex: AI-only dil noindex qalır', () => {
    let aiOnly = 0
    for (const id of HADITH_IDS) {
      const want = ['az', 'en', 'ru', 'tr', 'ar'].filter((l) => l === 'ar' || hasHe(l, id))
      expect([...hadithIndexLangs(id)].sort(), id).toEqual(want.sort())
      for (const l of MT_LANGS) {
        if (!hasHe(l, id) && MT[l][id]) { aiOnly++; expect(detailNoindex('hadith', l, id), `${l} ${id}`).toBe(true) }
      }
    }
    expect(aiOnly).toBeGreaterThan(1000)
  })
  it('AI-only səhifə: statik gövdədə AI mətni + etiket; təsvir ərəbcə matndır (AI mətni meta-ya düşmür)', () => {
    const id = HADITH_IDS.find((x) => !hasHe('en', x) && MT.en[x])
    const body = staticBodyFor('hadith', 'en', id)
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    expect(body).toContain(MT_LABEL.en)
    expect(body.includes(esc(MT.en[id])) || body.includes(MT.en[id])).toBe(true)
    const m = detailMeta('hadith', 'en', id)
    for (const k of ['t', 'd', 'h1']) expect(m[k].includes(MT.en[id].slice(0, 30)), k).toBe(false)
    expect(/[؀-ۿ]/.test(m.d)).toBe(true)
    // HE olan səhifədə AI etiketi yoxdur
    const heId = HADITH_IDS.find((x) => hasHe('en', x))
    expect(staticBodyFor('hadith', 'en', heId)).not.toContain(MT_LABEL.en)
    expect(staticBodyFor('hadith', 'ar', id)).not.toContain(MT_LABEL.en)
  })
})

describe('matnın əl ilə verilmiş sonu (hadithMatnEnd.js) və <br>', () => {
  it('siyahıdakı hər id: qısa matn həmin sözlərdə bitir, qalan hissə qeyddədir', () => {
    for (const [id, stop] of Object.entries(HADITH_MATN_END)) {
      const h = BY.ar.get(Number(id))
      const s = bare(shortMatn(h)).replace(/[.،,\s]+$/, '')
      expect(s.endsWith(bare(stop)), `${id}`).toBe(true)
      const p = splitHadithAr(h.ar, h.m, h.id)
      expect(p.note.trim(), `${id}`).not.toBe('')
      expect(dropMatnMarkers(p.matn).length, `${id}`).toBeLessThan(dropMatnMarkers(matnOf(h)).length)
    }
    // ravi qeydi qeyddə görünür; yalnız «[رواه …]» olan qeyd göstərilmir
    const n = (id) => { const h = BY.ar.get(id); return noteText(splitHadithAr(h.ar, h.m, h.id).note) }
    expect(bare(n(1276))).toContain('وليس في حديث قتيبة')
    expect(bare(n(699))).toContain('قال احمد')
    for (const id of [795, 1786, 1959]) expect(n(id), `${id}`).toBe('')
    expect(bare(n(564))).toContain('حديث حسن')
  })
  it('kəsilən hədislərin AI tərcüməsi də orada bitir (ravi qeydinin tərcüməsi yoxdur)', () => {
    for (const [id, by] of Object.entries(MT_TRIM)) {
      for (const [l, marker] of Object.entries(by)) {
        if (MT[l][id]) expect(MT[l][id].includes(marker), `${l} ${id}`).toBe(false)
      }
    }
    expect(MT.az[795]).not.toMatch(/Buxari və Müslim/)
    expect(MT.en[1959]).not.toMatch(/Reported by/)
    expect(MT.en[1101]).toMatch(/Your bounty\.”$/)
  })
  it('heç bir göstərişdə <br> yoxdur (qısa matn, tam səhifə, statik SEO, günün hədisi, AI mətni)', () => {
    const daily = require('../../server/daily-hadith-data.js')
    for (const h of HADITHS.ar) {
      expect(shortMatn(h), `${h.id}`).not.toMatch(/<br/i)
      const p = splitHadithAr(h.ar, h.m, h.id)
      for (const part of [p.isnad, p.matn]) expect(dropMatnMarkers(part), `${h.id}`).not.toMatch(/<br/i)
      expect(noteText(p.note), `${h.id}`).not.toMatch(/<br/i)
    }
    for (const id of [795, 1786]) {
      const h = BY.ar.get(id)
      const html = render(createElement(HadithAr, { ar: h.ar, m: h.m, id, split: true }))
      expect(html, `${id}`).not.toMatch(/&lt;br|<br/i)
      for (const l of ['ar', 'en']) expect(staticBodyFor('hadith', l, String(id)), `${l} ${id}`).not.toMatch(/&lt;br|<br/i)
    }
    for (const d of daily) for (const v of [...Object.values(d.t), ...Object.values(d.mt || {})]) expect(v, `${d.id}`).not.toMatch(/<br/i)
    for (const l of MT_LANGS) for (const t of Object.values(MT[l])) expect(t).not.toMatch(/<br/i)
  })
})
