// «Günəşi sürüşdür» (utils/sunDrag) + səma önizləməsi (utils/livingSky → previewSky)
import { describe, it, expect, afterEach, vi } from 'vitest'
import { sunRange, xToMin, minToX, clampStep, windowAt, hm, SUN_STEP } from '../../src/utils/sunDrag.js'
import { previewSky, endSkyPreview } from '../../src/utils/livingSky.js'

const T = { fajr: '05:10', sunrise: '06:45', dhuhr: '12:20', asr: '15:40', maghrib: '17:55', isha: '19:25' }
const at = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }

describe('sunDrag', () => {
  const r = sunRange(T)
  it('aralıq: sübhdən əvvəl → işadan sonra, addıma uyğun', () => {
    expect(r.start).toBe(at('04:40'))
    expect((r.end - r.start) % SUN_STEP).toBe(0)
    expect(r.end).toBeGreaterThan(r.m.isha)
  })
  it('qövs: 8 % — günəş çıxır, 92 % — məğrib; kənarlar sıxılır; tərsi eynidir', () => {
    expect(xToMin(8, r)).toBe(at('06:45'))
    expect(xToMin(92, r)).toBe(at('17:55'))
    expect(xToMin(-20, r)).toBe(r.start)
    expect(xToMin(140, r)).toBe(r.end)
    for (const x of [1, 5, 20, 50, 80, 95]) expect(minToX(xToMin(x, r), r)).toBeCloseTo(x, 0)
  })
  it('an hansı vaxta düşür', () => {
    const w = (s) => windowAt(at(s), r)
    expect([w('04:50'), w('05:10'), w('06:45'), w('12:19'), w('12:20'), w('15:40'), w('17:55'), w('19:25')])
      .toEqual(['night', 'fajr', 'sunrise', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'])
  })
  it('sürüşdürgəcin dəyəri aralıqdadır', () => {
    expect(clampStep(at('02:00'), r)).toBe(r.start)
    expect(clampStep(at('23:50'), r)).toBe(r.end)
    expect((clampStep(at('14:03'), r) - r.start) % SUN_STEP).toBe(0)
    expect(hm(at('07:05'))).toBe('07:05')
  })
  it('vaxtlar yoxdursa və ya artan sırada deyilsə — önizləmə yoxdur', () => {
    expect(sunRange({})).toBeNull()
    expect(sunRange({ ...T, isha: '00:40' })).toBeNull()
  })
})

describe('previewSky', () => {
  const el = () => {
    const css = {}, attr = {}
    return {
      css, attr,
      style: { setProperty: (k, v) => { css[k] = v }, getPropertyValue: (k) => css[k] || '', removeProperty: (k) => { delete css[k] } },
      setAttribute: (k, v) => { attr[k] = v }, getAttribute: (k) => attr[k] ?? null, removeAttribute: (k) => { delete attr[k] },
    }
  }
  afterEach(() => { endSkyPreview(); vi.unstubAllGlobals() })
  it('mövqe yalnız verilən elementə, faza və rəng <html>-ə; bitəndə hər şey silinir', () => {
    const root = el(), hero = el()
    root.attr['data-sky'] = 'day'
    root.attr['data-theme'] = 'dark'
    vi.stubGlobal('document', { documentElement: root })
    previewSky(at('12:20'), T, [hero, null])
    expect(hero.css['--sky-y']).toMatch(/%$/)
    expect(root.css['--sky-x']).toBeUndefined()
    expect(root.attr['data-sky-real']).toBe('day')
    expect(root.css['--sky-c']).toBeUndefined()      // faza dəyişməyib — sənədə yazı yoxdur
    previewSky(at('18:10'), T, [hero])
    expect(root.attr['data-sky']).toBe('maghrib')
    expect(root.css['--sky-c']).toBeTruthy()
    expect(root.attr['data-theme']).toBe('dark')
    endSkyPreview()
    expect(hero.css).toEqual({})
    expect(root.attr['data-sky-real']).toBeUndefined()
  })
})
