// Server: YouTube Shorts (server/youtube.js), Pinterest (server/pinterest.js) və ortaq OAuth hissəsi (server/socialOauth.js).
// Env-siz tam sönülü, state / kuki / bir dəfəlik nonce, tokenin şifrələnməsi, resumable yükləmə (davam etmə, "unknown"), gündə yuva üzrə
// bir dəfə (iki proses), sahibin seçimi olmadan heç nə getmir, Pinterest-dən gələn məlumat bazaya yazılmır. Şəbəkə yoxdur: fetch saxtadır.
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require, express, listen } from './server-helpers.js'

const { openDb } = require('../../server/db.js')
const yt = require('../../server/youtube.js')
const pin = require('../../server/pinterest.js')
const so = require('../../server/socialOauth.js')

const YENV = { YOUTUBE_ENABLED: '1', YOUTUBE_CLIENT_ID: '1234567890-abc123.apps.googleusercontent.com', YOUTUBE_CLIENT_SECRET: 'GOCSPX' + '-test-secret-0123456789' }
const PENV = { PINTEREST_ENABLED: '1', PINTEREST_APP_ID: '1512345', PINTEREST_APP_SECRET: 'abcdef0123456789abcdef0123456789abcdef01' }
const DAY = '2026-11-25'
const T0 = Date.parse('2026-11-25T06:05:00Z')          // 10:05 Asia/Baku — hədis yuvası
const silent = () => { const a = []; const f = (...x) => a.push(x.join(' ')); return { all: a, log: f, warn: f, error: f } }
const res = (status, body, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: new Headers(headers), json: async () => { if (body === undefined) throw new Error('empty'); return body } })

let dir = null, dbs = []
afterEach(() => {
  for (const d of dbs) { try { d.close() } catch { /* */ } }
  dbs = []
  if (dir) fs.rmSync(dir, { recursive: true, force: true })
  dir = null
})
function setup() {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-social-'))
  const db = openDb(path.join(dir, 'test.db'))
  dbs.push(db)
  fs.writeFileSync(path.join(dir, `${DAY}-reel-hadith.mp4`), Buffer.alloc(5000, 7))
  return db
}
const CAPTION = 'Hadith of the day: Sahih al-Bukhari 1\n\nARABIC\n\nTEXT\n\n— Sahih al-Bukhari 1\n\nRead: https://muslims.cc/en/hadith/1\n\n#muslimscc'
const media = () => ({
  cardDir: dir,
  mediaInfo: (day, slot) => (day === DAY && slot === 'hadith' ? { kind: 'hadith', file: `${DAY}-reel-hadith.mp4`, size: 5000, durationMs: 24000 } : null),
  captionFor: async () => ({ caption: CAPTION, item: 'hadith:1' }),
})
const SESSION = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=xa1'

