// B «Günəş yolu relsi» (utils/sunRail): aktiv dayanacaq, günəşin irəliləyişi, gizli fazalar, slot → faza
import { describe, it, expect } from 'vitest'
import { sunProgress, fillStops, slotAnchors } from '../../src/utils/sunRail.js'
import { SUN_STOPS, HOME_SECTIONS } from '../../src/utils/homeLayout.js'

describe('sunProgress', () => {
  const tops = [0, 100, 200, 300, 400, 500] // xətt = 0..500 arası
  it('hero xətdən aşağıdadırsa — Sübh, 0', () => {
    expect(sunProgress(tops.map(t => t + 50), 10)).toEqual({ idx: 0, p: 0 })
  })
  it('bölmə xətti keçəndə günəş düz həmin nöqtədədir', () => {
    for (let k = 0; k < 6; k++) {
      const r = sunProgress(tops, tops[k])
      expect(r.idx).toBe(k)
      expect(r.p).toBeCloseTo(k / 5, 6)
    }
  })
  it('iki dayanacaq arasında — xətti', () => {
    const r = sunProgress(tops, 250)
    expect(r.idx).toBe(2)
    expect(r.p).toBeCloseTo(2.5 / 5, 6)
  })
  it('sonuncudan sonra — İşa, 1', () => {
    expect(sunProgress(tops, 9999)).toEqual({ idx: 5, p: 1 })
  })
  it('qeyri-bərabər məsafələr — nöqtələr yenə bərabər addımlıdır', () => {
    const t = [0, 40, 900, 1000, 3000, 3100]
    expect(sunProgress(t, 470).p).toBeCloseTo((1 + 0.5) / 5, 6)
    expect(sunProgress(t, 2000).p).toBeCloseTo((3 + 0.5) / 5, 6)
  })
  it('üst-üstə düşən dayanacaqlar (gizli faza) — sıfıra bölmə yoxdur', () => {
    const r = sunProgress([0, 100, 100, 300, 400, 500], 100)
    expect(r.idx).toBe(2)
    expect(Number.isFinite(r.p)).toBe(true)
  })
})

describe('fillStops', () => {
  it('çatışmayan dayanacaq növbətinin, sonuncular əvvəlkinin yerini alır', () => {
    expect(fillStops([0, NaN, 200, NaN, NaN])).toEqual([0, 200, 200, 200, 200])
  })
})

describe('slotAnchors', () => {
  it('susmaya görə sıra: hər faza ən azı bir bölmə, sıra artan', () => {
    const r = slotAnchors(HOME_SECTIONS, SUN_STOPS)
    const anchors = r.filter(x => x.anchor).map(x => x.anchor)
    expect(anchors).toEqual(['hs-sunrise', 'hs-dhuhr', 'hs-asr', 'hs-maghrib', 'hs-isha'])
    expect(r[0]).toEqual({ id: 'tawheed', anchor: 'hs-sunrise' })
    expect(r.at(-1).anchor).toBeUndefined()
  })
  it('şəxsi sıra — fazalar yenə artan qaydada (adla yox, yerlə bağlıdır)', () => {
    const ids = [...HOME_SECTIONS].reverse()
    const anchors = slotAnchors(ids, SUN_STOPS).filter(x => x.anchor)
    expect(anchors[0].id).toBe(ids[0])
    expect(anchors.map(x => x.anchor)).toEqual(['hs-sunrise', 'hs-dhuhr', 'hs-asr', 'hs-maghrib', 'hs-isha'])
  })
  it('az bölmə — fazalar atlanır, id təkrarlanmır', () => {
    const r = slotAnchors(['a', 'b'], SUN_STOPS)
    expect(r.map(x => x.anchor)).toEqual(['hs-sunrise', 'hs-asr'])
    expect(slotAnchors([], SUN_STOPS)).toEqual([])
  })
})
