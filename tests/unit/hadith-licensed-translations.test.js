// Hədis tərcümələri YALNIZ HadeethEnc.com-dandır (sahibin qərarı, 2026-12-11):
//  • fawazahmed0/hadith-api-nin tərcümə nəşrləri (eng-/tur-/rus-… bukhari və s.) hədis axınında heç yerdə işlənmir —
//    oradan yalnız ərəb nəşri (ara-*) götürülür;
//  • göstərilən hər tərcümənin HadeethEnc id-si var və yanında istinad (HeCredit: data-testid="he-credit", data-he=id,
//    hadeethenc.com/<dil>/browse/hadith/<id> keçidi, versiya) çıxır; tərcümə yoxdursa "lisenziyalı tərcümə yoxdur" qeydi.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import React, { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createRequire } from 'node:module'
import { HADITHS, HADITH_MERGED } from '../../src/data/hadiths.js'
import { hePairCheck } from '../../scripts/build-hadith-sources.mjs'
import { HADITH_SNIPPETS } from '../../src/data/hadithSnippets.js'
import { HADITH_HE_VERSION } from '../../src/data/hadithFull.js'
import { HE_CREDIT, heUrl } from '../../src/utils/heCredit.js'

globalThis.React = React
const { HadithTr, HeCredit } = await import('../../src/components/HeCredit.jsx')

const ROOT = path.resolve(import.meta.dirname, '../..')
const DAILY = createRequire(import.meta.url)('../../server/daily-hadith-data.js')
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const LANGS = ['az', 'en', 'ru', 'tr']
// hadith-api-nin tərcümə nəşri (ara- — ərəb nəşri — icazəlidir)
const FAWAZ_TR = /\b(?:eng|tur|rus|urd|ben|ind|fra|tam|aze)-(?:bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah|malik|nawawi|qudsi|dehlawi)\b/

// Hədis axınının faylları — burada tərcümə nəşrinə istinad olmamalıdır
const PIPELINE = [
  'src/data/hadiths.js', 'src/data/hadithSnippets.js', 'src/data/hadithFull.js', 'src/data/hadithLibrary.js',
  'src/api/hadithLibrary.js', 'src/utils/hadithFull.js', 'src/pages/HadithLibraryPage.jsx', 'src/pages/HadithPage.jsx',
  'src/components/HadithFullDialog.jsx', 'src/components/HeTranslationPanel.jsx', 'src/components/HeCredit.jsx',
  'server/daily-hadith-data.js', 'server/daily-hadith.js', 'scripts/build-hadith-sources.mjs', 'scripts/build-daily-hadith.mjs',
]

