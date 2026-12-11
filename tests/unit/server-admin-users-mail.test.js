// Server: admin panelinin yeni "İstifadəçilər" ekranı (server/users.js) + xülasə (server/adminSummary.js)
//   • istifadəçiyə göndərilən məktublar — campaign_sends (alıcı başına sətir), növ (bir nəfər / seçilmişlər / hamı), status
//   • siyahıda məktub sayı + "məktub göndərilib" süzgəci — yalnız baş admin; admin görmür, editor 403, sessiyasız 401
//   • yeni süzgəclər (rol, qeydiyyat dövrü, son giriş, vəziyyət) allowlist-dən; SQL inyeksiyası keçmir
//   • istifadəçi kartında sirr yoxdur (şifrə heşi, token)
//   • imtina etmiş / təsdiqlənməmiş istifadəçiyə birbaşa məktub da getmir (mailCampaigns.js qaydası)
//   • göndərən ünvanı: hər məktub noreply@muslims.cc-dən (mailer.js DEFAULT_FROM, heç bir yol dəyişmir)
//   • xülasə: sahələr rola görə (editor — yalnız nişanlar; admin — yeni qeydiyyat; superadmin — son kampaniya, tərcümə təklifləri)
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { require, express, listen } from './server-helpers.js'

const { openDb } = require('../../server/db.js')
const auth = require('../../server/auth.js')
const users = require('../../server/users.js')
const { createMailer } = require('../../server/mailer.js')
const mc = require('../../server/mailCampaigns.js')
const { createAdminSummaryRouter } = require('../../server/adminSummary.js')

const ORIGIN = 'https://muslims.cc'
const ADMIN_PASS = 'admin-paneli-şifrəsi-123'
const SECRET = 'test-secret-0123456789abcdef'
const H = { 'content-type': 'application/json', 'x-requested-with': 'fetch' }
const DAY = 86400e3
const single = (subject = 'Salam') => ({ mode: 'single', header: 'text', versions: { az: { subject, body: 'Mətn', ctaLabel: '', ctaUrl: '' } } })

