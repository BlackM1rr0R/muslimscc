// Server: müəllimin həftəlik sinif xülasəsi (server/classWeekly.js)
//   • yalnız sinfin müəllimi (şagird və kənar istifadəçi → 404), CSRF, razılıq, təsdiqli e-poçt, tz/gövdə yoxlaması
//   • məktub: şagirdlər ƏLİFBA sırası ilə (rəqəmə görə sıralama yoxdur), rəqəm yalnız paylaşan şagird üçün
//   • planlayıcı: seçilmiş gün, yerli 09:00-dan sonra, bir dəfə; şagird yoxdursa göndərilmir; logda e-poçt yoxdur
//   • "dayandır" keçidi (HMAC, yenidən razılıq köhnəni etibarsız edir); sinif silinəndə CASCADE; ixrac
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { startApp, require, ORIGIN } from './server-together-helpers.js'

const cl = require('../../server/classes.js')
const ht = require('../../server/hifzTest.js')
const cw = require('../../server/classWeekly.js')
const { createMailer, render } = require('../../server/mailer.js')

const SECRET = 'class-weekly-test-secret'
// Çərşənbə 2026-12-16 10:00 UTC — şagirdlər tapşırıq edir; hesabat bazar günü (0) 2026-12-20
let clock = Date.UTC(2026, 11, 16, 10, 0)
const SUNDAY_0930 = Date.UTC(2026, 11, 20, 9, 30)

