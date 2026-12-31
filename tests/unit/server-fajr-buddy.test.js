// Server: Sübh yoldaşı (server/fajrBuddy.js) — gizli dəvət (yalnız SHA-256, bir dəfəlik), sahiblik (yalnız cütün üzvü;
// bildiriş düyməsi — abunəliyin auth sirri ilə), gün çıxanda dayanma, gündə bir yumşaq bildiriş, iki proses, fasilə, çıxış.
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import { startApp, require, H } from './server-together-helpers.js'

const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const fb = require('../../server/fajrBuddy.js')
const { openDb } = require('../../server/db.js')
const personal = require('../../server/personal.js')
const { createUsersStore } = require('../../server/users.js')

const MIN = 60e3
const START = Date.UTC(2027, 0, 10, 2, 30)      // Bakı sübhü (06:30)
const END = START + 80 * MIN                    // gün çıxır
let clock = START
const now = () => clock
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex')
const authOf = (id) => Buffer.from(`auth-secret-${String(id).padStart(4, '0')}`).toString('base64url')

describe('qərar funksiyaları', () => {
  const w = { startsAt: START, endsAt: END }
  it('çağırış: sübh girəndən ən çox 20 dəqiqə; toxunubsa və ya göndərilibsə — yox', () => {
    expect(fb.callDue(w, null, START - 1)).toBe(false)
    expect(fb.callDue(w, null, START)).toBe(true)
    expect(fb.callDue(w, null, START + fb.CALL_MAX_LATE_MS + 1)).toBe(false)
    expect(fb.callDue(w, { up_at: 1 }, START)).toBe(false)
    expect(fb.callDue(w, { called_at: 1 }, START)).toBe(false)
    expect(fb.callDue(null, null, START)).toBe(false)
  })
  it('yumşaq bildiriş: yoldaş oyaqdır, gecikmə keçib, gün çıxmayıb, bu gün getməyib', () => {
    const t = START + fb.NUDGE_DELAY_MS
    expect(fb.nudgeDue(w, null, true, t - 1)).toBe(false)
    expect(fb.nudgeDue(w, null, true, t)).toBe(true)
    expect(fb.nudgeDue(w, null, false, t)).toBe(false)
    expect(fb.nudgeDue(w, null, true, END - 1)).toBe(true)
    expect(fb.nudgeDue(w, null, true, END)).toBe(false)
    expect(fb.nudgeDue(w, { up_at: 1 }, true, t)).toBe(false)
    expect(fb.nudgeDue(w, { nudged_at: 1 }, true, t)).toBe(false)
    // gecikmiş çağırışdan sonra da tam gecikmə gözlənilir
    expect(fb.nudgeDue(w, { called_at: START + 10 * MIN }, true, t)).toBe(false)
  })
  it('bildirişin ömrü günün çıxmasını keçmir; mətnlər 5 dildə, naməlum dil → en', () => {
    for (const l of ['az', 'en', 'ru', 'tr', 'ar', 'de']) {
      const m = fb.buildMessage(l, 'nudge', '2027-01-10', 30)
      expect(m.webpush.headers.TTL).toBe('30')
      expect(m.notification.title && m.notification.body && m.data.actUp && m.data.doneTitle).toBeTruthy()
    }
    expect(fb.buildMessage('de', 'call', 'x', 1).data.url).toBe('/en/fajr-buddy')
    expect(fb.buildMessage('az', 'call', 'x', 1).data.url).toBe('/fajr-buddy')
  })
})

