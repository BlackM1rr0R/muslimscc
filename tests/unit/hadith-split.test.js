// /hadith ilk ekranı (2026-12-22): dil modulu "baş" + hissələrə bölünür (src/utils/uniqueHadiths.js →
// splitHadithLangData, vite.config.js → hadithLangPlugin, src/utils/hadithData.js). Baş + hissələr bütöv
// modulla sətir-sətir EYNİ olmalıdır (mətn, ərəbcə, dərəcə, HE id, AI tərcüməsi dəyişmir).
import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect } from 'vitest'
import { HADITHS, HADITH_MERGED } from '../../src/data/hadiths.js'
import { SUNAN_GRADES } from '../../src/data/hadithGrades.js'
import {
  buildHadithLangData, reviveHadithLangData, splitHadithLangData, reviveHadithHead, reviveHadithRows,
  hadithPartOf, HADITH_HEAD, HADITH_PARTS,
} from '../../src/utils/uniqueHadiths.js'
import { mergeExtraList, hasOwnTr } from '../../src/utils/hadithMt.js'

const ROOT = path.resolve(__dirname, '../..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const viaJson = (x) => JSON.parse(JSON.stringify(x))
const mtOf = (l) => {
  const f = path.join(ROOT, 'src/data/hadithMt', `${l}.json`)
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}
}
const build = (l) => buildHadithLangData(HADITHS, l, SUNAN_GRADES, HADITH_MERGED, mtOf(l))