describe('summaryLines', () => {
  const S = [
    { id: 3, label: 'Zəhra', sharing: true, week: 5, done: 9 },
    { id: 1, label: 'Əli', sharing: true, week: 1, done: 2 },
    { id: 2, label: 'Aysel', sharing: false },
  ]
  it('əlifba sırası (rəqəmə görə yox), paylaşmayanın rəqəmi yoxdur', () => {
    const t = cw.summaryLines(S, 10, 'en').split('\n')
    expect(t[0]).toBe('• Aysel — not sharing numbers')
    expect(t[1]).toBe('• Əli — 1 assignment this week · 2 of 10 in total')
    expect(t[2]).toBe('• Zəhra — 5 assignments this week · 9 of 10 in total')
    const az = cw.summaryLines(S, 10, 'az').split('\n')
    expect(az.map((l) => l.split(' — ')[0])).toEqual(['• Aysel', '• Əli', '• Zəhra'])   // az collator: A < Ə < Z
    expect(az[0]).toContain('rəqəmləri paylaşmır')
  })
  it('məktubdakı şagird adı: keçidlər silinir; yalnız keçiddən ibarət ad → gizlədilmiş e-poçt', () => {
    expect(cw.mailLabel({ display_name: 'Əli Məmmədov', email: 'ali@example.com' })).toBe('Əli Məmmədov')
    expect(cw.mailLabel({ display_name: 'Ali visit evil.com now', email: 'ali@example.com' })).toBe('Ali visit now')
    expect(cw.mailLabel({ display_name: 'https://evil.example/login', email: 'ali@example.com' })).toBe('a•••@e•••.com')
    expect(cw.mailLabel({ display_name: '', email: 'zehra@mail.ru' })).toBe('z•••@m•••.ru')
    expect(cw.mailLabel({})).toBe('—')
  })
  it('tapşırıq yoxdursa — qeyd; 5 dil; naməlum dil → en', () => {
    for (const l of ['az', 'en', 'ru', 'tr', 'ar']) expect(cw.summaryLines(S, 0, l)).toContain(cw.LINES[l].none)
    expect(cw.summaryLines(S, 0, 'xx')).toContain(cw.LINES.en.none)
  })
  it('şablon 5 dildə: sinif adı, siyahı, List-Unsubscribe; HTML qaçırılır', () => {
    for (const l of ['az', 'en', 'ru', 'tr', 'ar']) {
      const m = render('classWeekly', l, { name: 'Hifz sinfi', date: '20 Dec 2026', body: '• Əli — 1', url: 'https://muslims.cc/together', unsubUrl: 'https://muslims.cc/api/class-weekly/unsubscribe?t=x' })
      expect(m.text, l).toContain('Hifz sinfi')
      expect(m.text, l).toContain('• Əli — 1')
      expect(m.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
    }
    expect(render('classWeekly', 'en', { name: '<img onerror=x>', date: 'd', body: '<b>' }).html).not.toMatch(/<img onerror|<b>/)
  })
})

describe('classWeekly HTTP', { timeout: 30000 }, () => {
  let A, W
  const mail = []
  const logs = []
  beforeAll(async () => {
    A = await startApp((app, { db, requireUser }) => {
      const hifz = ht.createHifzTestRouter({ db, requireUser, allowedOrigins: [ORIGIN], now: () => clock })
      app.use('/api', hifz)
      app.use('/api', cl.createClassesRouter({ db, requireUser, hifzTests: hifz, now: () => clock }))
      const mailer = createMailer({ apiKey: '', onMessage: (m) => mail.push(m) })
      W = cw.createClassWeeklyRouter({ db, requireUser, mailer, secret: () => SECRET, publicOrigin: ORIGIN, now: () => clock, log: { error: (...a) => logs.push(a.join(' ')) } })
      app.use('/api', W)
    })
  })
  afterAll(() => A.close())

  const json = (r) => r.json()
  const verified = (u) => { A.db.raw.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(u.id); return u }
  const mkClass = async (t, name = 'Hifz sinfi') => json(await A.call('/api/classes', { cookie: t.cookie, body: { name } }))
  const join = (u, token, consent) => A.call('/api/classes/join', { cookie: u.cookie, body: { token, ...(consent == null ? {} : { consent }) } })
  const put = (u, id, body, headers) => A.call(`/api/classes/${id}/weekly`, { method: 'PUT', cookie: u.cookie, body, ...(headers ? { headers } : {}) })
  const ON = { enabled: true, weekday: 0, tz: 'UTC', lang: 'en' }

  it('yalnız müəllim: girişsiz 401, şagird / kənar 404, CSRF 403', async () => {
    const t = verified(await A.signup('Ustad')), s = verified(await A.signup('Şagird')), o = verified(await A.signup('Kənar'))
    const c = await mkClass(t)
    await join(s, c.token, true)
    const id = c.class.id
    expect((await A.get(`/api/classes/${id}/weekly`)).status).toBe(401)
    for (const u of [s, o]) {
      expect((await A.get(`/api/classes/${id}/weekly`, u.cookie)).status).toBe(404)
      expect((await put(u, id, { ...ON, consent: true })).status).toBe(404)
      expect((await A.call(`/api/classes/${id}/weekly`, { method: 'DELETE', cookie: u.cookie })).status).toBe(404)
    }
    expect((await A.get('/api/classes/abc/weekly', t.cookie)).status).toBe(404)
    expect((await put(t, id, { ...ON, consent: true }, { 'content-type': 'application/json' })).status).toBe(403)
    expect((await put(t, id, { ...ON, consent: true }, { 'content-type': 'application/json', 'x-requested-with': 'fetch', origin: 'https://evil.example' })).status).toBe(403)
    const g = await json(await A.get(`/api/classes/${id}/weekly`, t.cookie))
    expect(g).toMatchObject({ prefs: null, emailVerified: true, mail: true, nextReport: null })
    expect(A.db.raw.prepare('SELECT COUNT(*) AS n FROM class_weekly').get().n).toBe(0)
  })

  it('validasiya: razılıq, tiplər, həftə günü, tz, gövdəsiz; təsdiqsiz e-poçt', async () => {
    const t = verified(await A.signup('Ustad'))
    const id = (await mkClass(t)).class.id
    const code = async (body) => (await json(await put(t, id, body))).code
    expect(await code(ON)).toBe('consent_required')
    expect(await code({ ...ON, consent: 'yes' })).toBe('bad_request')
    expect(await code({ ...ON, weekday: 7, consent: true })).toBe('bad_request')
    expect(await code({ ...ON, weekday: '1', consent: true })).toBe('bad_request')
    expect(await code({ ...ON, enabled: 1, consent: true })).toBe('bad_request')
    expect(await code({ ...ON, tz: 'Nowhere/Land', consent: true })).toBe('bad_tz')
    expect(await code([1])).toBe('bad_request')
    expect((await A.call(`/api/classes/${id}/weekly`, { method: 'PUT', cookie: t.cookie })).status).toBe(400)
    const big = await A.call(`/api/classes/${id}/weekly`, { method: 'PUT', cookie: t.cookie, body: { ...ON, consent: true, pad: 'x'.repeat(4000) } })
    expect(big.status).toBe(413)
    const nv = await A.signup('Təsdiqsiz')
    const id2 = (await mkClass(nv)).class.id
    expect((await json(await put(nv, id2, { ...ON, consent: true }))).code).toBe('verify_email')
    const r = await json(await put(t, id, { ...ON, lang: 'de', consent: true }))
    expect(r.prefs).toMatchObject({ enabled: true, weekday: 0, tz: 'UTC', lang: 'en' })
    expect(r.nextReport).toBe('2026-12-20')
  })

  it('planlayıcı: əlifba sırası, rəqəm yalnız paylaşan üçün, bir dəfə; logda e-poçt yoxdur', async () => {
    const t = verified(await A.signup('Müəllim'))
    const c = await mkClass(t, 'Cümə hifz qrupu')
    const id = c.class.id
    const z = await A.signup('Zəhra'), a = await A.signup('Aysel'), e = await A.signup('Əli')
    await join(z, c.token, true); await join(a, c.token); await join(e, c.token, true)
    const asg = async () => (await json(await A.call(`/api/classes/${id}/assignments`, { cookie: t.cookie, body: { kind: 'memorize', surah: 67, from: 1, to: 10, dueOn: '2026-12-25' } }))).assignment.id
    const a1 = await asg(), a2 = await asg()
    const done = (u, aid) => A.call(`/api/classes/${id}/assignments/${aid}/done`, { cookie: u.cookie, body: { done: true } })
    expect((await done(z, a1)).status).toBe(200)
    await done(z, a2); await done(a, a1); await done(e, a1)
    await put(t, id, { ...ON, consent: true })

    mail.length = 0
    await W.tick(Date.UTC(2026, 11, 20, 8, 59))               // 09:00-dan əvvəl
    await W.tick(Date.UTC(2026, 11, 19, 12, 0))               // başqa gün
    expect(mail.filter((m) => m.to === t.email)).toHaveLength(0)
    await W.tick(SUNDAY_0930)
    const got = mail.filter((m) => m.to === t.email)
    expect(got).toHaveLength(1)
    expect(got[0].subject).toContain('Cümə hifz qrupu')
    const lines = got[0].text.split('\n').filter((l) => l.startsWith('• '))
    expect(lines).toEqual([
      '• Aysel — not sharing numbers',
      '• Əli — 1 assignment this week · 1 of 2 in total',
      '• Zəhra — 2 assignments this week · 2 of 2 in total',
    ])
    expect(got[0].text).not.toContain(z.email)
    expect(got[0].text).toContain(`${ORIGIN}/en/together#k=${id}`)
    // şagirdlər bu məktubu almır
    for (const u of [z, a, e]) expect(mail.some((m) => m.to === u.email)).toBe(false)
    await W.tick(SUNDAY_0930 + 3600e3)
    expect(mail.filter((m) => m.to === t.email)).toHaveLength(1)
    expect(logs.join('\n')).not.toMatch(/@example\.com/)

    // "dayandır": yanlış token 400; GET yalnız təsdiq; One-Click POST söndürür
    const tok = new URL(got[0].headers['List-Unsubscribe'].slice(1, -1)).searchParams.get('t')
    expect(tok).toBe(cw.unsubToken(SECRET, id, A.db.raw.prepare('SELECT consent_at FROM class_weekly WHERE class_id = ?').get(id).consent_at))
    expect((await fetch(`${A.srv.url}/api/class-weekly/unsubscribe?t=${id}.cw.${'A'.repeat(32)}`)).status).toBe(400)
    const g = await fetch(`${A.srv.url}/api/class-weekly/unsubscribe?t=${tok}`)
    expect(g.status).toBe(200)
    expect(g.headers.get('content-security-policy')).toMatch(/default-src 'none'/)
    expect(A.db.raw.prepare('SELECT enabled FROM class_weekly WHERE class_id = ?').get(id).enabled).toBe(1)
    const p = await fetch(`${A.srv.url}/api/class-weekly/unsubscribe`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `t=${tok}&List-Unsubscribe=One-Click` })
    expect(await p.json()).toEqual({ ok: true })
    expect(A.db.raw.prepare('SELECT enabled FROM class_weekly WHERE class_id = ?').get(id).enabled).toBe(0)
    // yenidən açma → yeni consent_at, köhnə keçid etibarsız
    clock += 1000
    await put(t, id, ON)
    expect((await fetch(`${A.srv.url}/api/class-weekly/unsubscribe?t=${tok}`)).status).toBe(400)
  })

  it('şagird yoxdursa göndərilmir; ixrac; DELETE; sinif silinəndə CASCADE', async () => {
    const t = verified(await A.signup('Tək müəllim'))
    const id = (await mkClass(t)).class.id
    await put(t, id, { ...ON, consent: true })
    mail.length = 0
    await W.tick(SUNDAY_0930)
    expect(mail.filter((m) => m.to === t.email)).toHaveLength(0)
    expect(A.db.raw.prepare("SELECT status FROM class_weekly_sent WHERE class_id = ? AND week_end = '2026-12-20'").get(id).status).toBe('skipped')
    expect(W.exportUser(t.id).classes).toEqual([expect.objectContaining({ classId: id, enabled: true, weekday: 0 })])
    expect(W.summaryUser(t.id)).toEqual({ classes: 1 })
    expect(JSON.stringify(W.exportUser(t.id))).not.toMatch(/hash|token/i)
    expect((await json(await A.call(`/api/classes/${id}/weekly`, { method: 'DELETE', cookie: t.cookie }))).ok).toBe(true)
    expect(W.exportUser(t.id).classes).toEqual([])
    await put(t, id, { ...ON, consent: true })
    expect((await A.call(`/api/classes/${id}`, { method: 'DELETE', cookie: t.cookie })).status).toBe(200)
    expect(A.db.raw.prepare('SELECT COUNT(*) AS n FROM class_weekly WHERE class_id = ?').get(id).n).toBe(0)
    expect(A.db.raw.prepare('SELECT COUNT(*) AS n FROM class_weekly_sent WHERE class_id = ?').get(id).n).toBe(0)
  })
})
