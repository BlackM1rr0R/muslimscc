// Ramazan bölmələrinin yoxlanışı (raund 45): gün/gecə hesabları, şəbəkəsiz cədvəl, xətm ili, ailə lövhəsi, 30 gün mərhələsi
import { describe, it, expect, vi, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { taraweehTonight } from '../../src/utils/taraweeh.js'
import { localRamadanCalendar, loadRamadanCalendar, ramadanDayLabel, daysUntilLabel } from '../../src/utils/ramadan.js'
import { ramadanRange, boardPhase } from '../../src/utils/ramadanRange.js'
import { ramadanDays, ramadanDayIndex } from '../../src/utils/fastingMap.js'
import { sanitizeKhatm, khatmDone, withDone, todayJuzList } from '../../src/utils/ramadanKhatm.js'
import { stageOf, STAGE_DAYS } from '../../src/utils/ramadanPrep.js'
import { dayLabel } from '../../src/utils/dayLabel.js'
import { setUiDateLocale, setUiDict, txt } from '../../src/utils/uiText.js'

const BAKU = { id: 'Baku', lat: 40.41, lng: 49.87, tz: 'Asia/Baku', method: 99 }

describe('taraweehTonight', () => {
  it('Ramazandan əvvəlki axşam — 1-ci gecə', () => {
    expect(taraweehTonight({ daysLeft: 1, hour: 20 })).toBe(1)
    expect(taraweehTonight({ daysLeft: 1, hour: 2 })).toBeNull()   // hələ ondan əvvəlki gecədir
    expect(taraweehTonight({ daysLeft: 2, hour: 20 })).toBeNull()
  })
  it('N-ci günün axşamı — N+1-ci gecə; gecə yarısından sonra 04:00-a qədər — N-ci gecə', () => {
    expect(taraweehTonight({ day: 1, hour: 20 })).toBe(2)
    expect(taraweehTonight({ day: 2, hour: 1 })).toBe(2)
    expect(taraweehTonight({ day: 2, hour: 4 })).toBe(3)
  })
  it('ayın son günü axşamı — təravih yoxdur (bayram gecəsi)', () => {
    expect(taraweehTonight({ day: 29, hour: 21, nights: 29 })).toBeNull()
    expect(taraweehTonight({ day: 29, hour: 21, nights: 30 })).toBe(30)
    expect(taraweehTonight({ day: 30, hour: 21, nights: 30 })).toBeNull()
  })
})

describe('imsakiyyə: şəbəkəsiz (yalnız Azərbaycan cədvəli)', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('1448: 08-02-2027 … 08-03-2027, 29 gün, vaxtlar ardıcıl', () => {
    const c = localRamadanCalendar(1448, BAKU)
    expect(c).toHaveLength(29)
    expect(c[0].date).toBe('08-02-2027')
    expect(c.at(-1).date).toBe('08-03-2027')
    for (const e of c) {
      const t = ['imsak', 'fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => e.times[k])
      expect(t.every((x) => /^\d\d:\d\d$/.test(x))).toBe(true)
      expect([...t].sort()).toEqual(t)
    }
  })
  it('başqa metodda təxmini vaxt verilmir', () => {
    expect(localRamadanCalendar(1448, { ...BAKU, method: 13 })).toBeNull()
  })
  it('aladhan əlçatmazdır: Bakıda yerli cədvəl, başqa şəhərdə xəta', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))))
    expect(await loadRamadanCalendar(1449, BAKU)).toHaveLength(ramadanRange(1449).days)
    await expect(loadRamadanCalendar(1449, { ...BAKU, method: 13, lat: 41, lng: 29, tz: 'Europe/Istanbul' })).rejects.toThrow('offline')
  })
})

describe('gün hesabı yerli təqvimlə', () => {
  it('oruc xəritəsi: gecə 00:30-da artıq yeni gündür', () => {
    const { days } = ramadanDays(new Date(2027, 1, 10, 12))
    expect(ramadanDayIndex(days, new Date(2027, 1, 10, 0, 30))).toBe(2)
    expect(ramadanDayIndex(days, new Date(2027, 1, 10, 23, 30))).toBe(2)
    expect(ramadanDayIndex(days, new Date(2026, 11, 21))).toBe(0)
  })
  it('ailə lövhəsi: mərhələ və gün', () => {
    const s = { start: '2027-02-08', end: '2027-03-08' }
    expect(boardPhase(s, '2027-02-07')).toEqual({ phase: 'before', day: null })
    expect(boardPhase(s, '2027-02-08')).toEqual({ phase: 'ramadan', day: 1 })
    expect(boardPhase(s, '2027-03-08')).toEqual({ phase: 'ramadan', day: 29 })
    expect(boardPhase(s, '2027-03-09')).toEqual({ phase: 'after', day: null })
    // Bakıda 00:30 — server hələ dünənki (UTC) gündədir
    expect(boardPhase({ ...s, today: '2027-02-07', phase: 'before', hijriDay: null }, '2027-02-08')).toEqual({ phase: 'ramadan', day: 1 })
    // cihazın saatı səhvdir — serverin dediyi
    expect(boardPhase({ ...s, today: '2027-02-12', phase: 'ramadan', hijriDay: 5 }, '2026-12-21')).toEqual({ phase: 'ramadan', day: 5 })
    expect(boardPhase({ phase: 'ramadan', hijriDay: 3 }, '2027-02-10')).toEqual({ phase: 'ramadan', day: 3 })
  })
})

