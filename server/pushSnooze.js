// ═══════════════════════════════════════════════════════════════════════
// "10 dəq sonra xatırlat" — azan bildirişinin düyməsi (public/sw.js → POST /api/push/snooze, server/push.js)
//
// Service worker 10 dəqiqəlik taymeri etibarlı saxlaya bilmir (brauzer onu dayandırır), ona görə
// xatırlatma serverdədir: növbə BAZADA (push_snooze) saxlanılır, vaxtı çatanda server.js → snoozeTick göndərir.
//   • abunəliyə EYNİ ANDA BİR xatırlatma (PRIMARY KEY endpoint): başqa namaz üçün yeni sorğu əvvəlkini əvəz edir,
//     eyni namaz üçün təkrar toxunuş vaxtı uzatmır;
//   • abunəliyə gündə (UTC) ≤ SNOOZE_PER_DAY; dəqiqəlik IP limiti server.js-də;
//   • server yenidən başlayanda itmir; claim() ATOM-dur — deploy zamanı yanaşı işləyən iki proses iki dəfə göndərmir;
//   • vaxtı çıxmış namaz üçün heç vaxt getmir: həm qəbul ediləndə, həm də göndəriləndə namazın öz vaxt aralığı
//     yoxlanır (decideSnooze); vaxtlar bilinmirsə göndərilmir. Push-un TTL-i də namazın sonunu keçmir.
// Cədvəl əlavədir (CREATE TABLE IF NOT EXISTS) — köhnə versiya ona toxunmur.
// tests/unit/server-push-snooze.test.js
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const MIN = 60e3
const DAY = 864e5
const SNOOZE_DELAY_MS = 10 * MIN
const SNOOZE_PER_DAY = 6          // UTC günü ərzində bir yerin 5 namazı + sərhəddə düşən altıncısı
const SNOOZE_MAX_LATE_MS = 30 * MIN   // server uzun müddət dayanıbsa gecikmiş xatırlatma göndərilmir
const SNOOZE_TTL_SEC = 1200
const KEEP_MS = 2 * DAY

/** Namazın vaxtı nə vaxt bitir: növbəti hədd (sübh — günəş çıxanda) */
const ENDS_WITH = { fajr: 'sunrise', dhuhr: 'asr', asr: 'maghrib', maghrib: 'isha', isha: 'fajr' }

const fmts = new Map()
function tzOffset(tz, epoch) {
  if (!fmts.has(tz)) {
    fmts.set(tz, new Intl.DateTimeFormat('en-GB', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }))
  }
  const p = {}
  for (const x of fmts.get(tz).formatToParts(new Date(epoch))) p[x.type] = Number(x.value)
  return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Math.floor(epoch / MIN) * MIN
}

/** 'YYYY-MM-DD' + 'HH:MM' (şəhərin divar saatı) + n gün → epoch ms | null */
function wallToEpoch(dateKey, hhmm, tz, addDays = 0) {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || ''))
  const h = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ''))
  if (!d || !h) return null
  const wall = Date.UTC(+d[1], +d[2] - 1, +d[3] + addDays, +h[1], +h[2])
  // İkinci addım — yay/qış saatına keçidin ətrafında
  const first = wall - tzOffset(tz, wall)
  return wall - tzOffset(tz, first)
}

/**
 * Namazın aralığı → { startsAt, endsAt } | null (vaxtlar tam deyil).
 * day = { times:{ fajr, sunrise, dhuhr, asr, maghrib, isha }, tomorrowFajr }; date — şəhərin təqvim günü.
 * Sonu başlanğıcdan əvvəlki saatdırsa (işa 21:00 → sübh 05:00; şimalda məğrib 23:10 → işa 00:20) — növbəti gündür.
 */
function prayerWindow({ day, prayer, date, tz }) {
  const times = day && day.times
  const endKey = ENDS_WITH[prayer]
  if (!times || !endKey || !times[prayer] || !times[endKey]) return null
  const nextDay = times[endKey] <= times[prayer]
  const end = nextDay && endKey === 'fajr' ? day.tomorrowFajr || times.fajr : times[endKey]
  const startsAt = wallToEpoch(date, times[prayer], tz)
  const endsAt = wallToEpoch(date, end, tz, nextDay ? 1 : 0)
  return startsAt == null || endsAt == null ? null : { startsAt, endsAt }
}