describe('admin: istifadəçilər + məktub tarixçəsi + xülasə', () => {
  let srv, db, store, authStore, router
  const clock = Date.UTC(2026, 11, 10, 12)
  const now = () => clock
  const mail = []
  const ids = {}
  beforeAll(async () => {
    db = openDb(':memory:')
    authStore = auth.createAuthStore(db)
    store = users.createUsersStore(db)
    for (const email of ['owner@muslims.cc', 'admin@muslims.cc', 'editor@muslims.cc']) await authStore.createAdmin(email, ADMIN_PASS)
    store.setAdminRole('owner@muslims.cc', 'superadmin')
    store.setAdminRole('editor@muslims.cc', 'editor')
    const allowedOrigins = [ORIGIN]
    const requireAdmin = auth.createRequireAdmin({ legacyLogin: true, store: authStore, allowedOrigins })
    const mailer = createMailer({ apiKey: '', onMessage: (m) => mail.push(m) })
    const app = express()
    app.use('/api', auth.createAuthRouter({ legacyLogin: true, store: authStore, requireAdmin, allowedOrigins, adminRoleOf: store.adminRole }))
    app.use('/api', users.createUsersRouter({ db, store, requireAdmin, allowedOrigins, publicOrigin: ORIGIN, mailer, now }))
    router = mc.createMailCampaignsRouter({
      db, requireAdmin, adminRoleOf: store.adminRole, mailer, secret: SECRET, publicOrigin: ORIGIN, now,
      gapMs: 0, allowFastGap: true, allowDisabledMailer: true, sleep: async () => {}, log: { error() {}, info() {}, warn() {} },
    })
    app.use('/api', router)
    app.use('/api', createAdminSummaryRouter({ db, requireAdmin, adminRoleOf: store.adminRole, now, sources: { errors: () => 4 } }))
    srv = await listen(app)
    const ins = db.raw.prepare('INSERT INTO users (email, email_verified, pass_hash, display_name, role, created_at, updated_at, disabled, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    const add = (key, { verified = 1, role = 'user', created = clock - 100 * DAY, login = null, disabled = 0 } = {}) => {
      ids[key] = Number(ins.run(`${key}@example.com`, verified, 'scrypt$secret-hash', key, role, created, created, disabled, login).lastInsertRowid)
    }
    add('ali', { created: clock - 2 * DAY, login: clock - DAY })
    add('vali', { created: clock - 40 * DAY, login: clock - 200 * DAY })
    add('rep', { role: 'mosque_rep' })
    add('fresh', { verified: 0, created: clock - 3600e3 })
    add('quiet')
    router.store.optout(ids.quiet, clock)
  })
  afterAll(() => srv && srv.close())

  const call = (path, { method = 'POST', body, cookie, headers = H } = {}) => fetch(srv.url + path, {
    method, headers: { ...headers, ...(cookie ? { cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body),
  })
  const get = (path, cookie) => call(path, { method: 'GET', cookie, headers: {} })
  const cookieOf = (r) => (r.headers.getSetCookie() || []).map((c) => c.split(';')[0]).find((c) => c.startsWith(auth.COOKIE_NAME + '=')) || ''
  const login = async (email) => cookieOf(await call('/api/admin/login', { body: { email, password: ADMIN_PASS } }))
  const send = async (cookie, recipients, subject) => {
    const a = await (await call('/api/admin/mail/audience', { cookie, body: { recipients } })).json()
    const r = await call('/api/admin/mail/campaigns', { cookie, body: { content: single(subject), recipients, confirmCount: a.count } })
    return { status: r.status, json: await r.json() }
  }

  it('bir nəfərə və seçilmişlərə məktub → alıcı başına qeyd, kartda tarixçə (növ, status, mövzu), siyahıda say', async () => {
    const sa = await login('owner@muslims.cc')
    expect((await send(sa, { mode: 'one', ids: [ids.ali] }, 'Şəxsi məktub')).status).toBe(201)
    expect((await send(sa, { mode: 'selected', ids: [ids.ali, ids.vali] }, 'Seçilmişlərə')).status).toBe(201)
    await router.tick()
    // Göndərən ünvanı dəyişmir: mailer.send-ə "from" ötürülmür, createMailer-in susmaya görə dəyəri qalır
    expect(mail.filter((m) => m.kind === 'campaign').map((m) => m.to).sort()).toEqual(['ali@example.com', 'ali@example.com', 'vali@example.com'])
    expect(mail.every((m) => !('from' in m))).toBe(true)

    const d = await (await get(`/api/admin/users/${ids.ali}`, sa)).json()
    expect(d.user).toMatchObject({ email: 'ali@example.com', mailCount: 2, hasPassword: true, providers: [], passkeys: 0, activeSessions: 0 })
    expect(d.mails.map((m) => [m.subject, m.kind, m.status])).toEqual([['Seçilmişlərə', 'selected', 'sent'], ['Şəxsi məktub', 'direct', 'sent']])
    expect(d.mails[0]).toMatchObject({ recipients: 2, lang: 'az' })
    expect(JSON.stringify(d)).not.toMatch(/scrypt|secret-hash|pass_hash|token/i)

    const list = await (await get('/api/admin/users?sort=mails&dir=desc', sa)).json()
    expect(list.users[0]).toMatchObject({ email: 'ali@example.com', mailCount: 2 })
    expect(list.users.find((u) => u.email === 'vali@example.com').mailCount).toBe(1)
    const mailed = await (await get('/api/admin/users?mailed=1&sort=email&dir=asc', sa)).json()
    expect(mailed.users.map((u) => u.email)).toEqual(['ali@example.com', 'vali@example.com'])
    const notMailed = await (await get('/api/admin/users?mailed=0', sa)).json()
    expect(notMailed.total).toBe(3)
  })

  it('növbədəki məktub "queued", ləğv olunan "cancelled"; imtina edən / təsdiqlənməmiş üçün birbaşa məktub yaradılmır', async () => {
    const sa = await login('owner@muslims.cc')
    const c = await send(sa, { mode: 'one', ids: [ids.vali] }, 'Gözləyən')
    expect(c.status).toBe(201)
    let d = await (await get(`/api/admin/users/${ids.vali}`, sa)).json()
    expect(d.mails[0]).toMatchObject({ subject: 'Gözləyən', status: 'queued', kind: 'direct' })
    await call(`/api/admin/mail/campaigns/${c.json.campaign.id}/cancel`, { cookie: sa })
    d = await (await get(`/api/admin/users/${ids.vali}`, sa)).json()
    expect(d.mails[0].status).toBe('cancelled')
    expect(d.user.mailCount).toBe(1)   // yalnız göndərilənlər sayılır

    for (const key of ['quiet', 'fresh']) {
      const a = await (await call('/api/admin/mail/audience', { cookie: sa, body: { recipients: { mode: 'one', ids: [ids[key]] } } })).json()
      expect(a.count, key).toBe(0)
      const r = await call('/api/admin/mail/campaigns', { cookie: sa, body: { content: single(), recipients: { mode: 'one', ids: [ids[key]] }, confirmCount: 1 } })
      expect(r.status, key).toBe(400)
      expect((await r.json()).code).toBe('no_recipients')
    }
  })

  it('icazə: admin məktub sayını/tarixçəni görmür, editor 403, sessiyasız 401; naməlum id 404', async () => {
    const ad = await login('admin@muslims.cc')
    const ed = await login('editor@muslims.cc')
    const list = await (await get('/api/admin/users?mailed=1&sort=mails', ad)).json()
    expect(list.total).toBe(5)                     // mailed süzgəci adminə tətbiq olunmur
    expect(list.sort).toBe('id')
    expect(list.users.every((u) => !('mailCount' in u))).toBe(true)
    const d = await (await get(`/api/admin/users/${ids.ali}`, ad)).json()
    expect(d.mails).toBeNull()
    expect('mailCount' in d.user).toBe(false)
    expect((await get(`/api/admin/users/${ids.ali}`, ed)).status).toBe(403)
    expect((await get(`/api/admin/users/${ids.ali}`)).status).toBe(401)
    expect((await get('/api/admin/users/999999', ad)).status).toBe(404)
    expect((await get('/api/admin/users/abc', ad)).status).toBe(404)
    // Rol dəyişəndə cavabda da say yoxdur
    const r = await (await call(`/api/admin/users/${ids.rep}/role`, { cookie: ad, body: { role: 'user' } })).json()
    expect(r.ok).toBe(true)
    expect('mailCount' in r.user).toBe(false)
    await call(`/api/admin/users/${ids.rep}/role`, { cookie: ad, body: { role: 'mosque_rep', mosqueId: 'baku-1' } })
  })

  it('süzgəclər: rol, qeydiyyat dövrü, son giriş, vəziyyət; allowlist-dən kənar dəyər yox sayılır', async () => {
    const ad = await login('admin@muslims.cc')
    const emails = async (qs) => (await (await get(`/api/admin/users?${qs}&sort=email&dir=asc`, ad)).json()).users.map((u) => u.email)
    expect(await emails('role=mosque_rep')).toEqual(['rep@example.com'])
    expect(await emails('joined=7')).toEqual(['ali@example.com', 'fresh@example.com'])
    expect(await emails('joined=1')).toEqual(['fresh@example.com'])
    expect(await emails('active=7')).toEqual(['ali@example.com'])
    expect(await emails('active=idle')).toEqual(['fresh@example.com', 'quiet@example.com', 'rep@example.com', 'vali@example.com'])
    expect(await emails('active=never')).toEqual(['fresh@example.com', 'quiet@example.com', 'rep@example.com'])
    expect(await emails('status=optout')).toEqual(['quiet@example.com'])
    expect(await emails('status=mailable')).toEqual(['ali@example.com', 'rep@example.com', 'vali@example.com'])
    expect(await emails('role=root&joined=99&active=%27%20OR%201=1--&status=x')).toHaveLength(5)
  })

  it('xülasə: editor — nişanlar; admin — yeni qeydiyyat; superadmin — son kampaniya; sessiyasız 401', async () => {
    db.addDoc('feedback', { page: '/', kind: 'text', text: 'x', status: 'new' }, clock)
    db.addDoc('feedback', { page: '/', kind: 'text', text: 'y', status: 'done' }, clock)
    const before = await (await get('/api/admin/summary', await login('editor@muslims.cc'))).json()
    expect(before.today).toBeNull()                 // statistika cədvəli hələ yoxdur
    db.raw.exec('CREATE TABLE analytics_days (day TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0, visitors INTEGER NOT NULL DEFAULT 0)')
    db.raw.exec('INSERT INTO analytics_days (day, views, visitors) VALUES (\'2026-12-10\', 120, 45)')
    const ed =await (await get('/api/admin/summary', await login('editor@muslims.cc'))).json()
    expect(ed.badges).toMatchObject({ feedback: 1, errors: 4 })
    expect(ed.today).toEqual({ visitors: 45, views: 120 })
    expect(ed.users).toBeNull()
    expect(ed.lastCampaign).toBeNull()
    expect('i18nSuggest' in ed.badges).toBe(false)
    const ad = await (await get('/api/admin/summary', await login('admin@muslims.cc'))).json()
    expect(ad.users).toEqual({ today: 1, week: 2, total: 5 })
    expect(ad.lastCampaign).toBeNull()
    const sa = await (await get('/api/admin/summary', await login('owner@muslims.cc'))).json()
    expect(sa.lastCampaign).toMatchObject({ subject: 'Gözləyən', status: 'cancelled', recipientCount: 1 })
    // Cədvəl yoxdursa (modul açılmayıb) — null, rəqəm uydurulmur
    expect(sa.badges.i18nSuggest).toBeNull()
    expect(sa.badges.moderation).toBeNull()
    expect(JSON.stringify(sa)).not.toMatch(/@example\.com/)
    expect((await get('/api/admin/summary')).status).toBe(401)
  })

  it('mailer: susmaya görə göndərən noreply@muslims.cc (Resend sorğusunun gövdəsi)', async () => {
    const bodies = []
    const m = createMailer({ apiKey: 'k', fetchImpl: async (url, o) => { bodies.push(JSON.parse(o.body)); return { ok: true } } })
    await m.send({ to: 'a@example.com', subject: 's', text: 't', html: '<p>t</p>', kind: 'campaign', from: 'evil@example.com' })
    expect(bodies[0].from).toBe('Muslims.cc <noreply@muslims.cc>')
  })
})
