// ═══════════════════════════════════════════════════════════════════════
// Öz Core Web Vitals ölçümümüz (LCP, CLS, INP) — yalnız CƏMLƏR (2026-12-20)
//
// Klient (src/utils/webVitals.js): səhifə açılışlarının ~10%-i (təsadüfi, heç nə saxlanmır) səhifə
// gizlənəndə bir mayak göndərir: { g: <marşrut qrupu>, m: { LCP, CLS, INP } }.
//
// Məxfilik (dəyişmə — PrivacyPage "Sayt sürəti ölçümü"):
//   • Kuki, ID, localStorage, barmaq izi YOXDUR; tam URL, sorğu sətri, referrer göndərilmir.
//   • IP diskə YAZILMIR — yalnız yaddaşda 1 dəqiqəlik sorğu limiti üçün.
//   • Bazada yalnız gün × marşrut qrupu × cihaz növü × ölçü × histogram qutusu → say.
//     Tək ziyarəti, ardıcıllığı, istifadəçini bərpa etmək mümkün deyil.
//   • DNT: 1 / Sec-GPC: 1, botlar (server/analytics.js qaydası) — sayılmır. Saxlama: 90 gün.
//
// Persentillər (p50/p75/p95) histogramdan hesablanır — qutunun yuxarı sərhədi (təxmini, yuxarı yuvarlaq).
// Qutu sərhədləri Google-un "yaxşı / yaxşılaşdırılmalı / zəif" hədlərini (LCP 2.5/4 s, INP 200/500 ms,
// CLS 0.1/0.25) DƏQİQ ehtiva edir — bu üç pay dəqiqdir.
//
// API:
//   POST /api/v                 — mayak (sendBeacon, text/plain), gövdə ≤ 512 bayt → 204
//   GET  /api/admin/vitals?days=7|28|90  — yalnız admin: qrup × cihaz × ölçü cəmləri
// İstifadə (server.js): const wv = require('./webVitals'); wv.migrate(db, { allowedOrigins })
// Testlər: createWebVitals({ db, now, rateMax, … }) — tests/unit/server-web-vitals.test.js
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const { isBot, optedOut, deviceClass, dayOf, addDays } = require('./analytics')

// Qutu sərhədləri (daxil olmaqla): dəyər ≤ BOUNDS[i] → qutu i; hamısından böyük → son qutu (overflow)
const BOUNDS = {
  LCP: [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 8000, 10000, 15000, 20000],
  INP: [50, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1500, 2000, 3000],
  CLS: [0.01, 0.025, 0.05, 0.075, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.75, 1, 2],
}
const METRICS = Object.keys(BOUNDS)
const THRESHOLDS = { LCP: [2500, 4000], INP: [200, 500], CLS: [0.1, 0.25] }
// Ağlabatan dəyər aralığı (zibil/saxta mayak atılır)
const MAX_VALUE = { LCP: 120000, INP: 60000, CLS: 50 }
const GROUP_RE = /^[a-z][a-z0-9-]{0,39}(:d)?$/

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS web_vitals_daily (
    day    TEXT NOT NULL,
    grp    TEXT NOT NULL,
    device TEXT NOT NULL,
    metric TEXT NOT NULL,
    bucket INTEGER NOT NULL,
    count  INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, grp, device, metric, bucket)
  ) WITHOUT ROWID;
