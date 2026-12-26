// Hesab təhlükəsizliyi düzəlişləri (2026-12-26): passkey üçün yenidən təsdiq, təsdiqlənməmiş hesabın bərpası,
// panel rollarında 2FA-nı yalnız kodla bağlamaq, paralel giriş cəhdləri, IPv6 /64 limitləri, push kvotası.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createRequire } from 'node:module'
import http from 'node:http'
const require = createRequire(import.meta.url)
const express = require('express')
const { openDb } = require('../../server/db')
const users = require('../../server/users')
const sec = require('../../server/security')
const auth = require('../../server/auth')
const push = require('../../server/push')

const ORIGIN = 'https://muslims.cc'
const H = { 'content-type': 'application/json', 'x-requested-with': 'fetch', origin: ORIGIN }
const PASS = 'uzun-etibarlı-şifrə-1'
const webauthn = {
  generateRegistrationOptions: async () => ({ challenge: 'chal' }), generateAuthenticationOptions: async () => ({ challenge: 'chal' }),
  verifyRegistrationResponse: async () => ({ verified: false }), verifyAuthenticationResponse: async () => ({ verified: false }),
}
let db, store, security, srv, url, skew = 0
const now = () => Date.now() + skew

beforeAll(async () => {
  db = openDb(':memory:')
  store = users.createUsersStore(db)
  security = sec.createSecurity({ db, now })
  const app = express()
  app.set('trust proxy', true)
  const router = users.createUsersRouter({ db, store, security, allowedOrigins: [ORIGIN], webauthn, now })
  app.use('/api', router)
  app.use('/api', sec.createSecurityRouter({ security, usersStore: store, requireUser: router.requireUser || users.createRequireUser({ store, allowedOrigins: [ORIGIN], now }), now }))
  srv = http.createServer(app)
  await new Promise((r) => srv.listen(0, '127.0.0.1', r))
  url = `http://127.0.0.1:${srv.address().port}`
})
afterAll(() => new Promise((r) => srv.close(r)))

const call = (path, body = {}, cookie, extra = {}) => fetch(url + path, { method: 'POST', headers: { ...H, ...(cookie ? { cookie } : {}), ...extra }, body: JSON.stringify(body) })
const OPT = '/api/auth/passkey/register/options'
const mk = async (email, { role, verified = 1, password = PASS } = {}) => {
  const id = store.createUser({ email, displayName: '' })
  if (password) store.setPasswordHash(id, await auth.hashPassword(password, { min: 8 }), now())
  if (verified) store.markVerified(id, now())
  if (role) db.raw.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id)
  return { id, cookie: `${users.USER_COOKIE}=${store.createSession(id, '', now())}` }
}
const enable2fa = (id) => {
  const secret = security.store.totpBegin('user', id, now())
  return { secret, backup: security.store.totpConfirm('user', id, sec.totp(sec.base32Decode(secret), now()), now()) }
}

describe('passkey əlavə etmək: sahiblik yenidən təsdiqlənir', () => {
  it('şifrəli hesab: şifrəsiz və səhv şifrə ilə → 400, düz şifrə → options', async () => {
    const u = await mk('pk1@example.com')
    expect((await call(OPT, {}, u.cookie)).status).toBe(400)
    expect(await (await call(OPT, { password: 'səhv' }, u.cookie)).json()).toMatchObject({ code: 'wrong_password' })
    expect((await call(OPT, { password: PASS }, u.cookie)).status).toBe(200)
  })
  it('2FA açıqdır: şifrə kifayət deyil, kod lazımdır', async () => {
    const u = await mk('pk2@example.com')
    const { backup } = enable2fa(u.id)
    expect(await (await call(OPT, { password: PASS }, u.cookie)).json()).toMatchObject({ code: 'code_required' })
    expect((await call(OPT, { backupCode: 'aaaaa-bbbbb' }, u.cookie)).status).toBe(400)
    expect((await call(OPT, { backupCode: backup[0] }, u.cookie)).status).toBe(200)
  })
  it('şifrəsiz (Google) hesab: təzə sessiya → olar, 10 dəqiqədən köhnə → reauth_required', async () => {
    const u = await mk('pk3@example.com', { password: null })
    expect((await call(OPT, {}, u.cookie)).status).toBe(200)
    skew = 11 * 60 * 1000
    try {
      const r = await call(OPT, {}, u.cookie)
      expect(r.status).toBe(403)
      expect(await r.json()).toMatchObject({ code: 'reauth_required' })
    } finally { skew = 0 }
  })
})

