// ═══════════════════════════════════════════════════════════════════════
// Sübh yoldaşı — /fajr-buddy: iki tanış adam bir-birini sübh namazına oyadır
//
// • Cütləmə gizli keçidlədir (hajjJourney.js kimi: 32 bayt token, bazada yalnız SHA-256, URL fraqmentində #t=…,
//   7 gün, bir dəfəlik). Hər ikisi ayrıca razılıq verir (consent: true); təsdiqli e-poçt (requireVerified).
// • Sübh girəndə hər kəs ÖZ şəhərində bir bildiriş alır. Kim oyaqdırsa "Oyağam" deyir; o birinə YALNIZ onun
//   sübhündən NUDGE_DELAY_MS keçibsə, özü hələ toxunmayıbsa və gün çıxmayıbsa bir yumşaq bildiriş gedir.
// • Gündə ən çox bir çağırış və bir yumşaq bildiriş: hər ikisi bazada ATOM tutulur (claim) — kəsintisiz deploy zamanı
//   yanaşı işləyən iki proses iki dəfə göndərmir. Claim-in öz SQL şərti fasiləni, "Oyağam"ı və cütü yenidən yoxlayır.
// • Biri fasilədədirsə, hər ikisi üçün sakitlikdir. İstənilən vaxt çıxmaq olar: cüt və bütün qeydləri silinir.
// • Seriya, xal, tarixçə YOXDUR; o birinin toxunub-toxunmadığı heç bir cavabda qaytarılmır. Adlar saxlanmır.
// • Şəhər burada saxlanmır — bağlı push abunəliyinin öz yerindən (push_subs.loc) oxunur.
//
// Cədvəllər MİQRASİYASIZ (CREATE TABLE IF NOT EXISTS); users(id) ON DELETE CASCADE.
//
// Endpoint-lər (requireUser — cookie + CSRF; /api/fajr-buddy limiti):
//   GET    /api/fajr-buddy          → { status: none|invited|paired, verified, paused, onBreak, push, upToday, window, inviteExpiresAt }
//   POST   /api/fajr-buddy/invite   { consent: true, lang? } → 201 { token, expiresAt } (köhnə keçid ləğv olunur)
//   POST   /api/fajr-buddy/accept   { token, consent: true, lang? } → { ok }
//   POST   /api/fajr-buddy/up       → { ok, already }  (yalnız cütün üzvü, yalnız öz sübhündə)
//   PUT    /api/fajr-buddy/pause    { paused: bool } → { ok }
//   DELETE /api/fajr-buddy          → { ok } (çıx — hər iki tərəf üçün bitir)
//   POST   /api/fajr-buddy/up-push  { endpoint, auth } → { ok } — bildirişin düyməsi (public/sw.js): sessiyasız, sahiblik
//          push abunəliyinin "auth" sirri ilə yoxlanır (server/push.js → ownsSub, pushSnooze ilə eyni qayda)
// tests/unit/server-fajr-buddy.test.js
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const crypto = require('node:crypto')
const express = require('express')
const kit = require('./communityKit')
const { csrfRejected } = require('./auth')
const { ownsSub } = require('./push')

const MIN = 60e3
const DAY = 864e5
const INVITE_TTL_MS = 7 * DAY
const NUDGE_DELAY_MS = 20 * MIN
const CALL_MAX_LATE_MS = 20 * MIN     // server dayanıbsa gecikmiş çağırış göndərilmir
const KEEP_DAYS = 2                   // günün qeydi (toxunuş vaxtı) bundan sonra silinir
const TTL_MAX_SEC = 1200
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/
const LANG_RE = /^[a-z]{2,3}$/

const SCHEMA = `
CREATE TABLE IF NOT EXISTS fajr_buddy_pairs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  invite_hash TEXT UNIQUE,
  invite_exp  INTEGER,
  created_at  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS fajr_buddy_members (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  pair_id    INTEGER NOT NULL REFERENCES fajr_buddy_pairs(id) ON DELETE CASCADE,
  lang       TEXT NOT NULL,
  paused     INTEGER NOT NULL DEFAULT 0,
  consent_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS fajr_buddy_members_by_pair ON fajr_buddy_members(pair_id);
CREATE TABLE IF NOT EXISTS fajr_buddy_days (
  user_id   INTEGER NOT NULL REFERENCES fajr_buddy_members(user_id) ON DELETE CASCADE,
  day       TEXT NOT NULL,
  up_at     INTEGER,
  called_at INTEGER,
  nudged_at INTEGER,
  PRIMARY KEY (user_id, day)
);
`

