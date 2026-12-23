import { describe, it, expect } from 'vitest'
import { rasdEvents } from '../../src/utils/rasdQibla.js'
import { makkahClock, makkahTimes, makkahMs, nextMakkahPrayer, ummAlQuraFor, kaabaShadow, kaabaBase, convexHull, KAABA_BOX } from '../../src/utils/makkahSky.js'

const H = 3600000
const toMin = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m }

describe('Məkkənin üstündə səma — saat və namaz', () => {
  it('Məkkə saatı həmişə UTC+3', () => {
    const c = makkahClock(Date.UTC(2027, 4, 28, 9, 18))
    expect(c).toMatchObject({ year: 2027, month: 5, day: 28, hh: 12, mm: 18, hm: '12:18' })
    // gecə yarısını keçəndə tarix də dəyişir
    expect(makkahClock(Date.UTC(2027, 0, 1, 22, 30))).toMatchObject({ year: 2027, month: 1, day: 2, hm: '01:30' })
  })
  it('vaxtlar ardıcıldır, işa = məğrib + 90 dəq (Ramazanda + 120)', () => {
    const g = { year: 2027, month: 5, day: 28 }
    const t = makkahTimes(g)
    const seq = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(k => toMin(t[k]))
    for (let i = 1; i < seq.length; i++) expect(seq[i]).toBeGreaterThan(seq[i - 1])
    expect(toMin(t.isha) - toMin(t.maghrib)).toBe(90)
    // Məkkədə zöhr təxminən 12:20 olur
    expect(toMin(t.dhuhr)).toBeGreaterThan(toMin('12:10'))
    expect(toMin(t.dhuhr)).toBeLessThan(toMin('12:30'))
    const ram = { year: 2027, month: 2, day: 20 }   // 1448-ci il Ramazanının ortası
    expect(ummAlQuraFor(ram).ishaMin).toBe(120)
    const tr = makkahTimes(ram)
    expect(toMin(tr.isha) - toMin(tr.maghrib)).toBe(120)
  })
  it('növbəti namaz: günortadan sonra əsr, işadan sonra sabahın sübhü', () => {
    const noon = Date.UTC(2027, 4, 28, 9, 25)   // 12:25 Məkkə
    expect(nextMakkahPrayer(noon).key).toBe('asr')
    const late = Date.UTC(2027, 4, 28, 20, 0)   // 23:00 Məkkə
    const n = nextMakkahPrayer(late)
    expect(n.key).toBe('fajr')
    expect(n.tomorrow).toBe(true)
    expect(n.ms).toBeGreaterThan(late)
    expect(n.ms - late).toBeLessThan(8 * H)
    expect(makkahMs({ year: 2027, month: 5, day: 28 }, '12:00')).toBe(Date.UTC(2027, 4, 28, 9, 0))
  })
})

describe('Kəbənin kölgəsi', () => {
  it('28 may ~12:18 Məkkə vaxtı (rəsdül-qiblə anı) — Günəş başın üstündə, kölgə ~0', () => {
    const may = rasdEvents(Date.UTC(2027, 0, 1), 365).find(e => e.kind === 'over')
    const c = makkahClock(may.ms)
    expect(c.month).toBe(5)
    expect(toMin(c.hm)).toBeGreaterThanOrEqual(toMin('12:12'))
    expect(toMin(c.hm)).toBeLessThanOrEqual(toMin('12:20'))
    const s = kaabaShadow(may.ms)
    expect(s.alt).toBeGreaterThan(89.5)
    expect(s.lengthM).toBeLessThan(0.15)
    // kölgə oturacaqdan çıxmır — örtük oturacaqla eyni sahədədir
    const area = (p) => Math.abs(p.reduce((a, [x, y], i) => { const [x2, y2] = p[(i + 1) % p.length]; return a + x * y2 - x2 * y }, 0)) / 2
    expect(area(s.hull)).toBeCloseTo(KAABA_BOX.long * KAABA_BOX.short, 0)
  })
  it('qış günortası (21 dekabr): kölgə şimala, uzunluğu ~hündürlük qədər (Günəş ~45°)', () => {
    const t = Date.UTC(2026, 11, 21, 9, 20)   // ~12:20 Məkkə
    const s = kaabaShadow(t)
    const toNorth = Math.min(s.dir, 360 - s.dir)
    expect(toNorth).toBeLessThan(3)
    expect(s.alt).toBeGreaterThan(44)
    expect(s.alt).toBeLessThan(46.5)
    expect(s.ratio).toBeGreaterThan(0.93)
    expect(s.ratio).toBeLessThan(1.05)
  })
  it('səhər kölgə qərbə, axşam şərqə düşür; gecə kölgə yoxdur', () => {
    const morning = kaabaShadow(Date.UTC(2027, 2, 20, 4, 0))   // 07:00 Məkkə
    expect(morning.dir).toBeGreaterThan(230)
    expect(morning.dir).toBeLessThan(310)
    const evening = kaabaShadow(Date.UTC(2027, 2, 20, 14, 0))  // 17:00
    expect(evening.dir).toBeGreaterThan(50)
    expect(evening.dir).toBeLessThan(130)
    expect(kaabaShadow(Date.UTC(2027, 2, 20, 20, 0))).toBeNull()  // 23:00
  })
  it('oturacaq: 4 künc, mərkəz 0,0; örtük qabarıqdır', () => {
    const b = kaabaBase()
    expect(b).toHaveLength(4)
    expect(Math.abs(b.reduce((a, p) => a + p[0], 0))).toBeLessThan(1e-9)
    expect(convexHull([[0, 0], [2, 0], [1, 1], [2, 2], [0, 2]])).toHaveLength(4)
  })
})
