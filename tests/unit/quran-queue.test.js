// Yalnız Quran videoları (server/quran-queue.js, scripts/film/films.mjs): növbə, yan-fayl, caption, başlıq. Şəbəkə yoxdur.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { require } from './server-helpers.js'
import { ayahParts, arTokens } from '../../scripts/film/films.mjs'
import { thumbText } from '../../scripts/film/thumb.mjs'

const Q = require('../../server/quran-queue.js'), FQ = require('../../server/film-queue.js'), LQ = require('../../server/longfilm-queue.js')
const FILMS = require('../../server/films.js'), SEO = require('../../server/youtube-seo.js'), SOCIAL = require('../../server/social-seo.js')
const QURAN = JSON.parse(fs.readFileSync(new URL('../../seo-data/quran/quran-uthmani.json', import.meta.url), 'utf8')).ayahs
const dayAt = (i) => new Date(Date.parse(Q.QURAN_FROM) + i * 864e5).toISOString().slice(0, 10)

describe('quran-queue', () => {
  it('id-lər unikal və server formatındadır; ayələr yerli Quranda var; uzun surələr tamdır', () => {
    const all = [...Q.ALL, ...Q.LONGS]
    expect(new Set(all.map((x) => x.id)).size).toBe(all.length)
    for (const x of all) { expect(x.id).toMatch(/^[a-z][a-z0-9-]{1,23}$/); for (const a of x.ayahs) expect(QURAN[x.s - 1][a - 1], x.id).toBeTruthy() }
    for (const x of Q.LONGS) expect(x.ayahs).toHaveLength(QURAN[x.s - 1].length)
  })
  it('30 gün: gündə 3 fərqli surədən Short + 1 tam surə; hamısı Quran filmidir, 30 gündə təkrar yoxdur', () => {
    const S = [], L = []
    for (let i = 0; i < 30; i++) {
      const f = Q.shortsForDay(dayAt(i)); expect(f).toHaveLength(3); expect(new Set(f.map((x) => x.s)).size).toBe(3)
      S.push(...f.map((x) => x.id)); const l = LQ.forDay(dayAt(i)); expect(l.kind).toBe('surah'); L.push(l.id)
      expect(FQ.forDay(dayAt(i))).toHaveLength(3)
    }
    expect(new Set(S).size).toBe(90); expect(new Set(L).size).toBe(30)
  })
  it('QURAN_FROM-dan əvvəlki gün köhnə növbədə qalır', () => {
    expect(Q.isOn('2027-01-01')).toBe(false); expect(LQ.forDay('2027-01-01').kind).not.toBe('surah')
    expect(Q.isQuran(FQ.forDay('2027-01-01')[0].id)).toBe(false)
  })
})

describe('Quran videosu: yan-fayl → caption / başlıq', () => {
  const short = FILMS.parseFilmMeta(JSON.stringify({ id: 'a16-78', day: '2027-01-02', quran: true, title: 'Surah An-Nahl', link: '/en/quran/16', audio: 'alafasy', ref: '16:78', verse: 'And Allah has extracted you', coverMs: 3000 }))
  const long = FILMS.parseLongMeta(JSON.stringify({ id: 'surah-55', day: '2027-01-02', quran: true, full: true, title: 'Surah Ar-Rahman', link: '/en/quran/55', audio: 'alafasy', kind: 'long', type: 'surah', items: [{ ref: '55:1-78', verse: 'The Most Merciful' }], durationS: 673 }))
  it('təfsir və diktor qeydi yoxdur, tilavətçi və tərcümə göstərilir', () => {
    expect(short).toBeTruthy(); expect(long).toBeTruthy()
    for (const m of [short, long]) {
      const s = SEO.seoFor(m, {}); expect(s.title.length).toBeLessThanOrEqual(100)
      expect(s.description.length).toBeLessThanOrEqual(5000)
      expect(s.description).toMatch(/Alafasy/); expect(s.description).toMatch(/Saheeh International/)
      expect(s.description).not.toMatch(/tafsir|synthetic voice|undefined/i)
    }
    for (const net of ['instagram', 'tiktok']) expect(SOCIAL.caption(short, 'https://muslims.cc', net)).not.toMatch(/tafsir|synthetic|undefined/i)
  })
  it('üz şəkli: surənin adı ərəbcə və ingiliscə', () => {
    expect(thumbText(long)).toMatchObject({ title: 'Surah Ar-Rahman', surah: true }); expect(thumbText(long).arabic).toContain(String.fromCharCode(0x0633, 0x064f, 0x0648, 0x0631, 0x064e, 0x0629))
  })
})

describe('uzun ayə hissə-hissə (quran-cuts.json)', () => {
  const CUTS = JSON.parse(fs.readFileSync(new URL('../../scripts/film/quran-cuts.json', import.meta.url), 'utf8'))
  it('kəsiklər artan sıradadır, sözlərin içindədir və növbədəki ayələrə aiddir', () => {
    const used = new Set([...Q.ALL, ...Q.LONGS].flatMap((x) => x.ayahs.map((a) => `${x.s}:${a}`)))
    for (const [k, { n, cuts }] of Object.entries(CUTS)) {
      expect(used.has(k), k).toBe(true); let p = [0, 0]
      for (const c of [...cuts, n]) { expect(c[0], k).toBeGreaterThan(p[0]); expect(c[1], k).toBeGreaterThan(p[1]); p = c }
    }
  })
  it('mətn itmir; vaxt söz seqmentlərindəndir (təkrarda son təkrarın sonu); söz sayı uyğun deyilsə ayə bütövdür', () => {
    const r = { s: 1, a: 9, ar: '۞ با تا ثا جا ٩', en: 'one two three four', seg: [[0, 1, 0, 1000], [1, 2, 1000, 2000], [2, 3, 2000, 3000], [1, 2, 3000, 4000], [2, 3, 4000, 5000], [3, 4, 5000, 6000]] }
    const p = ayahParts(r, { '1:9': { n: [4, 4], cuts: [[2, 1]] } })
    expect(p.map((x) => x.at)).toEqual([0, 4]); expect(p.map((x) => x.en)).toEqual(['one', 'two three four'])
    expect(p.flatMap((x) => x.ar)).toEqual(arTokens(r.ar)); expect(p[1].ar.at(-1)).toMatch(/٩$/); expect(p[0].ar[0]).toMatch(/^۞/)
    expect(ayahParts(r, { '1:9': { n: [5, 4], cuts: [[2, 1]] } })).toHaveLength(1)
  })
})
