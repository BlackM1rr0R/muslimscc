// Yazı seçimi (utils/quranScript) və Hind-Pakistan (IndoPak) məlumatı: public/data/quran-indopak
// Saytın mövcud Quran mətni (seo-data/quran/quran-uthmani.json) ilə ayə açarları eyni olmalıdır.
import { describe, it, expect, beforeEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)) },
  removeItem: (k) => { mem.delete(k) },
}
const { readQuranScript, writeQuranScript, indopakSupported, indopakRows, indopakUrl, SCRIPT_KEY, DEFAULT_SCRIPT } = await import('../../src/utils/quranScript.js')
const { splitSurahs, parseLines } = await import('../../scripts/build-quran-indopak.mjs')
const { SURAH_META } = await import('../../src/seo/surahMeta.js')

const DIR = path.resolve('public/data/quran-indopak')
const uth = JSON.parse(fs.readFileSync(path.resolve('seo-data/quran/quran-uthmani.json'), 'utf8')).ayahs
const read = (n) => JSON.parse(fs.readFileSync(path.join(DIR, `${n}.json`), 'utf8'))
const AR_NUM = (n) => String(n).replace(/\d/g, d => String.fromCharCode(0x660 + Number(d)))

describe('IndoPak məlumatı', () => {
  it('saytın 6236 ayə açarı: 2–114-də IndoPak mətni (6229), Fatihə (7) qəsdən Osmani qalır', () => {
    const siteKeys = uth.flatMap((ayahs, i) => ayahs.map((_, k) => `${i + 1}:${k + 1}`))
    expect(siteKeys).toHaveLength(6236)
    const ipKeys = []
    for (let s = 2; s <= 114; s++) read(s).ayahs.forEach((_, k) => ipKeys.push(`${s}:${k + 1}`))
    expect(ipKeys).toHaveLength(6229)
    const fatiha = siteKeys.filter(k => k.startsWith('1:'))
    expect(fatiha).toHaveLength(7)
    // IndoPak + Fatihə = saytın bütün açarları, eyni sıra ilə, artıq/əskik yoxdur
    expect([...fatiha, ...ipKeys]).toEqual(siteKeys)
    expect(fs.existsSync(path.join(DIR, '1.json'))).toBe(false)
  })

  it('hər surədə ayə sayı surahMeta və quran-uthmani ilə eynidir; ayə dairəsinin rəqəmi açara uyğundur', () => {
    for (let s = 2; s <= 114; s++) {
      const d = read(s)
      expect(d.s).toBe(s)
      expect(d.ayahs.length).toBe(SURAH_META[s - 1][4])
      expect(d.ayahs.length).toBe(uth[s - 1].length)
      d.ayahs.forEach((a, k) => {
        expect(typeof a === 'string' && a.trim().length > 0).toBe(true)
        // Ayə "۝N" + (vəqf işarəsi) ilə bitir — bölmə səhvi olsa rəqəm sürüşərdi
        const m = a.match(/\u06DD([\u0660-\u0669]+)[^\s]*$/)
        expect(m?.[1], `${s}:${k + 1}`).toBe(AR_NUM(k + 1))
      })
    }
  })

  it('bəsmələ: Tövbədən başqa hər surədə var', () => {
    for (let s = 2; s <= 114; s++) expect(Boolean(read(s).basmala)).toBe(s !== 9)
  })

  it('mənbə, lisenziya və şrift faylı yanındadır', () => {
    const src = fs.readFileSync(path.join(DIR, 'SOURCE.txt'), 'utf8')
    expect(src).toMatch(/DigitalKhatt/)
    expect(src).toMatch(/CC BY 4\.0/)
    expect(src).toMatch(/SIL Open Font License 1\.1/)
    expect(fs.statSync(path.resolve('src/assets/fonts/DigitalKhattIndoPak-VF.woff2')).size).toBeGreaterThan(50000)
    expect(fs.readFileSync(path.resolve('src/assets/fonts/DigitalKhattIndoPak-OFL.txt'), 'utf8')).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/)
  })
})

