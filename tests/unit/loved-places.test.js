// «Yaxınlarım harada» (src/utils/lovedPlaces.js): saxlama, yay/qış saatı, tarix xətti, gecə yarısını keçən işa.
import { describe, it, expect, beforeEach } from 'vitest'

const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)) },
  removeItem: (k) => { store.delete(k) },
}
const L = await import('../../src/utils/lovedPlaces.js')
const { resolvePlace, getPrayerLocation, getRecentPlaces } = await import('../../src/utils/prayerLocation.js')
const { computeTimes, CALC_METHODS } = await import('../../src/utils/prayCalc.js')
const { isBackupKey } = await import('../../src/utils/userBackup.js')

beforeEach(() => store.clear())
const MIN = 60e3
const place = (name, lat, lng, tz, country) => resolvePlace({ name, lat, lng, tz, country })

describe('saxlama', () => {
  it('siyahıdakı şəhər id ilə, dünya yeri koordinatla yazılır və eyni oxunur', () => {
    let list = L.addLoved([], { name: '  Anam ', loc: resolvePlace('Baku') }, 'a')
    list = L.addLoved(list, { name: 'Qardaşım', loc: place('Bergen', 60.39, 5.32, 'Europe/Oslo', 'NO') }, 'b')
    expect(list[0]).toEqual({ id: 'a', name: 'Anam', city: 'Baku' })
    expect(L.writeLoved(list)).toBe(true)
    const back = L.readLoved()
    expect(back).toEqual(list)
    expect(L.lovedLocation(back[1])).toMatchObject({ isCustom: true, tz: 'Europe/Oslo', method: 13 })
    expect(L.lovedLocation(back[0]).method).toBe(99)
  })
  it('seçim saytın namaz şəhərini və son seçilənləri dəyişmir', () => {
    const before = getPrayerLocation()
    expect(resolvePlace('Berlin').city.en).toBe('Berlin')
    expect(resolvePlace({ name: 'x', lat: 52.52, lng: 13.405, tz: 'Europe/Berlin' }).id).toBe('Berlin')
    expect(getPrayerLocation()).toEqual(before)
    expect(getRecentPlaces()).toEqual([])
    expect(store.size).toBe(0)
  })
  it('ən çox 8; zədəli və təkrar qeydlər atılır; yaddaş bağlıdırsa çökmür; ehtiyat nüsxəyə düşmür', () => {
    let list = []
    for (let i = 0; i < 10; i++) list = L.addLoved(list, { name: `n${i}`, loc: resolvePlace('Berlin') }, `i${i}`)
    expect(list).toHaveLength(L.LOVED_MAX)
    expect(L.cleanLoved([{ id: '1', city: 'Nowhere' }, null, { id: '2', city: 'Baku', name: 5 }, { id: '2', city: 'Berlin' }, { id: '3', place: { lat: 999 } }]))
      .toEqual([{ id: '2', name: '', city: 'Baku' }])
    store.set(L.LOVED_KEY, '{bad')
    expect(L.readLoved()).toEqual([])
    expect(L.writeLoved(list, { setItem() { throw new Error('quota') } })).toBe(false)
    expect(L.readLoved(null)).toEqual([])
    expect(isBackupKey(L.LOVED_KEY)).toBe(false)
  })
})