describe('hədis modulu: baş + hissələr = bütöv siyahı', () => {
  for (const l of ['az', 'en', 'ru', 'tr', 'ar']) {
    it(`${l}: sətirlər, sıra, alias və xülasə eynidir`, () => {
      const data = build(l)
      const whole = reviveHadithLangData(viaJson(data))
      const sp = viaJson(splitHadithLangData(data))
      const head = reviveHadithHead(sp.head)
      expect(sp.parts).toHaveLength(HADITH_PARTS)
      expect(head.list).toHaveLength(HADITH_HEAD)
      expect(head.total).toBe(whole.list.length)
      const joined = head.list.concat(...sp.parts.map(reviveHadithRows))
      expect(joined).toEqual(whole.list)
      expect([...head.aliases]).toEqual([...whole.aliases])
      // xülasə: hər sətrin id, mənbə, dərəcə qrupu (diaqram, sevimlilərin sayı, /hadith/<id>-in hissəsi)
      expect(head.stat.map(s => [s.id, s.source, s.g, s.gb])).toEqual(whole.list.map(h => [h.id, h.source || '', h.g, h.gb]))
      // mövqe → hissə: hər sətir öz hissəsindədir
      whole.list.forEach((h, i) => {
        const k = hadithPartOf(head, i)
        const rows = k === 0 ? head.list : reviveHadithRows(sp.parts[k - 1])
        expect(rows.some(r => r.id === h.id)).toBe(true)
      })
    })
  }

  // 2026-12-24 (sahibin qərarı): tərcüməsi olmayan hədis siyahıda göstərilmir — xülasədə görünürlük (v) və HE id,
  // baş isə ilk HADITH_HEAD GÖRÜNƏN sətrə qədər (ilk ekranın partiyası tam qalsın)
  for (const l of ['az', 'en', 'ru', 'tr']) {
    it(`${l}: görünürlük bayrağı, baş = ilk ${HADITH_HEAD} tərcüməli hədis, baş + hissələr yenə bütöv siyahıdır`, () => {
      const data = build(l)
      const whole = reviveHadithLangData(viaJson(data))
      const sp = viaJson(splitHadithLangData(data, undefined, undefined, l))
      const head = reviveHadithHead(sp.head)
      const own = (h) => hasOwnTr(h, l, l)
      expect(head.list.filter(own)).toHaveLength(HADITH_HEAD)
      expect(own(head.list[head.list.length - 1])).toBe(true)
      expect(head.list.concat(...sp.parts.map(reviveHadithRows))).toEqual(whole.list)
      expect(head.stat.map(s => s.v)).toEqual(whole.list.map(own))
      expect(head.stat.map(s => s.he)).toEqual(whole.list.map(h => h.he))
      // tərcüməsiz hədislər var (ərəbcə + qeyd) — onlar gizlənir, qalanı göstərilir
      const hidden = whole.list.filter(h => !own(h))
      expect(hidden.length).toBeGreaterThan(0)
      expect(hidden.length).toBeLessThan(whole.list.length / 10)
      whole.list.forEach((h, i) => {
        const k = hadithPartOf(head, i)
        const rows = k === 0 ? head.list : reviveHadithRows(sp.parts[k - 1])
        expect(rows.some(r => r.id === h.id)).toBe(true)
      })
    })
  }

  it('əlavə dil: ingiliscəyə düşən AI tərcüməsi "öz tərcüməsi" sayılmır; həmin dilin HE / AI tərcüməsi sayılır', () => {
    const rows = reviveHadithLangData(viaJson(build('en'))).list
    const withMt = rows.find(h => h.mt)
    const withHe = rows.find(h => h.he && h.text)
    const [fallback] = mergeExtraList([withMt], 'de', {}, null)
    expect(fallback.mtLang).toBe('en')
    expect(hasOwnTr(fallback, 'en', 'de')).toBe(false)
    const [ownMt] = mergeExtraList([withMt], 'de', {}, { [withMt.id]: 'Text' })
    expect(hasOwnTr(ownMt, 'en', 'de')).toBe(true)
    const [he] = mergeExtraList([withHe], 'de', { [withHe.he]: 'Text' }, null)
    expect(hasOwnTr(he, 'en', 'de')).toBe(true)
    expect(hasOwnTr(fallback, 'ar', 'ar')).toBe(true)
  })

  it('əlavə dil: başa və hissələrə ayrıca tətbiq olunan çevirmə bütöv siyahıya tətbiq olunanla eynidir', () => {
    const data = build('en')
    const he = { [data.list.find(h => h.he)?.he]: 'X' }
    const whole = mergeExtraList(reviveHadithLangData(viaJson(data)).list, 'de', he, null)
    const sp = viaJson(splitHadithLangData(data))
    const parts = [reviveHadithHead(sp.head).list, ...sp.parts.map(reviveHadithRows)].map(r => mergeExtraList(r, 'de', he, null))
    expect([].concat(...parts)).toEqual(whole)
  })

  it('ilk ekranın partiyası = baş; hissə sayı config ilə eynidir; prerender başı preload edir', () => {
    expect(read('src/pages/HadithPage.jsx')).toMatch(new RegExp(`const BATCH = ${HADITH_HEAD}\\b`))
    expect(read('vite.config.js')).toMatch(new RegExp(`const HADITH_PARTS_N = ${HADITH_PARTS}\\b`))
    // yükləyicidə hər əsas dil üçün baş + HADITH_PARTS hissə (statik import() — Vite chunk-ları)
    const loader = read('src/utils/hadithData.js')
    for (const l of ['az', 'en', 'ru', 'tr', 'ar']) {
      expect(loader).toContain(`import('virtual:hadiths/${l}-head')`)
      for (let k = 1; k <= HADITH_PARTS; k++) expect(loader).toContain(`import('virtual:hadiths/${l}-${k}')`)
      expect(loader).not.toContain(`import('virtual:hadiths/${l}-${HADITH_PARTS + 1}')`)
    }
    const pre = read('scripts/prerender.mjs')
    expect(pre).toContain("const hk = `virtual:hadiths/${base}-head.js`")
    expect(pre).toContain("const base = HADITH_BASE_LANGS.includes(lang) ? lang : 'en'")
    // /hadith/<id>: hədisin hissəsi də preload olunur (xəritə build-də .vite/hadith-parts.json-a yazılır)
    expect(pre).toContain("const pk = k ? `virtual:hadiths/${base}-${k}.js` : null")
    expect(pre).toContain("path.join(DIST, '.vite', 'hadith-parts.json')")
    expect(read('vite.config.js')).toContain("fileName: '.vite/hadith-parts.json'")
  })

  it('başın ölçüsü bütöv modulun kiçik hissəsidir (ilk ekran yüngül qalsın)', () => {
    const data = build('az')
    const sp = splitHadithLangData(data)
    expect(JSON.stringify(sp.head).length).toBeLessThan(JSON.stringify(data).length / 8)
  })
})
