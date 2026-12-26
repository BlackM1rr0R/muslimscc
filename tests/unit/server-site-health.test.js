// Sayt sağlamlığı (server/siteHealth.js) + xəta qrupları (server/clientErrors.js) + gecəlik xülasə (scripts/lh-ingest.mjs)
//   • barmaq izi: chunk heşi / sətir / rəqəm dəyişəndə eyni qrup; fərqli mesaj / fayl → fərqli; UA → yalnız ailə
//   • qəbul (ingest) yoxlaması: host, sorğu sətri, metrik aralıqları, vaxt, say; token yoxdursa 404, yanlış 401
//   • admin: sessiyasız 401, editor / API açarı 403, admin 200; "həll edildi" → yenidən baş verəndə "reopened"
//   • status cavabında token / sirr yoxdur; ehtiyat nüsxə vəziyyəti; CI (GitHub ictimai API saxtası)
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require, express, listen } from './server-helpers.js'
import { summarize, collect } from '../../scripts/lh-ingest.mjs'

const { openDb } = require('../../server/db.js')
const ce = require('../../server/clientErrors.js')
const sh = require('../../server/siteHealth.js')

const TOKEN = 'x'.repeat(16) + 'lighthouse-token-1234567890'
const H = { 'content-type': 'application/json', 'x-requested-with': 'fetch' }

describe('barmaq izi (fingerprint)', () => {
  const ev = (o) => ce.normalizeError({ kind: 'error', message: 'Cannot read properties of null (reading \'useRef\')', ...o })
  it('chunk heşi, sətir/sütun, rəqəm fərqi — eyni qrup', () => {
    const a = ce.fingerprint(ev({ stack: 'TypeError: x\n    at Xe (https://muslims.cc/assets/QuranReader-AbC12_x9.js:3:9)', source: '/assets/QuranReader-AbC12_x9.js', line: 3 }))
    const b = ce.fingerprint(ev({ stack: 'TypeError: x\n    at Qa (https://muslims.cc/assets/QuranReader-Zz98_kLm.js:77:1)', source: '/assets/QuranReader-Zz98_kLm.js', line: 77 }))
    expect(a.fp).toBe(b.fp)
    expect(a.frame).toBe('/assets/QuranReader-*.js')
    expect(a.fp).toMatch(/^[0-9a-f]{16}$/)
    const n1 = ce.fingerprint(ev({ message: 'Loading chunk 12 failed (timeout: 120000ms)' }))
    const n2 = ce.fingerprint(ev({ message: 'Loading chunk 7 failed (timeout: 30000ms)' }))
    expect(n1.fp).toBe(n2.fp)
  })
  it('fərqli mesaj, fərqli fayl, fərqli növ — fərqli qrup; qısa identifikator saxlanır', () => {
    const base = ce.fingerprint(ev({ stack: 'at f (/assets/a-12345678.js:1:1)' }))
    expect(ce.fingerprint(ev({ message: 'Cannot read properties of null (reading \'map\')', stack: 'at f (/assets/a-12345678.js:1:1)' })).fp).not.toBe(base.fp)
    expect(ce.fingerprint(ev({ stack: 'at f (/assets/b-12345678.js:1:1)' })).fp).not.toBe(base.fp)
    expect(ce.fingerprint({ ...ev({ stack: 'at f (/assets/a-12345678.js:1:1)' }), kind: 'rejection' }).fp).not.toBe(base.fp)
    expect(ce.normMessage("x (reading 'useRef') at https://a.b/c 42")).toBe("x (reading 'useRef') at <url> <n>")
  })
  it('Firefox/Safari kadrı və stack-siz (source) hal', () => {
    expect(ce.topFrame('render@https://muslims.cc/assets/index-AbCdEfGh.js:2:30\n')).toBe('https://muslims.cc/assets/index-*.js')
    expect(ce.topFrame('', '/assets/x-AbCdEfGh.js')).toBe('/assets/x-*.js')
    expect(ce.topFrame('', '')).toBe('')
  })
  it('UA → yalnız ailə', () => {
    expect(ce.uaFamily('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36')).toBe('Chrome')
    expect(ce.uaFamily('Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0')).toBe('Edge')
    expect(ce.uaFamily('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1')).toBe('Safari')
    expect(ce.uaFamily('Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0')).toBe('Firefox')
    expect(ce.uaFamily('Mozilla/5.0 (Linux; Android 14) SamsungBrowser/26.0 Chrome/122.0 Mobile Safari/537.36')).toBe('Samsung Internet')
    expect(ce.uaFamily('Googlebot/2.1')).toBe('Bot')
    expect(ce.uaFamily(undefined)).toBe('Other')
  })
  it('store.groups(): say, səhifələr, brauzerlər; köhnə snapshot() dəyişmir', () => {
    let t = 1000
    const store = ce.createStore({ log: () => {}, now: () => t })
    const e = (page, line) => ce.normalizeError({ kind: 'error', message: 'boom 1', source: '/assets/a-12345678.js', line, page })
    store.add(e('/quran', 1), { browser: 'Chrome' }); t = 2000
    store.add(e('/quran', 2), { browser: 'Safari' }); t = 3000
    store.add(e('/prayer', 3))
    const g = store.groups()
    expect(g.list).toHaveLength(1)
    expect(g.list[0]).toMatchObject({ count: 3, first: 1000, last: 3000, pages: [{ path: '/quran', count: 2 }, { path: '/prayer', count: 1 }] })
    expect(g.list[0].browsers.map((b) => b.name).sort()).toEqual(['Chrome', 'Safari'])
    expect(store.snapshot().items).toHaveLength(3)       // köhnə açar (sətir daxil) — DashboardOverview üçün eyni
  })
})

