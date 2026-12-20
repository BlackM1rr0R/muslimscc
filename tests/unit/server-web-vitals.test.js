// Server: öz Core Web Vitals cəmlərimiz (server/webVitals.js) — yalnız histogram sayları, ID/IP saxlanmır
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { require, express, listen } from './server-helpers.js'

const { openDb } = require('../../server/db.js')
const W = require('../../server/webVitals.js')

const UA_DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
const UA_BOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'

describe('saf köməkçilər', () => {
  it('bucketOf: sərhəd daxildir, overflow son qutudur, zibil -1', () => {
    expect(W.bucketOf('LCP', 0)).toBe(0)
    expect(W.bucketOf('LCP', 2500)).toBe(W.BOUNDS.LCP.indexOf(2500))
    expect(W.bucketOf('LCP', 2501)).toBe(W.BOUNDS.LCP.indexOf(2500) + 1)
    expect(W.bucketOf('LCP', 50000)).toBe(W.BOUNDS.LCP.length)
    expect(W.bucketOf('CLS', 0.1)).toBe(W.BOUNDS.CLS.indexOf(0.1))
    for (const bad of [-1, NaN, Infinity, '100', null, 1e9]) expect(W.bucketOf('LCP', bad)).toBe(-1)
    expect(W.bucketOf('FID', 10)).toBe(-1)
  })

  it('Google hədləri qutu sərhədləridir (yaxşı / orta / zəif payı dəqiqdir)', () => {
    for (const [k, [g, p]] of Object.entries(W.THRESHOLDS)) {
      expect(W.BOUNDS[k]).toContain(g)
      expect(W.BOUNDS[k]).toContain(p)
    }
  })

  it('summarize: persentil qutunun yuxarı sərhədi, pay sayları', () => {
    const i = (v) => W.bucketOf('INP', v)
    const s = W.summarize('INP', { [i(80)]: 6, [i(180)]: 2, [i(450)]: 1, [i(900)]: 1 })
    expect(s.n).toBe(10)
    expect(s.p50).toBe(100)
    expect(s.p75).toBe(200)
    expect(s.p95).toBe(1000)
    expect([s.good, s.ni, s.poor]).toEqual([8, 1, 1])
    expect(W.summarize('LCP', {}).p75).toBeNull()
  })

  it('parseBeacon: qrup və ölçülər yoxlanılır; admin, ID, artıq sahə atılır', () => {
    expect(W.parseBeacon('{"g":"quran:d","m":{"LCP":1800,"CLS":0.02,"INP":120,"x":1},"id":"abc"}'))
      .toEqual({ grp: 'quran:d', values: { LCP: 1800, CLS: 0.02, INP: 120 } })
    expect(W.parseBeacon({ g: 'home', m: { LCP: -5, CLS: 0.01 } })).toEqual({ grp: 'home', values: { CLS: 0.01 } })
    for (const bad of ['x', '[]', { g: 'admin', m: { LCP: 1 } }, { g: '/quran', m: { LCP: 1 } }, { g: 'Quran Page', m: { LCP: 1 } },
      { g: 'home', m: { LCP: 'x' } }, { g: 'home' }, { g: 'a'.repeat(60), m: { LCP: 1 } }]) {
      expect(W.parseBeacon(bad)).toBeNull()
    }
  })
})

