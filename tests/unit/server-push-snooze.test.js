// Server: azan bildirişinin "10 dəq sonra" xatırlatması (server/pushSnooze.js) — bazada növbə, namazın vaxt aralığı,
// restart, iki proses, limit. HTTP (sahiblik, CSRF) — tests/unit/server-push.test.js.
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require } from './server-helpers.js'

const { openDb } = require('../../server/db.js')
const S = require('../../server/pushSnooze.js')
const checkin = require('../../server/checkin.js')

const MIN = 60e3
const H = 3600e3
let dir
afterEach(() => { if (dir) fs.rmSync(dir, { recursive: true, force: true }); dir = null })

const TIMES = { fajr: '05:50', sunrise: '07:20', dhuhr: '12:35', asr: '15:10', maghrib: '17:40', isha: '19:10' }
const DAY = { times: TIMES, tomorrowFajr: '05:51' }
const baku = (h, m = 0, d = 20) => Date.UTC(2026, 11, d, h - 4, m)
const win = (prayer, day = DAY, date = '2026-12-20', tz = 'Asia/Baku') => S.prayerWindow({ day, prayer, date, tz })

describe('prayerWindow', () => {
  it('hər namaz növbəti həddə qədər; sübh günəş çıxanda, işa sabahın sübhündə bitir', () => {
    expect(win('fajr')).toEqual({ startsAt: baku(5, 50), endsAt: baku(7, 20) })
    expect(win('dhuhr').endsAt).toBe(baku(15, 10))
    expect(win('asr').endsAt).toBe(baku(17, 40))
    expect(win('maghrib').endsAt).toBe(baku(19, 10))
    expect(win('isha')).toEqual({ startsAt: baku(19, 10), endsAt: baku(5, 51, 21) })
  })
  it('gecə yarısını keçən vaxtlar: işa 00:20 həmin günün sübhündə, məğrib 23:10 → işa növbəti gün', () => {
    const day = { times: { ...TIMES, fajr: '02:40', maghrib: '23:10', isha: '00:20' }, tomorrowFajr: '02:41' }
    expect(win('isha', day)).toEqual({ startsAt: baku(0, 20), endsAt: baku(2, 40) })
    expect(win('maghrib', day)).toEqual({ startsAt: baku(23, 10), endsAt: baku(24, 20) })
  })
  it('yay saatına keçid: işa (27 mart) → sübh (28 mart, CEST) — aralıq 1 saat qısadır', () => {
    const w = win('isha', { times: { ...TIMES, isha: '20:30' }, tomorrowFajr: '05:10' }, '2027-03-27', 'Europe/Berlin')
    expect(w.startsAt).toBe(Date.UTC(2027, 2, 27, 19, 30))
    expect(w.endsAt).toBe(Date.UTC(2027, 2, 28, 3, 10))
  })
  it('vaxtlar tam deyilsə — null', () => {
    expect(win('fajr', { times: { ...TIMES, sunrise: '' } })).toBeNull()
    expect(win('asr', null)).toBeNull()
    expect(win('sunrise')).toBeNull()
  })
})

describe('decideSnooze', () => {
  const window = { startsAt: 0, endsAt: 100 * MIN }
  it('vaxt içindədirsə göndərilir, TTL namazın sonunu keçmir', () => {
    expect(S.decideSnooze({ due: 10 * MIN, window, t: 10 * MIN })).toEqual({ act: 'send', ttl: 1200 })
    expect(S.decideSnooze({ due: 95 * MIN, window, t: 95 * MIN })).toEqual({ act: 'send', ttl: 300 })
  })
  it('vaxtı bitib / çox gecikib → atılır; vaxt bilinmir → gözləyir, sonra atılır', () => {
    expect(S.decideSnooze({ due: 95 * MIN, window, t: 100 * MIN }).act).toBe('drop')
    expect(S.decideSnooze({ due: 10 * MIN, window, t: 41 * MIN }).act).toBe('drop')
    expect(S.decideSnooze({ due: 10 * MIN, window: null, t: 11 * MIN }).act).toBe('wait')
    expect(S.decideSnooze({ due: 10 * MIN, window: null, t: 41 * MIN }).act).toBe('drop')
  })
})

