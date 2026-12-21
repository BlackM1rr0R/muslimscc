// "Ramazana 30 gün" bildirişi (server/ramadanRoad.js): yalnız istəyən, yalnız son 30 gün, dini mətn yoxdur
import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
import { ramadanRange } from '../../src/utils/ramadanRange.js'
import { roadPlan, shiftDay } from '../../src/utils/ramadanPrep.js'

const require = createRequire(import.meta.url)
const road = require('../../server/ramadanRoad.js')

describe('ramadanRoad', () => {
  it('susmaya görə sönülü; yerli 10:00', () => {
    expect([undefined, null, false, 1, 'true', true].map(road.normRoad)).toEqual([false, false, false, false, false, true])
    expect(road.isDueNow('10:00')).toBe(true)
    expect(road.isDueNow('09:59')).toBe(false)
  })
  it('yalnız 30 … 1 gün qalmış; Ramazanda, bayramda və daha əvvəl — null', () => {
    expect(road.roadForDay('2027-01-08')).toBeNull()                     // 31 gün
    expect(road.roadForDay('2027-01-09')).toMatchObject({ year: 1448, daysLeft: 30 })
    expect(road.roadForDay('2027-02-07')).toMatchObject({ daysLeft: 1, kind: 'moon' })
    for (const d of ['2027-02-08', '2027-02-20', '2027-03-08', '2027-03-09', '2026-12-21', '', null, 'x']) expect(road.roadForDay(d), String(d)).toBeNull()
  })
  it('addım səhifədəki ilə eynidir (növbəti illər daxil)', () => {
    for (const y of [1448, 1449, 1450, 1451, 1452]) {
      const { s } = ramadanRange(y), plan = roadPlan(y)
      for (let n = 1; n <= road.STAGE_DAYS; n++) {
        expect(road.roadForDay(shiftDay(s, -n)), `${y}/${n}`).toEqual({ year: y, daysLeft: n, kind: plan.find((p) => p.n === n).kind })
      }
    }
  })
  it('mesaj: 5 dil, səhifəyə keçid, gündəlik tag; ayə/hədis/dua sitatı yoxdur', () => {
    const r = road.roadForDay('2027-02-03')
    const m = road.buildRoadMessage('en', r, '2027-02-03', { icon: '/i.png' })
    expect(m.notification).toEqual({ title: '5 days until Ramadan', body: 'Today’s step: Learn the iftar dua' })
    expect(m.webpush).toMatchObject({ link: '/en/road-to-ramadan', headers: { TTL: '28800' }, notification: { icon: '/i.png', tag: 'ramadan-road-2027-02-03' } })
    expect(m.data.url).toBe('/en/road-to-ramadan')
    expect(road.buildRoadMessage('az', r, '2027-02-03').data.url).toBe('/road-to-ramadan')
    for (const L of ['az', 'en', 'ru', 'ar', 'tr']) {
      for (let n = 1; n <= 30; n++) {
        const day = shiftDay('2027-02-08', -n)
        const x = road.buildRoadMessage(L, road.roadForDay(day), day)
        expect(x.notification.title && x.notification.body, `${L}/${n}`).toBeTruthy()
        expect(`${x.notification.title} ${x.notification.body}`, `${L}/${n}`).not.toMatch(/undefined|[{}«»“”]|\d+:\d+/)
      }
    }
    expect(road.buildRoadMessage('en', null, '2027-02-03')).toBeNull()
  })
})