it('təsdiqlənməmiş hesabın bərpası: əvvəlki passkey, 2FA və Google bağlantısı silinir; təsdiqlidə qalır', async () => {
  for (const [email, verified, left] of [['pre@example.com', 0, 0], ['own@example.com', 1, 1]]) {
    const u = await mk(email, { verified })
    store.addPasskey({ id: `cred-${u.id}`, userId: u.id, publicKey: new Uint8Array([1]), counter: 0, transports: [], name: 'x' }, now())
    enable2fa(u.id)
    const r = await call('/api/auth/reset', { token: store.createToken(u.id, 'reset', now()), password: PASS + '-yeni' })
    expect(r.status).toBe(200)
    expect(store.countPasskeys(u.id)).toBe(left)
    expect(security.store.totpEnabled('user', u.id)).toBe(Boolean(left))
  }
})

it('panel rolu: şifrə ilə 2FA bağlanmır və ehtiyat kodu yenilənmir; kodla olur', async () => {
  const u = await mk('boss@example.com', { role: 'superadmin' })
  const { backup } = enable2fa(u.id)
  for (const p of ['/api/auth/2fa/disable', '/api/auth/2fa/backup-codes']) {
    expect(await (await call(p, { password: PASS }, u.cookie)).json()).toMatchObject({ code: 'code_required' })
  }
  expect(security.store.totpEnabled('user', u.id)).toBe(true)
  expect((await call('/api/auth/2fa/disable', { backupCode: backup[0] }, u.cookie)).status).toBe(200)
})

it('paralel 30 səhv giriş: ən çoxu 5-i yoxlanır, qalanı 429; düz giriş IP sayğacını artırmır', async () => {
  await mk('race@example.com'); await mk('ok@example.com')
  const st = await Promise.all(Array.from({ length: 30 }, () => call('/api/auth/login', { email: 'race@example.com', password: 'səhv-şifrə' }, null, { 'x-forwarded-for': '203.0.113.5' }).then((r) => r.status)))
  expect(st.filter((x) => x === 401)).toHaveLength(5)
  expect(st.filter((x) => x === 429)).toHaveLength(25)
  for (let i = 0; i < 22; i++) expect((await call('/api/auth/login', { email: 'ok@example.com', password: PASS }, null, { 'x-forwarded-for': '203.0.113.6' })).status).toBe(200)
}, 30000)

it('IPv6: eyni /64-dən ünvan dəyişmək limiti keçmir', async () => {
  const st = []
  for (let i = 1; i <= 11; i++) st.push((await call('/api/auth/forgot', { email: `yox${i}@example.com` }, null, { 'x-forwarded-for': `2001:db8:1:2::${i}` })).status)
  expect(st.at(-1)).toBe(429)
  expect((await call('/api/auth/forgot', { email: 'z@example.com' }, null, { 'x-forwarded-for': '2001:db8:1:3::1' })).status).toBe(200)
})

it('push: yeni abunəlik kvotası; mövcud abunəliyin yenilənməsi sayılmır', async () => {
  const app = express()
  app.use('/api', push.createPushRouter({ store: push.createPushStore(db), publicKey: 'B', maxNewPerDay: 2 }))
  const s = http.createServer(app)
  await new Promise((r) => s.listen(0, '127.0.0.1', r))
  const key = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 1)]).toString('base64url')
  const sub = (n) => fetch(`http://127.0.0.1:${s.address().port}/api/push/subscribe`, { method: 'POST', headers: H,
    body: JSON.stringify({ subscription: { endpoint: `https://fcm.googleapis.com/fcm/send/t${n}`, keys: { p256dh: key, auth: Buffer.alloc(16, 1).toString('base64url') } }, lang: 'az' }) }).then((r) => r.status)
  expect([await sub(1), await sub(2), await sub(3), await sub(1)]).toEqual([201, 201, 429, 201])
  await new Promise((r) => s.close(r))
})
