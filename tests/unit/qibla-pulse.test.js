import { describe, it, expect } from 'vitest'
import { pulseInterval, signedOff, nextAligned, guideGap, toneHz, tonePan, guideVibe, guideCue, shouldAnnounce, ALIGN_DEG } from '../../src/utils/qiblaPulse.js'

describe('qiblə nəbzi', () => {
  it('uzaqda sakit, tuşlananda 0, yaxınlaşdıqca tezləşir', () => {
    expect(pulseInterval(120)).toBeNull()
    expect(pulseInterval(3)).toBe(0)
    expect(pulseInterval(10)).toBeLessThan(pulseInterval(40))
    expect(pulseInterval(40)).toBeLessThan(pulseInterval(85))
    expect(pulseInterval(90)).toBe(1400)
    expect(pulseInterval(NaN)).toBeNull()
  })
})

describe('ekrana baxmadan qiblə — səs, titrəmə, elan', () => {
  it('işarəli sapma: + sağa, − sola, 359°→1° keçidi düzgün', () => {
    expect(signedOff(90, 50)).toBe(40)
    expect(signedOff(50, 90)).toBe(-40)
    expect(signedOff(5, 355)).toBe(10)
    expect(signedOff(355, 5)).toBe(-10)
    expect(signedOff(0, 180)).toBe(180)
    expect(signedOff(10, null)).toBeNull()
  })
  it('±3° tuşlanma, histerezis ilə ±6°-ə qədər qalır', () => {
    expect(nextAligned(false, ALIGN_DEG)).toBe(true)
    expect(nextAligned(false, 4)).toBe(false)
    expect(nextAligned(true, 5.5)).toBe(true)
    expect(nextAligned(true, -7)).toBe(false)
    expect(nextAligned(true, NaN)).toBe(false)
  })
  it('nəbz qibləyə yaxınlaşdıqca tezləşir, tuşlananda 0', () => {
    expect(guideGap(2)).toBe(0)
    expect(guideGap(180)).toBe(1400)
    expect(guideGap(-180)).toBe(1400)
    expect(guideGap(4)).toBeLessThan(200)
    expect(guideGap(10)).toBeLessThan(guideGap(40))
    expect(guideGap(40)).toBeLessThan(guideGap(120))
    expect(guideGap(NaN)).toBeNull()
  })
  it('ton yüksəlir: arxada 220 Hz, qiblədə 880 Hz; tərəf dönüləcək yerdən', () => {
    expect(toneHz(180)).toBe(220)
    expect(toneHz(0)).toBe(880)
    expect(toneHz(90)).toBe(440)
    expect(toneHz(20)).toBeGreaterThan(toneHz(60))
    expect(tonePan(40)).toBeGreaterThan(0)
    expect(tonePan(-40)).toBeLessThan(0)
    expect(tonePan(170)).toBe(0.6)
    expect(tonePan(NaN)).toBe(0)
  })
  it('titrəmə: tuşlananda bir uzun nəbz, qalan hallarda qısa', () => {
    expect(guideVibe(1)).toBeGreaterThan(300)
    expect(guideVibe(50)).toBeLessThan(60)
    expect(guideVibe(NaN)).toBe(0)
  })
  it('elan mətni üçün işarə: 5°-ə yuvarlaqlaşdırma, arxada «dönün»', () => {
    expect(guideCue(-41)).toEqual({ kind: 'left', deg: 40 })
    expect(guideCue(12)).toEqual({ kind: 'right', deg: 10 })
    expect(guideCue(4)).toEqual({ kind: 'right', deg: 5 })
    expect(guideCue(170)).toEqual({ kind: 'behind', deg: 180 })
    expect(guideCue(1, true)).toEqual({ kind: 'aligned', deg: 0 })
    expect(guideCue(null)).toBeNull()
  })
  it('elan seyrəldilir: 2 s-dən bir, 15°-lik pillədə və tuşlananda dərhal', () => {
    const p = { kind: 'left', deg: 40, at: 0 }
    expect(shouldAnnounce(null, { kind: 'left', deg: 40 }, 0)).toBe(true)
    expect(shouldAnnounce(p, { kind: 'left', deg: 40 }, 5000)).toBe(false)        // eyni mətn
    expect(shouldAnnounce(p, { kind: 'left', deg: 35 }, 1000)).toBe(false)        // eyni pillə, 2 s keçməyib
    expect(shouldAnnounce(p, { kind: 'left', deg: 35 }, 2100)).toBe(true)
    expect(shouldAnnounce(p, { kind: 'left', deg: 25 }, 700)).toBe(true)          // 15°-lik pillə dəyişdi
    expect(shouldAnnounce(p, { kind: 'left', deg: 25 }, 300)).toBe(false)         // çox tez
    expect(shouldAnnounce(p, { kind: 'aligned', deg: 0 }, 100)).toBe(true)        // tuşlandı — dərhal
    expect(shouldAnnounce({ kind: 'aligned', deg: 0, at: 0 }, { kind: 'right', deg: 5 }, 50)).toBe(true)
    expect(shouldAnnounce(p, null, 9000)).toBe(false)
  })
})
