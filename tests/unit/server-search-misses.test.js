// Server: axtarışda tapılmayan sözlər (server/searchMisses.js) — yalnız gün × dil × sorğu cəmləri, hədd, təmizləmə
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { require, express, listen } from './server-helpers.js'

const { openDb } = require('../../server/db.js')
const S = require('../../server/searchMisses.js')

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'

describe('cleanQuery — etibarsız mətn', () => {
  it('normallaşdırır; HTML və idarə simvolları düşmür', () => {
    expect(S.cleanQuery('  Təhəccüd   Namazı! ')).toBe('təhəccüd namazı')
    expect(S.cleanQuery('<img src=x onerror=alert>')).toBe('img src x onerror alert')
    expect(S.cleanQuery('a\u0000b\u202ecd')).toBe('a b cd')
    expect(S.cleanQuery('صلاة الضحى')).toBe('صلاة الضحى')
    expect(S.cleanQuery('礼拜')).toBe('礼拜')
  })
  it('şəxsi ola bilən və yararsız sorğu bütöv atılır', () => {
    for (const bad of ['ali@example.com', 'ali example gmail', 'www.sayt', 'https://x', 'sayt.az', 'ali.memmedov', '050 123 45 67', '٠٥٠١٢٣٤٥٦٧',
      '12.05.1990', 'AZE12345', '5fgh12k', 'x'.repeat(49), 'bir iki üç dörd beş altı yeddi', 'ab', '1234', '', null, 42, {}]) {
      expect(S.cleanQuery(bad), String(bad)).toBeNull()
    }
  })
  it('adi sorğular qalır (surə/hədis nömrəsi, s.a.v)', () => {
    expect(S.cleanQuery('buxari 1234')).toBe('buxari 1234')
    expect(S.cleanQuery('kəhf 2:255')).toBe('kəhf 2 255')
    expect(S.cleanQuery('peyğəmbər s.a.v')).toBe('peyğəmbər s a v')
  })
  it('parseBeacon: yalnız tanınan dil', () => {
    expect(S.parseBeacon('{"q":"nafilə","l":"az","ip":"1.1.1.1"}')).toEqual({ lang: 'az', q: 'nafilə' })
    for (const bad of ['x', '[]', { q: 'nafilə' }, { q: 'nafilə', l: 'xx' }, { q: ['a'], l: 'az' }]) expect(S.parseBeacon(bad)).toBeNull()
  })
})

describe('record + stats', () => {
  let db, sm, t
  const rows = () => db.raw.prepare('SELECT day, lang, q, count FROM search_misses_daily ORDER BY day, q').all()
  beforeEach(() => {
    db = openDb(':memory:')
    t = Date.parse('2026-12-20T10:00:00Z')
    sm = S.createSearchMisses({ db, now: () => t, minShow: 3 })
  })
  const hit = (q, n, lang = 'az', net = 1) => { for (let i = 0; i < n; i++) sm.record({ ip: `10.0.${net}.${i}`, lang, q }) }

  it('bazada yalnız gün, dil, sorğu, say var; eyni şəbəkə gündə bir dəfə sayılır', () => {
    expect(sm.record({ ip: '1.1.1.1', lang: 'az', q: 'nafilə' })).toBe(true)
    expect(sm.record({ ip: '1.1.1.1', lang: 'az', q: 'nafilə' })).toBe(false)
    expect(sm.record({ ip: '2001:db8:1:2::1', lang: 'az', q: 'nafilə' })).toBe(true)
    expect(sm.record({ ip: '2001:db8:1:2::9', lang: 'az', q: 'nafilə' })).toBe(false)   // eyni /64
    expect(rows()).toEqual([{ day: '2026-12-20', lang: 'az', q: 'nafilə', count: 2 }])
    expect(db.raw.prepare('PRAGMA table_info(search_misses_daily)').all().map((c) => c.name)).toEqual(['day', 'lang', 'q', 'count'])
  })

  it('həddən az sorğu admin cavabında yoxdur — yalnız gizli say; dil süzgəci', () => {
    hit('nafilə', 2); hit('istixarə', 4); hit('tahajjud', 3, 'en')
    const s = sm.stats({ days: 28 })
    expect(s.items.map((x) => [x.lang, x.q, x.count])).toEqual([['az', 'istixarə', 4], ['en', 'tahajjud', 3]])
    expect(s.hidden).toBe(1)
    expect(JSON.stringify(s)).not.toContain('nafilə')
    expect(s.languages).toEqual([{ lang: 'az', queries: 1, count: 4 }, { lang: 'en', queries: 1, count: 3 }])
    expect(sm.stats({ days: 28, lang: 'en' }).items.map((x) => x.q)).toEqual(['tahajjud'])
    expect(sm.stats({ days: 28, lang: 'en' }).hidden).toBe(0)
  })

  it('bir şəbəkə hər gün təkrar axtarsa da söz görünmür və 7 gündən sonra silinir', () => {
    for (let d = 0; d < 5; d++) { sm.record({ ip: '1.1.1.1', lang: 'az', q: 'ad soyad' }); t += 86400e3 }
    const s = sm.stats({ days: 28 })
    expect(s.items).toEqual([])
    expect(s.languages).toEqual([])
    expect(s.hidden).toBe(1)
    t += 7 * 86400e3
    sm.prune()
    expect(rows()).toEqual([])
  })

  it('həddi keçməyən sətir 7 gündən sonra, qalanı 90 gündən sonra silinir (trafik olmasa da)', () => {
    hit('nafilə', 2); hit('istixarə', 4)
    t += 6 * 86400e3
    sm.prune()
    expect(rows()).toHaveLength(2)
    t += 86400e3
    sm.stats({})
    expect(rows().map((r) => r.q)).toEqual(['istixarə'])
    t += 90 * 86400e3
    sm.stats({})
    expect(rows()).toEqual([])
  })

  it('sətir həddləri: gündə yeni sorğu, bir şəbəkədən sorğu, cəmi sətir', () => {
    sm = S.createSearchMisses({ db, now: () => t, maxNewPerDay: 3, maxPerVisitorDay: 2 })
    expect(['aaa', 'bbb', 'ccc'].map((q) => sm.record({ ip: '1.1.1.1', lang: 'az', q }))).toEqual([true, true, false])
    expect(['ccc', 'ddd'].map((q) => sm.record({ ip: '2.2.2.2', lang: 'az', q }))).toEqual([true, false])
    expect(sm.record({ ip: '3.3.3.3', lang: 'az', q: 'aaa' })).toBe(true)   // mövcud sətir artır
    sm = S.createSearchMisses({ db, now: () => t, maxRows: 3 })
    expect(sm.record({ ip: '4.4.4.4', lang: 'az', q: 'eee' })).toBe(false)
  })
})