describe('30 günlük xətm planı', () => {
  it('keçən ilin işarələri yeni Ramazanda göstərilmir, kənarda qalır', () => {
    const old = sanitizeKhatm({ done: Array.from({ length: 30 }, (_, i) => i + 1), y: 1447 })
    expect(khatmDone(old, 1448, true)).toEqual([])
    expect(khatmDone(old, 1448, false)).toHaveLength(30)
    expect(withDone(old, [1], 1448, true)).toEqual({ done: [1], y: 1448 })
  })
  it('köhnə (ilsiz) yazı itmir; yararsız dəyərlər atılır', () => {
    expect(khatmDone(sanitizeKhatm({ done: [3, 1, 99, 'x'] }), 1448, true)).toEqual([1, 3])
    expect(sanitizeKhatm([2, 2])).toEqual({ done: [2] })
    expect(sanitizeKhatm(null)).toEqual({ done: [] })
  })
  it('29 günlük ayın son günü — 29 və 30', () => {
    expect(todayJuzList(29, 29)).toEqual([29, 30])
    expect(todayJuzList(29, 30)).toEqual([29])
    expect(todayJuzList(null)).toEqual([])
  })
})

describe('"Ramazana 30 gün" mərhələsi', () => {
  it('gün və edilənlərin sayı; yalnız 30 … 1', () => {
    expect(stageOf(30)).toEqual({ day: 1, done: 0 })
    expect(stageOf(1, { 30: 'x', 5: 'x', 45: 'x' })).toEqual({ day: 30, done: 2 })
    expect(stageOf(31)).toBeNull()
    expect(stageOf(0)).toBeNull()
    expect(stageOf(undefined)).toBeNull()
  })
  it('server modulu ilə eyni hədd', () => {
    expect(readFileSync('server/ramadanRoad.js', 'utf8')).toContain(`STAGE_DAYS = ${STAGE_DAYS}`)
  })
})

describe('əlavə dillərdə tərcümə olunmamış yazı qalmır', () => {
  afterEach(() => { setUiDateLocale(null); setUiDict(null, null) })
  it('Ramazan kartının başlıqları lüğətdən keçir', () => {
    setUiDict('de', { '{0} days until Ramadan': 'Noch {0} Tage bis Ramadan', '1 day until Ramadan': 'Noch 1 Tag bis Ramadan', 'Day {0}': 'Tag {0}', 'Day {0} of Ramadan': '{0}. Tag des Ramadan' })
    expect(daysUntilLabel(19, 'en')).toBe('Noch 19 Tage bis Ramadan')
    expect(daysUntilLabel(1, 'en')).toBe('Noch 1 Tag bis Ramadan')
    expect(ramadanDayLabel(12, 'en')).toBe('12. Tag des Ramadan')
    setUiDict(null, null)
    expect(ramadanDayLabel(12, 'en')).toBe('Day 12 of Ramadan')
  })
  it('nöqtəli lokal tarix şablona düşür, uzun cümlə yox', () => {
    setUiDict('de', { 'Night 21 begins on the evening of {0}': 'Nacht 21 beginnt am Abend des {0}', 'Opens on {0}': 'Öffnet am {0}' })
    expect(txt('Night 21 begins on the evening of 27. Feb. 2027')).toBe('Nacht 21 beginnt am Abend des 27. Feb. 2027')
    expect(txt('Opens on 27. Feb. 2027')).toBe('Öffnet am 27. Feb. 2027')
    expect(txt('Opens on Friday. The mosque was built in 1905.')).toBe('Opens on Friday. The mosque was built in 1905.')
  })
  it('alman interfeysində tarix almancadır', () => {
    expect(dayLabel('2027-03-08', 'en')).toBe('8 Mar 2027')
    setUiDateLocale('de', 'de-DE')
    expect(dayLabel('2027-03-08', 'en')).toMatch(/8\. März 2027/)
    expect(dayLabel('2027-03-08', 'ru')).toMatch(/мар/)
  })
})
