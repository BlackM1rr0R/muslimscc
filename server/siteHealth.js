// ═══════════════════════════════════════════════════════════════════════
// Sayt sağlamlığı (admin paneli → "Sayt sağlamlığı"): sistem vəziyyəti, brauzer xətaları (qruplar), sürət (Lighthouse)
//
//   GET  /api/admin/health/status              → versiya (build SHA/vaxt), proses (uptime, yaddaş), baza ölçüsü + sətir sayları,
//                                                 disk, son ehtiyat nüsxə                                           (admin+)
//   GET  /api/admin/health/ci?sha=<40 hex>     → həmin commit-in GitHub Actions işləri + "uptime" issue-ları (TOKENSİZ,
//                                                 ictimai repo API-si serverdən; keş 5 dəq, saatda ≤ 30 sorğu)       (admin+)
//   GET  /api/admin/health/errors?status=open|resolved|all&period=24h|7d|30d|all → qruplar + "həll edildi" vəziyyəti (admin+)
//   POST /api/admin/health/errors/:fp/resolve  { resolved: boolean }                                               (admin+, CSRF)
//   GET  /api/admin/health/speed               → gecəlik Lighthouse xülasəsi (səhifə üzrə son 30 gecə)            (admin+)
//   GET  /api/status                           → İCTİMAİ (/status səhifəsi): { now, services:{web,api,db}, monitor:{ state, days,
//                                                 incidents:[{start,end}], uptimePct } } — daxili məlumat / sirr YOXDUR
//   POST /api/lh-ingest                        → gecəlik iş (seo-nightly.yml) xülasəni göndərir. Authorization: Bearer
//                                                 <LH_INGEST_TOKEN> (api.env, ≥ 32 simvol). Token yoxdursa → 404 (sönülü).
//
// Məlumat: şəxsi məlumat YOXDUR (istifadəçi id-si, IP, UA saxlanmır). Cədvəllər MİQRASİYASIZ:
//   client_error_resolved (fp, resolved_at, count_at) — "həll edildi" işarəsi; qrup sonra yenə baş verərsə → "yenidən açıldı"
//   lighthouse_runs (run_day, url, …)                  — 120 gün saxlanır
// Brauzer xətalarının özü yaddaşdadır (server/clientErrors.js, mövcud qayda: proses yenidən başlayanda sıfırlanır).
// Ehtiyat nüsxə: server/scripts/backup-db.js (konteynerin içində, infra/backup.sh çağırır) /data/backup-status.json yazır.
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const express = require('express')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const DAY = 86400e3
const LH_KEEP_DAYS = 120
const RESOLVED_KEEP_DAYS = 180
const BACKUP_EXPECTED_HOURS = 24          // systemd timer gündə bir (infra/systemd/muslimscc-backup.timer)
// Əsas cədvəllər (sətir sayı) — hamısı deyil: böyük analitika cədvəllərini hər dəfə saymırıq
const MAIN_TABLES = ['users', 'user_sessions', 'docs', 'push_subs', 'sync_blobs', 'notification_history', 'feedback',
  'family_circles', 'classes', 'challenges', 'khatm_participants', 'dua_wall', 'i18n_suggestions', 'campaigns', 'campaign_sends',
  'instagram_posts', 'telegram_chats', 'lighthouse_runs']
const SHA_RE = /^[0-9a-f]{40}$/
const REPO_RE = /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/
const FP_RE = /^[0-9a-f]{16}$/
const PERIODS = { '24h': DAY, '7d': 7 * DAY, '30d': 30 * DAY, all: Infinity }
const STATUSES = new Set(['open', 'resolved', 'all'])
const STATUS_DAYS = 30                    // ictimai /status səhifəsinin pəncərəsi

const iso = (t) => (Number.isFinite(t) && t > 0 ? new Date(t).toISOString() : null)
const num = (v, min, max) => (v === null || v === undefined ? null : (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : undefined))
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest()

