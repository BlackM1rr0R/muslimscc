// Server: məscid təklifi (server/mosqueSuggest.js) — təsdiqlənməyən yer heç vaxt ictimai deyil, moderasiya rolu
// (panel, editor+), gündəlik / gözləyən limitləri, məsafə üzrə təkrar yoxlaması, başqasının təklifi (IDOR), ixrac.
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { startApp, require } from './server-together-helpers.js'

const auth = require('../../server/auth.js')
const users = require('../../server/users.js')
const kit = require('../../server/communityKit.js')
const ms = require('../../server/mosqueSuggest.js')

const ORIGIN = 'https://muslims.cc'
const DAY = 86400000
let clock = Date.UTC(2027, 0, 10, 8)
const M = { name: 'Nur məscidi', address: 'Nizami küçəsi 5', lat: 40.4, lng: 49.85, notes: 'Giriş həyətdəndir' }

describe('validSuggestion', () => {
  it('ad, yer, uzunluq, keçid və telefon', () => {
    expect(ms.validSuggestion({ ...M, lat: 40.1234567 })).toMatchObject({ name: 'Nur məscidi', lat: 40.12346 })
    expect(ms.validSuggestion({ ...M, name: 'x' }).error).toBe('bad_request')
    expect(ms.validSuggestion({ ...M, name: 'a'.repeat(81) }).error).toBe('bad_request')
    expect(ms.validSuggestion({ ...M, notes: 'a'.repeat(301) }).error).toBe('bad_request')
    for (const bad of [{ lat: 91 }, { lat: '40' }, { lat: null }, { lng: 181 }, { lat: 0, lng: 0 }]) expect(ms.validSuggestion({ ...M, ...bad }).error).toBe('bad_location')
    expect(ms.validSuggestion({ ...M, notes: 'bax spam.com' }).error).toBe('links_not_allowed')
    expect(ms.validSuggestion({ ...M, notes: '+994 50 123 45 67' }).error).toBe('personal_info')
    expect(ms.validSuggestion(null).error).toBe('bad_request')
    expect(ms.validSuggestion([]).error).toBe('bad_request')
  })
  it('metres: 0.001° enlik ≈ 111 m', () => {
    expect(ms.metres(40, 50, 40.001, 50)).toBeCloseTo(111.2, 0)
  })
})

