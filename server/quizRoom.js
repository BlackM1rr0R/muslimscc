// ═══════════════════════════════════════════════════════════════════════
// "Canlı kviz" — müəllim otaq açır, şagirdlər telefondan kod və ya keçidlə qoşulur, hamı eyni suala cavab verir
//
// • Otağı YALNIZ daxil olmuş istifadəçi açır (requireUser). Şagird HESABSIZ və ADSIZ qoşulur: server heç bir
//   ad, ləqəb və ya şəxsi məlumat soruşmur və saxlamır (uşaqlar istifadə edə bilər). Naməlum sahələr oxunmur.
// • Reytinq YOXDUR (sahibin qaydası): müəllim yalnız hər variantı NEÇƏ nəfərin seçdiyini görür, kimin seçdiyini yox;
//   şagirdə yalnız ÖZ cavabları göndərilir — başqalarının cavabı və ya sayı onun vəziyyətində ümumiyyətlə yoxdur.
// • Server sual mətnini bilmir: yalnız sualın açarını (src/components/quiz/quizBank.js) — mətni hər cihaz öz
//   dilində göstərir. İstifadəçi mətni otağa düşə bilməz.
// • Nəqliyyat readTogether.js kimidir: server → klient SSE, klient → server POST; birdəfəlik 60 saniyəlik bilet.
//   Hər dəyişiklikdə tam vəziyyət gedir (müəllimə və şagirdə FƏRQLİ), ona görə itən hadisə yoxdur.
// • Yalnız YADDAŞDA: bazaya, jurnala heç nə yazılmır. Otaq bağlananda, 1 saat fəaliyyətsizlikdə və ya 4 saatdan
//   sonra silinir. API yenidən başlayanda otaqlar da bağlanır.
// • Həddlər: istifadəçi başına 2 otaq (yenisi açılanda ən köhnəsi bağlanır), otaqda 60 şagird, cəmi 300 otaq / 3000
//   bağlantı. Bir sinif bir IP-dən qoşulur — qoşulma limiti buna görə genişdir, YANLIŞ kod limiti isə dardır.
//
//   POST /api/quiz-rooms/rooms             (girişli)  { questions: [açar…] } → 201 { room, code, pid, secret, state }
//   GET  /api/quiz-rooms/mine              (girişli)  → { rooms: [{ id, code, phase, joined, total }] }
//   POST /api/quiz-rooms/rooms/:id/reclaim (girişli)  → { room, code, pid, secret, state }
//   POST /api/quiz-rooms/join              { code } → { room, pid, secret, state }
//   POST /api/quiz-rooms/:id/ticket        { pid, secret } → { ticket }
//   GET  /api/quiz-rooms/:id/events?t=…    → text/event-stream (event: state | closed)
//   POST /api/quiz-rooms/:id/action        { pid, secret, type, … } → { ok, state? }
//        müəllim: start · reveal · next · close   ·   şagird: answer { i, a } · leave
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const crypto = require('node:crypto')
const express = require('express')
const { csrfRejected } = require('./auth')
const { createIpKeyer } = require('./ipKey')

const MAX_ROOMS = 300
const MAX_ROOMS_PER_USER = 2
const MAX_STUDENTS = 60
const MAX_QUESTIONS = 20
const OPTIONS = 4
const MAX_CONN_PER_PARTICIPANT = 3
const MAX_CONN_TOTAL = 3000
const IDLE_MS = 3600e3
const MAX_AGE_MS = 4 * 3600e3
const TICKET_MS = 60e3
const GHOST_MS = 90e3        // bağlantısı olmayan şagirdin yeri otaq DOLANDA bu müddətdən sonra boşalır
const KEEPALIVE_MS = 25e3
const SWEEP_MS = 60e3
const LIMITS = {
  create: { max: 20, windowMs: 3600e3 },         // istifadəçi üzrə
  join: { max: 150, windowMs: 10 * 60e3 },       // IP üzrə — bütün sinif bir Wi-Fi-dadır
  badCode: { max: 60, windowMs: 10 * 60e3 },     // IP üzrə — yanlış kodlar (təxmin etməyə qarşı)
  ticket: { max: 300, windowMs: 60e3 },          // IP üzrə
  action: { max: 60, windowMs: 60e3 },           // iştirakçı üzrə
}