const PUSH = {
  az: {
    call: { title: 'Sübh vaxtı girdi', body: 'Oyaqsınızsa, «Oyağam» deyin. Yoldaşınız hələ toxunmayıbsa, ona bir yumşaq xatırlatma gedəcək.' },
    nudge: { title: 'Sübh yoldaşınız oyaqdır', body: 'Sübhün vaxtı hələ çıxmayıb. Oyananda «Oyağam» deyin.' },
    up: 'Oyağam', done: 'Qeyd olundu',
  },
  en: {
    call: { title: 'Fajr has begun', body: 'If you are awake, tap “I am up”. If your buddy has not tapped yet, they will get one gentle reminder.' },
    nudge: { title: 'Your Fajr buddy is up', body: 'There is still time for Fajr. Tap “I am up” when you are awake.' },
    up: 'I am up', done: 'Marked',
  },
  ru: {
    call: { title: 'Наступило время фаджра', body: 'Если вы проснулись, нажмите «Я не сплю». Если напарник ещё не отметился, он получит одно мягкое напоминание.' },
    nudge: { title: 'Ваш напарник по фаджру уже не спит', body: 'Время фаджра ещё не вышло. Когда проснётесь, нажмите «Я не сплю».' },
    up: 'Я не сплю', done: 'Отмечено',
  },
  tr: {
    call: { title: 'Sabah namazı vakti girdi', body: 'Uyanıksanız «Uyandım» deyin. Arkadaşınız henüz dokunmadıysa ona bir kez nazik bir hatırlatma gider.' },
    nudge: { title: 'Sabah namazı arkadaşınız uyandı', body: 'Sabah namazının vakti henüz çıkmadı. Uyanınca «Uyandım» deyin.' },
    up: 'Uyandım', done: 'İşaretlendi',
  },
  ar: {
    call: { title: 'دخل وقت الفجر', body: 'إن كنت مستيقظًا فاضغط «استيقظت». وإن لم يضغط رفيقك بعد فسيصله تذكير لطيف واحد.' },
    nudge: { title: 'رفيق الفجر مستيقظ', body: 'لم يخرج وقت الفجر بعد. اضغط «استيقظت» عندما تستيقظ.' },
    up: 'استيقظت', done: 'سُجِّل',
  },
}
const langPrefix = (lang) => (lang === 'az' ? '' : `/${PUSH[lang] ? lang : 'en'}`)

/** Bildiriş: kind 'call' | 'nudge'. TTL sübhün sonunu keçmir — gec çatan push vaxtı çıxmış namaza çağırmasın. */
function buildMessage(lang, kind, day, ttlSec, icons = {}) {
  const T = PUSH[lang] || PUSH.en
  const url = `${langPrefix(lang)}/fajr-buddy`
  const tag = `fajr-buddy-${day}`       // yumşaq bildiriş çağırışı əvəz edir — ekranda iki sətir yığılmasın
  return {
    notification: { title: T[kind].title, body: T[kind].body },
    data: { kind: 'fajr-buddy', tag, url, actUp: T.up, doneTitle: T.done },
    webpush: { headers: { Urgency: 'high', TTL: String(ttlSec) }, notification: { ...icons, tag }, link: url },
  }
}

const inWindow = (w, t) => Boolean(w) && t >= w.startsAt && t < w.endsAt
const ttlOf = (w, t) => Math.min(TTL_MAX_SEC, Math.max(1, Math.floor((w.endsAt - t) / 1000)))

