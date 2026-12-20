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
  it('hazırda heç bir dil aktiv deyil (fayllar hələ yoxdur — 404 olmasın)', () => {
    expect(MT2_LANGS).toEqual([])
  })
  it('qeyd olunmayan əlavə dil — ingiliscə etiket', () => {
    expect(mtLabel('de')).toBe(MT_LABEL.en)
    expect(mtLabelLang('de')).toBe('en')
    expect(mtLabel('ar')).toBe('')
    expect(mtLabel('az')).toBe(MT_LABEL.az)
  })
  it('setMtLabel yalnız aktiv dildə işləyir', () => {
    setMtLabel('fr', 'Traduction IA — l’original est en arabe')      // aktiv deyil — heç nə
    expect(mtLabel('fr')).toBe(MT_LABEL.en)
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
