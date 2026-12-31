// Məscid təklifi — klient köməkçiləri (src/utils/mosqueSuggest.js): nəticəyə qoşma, Overpass sorğusuna mətn yeridilməsi, mətnlər
import { describe, it, expect } from 'vitest'
import { require } from './server-helpers.js'
import { mergeSuggested, overpassText, streetQuery, streetResults, nearMosqueQuery, SAME_M } from '../../src/utils/mosqueSuggest.js'
import { MS } from '../../src/components/mosque/suggestText.js'
import { BM } from '../../src/components/boards/boardsText.js'

const { REJECT_REASONS, DUP_M } = require('../../server/mosqueSuggest.js')
const at = { lat: 40.4, lon: 49.85 }

describe('mergeSuggested', () => {
  const osm = [{ id: 'w1', lat: 40.41, lon: 49.85, distance: 1.11 }]
  const s = (id, lat, lng = 49.85) => ({ id, name: `M${id}`, lat, lng, address: '', notes: '' })
  it('10 km içindəkilər məsafə ilə sıralanır; uzaqdakı, təkrar və xarab sətir atılır', () => {
    const r = mergeSuggested(osm, [s(1, 40.405), s(2, 40.4102), s(3, 41), { id: 4 }, null], at.lat, at.lon)
    expect(r.map((x) => x.id)).toEqual(['s1', 'w1'])
    expect(r[0]).toMatchObject({ suggested: true, name: 'M1' })
  })
  it('təklif yoxdursa eyni siyahı qaytarılır', () => {
    expect(mergeSuggested(osm, [], at.lat, at.lon)).toBe(osm)
    expect(mergeSuggested(osm, undefined, at.lat, at.lon)).toBe(osm)
  })
})

describe('Overpass sorğuları', () => {
  it('istifadəçi mətni sorğunun quruluşunu dəyişə bilmir', () => {
    expect(overpassText('Nizami küçəsi')).toBe('Nizami küçəsi')
    expect(overpassText('a"];node(1);out;\\["')).not.toMatch(/["\\;()[\]]/)
    const q = streetQuery('x"y\\z küçə', 40, 50)
    expect((q.match(/"/g) || []).length).toBe(6)
    expect(streetQuery('""', 40, 50)).toBe('')
    expect(nearMosqueQuery(40, 50)).toContain(`around:${SAME_M},40.00000,50.00000`)
  })
  it('küçə hissələri bir adda birləşir', () => {
    const el = (id, name) => ({ type: 'way', id, tags: { name }, center: { lat: 1, lon: 2 } })
    expect(streetResults({ elements: [el(1, 'A'), el(2, 'A'), el(3, 'B'), { id: 4 }] }).map((x) => x.id)).toEqual(['w1', 'w3'])
    expect(streetResults(null)).toEqual([])
  })
})

describe('server ilə uyğunluq', () => {
  it('məsafə, rədd səbəbləri və admin tabı 5 dildə', () => {
    expect(SAME_M).toBe(DUP_M)
    for (const l of ['az', 'en', 'ru', 'tr', 'ar']) {
      for (const r of REJECT_REASONS) expect(MS[l].reasons[r], `${l} ${r}`).toBeTruthy()
      expect(BM[l].tabs.mosques && BM[l].near).toBeTruthy()
      for (const k of ['links_not_allowed', 'personal_info', 'duplicate', 'daily_limit', 'too_many', 'bad_location', 'bad_request']) expect(MS[l].err[k], `${l} ${k}`).toBeTruthy()
    }
  })
})