describe('məscid təklifləri HTTP', () => {
  let app, a, b, editor, viewer
  const norole = { id: 0 }     // panel sessiyası var, amma moderasiya rolu yoxdur
  const api = '/api/mosque-suggestions', adm = '/api/admin/mosque-suggestions'
  const j = (r) => r.json()
  beforeAll(async () => {
    const authStore = {}
    app = await startApp((ex, { db, requireUser }) => {
      Object.assign(authStore, auth.createAuthStore(db))
      const store = users.createUsersStore(db)
      const requireAdmin = auth.createRequireAdmin({ legacyLogin: true, store: authStore, allowedOrigins: [ORIGIN] })
      const r = ms.createMosqueSuggestRouter({ db, requireUser, requireEditor: kit.createRequireEditor({ requireAdmin, adminRoleOf: (id) => (id === norole.id ? 'none' : store.adminRole(id)) }), now: () => clock })
      ex.use('/api', r)
      return { r, store }
    })
    const admin = async (email, role) => {
      const id = await authStore.createAdmin(email, 'admin-şifrəsi-çox-uzun-2026')
      if (role) app.store.setAdminRole(email, role)
      else norole.id = id
      return `${auth.COOKIE_NAME}=${authStore.createSession(id)}`
    }
    editor = await admin('editor@muslims.cc', 'editor')
    viewer = await admin('viewer@muslims.cc', '')
    a = await app.signup('Gizli Ad'); b = await app.signup('B')
  })
  afterAll(() => app.close())
  beforeEach(() => { app.db.raw.exec('DELETE FROM mosque_suggestions; UPDATE users SET email_verified = 1, disabled = 0') })
  const send = (u, over = {}) => app.call(api, { cookie: u.cookie, body: { ...M, ...over } })
  const act = (id, body, cookie = editor) => app.call(`${adm}/${id}`, { cookie, body })
  const pub = async () => (await j(await app.get(api))).items

  it('giriş, CSRF və təsdiqli e-poçt', async () => {
    expect((await app.call(api, { body: M })).status).toBe(401)
    expect((await app.call(api, { cookie: a.cookie, body: M, headers: { 'content-type': 'application/json' } })).status).toBe(403)
    app.db.raw.prepare('UPDATE users SET email_verified = 0 WHERE id = ?').run(a.id)
    expect((await j(await send(a))).code).toBe('verify_email')
  })

  it('gözləyən və rədd edilən heç vaxt ictimai deyil; təsdiqlənən — ad / hesab olmadan', async () => {
    const { item } = await j(await send(a))
    expect(item.status).toBe('pending')
    expect(await pub()).toEqual([])
    expect((await act(item.id, { action: 'reject', reason: 'not_found' })).status).toBe(200)
    expect(await pub()).toEqual([])
    expect((await j(await app.get(api + '/mine', a.cookie))).items[0]).toMatchObject({ status: 'rejected', reason: 'not_found' })
    await act(item.id, { action: 'approve' })
    expect(await pub()).toEqual([{ id: item.id, name: M.name, address: M.address, lat: M.lat, lng: M.lng, notes: M.notes }])
    app.db.raw.prepare('UPDATE users SET disabled = 1 WHERE id = ?').run(a.id)
    expect(await pub()).toEqual([])
  })

  it('moderasiya: adi istifadəçi, girişsiz və rolu olmayan panel hesabı keçmir; jurnal yazılır', async () => {
    const { item } = await j(await send(a))
    for (const cookie of [undefined, a.cookie]) {
      expect((await app.get(adm, cookie)).status).toBe(401)
      expect((await act(item.id, { action: 'approve' }, cookie || '')).status).toBe(401)
    }
    expect((await act(item.id, { action: 'approve' }, viewer)).status).toBe(403)
    expect(await pub()).toEqual([])
    const list = await j(await app.get(adm, editor))
    expect(list.counts.pending).toBe(1)
    expect(JSON.stringify(list)).not.toContain(a.email)
    expect(JSON.stringify(list)).not.toContain('Gizli Ad')
    expect((await act(item.id, { action: 'reject', reason: 'uydurma' })).status).toBe(400)
    expect((await act(item.id, { action: 'boom' })).status).toBe(400)
    expect((await act(999999, { action: 'approve' })).status).toBe(404)
    expect((await act(item.id, { action: 'delete' })).status).toBe(200)
    expect(app.db.raw.prepare('SELECT action, suggestion_id FROM mosque_suggestion_log ORDER BY id DESC').get()).toMatchObject({ action: 'delete', suggestion_id: item.id })
  })

  it('təkrar: təsdiqlənmiş və ya öz gözləyən yer 75 m-də → 409; başqasının gözləyəni yalnız moderatora görünür', async () => {
    const { item } = await j(await send(a))
    expect((await j(await send(a, { lat: M.lat + 0.0005 }))).code).toBe('duplicate')      // ≈ 55 m
    expect((await send(a, { lat: M.lat + 0.001 })).status).toBe(201)                      // ≈ 111 m
    const r = await send(b, { lat: M.lat - 0.0003 })
    expect(r.status).toBe(201)                                                            // sızma yoxdur
    expect(JSON.stringify(await j(r))).not.toContain('near')
    const q = await j(await app.get(adm, editor))
    expect(q.items.find((x) => x.id === item.id).near).toMatchObject([{ status: 'pending' }])
    await act(item.id, { action: 'approve' })
    expect((await j(await send(b, { lat: M.lat + 0.0001 }))).code).toBe('duplicate')
  })

  it('gündə 5 təklif, sonra 429; eyni anda ən çox 10 gözləyən', async () => {
    const go = (i) => send(a, { lat: 41 + i / 100 })
    for (let i = 0; i < ms.PER_DAY; i++) expect((await go(i)).status).toBe(201)
    const over = await go(20)
    expect([over.status, (await j(over)).code]).toEqual([429, 'daily_limit'])
    clock += DAY + 1000
    for (let i = 5; i < 10; i++) expect((await go(i)).status).toBe(201)
    clock += DAY + 1000
    expect((await j(await go(30))).code).toBe('too_many')
  })

  it('yalnız öz təklifini silir; hesab silinəndə təkliflər də silinir; ixracda var', async () => {
    const { item } = await j(await send(a))
    expect((await app.call(`${api}/${item.id}`, { method: 'DELETE', cookie: b.cookie })).status).toBe(404)
    expect(app.r.exportUser(a.id).suggestions).toHaveLength(1)
    expect(app.r.exportUser(b.id).suggestions).toHaveLength(0)
    expect((await app.call(`${api}/${item.id}`, { method: 'DELETE', cookie: a.cookie })).status).toBe(200)
    const d = await app.signup('D')
    app.db.raw.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(d.id)
    expect((await send(d)).status).toBe(201)
    await app.del(d)
    expect(app.db.raw.prepare('SELECT COUNT(*) n FROM mosque_suggestions').get().n).toBe(0)
  })

  it('purge: rədd 30 gün, gözləyən 90 gün; təsdiqlənən qalır', async () => {
    const ids = []
    for (let i = 0; i < 3; i++) ids.push((await j(await send(b, { lat: 42 + i }))).item.id)
    await act(ids[0], { action: 'reject', reason: 'other' })
    await act(ids[1], { action: 'approve' })
    const left = () => app.db.raw.prepare('SELECT id FROM mosque_suggestions ORDER BY id').all().map((x) => x.id)
    clock += 31 * DAY; app.r.purge()
    expect(left()).toEqual([ids[1], ids[2]])
    clock += 60 * DAY; app.r.purge()
    expect(left()).toEqual([ids[1]])
  })
})