describe('Sübh yoldaşı HTTP', () => {
  let app, a, b, c
  const pushes = []
  const j = (r) => r.json()
  const api = '/api/fajr-buddy'
  const P = (u, p, body = {}, method = 'POST') => app.call(api + p, { cookie: u.cookie, body, method })
  const raw = () => app.db.raw
  const addSub = (u) => {
    const ep = `https://fcm.googleapis.com/fcm/send/u${u.id}`
    raw().prepare("INSERT INTO push_subs (endpoint, keys_p256dh, keys_auth, lang, loc, prefs, user_agent, created_at, updated_at) VALUES (?, 'k', ?, 'az', ?, '{}', '', 1, 1)")
      .run(ep, authOf(u.id), JSON.stringify({ lat: 40.4, lng: 49.8, tz: 'Asia/Baku', method: 99 }))
    raw().prepare('INSERT INTO personal_push_links (endpoint, user_id, created_at) VALUES (?, ?, 1)').run(ep, u.id)
    return ep
  }
  const pair = async (x, y) => {
    const { token } = await j(await P(x, '/invite', { consent: true, lang: 'az' }))
    expect((await P(y, '/accept', { token, consent: true, lang: 'ru' })).status).toBe(200)
  }

  beforeAll(async () => {
    app = await startApp((ex, { db, requireUser }) => {
      personal.createPersonalStore(db)
      const r = fb.createFajrBuddyRouter({
        db, requireUser, now, allowedOrigins: ['https://muslims.cc'], log: { error: () => {} },
        subsOf: (uid) => personal.pushSubsWithLoc(db, uid), subOwner: (e) => personal.pushSubOwner(db, e),
        fajrWindow: async () => ({ day: '2027-01-10', startsAt: START, endsAt: END }),
        pushSend: async (subs, msg, label) => { pushes.push({ to: subs[0].endpoint, msg, label }) },
      })
      ex.use('/api', r)
      return { r }
    })
    a = await app.signup('A'); b = await app.signup('B'); c = await app.signup('C')
    for (const u of [a, b, c]) u.ep = addSub(u)
  })
  afterAll(() => app.close())
  beforeEach(() => {
    clock = START; pushes.length = 0
    raw().exec('DELETE FROM fajr_buddy_pairs')
    raw().exec('UPDATE users SET email_verified = 1, disabled = 0')
  })

  it('giriş, CSRF, təsdiqli e-poçt və razılıq tələb olunur', async () => {
    expect((await app.get(api)).status).toBe(401)
    expect((await app.call(api + '/invite', { cookie: a.cookie, body: { consent: true }, headers: { 'content-type': 'application/json' } })).status).toBe(403)
    expect((await P(a, '/invite', {})).status).toBe(400)
    raw().prepare('UPDATE users SET email_verified = 0 WHERE id = ?').run(a.id)
    const r = await P(a, '/invite', { consent: true })
    expect(r.status).toBe(403)
    expect((await j(r)).code).toBe('verify_email')
  })

  it('dəvət: bazada yalnız heş, bir dəfəlik, vaxtı keçir, öz keçidi və ikinci cüt olmur', async () => {
    const { token, expiresAt } = await j(await P(a, '/invite', { consent: true }))
    expect(token).toMatch(/^[\w-]{43}$/)
    expect(expiresAt).toBe(clock + fb.INVITE_TTL_MS)
    const row = raw().prepare('SELECT * FROM fajr_buddy_pairs').get()
    expect(row.invite_hash).toBe(sha(token))
    expect(JSON.stringify(row)).not.toContain(token)
    expect((await j(await P(a, '/accept', { token, consent: true }))).code).toBe('own_link')
    expect((await P(b, '/accept', { token })).status).toBe(400)                       // razılıqsız
    expect((await P(b, '/accept', { token: 'x'.repeat(43), consent: true })).status).toBe(404)
    clock = expiresAt
    expect((await P(b, '/accept', { token, consent: true })).status).toBe(404)
    clock = START
    // Yeni keçid köhnəni ləğv edir
    const t2 = (await j(await P(a, '/invite', { consent: true }))).token
    expect((await P(b, '/accept', { token, consent: true })).status).toBe(404)
    expect((await P(b, '/accept', { token: t2, consent: true })).status).toBe(200)
    expect((await P(c, '/accept', { token: t2, consent: true })).status).toBe(404)
    expect((await j(await P(a, '/invite', { consent: true }))).code).toBe('already_paired')
  })

  it('yalnız cütün üzvü "Oyağam" deyə bilər; yoldaşın toxunuşu heç bir cavabda yoxdur', async () => {
    await pair(a, b)
    expect((await P(c, '/up')).status).toBe(404)
    expect((await P(c, '/pause', { paused: true }, 'PUT')).status).toBe(404)
    await app.call(api, { method: 'DELETE', cookie: c.cookie })
    expect(await j(await P(a, '/up'))).toEqual({ ok: true, already: false })
    expect((await j(await P(a, '/up'))).already).toBe(true)
    const s = await j(await app.get(api, b.cookie))
    expect(s).toMatchObject({ status: 'paired', upToday: false, paused: false, onBreak: false })
    expect(Object.keys(s).sort()).toEqual(['delayMin', 'onBreak', 'paused', 'push', 'status', 'upToday', 'verified', 'window'])
    expect(JSON.stringify(app.r.exportUser(b.id))).not.toContain('invite')
  })

  it('bildiriş düyməsi: auth sirri olmadan və yad / cütsüz abunəlik üçün eyni 404', async () => {
    await pair(a, b)
    const up = (body, headers = H) => app.call(api + '/up-push', { body, headers })
    expect((await up({ endpoint: a.ep, auth: authOf(a.id) }, { 'content-type': 'application/json' })).status).toBe(403)
    const bad = []
    for (const x of [{ endpoint: a.ep }, { endpoint: a.ep, auth: authOf(b.id) }, { endpoint: a.ep + 'x', auth: authOf(a.id) }, { endpoint: c.ep, auth: authOf(c.id) }, {}]) {
      const r = await up(x)
      bad.push([r.status, await r.text()])
    }
    expect(new Set(bad.map(String)).size).toBe(1)
    expect(bad[0][0]).toBe(404)
    expect((await up({ endpoint: a.ep, auth: authOf(a.id) })).status).toBe(200)
    expect((await j(await app.get(api, a.cookie))).upToday).toBe(true)
  })

  it('sübhdə hər ikisinə bir çağırış; sonra yalnız toxunmayana bir yumşaq bildiriş', async () => {
    await pair(a, b)
    clock = START - MIN
    expect(await app.r.tick()).toEqual({ calls: 0, nudges: 0 })
    clock = START + 5000
    expect(await app.r.tick()).toEqual({ calls: 2, nudges: 0 })
    expect(await app.r.tick()).toEqual({ calls: 0, nudges: 0 })
    await P(a, '/up')
    clock = START + 19 * MIN
    expect((await app.r.tick()).nudges).toBe(0)
    clock = START + 21 * MIN
    expect((await app.r.tick()).nudges).toBe(1)
    expect(pushes.at(-1)).toMatchObject({ to: b.ep, label: 'fajr buddy nudge' })
    clock = START + 60 * MIN
    expect((await app.r.tick()).nudges).toBe(0)
  })

  it('toxunan heç bir bildiriş almır; heç kim toxunmayıbsa yumşaq bildiriş yoxdur', async () => {
    await pair(a, b)
    clock = START + 1000
    await P(a, '/up'); await P(b, '/up')
    clock = START + 30 * MIN
    expect(await app.r.tick()).toEqual({ calls: 0, nudges: 0 })
    raw().exec('DELETE FROM fajr_buddy_days')
    expect(await app.r.tick()).toEqual({ calls: 0, nudges: 0 })
  })

  it('gün çıxandan sonra: bildiriş yoxdur və toxunuş qəbul edilmir; TTL sona qədərdir', async () => {
    await pair(a, b)
    await P(a, '/up')
    clock = END - 2 * MIN
    expect((await app.r.tick()).nudges).toBe(1)
    expect(Number(pushes[0].msg.webpush.headers.TTL)).toBe(120)
    raw().exec('UPDATE fajr_buddy_days SET nudged_at = NULL')
    clock = END
    expect((await app.r.tick()).nudges).toBe(0)
    expect((await j(await P(b, '/up'))).code).toBe('not_now')
  })

  it('biri fasilədədirsə hər ikisi üçün sakitlik; kimin fasilədə olduğu deyilmir', async () => {
    await pair(a, b)
    expect((await P(b, '/pause', { paused: 'yes' }, 'PUT')).status).toBe(400)
    await P(b, '/pause', { paused: true }, 'PUT')
    clock = START + 5000
    expect(await app.r.tick()).toEqual({ calls: 0, nudges: 0 })
    expect((await j(await P(a, '/up'))).code).toBe('paused')
    expect(await j(await app.get(api, a.cookie))).toMatchObject({ paused: false, onBreak: true })
    await P(b, '/pause', { paused: false }, 'PUT')
    expect((await app.r.tick()).calls).toBe(2)
  })

  it('çıxış cütü və bütün qeydləri hər iki tərəf üçün silir; hesab silinəndə də', async () => {
    await pair(a, b)
    await P(a, '/up')
    expect((await app.call(api, { method: 'DELETE', cookie: b.cookie })).status).toBe(200)
    for (const t of ['pairs', 'members', 'days']) expect(raw().prepare(`SELECT COUNT(*) n FROM fajr_buddy_${t}`).get().n, t).toBe(0)
    expect((await j(await app.get(api, a.cookie))).status).toBe('none')
    expect(app.r.exportUser(a.id)).toEqual({ member: null, days: [] })

    const d = await app.signup('D')
    raw().prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(d.id)
    await pair(a, d)
    expect((await app.del(d)).status).toBeLessThan(300)
    expect((await j(await app.get(api, a.cookie))).status).toBe('none')
    expect(raw().prepare('SELECT COUNT(*) n FROM fajr_buddy_pairs').get().n).toBe(0)
  })

  it('bloklanmış yoldaş: heç kimə bildiriş getmir', async () => {
    await pair(a, b)
    raw().prepare('UPDATE users SET disabled = 1 WHERE id = ?').run(b.id)
    clock = START + 5000
    expect(await app.r.tick()).toEqual({ calls: 0, nudges: 0 })
  })

  it('purge: köhnə günlər və vaxtı keçmiş dəvətlər silinir, canlı cüt qalır', async () => {
    await pair(a, b)
    await P(c, '/invite', { consent: true })
    raw().prepare("INSERT INTO fajr_buddy_days (user_id, day, up_at) VALUES (?, '2027-01-01', 1)").run(a.id)
    clock = START + fb.INVITE_TTL_MS
    app.r.purge()
    expect(raw().prepare('SELECT COUNT(*) n FROM fajr_buddy_pairs').get().n).toBe(1)
    expect(raw().prepare('SELECT COUNT(*) n FROM fajr_buddy_days').get().n).toBe(0)
  })
})

