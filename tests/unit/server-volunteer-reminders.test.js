// Server: məscid könüllüləri — növbə xatırlatması (server/volunteers.js)
//   • authz: girişsiz 401, CSRF, yazılmamış / başqasının yazılışı 404; razılıq tələb olunur; təsdiqsiz e-poçt / bağlı push yoxdur → 400
//   • validasiya: kanal, lead allowlist, tz, dil; gövdəsiz sorğu
//   • vaxt: saat qurşağı ilə hesablanır (yay vaxtı), növbəyə az qalıbsa dərhal; başlayıbsa 409
//   • planlayıcı: bir dəfə göndərir (e-poçt + push), başlamış növbə → skipped; "dayandır" keçidi (HMAC) — girişsiz, yalnız düzgün token
//   • yazılış ləğv olunanda xatırlatma CASCADE ilə silinir; ixrac; logda e-poçt yoxdur
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { require, express, listen } from './server-helpers.js'

const { openDb } = require('../../server/db.js')
const auth = require('../../server/auth.js')
const users = require('../../server/users.js')
const kit = require('../../server/communityKit.js')
const volunteers = require('../../server/volunteers.js')
const security = require('../../server/security.js')
const { createMailer, render } = require('../../server/mailer.js')

const PASS = 'yaxşı-uzun-şifrə-2026'
const ORIGIN = 'https://muslims.cc'
const H = { 'content-type': 'application/json', 'x-requested-with': 'fetch' }
const DAY = 86400000
const SECRET = 'test-secret-for-volunteer-reminders'
// 2026-12-20 08:00 UTC (Bakı 12:00)
let clock = Date.UTC(2026, 11, 20, 8, 0)
const dayPlus = (n) => new Date(clock + n * DAY).toISOString().slice(0, 10)

