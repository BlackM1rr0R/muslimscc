// ═══════════════════════════════════════════════════════════════════════
// Axtarışda tapılmayan sözlər — anonim, yalnız CƏMLƏR (2026-12-21)
//
// Klient (src/api/searchMiss.js): GlobalSearch-də sorğu dayananda heç nə tapılmayıbsa (hərf səhvi deyil,
// yükləmə xətası deyil) bir mayak: { q: <normallaşdırılmış sorğu>, l: <interfeys dili> }.
//
// Məxfilik (dəyişmə — PrivacyPage "Ziyarət statistikası"):
//   • Kuki, ID, hesab, IP, brauzer, saat YAZILMIR. Bazada yalnız gün × dil × sorğu → say.
//   • IP yaddaşda: 1 dəqiqəlik sorğu limiti + bir gün üçün gündəlik təsadüfi duzla HMAC (server/ipKey.js).
//     HMAC-a görə eyni şəbəkədən eyni sorğu gündə BİR dəfə sayılır — üstəlik hədd üçün ən azı bir gündə 2 fərqli şəbəkə lazımdır (tam zəmanət deyil: proses yenidən
//     başlayanda duz da yenilənir).
//     Duz diskə yazılmır, gün dəyişəndə yenilənir.
//   • Şəxsi ola bilən sorğu (e-poçt, ünvan/sayt, uzun rəqəm, sənəd nömrəsi, uzun cümlə) QƏBUL EDİLMİR —
//     kəsilmir, bütöv atılır (isPersonal; klientdə eyni qayda, server klientə güvənmir).
//   • Admin sorğunu yalnız MIN_SHOW (5) dəfə yığılandan sonra görür; ondan azı yalnız SAY kimi göstərilir.
//     Həddi keçməyən sorğu 7 gündən sonra, qalanı 90 gündən sonra silinir.
//   • DNT: 1 / Sec-GPC: 1, botlar, yad Origin — sayılmır (server/analytics.js ilə eyni qayda).
//   • Sorğu etibarsız mətndir: yalnız hərf/rəqəm/boşluq saxlanır (HTML, idarə simvolu düşə bilməz).
//
// API:
//   POST /api/q  — mayak (sendBeacon, text/plain), gövdə ≤ 512 bayt → 204
//   GET  /api/admin/search-misses?days=7|28|90[&lang=az]  — yalnız admin
// İstifadə (server.js): const sm = require('./searchMisses'); sm.migrate(db, { allowedOrigins })
// Testlər: createSearchMisses({ db, now, … }) — tests/unit/server-search-misses.test.js
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const { isBot, optedOut, dayOf, addDays, LANGS } = require('./analytics')
const { createIpKeyer } = require('./ipKey')

const MIN_SHOW = 5
const MAX_CHARS = 48
const MAX_WORDS = 6

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS search_misses_daily (
    day   TEXT NOT NULL,
    lang  TEXT NOT NULL,
    q     TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, lang, q)
  ) WITHOUT ROWID;