/** Build məlumatı (server/Dockerfile ARG → ENV MCC_BUILD_*; CI build-args verir). Yoxdursa null. */
function buildInfo(env) {
  const sha = typeof env.MCC_BUILD_SHA === 'string' && SHA_RE.test(env.MCC_BUILD_SHA) ? env.MCC_BUILD_SHA : null
  const t = Date.parse(env.MCC_BUILD_TIME || '')
  const repo = typeof env.MCC_BUILD_REPO === 'string' && REPO_RE.test(env.MCC_BUILD_REPO) ? env.MCC_BUILD_REPO : null
  return { sha, builtAt: Number.isFinite(t) ? new Date(t).toISOString() : null, repo }
}

/** /data/backup-status.json → yoxlanmış obyekt və ya null */
function readBackupStatus(file) {
  let j
  try { j = JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null }
  if (!j || typeof j !== 'object') return null
  const t = (v) => { const x = Date.parse(v); return Number.isFinite(x) ? x : null }
  const n = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : null)
  return {
    snapshotAt: t(j.snapshotAt), snapshotBytes: n(j.snapshotBytes),
    at: t(j.at), size: n(j.size), offsite: ['ok', 'off', 'failed'].includes(j.offsite) ? j.offsite : null,
  }
}

/** Nüsxənin yaşı → vəziyyət. Host təsdiqi (at) üstündür; yoxdursa konteynerdəki surət vaxtı (snapshotAt). */
function backupState(b, now, expectedHours = BACKUP_EXPECTED_HOURS) {
  if (!b) return { state: 'unknown', expectedHours }
  const ref = b.at || b.snapshotAt
  if (!ref) return { state: 'unknown', expectedHours }
  const ageHours = Math.max(0, (now - ref) / 3600e3)
  const state = ageHours <= expectedHours + 2 ? 'ok' : ageHours <= expectedHours * 2 ? 'warn' : 'bad'
  return {
    state: state === 'ok' && b.offsite === 'failed' ? 'warn' : state,
    ageHours: Math.round(ageHours * 10) / 10, expectedHours,
    at: iso(b.at), size: b.size, offsite: b.offsite, snapshotAt: iso(b.snapshotAt), snapshotBytes: b.snapshotBytes,
    source: b.at ? 'host' : 'snapshot',
  }
}

/** Lighthouse xülasəsinin yoxlanması → { runAt, day, commit, results:[{ url, perf, lcp, cls, tbt }] } | { error } */
function validateIngest(body, { hosts, now = Date.now() } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'bad_request' }
  let runAt = now
  if (body.runAt !== undefined) {
    const t = typeof body.runAt === 'string' && body.runAt.length <= 40 ? Date.parse(body.runAt) : NaN
    if (!Number.isFinite(t) || t > now + 3600e3 || t < now - 3 * DAY) return { error: 'bad_run_at' }
    runAt = t
  }
  let commit = null
  if (body.commit !== undefined && body.commit !== null && body.commit !== '') {
    if (typeof body.commit !== 'string' || !/^[0-9a-f]{7,40}$/.test(body.commit)) return { error: 'bad_commit' }
    commit = body.commit
  }
  const list = body.results
  if (!Array.isArray(list) || list.length < 1 || list.length > 40) return { error: 'bad_results' }
  const out = new Map()
  for (const r of list) {
    if (!r || typeof r !== 'object') return { error: 'bad_result' }
    let u
    try { u = typeof r.url === 'string' && r.url.length <= 300 ? new URL(r.url) : null } catch { u = null }
    if (!u || u.protocol !== 'https:' || !hosts.includes(u.host) || u.search || u.hash || u.username || u.password) return { error: 'bad_url' }
    const p = u.pathname
    if (p.length > 200 || !/^\/[A-Za-z0-9\-._~/%]*$/.test(p)) return { error: 'bad_url' }
    const perf = num(r.perf, 0, 1), lcp = num(r.lcp, 0, 120000), cls = num(r.cls, 0, 10), tbt = num(r.tbt, 0, 120000)
    if ([perf, lcp, cls, tbt].includes(undefined)) return { error: 'bad_metric' }
    out.set(p, { url: p, perf, lcp, cls, tbt })
  }
  return { runAt, day: new Date(runAt).toISOString().slice(0, 10), commit, results: [...out.values()] }
}

const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }

/** Səhifə üzrə trend + reqressiya (son gecənin performans balı → əvvəlki 7 gecənin medianına qarşı, xal) */
function summarizeSpeed(rows) {
  const byUrl = new Map()
  for (const r of rows) {
    if (!byUrl.has(r.url)) byUrl.set(r.url, [])
    byUrl.get(r.url).push({ day: r.run_day, perf: r.perf, lcp: r.lcp, cls: r.cls, tbt: r.tbt })
  }
  const pages = []
  for (const [url, list] of byUrl) {
    list.sort((a, b) => (a.day < b.day ? -1 : 1))
    const trend = list.slice(-30)
    const latest = trend[trend.length - 1]
    const prev = trend.slice(-8, -1).map((x) => x.perf).filter((x) => typeof x === 'number')
    const base = median(prev)
    const regression = base !== null && typeof latest.perf === 'number' ? Math.round((base - latest.perf) * 100) : 0
    pages.push({ url, latest, trend, regression })
  }
  // Ən çox geriləyən əvvəl; bərabərdirsə — ən zəif son bal
  pages.sort((a, b) => (b.regression - a.regression) || ((a.latest.perf ?? 1) - (b.latest.perf ?? 1)) || (a.url < b.url ? -1 : 1))
  return pages
}

/** GitHub Actions işləri → ümumi vəziyyət */
function ciState(runs) {
  if (!runs.length) return 'none'
  if (runs.some((r) => ['failure', 'timed_out', 'startup_failure', 'action_required'].includes(r.conclusion))) return 'failure'
  if (runs.some((r) => r.status !== 'completed')) return 'pending'
  if (runs.every((r) => ['success', 'skipped', 'neutral'].includes(r.conclusion))) return 'success'
  return 'unknown'
}