/** Vaxtı çatmış xatırlatma ilə nə etməli: { act:'send', ttl } | { act:'wait' } | { act:'drop' } */
function decideSnooze({ due, window, t }) {
  if (t - due > SNOOZE_MAX_LATE_MS) return { act: 'drop' }
  if (!window) return { act: 'wait' }   // vaxtlar hələ yoxdur — növbəti dövrdə (ən çox SNOOZE_MAX_LATE_MS)
  if (t < window.startsAt || t >= window.endsAt) return { act: 'drop' }
  return { act: 'send', ttl: Math.min(SNOOZE_TTL_SEC, Math.floor((window.endsAt - t) / 1000)) }
}

function createPushSnooze(db, { now = Date.now, delayMs = SNOOZE_DELAY_MS } = {}) {
  const raw = db.raw || db
  // due = 0 — gözləyən xatırlatma yoxdur (sətir yalnız günlük say üçün qalır, 2 gündən sonra silinir)
  raw.exec(`CREATE TABLE IF NOT EXISTS push_snooze (
    endpoint TEXT PRIMARY KEY, prayer TEXT NOT NULL, date TEXT NOT NULL,
    due INTEGER NOT NULL, day INTEGER NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID`)
  const st = {
    get: raw.prepare('SELECT * FROM push_snooze WHERE endpoint = ?'),
    put: raw.prepare(`INSERT INTO push_snooze (endpoint, prayer, date, due, day, n, at) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(endpoint) DO UPDATE SET prayer = excluded.prayer, date = excluded.date, due = excluded.due,
        day = excluded.day, n = excluded.n, at = excluded.at`),
    due: raw.prepare('SELECT endpoint, prayer, date, due FROM push_snooze WHERE due > 0 AND due <= ? ORDER BY due LIMIT 500'),
    claim: raw.prepare('UPDATE push_snooze SET due = 0 WHERE endpoint = ? AND due = ?'),
    del: raw.prepare('DELETE FROM push_snooze WHERE endpoint = ?'),
    old: raw.prepare('DELETE FROM push_snooze WHERE at < ?'),
    count: raw.prepare('SELECT COUNT(*) AS n FROM push_snooze WHERE due > 0'),
  }
  return {
    /** Gözləyən xatırlatmaların sayı */
    get size() { return Number(st.count.get().n) },
    /** window — prayerWindow nəticəsi (null: hələ bilinmir, göndəriləndə yoxlanacaq) → { ok:true, due } | { ok:false, code } */
    add({ endpoint, prayer, date, window = null }) {
      const t = now()
      const due = t + delayMs
      if (window && (t < window.startsAt || due >= window.endsAt)) return { ok: false, code: 'not_now' }
      const cur = st.get.get(endpoint)
      if (cur && cur.due > 0 && cur.prayer === prayer && cur.date === date) return { ok: true, due: Number(cur.due), already: true }
      const day = Math.floor(t / DAY)
      const n = cur && Number(cur.day) === day ? Number(cur.n) : 0
      if (n >= SNOOZE_PER_DAY) return { ok: false, code: 'daily_limit' }
      st.put.run(endpoint, prayer, date, due, day, n + 1, t)
      return { ok: true, due }
    },
    /** Vaxtı çatanlar (növbədə qalır — göndərməzdən əvvəl claim) */
    listDue: (t = now()) => st.due.all(t).map((r) => ({ endpoint: r.endpoint, prayer: r.prayer, date: r.date, due: Number(r.due) })),
    /** true — bu proses xatırlatmanı tutdu (yalnız o göndərir / atır) */
    claim: (x) => Number(st.claim.run(x.endpoint, x.due).changes) === 1,
    /** Abunəlik silinəndə */
    dropEndpoint: (endpoint) => { st.del.run(endpoint) },
    purge: (t = now()) => Number(st.old.run(t - KEEP_MS).changes),
  }
}

/**
 * Bir dövr: vaxtı çatanları yoxla və göndər.
 *   getSub(endpoint) → abunəlik | null; windowFor(sub, x) → Promise<{startsAt,endsAt}|null>; send(sub, x, ttl) → Promise
 */
async function runSnoozes(queue, { getSub, windowFor, send, now = Date.now }) {
  for (const x of queue.listDue(now())) {
    const sub = getSub(x.endpoint)
    if (!sub) { queue.dropEndpoint(x.endpoint); continue }
    let window = null
    try { window = await windowFor(sub, x) } catch { /* vaxtlar gəlmədi — növbəti dövr */ }
    const d = decideSnooze({ due: x.due, window, t: now() })
    if (d.act === 'wait' || !queue.claim(x)) continue
    if (d.act === 'send') await send(sub, x, d.ttl)
  }
}

module.exports = {
  SNOOZE_DELAY_MS, SNOOZE_PER_DAY, SNOOZE_MAX_LATE_MS, SNOOZE_TTL_SEC,
  wallToEpoch, prayerWindow, decideSnooze, createPushSnooze, runSnoozes,
}
