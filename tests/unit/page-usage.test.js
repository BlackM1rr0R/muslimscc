// Səhifələrin istifadəsi: server cəmləri (server/analytics.js → pagesUsage) + bütün marşrutlarla birləşmə (src/utils/pageUsage.js)
import { describe, it, expect, beforeEach } from 'vitest'
import { require } from './server-helpers.js'
import { buildUsage, usageRows, NEW_DAYS } from '../../src/utils/pageUsage.js'
import { PAGES } from '../../src/seo/routes.js'
import { PAGE_DATES } from '../../src/data/pageDates.js'

const { openDb } = require('../../server/db.js')
const A = require('../../server/analytics.js')

describe('server: pagesUsage', () => {
  let db, a, t
  const view = (path, ip = '1.1.1.1') => a.record({ ip, ua: 'test-agent', path, lang: 'az' })
  beforeEach(() => {
    db = openDb(':memory:')
    t = Date.parse('2026-10-01T10:00:00Z')
    a = A.createAnalytics({ db, now: () => t })
  })
  const nextDay = (n = 1) => { t += n * 86400e3 }

  it('detal ünvanları bölməyə yığılır, hesab alt səhifələri yox; bu gün sayılmır', () => {
    for (const p of ['/quran', '/quran/2-al-baqara', '/quran/3-ali-imran', '/account/verify', '/u/ali']) view(p)
    nextDay()
    view('/zakat')
    const r = a.pagesUsage({ days: 90 })
    expect(r.to).toBe('2026-10-01')
    expect(Object.fromEntries(r.items.map((x) => [x.key, x.views]))).toEqual({ '/quran': 1, '/quran/*': 2, '/account/verify': 1, '/u/*': 1 })
    expect(JSON.stringify(r)).not.toContain('ali')   // ləqəb / id cavaba düşmür
  })

  it('son 28 gün və ondan əvvəlki 28 gün; çıxarılmış və statistikadan əvvəlki günlər sayılmır', () => {
    for (let d = 0; d < 60; d++) { view('/quran'); if (d < 32) view('/zakat'); nextDay() }
    A.excludeDay(db, '2026-10-02')
    const r = a.pagesUsage({ days: 90 })
    expect(r.dataFrom).toBe('2026-10-01')
    expect(r.counted).toEqual({ total: 59, recent: 28, prev: 28 })
    const by = Object.fromEntries(r.items.map((x) => [x.key, x]))
    expect(by['/quran']).toMatchObject({ views: 59, recent: 28, prev: 28 })
    expect(by['/zakat']).toMatchObject({ views: 31, recent: 0, prev: 28, last: '2026-11-01' })
  })

  it('giriş: ziyarətçinin günün ilk səhifəsi; yalnız cəm saxlanılır', () => {
    view('/quran')            // ilk gün natamamdır — hesaba qatılmır
    nextDay()
    view('/zakat'); view('/quran'); view('/zakat')
    view('/quran', '2.2.2.2')
    nextDay()
    const r = a.pagesUsage({ days: 90 })
    expect(r.entriesFrom).toBe('2026-10-02')
    const by = Object.fromEntries(r.items.map((x) => [x.key, x]))
    expect(by['/zakat']).toMatchObject({ entries: 1, entryBase: 1 })
    expect(by['/quran']).toMatchObject({ entries: 1, entryBase: 2 })
    expect(db.raw.prepare('PRAGMA table_info(analytics_entries)').all().map((c) => c.name)).toEqual(['day', 'path', 'count'])
  })

  it('boş baza', () => {
    expect(a.pagesUsage()).toMatchObject({ dataFrom: null, entriesFrom: null, counted: { total: 0, recent: 0, prev: 0 }, items: [] })
  })
})