describe('saf köməkçilər', () => {
  it('zonedToUtc: saat qurşağı və yay vaxtı', () => {
    expect(volunteers.zonedToUtc('2026-12-22', '17:00', 'Asia/Baku')).toBe(Date.UTC(2026, 11, 22, 13, 0))
    expect(volunteers.zonedToUtc('2026-12-22', '', 'UTC')).toBe(Date.UTC(2026, 11, 22, 9, 0))          // saatsız → 09:00
    expect(volunteers.zonedToUtc('2026-07-01', '10:00', 'Europe/London')).toBe(Date.UTC(2026, 6, 1, 9, 0))   // BST
    expect(volunteers.zonedToUtc('2026-01-15', '10:00', 'Europe/London')).toBe(Date.UTC(2026, 0, 15, 10, 0))
    expect(volunteers.zonedToUtc('2026-12-22', '08:00', 'America/New_York')).toBe(Date.UTC(2026, 11, 22, 13, 0))
  })
  it('validReminder: kanal, lead, tz, dil, tiplər', () => {
    const ok = { email: true, push: false, lead: 60, tz: 'Asia/Baku', lang: 'az' }
    expect(volunteers.validReminder(ok)).toEqual(ok)
    expect(volunteers.validReminder({ ...ok, lang: 'de' }).lang).toBe('en')
    expect(volunteers.validReminder({ ...ok, email: false }).error).toBe('no_channel')
    expect(volunteers.validReminder({ ...ok, email: 'yes' }).error).toBe('bad_request')
    expect(volunteers.validReminder({ ...ok, lead: 61 }).error).toBe('bad_lead')
    expect(volunteers.validReminder({ ...ok, lead: '60' }).error).toBe('bad_lead')
    expect(volunteers.validReminder({ ...ok, tz: 'Mars/Base' }).error).toBe('bad_tz')
    expect(volunteers.validReminder({ ...ok, consent: 'true' }).error).toBe('bad_request')
    for (const b of [null, undefined, [], 'x']) expect(volunteers.validReminder(b).error).toBe('bad_request')
    expect(volunteers.REMIND_LEADS).toEqual([60, 180, 1440])
  })
  it('məktub şablonu 5 dildə: başlıq, yer, tarix, saat, "dayandır" + List-Unsubscribe', () => {
    for (const l of ['az', 'en', 'ru', 'tr', 'ar']) {
      const m = render('volunteerShift', l, { name: 'İftar süfrəsi', place: 'Əbu Bəkr məscidi', date: '22 dekabr 2026', time: '17:00', url: 'https://muslims.cc/volunteers', unsubUrl: 'https://muslims.cc/api/volunteers/reminder/unsubscribe?t=x' })
      expect(m.text, l).toContain('İftar süfrəsi')
      expect(m.text, l).toContain('Əbu Bəkr məscidi')
      expect(m.text, l).toContain('17:00')
      expect(m.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
    }
    expect(render('volunteerShift', 'en', { name: '<script>', place: 'x', date: 'd', time: '' }).html).not.toContain('<script>')
  })
})

describe('HTTP', { timeout: 30000 }, () => {
  let srv, db, store, R
  const mail = []
  const pushes = []
  const linked = new Set()
  const logs = []
  beforeAll(async () => {
    db = openDb(':memory:')
    const authStore = auth.createAuthStore(db)
    store = users.createUsersStore(db)
    const allowedOrigins = [ORIGIN]
    const requireAdmin = auth.createRequireAdmin({ legacyLogin: true, store: authStore, allowedOrigins })
    const app = express()
    app.set('trust proxy', 1)
    const mailer = createMailer({ apiKey: '', onMessage: (m) => mail.push(m) })
    const ur = users.createUsersRouter({
      db, store, requireAdmin, allowedOrigins, publicOrigin: ORIGIN, webauthn: {}, googleVerify: async () => null, mailer, now: () => clock,
      limits: { loginEmail: 1000, loginIp: 1000, register: 1000, forgotIp: 1000, forgotEmail: 1000, token: 1000, userAction: 1000 },
    })
    app.use('/api', ur)
    const requireEditor = kit.createRequireEditor({ requireAdmin, adminRoleOf: store.adminRole })
    const optionalUser = kit.createOptionalUser({ usersStore: store, cookieName: users.USER_COOKIE, now: () => clock })
    const log = { error: (...a) => logs.push(a.join(' ')), warn: (...a) => logs.push(a.join(' ')) }
    R = volunteers.createVolunteersRouter({
      db, requireUser: ur.requireUser, requireEditor, optionalUser, now: () => clock, mailer, secret: () => SECRET, publicOrigin: ORIGIN, log,
      pushSubsOf: (uid) => (linked.has(uid) ? [{ endpoint: `https://fcm.googleapis.com/fcm/send/u${uid}`, keys: { p256dh: 'p', auth: 'a' } }] : []),
      pushSend: async (subs, msg) => { pushes.push({ subs, msg }); return { successCount: subs.length } },
    })
    app.use('/api', R)
    const sec = security.createSecurity({ db, totpKey: '', publicOrigin: ORIGIN, mailer })
    app.use('/api', security.createSecurityRouter({ security: sec, usersStore: store, requireUser: ur.requireUser, mailer, publicOrigin: ORIGIN, sources: { volunteers: R } }))
    srv = await listen(app)
  })
  afterAll(() => srv.close())

  const call = (path, { method = 'POST', body, raw, cookie, headers = H } = {}) => fetch(srv.url + path, {
    method, headers: { ...headers, ...(cookie ? { cookie } : {}) }, body: raw !== undefined ? raw : body === undefined ? undefined : JSON.stringify(body),
  })
  const get = (path, cookie) => call(path, { method: 'GET', cookie, headers: {} })
  const put = (id, body, cookie, headers = H) => call(`/api/volunteers/${id}/reminder`, { method: 'PUT', body, cookie, headers })
  const cookieOf = (r) => (r.headers.getSetCookie() || []).map((c) => c.split(';')[0]).find((c) => c.startsWith(users.USER_COOKIE + '=')) || ''
  let n = 0
  const signup = async (displayName = 'Əli', { verified = true } = {}) => {
    const email = `vr${++n}@example.com`
    const r = await call('/api/auth/register', { body: { email, password: PASS, displayName, lang: 'az' } })
    const j = await r.json()
    if (verified) store.markVerified(j.user.id)
    return { cookie: cookieOf(r), id: j.user.id, email }
  }
  const role = (u, r, mid = null) => store.setUserRole(u.id, r, mid, { kind: 'script', id: null }, clock)
  const need = async (over = {}) => {
    const rep = await signup('Rep'); role(rep, 'mosque_rep', `m${n}`)
    const r = await call('/api/volunteers', { cookie: rep.cookie, body: { title: 'İftar süfrəsi', description: '', date: dayPlus(2), time: '17:00', slots: 5, mosqueName: 'Əbu Bəkr məscidi', ...over } })
    return (await r.json()).item
  }
  const REM = { email: true, push: false, lead: 1440, tz: 'Asia/Baku', lang: 'az' }

  it('authz + CSRF: girişsiz 401; X-Requested-With yoxdur 403; yazılmamış 404; başqa istifadəçi digərinin xatırlatmasını silə bilmir', async () => {
    const item = await need()
    expect((await put(item.id, { ...REM, consent: true })).status).toBe(401)
    const a = await signup(), b = await signup()
    expect((await put(item.id, { ...REM, consent: true }, a.cookie, { 'content-type': 'application/json' })).status).toBe(403)
    expect((await put(item.id, { ...REM, consent: true }, a.cookie)).status).toBe(404)          // yazılmayıb
    expect((await put(999999, { ...REM, consent: true }, a.cookie)).status).toBe(404)
    expect((await put('abc', { ...REM, consent: true }, a.cookie)).status).toBe(404)
    await call(`/api/volunteers/${item.id}/signup`, { cookie: a.cookie, body: {} })
    expect((await put(item.id, { ...REM, consent: true }, a.cookie)).status).toBe(200)
    expect((await call(`/api/volunteers/${item.id}/reminder`, { method: 'DELETE', cookie: b.cookie })).status).toBe(404)
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM volunteer_reminders WHERE need_id = ?').get(item.id).n).toBe(1)
  })

  it('validasiya: razılıq, gövdəsiz, kanal; təsdiqsiz e-poçt; bağlı push yoxdur', async () => {
    const item = await need()
    const u = await signup()
    await call(`/api/volunteers/${item.id}/signup`, { cookie: u.cookie, body: {} })
    expect((await (await put(item.id, REM, u.cookie)).json()).code).toBe('consent_required')
    expect((await call(`/api/volunteers/${item.id}/reminder`, { method: 'PUT', cookie: u.cookie, raw: '' })).status).toBe(400)
    expect((await call(`/api/volunteers/${item.id}/reminder`, { method: 'PUT', cookie: u.cookie, raw: '{bad' })).status).toBe(400)
    expect((await (await put(item.id, { ...REM, email: false, consent: true }, u.cookie)).json()).code).toBe('no_channel')
    expect((await (await put(item.id, { ...REM, lead: 5, consent: true }, u.cookie)).json()).code).toBe('bad_lead')
    expect((await (await put(item.id, { ...REM, tz: '../etc', consent: true }, u.cookie)).json()).code).toBe('bad_tz')
    expect((await (await put(item.id, { ...REM, email: false, push: true, consent: true }, u.cookie)).json()).code).toBe('no_push')
    const nv = await signup('Təsdiqsiz', { verified: false })
    // təsdiqsiz hesab yazıla bilməz (verify_email) — birbaşa DB ilə yazılış yaradılır
    db.raw.prepare('INSERT INTO volunteer_signups (need_id, user_id, name, share_email, created_at) VALUES (?, ?, ?, 0, ?)').run(item.id, nv.id, 'X', clock)
    expect((await (await put(item.id, { ...REM, consent: true }, nv.cookie)).json()).code).toBe('verify_email')
    const big = await call(`/api/volunteers/${item.id}/reminder`, { method: 'PUT', cookie: u.cookie, raw: JSON.stringify({ ...REM, pad: 'x'.repeat(5000) }) })
    expect(big.status).toBe(413)
  })

  it('vaxt: 1 gün əvvəl (Bakı); növbəyə az qalıbsa — dərhal; başlayıbsa 409; /mine-də görünür', async () => {
    const item = await need({ date: dayPlus(2), time: '17:00' })
    const u = await signup()
    await call(`/api/volunteers/${item.id}/signup`, { cookie: u.cookie, body: {} })
    const r = await (await put(item.id, { ...REM, consent: true }, u.cookie)).json()
    const start = Date.parse(`${dayPlus(2)}T13:00:00Z`)
    expect(r.reminder).toMatchObject({ email: true, push: false, lead: 1440, tz: 'Asia/Baku', status: 'pending', dueAt: start - DAY })
    // Dəyişiklik razılıqsız (artıq var)
    linked.add(u.id)
    const r2 = await (await put(item.id, { ...REM, push: true, lead: 60 }, u.cookie)).json()
    expect(r2.reminder).toMatchObject({ push: true, lead: 60, dueAt: start - 3600e3 })
    const mine = await (await get('/api/volunteers/mine', u.cookie)).json()
    expect(mine.items.find((x) => x.id === item.id).reminder).toMatchObject({ push: true, lead: 60 })
    expect(mine.reminders).toMatchObject({ leads: [60, 180, 1440], emailVerified: true, pushLinked: true })

    const soon = await need({ date: dayPlus(0), time: '13:00' })       // Bakı 13:00 = 09:00 UTC, indi 08:00 UTC
    await call(`/api/volunteers/${soon.id}/signup`, { cookie: u.cookie, body: {} })
    expect((await (await put(soon.id, { ...REM, lead: 1440, consent: true }, u.cookie)).json()).reminder.dueAt).toBe(clock)
    const past = await need({ date: dayPlus(0), time: '10:00' })        // Bakı 10:00 = 06:00 UTC — başlayıb
    await call(`/api/volunteers/${past.id}/signup`, { cookie: u.cookie, body: {} })
    expect((await (await put(past.id, { ...REM, consent: true }, u.cookie)).json()).code).toBe('too_late')
  })

  it('planlayıcı: vaxtı çatanda bir dəfə — e-poçt (dayandır keçidi ilə) + push; logda e-poçt yoxdur; dayandır keçidi işləyir', async () => {
    const item = await need({ date: dayPlus(1), time: '09:00' })
    const u = await signup('Könüllü')
    linked.add(u.id)
    await call(`/api/volunteers/${item.id}/signup`, { cookie: u.cookie, body: {} })
    await put(item.id, { email: true, push: true, lead: 180, tz: 'UTC', lang: 'en', consent: true }, u.cookie)
    const due = Date.parse(`${dayPlus(1)}T06:00:00Z`)
    mail.length = 0; pushes.length = 0
    await R.tick(due - 60e3)
    expect(mail.filter((m) => m.to === u.email)).toHaveLength(0)
    await R.tick(due)
    const mine = mail.filter((m) => m.to === u.email)
    expect(mine).toHaveLength(1)
    expect(mine[0].subject).toMatch(/^Reminder: your volunteer shift/)
    expect(mine[0].text).toContain('İftar süfrəsi')
    expect(pushes.some((p) => p.subs[0].endpoint.endsWith(`u${u.id}`) && p.msg.data.tag === `volunteer-${item.id}` && p.msg.data.url === `${ORIGIN}/en/volunteers`)).toBe(true)
    await R.tick(due + 60e3)
    expect(mail.filter((m) => m.to === u.email)).toHaveLength(1)                 // təkrar yoxdur
    expect(db.raw.prepare('SELECT status FROM volunteer_reminders WHERE need_id = ? AND user_id = ?').get(item.id, u.id).status).toBe('sent')
    expect(logs.join('\n')).not.toContain(u.email)

    // "dayandır" keçidi: yanlış token 400; GET yalnız təsdiq; POST silir
    const unsub = mine[0].headers['List-Unsubscribe'].slice(1, -1)
    const tok = new URL(unsub).searchParams.get('t')
    expect((await fetch(`${srv.url}/api/volunteers/reminder/unsubscribe?t=${tok.slice(0, -1)}x`)).status).toBe(400)
    const g = await fetch(`${srv.url}/api/volunteers/reminder/unsubscribe?t=${tok}`)
    expect(g.status).toBe(200)
    expect(g.headers.get('content-security-policy')).toMatch(/default-src 'none'/)
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM volunteer_reminders WHERE need_id = ? AND user_id = ?').get(item.id, u.id).n).toBe(1)
    const p = await fetch(`${srv.url}/api/volunteers/reminder/unsubscribe`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `t=${tok}&List-Unsubscribe=One-Click` })
    expect(await p.json()).toEqual({ ok: true })
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM volunteer_reminders WHERE need_id = ? AND user_id = ?').get(item.id, u.id).n).toBe(0)
    // yazılış qalır
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM volunteer_signups WHERE need_id = ? AND user_id = ?').get(item.id, u.id).n).toBe(1)
  })

  it('başlamış növbə → skipped (göndərilmir); yazılış ləğv olunanda xatırlatma silinir (CASCADE); ixrac', async () => {
    const item = await need({ date: dayPlus(1), time: '09:00' })
    const u = await signup()
    await call(`/api/volunteers/${item.id}/signup`, { cookie: u.cookie, body: {} })
    await put(item.id, { ...REM, tz: 'UTC', lead: 60, consent: true }, u.cookie)
    expect(R.exportUser(u.id).reminders[0]).toMatchObject({ needId: item.id, email: true, lead: 60 })
    mail.length = 0
    await R.tick(Date.parse(`${dayPlus(1)}T09:30:00Z`))                       // server dayanmışdı — növbə başlayıb
    expect(mail.filter((m) => m.to === u.email)).toHaveLength(0)
    expect(db.raw.prepare('SELECT status FROM volunteer_reminders WHERE need_id = ? AND user_id = ?').get(item.id, u.id).status).toBe('skipped')
    expect((await call(`/api/volunteers/${item.id}/signup`, { method: 'DELETE', cookie: u.cookie })).status).toBe(200)
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM volunteer_reminders WHERE need_id = ? AND user_id = ?').get(item.id, u.id).n).toBe(0)
    expect(R.exportUser(u.id).reminders).toEqual([])
  })

  it('özüm söndürürəm: DELETE → silinir, ikinci dəfə 404', async () => {
    const item = await need()
    const u = await signup()
    await call(`/api/volunteers/${item.id}/signup`, { cookie: u.cookie, body: {} })
    await put(item.id, { ...REM, consent: true }, u.cookie)
    expect(R.exportUser(u.id).reminders).toHaveLength(1)
    expect((await call(`/api/volunteers/${item.id}/reminder`, { method: 'DELETE', cookie: u.cookie })).status).toBe(200)
    expect((await call(`/api/volunteers/${item.id}/reminder`, { method: 'DELETE', cookie: u.cookie })).status).toBe(404)
  })
})
