// Hədis kvizi (src/utils/hadithQuiz.js) — suallar yalnız saytın hədis məlumatından, mətn dəyişmir
import { describe, it, expect } from 'vitest'
import { HADITHS, HADITH_MERGED } from '../../src/data/hadiths.js'
import { buildHadithLangData, reviveHadithLangData } from '../../src/utils/uniqueHadiths.js'
import { SUNAN_GRADES } from '../../src/data/hadithGrades.js'
import { HADITH_IDS } from '../../src/seo/hadithIds.js'
import { shortMatn, stripMatnMarkers } from '../../src/utils/hadithMatn.js'
import { hadithQuizPool, buildHadithRound, splitForEnd, HQ_SIZE, HQ_MATCH, HQ_COMPLETE } from '../../src/utils/hadithQuiz.js'

const dataOf = (l) => reviveHadithLangData(JSON.parse(JSON.stringify(buildHadithLangData(HADITHS, l, SUNAN_GRADES, HADITH_MERGED, {}))))
// Determinist "təsadüf" (mulberry32)
const seeded = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const norm = (s) => String(s).replace(/\s+/g, ' ').trim()

describe('hadithQuizPool', () => {
  const fake = [
    { id: 1, g: 's', he: 10, ar: 'أ ب ت ث ج ح خ د ذ ر', text: 'One' },
    { id: 2, g: 'd', he: 11, ar: 'ز س ش ص ض ط ظ ع غ ف', text: 'Two' },        // zəif — yox
    { id: 3, g: 's', ar: 'ق ك ل م ن ه و ي ا ب', text: 'Three', mt: 'AI' },      // HE yoxdur — yox
    { id: 4, g: 'h', he: 12, ar: 'ت ث ج ح خ د ذ ر ز س', text: 'Four' },
    { id: 999999, g: 's', he: 13, ar: 'ش ص ض ط ظ ع غ ف ق ك', text: 'Five' },  // səhifəsi yoxdur — yox
  ]
  const pages = ['1', '2', '3', '4']
  it('yalnız səhifəli, səhih/həsən, HadeethEnc tərcüməli', () => {
    expect(hadithQuizPool(fake, { lang: 'en', pageIds: pages }).map(h => h.id)).toEqual([1, 4])
  })
  it('ərəbcədə tərcümə tələb olunmur', () => {
    expect(hadithQuizPool(fake, { lang: 'ar', pageIds: pages }).map(h => h.id)).toEqual([1, 3, 4])
  })
  it('AI tərcüməsi (mt) heç vaxt variant olmur', () => {
    for (const h of hadithQuizPool(fake, { lang: 'en', pageIds: pages })) expect(h.text).not.toBe('AI')
  })
})

describe('splitForEnd', () => {
  it('ilk yarı + qalan — birləşəndə mətnin özüdür', () => {
    const s = 'a b c d e f g h i'
    const { head, rest } = splitForEnd(s)
    expect(head).toBe('a b c d e')
    expect(`${head} ${rest}`).toBe(s)
  })
})

describe('saytın məlumatı ilə raund', () => {
  for (const lang of ['az', 'en', 'ru', 'tr', 'ar']) {
    it(`${lang}: ${HQ_SIZE} sual, variantlar hərfi, düz cavab həmin hədisindir`, () => {
      const d = dataOf(lang)
      const byId = new Map(d.list.map(h => [h.id, h]))
      const pool = hadithQuizPool(d.list, { lang, pageIds: HADITH_IDS })
      expect(pool.length).toBeGreaterThanOrEqual(40)
      const qs = buildHadithRound(pool, lang, { rnd: seeded(7) })
      expect(qs).toHaveLength(HQ_SIZE)
      const pageSet = new Set(HADITH_IDS)
      const texts = new Set(d.list.map(h => norm(h.text)))
      for (const q of qs) {
        const h = byId.get(q.id)
        expect(pageSet.has(String(q.id))).toBe(true)
        expect(['s', 'h']).toContain(h.g)
        expect(q.options).toHaveLength(4)
        expect(new Set(q.options).size).toBe(4)
        expect(q.source).toBe(h.source)
        const matn = norm(stripMatnMarkers(shortMatn(h)))
        if (lang === 'ar') {
          expect(q.kind).toBe(HQ_COMPLETE)
          expect(`${q.matn} ${q.options[q.correct]}`).toBe(matn)
        } else {
          expect(q.kind).toBe(HQ_MATCH)
          expect(q.matn).toBe(matn)
          expect(q.options[q.correct]).toBe(String(h.text).trim())
          expect(q.he).toBe(h.he)
          // Hər variant saytdakı hansısa hədisin HadeethEnc tərcüməsidir (uydurma mətn yoxdur)
          for (const o of q.options) expect(texts.has(norm(o)), o.slice(0, 60)).toBe(true)
        }
      }
    })
  }
  it('kiçik hovuz → boş raund', () => {
    expect(buildHadithRound([{ id: 1, ar: 'a', text: 'b' }], 'en')).toEqual([])
  })
})