describe('build-quran-indopak: bölmə hərfləri dəyişmir', () => {
  const SRC = [
    'let quranText = [', '  [',
    "    'سُورَةُ البَقَرَةِ',",
    "    'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ ۝',",
    "    'ال࢜مّ࢜ ۝١ۚ ذٰلِكَ الْكِتٰبُ',",
    "    'لَا رَيْبَ ۝٢ۙ',",
    "    'سُورَةُ التَّوْبَةِ',",
    "    'بَرَآءَةٌ ۝١',",
    '  ],', ']',
  ].join('\n')
  it('sətirlər birləşir, ayə "۝N" tokenində bitir, bəsmələ ayrıca', () => {
    const [b, t] = splitSurahs(parseLines(SRC))
    expect(b.basmala).toBe('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ ۝')
    expect(b.ayahs).toEqual([{ n: 1, text: 'ال࢜مّ࢜ ۝١ۚ' }, { n: 2, text: 'ذٰلِكَ الْكِتٰبُ لَا رَيْبَ ۝٢ۙ' }])
    expect(t.basmala).toBe('')
    expect(t.ayahs).toEqual([{ n: 1, text: 'بَرَآءَةٌ ۝١' }])
  })
  it('qaçırılmış dırnaq və ya gözlənilməz ayə dairəsi → xəta (səssizcə səhv bölmə yoxdur)', () => {
    expect(() => parseLines("  'a\\'b',")).toThrow()
    expect(() => splitSurahs(["سُورَةُ x", 'كَلِمَة۝١'])).toThrow()
  })
})

describe('indopakRows', () => {
  it('düzgün fayl → { basmala, ayahs }', () => {
    expect(indopakRows({ s: 2, basmala: 'ب', ayahs: ['a', 'b'] }, 2, 2)).toEqual({ basmala: 'ب', ayahs: ['a', 'b'] })
  })
  it('surə, say və ya boş ayə uyğunsuzdursa xəta (oxuyucu Osmani qalır)', () => {
    expect(() => indopakRows({ s: 3, ayahs: ['a'] }, 2, 1)).toThrow('indopak-shape')
    expect(() => indopakRows({ s: 2, ayahs: ['a'] }, 2, 2)).toThrow('indopak-count')
    expect(() => indopakRows({ s: 2, ayahs: ['a', ' '] }, 2, 2)).toThrow('indopak-empty')
    expect(() => indopakRows(null, 2, 2)).toThrow()
  })
  it('Fatihə dəstəklənmir, 2–114 dəstəklənir; ünvan', () => {
    expect(indopakSupported(1)).toBe(false)
    expect(indopakSupported(2)).toBe(true)
    expect(indopakSupported(114)).toBe(true)
    expect(indopakSupported(115)).toBe(false)
    expect(indopakUrl(2)).toBe('/data/quran-indopak/2.json')
  })
})

describe('yazı seçimi (yaddaş)', () => {
  beforeEach(() => mem.clear())
  it('susmaya görə Osmani', () => {
    expect(DEFAULT_SCRIPT).toBe('uthmani')
    expect(readQuranScript()).toBe('uthmani')
  })
  it('IndoPak yadda qalır, Osmaniyə qayıtmaq olur', () => {
    expect(writeQuranScript('indopak')).toBe('indopak')
    expect(mem.get(SCRIPT_KEY)).toBe('indopak')
    expect(readQuranScript()).toBe('indopak')
    writeQuranScript('uthmani')
    expect(readQuranScript()).toBe('uthmani')
  })
  it('naməlum dəyər → Osmani', () => {
    mem.set(SCRIPT_KEY, 'naskh')
    expect(readQuranScript()).toBe('uthmani')
    expect(writeQuranScript('x')).toBe('uthmani')
  })
  it('yaddaş bağlıdırsa (xəta) — Osmani, xəta atılmır', () => {
    const orig = globalThis.localStorage
    globalThis.localStorage = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('denied') } }
    try {
      expect(readQuranScript()).toBe('uthmani')
      expect(() => writeQuranScript('indopak')).not.toThrow()
    } finally { globalThis.localStorage = orig }
  })
})