describe('validateIngest', () => {
  const now = Date.parse('2026-12-10T02:00:00Z')
  const v = (b) => sh.validateIngest(b, { hosts: ['muslims.cc', 'www.muslims.cc'], now })
  const ok = { url: 'https://muslims.cc/en/prayer', perf: 0.91, lcp: 2100, cls: 0.02, tbt: 120 }
  it('düzgün → yol saxlanır, gün UTC', () => {
    const r = v({ runAt: '2026-12-10T01:30:00Z', commit: 'abcdef1', results: [ok, { ...ok, url: 'https://www.muslims.cc/', perf: null }] })
    expect(r.error).toBeUndefined()
    expect(r.day).toBe('2026-12-10')
    expect(r.results).toEqual([{ url: '/en/prayer', perf: 0.91, lcp: 2100, cls: 0.02, tbt: 120 }, { url: '/', perf: null, lcp: 2100, cls: 0.02, tbt: 120 }])
  })
  it('kodlar', () => {
    expect(v(undefined).error).toBe('bad_request')
    expect(v([]).error).toBe('bad_request')
    expect(v({ results: [] }).error).toBe('bad_results')
    expect(v({ results: Array(41).fill(ok) }).error).toBe('bad_results')
    expect(v({ results: [{ ...ok, url: 'https://evil.example/en' }] }).error).toBe('bad_url')
    expect(v({ results: [{ ...ok, url: 'http://muslims.cc/en' }] }).error).toBe('bad_url')
    expect(v({ results: [{ ...ok, url: 'https://muslims.cc/en?x=1' }] }).error).toBe('bad_url')
    expect(v({ results: [{ ...ok, url: `https://muslims.cc/${'a'.repeat(201)}` }] }).error).toBe('bad_url')
    expect(v({ results: [{ ...ok, url: 'https://user:pw@muslims.cc/en' }] }).error).toBe('bad_url')
    expect(v({ results: [{ ...ok, url: 'https://muslims.cc/<b>' }] }).results[0].url).toBe('/%3Cb%3E')   // URL kodlaşdırır — xam HTML saxlanmır
    expect(v({ results: [{ ...ok, perf: 91 }] }).error).toBe('bad_metric')
    expect(v({ results: [{ ...ok, cls: '0.1' }] }).error).toBe('bad_metric')
    expect(v({ results: [{ ...ok, lcp: -1 }] }).error).toBe('bad_metric')
    expect(v({ results: [ok], runAt: '2026-12-01T00:00:00Z' }).error).toBe('bad_run_at')
    expect(v({ results: [ok], runAt: 'dünən' }).error).toBe('bad_run_at')
    expect(v({ results: [ok], commit: 'not-a-sha' }).error).toBe('bad_commit')
    expect(v({ results: [null] }).error).toBe('bad_result')
  })
})