`

/** Dəyər → qutu indeksi (0 … BOUNDS.length) və ya -1 (yararsız). */
function bucketOf(metric, v) {
  const b = BOUNDS[metric]
  if (!b || typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > MAX_VALUE[metric]) return -1
  for (let i = 0; i < b.length; i++) if (v <= b[i]) return i
  return b.length
}

/** Qutu sayları (indeks → say) → { n, p50, p75, p95, good, ni, poor } — persentil = qutunun yuxarı sərhədi. */
function summarize(metric, counts) {
  const b = BOUNDS[metric]
  const arr = Array.from({ length: b.length + 1 }, (_, i) => Number(counts[i] || 0))
  const n = arr.reduce((a, x) => a + x, 0)
  const pct = (p) => {
    if (!n) return null
    const need = Math.ceil(n * p)
    let acc = 0
    for (let i = 0; i < arr.length; i++) { acc += arr[i]; if (acc >= need) return i < b.length ? b[i] : null }
    return null // overflow qutusu — "> son sərhəd"
  }
  const [good, poor] = THRESHOLDS[metric]
  let g = 0, ni = 0, pr = 0
  arr.forEach((c, i) => { const up = i < b.length ? b[i] : Infinity; if (up <= good) g += c; else if (up <= poor) ni += c; else pr += c })
  return { n, p50: pct(0.5), p75: pct(0.75), p95: pct(0.95), good: g, ni, poor: pr, over: b[b.length - 1] }
}

/** Mayak gövdəsi → { grp, values: { LCP?, CLS?, INP? } } | null */
function parseBeacon(raw) {
  let v = raw
  if (typeof raw === 'string') { try { v = JSON.parse(raw) } catch { return null } }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null
  const grp = typeof v.g === 'string' ? v.g.trim().toLowerCase() : ''
  if (!GROUP_RE.test(grp) || grp.startsWith('admin')) return null
  const m = v.m && typeof v.m === 'object' && !Array.isArray(v.m) ? v.m : null
  if (!m) return null
  const values = {}
  for (const k of METRICS) if (bucketOf(k, m[k]) >= 0) values[k] = m[k]
  return Object.keys(values).length ? { grp, values } : null
}

const clientIp = (req) => String(req.ip || (req.socket && req.socket.remoteAddress) || '')

function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Cache-Control', 'no-store')
  if (body === undefined) return res.end()
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

/** Gövdə (≤ max bayt): Express parser-i oxuyubsa onu, yoxdursa xam axın. */
function readBody(req, max) {
  if (typeof req.body === 'string') return Promise.resolve(req.body)
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body) && Object.keys(req.body).length) return Promise.resolve(req.body)
  if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body.toString('utf8'))
  if (req.readableEnded) return Promise.resolve('')
  if (Number(req.headers && req.headers['content-length']) > max) { req.resume(); return Promise.reject(Object.assign(new Error('too large'), { status: 413 })) }
  return new Promise((resolve, reject) => {
    let size = 0, over = false
    const chunks = []
    req.on('data', (c) => { if (over) return; size += c.length; if (size > max) { over = true; chunks.length = 0; return } chunks.push(c) })
    req.on('end', () => (over ? reject(Object.assign(new Error('too large'), { status: 413 })) : resolve(Buffer.concat(chunks).toString('utf8'))))
    req.on('error', reject)
  })
}

/**
 * opts: db, now, rateMax (IP başına dəqiqədə, 20), rateWindowMs, retentionDays (90),
 *       maxGroupsPerDay (gündə fərqli qrup, 400 — artığı "(other)"), allowedOrigins
 */
function createWebVitals(opts = {}) {
  const { db, now = () => Date.now(), rateMax = 20, rateWindowMs = 60e3, retentionDays = 90, maxGroupsPerDay = 400, allowedOrigins = null } = opts
  if (!db) throw new Error('webVitals: db lazımdır')
  const raw = db.raw || db
  raw.exec(SCHEMA)
  const st = {
    bump: raw.prepare(`INSERT INTO web_vitals_daily (day, grp, device, metric, bucket, count) VALUES (?, ?, ?, ?, ?, 1)
      ON CONFLICT(day, grp, device, metric, bucket) DO UPDATE SET count = count + 1`),
    prune: raw.prepare('DELETE FROM web_vitals_daily WHERE day < ?'),
    groupsOfDay: raw.prepare('SELECT DISTINCT grp FROM web_vitals_daily WHERE day = ?'),
    range: raw.prepare(`SELECT grp, device, metric, bucket, SUM(count) AS count FROM web_vitals_daily
      WHERE day BETWEEN ? AND ? GROUP BY grp, device, metric, bucket`),
  }
  const tx = (fn) => { raw.exec('BEGIN IMMEDIATE'); try { const r = fn(); raw.exec('COMMIT'); return r } catch (e) { raw.exec('ROLLBACK'); throw e } }
  const rate = new Map()
  const mem = { day: '', groups: new Set() }

  // IP yaddaşda pəncərədən artıq qalmasın (PrivacyPage: "bir dəqiqə") — sorğu gəlməsə də dəqiqədə bir təmizlənir
  const sweep = () => { const t = now(); for (const [k, v] of rate) if (v.reset <= t) rate.delete(k) }
  setInterval(sweep, 60e3).unref()

  function limited(ip, t) {
    if (rate.size > 50000) for (const [k, v] of rate) if (v.reset <= t) rate.delete(k)
    let e = rate.get(ip)
    if (!e || e.reset <= t) { e = { n: 0, reset: t + rateWindowMs }; rate.set(ip, e) }
    e.n++
    return e.n > rateMax
  }
  function rollover(day) {
    if (mem.day === day) return
    mem.day = day
    mem.groups = new Set(st.groupsOfDay.all(day).map((r) => r.grp))
    st.prune.run(addDays(day, -(retentionDays - 1)))
  }

  /** Bir mayağı say → true (sayıldı). */
  function record({ grp, values, ua }) {
    const day = dayOf(now())
    rollover(day)
    let g = grp
    if (!mem.groups.has(g)) {
      if (mem.groups.size >= maxGroupsPerDay) g = '(other)'
      mem.groups.add(g)
    }
    const device = deviceClass(ua || '')
    tx(() => { for (const [k, v] of Object.entries(values)) st.bump.run(day, g, device, k, bucketOf(k, v)) })
    return true
  }

  async function handleCollect(req, res) {
    try {
      const headers = req.headers || {}
      if (limited(clientIp(req), now())) return send(res, 429, { error: 'Limit' })
      if (optedOut(headers)) return send(res, 204)
      const ua = String(headers['user-agent'] || '').slice(0, 512)
      if (isBot(ua)) return send(res, 204)
      if (allowedOrigins && headers.origin) {
        const o = String(headers.origin)
        if (!allowedOrigins.includes(o) && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) return send(res, 204)
      }
      let body
      try { body = await readBody(req, 512) } catch (e) { return send(res, e.status || 400, { error: 'Bad body' }) }
      const b = parseBeacon(body)
      if (!b) return send(res, 204)
      record({ ...b, ua })
      return send(res, 204)
    } catch (e) {
      console.error('web-vitals collect:', e && e.message)
      if (!res.headersSent) send(res, 500, { error: 'Server error' })
    }
  }

  /** Son `days` gün (bu gün daxil): { from, to, days, total, groups: [{ grp, device, n, LCP?, CLS?, INP? }] } */
  function stats({ days = 28 } = {}) {
    const to = dayOf(now())
    const from = addDays(to, -(days - 1))
    const acc = new Map() // grp|device → { metric → { bucket → count } }
    for (const r of st.range.all(from, to)) {
      const key = `${r.grp}|${r.device}`
      if (!acc.has(key)) acc.set(key, {})
      const m = acc.get(key)
      ;(m[r.metric] = m[r.metric] || {})[Number(r.bucket)] = Number(r.count)
    }
    const groups = []
    for (const [key, m] of acc) {
      const [grp, device] = key.split('|')
      const row = { grp, device }
      let n = 0
      for (const k of METRICS) if (m[k]) { row[k] = summarize(k, m[k]); n = Math.max(n, row[k].n) }
      row.n = n
      groups.push(row)
    }
    groups.sort((a, b) => b.n - a.n || a.grp.localeCompare(b.grp) || a.device.localeCompare(b.device))
    const total = {}
    for (const k of METRICS) {
      const sum = {}
      for (const m of acc.values()) for (const [i, c] of Object.entries(m[k] || {})) sum[i] = (sum[i] || 0) + c
      total[k] = summarize(k, sum)
    }
    return { from, to, days, total, groups, thresholds: THRESHOLDS }
  }

  function handleStats(req, res) {
    try {
      const q = req.query || {}
      const days = [7, 28, 90].includes(Number(q.days)) ? Number(q.days) : 28
      return send(res, 200, stats({ days: Math.min(days, retentionDays) }))
    } catch (e) {
      console.error('web-vitals stats:', e && e.message)
      return send(res, 500, { error: 'Server error' })
    }
  }

  return { handleCollect, handleStats, record, stats, _rateKeys: () => rate.size }
}

let instance = null
function migrate(db, opts = {}) { instance = createWebVitals({ ...opts, db }); return instance }
const notReady = (res) => send(res, 503, { error: 'web vitals not initialised' })
const handleCollect = (req, res) => (instance ? instance.handleCollect(req, res) : notReady(res))
const handleStats = (req, res) => (instance ? instance.handleStats(req, res) : notReady(res))

module.exports = { migrate, handleCollect, handleStats, createWebVitals, bucketOf, summarize, parseBeacon, BOUNDS, THRESHOLDS, METRICS }