`

// ─── Saf köməkçilər (src/api/searchMiss.js ilə EYNİ qayda — test sinxronluğu yoxlayır) ───

/** Şəxsi məlumat ola bilər? — onda sorğu bütöv atılır */
function isPersonal(raw) {
  const s = String(raw || '').normalize('NFKC')
  if (/@|:\/\/|\bwww\b|\bhttps?\b/i.test(s)) return true
  if (/[^\s.]\.[^\s.]{2,}/u.test(s)) return true                       // ad.soyad, sayt.az, mail.ru
  if (/\b(gmail|hotmail|outlook|yahoo|icloud|yandex|mailru)\b/i.test(s)) return true
  if ((s.match(/\p{Nd}/gu) || []).length >= 5) return true             // telefon, kart, tarix, poçt indeksi
  // sənəd / istifadəçi kodu: hərf + 2 və daha çox rəqəm qarışıq uzun söz (AZE12345, 5FGH12K)
  return s.split(/\s+/).some((w) => [...w].length >= 6 && /\p{L}/u.test(w) && (w.match(/\p{Nd}/gu) || []).length >= 2)
}

/** Etibarsız mətn → saxlanan sorğu | null (atılır). Yalnız hərf, işarə, rəqəm və tək boşluq qalır. */
function cleanQuery(raw) {
  if (typeof raw !== 'string' || raw.length > 200 || isPersonal(raw)) return null
  const q = raw.normalize('NFKC').replace(/İ/g, 'i').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
  const len = [...q].length
  const cjk = /[\u3040-\u30ff\u3400-\u9fff]/u.test(q)
  if (len > MAX_CHARS || q.split(' ').length > MAX_WORDS) return null
  if ((q.match(/\p{L}/gu) || []).length < (cjk ? 2 : 3)) return null
  return q
}

function parseBeacon(raw) {
  let v = raw
  if (typeof raw === 'string') { try { v = JSON.parse(raw) } catch { return null } }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null
  const lang = typeof v.l === 'string' && LANGS.includes(v.l) ? v.l : null
  const q = cleanQuery(v.q)
  return lang && q ? { lang, q } : null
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
  if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body.toString('utf8'))
  if (req.body && typeof req.body === 'object' && Object.keys(req.body).length) return Promise.resolve(req.body)
  if (req.readableEnded) return Promise.resolve('')
  const tooLarge = () => Object.assign(new Error('too large'), { status: 413 })
  if (Number(req.headers && req.headers['content-length']) > max) { req.resume(); return Promise.reject(tooLarge()) }
  return new Promise((resolve, reject) => {
    let size = 0, over = false
    const chunks = []
    req.on('data', (c) => { if (over) return; size += c.length; if (size > max) { over = true; chunks.length = 0; return } chunks.push(c) })
    req.on('end', () => (over ? reject(tooLarge()) : resolve(Buffer.concat(chunks).toString('utf8'))))
    req.on('error', reject)
  })
}

/**
 * opts: db, now, minShow (5), rateMax (IP başına dəqiqədə, 20), maxPerVisitorDay (bir şəbəkədən gündə fərqli sorğu, 10),
 *       maxNewPerDay (gündə yeni sətir, 500), maxRows (cəmi sətir, 20 000), retentionDays (90), belowMinDays (7), allowedOrigins
 */
function createSearchMisses(opts = {}) {
  const {
    db, now = () => Date.now(), minShow = MIN_SHOW, rateMax = 20, rateWindowMs = 60e3, maxPerVisitorDay = 10,
    maxNewPerDay = 500, maxRows = 20000, retentionDays = 90, belowMinDays = 7, allowedOrigins = null,
  } = opts
  if (!db) throw new Error('searchMisses: db lazımdır')
  const raw = db.raw || db
  raw.exec(SCHEMA)
  // Hədd: cəmi ≥ minShow VƏ ən azı bir gündə 2 fərqli şəbəkə — bir nəfər hər gün təkrarlasa da görünmür
  const PEAK = Math.min(2, minShow)
  const shown = `SUM(count) >= ? AND MAX(count) >= ${PEAK}`
  const rare = `(SUM(count) < ? OR MAX(count) < ${PEAK})`
  const st = {
    has: raw.prepare('SELECT 1 AS x FROM search_misses_daily WHERE day = ? AND lang = ? AND q = ?'),
    bump: raw.prepare(`INSERT INTO search_misses_daily (day, lang, q, count) VALUES (?, ?, ?, 1)
      ON CONFLICT(day, lang, q) DO UPDATE SET count = count + 1`),
    ofDay: raw.prepare('SELECT COUNT(*) AS n FROM search_misses_daily WHERE day = ?'),
    all: raw.prepare('SELECT COUNT(*) AS n FROM search_misses_daily'),
    pruneOld: raw.prepare('DELETE FROM search_misses_daily WHERE day < ?'),
    pruneRare: raw.prepare(`DELETE FROM search_misses_daily WHERE day < ? AND (lang, q) IN
      (SELECT lang, q FROM search_misses_daily GROUP BY lang, q HAVING ${rare})`),
    list: raw.prepare(`SELECT lang, q, SUM(count) AS count, COUNT(*) AS days, MAX(day) AS last FROM search_misses_daily
      WHERE day BETWEEN ? AND ? AND (? = '' OR lang = ?) GROUP BY lang, q HAVING ${shown} ORDER BY count DESC, last DESC, q ASC LIMIT ?`),
    byLang: raw.prepare(`SELECT lang, COUNT(*) AS n, SUM(c) AS count FROM (SELECT lang, q, SUM(count) AS c FROM search_misses_daily
      WHERE day BETWEEN ? AND ? GROUP BY lang, q HAVING ${shown}) GROUP BY lang ORDER BY count DESC, lang ASC`),
    hidden: raw.prepare(`SELECT COUNT(*) AS n FROM (SELECT 1 FROM search_misses_daily
      WHERE day BETWEEN ? AND ? AND (? = '' OR lang = ?) GROUP BY lang, q HAVING ${rare})`),
  }

  // Gündəlik yaddaş vəziyyəti — heç vaxt diskə yazılmır
  const mem = { day: '', key: null, seen: new Map(), newToday: 0, rows: 0 }
  const rate = new Map()

  function prune() {
    const today = dayOf(now())
    st.pruneOld.run(addDays(today, -(retentionDays - 1)))
    st.pruneRare.run(addDays(today, -(belowMinDays - 1)), minShow)
    mem.rows = Number(st.all.get().n)
  }
  function rollover(day) {
    if (mem.day === day) return
    mem.day = day
    mem.key = createIpKeyer()          // yeni təsadüfi duz
    mem.seen = new Map()
    mem.newToday = Number(st.ofDay.get(day).n)
    prune()
  }
  // IP yaddaşda pəncərədən artıq qalmasın (PrivacyPage: "bir dəqiqə") — sorğu gəlməsə də dəqiqədə bir təmizlənir
  const sweep = () => { const t = now(); for (const [k, v] of rate) if (v.reset <= t) rate.delete(k); rollover(dayOf(now())) }
  setInterval(sweep, 60e3).unref()

  function limited(ip, t) {
    if (rate.size > 50000) for (const [k, v] of rate) if (v.reset <= t) rate.delete(k)
    let e = rate.get(ip)
    if (!e || e.reset <= t) { e = { n: 0, reset: t + rateWindowMs }; rate.set(ip, e) }
    e.n++
    return e.n > rateMax
  }

  /** Bir sorğunu say → true (sayıldı). Eyni şəbəkə + eyni sorğu gündə bir dəfə. */
  function record({ ip, lang, q }) {
    const day = dayOf(now())
    rollover(day)
    const who = mem.key(ip)
    let mine = mem.seen.get(who)
    if (!mine) {
      if (mem.seen.size >= 100000) return false
      mine = new Set()
      mem.seen.set(who, mine)
    }
    const id = `${lang} ${q}`
    if (mine.has(id) || mine.size >= maxPerVisitorDay) return false
    if (!st.has.get(day, lang, q)) {
      if (mem.newToday >= maxNewPerDay || mem.rows >= maxRows) return false
      mem.newToday++
      mem.rows++
    }
    mine.add(id)
    st.bump.run(day, lang, q)
    return true
  }

  async function handleCollect(req, res) {
    try {
      const headers = req.headers || {}
      const ip = clientIp(req)
      if (limited(ip, now())) return send(res, 429, { error: 'Limit' })
      if (optedOut(headers)) return send(res, 204)
      if (isBot(String(headers['user-agent'] || '').slice(0, 512))) return send(res, 204)
      if (allowedOrigins && headers.origin) {
        const o = String(headers.origin)
        if (!allowedOrigins.includes(o) && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) return send(res, 204)
      }
      let body
      try { body = await readBody(req, 512) } catch (e) { return send(res, e.status || 400, { error: 'Bad body' }) }
      const b = parseBeacon(body)
      // Atılan / sayılmayan sorğu da 204 — klientə heç nə bildirilmir, jurnala YAZILMIR
      if (b) record({ ip, ...b })
      return send(res, 204)
    } catch (e) {
      console.error('search-misses collect:', e && e.code ? e.code : 'error')   // e.message sorğunu daşıya bilər
      if (!res.headersSent) send(res, 500, { error: 'Server error' })
    }
  }

  /** Son `days` gün: { from, to, days, minShow, items: [{ q, lang, count, days, last }], languages, hidden } */
  function stats({ days = 28, lang = '', limit = 200 } = {}) {
    prune()   // trafik olmayan gündə də köhnə sətir qalmasın
    const to = dayOf(now())
    const from = addDays(to, -(days - 1))
    return {
      from, to, days, lang, minShow, retentionDays, belowMinDays,
      items: st.list.all(from, to, lang, lang, minShow, limit).map((r) => ({ q: r.q, lang: r.lang, count: Number(r.count), days: Number(r.days), last: r.last })),
      languages: st.byLang.all(from, to, minShow).map((r) => ({ lang: r.lang, queries: Number(r.n), count: Number(r.count) })),
      hidden: Number(st.hidden.get(from, to, lang, lang, minShow).n),
    }
  }

  function handleStats(req, res) {
    try {
      const q = req.query || {}
      const days = [7, 28, 90].includes(Number(q.days)) ? Number(q.days) : 28
      const lang = LANGS.includes(q.lang) ? q.lang : ''
      return send(res, 200, stats({ days: Math.min(days, retentionDays), lang }))
    } catch (e) {
      console.error('search-misses stats:', e && e.message)
      return send(res, 500, { error: 'Server error' })
    }
  }

  prune()
  return { handleCollect, handleStats, record, stats, prune }
}

let instance = null
function migrate(db, opts = {}) { instance = createSearchMisses({ ...opts, db }); return instance }
const notReady = (res) => send(res, 503, { error: 'search misses not initialised' })
const handleCollect = (req, res) => (instance ? instance.handleCollect(req, res) : notReady(res))
const handleStats = (req, res) => (instance ? instance.handleStats(req, res) : notReady(res))

module.exports = { migrate, handleCollect, handleStats, createSearchMisses, isPersonal, cleanQuery, parseBeacon, MIN_SHOW, MAX_CHARS, MAX_WORDS }