describe('klient: buildUsage', () => {
  const pages = [{ key: 'home', path: '' }, { key: 'quran', path: 'quran' }, { key: 'zakat', path: 'zakat' }, { key: 'units', path: 'sharia-units' },
    { key: 'fresh', path: 'fresh' }, { key: 'unknown', path: 'unknown' }, { key: 'admin', path: 'account/panel', noindex: true }]
  const dates = { home: '2026-01-01', quran: '2026-01-01', zakat: '2026-01-01', units: '2026-11-01', fresh: '2026-12-10', admin: '2026-01-01' }
  const item = (key, views, o = {}) => ({ key, views, visitors: views, recent: 0, prev: 0, last: '2026-12-20', entries: 0, entryBase: 0, ...o })
  const res = (items, counted = { total: 90, recent: 28, prev: 28 }) => ({ to: '2026-12-20', counted, items })

  it('sıfır baxışlı, yeni və tarixi naməlum səhifələr ayrılır; admin yoxdur', () => {
    const u = buildUsage(res([item('/quran', 90), item('/quran/*', 90), item('/', 9), item('/fresh', 1)]), pages, dates)
    const st = Object.fromEntries(u.rows.map((r) => [r.key, r.status]))
    expect(st).toEqual({ home: 'ok', quran: 'ok', zakat: 'never', units: 'never', fresh: 'new', unknown: 'new' })
    expect(u.rows.find((r) => r.key === 'quran')).toMatchObject({ views: 180, detail: 90, perDay: 2 })
    expect(usageRows(u.rows, 'least').map((r) => r.key)).toEqual(['home', 'quran'])
    expect(usageRows(u.rows, 'never').map((r) => r.key)).toEqual(['zakat', 'units'])
    expect(usageRows(u.rows, 'new').map((r) => r.key)).toEqual(['fresh', 'unknown'])
    expect(usageRows(u.rows, 'most')[0].key).toBe('quran')
  })

  it('gündəlik orta səhifənin yaşına görədir', () => {
    const u = buildUsage(res([item('/sharia-units', 50), item('/zakat', 50)]), pages, dates)
    const by = Object.fromEntries(u.rows.map((r) => [r.key, r]))
    expect(by.units.age).toBe(50)
    expect(by.units.perDay).toBe(1)
    expect(by.zakat.perDay).toBeCloseTo(50 / 90)
  })

  it('dəyişmə: kifayət qədər məlumat olanda; −40%-dən çox → azalan', () => {
    const one = (o, counted) => buildUsage(res([item('/zakat', 100, o)], counted), pages, dates).rows.find((r) => r.key === 'zakat')
    expect(one({ recent: 20, prev: 80 })).toMatchObject({ change: -0.75, status: 'falling' })
    expect(one({ recent: 70, prev: 80 }).status).toBe('ok')
    expect(one({ recent: 2, prev: 8 }).change).toBeNull()
    expect(one({ recent: 20, prev: 80 }, { total: 35, recent: 28, prev: 7 }).change).toBeNull()
    // çıxarılmış günlər: orta sayılan günlərə görədir
    expect(one({ recent: 40, prev: 80 }, { total: 76, recent: 14, prev: 28 }).change).toBeCloseTo(0)
  })

  it('giriş payı ən azı 20 ziyarətçidə; az gün — enough: false', () => {
    const row = (o) => buildUsage(res([item('/zakat', 100, o)]), pages, dates).rows.find((r) => r.key === 'zakat')
    expect(row({ entries: 10, entryBase: 40 }).entryShare).toBe(0.25)
    expect(row({ entries: 5, entryBase: 10 }).entryShare).toBeNull()
    expect(buildUsage(res([], { total: 10, recent: 10, prev: 0 }), pages, dates).enough).toBe(false)
  })

  it('real reyestr: hər tarix düzgün formatdadır və mövcud marşrutundur', () => {
    const keys = new Set(PAGES.map((p) => p.key))
    for (const [k, d] of Object.entries(PAGE_DATES)) {
      expect(keys.has(k), k).toBe(true)
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
    expect(NEW_DAYS).toBe(30)
  })
})
