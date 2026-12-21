// Çap olunan imsakiyyə: mətnin təmizlənməsi, yaddaş, paylaşma keçidi (utils/imsakiyya)
import { describe, it, expect } from 'vitest'
import { cleanLine, cleanSheet, readSheet, writeSheet, sheetHash, parseSheetHash, IMS_KEY, NAME_MAX, LINE_MAX } from '../../src/utils/imsakiyya.js'
import { locationForShared } from '../../src/utils/prayerLocation.js'
import { readFileSync } from 'node:fs'

const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m } }

describe('mətn', () => {
  it('sətir sonu, bidi və sıfır enli simvollar silinir, uzunluq kəsilir', () => {
    expect(cleanLine('  Təzəpir\n\tməscidi  ', 60)).toBe('Təzəpir məscidi')
    expect(cleanLine('a\u202Eb\u200Bc\u2066d\u0000', 60)).toBe('abcd')
    expect(cleanLine('x'.repeat(200), NAME_MAX)).toHaveLength(NAME_MAX)
    expect(cleanLine('\u{1F54C}'.repeat(5), 3)).toBe('\u{1F54C}'.repeat(3))
    expect(cleanLine({}, 10)).toBe('')
  })
  it('HTML adi mətndir — dəyişdirilmir, amma yalnız mətn kimi göstərilir', () => {
    expect(cleanSheet({ n: '<img src=x onerror=1>', l: 5 })).toEqual({ n: '<img src=x onerror=1>', l: '' })
  })
})

describe('yaddaş', () => {
  it('yazılır, oxunur, boş olanda silinir; ehtiyat nüsxəyə düşmür', () => {
    const s = store()
    writeSheet({ n: 'Məscid', l: 'Ünvan' }, s)
    expect(readSheet(s)).toEqual({ n: 'Məscid', l: 'Ünvan' })
    writeSheet({ n: ' ', l: '' }, s)
    expect(s.m.has(IMS_KEY)).toBe(false)
    s.setItem(IMS_KEY, '{pozuq')
    expect(readSheet(s)).toEqual({ n: '', l: '' })
    expect(readFileSync('src/utils/userBackup.js', 'utf8').split('EXCLUDE_KEYS')[1]).toContain(IMS_KEY)
  })
})

describe('paylaşma keçidi', () => {
  it('siyahıdakı şəhər: gedib-qayıdır, seçilmiş şəhərə toxunmur', () => {
    const h = sheetHash({ n: 'Məscid & Co #1', l: 'Tel: +994 (12) 100%' }, { id: 'Istanbul', asr: 2 })
    const x = parseSheetHash(`#${h}`)
    expect(x).toEqual({ city: 'Istanbul', asr: 2, sheet: { n: 'Məscid & Co #1', l: 'Tel: +994 (12) 100%' } })
    expect(locationForShared(x)).toMatchObject({ id: 'Istanbul', asr: 2, tz: 'Europe/Istanbul', method: 13 })
  })
  it('xüsusi yer: koordinat, qurşaq, ad', () => {
    const loc = { id: 'custom', isCustom: true, lat: 59.32932, lng: 18.06858, tz: 'Europe/Stockholm', country: 'SE', asr: 1 }   // GPS dəqiqliyi keçidə düşmür
    const x = parseSheetHash(sheetHash({ n: '', l: '' }, loc, 'Stokholm'))
    expect(x).toEqual({ place: { lat: 59.33, lng: 18.07, tz: 'Europe/Stockholm', country: 'SE', name: 'Stokholm' }, asr: 1, sheet: { n: '', l: '' } })
    const l = locationForShared(x)
    expect(l).toMatchObject({ lat: 59.33, lng: 18.07, tz: 'Europe/Stockholm', method: 13 })
    expect(l.city.az).toBe('Stokholm')
  })
  it('uydurma dəyərlər rədd olunur', () => {
    for (const h of ['', '#rp-g-virtues', '#imsakiyya', '#imsakiyya?', '#imsakiyya?p=91,0,UTC,&t=x', '#imsakiyya?p=,,UTC,&t=x', '#imsakiyya?p=1,2,<b>,AZ&t=x', '#imsakiyya?p=1,2,UTC,AZ', `#imsakiyya?c=Baku&n=${'x'.repeat(2000)}`, '#imsakiyya?c=%00%3Cscript%3E']) {
      expect(parseSheetHash(h), h).toBeNull()
    }
    expect(locationForShared(parseSheetHash('#imsakiyya?c=NoSuchCity'))).toBeNull()
    expect(locationForShared(parseSheetHash('#imsakiyya?p=1,2,No/Where,AZ&t=x'))).toBeNull()
    expect(locationForShared(null)).toBeNull()
    expect(parseSheetHash('#imsakiyya?c=Baku&n=%E0%A4%A')?.city).toBe('Baku')   // pozuq %-kod çökdürmür
    expect(parseSheetHash(`#imsakiyya?c=Baku&l=${'y'.repeat(500)}`).sheet.l).toHaveLength(LINE_MAX)
  })
})
