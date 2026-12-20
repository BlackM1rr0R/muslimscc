// Dualar ↔ Hisnul-Müslim mənbə uyğunluğu (scripts/build-dua-hisn.mjs) — təxminsiz, hərfi ifadə
import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect } from 'vitest'
import { DUAS_DATA } from '../../src/data/duas.js'
import { HISN_DUA_IDS } from '../../src/seo/hisnIds.js'
import { normAr } from '../../scripts/build-hisn-verified.mjs'
import { matchAll, matchDua, hisnIndex, applyFields, MIN_WORDS } from '../../scripts/build-dua-hisn.mjs'

const ROOT = path.resolve(__dirname, '../..')
const { chapters } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/hisn/ar.json'), 'utf8'))
const results = matchAll(DUAS_DATA, chapters)

describe('matchDua qaydası', () => {
  const idx = hisnIndex([{ id: 1, title: 'x', items: [{ ar: 'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا' }, { ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ' }, { ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ' }] }])
  it('bütöv ifadə tək bənddə → matched', () => {
    expect(matchDua('اللهم بك أصبحنا وبك أمسينا', idx)).toMatchObject({ status: 'matched', hisnId: '1-1', chapter: 1 })
  })
  it('söz sərhədi: sözün yarısı uyğunluq deyil', () => {
    expect(matchDua('اللهم بك أصبحنا وبك أمسي', idx).status).toBe('none')
  })
  it(`${MIN_WORDS} sözdən qısa → none (short)`, () => {
    expect(matchDua('سبحان الله وبحمده', idx)).toMatchObject({ status: 'none', reason: 'short' })
  })
  it('bir neçə bənddə → ambiguous, sahə yoxdur', () => {
    const r = matchDua('سبحان الله وبحمده', idx, { min: 2 })
    expect(r.status).toBe('ambiguous')
    expect(r.candidates).toEqual(['1-2', '1-3'])
    expect(r.hisnId).toBeUndefined()
  })
  it('applyFields idempotentdir və CRLF-i saxlayır', () => {
    const src = "x\r\n  { id:1,  ar:'a', source:'S' },\r\n  { id:2,  ar:'b' },\r\n]"
    const r = [{ id: 1, status: 'matched', hisnId: '28-5', chapter: 28 }, { id: 2, status: 'none' }]
    const once = applyFields(src, r)
    expect(once).toBe("x\r\n  { id:1,  ar:'a', source:'S', hisnId:'28-5', hisnChapter:28 },\r\n  { id:2,  ar:'b' },\r\n]")
    expect(applyFields(once, r)).toBe(once)
    expect(applyFields(once, [{ id: 1, status: 'none' }])).toBe(src)
  })
})

describe('duas.js sahələri hesabla eynidir', () => {
  it('hər duanın hisnId / hisnChapter-i skriptin nəticəsidir (köhnə deyil)', () => {
    for (const r of results) {
      const d = DUAS_DATA.find((x) => x.id === r.id)
      if (r.status === 'matched') {
        expect(d.hisnId, `dua ${r.id}`).toBe(r.hisnId)
        expect(d.hisnChapter, `dua ${r.id}`).toBe(r.chapter)
      } else {
        expect(d.hisnId, `dua ${r.id}: ${r.status}`).toBeUndefined()
        expect(d.hisnChapter).toBeUndefined()
      }
    }
  })
  it('hər hisnId-nin Hisn mətni duanın ərəb mətnini hərfi saxlayır', () => {
    const byId = new Map(hisnIndex(chapters).map((x) => [x.slug, x]))
    const matched = DUAS_DATA.filter((d) => d.hisnId)
    expect(matched.length).toBeGreaterThanOrEqual(30)
    for (const d of matched) {
      const h = byId.get(d.hisnId)
      expect(h, d.hisnId).toBeTruthy()
      expect(h.chapter).toBe(d.hisnChapter)
      expect(h.norm.includes(` ${normAr(d.ar)} `), `dua ${d.id}`).toBe(true)
    }
  })
  it('seo-data/dua-hisn.json hesabatı aktualdır', () => {
    const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'seo-data/dua-hisn.json'), 'utf8'))
    expect(audit.results.map(({ page: _p, ...r }) => r)).toEqual(results)
    const pages = new Set(HISN_DUA_IDS)
    for (const r of audit.results) if (r.status === 'matched') expect(r.page).toBe(pages.has(r.hisnId))
  })
})