describe('iki proses (blue/green) eyni bazada', () => {
  it('çağırış və yumşaq bildiriş bir dəfə gedir', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-fajr-'))
    const dbs = [openDb(path.join(dir, 'x.db')), openDb(path.join(dir, 'x.db'))]
    try {
      createUsersStore(dbs[0])
      const sent = []
      // Hər iki proses vaxt aralığını eyni anda oxuyur — qərar anında ikisi də "göndərmək lazımdır" görür
      const routers = dbs.map((db) => fb.createFajrBuddyRouter({
        db, requireUser: () => (q, s, n) => n(), now, log: { error: (...x) => { throw new Error(x.join(' ')) } },
        subsOf: (uid) => [{ endpoint: `e${uid}`, keys: {}, loc: {} }],
        fajrWindow: async () => { await new Promise((r) => setTimeout(r, 5)); return { day: '2027-01-10', startsAt: START, endsAt: END } },
        pushSend: async (subs, m, label) => { sent.push(`${subs[0].endpoint} ${label}`) },
      }))
      const raw = dbs[0].raw
      const cols = raw.prepare('PRAGMA table_info(users)').all().filter((x) => x.notnull && x.dflt_value == null && !x.pk).map((x) => x.name)
      for (const id of [1, 2]) raw.prepare(`INSERT INTO users (id, ${cols.join(', ')}) VALUES (?, ${cols.map(() => '?').join(', ')})`).run(id, ...cols.map((x) => (x.includes('email') ? `u${id}@example.com` : 1)))
      raw.exec('INSERT INTO fajr_buddy_pairs (id, created_at) VALUES (1, 1)')
      raw.exec("INSERT INTO fajr_buddy_members (user_id, pair_id, lang, consent_at) VALUES (1, 1, 'az', 1), (2, 1, 'az', 1)")
      clock = START + 1000
      await Promise.all(routers.map((r) => r.tick()))
      expect(sent.sort()).toEqual(['e1 fajr buddy call', 'e2 fajr buddy call'])
      raw.exec('UPDATE fajr_buddy_days SET up_at = 5 WHERE user_id = 1')
      clock = START + 25 * MIN
      sent.length = 0
      await Promise.all(routers.map((r) => r.tick()))
      expect(sent).toEqual(['e2 fajr buddy nudge'])
    } finally {
      for (const d of dbs) d.raw.close()
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