describe('lovedStatus', () => {
  const berlin = resolvePlace('Berlin')
  const at = (loc, y, m, d, off) => computeTimes({ year: y, month: m, day: d }, loc.lat, loc.lng, off, Number(loc.method) === 99 ? CALC_METHODS.abubakr : CALC_METHODS.diyanet)
  const utc = (y, m, d, hhmm, off) => Date.UTC(y, m - 1, d, +hhmm.slice(0, 2) - off, +hhmm.slice(3))

  it('vaxtlar saytın öz hesabı ilə eynidir; növbəti namaz və qalan vaxt', () => {
    const t = at(berlin, 2026, 12, 20, 1)
    const s = L.lovedStatus(berlin, utc(2026, 12, 20, t.maghrib, 1))
    expect(s).toMatchObject({ hhmm: t.maghrib, current: 'maghrib', dateUtc: Date.UTC(2026, 11, 20), next: { key: 'isha', hhmm: t.isha } })
    const m = (x) => +x.slice(0, 2) * 60 + +x.slice(3)
    expect(s.next.leftMin).toBe(m(t.isha) - m(t.maghrib))
    // bir dəqiqə əvvəl hələ əsrdir
    expect(L.lovedStatus(berlin, utc(2026, 12, 20, t.maghrib, 1) - MIN)).toMatchObject({ current: 'asr', next: { key: 'maghrib', leftMin: 1 } })
  })
  it('günəş çıxandan zöhrədək davam edən fərz yoxdur, növbəti — zöhr', () => {
    const t = at(berlin, 2026, 12, 20, 1)
    expect(L.lovedStatus(berlin, utc(2026, 12, 20, t.sunrise, 1))).toMatchObject({ current: null, next: { key: 'dhuhr', hhmm: t.dhuhr } })
  })
  it('yay saatına keçid gecəsi (Berlin, 28 mart 2027): sübhə qalan vaxt 1 saat azdır', () => {
    const now = Date.UTC(2027, 2, 27, 22, 0)            // 23:00 CET
    const fajr = at(berlin, 2027, 3, 28, 2).fajr        // CEST
    const s = L.lovedStatus(berlin, now)
    expect(s).toMatchObject({ hhmm: '23:00', current: 'isha', next: { key: 'fajr', hhmm: fajr } })
    const wallMin = 60 + +fajr.slice(0, 2) * 60 + +fajr.slice(3)
    expect(s.next.leftMin).toBe(wallMin - 60)
    // qış saatına keçid (31 oktyabr 2027) — 1 saat çox
    const fajr2 = at(berlin, 2027, 10, 31, 1).fajr
    const s2 = L.lovedStatus(berlin, Date.UTC(2027, 9, 30, 21, 0))   // 23:00 CEST
    expect(s2.next.hhmm).toBe(fajr2)
    expect(s2.next.leftMin).toBe(60 + +fajr2.slice(0, 2) * 60 + +fajr2.slice(3) + 60)
  })
  it('tarix xətti: eyni anda Kiritimati 2 yanvar, Honolulu 31 dekabr; hər biri öz gününün vaxtını görür', () => {
    const now = Date.UTC(2027, 0, 1, 10, 30)
    const kiri = place('Kiritimati', 1.87, -157.4, 'Pacific/Kiritimati', 'KI')
    const hono = place('Honolulu', 21.31, -157.86, 'Pacific/Honolulu', 'US')
    const a = L.lovedStatus(kiri, now), b = L.lovedStatus(hono, now)
    expect([a.hhmm, a.dateUtc]).toEqual(['00:30', Date.UTC(2027, 0, 2)])
    expect([b.hhmm, b.dateUtc]).toEqual(['00:30', Date.UTC(2027, 0, 1)])
    expect(a.next).toMatchObject({ key: 'fajr', hhmm: at(kiri, 2027, 1, 2, 14).fajr })
    expect(b.next).toMatchObject({ key: 'fajr', hhmm: at(hono, 2027, 1, 1, -10).fajr })
    expect(a.current).toBe('isha')
    expect(a.next.leftMin).toBeLessThan(7 * 60)
    const c = L.lovedStatus(hono, now - 60 * MIN)       // 23:30, 31 dekabr
    expect([c.hhmm, c.dateUtc, c.current]).toEqual(['23:30', Date.UTC(2026, 11, 31), 'isha'])
  })
  it('işa gecə yarısından sonra (yay, şimal): 23:55-də hələ məğribdir, işa bir neçə dəqiqəyə', () => {
    const loc = place('Reykjavik', 64.15, -21.94, 'Atlantic/Reykjavik', 'IS')
    const t = at(loc, 2027, 5, 25, 0)
    expect(t.isha < t.fajr).toBe(true)                  // testin şərti: işa gecə yarısından sonradır
    const s = L.lovedStatus(loc, Date.UTC(2027, 4, 25, 23, 55))
    expect(s.current).toBe('maghrib')
    expect(s.next).toMatchObject({ key: 'isha', hhmm: t.isha })
    expect(s.next.leftMin).toBeLessThan(180)
  })
  it('qütb gecəsi: saat göstərilir, namaz vaxtı uydurulmur', () => {
    const s = L.lovedStatus(place('Longyearbyen', 78.22, 15.65, 'Arctic/Longyearbyen', 'NO'), Date.UTC(2026, 11, 20, 11))
    expect(s).toMatchObject({ hhmm: '12:00', current: null, next: null })
  })
  it('Hənəfi məzhəbi seçilibsə əsr gecdir', () => {
    const now = Date.UTC(2026, 5, 20, 9)
    const std = L.lovedStatus(resolvePlace('Baku'), now).next
    store.set('muslim_cc_madhab', 'hanafi')
    const han = L.lovedStatus(resolvePlace('Baku'), now).next
    expect(std.key).toBe('asr')
    expect(han.at).toBeGreaterThan(std.at)
  })
})
