// Server: "Canlı kviz" (server/quizRoom.js) — giriş (yaratma), CSRF/mənşə, adsız qoşulma, həddlər, müddət,
// SSE bileti birdəfəlik, və ən əsası: şagird başqalarının cavabını və ya sayını heç vaxt görmür.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import fs from 'node:fs'
import { require, express, listen } from './server-helpers.js'

const qr = require('../../server/quizRoom.js')
const ORIGIN = 'https://muslims.cc'
const H = { 'content-type': 'application/json', 'x-requested-with': 'fetch' }
const Q = ['aaaaaa1', 'aaaaaa2', 'aaaaaa3']
let clock = Date.UTC(2026, 11, 31, 8, 0)

function openStream(url) {
  const ctrl = new AbortController(), events = []
  const ready = fetch(url, { signal: ctrl.signal }).then(async (r) => {
    if (r.status !== 200) return r.status
    const reader = r.body.getReader(), dec = new TextDecoder()
    let buf = ''
    ;(async () => {
      try {
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          buf += dec.decode(value, { stream: true })
          let i
          while ((i = buf.indexOf('\n\n')) >= 0) {
            const chunk = buf.slice(0, i); buf = buf.slice(i + 2)
            const ev = /^event: (.+)$/m.exec(chunk), data = /^data: (.+)$/m.exec(chunk)
            if (ev) events.push({ event: ev[1], data: JSON.parse(data[1]) })
          }
        }
      } catch { /* abort */ }
      events.ended = true
    })()
    return 200
  })
  return { events, ready, close: () => ctrl.abort() }
}
const waitFor = async (fn) => {
  for (let i = 0; i < 200; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 10)) }
  throw new Error('timeout')
}