describe('hədis tərcümələri — yalnız HadeethEnc.com', () => {
  it('hədis axınında hadith-api tərcümə nəşrinə (eng-bukhari və s.) istinad yoxdur', () => {
    for (const f of PIPELINE) {
      if (!fs.existsSync(path.join(ROOT, f))) continue
      const m = FAWAZ_TR.exec(rd(f))
      expect(m && m[0], f).toBeFalsy()
    }
    // Statik məlumat: hədisin tam mətni və HadeethEnc tərcümələri
    for (const dir of ['public/data/hadith-full', 'public/data/hadith-he']) {
      const files = fs.readdirSync(path.join(ROOT, dir)).filter((x) => x.endsWith('.json'))
      expect(files.length, dir).toBeGreaterThan(0)
      for (const f of files) {
        const s = rd(`${dir}/${f}`)
        expect(FAWAZ_TR.test(s), `${dir}/${f}`).toBe(false)
      }
    }
    // Köhnə generatorlar silinib (tərcümə nəşrlərindən mətn çəkirdilər)
    for (const f of ['scripts/build-hadith-full.mjs', 'scripts/build-hadith-grades.mjs', 'scripts/build-hadith-ids.mjs']) {
      expect(fs.existsSync(path.join(ROOT, f)), f).toBe(false)
    }
  }, 60_000)

  it('saytın hər tərcüməsinin HadeethEnc id-si var', () => {
    for (const l of LANGS) {
      for (const h of HADITHS[l]) {
        if (String(h.text || '').trim()) expect(h.he, `#${h.id} ${l}`).toMatch(/^\d+$/)
      }
    }
    for (const [id, s] of Object.entries(HADITH_SNIPPETS)) {
      const has = s.text && Object.values(s.text).some((x) => String(x || '').trim())
      if (has) expect(String(s.he || ''), `snippet ${id}`).toMatch(/^\d+$/)
    }
  })

  it('public/data/hadith-full: tərcümə yalnız he.x (HadeethEnc), id rəqəmdir; köhnə tərcümə açarları yoxdur', () => {
    const dir = path.join(ROOT, 'public/data/hadith-full')
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))
      for (const k of ['en', 'tr', 'ru', 'az', 'eng', 'tur', 'rus', 'tx']) expect(j[k], `${f} ${k}`).toBeUndefined()
      if (j.he) expect(String(j.he.id), f).toMatch(/^\d+$/)
    }
  })

  it('hər HadeethEnc cütü hədisin özünə uyğundur: HE ərəb mətni bizim hərfi mətnlə tutuşur, ravi eynidir (content-review 2026-12-11)', () => {
    const dir = path.join(ROOT, 'public/data/hadith-full')
    const heOf = new Map()
    let n = 0
    for (const h of HADITHS.ar) {
      const j = JSON.parse(fs.readFileSync(path.join(dir, `${h.id}.json`), 'utf8'))
      const tr = LANGS.map((L) => HADITHS[L].find((x) => x.id === h.id)).find((x) => x?.he)
      if (!j.he) { expect(tr, `#${h.id} tərcümə var, HE cütü yoxdur`).toBeUndefined(); continue }
      if (tr) expect(tr.he, `#${h.id}`).toBe(j.he.id)
      expect(String(j.he.ar || ''), `#${h.id} HadeethEnc ərəb mətni`).not.toBe('')
      const r = hePairCheck(j.ar, h.m, j.he.ar)
      expect(r.ok, `#${h.id} → HE ${j.he.id}: ${r.why} (örtük ${r.cov})`).toBe(true)
      heOf.set(h.id, j.he.id)
      n++
    }
    expect(n).toBeGreaterThan(200)
    // Rəyçinin tapdığı səhv / qismən cütlər — tərcüməsizdir (birləşdirilibsə saxlanılan id də yoxlanır)
    const WRONG = [91, 100, 284, 508, 645, 841, 1090, 1096, 1286, 1580, 1399, 1665, 1900, 1978, 1035, 1379, 172, 837, 1175]
    for (const id of WRONG) expect(heOf.has(HADITH_MERGED[id] ?? id), `#${id}`).toBe(false)
    for (const L of LANGS) for (const h of HADITHS[L]) if (WRONG.includes(h.id)) expect(h.text, `#${h.id} ${L}`).toBe('')
    // Günün hədisi yalnız yoxlanmış cütlərdən
    // (2026-12-14: HE-si heç bir dildə olmayan hədis yalnız AI tərcüməsi ilə — he yoxdur)
    for (const d of DAILY) if (d.he) expect(heOf.get(d.id), `daily #${d.id}`).toBe(String(d.he))
    for (const d of DAILY) if (!d.he) expect(heOf.has(d.id), `daily #${d.id}`).toBe(false)
    // səhv HE cütləri günün hədisində HE ilə yoxdur (2026-12-14: yalnız AI tərcüməsi ilə ola bilər — he-siz)
    for (const id of [1286, 1900, 1978]) expect(DAILY.some((d) => d.id === id && d.he), `daily #${id}`).toBe(false)
  })

  it('hePairCheck: fərqli ravi, HE-də artıq söz və birləşdirilmiş rəvayətlər rədd olunur', () => {
    const ours = 'حدثنا فلان عن ابي هريره قال قال رسول الله صلى الله عليه وسلم "لا ضرر ولا ضرار"'
    const m = ours.indexOf('"')
    expect(hePairCheck(ours, m, 'عن أبي هريرة رضي الله عنه مرفوعاً: «لا ضرر ولا ضرار»').ok).toBe(true)
    expect(hePairCheck(ours, m, 'عن أبي سعيد الخدري رضي الله عنه مرفوعاً: «لا ضرر ولا ضرار»')).toMatchObject({ ok: false, narr: false })
    expect(hePairCheck(ours, m, 'عن أبي هريرة رضي الله عنه مرفوعاً: «لا ضرر ولا ضرار، ومن ضار ضاره الله ومن شاق شق الله عليه»').ok).toBe(false)
    expect(hePairCheck(ours, m, 'عن أبي هريرة رضي الله عنه مرفوعاً: «لا ضرر ولا ضرار». وفي رواية: «لا ضرر»')).toMatchObject({ ok: false, multi: true })
    expect(hePairCheck(ours, m, '').ok).toBe(false)
  })

  it('public/data/hadith-he: hər dil faylı HadeethEnc mənbəli və versiyalıdır; index.json yalnız saytın he id-lərinə aparır', () => {
    const dir = path.join(ROOT, 'public/data/hadith-he')
    const ids = new Set()
    for (const l of LANGS) for (const h of HADITHS[l]) if (h.he) ids.add(Number(h.he))
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json') && x !== 'index.json')) {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))
      expect(j.src, f).toBe('HadeethEnc.com')
      expect(j.v, f).toMatch(/^\d+\.\d+\.\d+$/)
      expect(HADITH_HE_VERSION[f.replace('.json', '')], f).toBe(j.v)
      for (const k of Object.keys(j.t || {})) expect(ids.has(Number(k)), `${f} ${k}`).toBe(true)
    }
    const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'))
    expect(Object.keys(index).length).toBeGreaterThan(100)
    for (const [k, v] of Object.entries(index)) {
      expect(k).toMatch(/^[a-z]+:\d+(?:\.\d+)?$/)
      expect(ids.has(Number(v)), `${k} → ${v}`).toBe(true)
    }
  })

  // 2026-12-26 (sahibin qərarı): hədisin altında istinad sətri YOXDUR — nəşriyyat, mənbə və hər dilin versiyası
  // ayrıca /hadith-sources səhifəsindədir (HadeethEnc şərtləri istinadın yerini müəyyən etmir)
  it('HadithTr: tərcümə var, altında istinad sətri yoxdur; tərcümə yoxdursa heç nə; ərəbcə heç nə', () => {
    const h = HADITHS.en.find((x) => x.text && x.he)
    const html = renderToStaticMarkup(createElement(HadithTr, { h, lang: 'en' }))
    expect(html).toContain(h.text.replace(/&/g, '&amp;').slice(0, 20))
    expect(html).not.toContain('he-credit')
    expect(html).not.toContain(HE_CREDIT.en.by)
    expect(html).not.toContain(heUrl('en', h.he).replace(/&/g, '&amp;'))
    expect(HADITH_HE_VERSION.en).toBeTruthy()
    // 2026-12-24 (sahibin qərarı): tərcümə yoxdursa nə tərcümə, nə "lisenziyalı tərcümə yoxdur" qeydi (blok gizlənir)
    const none = renderToStaticMarkup(createElement(HadithTr, { h: { ...h, he: undefined, mt: undefined }, lang: 'az' }))
    expect(none).toBe('')
    // Tərcümə ərəb mətninin eynisidirsə — tərcümə sayılmır
    expect(renderToStaticMarkup(createElement(HadithTr, { h: { ...h, text: h.ar, mt: undefined }, lang: 'en' }))).toBe('')
    expect(renderToStaticMarkup(createElement(HadithTr, { h, lang: 'ar' }))).toBe('')
    // Snippet: { text: { az, en, … } }
    const s = Object.values(HADITH_SNIPPETS).find((x) => x.he && x.text && x.text.ru)
    if (s) expect(renderToStaticMarkup(createElement(HadithTr, { h: s, lang: 'ru' }))).toContain(s.text.ru.replace(/&/g, '&amp;').slice(0, 20))
    expect(renderToStaticMarkup(createElement(HeCredit, { lang: 'az', id: '65000' }))).toBe('')
  })

  it('istinad mətni 5 dildə tamdır (sahibin mətni az)', () => {
    expect(HE_CREDIT.az.by).toBe('Tərcümə: HadeethEnc.com — Tərcümə olunmuş Peyğəmbər hədisləri ensiklopediyası')
    for (const L of ['az', 'en', 'ru', 'tr', 'ar']) {
      for (const k of ['by', 'ver', 'none', 'open']) expect(String(HE_CREDIT[L][k] || '').trim(), `${L}.${k}`).toBeTruthy()
    }
  })
})