function createSiteHealth({
  db, dbPath, requireAdmin, adminRoleOf, errorStore, env = process.env, now = () => Date.now(),
  fetchImpl = (...a) => globalThis.fetch(...a), startedAt = Date.now(), publicOrigin = 'https://muslims.cc', log = console, ping = null,
} = {}) {
  const raw = db.raw
  raw.exec(`CREATE TABLE IF NOT EXISTS client_error_resolved (
    fp TEXT PRIMARY KEY, resolved_at INTEGER NOT NULL, count_at INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID`)
  raw.exec(`CREATE TABLE IF NOT EXISTS lighthouse_runs (
    run_day TEXT NOT NULL, url TEXT NOT NULL, run_at INTEGER NOT NULL,
    perf REAL, lcp REAL, cls REAL, tbt REAL, commit_sha TEXT,
    PRIMARY KEY (run_day, url)
  ) WITHOUT ROWID`)
  const st = {
    resolvedAll: raw.prepare('SELECT fp, resolved_at, count_at FROM client_error_resolved'),
    resolve: raw.prepare('INSERT INTO client_error_resolved (fp, resolved_at, count_at) VALUES (?, ?, ?) ON CONFLICT(fp) DO UPDATE SET resolved_at = excluded.resolved_at, count_at = excluded.count_at'),
    unresolve: raw.prepare('DELETE FROM client_error_resolved WHERE fp = ?'),
    purgeResolved: raw.prepare('DELETE FROM client_error_resolved WHERE resolved_at < ?'),
    lhUpsert: raw.prepare(`INSERT INTO lighthouse_runs (run_day, url, run_at, perf, lcp, cls, tbt, commit_sha) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(run_day, url) DO UPDATE SET run_at = excluded.run_at, perf = excluded.perf, lcp = excluded.lcp, cls = excluded.cls, tbt = excluded.tbt, commit_sha = excluded.commit_sha`),
    lhSince: raw.prepare('SELECT run_day, url, perf, lcp, cls, tbt FROM lighthouse_runs WHERE run_day >= ? ORDER BY run_day'),
    lhLast: raw.prepare('SELECT MAX(run_at) AS t FROM lighthouse_runs'),
    lhPurge: raw.prepare('DELETE FROM lighthouse_runs WHERE run_at < ?'),
  }

  const token = typeof env.LH_INGEST_TOKEN === 'string' ? env.LH_INGEST_TOKEN.trim() : ''
  const ingestEnabled = token.length >= 32
  if (token && !ingestEnabled) log.warn('XƏBƏRDARLIQ: LH_INGEST_TOKEN 32 simvoldan qısadır — Lighthouse qəbulu sönülüdür')
  const tokenHash = ingestEnabled ? sha256(token) : null
  const build = buildInfo(env)
  const host = (() => { try { return new URL(publicOrigin).host } catch { return 'muslims.cc' } })()
  const hosts = [host, host.startsWith('www.') ? host.slice(4) : `www.${host}`]
  const dataDir = path.dirname(dbPath || '/data/muslims.db')

  const r = express.Router()
  const json = express.json({ limit: '2kb' })
  const err = (res, status, code) => res.status(status).json({ error: 'Request failed', code })
  const adminOnly = (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (!req.adminUser || req.adminUser.via !== 'session') return err(res, 403, 'session_required')
    const role = adminRoleOf ? adminRoleOf(req.adminUser.id) : null
    if (role !== 'admin' && role !== 'superadmin') return err(res, 403, 'admin_required')
    next()
  }

  // ── Sistem vəziyyəti ──
  let tablesCache = null
  function tableCounts() {
    const t = now()
    if (tablesCache && t - tablesCache.at < 60e3) return tablesCache.data
    const existing = new Set(raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((x) => x.name))
    const tables = []
    for (const name of MAIN_TABLES) {
      if (!existing.has(name)) continue
      try { tables.push({ name, rows: raw.prepare(`SELECT COUNT(*) AS n FROM "${name}"`).get().n }) } catch { /* */ }
    }
    const data = { tables, tableCount: existing.size }
    tablesCache = { at: t, data }
    return data
  }
  const fileSize = (f) => { try { return fs.statSync(f).size } catch { return 0 } }
  function diskInfo() {
    try {
      if (typeof fs.statfsSync !== 'function') return null
      const s = fs.statfsSync(dataDir)
      return { free: s.bavail * s.bsize, total: s.blocks * s.bsize }
    } catch { return null }
  }
  function status() {
    const t = now()
    const mem = process.memoryUsage()
    const main = dbPath ? fileSize(dbPath) : 0, wal = dbPath ? fileSize(`${dbPath}-wal`) : 0, shm = dbPath ? fileSize(`${dbPath}-shm`) : 0
    return {
      now: iso(t),
      api: {
        ...build,
        startedAt: iso(startedAt), uptimeSec: Math.max(0, Math.round((t - startedAt) / 1000)), node: process.version,
        memory: { rss: mem.rss, heapUsed: mem.heapUsed, heapTotal: mem.heapTotal },
      },
      db: { size: main, wal, shm, total: main + wal + shm, ...tableCounts() },
      disk: diskInfo(),
      backup: backupState(readBackupStatus(path.join(dataDir, 'backup-status.json')), t),
    }
  }
  r.get('/admin/health/status', requireAdmin, adminOnly, (req, res) => {
    try { res.json(status()) } catch (e) { log.error('health status:', e && e.message); err(res, 500, 'status_failed') }
  })

  // ── CI + uptime (GitHub API) ──
  // Repo bağlıdırsa GITHUB_STATUS_TOKEN (fine-grained, yalnız bu repo, yalnız oxumaq: Actions + Issues) lazımdır;
  // yoxdursa panel və /status "məlum deyil" göstərir.
  const ghToken = /^[A-Za-z0-9_]{20,255}$/.test(String(env.GITHUB_STATUS_TOKEN || '').trim()) ? String(env.GITHUB_STATUS_TOKEN).trim() : ''
  const ghCache = new Map()
  const ghInflight = new Map()      // eyni yol üçün paralel sorğular bir fetch-i gözləyir (keş bitəndə "stampede" yox)
  // Saatlıq büdcə (GitHub tokensiz limiti 60/saat): admin paneli və ictimai /status AYRI saylanır —
  // ictimai səhifə (girişsiz, GitHub xəta verəndə) admin panelinin büdcəsini tükəndirə bilməsin.
  const ghWindows = { admin: { start: 0, n: 0 }, public: { start: 0, n: 0 } }
  const GH_BUDGET = { admin: 30, public: 12 }
  async function gh(pathname, ttl, { pool = 'admin', errTtl = 60e3 } = {}) {
    const t = now()
    const hit = ghCache.get(pathname)
    if (hit && t - hit.at < hit.ttl) return hit.data
    if (ghInflight.has(pathname)) return ghInflight.get(pathname)
    const w = ghWindows[pool] || ghWindows.admin
    if (t - w.start >= 3600e3) { w.start = t; w.n = 0 }
    if (w.n >= (GH_BUDGET[pool] || GH_BUDGET.admin)) return hit ? hit.data : { error: 'rate_limited' }
    w.n++
    const run = (async () => {
      let data
      try {
        const res = await fetchImpl(`https://api.github.com${pathname}`, {
          headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'site-health-panel', 'X-GitHub-Api-Version': '2022-11-28', ...(ghToken ? { Authorization: `Bearer ${ghToken}` } : {}) },
          signal: AbortSignal.timeout(6000),
        })
        data = res.ok ? await res.json() : { error: res.status === 403 || res.status === 429 ? 'rate_limited' : 'unavailable' }
      } catch { data = { error: 'unavailable' } }
      if (ghCache.size > 50) ghCache.delete(ghCache.keys().next().value)
      ghCache.set(pathname, { at: t, ttl: data && data.error ? errTtl : ttl, data })
      return data
    })()
    ghInflight.set(pathname, run)
    try { return await run } finally { ghInflight.delete(pathname) }
  }
  const ghUrl = (u) => (typeof u === 'string' && u.startsWith('https://github.com/') && u.length < 300 ? u : null)
  const str = (v, max = 120) => (typeof v === 'string' ? v.slice(0, max) : null)
  r.get('/admin/health/ci', requireAdmin, adminOnly, async (req, res) => {
    const sha = typeof req.query.sha === 'string' ? req.query.sha : build.sha
    if (!sha || !SHA_RE.test(sha)) return err(res, 400, 'bad_sha')
    const repo = build.repo
    if (!repo) return res.json({ sha, state: 'unknown', reason: 'no_repo', runs: [], uptime: null })
    const [runsJ, issuesJ] = await Promise.all([
      gh(`/repos/${repo}/actions/runs?head_sha=${sha}&per_page=20`, 5 * 60e3),
      gh(`/repos/${repo}/issues?labels=uptime&state=all&per_page=5&sort=created&direction=desc`, 10 * 60e3),
    ])
    const runs = Array.isArray(runsJ.workflow_runs) ? runsJ.workflow_runs.slice(0, 20).map((w) => ({
      name: str(w.name), status: str(w.status, 30), conclusion: str(w.conclusion, 30), event: str(w.event, 30),
      url: ghUrl(w.html_url), createdAt: str(w.created_at, 40),
    })) : []
    const issues = Array.isArray(issuesJ) ? issuesJ.filter((i) => i && !i.pull_request).slice(0, 5).map((i) => ({
      number: Number.isSafeInteger(i.number) ? i.number : null, state: i.state === 'open' ? 'open' : 'closed',
      createdAt: str(i.created_at, 40), closedAt: str(i.closed_at, 40), url: ghUrl(i.html_url),
    })) : null
    res.json({
      sha, repo, state: runsJ.error ? 'unknown' : ciState(runs), reason: runsJ.error || null, runs,
      uptime: issues ? { open: issues.filter((i) => i.state === 'open').length, incidents: issues } : null,
    })
  })

  // ── İctimai vəziyyət səhifəsi (/status) — GİRİŞSİZ. Yalnız "işləyir / işləmir" + uptime monitorunun
  //    (.github/workflows/uptime.yml → "uptime" etiketli issue-lar) son 30 gündəki hadisələrinin VAXTLARI.
  //    Versiya, yaddaş, disk, baza ölçüsü, issue mətni / nömrəsi / keçidi, xəta qrupları — HEÇ BİRİ yoxdur. ──
  async function uptimeHistory(t) {
    const windowMs = STATUS_DAYS * DAY
    const empty = (reason) => ({ state: 'unknown', reason, days: STATUS_DAYS, everyMin: 360, incidents: [], uptimePct: null })
    if (!build.repo) return empty('not_configured')
    // since — günün əvvəli (UTC): keş açarı gün ərzində eyni qalır (saatda ≤ 6 sorğu)
    const since = new Date(Math.floor((t - windowMs) / DAY) * DAY).toISOString()
    const j = await gh(`/repos/${build.repo}/issues?labels=uptime&state=all&per_page=50&sort=created&direction=desc&since=${since}`, 10 * 60e3, { pool: 'public', errTtl: 5 * 60e3 })
    if (!Array.isArray(j)) return empty('unavailable')
    const from = t - windowMs
    let down = 0, open = false
    const incidents = []
    for (const i of j) {
      if (!i || i.pull_request) continue
      const start = Date.parse(typeof i.created_at === 'string' ? i.created_at : '')
      if (!Number.isFinite(start)) continue
      const closed = i.state === 'closed' ? Date.parse(typeof i.closed_at === 'string' ? i.closed_at : '') : NaN
      const end = Number.isFinite(closed) ? closed : null
      if ((end ?? t) < from || start > t) continue
      if (end == null) open = true
      down += Math.max(0, Math.min(end ?? t, t) - Math.max(start, from))
      if (incidents.length < 30) incidents.push({ start: iso(start), end: end == null ? null : iso(end) })
    }
    // Aşağı yuvarlaqlaşdırılır: 99.996 → 99.99 ("100%" yalnız həqiqətən hadisə olmayanda)
    const uptimePct = Math.floor(Math.max(0, 1 - down / windowMs) * 10000) / 100
    return { state: open ? 'down' : 'ok', reason: null, days: STATUS_DAYS, everyMin: 360, incidents, uptimePct }
  }
  r.get('/status', async (req, res) => {
    res.set({ 'Cache-Control': 'public, max-age=60', 'X-Robots-Tag': 'noindex' })
    const t = now()
    let dbOk = false
    try { dbOk = ping ? ping() === true : true } catch { dbOk = false }
    let monitor
    try { monitor = await uptimeHistory(t) } catch (e) {
      log.error('public status:', e && e.message)
      monitor = { state: 'unknown', reason: 'unavailable', days: STATUS_DAYS, everyMin: 360, incidents: [], uptimePct: null }
    }
    res.json({ now: iso(t), services: { web: 'ok', api: 'ok', db: dbOk ? 'ok' : 'down' }, monitor })
  })

  // ── Brauzer xətaları: qruplar + "həll edildi" ──
  function resolvedMap() {
    const m = new Map()
    for (const x of st.resolvedAll.all()) m.set(x.fp, { at: x.resolved_at, countAt: x.count_at })
    return m
  }
  function groupView(g, res, since) {
    let status = 'open', sinceResolved = 0
    if (res) {
      // Qrup həll anında bu prosesdə artıq vardısa → fərq; yoxsa (sonra yaranıb / proses yenidən başlayıb) — hamısı sonradır
      if (g.last > res.at) {
        status = 'reopened'
        sinceResolved = g.first > res.at || res.at < since ? g.count : Math.max(1, g.count - res.countAt)
      } else status = 'resolved'
    }
    return {
      fp: g.fp, kind: g.kind, message: g.message, normalized: g.norm, frame: g.frame, source: g.source, line: g.line, stack: g.stack,
      count: g.count, first: iso(g.first), last: iso(g.last), pages: g.pages, browsers: g.browsers,
      status, resolvedAt: res ? iso(res.at) : null, sinceResolved,
    }
  }
  r.get('/admin/health/errors', requireAdmin, adminOnly, (req, res) => {
    const want = STATUSES.has(req.query.status) ? req.query.status : 'open'
    const period = Object.hasOwn(PERIODS, req.query.period) ? req.query.period : '7d'
    const snap = errorStore ? errorStore.groups() : { since: startedAt, total: 0, dropped: 0, list: [] }
    const resolved = resolvedMap()
    const t = now()
    const all = snap.list.filter((g) => t - g.last <= PERIODS[period]).map((g) => groupView(g, resolved.get(g.fp), snap.since))
    const counts = { open: 0, resolved: 0, reopened: 0 }
    for (const g of all) counts[g.status]++
    const groups = all.filter((g) => want === 'all' || (want === 'open' ? g.status !== 'resolved' : g.status === 'resolved'))
      // Yenidən açılan əvvəl, sonra say, sonra son vaxt
      .sort((a, b) => ((b.status === 'reopened') - (a.status === 'reopened')) || (b.count - a.count) || (a.last < b.last ? 1 : -1))
      .slice(0, 200)
    res.json({ since: iso(snap.since), total: snap.total, dropped: snap.dropped, status: want, period, counts, groups })
  })
  r.post('/admin/health/errors/:fp/resolve', requireAdmin, adminOnly, json, (req, res) => {
    const fp = req.params.fp
    if (!FP_RE.test(fp)) return err(res, 400, 'bad_fp')
    const b = req.body
    if (!b || typeof b !== 'object' || typeof b.resolved !== 'boolean') return err(res, 400, 'bad_request')
    if (!b.resolved) { st.unresolve.run(fp); return res.json({ ok: true, fp, status: 'open' }) }
    const g = errorStore ? errorStore.groups().list.find((x) => x.fp === fp) : null
    if (!g) return err(res, 404, 'not_found')
    const t = Math.max(now(), g.last)
    st.resolve.run(fp, t, g.count)
    res.json({ ok: true, fp, status: 'resolved', resolvedAt: iso(t) })
  })

  // ── Sürət: gecəlik Lighthouse ──
  r.get('/admin/health/speed', requireAdmin, adminOnly, (req, res) => {
    const from = new Date(now() - 45 * DAY).toISOString().slice(0, 10)
    const pages = summarizeSpeed(st.lhSince.all(from))
    const last = st.lhLast.get().t
    res.json({ configured: ingestEnabled, lastRunAt: iso(last), thresholds: { lcpMs: 2500, cls: 0.1, tbtMs: 600, perf: 0.9 }, pages })
  })

  // Qəbul: token sönülüdürsə endpoint yoxdur (404). Yanlış token cəhdləri saatda ≤ 20 (IP saxlanmır — qlobal sayğac)
  let fails = { start: 0, n: 0 }
  const ingestJson = express.json({ limit: '16kb' })
  r.post('/lh-ingest', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (!ingestEnabled) return res.status(404).json({ error: 'Not found' })
    const t = now()
    if (t - fails.start >= 3600e3) fails = { start: t, n: 0 }
    const h = typeof req.headers.authorization === 'string' ? req.headers.authorization : ''
    const m = /^Bearer ([\x21-\x7e]{1,200})$/.exec(h)
    // Düzgün token sayğacdan asılı deyil: ≥ 32 simvollu token-i təxmin etmək olmur, qlobal kilid isə yalnız
    // kənar birinin 20 yanlış sorğu ilə gecəlik qəbulu bağlamasına imkan verərdi (DoS)
    if (m && crypto.timingSafeEqual(sha256(m[1]), tokenHash)) return next()
    if (fails.n >= 20) return err(res, 429, 'rate_limited')
    fails.n++
    return err(res, 401, 'unauthorized')
  }, ingestJson, (req, res) => {
    const v = validateIngest(req.body, { hosts, now: now() })
    if (v.error) return err(res, 400, v.error)
    raw.exec('BEGIN')
    try {
      for (const x of v.results) st.lhUpsert.run(v.day, x.url, v.runAt, x.perf, x.lcp, x.cls, x.tbt, v.commit)
      raw.exec('COMMIT')
    } catch (e) { raw.exec('ROLLBACK'); log.error('lh ingest:', e && e.message); return err(res, 500, 'store_failed') }
    res.status(201).json({ ok: true, day: v.day, stored: v.results.length })
  })

  function purge() {
    const t = now()
    st.lhPurge.run(t - LH_KEEP_DAYS * DAY)
    st.purgeResolved.run(t - RESOLVED_KEEP_DAYS * DAY)
  }

  r.purge = purge
  r.status = status
  r.ingestEnabled = ingestEnabled
  return r
}

module.exports = { createSiteHealth, validateIngest, summarizeSpeed, backupState, readBackupStatus, buildInfo, ciState }