describe('record + stats', () => {
  let db, wv, t
  beforeEach(() => {
    db = openDb(':memory:')
    t = Date.parse('2026-12-20T10:00:00Z')
    wv = W.createWebVitals({ db, now: () => t, maxGroupsPerDay: 3 })
  })

  it('qrup × cihaz cəmləri, cəmi; bazada yalnız qutu sayları var', () => {
    wv.record({ grp: 'quran', values: { LCP: 1200, CLS: 0.01, INP: 90 }, ua: UA_IPHONE })
    wv.record({ grp: 'quran', values: { LCP: 4800, INP: 600 }, ua: UA_IPHONE })
    wv.record({ grp: 'quran', values: { LCP: 900 }, ua: UA_DESKTOP })
    const s = wv.stats({ days: 7 })
    expect(s.to).toBe('2026-12-20')
    expect(s.from).toBe('2026-12-14')
    const mob = s.groups.find((g) => g.grp === 'quran' && g.device === 'mobile')
    expect(mob.n).toBe(2)
    expect(mob.LCP).toMatchObject({ n: 2, good: 1, ni: 0, poor: 1 })
    expect(mob.INP).toMatchObject({ n: 2, good: 1, poor: 1 })
    expect(mob.CLS.n).toBe(1)
    expect(s.total.LCP.n).toBe(3)
    const cols = db.raw.prepare('PRAGMA table_info(web_vitals_daily)').all().map((c) => c.name)
    expect(cols).toEqual(['day', 'grp', 'device', 'metric', 'bucket', 'count'])
  })

  it('gündə qrup həddi aşılanda — "(other)"; köhnə günlər silinir', () => {
    for (const g of ['a', 'b', 'c', 'd', 'e']) wv.record({ grp: g, values: { LCP: 1000 }, ua: UA_DESKTOP })
    const names = wv.stats({ days: 7 }).groups.map((g) => g.grp).sort()
    expect(names).toEqual(['(other)', 'a', 'b', 'c'])
    t += 120 * 86400e3
    wv.record({ grp: 'home', values: { LCP: 1000 }, ua: UA_DESKTOP })
    expect(db.raw.prepare("SELECT COUNT(*) AS n FROM web_vitals_daily WHERE day < '2027-01-01'").get().n).toBe(0)
  })
})

describe('HTTP: POST /api/v, GET /api/admin/vitals', () => {
  let srv, db, wv
  const ADMIN = { 'x-test-admin': '1' }
  beforeAll(async () => {
    db = openDb(':memory:')
    wv = W.createWebVitals({ db, rateMax: 8, allowedOrigins: ['https://muslims.cc'] })
    const requireAdmin = (req, res, next) => (req.headers['x-test-admin'] ? next() : res.status(401).json({ error: 'Unauthorized' }))
    const app = express()
    app.post('/api/v', wv.handleCollect)
    app.get('/api/admin/vitals', requireAdmin, wv.handleStats)
    srv = await listen(app)
  })
  afterAll(() => srv.close())

  const beacon = (body, headers = {}) => fetch(srv.url + '/api/v', {
    method: 'POST',
    headers: { 'content-type': 'text/plain;charset=UTF-8', 'user-agent': UA_IPHONE, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
  const stats = async () => (await fetch(`${srv.url}/api/admin/vitals?days=7`, { headers: ADMIN })).json()

  it('mayak → 204, kuki yoxdur, sayılır', async () => {
    const r = await beacon({ g: 'prayer', m: { LCP: 2100, CLS: 0.03, INP: 140 } })
    expect(r.status).toBe(204)
    expect(r.headers.get('set-cookie')).toBeNull()
    const s = await stats()
    expect(s.total.LCP.n).toBe(1)
    expect(s.groups[0]).toMatchObject({ grp: 'prayer', device: 'mobile', n: 1 })
  })

  it('DNT, GPC, bot, yad Origin, yararsız gövdə → 204, sayılmır; böyük gövdə → 413', async () => {
    const before = (await stats()).total.LCP.n
    expect((await beacon({ g: 'home', m: { LCP: 1 } }, { dnt: '1' })).status).toBe(204)
    expect((await beacon({ g: 'home', m: { LCP: 1 } }, { 'sec-gpc': '1' })).status).toBe(204)
    expect((await beacon({ g: 'home', m: { LCP: 1 } }, { 'user-agent': UA_BOT })).status).toBe(204)
    expect((await beacon({ g: 'home', m: { LCP: 1 } }, { origin: 'https://evil.example' })).status).toBe(204)
    expect((await beacon('not json')).status).toBe(204)
    expect((await beacon('x'.repeat(2000))).status).toBe(413)
    expect((await stats()).total.LCP.n).toBe(before)
  })

  it('IP başına dəqiqəlik limit → 429', async () => {
    let last = 0
    for (let i = 0; i < 12; i++) last = (await beacon({ g: 'home', m: { CLS: 0 } })).status
    expect(last).toBe(429)
  })

  it('statistika yalnız admin üçün; days yalnız 7/28/90', async () => {
    expect((await fetch(srv.url + '/api/admin/vitals')).status).toBe(401)
    const s = await (await fetch(`${srv.url}/api/admin/vitals?days=3650`, { headers: ADMIN })).json()
    expect(s.days).toBe(28)
    expect(s.thresholds.LCP).toEqual([2500, 4000])
  })
})