/** Saf qərar: indi çağırış getməlidirmi (sübh girib, çox gecikməyib, gün çıxmayıb, hələ toxunmayıb / göndərilməyib) */
const callDue = (w, row, t) => inWindow(w, t) && t - w.startsAt <= CALL_MAX_LATE_MS && !(row && (row.up_at || row.called_at))
/** Saf qərar: yumşaq bildiriş — yoldaş oyaqdır, mən toxunmamışam, sübhdən NUDGE_DELAY_MS keçib, gün çıxmayıb, bu gün getməyib */
const nudgeDue = (w, row, buddyUp, t) => inWindow(w, t) && buddyUp && !(row && (row.up_at || row.nudged_at)) &&
  t >= Math.max(w.startsAt, (row && row.called_at) || 0) + NUDGE_DELAY_MS   // gecikmiş çağırışdan dərhal sonra gəlməsin

/**
 * opts: { db, requireUser, allowedOrigins, now?, icons?, log?,
 *   subsOf(uid) → [{ endpoint, keys, loc }] (hesaba bağlı abunəliklər, ən təzəsi birinci),
 *   subOwner(endpoint) → { userId, keys_auth } | null,
 *   fajrWindow(loc) → Promise<{ day, startsAt, endsAt } | null> (yerin bu günkü sübhü: azan … gün çıxanda),
 *   pushSend(subs, msg, label) }
 */