describe('canlı kviz HTTP + SSE', () => {
  let srv, router, ipn = 0
  beforeAll(async () => {
    const app = express()
    app.set('trust proxy', 1)
    const requireUser = () => (req, res, next) => {
      const id = Number(req.headers['x-user'])
      if (!id) return res.status(401).json({ error: 'unauthenticated' })
      req.user = { id }
      next()
    }
    router = qr.createQuizRoomRouter({ requireUser, allowedOrigins: [ORIGIN], now: () => clock, sweepMs: 0, keepaliveMs: 50, maxStudents: 4,
      limits: { ...qr.LIMITS, badCode: { max: 3, windowMs: 60e3 } } })
    app.use('/api', router)
    srv = await listen(app)
  })
  afterAll(async () => { router.shutdown(); await srv.close() })

  const call = async (path, { method = 'POST', body, user, ip, headers = H } = {}) => {
    const r = await fetch(`${srv.url}/api/quiz-rooms${path}`, {
      method, headers: { 'x-forwarded-for': ip || `10.1.${ipn++ % 250}.1`, ...headers, ...(user ? { 'x-user': String(user) } : {}) }, body: body === undefined ? undefined : JSON.stringify(body),
    })
    return { status: r.status, body: await r.json(), raw: r }
  }
  let uid = 100
  const open = async (questions = Q, user = ++uid) => { const r = await call('/rooms', { user, body: { questions } }); return { ...r.body, status: r.status, user } }
  const join = async (code, extra) => (await call('/join', { body: { code, ...extra } })).body
  const act = (room, who, body) => call(`/${room.room}/action`, { body: { pid: who.pid, secret: who.secret, ...body } })
  const ticket = async (room, who) => (await call(`/${room.room}/ticket`, { body: { pid: who.pid, secret: who.secret } })).body.ticket
  const stream = async (room, who) => { const s = openStream(`${srv.url}/api/quiz-rooms/${room.room}/events?t=${await ticket(room, who)}`); expect(await s.ready).toBe(200); return s }

  it('otağı yalnız girişli istifadəçi açır; suallar yoxlanır', async () => {
    expect((await call('/rooms', { body: { questions: Q } })).status).toBe(401)
    for (const questions of [undefined, [], ['x'], ['<script>'], [Q[0], Q[0]], Array.from({ length: 21 }, (_, i) => `q${String(i).padStart(6, '0')}`), [1]]) {
      expect((await call('/rooms', { user: 1, body: { questions } })).body.code).toBe('bad_questions')
    }
    const r = await open()
    expect(r.status).toBe(201)
    expect(r.code).toMatch(/^\d{6}$/)
    expect(r.state).toMatchObject({ role: 'host', phase: 'lobby', total: 3, joined: 0 })
  })

  it('yad mənşə və başlıqsız sorğu rədd olunur', async () => {
    const r = await open()
    for (const headers of [{ 'content-type': 'application/json' }, { ...H, origin: 'https://evil.example' }]) {
      expect((await call('/join', { body: { code: r.code }, headers })).status).toBe(403)
      expect((await call(`/${r.room}/action`, { body: { pid: r.pid, secret: r.secret, type: 'start' }, headers })).status).toBe(403)
      expect((await call(`/${r.room}/ticket`, { body: { pid: r.pid, secret: r.secret }, headers })).status).toBe(403)
    }
    expect((await call('/join', { body: { code: r.code }, headers: { ...H, origin: ORIGIN } })).status).toBe(200)
  })

  it('qoşulma adsızdır: göndərilən ad saxlanmır', async () => {
    const r = await open()
    const s = await join(r.code, { name: 'Aysel', email: 'a@example.com' })
    expect(s.state).toMatchObject({ role: 'student', phase: 'lobby', questions: [], mine: [] })
    const room = router.rooms.get(r.room)
    expect(JSON.stringify([...room.students.values()].map((p) => ({ ...p, conns: 0 })))).not.toMatch(/Aysel|example/)
    expect(JSON.stringify([...room.students.values()].map((p) => ({ ...p, conns: 0 })))).not.toContain(s.secret)   // sirr yalnız heş
  })

  it('şagird başqalarının cavabını və sayını görmür; müəllim yalnız say görür', async () => {
    const r = await open()
    const a = await join(r.code), b = await join(r.code)
    const sa = await stream(r, a), sh = await stream(r, r)
    await act(r, r, { type: 'start' })
    await act(r, b, { type: 'answer', i: 0, a: 3 })
    await act(r, a, { type: 'answer', i: 0, a: 1 })
    await act(r, a, { type: 'answer', i: 0, a: 2 })   // göstərilənə qədər dəyişmək olar
    const shown = (await act(r, r, { type: 'reveal' })).body.state
    expect(shown.counts).toEqual([[0, 0, 1, 1]])
    const last = await waitFor(() => { const e = sa.events.at(-1); return e?.data.phase === 'shown' && e.data })
    expect(last.mine).toEqual([2])
    for (const e of sa.events) {
      expect(Object.keys(e.data).sort()).toEqual(['i', 'id', 'mine', 'phase', 'questions', 'role', 'seq', 'total'])
      expect(e.data.mine.every((x) => x === null || x === 1 || x === 2)).toBe(true)
      expect(e.data.questions.length).toBeLessThanOrEqual(1)       // gələcək suallar da getmir
    }
    // Müəllimə kim seçdiyi getmir: iştirakçı id-ləri yoxdur
    expect(JSON.stringify(sh.events)).not.toContain(a.pid)
    // Başqasının sirri / id-si ilə vəziyyət almaq olmaz
    expect((await call(`/${r.room}/ticket`, { body: { pid: b.pid, secret: a.secret } })).status).toBe(403)
    expect((await act(r, a, { type: 'reveal' })).body.code).toBe('host_only')
    expect((await act(r, r, { type: 'answer', i: 0, a: 1 })).body.code).toBe('student_only')
    sa.close(); sh.close()
  })

  it('mərhələlər: gec, səhv və köhnə suala cavab qəbul olunmur; sonda bitir', async () => {
    const r = await open(Q.slice(0, 2)), s = await join(r.code)
    expect((await act(r, s, { type: 'answer', i: 0, a: 0 })).body.code).toBe('wrong_phase')
    expect((await act(r, r, { type: 'reveal' })).body.code).toBe('wrong_phase')
    await act(r, r, { type: 'start' })
    for (const a of [4, -1, 1.5, '1', null]) expect((await act(r, s, { type: 'answer', i: 0, a })).body.code).toBe('bad_answer')
    await act(r, r, { type: 'reveal' })
    expect((await act(r, s, { type: 'answer', i: 0, a: 0 })).body.code).toBe('wrong_phase')
    await act(r, r, { type: 'next' })
    expect((await act(r, s, { type: 'answer', i: 0, a: 0 })).body.code).toBe('wrong_phase')
    const mine = (await act(r, s, { type: 'answer', i: 1, a: 0 })).body.state.mine
    expect(mine).toEqual([null, 0])
    await act(r, r, { type: 'reveal' })
    expect((await act(r, r, { type: 'next' })).body.state.phase).toBe('done')
    expect((await act(r, r, { type: 'next' })).body.code).toBe('wrong_phase')
  })

  it('otaq həddi, çıxan yer boşaldır', async () => {
    const r = await open()
    const s = []
    for (let i = 0; i < 4; i++) s.push(await join(r.code))
    expect((await call('/join', { body: { code: r.code } })).body.code).toBe('room_full')
    await act(r, s[0], { type: 'leave' })
    expect((await call('/join', { body: { code: r.code } })).status).toBe(200)
  })

  it('dolu otaq: qoşulub heç bağlanmayanların yeri 90 saniyədən sonra boşalır', async () => {
    const r = await open()
    for (let i = 0; i < 4; i++) await join(r.code)
    expect((await call('/join', { body: { code: r.code } })).body.code).toBe('room_full')
    clock += 91e3
    expect((await call('/join', { body: { code: r.code } })).status).toBe(200)
  })

  it('yanlış kod: 404, sonra 429 (düz kod da)', async () => {
    const r = await open(), ip = '10.9.9.9'
    for (const code of ['abc', '000000x', null]) expect((await call('/join', { ip, body: { code } })).body.code).toBe('bad_code')
    expect((await call('/join', { ip, body: { code: r.code } })).status).toBe(429)
    expect((await call('/join', { body: { code: r.code } })).status).toBe(200)
  })

  it('bilet birdəfəlikdir və 60 saniyəyə bitir', async () => {
    const r = await open(), url = `${srv.url}/api/quiz-rooms/${r.room}/events?t=`
    const t = await ticket(r, r)
    const s = openStream(url + t)
    expect(await s.ready).toBe(200)
    expect((await fetch(url + t)).status).toBe(403)
    const old = await ticket(r, r)
    clock += qr.TICKET_MS + 1
    expect((await fetch(url + old)).status).toBe(403)
    s.close()
  })

  it('fəaliyyətsizlik və ən çox yaş: otaq silinir, hamıya "closed" gedir', async () => {
    const r = await open(), s = await join(r.code), es = await stream(r, s)
    clock += qr.IDLE_MS + 1
    expect((await act(r, r, { type: 'start' })).status).toBe(404)
    await waitFor(() => es.events.at(-1)?.event === 'closed' && es.events.ended)
    expect(router.rooms.has(r.room)).toBe(false)
    const r2 = await open()
    for (let i = 0; i < 5; i++) { clock += qr.IDLE_MS - 1000; await join(r2.code) }   // fəaliyyət var, amma 4 saatdan çox
    expect(router.rooms.has(r2.room)).toBe(false)
    const r3 = await open()
    clock += qr.IDLE_MS + 1
    expect(router.sweep()).toBeGreaterThan(0)
    expect(router.rooms.has(r3.room)).toBe(false)
  })

  it('müəllim: siyahı, geri alma (köhnə sirr ölür), 2 otaq həddi, hesab silinəndə bağlanma', async () => {
    const r = await open()
    expect((await call('/mine', { method: 'GET', user: r.user })).body.rooms).toEqual([{ id: r.room, code: r.code, phase: 'lobby', joined: 0, total: 3 }])
    expect((await call('/mine', { method: 'GET' })).status).toBe(401)
    expect((await call(`/rooms/${r.room}/reclaim`, { user: 9999, body: {} })).status).toBe(404)
    const n = (await call(`/rooms/${r.room}/reclaim`, { user: r.user, body: {} })).body
    expect((await act(r, r, { type: 'start' })).status).toBe(403)
    expect((await act(r, n, { type: 'start' })).status).toBe(200)
    const r2 = await open(Q, r.user), r3 = await open(Q, r.user)
    expect([r, r2, r3].map((x) => router.rooms.has(x.room))).toEqual([false, true, true])
    expect(router.exportUser(r.user)).toEqual({ openRooms: 2 })
    router.closeOwnerRooms(r.user)
    expect(router.rooms.has(r2.room) || router.rooms.has(r3.room)).toBe(false)
  })

  it('bağla: kod dərhal ölür; böyük gövdə 413; keş yoxdur', async () => {
    const r = await open()
    expect((await act(r, r, { type: 'close' })).body.closed).toBe(true)
    expect((await call('/join', { body: { code: r.code } })).status).toBe(404)
    const big = await call('/join', { body: { code: '1'.repeat(5000) } })
    expect(big.status).toBe(413)
    expect(big.raw.headers.get('cache-control')).toBe('no-store')
  })
})

it('server.js: modul əvvəlcədən yüklənir, limit və hesab silinməsi bağlıdır', () => {
  const s = fs.readFileSync('server/server.js', 'utf8')
  expect(s.match(/quizRoom'/g).length).toBeGreaterThanOrEqual(2)
  expect(s).toMatch(/app\.use\('\/api\/quiz-rooms', limit\(/)
  expect(s).toMatch(/quizRoomRouter\.closeOwnerRooms/)
})
