// Azan qlobusu (utils/adhanGlobe): xətlər günəşin düzgün hündürlüyündədir, prayCalc ilə uyğun gəlir
import { describe, it, expect } from 'vitest'
import { adhanLines, lineLngAt, asrAltitude, hourAngle, callingAt, globeCenter, GLOBE_PRAYERS, PRAYER_ALT } from '../../src/utils/adhanGlobe.js'
import { subsolar, sunAltitude } from '../../src/utils/solar.js'
import { computeTimes } from '../../src/utils/prayCalc.js'

const EQUINOX = Date.UTC(2026, 2, 20, 12, 0)
const SOLSTICE = Date.UTC(2026, 5, 21, 6, 30)
const MWL = { fajr: 18, isha: 17, asrFactor: 1 }
const toMs = ({ year, month, day }, hhmm, tz) => {
  const [h, m] = hhmm.split(':').map(Number)
  return Date.UTC(year, month - 1, day, h, m) - tz * 3600000
}
const lngDiff = (a, b) => Math.abs(((a - b + 540) % 360) - 180)

describe('adhanGlobe — həndəsə', () => {
  it('gecə-gündüz bərabərliyində məğrib xətti ekvatorda günəşdən ~90.8° şərqdədir', () => {
    const [sl, decl] = subsolar(EQUINOX)
    expect(Math.abs(decl)).toBeLessThan(0.5)
    expect(lngDiff(lineLngAt('maghrib', EQUINOX, 0), sl + 90.833)).toBeLessThan(0.6)
    expect(lngDiff(lineLngAt('fajr', EQUINOX, 0), sl - 108)).toBeLessThan(0.6)
    expect(lngDiff(lineLngAt('dhuhr', EQUINOX, 30), sl)).toBeLessThan(1e-9)
  })

  it('xəttin hər nöqtəsində günəş həmin vaxtın bucağındadır', () => {
    for (const ms of [EQUINOX, SOLSTICE]) {
      const lines = adhanLines(ms, { step: 6 })
      const [, decl] = subsolar(ms)
      for (const p of GLOBE_PRAYERS) {
        const pts = lines[p].coordinates.flat()
        expect(pts.length, p).toBeGreaterThan(5)
        for (const [lng, lat] of pts) {
          const alt = sunAltitude(ms, lat, lng)
          if (p === 'dhuhr') expect(alt).toBeCloseTo(90 - Math.abs(lat - decl), 1)
          else if (p === 'asr') expect(alt).toBeCloseTo(asrAltitude(lat, decl), 1)
          else expect(alt).toBeCloseTo(PRAYER_ALT[p], 1)
        }
      }
    }
  })

  it('iyun gündönümündə şimal qütbü yaxınında sübh/işa xətti yoxdur (ağ gecələr)', () => {
    expect(lineLngAt('isha', SOLSTICE, 66)).toBeNull()
    expect(lineLngAt('fajr', SOLSTICE, 70)).toBeNull()
    expect(lineLngAt('maghrib', SOLSTICE, 60)).not.toBeNull()
    expect(hourAngle(-18, 89, 23.4)).toBeNull()
  })

  it('Hənəfi əsri (k=2) Şafiidən sonradır — günəş daha alçaqda', () => {
    expect(asrAltitude(40, 10, 2)).toBeLessThan(asrAltitude(40, 10, 1))
    const a1 = lineLngAt('asr', EQUINOX, 40, 1), a2 = lineLngAt('asr', EQUINOX, 40, 2)
    expect(lngDiff(a2, subsolar(EQUINOX)[0])).toBeGreaterThan(lngDiff(a1, subsolar(EQUINOX)[0]))
  })
})

describe('adhanGlobe — prayCalc ilə uyğunluq', () => {
  const CITIES = [
    ['Baku', 40.41, 49.87, 4, { year: 2026, month: 3, day: 20 }],
    ['Jakarta', -6.2, 106.85, 7, { year: 2026, month: 12, day: 22 }],
    ['Istanbul', 41.01, 28.98, 3, { year: 2026, month: 6, day: 21 }],
  ]
  for (const [name, lat, lng, tz, date] of CITIES) {
    it(`${name}: hesablanmış vaxtda xətt şəhərin üzərindən keçir`, () => {
      const t = computeTimes(date, lat, lng, tz, MWL)
      for (const p of GLOBE_PRAYERS) {
        const ms = toMs(date, t[p], tz)
        // 1 dəq = 0.25°; prayCalc dəqiqəyə yuvarlaqlaşdırır, düsturlar bir az fərqlidir
        expect(lngDiff(lineLngAt(p, ms, lat), lng), `${p} ${t[p]}`).toBeLessThan(0.6)
        expect(callingAt(ms, lat, lng), `${p} ${t[p]}`).toBe(p)
      }
      // İki saat sonra həmin şəhərdə azan oxunmur (namaz vaxtları arası ən azı 1 saat deyil — yalnız bu nümunələr üçün)
      expect(callingAt(toMs(date, t.dhuhr, tz) + 100 * 60000, lat, lng)).toBeNull()
    })
  }

  it('qlobusun mərkəzi məğrib xəttinə yaxındır', () => {
    const [cx, cy] = globeCenter(EQUINOX)
    expect(lngDiff(cx, lineLngAt('maghrib', EQUINOX, 0))).toBeLessThan(2)
    expect(cy).toBe(18)
    expect(globeCenter(EQUINOX, 0, 90)[1]).toBe(60)
  })
})