function createFajrBuddyRouter({
  db, requireUser, allowedOrigins = [], now = () => Date.now(), icons = {}, log = console,
  subsOf = () => [], subOwner = () => null, fajrWindow = async () => null, pushSend = null,
}) {
  const raw = db.raw || db
  raw.exec(SCHEMA)
  const tx = db.tx || ((fn) => fn())
  const p = (sql) => raw.prepare(sql)
  const quiet = 'NOT EXISTS (SELECT 1 FROM fajr_buddy_members z WHERE z.pair_id = m.pair_id AND z.paused = 1)'
  const st = {
    member: p('SELECT * FROM fajr_buddy_members WHERE user_id = ?'),
    pair: p('SELECT * FROM fajr_buddy_pairs WHERE id = ?'),
    membersOf: p('SELECT m.* FROM fajr_buddy_members m JOIN users u ON u.id = m.user_id AND u.disabled = 0 WHERE m.pair_id = ? ORDER BY m.user_id'),
    addPair: p('INSERT INTO fajr_buddy_pairs (invite_hash, invite_exp, created_at) VALUES (?, ?, ?)'),
    addMember: p('INSERT INTO fajr_buddy_members (user_id, pair_id, lang, consent_at) VALUES (?, ?, ?, ?)'),
    setInvite: p('UPDATE fajr_buddy_pairs SET invite_hash = ?, invite_exp = ? WHERE id = ?'),
    byInvite: p('SELECT * FROM fajr_buddy_pairs WHERE invite_hash = ? AND invite_exp > ?'),
    useInvite: p('UPDATE fajr_buddy_pairs SET invite_hash = NULL, invite_exp = NULL WHERE id = ? AND invite_hash = ?'),
    setLang: p('UPDATE fajr_buddy_members SET lang = ? WHERE user_id = ?'),
    pause: p('UPDATE fajr_buddy_members SET paused = ? WHERE user_id = ?'),
    delPair: p('DELETE FROM fajr_buddy_pairs WHERE id = ?'),
    day: p('SELECT * FROM fajr_buddy_days WHERE user_id = ? AND day = ?'),
    days: p('SELECT * FROM fajr_buddy_days WHERE user_id = ? ORDER BY day'),
    up: p(`INSERT INTO fajr_buddy_days (user_id, day, up_at) VALUES (?, ?, ?)
      ON CONFLICT(user_id, day) DO UPDATE SET up_at = excluded.up_at WHERE up_at IS NULL`),
    // Claim: changes === 1 → yalnız bu proses göndərir. Fasilə / toxunuş / çıxış həmin anda da yoxlanır.
    claimCall: p(`INSERT INTO fajr_buddy_days (user_id, day, called_at)
      SELECT m.user_id, ?, ? FROM fajr_buddy_members m WHERE m.user_id = ? AND m.pair_id = ? AND ${quiet}
      ON CONFLICT(user_id, day) DO UPDATE SET called_at = excluded.called_at WHERE called_at IS NULL AND up_at IS NULL`),
    claimNudge: p(`INSERT INTO fajr_buddy_days (user_id, day, nudged_at)
      SELECT m.user_id, ?, ? FROM fajr_buddy_members m WHERE m.user_id = ? AND m.pair_id = ? AND ${quiet}
        AND EXISTS (SELECT 1 FROM fajr_buddy_members y JOIN fajr_buddy_days d ON d.user_id = y.user_id
          WHERE y.pair_id = m.pair_id AND y.user_id <> m.user_id AND d.day = ? AND d.up_at IS NOT NULL)
      ON CONFLICT(user_id, day) DO UPDATE SET nudged_at = excluded.nudged_at WHERE nudged_at IS NULL AND up_at IS NULL`),
    // Tam və sakit olmayan cütlər (hər ikisi aktiv hesab)
    live: p(`SELECT m.pair_id AS id FROM fajr_buddy_members m JOIN users u ON u.id = m.user_id AND u.disabled = 0
      GROUP BY m.pair_id HAVING COUNT(*) = 2 AND SUM(m.paused) = 0`),
    purgeDays: p('DELETE FROM fajr_buddy_days WHERE MAX(COALESCE(up_at, 0), COALESCE(called_at, 0), COALESCE(nudged_at, 0)) <= ?'),
    purgeOne: p('DELETE FROM fajr_buddy_pairs WHERE id = ? AND (SELECT COUNT(*) FROM fajr_buddy_members m WHERE m.pair_id = fajr_buddy_pairs.id) < 2'),
    // Vaxtı keçmiş dəvətlər və tək qalan cütlər (o birinin hesabı silinib)
    purgePairs: p(`DELETE FROM fajr_buddy_pairs WHERE (invite_hash IS NULL OR invite_exp <= ?)
      AND (SELECT COUNT(*) FROM fajr_buddy_members m WHERE m.pair_id = fajr_buddy_pairs.id) < 2`),
  }
  const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex')
  const router = express.Router()
  const json = express.json({ limit: '4kb' })
  const auth = requireUser()
  const err = (res, status, code, error = 'Request failed') => res.status(status).json({ error, code })
  const wrap = (fn) => (req, res, next) => { Promise.resolve(fn(req, res, next)).catch(next) }

  /** Üzvlük: { m, pair, count } | null. Dəvətsiz tək qalan cüt (o birinin hesabı silinib) — cüt deyil, silinir. */
  function membership(uid) {
    const m = st.member.get(uid)
    if (!m) return null
    const pair = st.pair.get(m.pair_id)
    const list = st.membersOf.all(m.pair_id)
    if (list.length < 2 && (!pair.invite_hash || pair.invite_exp <= now())) {
      // Bloklanmış yoldaşın sətri qalırsa (disabled) cüt silinmir — sadəcə sakitdir
      if (st.purgeOne.run(m.pair_id).changes) return null
    }
    return { m, pair, list }
  }
  const isPaired = (x) => Boolean(x && !x.pair.invite_hash)

  async function windowOf(uid) {
    const sub = (subsOf(uid) || []).find((s) => s && s.loc)
    if (!sub) return null
    try { return await fajrWindow(sub.loc) } catch { return null }
  }

  router.use('/fajr-buddy', (req, res, next) => { res.set('Cache-Control', 'no-store'); next() })

  router.get('/fajr-buddy', auth, wrap(async (req, res) => {
    const uid = req.user.id
    const base = { verified: kit.isVerified(req.user), push: Boolean((subsOf(uid) || []).some((s) => s.loc)), delayMin: NUDGE_DELAY_MS / MIN }
    let x = membership(uid)
    if (!x) return res.json({ ...base, status: 'none' })
    if (!isPaired(x)) return res.json({ ...base, status: 'invited', inviteExpiresAt: x.pair.invite_exp })
    const w = await windowOf(uid)
    x = membership(uid)
    if (!isPaired(x)) return res.json({ ...base, status: 'none' })
    const row = w && st.day.get(uid, w.day)
    res.json({
      ...base, status: 'paired', paused: x.m.paused === 1, onBreak: x.list.some((m) => m.paused === 1),
      upToday: Boolean(row && row.up_at), window: w ? { startsAt: w.startsAt, endsAt: w.endsAt } : null,
    })
  }))

  const readLang = (b) => (b.lang == null ? 'en' : typeof b.lang === 'string' && LANG_RE.test(b.lang) ? b.lang : null)

  router.post('/fajr-buddy/invite', auth, kit.requireVerified, json, (req, res) => {
    const b = req.body || {}
    const uid = req.user.id
    if (b.consent !== true) return err(res, 400, 'consent_required', 'Consent required')
    const lang = readLang(b)
    if (!lang) return err(res, 400, 'bad_request', 'Invalid language')
    const t = now()
    const token = crypto.randomBytes(32).toString('base64url')
    const expiresAt = t + INVITE_TTL_MS
    const ok = tx(() => {
      const x = membership(uid)
      if (isPaired(x)) return false
      if (x) { st.setInvite.run(sha256(token), expiresAt, x.m.pair_id); st.setLang.run(lang, uid); return true }
      const id = Number(st.addPair.run(sha256(token), expiresAt, t).lastInsertRowid)
      st.addMember.run(uid, id, lang, t)
      return true
    })
    if (!ok) return err(res, 409, 'already_paired', 'Already paired')
    res.status(201).json({ token, expiresAt })
  })

  router.post('/fajr-buddy/accept', auth, kit.requireVerified, json, (req, res) => {
    const b = req.body || {}
    const uid = req.user.id
    if (b.consent !== true) return err(res, 400, 'consent_required', 'Consent required')
    const lang = readLang(b)
    if (!lang) return err(res, 400, 'bad_request', 'Invalid language')
    const hash = typeof b.token === 'string' && TOKEN_RE.test(b.token) ? sha256(b.token) : ''
    const t = now()
    const code = tx(() => {
      const pair = hash ? st.byInvite.get(hash, t) : null
      if (!pair || st.membersOf.all(pair.id).length !== 1) return 'invalid_token'
      const mine = membership(uid)
      if (mine && mine.m.pair_id === pair.id) return 'own_link'
      if (isPaired(mine)) return 'already_paired'
      if (mine) st.delPair.run(mine.m.pair_id)          // öz gözləyən dəvətim ləğv olunur
      if (st.useInvite.run(pair.id, hash).changes !== 1) return 'invalid_token'
      st.addMember.run(uid, pair.id, lang, t)
      return ''
    })
    if (code) return err(res, code === 'invalid_token' ? 404 : code === 'own_link' ? 400 : 409, code)
    res.json({ ok: true })
  })

  /** "Oyağam": yalnız cütün üzvü, fasilədə deyil, öz sübhünün içində → { status, body } */
  async function markUp(uid) {
    const w = await windowOf(uid)
    const x = membership(uid)
    if (!isPaired(x)) return [404, { error: 'Not paired', code: 'not_paired' }]
    if (x.list.some((m) => m.paused === 1)) return [409, { error: 'Paused', code: 'paused' }]
    const t = now()
    if (!inWindow(w, t)) return [409, { error: 'Not Fajr time', code: 'not_now' }]
    return [200, { ok: true, already: st.up.run(uid, w.day, t).changes === 0 }]
  }
  router.post('/fajr-buddy/up', auth, wrap(async (req, res) => {
    const [status, body] = await markUp(req.user.id)
    res.status(status).json(body)
  }))

  router.put('/fajr-buddy/pause', auth, json, (req, res) => {
    const paused = (req.body || {}).paused
    if (typeof paused !== 'boolean') return err(res, 400, 'bad_request', 'Invalid value')
    if (!isPaired(membership(req.user.id))) return err(res, 404, 'not_paired', 'Not paired')
    st.pause.run(paused ? 1 : 0, req.user.id)
    res.json({ ok: true })
  })

  router.delete('/fajr-buddy', auth, (req, res) => {
    tx(() => { const m = st.member.get(req.user.id); if (m) st.delPair.run(m.pair_id) })   // üzvlər və günlər — CASCADE
    res.json({ ok: true })
  })

  // Bildirişin "Oyağam" düyməsi: service worker sessiyasızdır (credentials: 'omit')
  router.post('/fajr-buddy/up-push', (req, res, next) => {
    if (csrfRejected(req, allowedOrigins)) return err(res, 403, 'forbidden', 'Forbidden')
    next()
  }, json, wrap(async (req, res) => {
    const b = req.body || {}
    const o = typeof b.endpoint === 'string' && b.endpoint.length <= 1024 ? subOwner(b.endpoint) : null
    // Yad / tapılmayan / bağlanmamış abunəlik və cütsüz hesab eyni cavabı alır (heç nə açılmasın)
    if (!o || !ownsSub(o, b.auth)) return err(res, 404, 'not_found', 'Not found')
    const [status, body] = await markUp(o.userId)
    if (status === 404) return err(res, 404, 'not_found', 'Not found')
    res.status(status).json(body)
  }))

  // eslint-disable-next-line no-unused-vars
  router.use('/fajr-buddy', (e, req, res, next) => {
    const status = e && (e.status || e.statusCode)
    if (status === 413) return err(res, 413, 'too_large', 'Payload too large')
    if (status === 400) return err(res, 400, 'bad_request', 'Invalid JSON')
    log.error('fajr buddy error:', e && e.message)
    err(res, 500, 'server_error', 'Server error')
  })

  /** Planlayıcı (server.js, 20 saniyədə bir) → { calls, nudges } */
  let busy = false
  router.tick = async () => {
    const out = { calls: 0, nudges: 0 }
    if (busy || !pushSend) return out
    busy = true
    try {
      for (const { id } of st.live.all()) {
        const pairMembers = st.membersOf.all(id)
        if (pairMembers.length !== 2) continue
        for (const [i, m] of pairMembers.entries()) {
          try {
            const w = await windowOf(m.user_id)
            const t = now()
            if (!inWindow(w, t)) continue
            const row = st.day.get(m.user_id, w.day)
            const buddy = st.day.get(pairMembers[1 - i].user_id, w.day)
            let kind = ''
            if (callDue(w, row, t)) {
              if (st.claimCall.run(w.day, t, m.user_id, id).changes === 1) kind = 'call'
            } else if (nudgeDue(w, row, Boolean(buddy && buddy.up_at), t)) {
              if (st.claimNudge.run(w.day, t, m.user_id, id, w.day).changes === 1) kind = 'nudge'
            }
            if (!kind) continue
            const subs = subsOf(m.user_id) || []
            if (!subs.length) continue
            await pushSend(subs, buildMessage(m.lang, kind, w.day, ttlOf(w, t), icons), `fajr buddy ${kind}`)
            out[kind === 'call' ? 'calls' : 'nudges']++
          } catch (e) { log.error('fajr buddy push:', e && e.message) }
        }
      }
    } finally { busy = false }
    return out
  }

  router.purge = () => {
    const t = now()
    return st.purgeDays.run(t - KEEP_DAYS * DAY + 60 * MIN).changes   // saatlıq iş: 1 saat ehtiyat — 48 saatı keçməsin
       + st.purgePairs.run(t).changes
  }
  /** "Mənim məlumatlarım": yoldaşın kimliyi və onun qeydləri YOXDUR */
  router.exportUser = (uid) => {
    const m = st.member.get(uid)
    if (!m) return { member: null, days: [] }
    return {
      member: { paired: !st.pair.get(m.pair_id).invite_hash, lang: m.lang, paused: m.paused === 1, consentAt: m.consent_at },
      days: st.days.all(uid).map((d) => ({ day: d.day, upAt: d.up_at, calledAt: d.called_at, remindedAt: d.nudged_at })),
    }
  }
  router.summaryUser = (uid) => ({ joined: Boolean(st.member.get(uid)) })
  return router
}

module.exports = { createFajrBuddyRouter, buildMessage, callDue, nudgeDue, NUDGE_DELAY_MS, CALL_MAX_LATE_MS, INVITE_TTL_MS, KEEP_DAYS }