const ROOM_RE = /^[a-z0-9]{10}$/
const PID_RE = /^[a-z0-9]{8}$/
const SECRET_RE = /^[A-Za-z0-9_-]{22}$/
const CODE_RE = /^\d{6}$/
const QID_RE = /^[a-z0-9]{7}$/
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex')
const secret = () => crypto.randomBytes(16).toString('base64url')
const ABC = 'abcdefghijklmnopqrstuvwxyz0123456789'
function randId(len) {
  let s = ''
  while (s.length < len) for (const b of crypto.randomBytes(len * 2)) { if (b < 252 && s.length < len) s += ABC[b % 36] }
  return s
}
function sameHash(value, h) {
  if (typeof value !== 'string' || !SECRET_RE.test(value) || typeof h !== 'string') return false
  const a = Buffer.from(sha256(value), 'hex'), b = Buffer.from(h, 'hex')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

function createQuizRoomRouter({
  requireUser, allowedOrigins = [], now = () => Date.now(), limits = LIMITS, sweepMs = SWEEP_MS, keepaliveMs = KEEPALIVE_MS,
  maxConnTotal = MAX_CONN_TOTAL, maxStudents = MAX_STUDENTS,
} = {}) {
  const router = express.Router()
  const json = express.json({ limit: '2kb' })
  const auth = requireUser()
  const rooms = new Map()      // id → room
  const codes = new Map()      // 6 rəqəmli kod → room id
  const tickets = new Map()    // sha256(bilet) → { room, pid, exp }
  const allConns = new Map()   // res → cleanup (ilk — ən köhnə)
  const ipKey = createIpKeyer()

  // ── Limit sayğacları (yalnız yaddaşda) ──
  const buckets = Object.fromEntries(Object.keys(limits).map((k) => [k, new Map()]))
  const recent = (kind, key) => (buckets[kind].get(key) || []).filter((x) => now() - x < limits[kind].windowMs)
  const blocked = (kind, key) => recent(kind, key).length >= limits[kind].max
  function hit(kind, key) {
    const list = recent(kind, key)
    list.push(now())
    if (buckets[kind].size > 20000) buckets[kind].clear()
    buckets[kind].set(key, list)
  }
  const limited = (kind, key) => { if (blocked(kind, key)) return true; hit(kind, key); return false }

  const err = (res, status, code) => res.status(status).json({ error: code, code })
  const csrf = (req, res, next) => (csrfRejected(req, allowedOrigins) ? err(res, 403, 'forbidden') : next())
  const body = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {})

  // ── Vəziyyət: müəllim və şagird üçün AYRI (şagirdin obyektində saylar və başqaları yoxdur) ──
  const shownTo = (room) => (room.phase === 'lobby' ? 0 : room.i + 1)
  function hostState(room) {
    const st = [...room.students.values()]
    const counts = room.questions.slice(0, shownTo(room)).map((_, i) => {
      const c = Array(OPTIONS).fill(0)
      for (const p of st) if (p.answers[i] != null) c[p.answers[i]]++
      return c
    })
    return {
      role: 'host', id: room.id, code: room.code, phase: room.phase, i: room.i, total: room.questions.length, questions: room.questions,
      counts, joined: st.length, online: st.filter((p) => p.conns.size > 0).length, seq: room.seq,
    }
  }
  function studentState(room, p) {
    const n = shownTo(room)
    return {
      role: 'student', id: room.id, phase: room.phase, i: room.i, total: room.questions.length, questions: room.questions.slice(0, n),
      mine: room.questions.slice(0, n).map((_, i) => p.answers[i] ?? null), seq: room.seq,
    }
  }
  const stateFor = (room, p) => (p.host ? hostState(room) : studentState(room, p))
  function send(res, event, data) {
    try { res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`) } catch { /* bağlantı qırılıb */ }
  }
  const push = (room, p) => { if (p.conns.size) { const s = stateFor(room, p); for (const res of p.conns) send(res, 'state', s) } }
  /** Müəllimin addımı — hamıya; şagirdin hərəkəti — yalnız müəllimə və özünə */
  function changed(room, only) {
    room.seq++
    push(room, room.host)
    for (const p of only ? [only] : room.students.values()) if (!p.host) push(room, p)
  }
  const touch = (room) => { room.lastActivity = now() }
  function endConns(p) {
    for (const res of [...p.conns]) {
      send(res, 'closed', {})
      try { res.end() } catch { /* */ }
    }
  }
  function closeRoom(room) {
    if (!rooms.delete(room.id)) return
    codes.delete(room.code)
    endConns(room.host)
    for (const p of room.students.values()) endConns(p)
    room.students.clear()
  }
  const expired = (room) => now() - room.lastActivity > IDLE_MS || now() - room.createdAt > MAX_AGE_MS
  /** Canlı otaq | null — müddəti bitmiş otaq təmizləmə gözləmədən bağlanır */
  function liveRoom(id) {
    const room = ROOM_RE.test(String(id || '')) ? rooms.get(id) : null
    if (room && expired(room)) { closeRoom(room); return null }
    return room || null
  }
  const roomsOf = (userId) => [...rooms.values()].filter((r) => r.ownerId === userId && !expired(r))

  function participant(host) {
    const s = secret()
    return { p: { pid: randId(8), host, secretHash: sha256(s), answers: [], conns: new Set(), seen: now() }, secret: s }
  }
  function member(req, res) {
    const room = liveRoom(req.params.id)
    if (!room) { err(res, 404, 'not_found'); return null }
    const b = body(req)
    const p = !PID_RE.test(String(b.pid || '')) ? null : b.pid === room.host.pid ? room.host : room.students.get(b.pid)
    if (!p || !sameHash(b.secret, p.secretHash)) { err(res, 403, 'forbidden'); return null }
    return { room, p }
  }

  router.use('/quiz-rooms', (req, res, next) => { res.set('Cache-Control', 'no-store'); next() })

  // ── Yaratma (girişli) ──
  router.post('/quiz-rooms/rooms', auth, json, (req, res) => {
    const uid = req.user.id
    if (limited('create', `u${uid}`)) return err(res, 429, 'rate_limited')
    const qs = body(req).questions
    if (!Array.isArray(qs) || !qs.length || qs.length > MAX_QUESTIONS || new Set(qs).size !== qs.length
      || qs.some((q) => typeof q !== 'string' || !QID_RE.test(q))) return err(res, 400, 'bad_questions')
    for (const old of roomsOf(uid).slice(0, -(MAX_ROOMS_PER_USER - 1))) closeRoom(old)
    if (rooms.size >= MAX_ROOMS) sweep()
    if (rooms.size >= MAX_ROOMS) return err(res, 503, 'full')
    let id, code
    do { id = randId(10) } while (rooms.has(id))
    do { code = String(crypto.randomInt(0, 1e6)).padStart(6, '0') } while (codes.has(code))
    const t = now()
    const h = participant(true)
    const room = { id, code, ownerId: uid, questions: [...qs], phase: 'lobby', i: 0, createdAt: t, lastActivity: t, seq: 0, host: h.p, students: new Map() }
    rooms.set(id, room)
    codes.set(code, id)
    res.status(201).json({ room: id, code, pid: h.p.pid, secret: h.secret, state: hostState(room) })
  })

  router.get('/quiz-rooms/mine', auth, (req, res) => {
    res.json({ rooms: roomsOf(req.user.id).map((r) => ({ id: r.id, code: r.code, phase: r.phase, joined: r.students.size, total: r.questions.length })) })
  })

  // Müəllim səhifəni bağlayıb / başqa cihazdadır: sahib idarəni geri alır (köhnə cihaz ayrılır)
  router.post('/quiz-rooms/rooms/:id/reclaim', auth, (req, res) => {
    const room = liveRoom(req.params.id)
    if (!room || room.ownerId !== req.user.id) return err(res, 404, 'not_found')
    const s = secret()
    room.host.secretHash = sha256(s)
    endConns(room.host)
    touch(room)
    res.json({ room: room.id, code: room.code, pid: room.host.pid, secret: s, state: hostState(room) })
  })

  // ── Qoşulma (hesabsız, adsız) ──
  router.post('/quiz-rooms/join', csrf, json, (req, res) => {
    const ip = ipKey(req)
    if (blocked('badCode', ip) || limited('join', ip)) return err(res, 429, 'rate_limited')
    const code = body(req).code
    const room = typeof code === 'string' && CODE_RE.test(code) && codes.has(code) ? liveRoom(codes.get(code)) : null
    if (!room) { hit('badCode', ip); return err(res, 404, 'bad_code') }
    if (room.students.size >= maxStudents) {
      for (const [pid, s] of room.students) if (!s.conns.size && now() - s.seen > GHOST_MS) room.students.delete(pid)
    }
    if (room.students.size >= maxStudents) return err(res, 409, 'room_full')
    const me = participant(false)
    while (room.students.has(me.p.pid) || me.p.pid === room.host.pid) me.p.pid = randId(8)
    room.students.set(me.p.pid, me.p)
    touch(room)
    changed(room, me.p)
    res.json({ room: room.id, pid: me.p.pid, secret: me.secret, state: studentState(room, me.p) })
  })

  // ── SSE bileti + axın ──
  router.post('/quiz-rooms/:id/ticket', csrf, json, (req, res) => {
    if (limited('ticket', ipKey(req))) return err(res, 429, 'rate_limited')
    const m = member(req, res); if (!m) return
    const t = secret()
    tickets.set(sha256(t), { room: m.room.id, pid: m.p.pid, exp: now() + TICKET_MS })
    res.json({ ticket: t })
  })

  router.get('/quiz-rooms/:id/events', (req, res) => {
    const t = String(req.query.t || '')
    const key = SECRET_RE.test(t) ? sha256(t) : ''
    const tk = key && tickets.get(key)
    if (tk) tickets.delete(key)   // birdəfəlik
    const room = tk && tk.room === req.params.id && tk.exp > now() ? liveRoom(tk.room) : null
    const p = !room ? null : tk.pid === room.host.pid ? room.host : room.students.get(tk.pid)
    if (!p) return err(res, 403, 'forbidden')
    if (p.conns.size >= MAX_CONN_PER_PARTICIPANT) return err(res, 429, 'too_many_connections')
    while (allConns.size >= maxConnTotal) {
      const [oldest, close] = allConns.entries().next().value
      close()
      try { oldest.end() } catch { /* */ }
    }
    res.status(200).set({
      'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', Connection: 'keep-alive',
    })
    res.flushHeaders?.()
    res.write('retry: 3000\n\n')
    p.conns.add(res)
    changed(room, p)
    const ka = setInterval(() => { try { res.write(': k\n\n') } catch { /* */ } }, keepaliveMs)
    if (ka.unref) ka.unref()
    let done = false
    const cleanup = () => {
      if (done) return
      done = true
      clearInterval(ka)
      allConns.delete(res)
      p.conns.delete(res)
      p.seen = now()
      if (!p.host && rooms.get(room.id) === room) changed(room, p)
    }
    allConns.set(res, cleanup)
    req.on('close', cleanup)
    res.on('close', cleanup)
  })

  // ── Əməliyyatlar ──
  router.post('/quiz-rooms/:id/action', csrf, json, (req, res) => {
    const m = member(req, res); if (!m) return
    const { room, p } = m
    if (limited('action', `${room.id}:${p.pid}`)) return err(res, 429, 'rate_limited')
    const b = body(req)
    if (['start', 'reveal', 'next', 'close'].includes(b.type) && !p.host) return err(res, 403, 'host_only')
    if (['answer', 'leave'].includes(b.type) && p.host) return err(res, 403, 'student_only')
    let only = null
    switch (b.type) {
      case 'start':
        if (room.phase !== 'lobby') return err(res, 409, 'wrong_phase')
        room.phase = 'open'
        break
      case 'reveal':
        if (room.phase !== 'open') return err(res, 409, 'wrong_phase')
        room.phase = 'shown'
        break
      case 'next':
        if (room.phase !== 'shown') return err(res, 409, 'wrong_phase')
        if (room.i + 1 < room.questions.length) { room.i++; room.phase = 'open' } else room.phase = 'done'
        break
      case 'answer':
        // Cavab yalnız CARİ açıq suala; müəllim göstərənə qədər dəyişmək olar
        if (room.phase !== 'open' || b.i !== room.i) return err(res, 409, 'wrong_phase')
        if (!Number.isInteger(b.a) || b.a < 0 || b.a >= OPTIONS) return err(res, 400, 'bad_answer')
        p.answers[room.i] = b.a
        only = p
        break
      case 'leave':
        room.students.delete(p.pid)
        endConns(p)
        touch(room)
        changed(room, room.host)
        return res.json({ ok: true })
      case 'close':
        closeRoom(room)
        return res.json({ ok: true, closed: true })
      default:
        return err(res, 400, 'bad_request')
    }
    touch(room)
    changed(room, only)
    res.json({ ok: true, state: stateFor(room, p) })
  })

  // eslint-disable-next-line no-unused-vars
  router.use('/quiz-rooms', (e, req, res, next) => {
    const status = e && (e.status || e.statusCode)
    if (status === 413) return err(res, 413, 'too_large')
    if (status === 400) return err(res, 400, 'bad_request')
    console.error('quiz-rooms error:', e && e.message)
    err(res, 500, 'server_error')
  })

  function sweep() {
    let n = 0
    for (const room of [...rooms.values()]) if (expired(room)) { closeRoom(room); n++ }
    const t = now()
    for (const [k, v] of tickets) if (v.exp <= t) tickets.delete(k)
    return n
  }
  const timer = sweepMs > 0 ? setInterval(sweep, sweepMs) : null
  if (timer && timer.unref) timer.unref()

  router.sweep = sweep
  router.rooms = rooms
  router.connections = () => allConns.size
  router.closeOwnerRooms = (userId) => { for (const r of roomsOf(userId)) closeRoom(r) }
  router.exportUser = (userId) => ({ openRooms: roomsOf(userId).length })
  router.shutdown = () => { if (timer) clearInterval(timer); for (const r of [...rooms.values()]) closeRoom(r) }
  return router
}

module.exports = {
  createQuizRoomRouter, LIMITS, MAX_ROOMS, MAX_ROOMS_PER_USER, MAX_STUDENTS, MAX_QUESTIONS, OPTIONS, IDLE_MS, MAX_AGE_MS, TICKET_MS,
}