describe('summarizeSpeed / backupState / ciState', () => {
  it('ən çox geriləyən əvvəl (7 gecənin medianına qarşı)', () => {
    const rows = []
    for (let d = 1; d <= 8; d++) {
      const day = `2026-12-0${d}`
      rows.push({ run_day: day, url: '/a', perf: d === 8 ? 0.6 : 0.9, lcp: 2000, cls: 0.01, tbt: 100 })
      rows.push({ run_day: day, url: '/b', perf: 0.95, lcp: 1500, cls: 0, tbt: 50 })
    }
    const p = sh.summarizeSpeed(rows)
    expect(p.map((x) => x.url)).toEqual(['/a', '/b'])
    expect(p[0].regression).toBe(30)
    expect(p[0].trend).toHaveLength(8)
    expect(p[0].latest.day).toBe('2026-12-08')
  })
  it('ehtiyat nüsxənin yaşı', () => {
    const now = Date.parse('2026-12-10T12:00:00Z')
    expect(sh.backupState(null, now).state).toBe('unknown')
    expect(sh.backupState({ at: now - 3 * 3600e3, size: 10, offsite: 'off' }, now)).toMatchObject({ state: 'ok', source: 'host', ageHours: 3 })
    expect(sh.backupState({ at: now - 3 * 3600e3, offsite: 'failed' }, now).state).toBe('warn')
    expect(sh.backupState({ snapshotAt: now - 30 * 3600e3 }, now)).toMatchObject({ state: 'warn', source: 'snapshot' })
    expect(sh.backupState({ at: now - 60 * 3600e3 }, now).state).toBe('bad')
  })
  it('CI vəziyyəti', () => {
    expect(sh.ciState([])).toBe('none')
    expect(sh.ciState([{ status: 'completed', conclusion: 'success' }, { status: 'completed', conclusion: 'skipped' }])).toBe('success')
    expect(sh.ciState([{ status: 'in_progress', conclusion: null }])).toBe('pending')
    expect(sh.ciState([{ status: 'completed', conclusion: 'failure' }, { status: 'in_progress' }])).toBe('failure')
  })
})

describe('lh-ingest.mjs', () => {
  it('lhr → yalnız rəqəmlər; qovluqdan toplama', () => {
    const lhr = {
      finalDisplayedUrl: 'https://muslims.cc/en?utm=1', categories: { performance: { score: 0.876 } },
      audits: { 'largest-contentful-paint': { numericValue: 2345.6 }, 'cumulative-layout-shift': { numericValue: 0.123456 }, 'total-blocking-time': { numericValue: 88.2 } },
    }
    expect(summarize(lhr)).toEqual({ url: 'https://muslims.cc/en', perf: 0.88, lcp: 2346, cls: 0.1235, tbt: 88 })
    expect(summarize(null)).toBeNull()
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lhci-'))
    fs.writeFileSync(path.join(d, 'lhr-1.json'), JSON.stringify(lhr))
    fs.writeFileSync(path.join(d, 'lhr-2.json'), '{pozuq')
    expect(collect(d)).toHaveLength(1)
    fs.rmSync(d, { recursive: true, force: true })
  })
})

