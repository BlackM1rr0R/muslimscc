// Təcvid işarələməsi (utils/tajweed): quran.com text_uthmani_tajweed təhlili, pozuq ayə, cavabın yoxlanması, seçim
import { describe, it, expect, beforeEach } from 'vitest'

const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)) },
  removeItem: (k) => { mem.delete(k) },
}
const { parseTajweed, tajweedText, tajweedRows, tajweedUrl, readTajweedOn, writeTajweedOn, TAJWEED_RULES, TAJWEED_KEY } = await import('../../src/utils/tajweed.js')

// quran.com cavabından verbatim (1:1 və 2:190-ın iç-içə hissəsi)
const A11 = 'بِسْمِ <tajweed class=ham_wasl>ٱ</tajweed>للَّهِ <tajweed class=ham_wasl>ٱ</tajweed><tajweed class=laam_shamsiyah>ل</tajweed>رَّحْمَ<tajweed class=madda_normal>ـٰ</tajweed>نِ <tajweed class=ham_wasl>ٱ</tajweed><tajweed class=laam_shamsiyah>ل</tajweed>رَّح<tajweed class=madda_permissible>ِي</tajweed>مِ <span class=end>١</span>'
const NESTED = 'تَعْتَد<tajweed class=madda_obligatory>ُوٓ<tajweed class=slnt>اْ</tajweed>‌ۚ</tajweed> إِنَّ <span class=end>١٩٠</span>'
// 32:3 — mənbədə qırıq teq
const BROKEN = 'لُونَ <tajweed class=ham_wasl>ٱ</tajweed>فْتَرَ>ٮٰ</tajweed>هُ‌ۚ بَلْ <span class=end>٣</span>'

describe('parseTajweed', () => {
  it('mətn hərfləri olduğu kimi qalır, qaydalar seqmentlərdədir, ayə nömrəsi atılır', () => {
    const s = parseTajweed(A11)
    expect(tajweedText(s)).toBe('بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ')
    expect(s.filter(x => x.c).map(x => x.c)).toEqual(['ham_wasl', 'ham_wasl', 'laam_shamsiyah', 'madda_normal', 'ham_wasl', 'laam_shamsiyah', 'madda_permissible'])
    expect(s.every(x => x.c === '' || TAJWEED_RULES.includes(x.c))).toBe(true)
  })
  it('iç-içə teq: daxili qayda götürülür, sonra xarici davam edir', () => {
    const s = parseTajweed(NESTED)
    expect(s.map(x => x.c)).toEqual(['', 'madda_obligatory', 'slnt', 'madda_obligatory', ''])
    expect(tajweedText(s)).toBe('تَعْتَدُوٓاْ‌ۚ إِنَّ')
  })
  it('pozuq işarələmə → null (oxuyucu standart mətni göstərir)', () => {
    expect(parseTajweed(BROKEN)).toBeNull()
    expect(parseTajweed('<b>x</b>')).toBeNull()
    expect(parseTajweed('')).toBeNull()
    expect(parseTajweed(null)).toBeNull()
    expect(parseTajweed('abc')).toBeNull()
  })
  it('naməlum sinif → rəngsiz; artıq bağlayıcı teq zərərsizdir', () => {
    const s = parseTajweed('<tajweed class=foo>بِ</tajweed>سْمِ</tajweed>')
    expect(s).toEqual([{ t: 'بِسْمِ', c: '' }])
  })
})

describe('tajweedRows', () => {
  const v = (k, t) => ({ verse_key: k, text_uthmani_tajweed: t })
  it('say və açar yoxlanır; pozuq ayə null', () => {
    const rows = tajweedRows(1, [v('1:1', A11), v('1:2', BROKEN)], 2)
    expect(rows[0]).not.toBeNull()
    expect(rows[1]).toBeNull()
  })
  it('say fərqlidir və ya açar səhvdir → xəta', () => {
    expect(() => tajweedRows(1, [v('1:1', A11)], 2)).toThrow('tajweed-count')
    expect(() => tajweedRows(1, [v('2:1', A11)], 1)).toThrow('tajweed-key')
    expect(() => tajweedRows(1, null, 1)).toThrow()
  })
  it('url', () => {
    expect(tajweedUrl(36)).toBe('https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number=36')
  })
})

describe('seçim (localStorage)', () => {
  beforeEach(() => mem.clear())
  it('susmaya görə sönülü; yazılır və oxunur', () => {
    expect(readTajweedOn()).toBe(false)
    writeTajweedOn(true)
    expect(mem.get(TAJWEED_KEY)).toBe('1')
    expect(readTajweedOn()).toBe(true)
    writeTajweedOn(false)
    expect(readTajweedOn()).toBe(false)
  })
})
