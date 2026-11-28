// Sinus rübü (/sine-quadrant) — alətin həndəsəsi və hündürlük → vaxt çevrilməsi
import { describe, it, expect } from 'vitest'
import {
  R, pointOn, polarOf, sineParts, cosineParts, shadowRatio, sexagesimal, gnomonFor,
  asrAltitude, asrByQuadrant, hourAngle, quadrantAsr, minutesDiff,
} from '../../src/components/sinequadrant/quadrantMath'
import { computeTimes, tzOffsetHours, withAsr, CALC_METHODS } from '../../src/utils/prayCalc'
import { localDayStart } from '../../src/utils/asrShadow'

const hm = (ms, tz) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms))
const CITIES = [
  { name: 'Baku', lat: 40.4093, lng: 49.8671, tz: 'Asia/Baku' },
  { name: 'Istanbul', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' },
  { name: 'Cairo', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo' },
  { name: 'Jakarta', lat: -6.2088, lng: 106.8456, tz: 'Asia/Jakarta' },
  { name: 'London', lat: 51.5074, lng: -0.1278, tz: 'Europe/London' },
  { name: 'Makkah', lat: 21.4225, lng: 39.8262, tz: 'Asia/Riyadh' },
]
const DATES = [[2026, 3, 20], [2026, 6, 21], [2026, 9, 23], [2026, 12, 21], [2027, 2, 14]]

describe('sinus rübü — həndəsə', () => {
  it('ipdəki nöqtə: sin və cos 60 hissədə, qütb koordinatı geri qaytarır', () => {
    const p = pointOn(30)
    expect(p.y).toBeCloseTo(30, 6)
    expect(p.x).toBeCloseTo(sineParts(60), 6)
    expect(cosineParts(30)).toBeCloseTo(p.x, 6)
    const q = polarOf(p.x / 2, p.y / 2)
    expect(q.alt).toBeCloseTo(30, 6)
    expect(q.r).toBeCloseTo(R / 2, 6)
    expect(polarOf(-5, 10).alt).toBe(90)
    expect(polarOf(10, -5).alt).toBe(0)
  })
  it('kölgə nisbəti = ctg h; 45° — 1 boy; üfüqdə yoxdur', () => {
    expect(shadowRatio(45)).toBeCloseTo(1, 9)
    expect(shadowRatio(30)).toBeCloseTo(Math.sqrt(3), 9)
    expect(shadowRatio(0)).toBeNull()
  })
  it('altmışlıq yazı', () => {
    expect(sexagesimal(30.5)).toBe('30;30')
    expect(sexagesimal(51.9999)).toBe('52;00')
    expect(sexagesimal(null)).toBe('—')
  })
  it('çubuq xətti əsr nöqtəsini rübün içində saxlayır', () => {
    for (const L0 of [0, 0.3, 1, 2.5, 5]) {
      for (const k of [1, 2]) {
        const G = gnomonFor(L0, k)
        expect(G).toBeGreaterThan(0)
        expect(Math.hypot(G * (L0 + k), G)).toBeLessThanOrEqual(R - 2)
      }
    }
    expect(gnomonFor(200, 2)).toBeNull()
  })
  it('rübün həndəsəsi qaydanın özünə bərabərdir: ctg h = ctg h₀ + k', () => {
    for (const h0 of [12, 25, 40, 55, 70, 89.5]) {
      for (const k of [1, 2]) {
        const q = asrByQuadrant(h0, k)
        expect(q.altAsr).toBeCloseTo(asrAltitude(h0, k), 9)
        expect(q.xNoon / q.G).toBeCloseTo(1 / Math.tan(h0 * Math.PI / 180), 9)
        expect(q.xAsr - q.xNoon).toBeCloseTo(k * q.G, 9)
        // İp əsr nöqtəsindən keçir
        const p = pointOn(q.altAsr, q.rAsr)
        expect(p.x).toBeCloseTo(q.xAsr, 6)
        expect(p.y).toBeCloseTo(q.G, 6)
      }
    }
    expect(asrByQuadrant(0, 1)).toBeNull()
  })
  it('saat bucağı: ekvatorda, meyl 0, h = 45° → 45°; mümkün olmayan hündürlük → null', () => {
    expect(hourAngle(45, 0, 0)).toBeCloseTo(45, 9)
    expect(hourAngle(80, 60, -20)).toBeNull()
  })
  it('dəqiqə fərqi', () => {
    expect(minutesDiff('15:24', '15:22')).toBe(2)
    expect(minutesDiff('00:05', '23:55')).toBe(10)
    expect(minutesDiff('', '12:00')).toBeNull()
  })
})

describe('sinus rübü — əsr vaxtı saytın hesabı ilə ±2 dəq', () => {
  for (const c of CITIES) {
    it(`${c.name}: 1× və 2×`, () => {
      for (const [y, m, d] of DATES) {
        const dayStart = Date.UTC(y, m - 1, d)
        for (const k of [1, 2]) {
          const r = quadrantAsr(dayStart, c.lat, c.lng, k)
          expect(r.polar, `${c.name} ${y}-${m}-${d}`).toBeUndefined()
          const ref = computeTimes({ year: y, month: m, day: d }, c.lat, c.lng, tzOffsetHours(c.tz, y, m, d), withAsr(CALC_METHODS.abubakr, k))
          const diff = minutesDiff(hm(r.asr, c.tz), ref.asr)
          expect(Math.abs(diff), `${c.name} ${y}-${m}-${d} k=${k}: ${hm(r.asr, c.tz)} vs ${ref.asr}`).toBeLessThanOrEqual(2)
        }
      }
    })
  }
  it('qütb gecəsi (Tromsø, dekabr) — nəticə yoxdur', () => {
    expect(quadrantAsr(Date.UTC(2026, 11, 21), 69.65, 18.96, 1).polar).toBe(true)
  })
  it('yerli gün: Bakıda 23:30 UTC artıq ertəsi gündür', () => {
    expect(localDayStart(Date.UTC(2026, 5, 21, 23, 30), 'Asia/Baku')).toBe(Date.UTC(2026, 5, 22))
  })
})