// ── Router ──
function makeApp({ token = '', errorStore, fetchImpl, dataDir, env = {} } = {}) {
  const db = openDb(path.join(dataDir, 'muslims.db'))
  const app = express()
  // Saxta requireAdmin: başlıq yoxdursa 401; x-test-via=apikey → sessiya deyil
  const requireAdmin = (req, res, next) => {
    const id = Number(req.headers['x-test-admin'])
    if (!id) return res.status(401).json({ error: 'Unauthorized' })
    req.adminUser = { id, via: req.headers['x-test-via'] || 'session' }
    next()
  }
  const roles = { 1: 'superadmin', 2: 'admin', 3: 'editor' }
  const router = sh.createSiteHealth({
    db, dbPath: path.join(dataDir, 'muslims.db'), requireAdmin, adminRoleOf: (id) => roles[id] || null, errorStore,
    env: { LH_INGEST_TOKEN: token, MCC_BUILD_SHA: 'a'.repeat(40), MCC_BUILD_TIME: '2026-12-10T00:00:00Z', MCC_BUILD_REPO: 'owner/repo', ...env },
    fetchImpl, log: { warn() {}, error() {} },
  })
  app.use('/api', router)
  return { app, db, router }
}

describe('router', () => {
  let srv, srvOff, tmp, store, calls, ctx
  const t0 = Date.now()
  beforeAll(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'site-health-'))
    fs.mkdirSync(path.join(tmp, 'on')); fs.mkdirSync(path.join(tmp, 'off'))
    fs.writeFileSync(path.join(tmp, 'on', 'backup-status.json'), JSON.stringify({ snapshotAt: new Date(t0 - 3600e3).toISOString(), snapshotBytes: 1234, at: new Date(t0 - 3500e3).toISOString(), size: 300, offsite: 'ok' }))
    store = ce.createStore({ log: () => {} })
    calls = []
    const fetchImpl = async (url) => {
      calls.push(url)
      if (url.includes('/actions/runs')) return { ok: true, json: async () => ({ workflow_runs: [{ name: 'CI/CD', status: 'completed', conclusion: 'success', event: 'push', html_url: 'https://github.com/owner/repo/actions/runs/1', created_at: '2026-12-10T00:00:00Z' }, { name: 'X', status: 'completed', conclusion: 'success', html_url: 'javascript:alert(1)' }] }) }
      return { ok: true, json: async () => ([{ number: 5, state: 'closed', created_at: '2026-12-01T00:00:00Z', closed_at: '2026-12-01T00:20:00Z', html_url: 'https://github.com/owner/repo/issues/5' }]) }
    }
    ctx = makeApp({ token: TOKEN, errorStore: store, fetchImpl, dataDir: path.join(tmp, 'on') })
    srv = await listen(ctx.app)
    srvOff = await listen(makeApp({ dataDir: path.join(tmp, 'off') }).app)
  })
  afterAll(async () => {
    await srv.close(); await srvOff.close()
    try { ctx.db.close() } catch { /* */ }
    try { fs.rmSync(tmp, { recursive: true, force: true }) } catch { /* */ }
  })
  const get = (p, id, extra = {}) => fetch(`${srv.url}${p}`, { headers: id ? { 'x-test-admin': String(id), ...extra } : {} })

  it('auth: sessiyasız 401, editor 403, API açarı (sessiya deyil) 403, admin/superadmin 200', async () => {
    for (const p of ['/api/admin/health/status', '/api/admin/health/errors', '/api/admin/health/speed', '/api/admin/health/ci']) {
      expect((await get(p)).status).toBe(401)
      const ed = await get(p, 3)
      expect(ed.status).toBe(403)
      expect((await ed.json()).code).toBe('admin_required')
      expect((await get(p, 2, { 'x-test-via': 'apikey' })).status).toBe(403)
    }
    const r = await get('/api/admin/health/status', 2)
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const resolve = await fetch(`${srv.url}/api/admin/health/errors/0123456789abcdef/resolve`, { method: 'POST', headers: { ...H, 'x-test-admin': '3' }, body: '{"resolved":true}' })
    expect(resolve.status).toBe(403)
  })

  it('status: versiya, proses, baza, ehtiyat nüsxə; token / sirr cavabda yoxdur', async () => {
    const s = await (await get('/api/admin/health/status', 1)).json()
    expect(s.api).toMatchObject({ sha: 'a'.repeat(40), builtAt: '2026-12-10T00:00:00.000Z', repo: 'owner/repo' })
    expect(s.api.uptimeSec).toBeGreaterThanOrEqual(0)
    expect(s.api.memory.rss).toBeGreaterThan(0)
    expect(s.db.size).toBeGreaterThan(0)
    expect(s.db.tables.map((t) => t.name)).toContain('lighthouse_runs')
    expect(s.backup).toMatchObject({ state: 'ok', source: 'host', size: 300, offsite: 'ok', snapshotBytes: 1234 })
    expect(JSON.stringify(s)).not.toContain(TOKEN)
    expect(JSON.stringify(s)).not.toContain('lighthouse-token')
  })

  it('ci: ictimai API saxtası, keş, yalnız github.com keçidləri; yanlış sha 400', async () => {
    expect((await get('/api/admin/health/ci?sha=xyz', 1)).status).toBe(400)
    const j = await (await get(`/api/admin/health/ci?sha=${'b'.repeat(40)}`, 1)).json()
    expect(j.state).toBe('success')
    expect(j.runs[0]).toMatchObject({ name: 'CI/CD', url: 'https://github.com/owner/repo/actions/runs/1' })
    expect(j.runs[1].url).toBeNull()
    expect(j.uptime).toMatchObject({ open: 0, incidents: [expect.objectContaining({ number: 5, state: 'closed' })] })
    const n = calls.length
    await get(`/api/admin/health/ci?sha=${'b'.repeat(40)}`, 1)
    expect(calls.length).toBe(n)                 // keşdən
    expect(calls.every((u) => u.startsWith('https://api.github.com/repos/owner/repo/'))).toBe(true)
  })

  it('ictimai /api/status: girişsiz; yalnız işləyir/işləmir + hadisə vaxtları; daxili məlumat / sirr / issue keçidi YOXDUR', async () => {
    const r = await fetch(`${srv.url}/api/status`)
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('public, max-age=60')
    expect(r.headers.get('x-robots-tag')).toBe('noindex')
    const j = await r.json()
    expect(j.services).toEqual({ web: 'ok', api: 'ok', db: 'ok' })
    expect(j.monitor).toMatchObject({ state: 'ok', days: 30, everyMin: 360 })
    expect(j.monitor.incidents).toEqual([{ start: '2026-12-01T00:00:00.000Z', end: '2026-12-01T00:20:00.000Z' }].filter((x) => Date.parse(x.start) > Date.now() - 30 * 86400e3))
    expect(j.monitor.uptimePct).toBeGreaterThan(99)
    expect(j.monitor.uptimePct).toBeLessThanOrEqual(100)
    const txt = JSON.stringify(j)
    for (const bad of ['a'.repeat(40), 'owner/repo', 'github.com', 'memory', 'rss', 'backup', 'lighthouse', TOKEN, '"number"']) expect(txt).not.toContain(bad)
    expect(calls.some((u) => u.includes('/issues?labels=uptime&state=all') && u.includes('&since='))).toBe(true)
    // repo konfiqurasiya olunmayıbsa — "məlum deyil", xəta yox, şəbəkə sorğusu yox
    fs.mkdirSync(path.join(tmp, 'norepo'), { recursive: true })
    const noRepoCalls = []
    const nr = makeApp({ dataDir: path.join(tmp, 'norepo'), env: { MCC_BUILD_REPO: '' }, fetchImpl: async (u) => { noRepoCalls.push(u); return { ok: false } } })
    const s3 = await listen(nr.app)
    try {
      const off = await (await fetch(`${s3.url}/api/status`)).json()
      expect(off.monitor).toMatchObject({ state: 'unknown', reason: 'not_configured', incidents: [], uptimePct: null })
      expect(noRepoCalls).toEqual([])
    } finally { await s3.close(); try { nr.db.close() } catch { /* */ } }
  })

  it('ictimai /api/status: açıq hadisə → down; faiz pəncərə daxilində hesablanır; baza ping-i alınmasa db=down', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-health-st-'))
    const t = Date.UTC(2026, 11, 20, 12)
    const fetchImpl = async () => ({ ok: true, json: async () => ([
      { number: 9, state: 'open', created_at: new Date(t - 3600e3).toISOString(), closed_at: null },
      { number: 8, state: 'closed', created_at: new Date(t - 40 * 86400e3).toISOString(), closed_at: new Date(t - 39 * 86400e3).toISOString() },
      { number: 7, pull_request: {}, state: 'open', created_at: new Date(t - 60e3).toISOString() },
    ]) })
    const db2 = openDb(path.join(dir, 'muslims.db'))
    const app = express()
    app.use('/api', sh.createSiteHealth({ db: db2, dbPath: path.join(dir, 'muslims.db'), requireAdmin: (q, s, n) => n(), env: { MCC_BUILD_REPO: 'owner/repo' }, fetchImpl, now: () => t, ping: () => { throw new Error('db') }, log: { warn() {}, error() {} } }))
    const s2 = await listen(app)
    try {
      const j = await (await fetch(`${s2.url}/api/status`)).json()
      expect(j.services.db).toBe('down')
      expect(j.monitor.state).toBe('down')
      expect(j.monitor.incidents).toEqual([{ start: new Date(t - 3600e3).toISOString(), end: null }])
      // 1 saat / 30 gün → 99.86 (aşağı yuvarlaqlaşdırılır)
      expect(j.monitor.uptimePct).toBe(Math.floor((1 - 3600e3 / (30 * 86400e3)) * 10000) / 100)
    } finally { await s2.close(); try { db2.close() } catch { /* */ } fs.rmSync(dir, { recursive: true, force: true }) }
  })

  it('ictimai /api/status: paralel sorğular bir GitHub sorğusu; GitHub xətası admin panelinin büdcəsini tükəndirmir', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-health-gh-'))
    let t = Date.UTC(2026, 11, 20, 12)
    const urls = []
    let release
    const gate = new Promise((r) => { release = r })
    const fetchImpl = async (u) => { urls.push(u); await gate; return { ok: false, status: 502 } }
    const db3 = openDb(path.join(dir, 'muslims.db'))
    const app = express()
    const admin = (q, s, n) => { q.adminUser = { id: 1, via: 'session' }; n() }
    app.use('/api', sh.createSiteHealth({ db: db3, dbPath: path.join(dir, 'muslims.db'), requireAdmin: admin, adminRoleOf: () => 'superadmin', env: { MCC_BUILD_REPO: 'owner/repo', MCC_BUILD_SHA: 'c'.repeat(40) }, fetchImpl, now: () => t, log: { warn() {}, error() {} } }))
    const s4 = await listen(app)
    try {
      const pending = Array.from({ length: 8 }, () => fetch(`${s4.url}/api/status`))
      await new Promise((r) => setTimeout(r, 100))
      release()
      for (const r of await Promise.all(pending)) expect((await r.json()).monitor.state).toBe('unknown')
      expect(urls.filter((u) => u.includes('&since='))).toHaveLength(1)
      // GitHub xəta verir: ictimai səhifə (dəqiqədə bir sorğu, bir saat) ≤ 12 GitHub sorğusu edir (xəta 5 dəq keşlənir)
      for (let i = 0; i < 59; i++) { t += 60e3; await fetch(`${s4.url}/api/status`) }
      expect(urls.filter((u) => u.includes('&since=')).length).toBeLessThanOrEqual(12)
      const before = urls.length
      await fetch(`${s4.url}/api/admin/health/ci`)
      expect(urls.length).toBeGreaterThan(before)
    } finally { await s4.close(); try { db3.close() } catch { /* */ } fs.rmSync(dir, { recursive: true, force: true }) }
  })

  it('xəta qrupları: açıq → həll edildi → yenidən baş verdi = reopened; filtrlər; yanlış fp/gövdə', async () => {
    const send = (line) => store.add(ce.normalizeError({ kind: 'error', message: 'boom', source: '/assets/a-12345678.js', line, page: '/quran' }), { browser: 'Firefox' })
    send(1); send(2)
    let j = await (await get('/api/admin/health/errors', 2)).json()
    expect(j.groups).toHaveLength(1)
    const g = j.groups[0]
    expect(g).toMatchObject({ count: 2, status: 'open', browsers: [{ name: 'Firefox', count: 2 }], pages: [{ path: '/quran', count: 2 }] })
    const post = (fp, body, hdr = H) => fetch(`${srv.url}/api/admin/health/errors/${fp}/resolve`, { method: 'POST', headers: { ...hdr, 'x-test-admin': '2' }, body })
    expect((await post('nothex', '{"resolved":true}')).status).toBe(400)
    expect((await post(g.fp, '{"resolved":"yes"}')).status).toBe(400)
    expect((await post(g.fp, '')).status).toBe(400)
    expect((await post('0123456789abcdef', '{"resolved":true}')).status).toBe(404)
    expect((await post(g.fp, '{"resolved":true}')).status).toBe(200)
    j = await (await get('/api/admin/health/errors', 2)).json()
    expect(j.groups).toHaveLength(0)
    expect(j.counts).toMatchObject({ open: 0, resolved: 1 })
    j = await (await get('/api/admin/health/errors?status=resolved', 2)).json()
    expect(j.groups[0].status).toBe('resolved')
    await new Promise((r) => setTimeout(r, 5))
    send(3)
    j = await (await get('/api/admin/health/errors?status=open&period=24h', 2)).json()
    expect(j.groups[0]).toMatchObject({ status: 'reopened', sinceResolved: 1, count: 3 })
    // yenidən aç (əl ilə)
    expect((await post(g.fp, '{"resolved":false}')).status).toBe(200)
    j = await (await get('/api/admin/health/errors?status=all&period=bogus', 2)).json()
    expect(j.period).toBe('7d')
    expect(j.groups[0].status).toBe('open')
  })

  it('ingest: token yoxdursa 404; yanlış 401; pozuq 400; düzgün 201 → sürət paneli', async () => {
    const body = JSON.stringify({ results: [{ url: 'https://muslims.cc/en', perf: 0.8, lcp: 3000, cls: 0.12, tbt: 300 }] })
    const off = await fetch(`${srvOff.url}/api/lh-ingest`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` }, body })
    expect(off.status).toBe(404)
    const offSpeed = await (await fetch(`${srvOff.url}/api/admin/health/speed`, { headers: { 'x-test-admin': '1' } })).json()
    expect(offSpeed).toMatchObject({ configured: false, pages: [] })
    const post = (auth, b = body) => fetch(`${srv.url}/api/lh-ingest`, { method: 'POST', headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) }, body: b })
    expect((await post(null)).status).toBe(401)
    expect((await post(`Bearer ${TOKEN}x`)).status).toBe(401)
    expect((await post(TOKEN)).status).toBe(401)
    expect((await post(`Bearer ${TOKEN}`, JSON.stringify({ results: [{ url: 'https://evil.example/' }] }))).status).toBe(400)
    const ok = await post(`Bearer ${TOKEN}`)
    expect(ok.status).toBe(201)
    expect(await ok.json()).toMatchObject({ ok: true, stored: 1 })
    // eyni gün təkrar → əvəz olunur (bir sətir)
    expect((await post(`Bearer ${TOKEN}`)).status).toBe(201)
    const s = await (await get('/api/admin/health/speed', 2)).json()
    expect(s.configured).toBe(true)
    expect(s.pages).toHaveLength(1)
    expect(s.pages[0]).toMatchObject({ url: '/en', latest: { perf: 0.8, lcp: 3000, cls: 0.12, tbt: 300 } })
    expect(s.thresholds).toMatchObject({ lcpMs: 2500, cls: 0.1 })
    expect(JSON.stringify(s)).not.toContain(TOKEN)
    // Yanlış token seli → 429, amma düzgün token (gecəlik iş) bağlanmır (DoS yoxdur)
    let last = 0
    for (let i = 0; i < 22; i++) last = (await post(`Bearer wrong-${i}`)).status
    expect(last).toBe(429)
    expect((await post(`Bearer ${TOKEN}`)).status).toBe(201)
  })

  it('qısa token → qəbul sönülüdür', async () => {
    const d = path.join(tmp, 'short'); fs.mkdirSync(d)
    const m = makeApp({ token: 'short', dataDir: d })
    expect(m.router.ingestEnabled).toBe(false)
    m.db.close()
  })
})