describe('HTTP: POST /api/q, GET /api/admin/search-misses', () => {
  let srv, db
  const ADMIN = { 'x-test-admin': '1' }
  beforeAll(async () => {
    db = openDb(':memory:')
    const sm = S.createSearchMisses({ db, minShow: 1, rateMax: 14, allowedOrigins: ['https://muslims.cc'] })
    const requireAdmin = (req, res, next) => (req.headers['x-test-admin'] ? next() : res.status(401).json({ error: 'Unauthorized' }))
    const app = express()
    app.post('/api/q', sm.handleCollect)
    app.get('/api/admin/search-misses', requireAdmin, sm.handleStats)
    srv = await listen(app)
  })
  afterAll(() => srv.close())
  const beacon = (body, headers = {}) => fetch(srv.url + '/api/q', {
    method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8', 'user-agent': UA, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
  const stats = async (qs = '') => (await fetch(`${srv.url}/api/admin/search-misses?days=7${qs}`, { headers: ADMIN })).json()

  it('mayak → 204, kukisiz; DNT/GPC/bot/yad Origin/şəxsi mətn sayılmır; böyük gövdə 413', async () => {
    const r = await beacon({ q: 'nafilə', l: 'az' })
    expect(r.status).toBe(204)
    expect(r.headers.get('set-cookie')).toBeNull()
    expect((await beacon({ q: 'birinci', l: 'az' }, { dnt: '1' })).status).toBe(204)
    expect((await beacon({ q: 'ikinci', l: 'az' }, { 'sec-gpc': '1' })).status).toBe(204)
    expect((await beacon({ q: 'ucuncu', l: 'az' }, { 'user-agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)' })).status).toBe(204)
    expect((await beacon({ q: 'dorduncu', l: 'az' }, { origin: 'https://evil.example' })).status).toBe(204)
    expect((await beacon({ q: 'ali@example.com', l: 'az' })).status).toBe(204)
    expect((await beacon('zibil')).status).toBe(204)
    expect((await beacon('x'.repeat(2000))).status).toBe(413)
    expect((await stats()).items.map((x) => x.q)).toEqual(['nafilə'])
  })

  it('admin olmadan 401; yararsız days/lang susmaya düşür (SQL-ə getmir)', async () => {
    expect((await fetch(srv.url + '/api/admin/search-misses')).status).toBe(401)
    const s = await (await fetch(`${srv.url}/api/admin/search-misses?days=9999&lang=${encodeURIComponent("az' OR 1=1")}`, { headers: ADMIN })).json()
    expect(s.days).toBe(28)
    expect(s.lang).toBe('')
  })

  it('dəqiqəlik limit → 429', async () => {
    let last = 0
    for (let i = 0; i < 16; i++) last = (await beacon({ q: 'nafilə', l: 'az' })).status
    expect(last).toBe(429)
  })
})
