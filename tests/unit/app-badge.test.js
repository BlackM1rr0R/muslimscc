// Tətbiq ikonunda nişan — saf sayma məntiqi və Badging API çağırışları (src/utils/appBadge.js)
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { pendingFardCount, applyBadge, badgeSupported, _resetBadgeCache } from '../../src/utils/appBadge.js'
import { applyStatus } from '../../src/utils/prayerTracker.js'

const DATE = '2026-11-28'
const empty = () => ({ stats: {}, tracker: {}, status: {} })
const PRAYERS = [
  { key: 'fajr', adhan: '06:10' }, { key: 'sunrise', adhan: '07:40' }, { key: 'dhuhr', adhan: '12:45' },
  { key: 'asr', adhan: '15:05' }, { key: 'maghrib', adhan: '17:20' }, { key: 'isha', adhan: '18:50' },
]
const at = (h, m = 0, s = 0) => h * 3600 + m * 60 + s

describe('pendingFardCount', () => {
  it('azandan əvvəl 0; azan anında namaz sayılır', () => {
    expect(pendingFardCount({ snap: empty(), date: DATE, prayers: PRAYERS, nowSecs: at(6, 9, 59) })).toBe(0)
    expect(pendingFardCount({ snap: empty(), date: DATE, prayers: PRAYERS, nowSecs: at(6, 10) })).toBe(1)
  })
  it('günəş (şuruq) fərz deyil — sayılmır', () => {
    expect(pendingFardCount({ snap: empty(), date: DATE, prayers: PRAYERS, nowSecs: at(9) })).toBe(1)
  })
  it('işadan sonra 5; işarələnənlər çıxılır (qıldım, qəza, qılmadım)', () => {
    let snap = empty()
    expect(pendingFardCount({ snap, date: DATE, prayers: PRAYERS, nowSecs: at(23) })).toBe(5)
    snap = applyStatus(snap, DATE, 'fajr', 'prayed')
    snap = applyStatus(snap, DATE, 'dhuhr', 'qada')
    snap = applyStatus(snap, DATE, 'asr', 'missed')
    expect(pendingFardCount({ snap, date: DATE, prayers: PRAYERS, nowSecs: at(23) })).toBe(2)
  })
  it('başqa günün qeydi bu günə təsir etmir', () => {
    const snap = applyStatus(empty(), '2026-11-27', 'fajr', 'prayed')
    expect(pendingFardCount({ snap, date: DATE, prayers: PRAYERS, nowSecs: at(13) })).toBe(2)
  })
  it('köhnə /dailytracker qeydi də sayılır', () => {
    const snap = { stats: {}, tracker: { [DATE]: { fajr: true } }, status: {} }
    expect(pendingFardCount({ snap, date: DATE, prayers: PRAYERS, nowSecs: at(13) })).toBe(1)
  })
  it('heyz/nifas günü — 0', () => {
    const periods = [{ id: 'a', type: 'hayd', start: '2026-11-25', end: null }]
    expect(pendingFardCount({ snap: empty(), periods, date: DATE, prayers: PRAYERS, nowSecs: at(23) })).toBe(0)
  })
  it('vaxtlar yoxdursa və ya natamamdırsa təhlükəsiz', () => {
    expect(pendingFardCount({ snap: empty(), date: DATE, prayers: [], nowSecs: at(23) })).toBe(0)
    expect(pendingFardCount({ snap: empty(), date: DATE, prayers: [{ key: 'fajr', adhan: '' }], nowSecs: at(23) })).toBe(0)
    expect(pendingFardCount({ snap: null, date: DATE, prayers: PRAYERS, nowSecs: at(23) })).toBe(0)
    expect(pendingFardCount({ snap: empty(), date: DATE, prayers: PRAYERS, nowSecs: NaN })).toBe(0)
  })
})

describe('applyBadge', () => {
  beforeEach(() => _resetBadgeCache())
  const fakeNav = () => ({
    setAppBadge: vi.fn(() => Promise.resolve()),
    clearAppBadge: vi.fn(() => Promise.resolve()),
  })

  it('dəstək yoxdursa heç nə etmir', () => {
    expect(badgeSupported({})).toBe(false)
    expect(() => applyBadge(3, {})).not.toThrow()
  })
  it('n > 0 → setAppBadge(n); 0 → clearAppBadge()', () => {
    const n = fakeNav()
    applyBadge(3, n)
    expect(n.setAppBadge).toHaveBeenCalledWith(3)
    applyBadge(0, n)
    expect(n.clearAppBadge).toHaveBeenCalledTimes(1)
  })
  it('eyni rəqəm təkrar göndərilmir', () => {
    const n = fakeNav()
    applyBadge(2, n); applyBadge(2, n)
    expect(n.setAppBadge).toHaveBeenCalledTimes(1)
  })
  it('rədd edilən promise tutulur', async () => {
    const n = { setAppBadge: vi.fn(() => Promise.reject(new Error('NotAllowed'))) }
    expect(() => applyBadge(1, n)).not.toThrow()
    await Promise.resolve()
  })
})
