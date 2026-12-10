// utils/badges — nişanların hesablanması, ilk açılışda səssiz qeyd, grantBadge
import { describe, it, expect, beforeEach, vi } from 'vitest'

function memStorage() {
  const m = new Map()
  return {
    get length() { return m.size },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)) },
    removeItem: (k) => { m.delete(k) },
    clear: () => m.clear(),
  }
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

let events
beforeEach(() => {
  events = []
  vi.stubGlobal('localStorage', memStorage())
  vi.stubGlobal('window', { dispatchEvent: (e) => { events.push(e.detail) } })
  vi.stubGlobal('CustomEvent', class { constructor(type, o) { this.type = type; this.detail = o?.detail } })
})

const { badgeList, syncBadges, grantBadge, loadEarned, BADGE_KEY, BADGE_IDS } = await import('../../src/utils/badges.js')

describe('badges', () => {
  it('boş cihazda heç bir nişan qazanılmayıb, irəliləyiş 0', () => {
    const list = badgeList()
    expect(list).toHaveLength(BADGE_IDS.length)
    expect(list.every(b => !b.done && b.value === 0)).toBe(true)
  })

  it('ilk sync köhnə nailiyyətləri səssiz yazır, sonrakı yeni nişanı elan edir', () => {
    localStorage.setItem('daily_tracker', JSON.stringify({ [today()]: { fajr: true } }))
    expect(syncBadges()).toEqual([])
    expect(events).toHaveLength(0)
    expect(loadEarned().first_prayer).toBe(today())

    localStorage.setItem('quran_khatm_plan', JSON.stringify({ days: 30, start: today(), done: 604, log: [] }))
    const fresh = syncBadges()
    expect(fresh.map(b => b.id)).toEqual(['khatm'])
    expect(events[0][0].id).toBe('khatm')
    // təkrar — artıq qazanılıb
    expect(syncBadges()).toEqual([])
  })

  it('qazanılan nişan məlumat silinsə də qalır', () => {
    localStorage.setItem(BADGE_KEY, JSON.stringify({ khatm: '2026-01-02' }))
    const k = badgeList().find(b => b.id === 'khatm')
    expect(k.done).toBe(true)
    expect(k.at).toBe('2026-01-02')
    expect(k.value).toBe(k.goal)
  })

  it('azkar: səhər və axşam eyni gün', () => {
    localStorage.setItem(BADGE_KEY, '{}')
    localStorage.setItem('adhkar_done_v1', JSON.stringify({ morning: today(), evening: today() }))
    const ids = syncBadges().map(b => b.id)
    expect(ids).toContain('adhkar')
    expect(ids).toContain('adhkar_both')
  })

  // qa-a.spec «/quran: pozuq localStorage»: BadgeToast boş vaxtda syncBadges çağırır —
  // quran_stats.dates massiv deyilsə "number 5 is not iterable" (Uncaught in promise)
  it('pozuq yaddaş (dates rəqəm/obyekt/sətir, kahf/plan/life/adhkar pozuq) çökdürmür', () => {
    const bad = [
      ['quran_stats', '{"dates":5}'], ['quran_stats', '{"dates":{"a":1}}'], ['quran_stats', '{"dates":"2026-01-01"}'],
      ['quran_stats', '5'], ['quran_stats', 'null'], ['kahf_fridays_v1', '{"a":1}'], ['quran_khatm_plan', '"x"'],
      ['quran_life_v1', '[1]'], ['adhkar_done_v1', '7'], ['quiz_scores', '5'], [BADGE_KEY, '[5]'],
    ]
    for (const [k, v] of bad) {
      localStorage.clear()
      localStorage.setItem(k, v)
      expect(() => syncBadges(), `${k}=${v}`).not.toThrow()
      expect(() => badgeList(), `${k}=${v}`).not.toThrow()
    }
  })

  it('grantBadge yalnız tanınan nişan və bir dəfə', () => {
    localStorage.setItem(BADGE_KEY, '{}')
    grantBadge('nope')
    expect(loadEarned()).toEqual({})
    grantBadge('group_khatm')
    grantBadge('group_khatm')
    expect(Object.keys(loadEarned())).toEqual(['group_khatm'])
    expect(events).toHaveLength(1)
  })
})

describe('mövsümi nişanlar', async () => {
  const { hijriToGregorian, gKey } = await import('../../src/utils/hijri.js')
  it('Ramazanda 20 gün Quran, cümə Kəhfi', () => {
    localStorage.setItem(BADGE_KEY, '{}')
    const dates = Array.from({ length: 20 }, (_, i) => gKey(hijriToGregorian({ year: 1447, month: 9, day: i + 1 })))
    localStorage.setItem('quran_stats', JSON.stringify({ reads: {}, sessions: 20, dates }))
    localStorage.setItem('kahf_fridays_v1', JSON.stringify(['2026-11-06']))
    const ids = syncBadges().map(b => b.id)
    expect(ids).toContain('ramadan_quran')
    expect(ids).toContain('kahf')
    expect(ids).not.toContain('kahf_4')
  })
  it('Zülhiccənin 10 günü — hamısı 5/5', () => {
    localStorage.setItem(BADGE_KEY, '{}')
    const tr = {}
    for (let d = 1; d <= 10; d++) tr[gKey(hijriToGregorian({ year: 1447, month: 12, day: d }))] = { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true }
    localStorage.setItem('daily_tracker', JSON.stringify(tr))
    const b = badgeList().find(x => x.id === 'dhul_hijja')
    expect(b.done).toBe(true)
  })
})