describe('createPushSnooze', () => {
  const open = (t0 = baku(12, 36)) => { const c = { t: t0 }; const db = openDb(':memory:'); return { c, db, q: S.createPushSnooze(db, { now: () => c.t }) } }
  const A = { endpoint: 'e1', prayer: 'dhuhr', date: '2026-12-20' }

  it('abunəliyə bir xatırlatma: eyni namaz vaxtı uzatmır, başqa namaz əvvəlkini əvəz edir', () => {
    const { c, q } = open()
    const first = q.add(A)
    expect(first).toEqual({ ok: true, due: c.t + 10 * MIN })
    c.t += 3 * MIN
    expect(q.add(A)).toEqual({ ok: true, due: first.due, already: true })
    expect(q.add({ ...A, prayer: 'asr' })).toEqual({ ok: true, due: c.t + 10 * MIN })
    expect(q.add({ ...A, endpoint: 'e2' }).ok).toBe(true)
    expect(q.size).toBe(2)
    expect(q.listDue(c.t + 10 * MIN).map((x) => [x.endpoint, x.prayer])).toEqual([['e1', 'asr'], ['e2', 'dhuhr']])
  })
  it('10 dəqiqə sonra namazın vaxtı bitəcəksə (və ya hələ girməyibsə) qəbul edilmir', () => {
    const { c, q } = open(baku(15, 1))
    expect(q.add({ ...A, window: win('dhuhr') })).toEqual({ ok: false, code: 'not_now' })
    expect(q.add({ ...A, prayer: 'asr', window: win('asr') })).toEqual({ ok: false, code: 'not_now' })
    expect(q.size).toBe(0)
    c.t = baku(14, 59)
    expect(q.add({ ...A, window: win('dhuhr') }).ok).toBe(true)
  })
  it('gündəlik hədd (göndərilənlər də sayılır), növbəti gün sıfırlanır', () => {
    const { c, q } = open(Date.UTC(2026, 11, 20, 1))
    for (let i = 0; i < S.SNOOZE_PER_DAY; i++) {
      expect(q.add(A).ok).toBe(true)
      c.t += 11 * MIN
      for (const x of q.listDue()) expect(q.claim(x)).toBe(true)
    }
    expect(q.add(A)).toEqual({ ok: false, code: 'daily_limit' })
    c.t += 24 * H
    expect(q.add(A).ok).toBe(true)
  })
  it('restart: növbə fayldan oxunur; iki prosesdən yalnız biri tutur', () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-snooze-'))
    const file = path.join(dir, 's.db')
    const t = baku(12, 36)
    const d1 = openDb(file)
    S.createPushSnooze(d1, { now: () => t }).add(A)
    d1.close()
    const d2 = openDb(file), d3 = openDb(file)
    const q2 = S.createPushSnooze(d2, { now: () => t }), q3 = S.createPushSnooze(d3, { now: () => t })
    const [x] = q2.listDue(t + 10 * MIN)
    const [y] = q3.listDue(t + 10 * MIN)
    expect(x).toMatchObject(A)
    expect([q2.claim(x), q3.claim(y)]).toEqual([true, false])
    expect(q3.listDue(t + 20 * MIN)).toEqual([])
    d2.close(); d3.close()
  })
  it('gözləyərkən əvəz olunmuş xatırlatma köhnə nüsxə ilə tutula bilmir; abunəlik silinəndə atılır; köhnələr təmizlənir', () => {
    const { c, q, db } = open()
    q.add(A)
    c.t += 10 * MIN
    const [old] = q.listDue()
    q.add({ ...A, prayer: 'asr' })
    expect(q.claim(old)).toBe(false)
    q.dropEndpoint('e1')
    expect(q.size).toBe(0)
    q.add(A)
    c.t += 49 * H
    expect(q.purge()).toBe(1)
    expect(db.raw.prepare('SELECT COUNT(*) n FROM push_snooze').get().n).toBe(0)
  })

  it('runSnoozes: vaxtında bir dəfə göndərir; bitmiş namaz, silinmiş abunəlik, naməlum vaxt — göndərilmir', async () => {
    const { c, q } = open()
    const sent = []
    const run = (windowFor, sub = { lang: 'az' }) => S.runSnoozes(q, { now: () => c.t, getSub: () => sub, windowFor, send: async (s, x, ttl) => { sent.push([x.prayer, ttl]) } })
    q.add(A)
    await run(async () => win('dhuhr'))
    expect(sent).toEqual([])                         // hələ tezdir
    c.t += 10 * MIN
    await run(async () => { throw new Error('aladhan') })
    expect(sent).toEqual([])
    expect(q.size).toBe(1)                           // gözləyir
    await run(async () => win('dhuhr'))
    await run(async () => win('dhuhr'))
    expect(sent).toEqual([['dhuhr', 1200]])
    // server dayanıb, bu arada əsr girib
    c.t = baku(14, 58); q.add(A); c.t = baku(15, 11)
    await run(async () => win('dhuhr'))
    expect(sent).toHaveLength(1)
    expect(q.size).toBe(0)
    c.t = baku(15, 20); q.add({ ...A, prayer: 'asr' }); c.t += 10 * MIN
    await run(async () => win('asr'), null)
    expect(sent).toHaveLength(1)
    expect(q.size).toBe(0)
  })
  it('mesajın TTL-i ötürülür, susmaya görə 20 dəq', () => {
    expect(checkin.buildSnoozeMessage('en', 'asr', '2026-12-20', {}, 240).webpush.headers.TTL).toBe('240')
    expect(checkin.buildSnoozeMessage('en', 'asr', '2026-12-20').webpush.headers.TTL).toBe('1200')
  })
  it('modul server.js-in əvvəlcədən yükləmə siyahısındadır', () => {
    expect(fs.readFileSync(new URL('../../server/server.js', import.meta.url), 'utf8')).toMatch(/for \(const m of \[[^\]]*'\.\/pushSnooze'/)
  })
})
