// Server: admin paneli → Təhlükəsizlik (server/adminSecurity.js).
// • Mərkəzi jurnal qarmağı: requireAdmin-dən keçən vəziyyət dəyişən sorğu yazılır; GET / 4xx / girişsiz — yox;
//   xülasədə şifrə, token, məktub mətni YOXDUR (yalnız mövzu, başlıq, sahə adları); role_audit eyni siyahıda (UNION, təkrarsız).
// • Görünürlük: superadmin — hamı; admin — özü + redaktorlar; redaktor — 403; girişsiz — 401; CSRF.
// • Uğursuz girişlər: naməlum e-poçt maskalı, mövcud hesab — e-poçt; IP saxlanmır (etiket).
// • Bloklananlar: limitə düşən e-poçt siyahıda; "bloku aç" yalnız superadmin, sonra giriş yenə mümkündür.
// • Sessiyanı ləğv etmək onu HƏQİQƏTƏN öldürür (növbəti sorğu 401); cari sessiya — confirmCurrent; "digərlərindən çıx".
// • Saxlanma (purge), ixrac/xülasə, hesab silinəndə kimlik keçidi silinir.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { require, express, listen } from './server-helpers.js'

const { openDb } = require('../../server/db.js')
const auth = require('../../server/auth.js')
const users = require('../../server/users.js')
const sec = require('../../server/security.js')
const ssoLib = require('../../server/adminSso.js')
const lib = require('../../server/adminSecurity.js')

const ORIGIN = 'https://muslims.cc'
const H = { 'content-type': 'application/json', 'x-requested-with': 'fetch' }
const silent = { info() {}, error() {}, warn() {} }
const PASS = 'sayt-şifrəsi-uzun-1'

