import fs from 'node:fs'
// Hədislərin AI tərcüməsi — II mərhələ (44 əlavə dil) hazırlığı: birləşmə, etiket, iş qovluğu, yoxlama
import { describe, it, expect } from 'vitest'
import { MT2_LANGS, MT_LABEL, mergeExtraList, mtLabel, mtLabelLang, setMtLabel, hadithTr } from '../../src/utils/hadithMt.js'
import { checkLabel, heHasFor, mergeLang } from '../../scripts/build-hadith-mt.mjs'
import { needFor, MT2_LABEL_EN } from '../../scripts/prep-hadith-mt2.mjs'

describe('mergeExtraList', () => {
  const list = [
    { id: 1, he: 10, ar: 'أ', mt: 'EN-AI 1' },
    { id: 2, he: 11, ar: 'ب', mt: 'EN-AI 2' },
    { id: 3, ar: 'ت', mt: 'EN-AI 3' },
    { id: 4, ar: 'ث' },
  ]
  it('HE üstündür; sonra dilin öz AI tərcüməsi; sonra ingiliscə AI (etiket dili en)', () => {
    const r = mergeExtraList(list, 'de', { 10: 'HE de 1' }, { 2: 'DE-AI 2' })
    expect(r[0]).toEqual({ id: 1, he: 10, ar: 'أ', text: 'HE de 1' })
    expect(r[1]).toEqual({ id: 2, he: 11, ar: 'ب', text: '', mt: 'DE-AI 2', mtLang: 'de' })
    expect(r[2]).toEqual({ id: 3, ar: 'ت', text: '', mt: 'EN-AI 3', mtLang: 'en' })
    expect(r[3]).toEqual({ id: 4, ar: 'ث', text: '' })
  })
  it('II mərhələ faylı yoxdursa — əvvəlki davranış (ingiliscə AI)', () => {
    const r = mergeExtraList(list, 'de', {}, null)
    expect(r.map(h => h.mtLang)).toEqual(['en', 'en', 'en', undefined])
  })
})

describe('etiket', () => {
  it('hər aktiv dilin faylı var: öz etiketi, ərəbcədən AI tərcüməsi, boş mətn yox (404 olmasın)', () => {
    for (const l of MT2_LANGS) {
      const f = `public/data/hadith-mt/${l}.json`
      expect(fs.existsSync(f), f).toBe(true)
      const d = JSON.parse(fs.readFileSync(f, 'utf8'))
      expect(d.src, l).toBe('ai')
      expect(d.from, l).toBe('ar')
      expect(d.label.trim(), l).not.toBe('')
      expect(d.label, l).not.toBe(MT_LABEL.en)
      const t = Object.values(d.t)
      expect(t.length, l).toBeGreaterThan(300)
      for (const x of t) expect(x.trim() && !/[<>]/.test(x), `${l}: ${x.slice(0, 40)}`).toBeTruthy()
    }
    // faylı olan, amma siyahıda olmayan dil — unudulub
    const files = fs.readdirSync('public/data/hadith-mt').map(f => f.replace(/\.json$/, ''))
    expect(files.sort()).toEqual([...MT2_LANGS].sort())
  })
  it('qeyd olunmayan əlavə dil — ingiliscə etiket', () => {
    expect(mtLabel('xx')).toBe(MT_LABEL.en)
    expect(mtLabelLang('xx')).toBe('en')
    expect(mtLabel('ar')).toBe('')
    expect(mtLabel('az')).toBe(MT_LABEL.az)
  })
  it('setMtLabel yalnız aktiv dildə işləyir', () => {
    setMtLabel('xx', 'XX AI')      // aktiv deyil — heç nə
    expect(mtLabel('xx')).toBe(MT_LABEL.en)
    setMtLabel('sv', 'AI-översättning — originalet är på arabiska', ['sv'])
    expect(mtLabel('sv')).toBe('AI-översättning — originalet är på arabiska')
    expect(mtLabelLang('sv')).toBe('sv')
  })
  it('hadithTr: dilin öz AI tərcüməsi həmin dilin etiketi ilə', () => {
    const [h] = mergeExtraList([{ id: 2, he: 11, ar: 'ب' }], 'sv', {}, { 2: 'SV-AI' })
    expect(hadithTr(h, 'sv', 'sv')).toEqual({ kind: 'mt', text: 'SV-AI', lang: 'sv' })
  })
  it('checkLabel', () => {
    expect(checkLabel('de', 'KI-Übersetzung — das Original ist Arabisch')).toBeNull()
    expect(checkLabel('de', '')).toMatch('etiket yoxdur')
    expect(checkLabel('de', '<b>x</b>')).toMatch('yararsız')
    expect(MT2_LABEL_EN).toBe(MT_LABEL.en)
  })
})

describe('iş qovluğu və yoxlama', () => {
  const heOf = new Map([[1, 10], [2, 11], [3, undefined]])
  const heT = { 10: 'HE', 11: '  ' }
  it('heHasFor: boş HE mətni yox sayılır', () => {
    const has = heHasFor(heT, heOf)
    expect([1, 2, 3].map(has)).toEqual([true, false, false])
  })
  it('needFor: səhifəsi olan, HE-si olmayan hədislər', () => {
    const list = [{ id: 1, he: 10, ar: 'a', source: 'S1' }, { id: 2, he: 11, ar: 'b', source: 'S2' }, { id: 3, ar: 'c', source: 'S3' }, { id: 4, ar: 'd' }]
    const r = needFor('de', { list, ids: new Set(['1', '2', '3']), heT, refHEOf: () => ({ en: 'x' }), mtEn: { 3: 'EN' }, shortMatn: (h) => h.ar })
    expect(r).toEqual([
      { id: 2, source: 'S2', ar: 'b', refHE: { en: 'x' } },
      { id: 3, source: 'S3', ar: 'c', refHE: { en: 'x' }, refMT: { en: 'EN' } },
    ])
  })
  it('mergeLang əlavə dildə: HE-si olan id atılır, çatışmayan id xətadır', () => {
    const r = mergeLang('de', [{ id: 2, text: 'DE 2' }, { id: 1, text: 'DE 1' }], [2, 3], new Set(['1', '2', '3']), heHasFor(heT, heOf))
    expect(r.map).toEqual({ 2: 'DE 2' })
    expect(r.skipped).toEqual([1])
    expect(r.errors).toEqual(['de 3: tərcümə yoxdur (in/de.json-da var)'])
  })
})