/** Saxta Google: init / put — cavab növbəsi (funksiya, "net" və ya res); boşdursa uğurlu. */
function google({ init = [], put = [], token = [] } = {}) {
  const calls = []
  const next = (q, def) => { const x = q.length ? q.shift() : def(); if (x === 'net') throw new Error('network'); return x }
  const fn = async (url, o = {}) => {
    const u = String(url)
    if (u === 'https://oauth2.googleapis.com/token') {
      const form = new URLSearchParams(o.body)
      calls.push({ t: 'token', form })
      return next(token, () => res(200, { access_token: `ya29.access-${calls.length}`, expires_in: 3599, scope: yt.SCOPES[0], ...(form.get('grant_type') === 'refresh_token' ? {} : { refresh_token: '1//refresh-token-abc' }) }))
    }
    if (u === 'https://oauth2.googleapis.com/revoke') { calls.push({ t: 'revoke' }); return res(200, {}) }
    if (o.method === 'POST') { calls.push({ t: 'init', url: u, headers: o.headers, json: JSON.parse(o.body) }); return next(init, () => res(200, undefined, { location: SESSION })) }
    calls.push({ t: 'put', url: u, headers: o.headers, size: o.body ? o.body.length : 0 })
    return next(put, () => res(201, { id: 'dQw4w9WgXcQ', snippet: { channelTitle: 'muslims.cc' }, status: { privacyStatus: 'public' } }))
  }
  fn.calls = calls
  fn.of = (t) => calls.filter((c) => c.t === t)
  return fn
}
function mkYt(db, { fetchImpl = google(), env = YENV, clock = () => T0, log = silent() } = {}) {
  return yt.createYouTube({ db, media: media(), env, fetchImpl, now: clock, sleep: async () => {}, log })
}
async function connect(m, over = {}) {
  const { url, nonce } = m._oauth.connectUrl('a1')
  return m._oauth.handleCallback({ code: 'auth-code-1', state: new URL(url).searchParams.get('state'), error: '', cookieNonce: nonce, ...over })
}
const adminApp = (m, role, via = 'session') => {
  const a = express()
  a.use('/api', m.router)
  a.use('/api', m.adminRouter({ requireAdmin: (req, r, next) => { req.adminUser = { id: 'a1', via }; next() }, adminRoleOf: () => role }))
  return listen(a)
}
const post = (srv, p, body) => fetch(srv.url + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
const GOOD = { slot: 'hadith', title: 'My title', description: 'My text', privacy: 'unlisted' }

describe('social — ortaq OAuth', () => {
  it('token AES-256-GCM: başqa secret, başqa şəbəkə və dəyişdirilmiş mətn açılmır', () => {
    const rec = { a: 'access-token-1', r: 'refresh-token-1' }
    const s = so.seal('youtube', 'secret-1', rec)
    expect(s).not.toContain('access')
    expect(so.unseal('youtube', 'secret-1', s)).toEqual(rec)
    expect(so.unseal('youtube', 'secret-2', s)).toBe(null)
    expect(so.unseal('pinterest', 'secret-1', s)).toBe(null)
    expect(so.unseal('youtube', 'secret-1', s.slice(0, -4) + 'AAAA')).toBe(null)
  })
  it('state: bir dəfəlik, kuki ilə bağlı, 10 dəqiqə; uğurda token şifrəli saxlanır', async () => {
    const db = setup()
    let t = T0
    const m = mkYt(db, { clock: () => t })
    expect(await connect(m, { cookieNonce: 'x'.repeat(22) })).toBe('bad_state')
    const { url, nonce } = m._oauth.connectUrl('a1')
    const u = new URL(url)
    expect(u.origin + u.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth')
    expect(Object.fromEntries(u.searchParams)).toMatchObject({ scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.force-ssl', access_type: 'offline', prompt: 'consent', redirect_uri: 'https://muslims.cc/api/youtube/callback' })
    const args = { code: 'auth-code-1', state: u.searchParams.get('state'), error: '', cookieNonce: nonce }
    expect(await m._oauth.handleCallback(args)).toBe('connected')
    expect(await m._oauth.handleCallback(args)).toBe('bad_state')          // ikinci dəfə olmur
    const late = m._oauth.connectUrl('a1')
    t += 11 * 60e3
    expect(await m._oauth.handleCallback({ ...args, state: new URL(late.url).searchParams.get('state'), cookieNonce: late.nonce })).toBe('bad_state')
    const raw = db.raw || db
    expect(JSON.stringify(raw.prepare('SELECT * FROM social_state').all())).not.toMatch(/ya29|1\/\/refresh/)
  })
  it('yeniləmə: Google yeni refresh_token vermir — köhnəsi qalır; invalid_grant → blok, bir dəfə loglanır', async () => {
    const db = setup()
    let t = T0
    const log = silent()
    const f = google()
    const m = mkYt(db, { fetchImpl: f, clock: () => t, log })
    await connect(m)
    t += 8 * 864e5
    expect(await m.keepAlive()).toBe(true)
    expect(m._oauth.record().r).toBe('1//refresh-token-abc')
    expect(await m.keepAlive()).toBe(false)
    const m2 = mkYt(db, { fetchImpl: google({ token: [res(400, { error: 'invalid_grant' })] }), clock: () => t, log })
    t += 8 * 864e5
    expect(await m2.keepAlive()).toBe(false)
    expect(m2._oauth.authError()).toBe('invalid_grant')
    expect((await m2.status()).authError).toBe('invalid_grant')
    expect(m2.uploadNow(GOOD)).toEqual({ error: 'auth_error' })
    expect(log.all.join('\n')).not.toMatch(/ya29|refresh-token|GOCSPX/)
  })
})

describe('youtube', () => {
  it('konfiqurasiya: env-siz / natamam / yararsız — sönülü; vaxtlar', () => {
    expect(yt.parseConfig({})).toMatchObject({ enabled: false, reason: 'disabled' })
    expect(yt.parseConfig({ ...YENV, YOUTUBE_CLIENT_SECRET: '' })).toMatchObject({ enabled: false, reason: 'missing_credentials' })
    expect(yt.parseConfig({ ...YENV, YOUTUBE_CLIENT_ID: 'x' })).toMatchObject({ enabled: false, reason: 'bad_format' })
    expect(yt.parseConfig(YENV).slots.map((s) => s.time)).toEqual(['10:00', '15:00', '20:00'])
    expect(yt.parseConfig({ ...YENV, YOUTUBE_TIMES: 'off, 9:05,21:00' }).slots.map((s) => s.time)).toEqual([null, '09:05', '21:00'])
    expect(yt.parseConfig({ ...YENV, YOUTUBE_TIMES: '25:00,1,2' }).slots.map((s) => s.time)).toEqual(['10:00', '15:00', '20:00'])
  })
  it('sönülü: şəbəkə yoxdur, connect / callback → 404, status yalnız səbəb', async () => {
    const f = google()
    const m = mkYt(setup(), { env: {}, fetchImpl: f })
    expect(await m.tick()).toBe(0)
    expect(await m.keepAlive()).toBe(false)
    const srv = await adminApp(m, 'superadmin')
    try {
      for (const p of ['/api/youtube/connect', '/api/youtube/callback?code=x&state=y']) expect((await fetch(srv.url + p, { redirect: 'manual' })).status).toBe(404)
      expect(await (await fetch(`${srv.url}/api/admin/youtube`)).json()).toMatchObject({ enabled: false, reason: 'disabled', connected: false, items: [] })
      expect((await post(srv, '/api/admin/youtube/upload', { ...GOOD, confirm: true })).status).toBe(409)
    } finally { await srv.close() }
    expect(f.calls).toHaveLength(0)
  })
  it('mətn: başlıq ≤ 100, təsvir ≤ 5000 bayt; dini mətn kəsilmir — bütöv çıxarılır', () => {
    expect(yt.textFrom(CAPTION)).toEqual({ title: 'Hadith of the day: Sahih al-Bukhari 1', description: CAPTION })
    const long = yt.textFrom(`Verses of the Quran: ${'x'.repeat(120)}\n\n${'ع'.repeat(3000)}\n\n— ref\n\nRead: link\n\n#tag`)
    expect(long.title).toBe('Verses of the Quran')
    expect(long.description).not.toContain('ع')
    expect(long.description).toContain('— ref')
    expect(yt.validTitle('a <b>')).toBe(null)
    expect(yt.validTitle('x'.repeat(101))).toBe(null)
    expect(yt.validDescription('ə'.repeat(2501))).toBe(null)
    expect(yt.validDescription('ə'.repeat(2500))).toHaveLength(2500)
  })
  it('əl ilə: seçilmiş dəyərlər dəqiq gedir; görünmə məcburidir; ikinci dəfə — already', async () => {
    const f = google()
    const m = mkYt(setup(), { fetchImpl: f })
    expect(m.uploadNow(GOOD)).toEqual({ error: 'not_connected' })
    await connect(m)
    expect(m.uploadNow({ ...GOOD, privacy: undefined })).toEqual({ error: 'privacy_required' })
    expect(m.uploadNow({ ...GOOD, title: '' })).toEqual({ error: 'bad_title' })
    expect(m.uploadNow({ ...GOOD, slot: 'ayah' })).toEqual({ error: 'video_missing' })
    const out = m.uploadNow(GOOD)
    expect(await out.run()).toBe(true)
    const [init] = f.of('init')
    expect(init.url).toContain('uploadType=resumable&part=snippet,status')
    expect(init.headers).toMatchObject({ 'X-Upload-Content-Length': '5000', 'X-Upload-Content-Type': 'video/mp4' })
    expect(init.json).toEqual({
      snippet: { title: 'My title', description: 'My text', categoryId: '27', defaultLanguage: 'en' },
      status: { privacyStatus: 'unlisted', selfDeclaredMadeForKids: false, containsSyntheticMedia: false },
    })
    expect(f.of('put')).toHaveLength(1)
    expect(m.uploadNow(GOOD)).toEqual({ error: 'already' })
    const s = await m.status()
    expect(s.account).toEqual({ name: 'muslims.cc' })
    expect(s.items[0].post).toMatchObject({ status: 'published', url: 'https://www.youtube.com/shorts/dQw4w9WgXcQ' })
    expect(JSON.stringify(s)).not.toMatch(/ya29|1\/\/refresh|GOCSPX/)
  })
  it('yükləmə qırıldı → sessiyanın vəziyyəti soruşulur və qaldığı yerdən davam edir', async () => {
    const f = google({ put: [res(503), res(308, undefined, { range: 'bytes=0-1999' })] })
    const m = mkYt(setup(), { fetchImpl: f })
    await connect(m)
    expect(await m.uploadNow(GOOD).run()).toBe(true)
    const puts = f.of('put')
    expect(puts).toHaveLength(3)
    expect(puts[1].headers['Content-Range']).toBe('bytes */5000')
    expect(puts[2].headers['Content-Range']).toBe('bytes 2000-4999/5000')
    expect(puts[2].size).toBe(3000)
  })
  it('avtomatik yalnız razılıqdan sonra; iki proses — bir yükləmə; nəticə bilinməyəndə təkrar yoxdur', async () => {
    const db = setup()
    const f = google()
    const a = mkYt(db, { fetchImpl: f }), b = mkYt(db, { fetchImpl: f })
    await connect(a)
    expect(await a.tick()).toBe(0)                                         // açar bağlıdır
    expect(a.setAuto({ on: true })).toEqual({ error: 'privacy_required' })
    expect(a.setAuto({ on: true, privacy: 'public', adminId: 'a1' })).toMatchObject({ ok: true })
    const n = await Promise.all([a.tick(), b.tick()])
    expect(n[0] + n[1]).toBe(1)
    expect(f.of('init')).toHaveLength(1)
    a.setAuto({ on: false })

    const db2 = setup()
    let t = T0
    const lost = google({ put: ['net', 'net', 'net', 'net', 'net', 'net', 'net'] })
    const c = mkYt(db2, { fetchImpl: lost, clock: () => t })
    await connect(c)
    c.setAuto({ on: true, privacy: 'public' })
    expect(await c.tick()).toBe(0)
    expect((await c.status()).items[0].post.status).toBe('unknown')
    t += 3600e3
    await c.tick()
    expect(lost.of('init')).toHaveLength(1)
  })
  it('sessiya açılmadı (5xx) → fasilə ilə təkrar; limit → o gün dayanır; yenidən qoşulma avtomatik razılığı silir', async () => {
    const db = setup()
    let t = T0
    const f = google({ init: [res(503)] })
    const m = mkYt(db, { fetchImpl: f, clock: () => t })
    await connect(m)
    m.setAuto({ on: true, privacy: 'private' })
    expect(await m.tick()).toBe(0)
    expect(await m.tick()).toBe(0)
    expect(f.of('init')).toHaveLength(1)
    t += 6 * 60e3
    expect(await m.tick()).toBe(1)
    await connect(m)
    expect((await m.status()).auto).toBe(null)

    const l = google({ init: [res(400, { error: { errors: [{ reason: 'uploadLimitExceeded' }] } })] })
    const m2 = mkYt(setup(), { fetchImpl: l, clock: () => t })
    await connect(m2)
    m2.setAuto({ on: true, privacy: 'public' })
    await m2.tick()
    t += 3600e3
    await m2.tick()
    expect(l.of('init')).toHaveLength(1)
    expect((await m2.status()).items[0].post).toMatchObject({ status: 'failed', error: 'uploadLimitExceeded' })
  })
  it('proses yükləmə ortasında öldü → 30 dəqiqədən sonra "unknown", yalnız sahib təkrar edə bilər', async () => {
    let t = T0
    const f = google()
    const m = mkYt(setup(), { fetchImpl: f, clock: () => t })
    await connect(m)
    m.setAuto({ on: true, privacy: 'public' })
    expect(m.uploadNow(GOOD).ok).toBe(true)                                // run() çağırılmır
    t += 31 * 60e3
    expect(await m.tick()).toBe(0)
    expect((await m.status()).items[0].post).toMatchObject({ status: 'unknown', error: 'interrupted' })
    expect(f.of('init')).toHaveLength(0)
    expect(await m.uploadNow(GOOD).run()).toBe(true)
  })
  it('HTTP: rollar, confirm, boş gövdə; connect başqa saytdan → 403; disconnect token və razılığı silir', async () => {
    const f = google()
    const m = mkYt(setup(), { fetchImpl: f })
    const adm = await adminApp(m, 'admin')
    try {
      expect((await fetch(`${adm.url}/api/admin/youtube`)).status).toBe(200)
      expect((await post(adm, '/api/admin/youtube/upload', { ...GOOD, confirm: true })).status).toBe(403)
      expect((await fetch(`${adm.url}/api/youtube/connect`, { redirect: 'manual' })).status).toBe(403)
    } finally { await adm.close() }
    const ed = await adminApp(m, 'editor')
    try { expect((await fetch(`${ed.url}/api/admin/youtube`)).status).toBe(403) } finally { await ed.close() }
    const srv = await adminApp(m, 'superadmin')
    try {
      expect((await post(srv, '/api/admin/youtube/upload')).status).toBe(400)
      expect((await post(srv, '/api/admin/youtube/auto', { on: true, privacy: 'public' })).status).toBe(400)
      expect((await fetch(`${srv.url}/api/youtube/connect`, { redirect: 'manual', headers: { 'Sec-Fetch-Site': 'cross-site' } })).status).toBe(403)
      const c = await fetch(`${srv.url}/api/youtube/connect`, { redirect: 'manual' })
      expect(c.status).toBe(302)
      const cookie = c.headers.get('set-cookie')
      expect(cookie).toMatch(/^__Host-mcc_youtube=[\w-]{22}; Path=\/; Max-Age=600; HttpOnly; Secure; SameSite=Lax$/)
      const state = new URL(c.headers.get('location')).searchParams.get('state')
      const cb = await fetch(`${srv.url}/api/youtube/callback?code=auth-code-1&state=${encodeURIComponent(state)}`, { redirect: 'manual', headers: { Cookie: cookie.split(';')[0] } })
      expect(cb.status).toBe(303)
      expect(cb.headers.get('location')).toBe('/account/panel?social=youtube.connected')
      expect((await post(srv, '/api/admin/youtube/auto', { confirm: true, on: true, privacy: 'public' })).status).toBe(200)
      expect((await post(srv, '/api/admin/youtube/disconnect', { confirm: true })).status).toBe(200)
      expect(f.of('revoke')).toHaveLength(1)
      expect(await (await fetch(`${srv.url}/api/admin/youtube`)).json()).toMatchObject({ connected: false, auto: null })
    } finally { await srv.close() }
  })
})

// ── Pinterest ──
const card = (i) => ({
  content: { kind: ['ayah', 'hadith', 'dua'][i], title: `Title ${i}`, ar: 'AR', text: `Text ${i}`, ref: `Ref ${i}`, link: `https://muslims.cc/en/x/${i}` },
  cards: { feed: Buffer.from(`jpeg-${i}`) },
})
function pinterestApi({ pins = [], boards = null } = {}) {
  const calls = []
  const fn = async (url, o = {}) => {
    const u = new URL(String(url))
    calls.push({ method: o.method, host: u.host, path: u.pathname, headers: o.headers, body: o.body })
    if (u.pathname === '/v5/oauth/token') return res(200, { access_token: 'pina_access-token', refresh_token: 'pinr_refresh-token', expires_in: 2592000, refresh_token_expires_in: 5184000, scope: pin.SCOPES.join(' ') })
    if (u.pathname === '/v5/user_account') return res(200, { username: 'muslimscc', account_type: 'BUSINESS' })
    if (u.pathname === '/v5/boards') return boards || res(200, { items: [{ id: '42', name: 'Quran', privacy: 'PUBLIC' }, { id: 'bad', name: 'x' }], bookmark: null })
    if (u.pathname === '/v5/pins') { const x = pins.length ? pins.shift() : res(201, { id: '777000111' }); if (x === 'net') throw new Error('network'); return x }
    return res(404, {})
  }
  fn.calls = calls
  fn.pins = () => calls.filter((c) => c.path === '/v5/pins').map((c) => JSON.parse(c.body))
  return fn
}
function mkPin(db, { fetchImpl = pinterestApi(), env = PENV, prepare = async (d, i) => card(i), log = silent() } = {}) {
  return pin.createPinterest({ db, cards: { prepare }, env, fetchImpl, now: () => T0, sleep: async () => {}, log })
}
const ONE = [{ slot: 'ayah', title: 'T', description: 'D' }]

describe('pinterest', () => {
  it('konfiqurasiya: sönülü hallar, sandbox, dil', () => {
    expect(pin.parseConfig({})).toMatchObject({ enabled: false, reason: 'disabled', lang: 'en', api: 'https://api.pinterest.com/v5' })
    expect(pin.parseConfig({ ...PENV, PINTEREST_APP_ID: 'abc' })).toMatchObject({ enabled: false, reason: 'bad_format' })
    expect(pin.parseConfig({ ...PENV, PINTEREST_SANDBOX: '1', PINTEREST_LANG: 'tr' })).toMatchObject({ enabled: true, api: 'https://api-sandbox.pinterest.com/v5', lang: 'tr' })
  })
  it('pin mətni kəsilmir: 800-ü keçirsə başlıq + mənbə', () => {
    const c = card(0).content
    expect(pin.pinText(c, 'en')).toMatchObject({ title: 'Title 0: Ref 0', description: 'Text 0\n\n— Ref 0', link: c.link })
    expect(pin.pinText({ ...c, text: 'x'.repeat(900) }, 'en').description).toBe('Title 0 — Ref 0')
  })
  it('yalnız işarələnmiş pinlər gedir, keçid serverdən; planlayıcı yoxdur; Pinterest məlumatı bazaya yazılmır', async () => {
    const db = setup()
    const f = pinterestApi()
    const m = mkPin(db, { fetchImpl: f })
    expect(m.tick).toBeUndefined()
    expect(m.publish({ boardId: '42', pins: ONE })).toEqual({ error: 'not_connected' })
    expect(await connect(m)).toBe('connected')
    const tok = f.calls[0]
    expect(tok.headers.Authorization).toBe(`Basic ${Buffer.from(`${PENV.PINTEREST_APP_ID}:${PENV.PINTEREST_APP_SECRET}`).toString('base64')}`)
    expect(tok.body).not.toContain(PENV.PINTEREST_APP_SECRET)
    expect(await m.boards()).toEqual({ username: 'muslimscc', business: true, boards: [{ id: '42', name: 'Quran', privacy: 'PUBLIC' }] })
    expect(m.publish({ boardId: 'x', pins: ONE })).toEqual({ error: 'board_required' })
    expect(m.publish({ boardId: '42', pins: [] })).toEqual({ error: 'bad_slot' })
    expect(m.publish({ boardId: '42', pins: [...ONE, ...ONE] })).toEqual({ error: 'bad_slot' })
    expect(m.publish({ boardId: '42', pins: [{ slot: 'ayah', title: 'x'.repeat(101), description: '' }] })).toEqual({ error: 'bad_text' })
    const out = m.publish({ boardId: '42', pins: [{ ...ONE[0], link: 'https://evil.example/' }] })
    expect(await out.run()).toBe(1)
    expect(f.pins()).toEqual([{
      board_id: '42', title: 'T', description: 'D', link: 'https://muslims.cc/en/x/0', alt_text: expect.any(String),
      media_source: { source_type: 'image_base64', content_type: 'image/jpeg', data: Buffer.from('jpeg-0').toString('base64') },
    }])
    expect(m.publish({ boardId: '42', pins: ONE })).toEqual({ error: 'already' })
    const raw = db.raw || db
    const dump = JSON.stringify([raw.prepare('SELECT * FROM social_state').all(), raw.prepare('SELECT * FROM social_posts').all()])
    expect(dump).not.toMatch(/777000111|muslimscc|pina_|pinr_|"42"/)
  })
  it('cavab itdi → "unknown"; trial xətası oxunaqlı kodla; sahib yenidən paylaşa bilər', async () => {
    const f = pinterestApi({ pins: ['net', res(403, { code: 29, message: 'Apps with Trial access may not create Pins in production' })] })
    const m = mkPin(setup(), { fetchImpl: f })
    await connect(m)
    expect(await m.publish({ boardId: '42', pins: ONE }).run()).toBe(0)
    expect(m.status().items[0].post).toEqual({ status: 'unknown', error: 'network' })
    expect(await m.publish({ boardId: '42', pins: ONE }).run()).toBe(0)
    expect(m.status().items[0].post).toEqual({ status: 'failed', error: 'trial_access' })
    expect(await m.publish({ boardId: '42', pins: ONE }).run()).toBe(1)
  })
  it('HTTP: sönülü → 404 / 409; rollar; kart şəkli; boş gövdə → 400', async () => {
    const off = await adminApp(mkPin(setup(), { env: {} }), 'superadmin')
    try {
      expect((await fetch(`${off.url}/api/pinterest/callback`, { redirect: 'manual' })).status).toBe(404)
      expect((await fetch(`${off.url}/api/pinterest/connect`, { redirect: 'manual' })).status).toBe(404)
      expect((await fetch(`${off.url}/api/admin/pinterest/cards`)).status).toBe(409)
      expect(await (await fetch(`${off.url}/api/admin/pinterest`)).json()).toMatchObject({ enabled: false, reason: 'disabled' })
    } finally { await off.close() }
    const m = mkPin(setup())
    const adm = await adminApp(m, 'admin')
    try { expect((await fetch(`${adm.url}/api/admin/pinterest/boards`)).status).toBe(403) } finally { await adm.close() }
    const srv = await adminApp(m, 'superadmin')
    try {
      expect((await post(srv, '/api/admin/pinterest/publish')).status).toBe(400)
      expect((await fetch(`${srv.url}/api/admin/pinterest/boards`)).status).toBe(409)
      const c = await (await fetch(`${srv.url}/api/admin/pinterest/cards`)).json()
      expect(c.items.map((x) => x.ready)).toEqual([true, true, true])
      const img = await fetch(`${srv.url}/api/admin/pinterest/card/hadith`)
      expect(img.headers.get('content-type')).toBe('image/jpeg')
      expect(await img.text()).toBe('jpeg-1')
      expect((await fetch(`${srv.url}/api/admin/pinterest/card/..%2Fx`)).status).toBe(404)
    } finally { await srv.close() }
  })
})