describe('adminSecurity: classify / summarize / maskEmail', () => {
  it('marşrutları tanıyır, role_audit və oxu əməliyyatlarını keçir', () => {
    expect(lib.classify('PUT', '/api/admin/content/hadiths/abc')).toMatchObject({ action: 'content.update', category: 'content', targetType: 'hadiths', targetId: 'abc' })
    expect(lib.classify('DELETE', '/api/admin/content/hadiths/abc').action).toBe('content.delete')
    expect(lib.classify('POST', '/api/admin/users/5/role')).toBeNull()
    expect(lib.classify('POST', '/api/admin/mail/preview')).toBeNull()
    expect(lib.classify('POST', '/api/send-notification').category).toBe('push')
    expect(lib.classify('POST', '/api/admin/new-thing/12345/do')).toMatchObject({ action: 'post:admin/new-thing/:id/do', category: 'other', targetId: '12345' })
    expect(lib.classify('POST', '/other')).toBeNull()
  })
  it('xülasə yalnız icazəli açarlardır — sirr / mətn yoxdur', () => {
    const info = lib.classify('PATCH', '/api/admin/content/books/x1')
    const s = lib.summarize(info, { title: { az: 'Kitab', en: 'Book' }, password: 'p4ss', token: 'tok', body: 'uzun mətn', status: 'done', secretKey: 1 }, null)
    expect(s).toMatchObject({ title: 'Kitab', status: 'done' })
    expect(s.fields).toEqual(['title', 'body', 'status'])
    expect(JSON.stringify(s)).not.toMatch(/p4ss|tok"|uzun mətn/)
    const m = lib.summarize(lib.classify('POST', '/api/admin/mail/campaigns'), { content: { fallback: 'az', versions: { az: { subject: 'Salam', body: 'GİZLİ MƏTN' } } }, recipients: { mode: 'all', ids: [1, 2] } }, null)
    expect(m).toEqual({ subject: 'Salam', langs: ['az'], recipients: 'all' })
  })
  it('maskEmail', () => {
    expect(lib.maskEmail('John.Doe@gmail.com')).toBe('j***@g***.com')
    expect(lib.maskEmail('x')).toBe('***')
  })
})

describe('adminSecurity: HTTP', () => {
  let db, srv, usersStore, security, sso, adminSec, usersRouter
  let T = Date.now()
  const clock = () => T
  const T0 = Date.now() - 10 * 60_000

  async function siteUser(email, role, { twoFactor = true } = {}) {
    const id = usersStore.createUser({ email, passHash: await auth.hashPassword(PASS, { min: 10 }) }, T0)
    if (role !== 'user') usersStore.setUserRole(id, role, null, { kind: 'script', id: null }, T0)
    if (twoFactor) {
      const key = sec.base32Decode(security.store.totpBegin('user', id, T0 + 1000))
      expect(security.store.totpConfirm('user', id, sec.totp(key, T0 + 1000), T0 + 1000)).toBeTruthy()
    }
    const token = usersStore.createSession(id, 'Chrome · Windows', T0 + 2000)
    return { id, email, cookie: `${users.USER_COOKIE}=${token}`, token }
  }
  const newSession = (u) => `${users.USER_COOKIE}=${usersStore.createSession(u.id, 'Firefox · Android', T0 + 3000)}`
  const get = (path, cookie = '') => fetch(srv.url + path, { headers: { ...H, cookie } })
  const send = (method, path, cookie, body, headers = H) => fetch(srv.url + path, { method, headers: { ...headers, cookie }, body: body === undefined ? undefined : JSON.stringify(body) })
  const post = (path, cookie, body, headers) => send('POST', path, cookie, body, headers)

  let S, A, B, E, plain
  beforeAll(async () => {
    db = openDb(':memory:')
    const authStore = auth.createAuthStore(db)
    usersStore = users.createUsersStore(db)
    security = sec.createSecurity({ db, mailer: { sendTemplate() {} }, log: silent })
    sso = ssoLib.createAdminSso({ db, usersStore, security, log: silent })
    const siteSso = { resolve: (req, res) => sso.resolve(req, res), audit: (req, r) => { sso.audit(req, r); adminSec.seen(req, r) } }
    const requireAdmin = auth.createRequireAdmin({ store: authStore, allowedOrigins: [ORIGIN], siteSso })
    const app = express()
    app.set('trust proxy', 1)
    app.use((req, res, next) => adminSec.auditMiddleware(req, res, next))
    usersRouter = users.createUsersRouter({
      db, store: usersStore, requireAdmin, allowedOrigins: [ORIGIN], webauthn: {}, security, limits: { loginEmail: 3, loginIp: 100 },
      hooks: { loginFailed: (req, f) => adminSec.recordFailure(req, f), beforeDeleteUser: (id) => adminSec.deleteUserData(id) },
    })
    adminSec = lib.createAdminSecurity({
      db, usersStore, adminRoleOf: usersStore.adminRole, now: clock, log: silent,
      limiters: () => ({ loginEmail: { limiter: usersRouter.limiters.loginEmail, kind: 'account' }, loginIp: { limiter: usersRouter.limiters.loginIp, kind: 'ip' } }),
    })
    app.use('/api', auth.createAuthRouter({ store: authStore, requireAdmin, allowedOrigins: [ORIGIN], adminRoleOf: usersStore.adminRole, security }))
    app.use('/api', usersRouter)
    app.use('/api', adminSec.router({ requireAdmin }))
    const json = express.json()
    app.post('/api/admin/content/:col', requireAdmin, json, (req, res) => res.status(201).json({ id: 'doc' + req.params.col, ...req.body }))
    app.post('/api/admin/mail/campaigns', requireAdmin, json, (req, res) => res.status(201).json({ campaign: { id: 7, recipientCount: 3 } }))
    app.put('/api/admin/singletons/:id', requireAdmin, json, (req, res) => res.status(400).json({ error: 'bad' }))
    app.post('/api/public-thing', json, (req, res) => res.json({ ok: true }))
    srv = await listen(app)
    S = await siteUser('owner@example.com', 'superadmin')
    A = await siteUser('admin-a@example.com', 'admin')
    B = await siteUser('admin-b@example.com', 'admin')
    E = await siteUser('editor@example.com', 'editor')
    plain = await siteUser('plain@example.com', 'user', { twoFactor: false })
  })
  afterAll(async () => { await srv.close() })

  it('jurnal: admin yazısı qeydə alınır, sirlər və məktub mətni yazılmır', async () => {
    let r = await post('/api/admin/content/hadiths', A.cookie, { title: { az: 'Niyyət' }, password: 'GIZLI-SIFRE', token: 'GIZLI-TOKEN', text: 'Uzun hədis mətni' })
    expect(r.status).toBe(201)
    r = await post('/api/admin/mail/campaigns', S.cookie, { content: { fallback: 'az', versions: { az: { subject: 'Ramazan', body: 'MƏKTUB MƏTNİ' } } }, recipients: { mode: 'all' }, confirmCount: 3 })
    expect(r.status).toBe(201)
    const rows = db.raw.prepare('SELECT * FROM admin_audit ORDER BY id').all()
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({ action: 'content.create', category: 'content', target_type: 'hadiths', target_id: 'dochadiths', actor_user_id: A.id, actor_role: 'admin', method: 'POST', status: 201 })
    expect(JSON.parse(rows[0].summary)).toEqual({ title: 'Niyyət' })
    expect(rows[1]).toMatchObject({ action: 'mail.campaign', target_id: '7', actor_role: 'superadmin' })
    expect(JSON.parse(rows[1].summary)).toMatchObject({ subject: 'Ramazan', recipients: 'all', recipientsCount: 3, confirmCount: 3 })
    const all = JSON.stringify(rows)
    for (const s of ['GIZLI-SIFRE', 'GIZLI-TOKEN', 'Uzun hədis', 'MƏKTUB MƏTNİ', A.token]) expect(all).not.toContain(s)
  })

  it('jurnal: GET, 4xx, girişsiz və CSRF-siz sorğular yazılmır', async () => {
    const n = () => db.raw.prepare('SELECT COUNT(*) AS n FROM admin_audit').get().n
    const before = n()
    expect((await get('/api/admin/audit', A.cookie)).status).toBe(200)
    expect((await send('PUT', '/api/admin/singletons/hero', A.cookie, { x: 1 })).status).toBe(400)
    expect((await post('/api/public-thing', plain.cookie, {})).status).toBe(200)
    expect((await post('/api/admin/content/books', A.cookie, { title: 'x' }, { 'content-type': 'application/json' })).status).toBe(403)
    expect((await post('/api/admin/content/books', '', { title: 'x' })).status).toBe(401)
    expect(n()).toBe(before)
  })

  it('role_audit eyni siyahıdadır (təkrarsız); görünürlük: superadmin hamı, admin özü + redaktor', async () => {
    const victim = await siteUser('victim@example.com', 'user', { twoFactor: false })
    expect((await post(`/api/admin/users/${victim.id}/role`, S.cookie, { role: 'editor' })).status).toBe(200)
    await post('/api/admin/content/books', B.cookie, { title: 'B kitabı' })
    await post('/api/admin/content/quotes', E.cookie, { title: 'E sitatı' })
    const sup = await (await get('/api/admin/audit', S.cookie)).json()
    const roleRows = sup.entries.filter((e) => e.action === 'users.role' && e.targetId === String(victim.id))
    expect(roleRows).toHaveLength(1)
    expect(roleRows[0]).toMatchObject({ source: 'role', actorEmail: 'owner@example.com', targetEmail: 'victim@example.com', summary: { from: 'user', to: 'editor' } })
    expect(sup.entries.map((e) => e.actorEmail)).toEqual(expect.arrayContaining(['admin-a@example.com', 'admin-b@example.com', 'editor@example.com', 'owner@example.com']))
    // CLI rol dəyişiklikləri (script) də görünür
    expect(sup.entries.some((e) => e.actorKind === 'script')).toBe(true)
    const adm = await (await get('/api/admin/audit', A.cookie)).json()
    const emails = new Set(adm.entries.map((e) => e.actorEmail))
    expect([...emails].sort()).toEqual(['admin-a@example.com', 'editor@example.com'])
    expect(adm.actors.map((x) => x.email).sort()).toEqual(['admin-a@example.com', 'editor@example.com'])
    // Süzgəclər: kateqoriya, actor, mətn, dövr
    const f1 = await (await get('/api/admin/audit?category=mail', S.cookie)).json()
    expect(f1.entries.every((e) => e.category === 'mail')).toBe(true)
    expect(f1.total).toBe(1)
    const bActor = sup.actors.find((x) => x.email === 'admin-b@example.com')
    const f2 = await (await get(`/api/admin/audit?actor=${bActor.id}`, S.cookie)).json()
    expect(f2.entries.map((e) => e.summary.title)).toEqual(['B kitabı'])
    const f3 = await (await get('/api/admin/audit?q=Ramaz', S.cookie)).json()
    expect(f3.entries.map((e) => e.action)).toEqual(['mail.campaign'])
    const f4 = await (await get('/api/admin/audit?q=%25', S.cookie)).json()
    expect(f4.total).toBe(0)
    const f5 = await (await get('/api/admin/audit?to=2000-01-01', S.cookie)).json()
    expect(f5.total).toBe(0)
  })

  it('icazələr: girişsiz 401, redaktor 403, adi istifadəçi 401; unblock/başqasının sessiyası — yalnız superadmin', async () => {
    for (const p of ['/api/admin/audit', '/api/admin/security/failures', '/api/admin/security/blocks', '/api/admin/security/sessions']) {
      expect((await get(p)).status).toBe(401)
      expect((await get(p, plain.cookie)).status).toBe(401)
      expect((await get(p, E.cookie)).status).toBe(403)
      expect((await get(p, A.cookie)).status).toBe(200)
    }
    let r = await post('/api/admin/security/unblock', A.cookie, { source: 'loginEmail', key: 'l:x' })
    expect(r.status).toBe(403)
    expect((await r.json()).code).toBe('superadmin_required')
    const sid = (await (await get('/api/admin/security/sessions', S.cookie)).json()).sessions.find((s) => s.userId === B.id).id
    r = await post('/api/admin/security/sessions/revoke', A.cookie, { userId: B.id, id: sid })
    expect(r.status).toBe(403)
    // CSRF: X-Requested-With yoxdur
    r = await post('/api/admin/security/sessions/revoke', S.cookie, { userId: B.id, id: sid }, { 'content-type': 'application/json' })
    expect(r.status).toBe(403)
    // Gövdəsiz / yararsız
    expect((await post('/api/admin/security/sessions/revoke', S.cookie)).status).toBe(400)
    expect((await post('/api/admin/security/unblock', S.cookie, { source: '__proto__', key: 'x' })).status).toBe(400)
    expect((await get('/api/admin/audit', B.cookie)).status).toBe(200)   // B hələ daxildir
  })

  it('sessiyalar: admin yalnız özününkünü görür; superadmin ləğv edəndə sessiya HƏQİQƏTƏN ölür', async () => {
    const own = await (await get('/api/admin/security/sessions', A.cookie)).json()
    expect(own.scope).toBe('own')
    expect(own.sessions.every((s) => s.userId === A.id)).toBe(true)
    expect(own.sessions.find((s) => s.current)).toMatchObject({ device: 'Chrome · Windows', email: 'admin-a@example.com' })
    expect(JSON.stringify(own)).not.toMatch(/127\.0\.0\.1|id_hash/)
    const all = await (await get('/api/admin/security/sessions', S.cookie)).json()
    expect(all.scope).toBe('all')
    expect(all.sessions.some((s) => s.userId === plain.id)).toBe(false)   // adi istifadəçinin sessiyası panel siyahısında yoxdur
    const target = all.sessions.find((s) => s.userId === B.id)
    const r = await post('/api/admin/security/sessions/revoke', S.cookie, { userId: B.id, id: target.id })
    expect(r.status).toBe(200)
    expect((await get('/api/admin/me', B.cookie)).status).toBe(401)
    expect((await get('/api/auth/me', B.cookie)).status).toBe(401)
    const row = db.raw.prepare("SELECT * FROM admin_audit WHERE action = 'security.revokeSession'").get()
    expect(row).toMatchObject({ target_type: 'session', target_id: `user:${B.id}`, actor_user_id: S.id })
    // Adi istifadəçinin sessiyası bu yolla ləğv olunmur
    const ps = usersStore.listSessions(plain.id, null)[0]
    expect((await post('/api/admin/security/sessions/revoke', S.cookie, { userId: plain.id, id: ps.id })).status).toBe(404)
  })

  it('cari sessiya — təsdiq tələb olunur; "digərlərindən çıx" cari sessiyanı saxlayır', async () => {
    const A2 = newSession(A)
    expect((await get('/api/admin/me', A2)).status).toBe(200)
    const list = (await (await get('/api/admin/security/sessions', A.cookie)).json()).sessions
    expect(list.length).toBeGreaterThanOrEqual(2)
    const cur = list.find((s) => s.current)
    let r = await post('/api/admin/security/sessions/revoke-others', A.cookie, {})
    expect(r.status).toBe(200)
    expect((await r.json()).revoked).toBeGreaterThanOrEqual(1)
    expect((await get('/api/admin/me', A2)).status).toBe(401)
    expect((await get('/api/admin/me', A.cookie)).status).toBe(200)
    r = await post('/api/admin/security/sessions/revoke', A.cookie, { userId: A.id, id: cur.id })
    expect(r.status).toBe(409)
    expect((await r.json()).code).toBe('confirm_current')
    expect((await get('/api/admin/me', A.cookie)).status).toBe(200)
    r = await post('/api/admin/security/sessions/revoke', A.cookie, { userId: A.id, id: cur.id, confirmCurrent: true })
    expect(r.status).toBe(200)
    expect(r.headers.get('set-cookie')).toMatch(/__Host-mcc_user=;.*Max-Age=0/)
    expect((await get('/api/admin/me', A.cookie)).status).toBe(401)
  })

  it('uğursuz girişlər: naməlum e-poçt maskalı, mövcud — e-poçt; blok siyahısı və superadmin "bloku aç"', async () => {
    const login = (email, password) => post('/api/auth/login', '', { email, password })
    expect((await login('nobody.here@example.org', 'yanlış-şifrə-1')).status).toBe(401)
    for (let i = 0; i < 3; i++) expect((await login('plain@example.com', 'yanlış-şifrə-1')).status).toBe(401)
    expect((await login('plain@example.com', PASS)).status).toBe(429)          // e-poçt limiti (3)
    const f = await (await get('/api/admin/security/failures', S.cookie)).json()
    expect(f.entries[0]).toMatchObject({ account: 'plain@example.com', known: true, method: 'password', reason: 'blocked' })
    expect(f.entries.find((e) => !e.known)).toMatchObject({ account: 'n***@e***.org', reason: 'invalid' })
    expect(f.entries.every((e) => /^[A-Za-z0-9_-]{8}$/.test(e.ipTag))).toBe(true)
    expect(JSON.stringify(f)).not.toContain('127.0.0.1')
    const rows = JSON.stringify(db.raw.prepare('SELECT * FROM login_failures').all())
    expect(rows).not.toContain('127.0.0.1')
    expect(rows).not.toContain('nobody.here')
    const known = await (await get('/api/admin/security/failures?known=0', S.cookie)).json()
    expect(known.entries.every((e) => !e.known)).toBe(true)

    const blocks = await (await get('/api/admin/security/blocks', newSession(A))).json()   // A-nın əvvəlki sessiyası ləğv olunub
    expect(blocks.canUnblock).toBe(false)
    const b = blocks.blocks.find((x) => x.source === 'loginEmail')
    expect(b).toMatchObject({ kind: 'account', label: 'plain@example.com', attempts: 3 })
    const sBlocks = await (await get('/api/admin/security/blocks', S.cookie)).json()
    expect(sBlocks.canUnblock).toBe(true)
    let r = await post('/api/admin/security/unblock', S.cookie, { source: 'loginEmail', key: b.key })
    expect(r.status).toBe(200)
    expect((await (await get('/api/admin/security/blocks', S.cookie)).json()).blocks.some((x) => x.source === 'loginEmail')).toBe(false)
    expect((await login('plain@example.com', PASS)).status).toBe(200)
    r = await post('/api/admin/security/unblock', S.cookie, { source: 'loginEmail', key: b.key })
    expect(r.status).toBe(404)
    const row = db.raw.prepare("SELECT * FROM admin_audit WHERE action = 'security.unblock'").get()
    expect(row).toMatchObject({ target_type: 'account', target_id: `user:${plain.id}` })
    expect(row.summary).not.toContain('plain@example.com')
  })

  it('2FA kodu səhvdirsə — hesab üzrə "code" qeydi', async () => {
    const r1 = await post('/api/auth/login', '', { email: 'editor@example.com', password: PASS })
    const { ticket } = await r1.json()
    expect(ticket).toBeTruthy()
    expect((await post('/api/auth/2fa', '', { ticket, code: '000000' })).status).toBe(401)
    const f = await (await get('/api/admin/security/failures', S.cookie)).json()
    expect(f.entries[0]).toMatchObject({ account: 'editor@example.com', method: '2fa', reason: 'code' })
  })

  it('ixrac / xülasə; saxlanma müddəti; hesab silinəndə kimlik keçidi silinir', async () => {
    expect(adminSec.summaryUser(plain.id)).toMatchObject({ failedSignIns: 4, adminActions: 0 })
    const ex = adminSec.exportUser(plain.id)
    expect(ex.failedSignIns[0]).not.toHaveProperty('ipTag')
    expect(adminSec.exportUser(S.id).adminActions.length).toBeGreaterThan(0)
    expect(adminSec.summaryUser(9999)).toBeNull()
    // Saxlanma: 181 gün sonra jurnal, 31 gün sonra uğursuz girişlər silinir
    const nAudit = () => db.raw.prepare('SELECT COUNT(*) AS n FROM admin_audit').get().n
    const nFail = () => db.raw.prepare('SELECT COUNT(*) AS n FROM login_failures').get().n
    adminSec.purge(Date.now() + 31 * 86400e3)
    expect(nFail()).toBe(0)
    expect(nAudit()).toBeGreaterThan(0)
    // Silinmə: actor_user_id sıfırlanır
    adminSec.deleteUserData(B.id)
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM admin_audit WHERE actor_user_id = ?').get(B.id).n).toBe(0)
    adminSec.purge(Date.now() + 181 * 86400e3)
    expect(nAudit()).toBe(0)
    T = Date.now()
  })
})
