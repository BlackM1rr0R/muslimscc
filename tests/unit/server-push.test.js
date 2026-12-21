// Server: standart Web Push (server/push.js) — validasiya, saxlama, payload
// formatının public/sw.js → parsePush() ilə uyğunluğu, göndərici, router.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { readFileSync } from 'node:fs'
import crypto from 'node:crypto'
import { require, express, listen } from './server-helpers.js'

const push = require('../../server/push.js')
const checkin = require('../../server/checkin.js')
const { openDb } = require('../../server/db.js')

// Həqiqi formatlı açarlar: P-256 açıq nöqtəsi (65 bayt) + 16 bayt auth
const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys()
const KEYS = { p256dh: ecdh.getPublicKey().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') }
const EP = {
  chrome: 'https://fcm.googleapis.com/fcm/send/abc123:APA91b-xyz',
  firefox: 'https://updates.push.services.mozilla.com/wpush/v2/gAAAAABk',
  safari: 'https://web.push.apple.com/QGuQyavXutnMH',
  edge: 'https://wns2-par02p.notify.windows.com/w/?token=BQYAAAB',
}

// sw.js-dəki parsePush funksiyasını faylın özündən götür (sw.js dəyişmir)
function loadParsePush() {
  const src = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8')
  // \r?\n — Windows-da git sətir sonlarını CRLF-ə çevirə bilər
  const m = /function parsePush\(e\) \{[\s\S]*?\r?\n\}\r?\n/.exec(src)
  if (!m) throw new Error('sw.js-də parsePush tapılmadı')
  return new Function(`${m[0]}; return parsePush`)()
}
const parsePush = loadParsePush()
const pushEvent = (payload) => ({ data: { json: () => JSON.parse(payload), text: () => payload } })

describe('endpoint və açar validasiyası', () => {
  it('icazəli push xidmətləri', () => {
    for (const ep of Object.values(EP)) expect(push.validEndpoint(ep)).toBe(ep)
  })
  it('yad host, http, port, istifadəçi adı, uzunluq → rədd', () => {
    for (const bad of [
      'http://fcm.googleapis.com/fcm/send/x',
      'https://evil.example/push/send/x',
      'https://fcm.googleapis.com.evil.example/x',
      'https://evilnotify.windows.com/x',
      'https://notify.windows.com/x',
      'https://user:pw@fcm.googleapis.com/x',
      'https://fcm.googleapis.com:8443/x',
      'https://127.0.0.1/x',
      'https://fcm.googleapis.com/' + 'a'.repeat(1100),
      'javascript:alert(1)', '', null, 42,
    ]) expect(push.validEndpoint(bad)).toBeNull()
  })
  it('əlavə host env ilə (PUSH_EXTRA_HOSTS)', () => {
    expect(push.validEndpoint('https://push.example.org/x', ['push.example.org'])).not.toBeNull()
    expect(push.validEndpoint('https://a.push.example.org/x', ['.push.example.org'])).not.toBeNull()
  })
  it('açar uzunluqları', () => {
    expect(push.validKeys(KEYS)).toEqual(KEYS)
    expect(push.validKeys({ ...KEYS, auth: crypto.randomBytes(15).toString('base64url') })).toBeNull()
    expect(push.validKeys({ ...KEYS, p256dh: crypto.randomBytes(65).toString('base64url').replace(/^./, 'A') })).toBeNull()  // 0x04 ilə başlamır
    expect(push.validKeys({ ...KEYS, p256dh: KEYS.p256dh.slice(0, 40) })).toBeNull()
    expect(push.validKeys({ p256dh: 'və!', auth: KEYS.auth })).toBeNull()
    expect(push.validKeys(null)).toBeNull()
  })
  it('loc və prefs qaydaları', () => {
    expect(push.validLoc({ lat: 40.41, lng: 49.87, tz: 'Asia/Baku', method: 13, city: { az: 'Bakı' } })).toBeTruthy()
    expect(push.validLoc({ lat: 91 })).toBeUndefined()
    expect(push.validLoc({ extra: 1 })).toBeUndefined()
    expect(push.validLoc({ city: { xx: 'a' } })).toBeUndefined()
    expect(push.validLoc(null)).toBeNull()
    expect(push.validPrefs({ azan: false, checkin: true, daily: { ayah: true, hour: 20 } })).toEqual({ azan: false, checkin: true, daily: { ayah: true, hour: 20 } })
    expect(push.validPrefs({ daily: { hour: 24 } })).toBeUndefined()
    expect(push.validPrefs({ azan: 'yes' })).toBeUndefined()
    expect(push.validPrefs({ admin: true })).toBeUndefined()
    // back — yalnız bugünkü gün (±1, saat qurşağı) və ya false (server/returnPush.js)
    const today = new Date().toISOString().slice(0, 10)
    expect(push.validPrefs({ back: today })).toEqual({ back: today })
    expect(push.validPrefs({ back: false })).toEqual({ back: false })
    for (const bad of [true, '2020-01-01', `${today}T10:00`, 5]) expect(push.validPrefs({ back: bad })).toBeUndefined()
    // Sünnə orucu xatırlatması (server/fasting.js) — yalnız bool
    expect(push.validPrefs({ fasting: true })).toEqual({ fasting: true })
    expect(push.validPrefs({ adhkar: true, jumuah: false })).toEqual({ adhkar: true, jumuah: false })
    expect(push.validPrefs({ adhkar: 'yes' })).toBeUndefined()
    // "Ramazana 30 gün" (server/ramadanRoad.js) — yalnız bool
    expect(push.validPrefs({ road: true })).toEqual({ road: true })
    expect(push.validPrefs({ road: 'yes' })).toBeUndefined()
    expect(push.validPrefs({ checkin: false, fasting: false })).toEqual({ checkin: false, fasting: false })
    expect(push.validPrefs({ fasting: 'yes' })).toBeUndefined()
    expect(push.validPrefs({ fasting: 1 })).toBeUndefined()
  })
  it('subscribe gövdəsi: həm { subscription }, həm düz PushSubscription.toJSON()', () => {
    const a = push.validateSubscribeBody({ subscription: { endpoint: EP.chrome, keys: KEYS }, lang: 'ru' })
    expect(a.ok).toBe(true)
    expect(a.value).toMatchObject({ endpoint: EP.chrome, lang: 'ru', loc: null, prefs: {} })
    const b = push.validateSubscribeBody({ endpoint: EP.safari, keys: KEYS })
    expect(b.ok && b.value.lang).toBe('az')
    expect(push.validateSubscribeBody({ endpoint: EP.chrome, keys: KEYS, lang: 'fr' }).ok).toBe(false)
  })
})

describe('payload — sw.js parsePush ilə uyğunluq', () => {
  const ICONS = push.DEFAULT_ICONS

  it('azan: başlıq, mətn, tag, ikon, url; Urgency high + TTL 1200', () => {
    const { payload, options } = push.toWebPush({
      notification: { title: '🕌 Zöhr azanı — 12:29', body: 'Növbəti: Əsr 15:24 · Bakı' },
      webpush: { headers: { Urgency: 'high', TTL: '1200' }, notification: { ...ICONS, tag: 'azan-dhuhr' }, link: '/prayer' },
    })
    expect(options).toEqual({ TTL: 1200, urgency: 'high' })
    const m = parsePush(pushEvent(payload))
    expect(m).toMatchObject({ title: '🕌 Zöhr azanı — 12:29', body: 'Növbəti: Əsr 15:24 · Bakı', tag: 'azan-dhuhr', url: '/prayer', ...ICONS })
    expect(JSON.parse(payload)).toEqual({
      notification: { title: '🕌 Zöhr azanı — 12:29', body: 'Növbəti: Əsr 15:24 · Bakı', tag: 'azan-dhuhr', ...ICONS },
      data: { url: '/prayer', tag: 'azan-dhuhr' },
    })
  })

  it('günün ayəsi: TTL 21600, data.url', () => {
    const { payload, options } = push.toWebPush({
      notification: { title: 'Bəqərə 2:255', body: 'Allah...' },
      data: { tag: 'daily-ayah', url: '/quran/2#ayah-255' },
      webpush: { headers: { TTL: '21600' }, notification: { ...ICONS, tag: 'daily-ayah' }, link: '/quran/2#ayah-255' },
    })
    expect(options).toEqual({ TTL: 21600, urgency: 'normal' })
    expect(parsePush(pushEvent(payload))).toMatchObject({ tag: 'daily-ayah', url: '/quran/2#ayah-255' })
  })

  it('"Qıldınızmı?": düymə mətnləri və namaz/tarix data-da qalır', () => {
    const msg = checkin.buildCheckinMessage('en', 'asr', '2026-10-31', ICONS)
    const { payload, options } = push.toWebPush(msg)
    expect(options.TTL).toBe(10800)
    const m = parsePush(pushEvent(payload))
    expect(m.tag).toBe('checkin-asr-2026-10-31')
    expect(m.url).toBe('/en/prayer?checkin=asr&d=2026-10-31')
    expect(m.data).toMatchObject({ kind: 'checkin', prayer: 'asr', date: '2026-10-31', actPrayed: '✅ I prayed', actLater: 'Later' })
  })

  it('uzun admin mətni qısaldılır (push limiti)', () => {
    const { payload } = push.toWebPush({ notification: { title: 'T', body: 'ə'.repeat(5000) } })
    expect(Buffer.byteLength(payload)).toBeLessThanOrEqual(push.MAX_PAYLOAD_BYTES)
    const m = parsePush(pushEvent(payload))
    expect(m.body.endsWith('…')).toBe(true)
    expect(m.url).toBe('/')
    expect(m.tag).toBe('muslims-cc')
  })
})

describe('göndərici', () => {
  it('404/410 → ölü abunəlik; digər xətalar yalnız sayılır', async () => {
    const calls = []
    const sendFn = async (sub, payload, options) => {
      calls.push({ sub, options })
      if (sub.endpoint.endsWith('gone')) { const e = new Error('gone'); e.statusCode = 410; throw e }
      if (sub.endpoint.endsWith('nf')) { const e = new Error('nf'); e.statusCode = 404; throw e }
      if (sub.endpoint.endsWith('err')) { const e = new Error('5xx'); e.statusCode = 503; throw e }
    }
    const s = push.createWebPushSender({ sendFn, concurrency: 2 })
    const subs = ['ok1', 'gone', 'nf', 'err', 'ok2'].map((x) => ({ endpoint: EP.chrome + x, keys: KEYS }))
    const r = await s.sendMany(subs, { notification: { title: 'a', body: 'b' }, webpush: { headers: { Urgency: 'high', TTL: '1200' } } })
    expect(r).toEqual({ successCount: 2, failureCount: 3, dead: [EP.chrome + 'gone', EP.chrome + 'nf'] })
    expect(calls).toHaveLength(5)
    expect(calls[0].options).toMatchObject({ TTL: 1200, urgency: 'high' })
  })
  it('VAPID açarları yoxdursa sönülüdür', async () => {
    const s = push.createWebPushSender({})
    expect(s.enabled).toBe(false)
    expect(await s.sendMany([{ endpoint: EP.chrome, keys: KEYS }], { notification: {} })).toEqual({ successCount: 0, failureCount: 0, dead: [] })
  })
})

describe('saxlama: admin icmalı üçün cəmlər', () => {
  it('newByDay — gün üzrə yeni (aktiv) abunəliklər; langs — dillər üzrə; açar qaytarılmır', () => {
    const store = push.createPushStore(openDb(':memory:'))
    const day = (s) => Date.parse(s + 'T12:00:00Z')
    store.upsert({ endpoint: EP.chrome, keys: KEYS, lang: 'az', prefs: {} }, day('2026-11-01'))
    store.upsert({ endpoint: EP.firefox, keys: KEYS, lang: 'az', prefs: {} }, day('2026-11-03'))
    store.upsert({ endpoint: EP.safari, keys: KEYS, lang: 'ru', prefs: {} }, day('2026-11-03'))
    store.upsert({ endpoint: EP.edge, keys: KEYS, lang: 'tr', prefs: {} }, day('2026-09-01'))
    // təkrar subscribe created_at-ı dəyişmir
    store.upsert({ endpoint: EP.chrome, keys: KEYS, lang: 'az', prefs: {} }, day('2026-11-05'))
    expect(store.newByDay(day('2026-10-01'))).toEqual([{ day: '2026-11-01', count: 1 }, { day: '2026-11-03', count: 2 }])
    expect(store.langs()).toEqual([{ key: 'az', count: 2 }, { key: 'ru', count: 1 }, { key: 'tr', count: 1 }])
    expect(JSON.stringify([store.newByDay(0), store.langs()])).not.toContain('fcm.googleapis.com')
    store.remove(EP.firefox)
    expect(store.newByDay(day('2026-10-01'))).toEqual([{ day: '2026-11-01', count: 1 }, { day: '2026-11-03', count: 1 }])
  })
})

describe('HTTP: /api/push/*', () => {
  let srv, store
  const H = { 'content-type': 'application/json' }
  const post = (p, body, method = 'POST') => fetch(srv.url + p, { method, headers: H, body: JSON.stringify(body) })
  beforeAll(async () => {
    store = push.createPushStore(openDb(':memory:'))
    const app = express()
    app.use('/api', push.createPushRouter({ store, publicKey: 'BPUBLICKEY' }))
    srv = await listen(app)
  })
  afterAll(() => srv.close())

  it('açıq açar', async () => {
    expect(await (await fetch(srv.url + '/api/push/vapid-public-key')).json()).toEqual({ key: 'BPUBLICKEY' })
  })

  it('subscribe → patch → unsubscribe; təkrar subscribe dublikat yaratmır', async () => {
    const body = { subscription: { endpoint: EP.firefox, keys: KEYS }, lang: 'tr',
      loc: { lat: 41.01, lng: 28.98, tz: 'Europe/Istanbul', method: 13, city: { tr: 'İstanbul' } },
      prefs: { azan: true, daily: { ayah: true, hour: 8 } } }
    expect((await post('/api/push/subscribe', body)).status).toBe(201)
    expect((await post('/api/push/subscribe', body)).status).toBe(201)
    expect(store.count()).toBe(1)

    expect((await post('/api/push/subscription', { endpoint: EP.firefox, prefs: { checkin: true } }, 'PATCH')).status).toBe(200)
    const s = store.get(EP.firefox)
    expect(s.prefs).toEqual({ azan: true, daily: { ayah: true, hour: 8 }, checkin: true })
    expect((await post('/api/push/subscription', { endpoint: EP.firefox, prefs: { fasting: true } }, 'PATCH')).status).toBe(200)
    expect(store.get(EP.firefox).prefs).toEqual({ azan: true, daily: { ayah: true, hour: 8 }, checkin: true, fasting: true })
    expect((await post('/api/push/subscription', { endpoint: EP.firefox, prefs: { fasting: 'on' } }, 'PATCH')).status).toBe(400)
    expect(s.lang).toBe('tr')
    expect(s.loc.city).toEqual({ tr: 'İstanbul' })
    expect(store.all()[0]).toMatchObject({ endpoint: EP.firefox, keys: KEYS })

    expect((await post('/api/push/subscription', { endpoint: EP.chrome + 'none', lang: 'az' }, 'PATCH')).status).toBe(404)
    const un = await post('/api/push/unsubscribe', { endpoint: EP.firefox })
    expect(await un.json()).toEqual({ ok: true, removed: true })
    expect(store.count()).toBe(0)
  })

  it('gövdədəki naməlum sahə (legacyToken) nəzərə alınmır (abunəliyə mane olmur)', async () => {
    const tok = 'old-token_ABC:def-' + 'x'.repeat(100)
    const body = { subscription: { endpoint: EP.chrome + 'mig', keys: KEYS }, lang: 'az', legacyToken: tok }
    expect((await post('/api/push/subscribe', body)).status).toBe(201)
    expect(store.get(EP.chrome + 'mig')).toBeTruthy()
    expect((await post('/api/push/unsubscribe', { legacyToken: tok })).status).toBe(400)
    expect(await (await post('/api/push/unsubscribe', { endpoint: EP.chrome + 'mig', legacyToken: tok })).json()).toEqual({ ok: true, removed: true })
  })

  it('yararsız gövdələr → 400', async () => {
    expect((await post('/api/push/subscribe', { endpoint: 'https://evil.example/x', keys: KEYS })).status).toBe(400)
    expect((await post('/api/push/subscribe', { endpoint: EP.chrome, keys: { p256dh: 'x', auth: 'y' } })).status).toBe(400)
    expect((await post('/api/push/subscribe', { endpoint: EP.chrome, keys: KEYS, prefs: { daily: { hour: 99 } } })).status).toBe(400)
    expect((await post('/api/push/unsubscribe', { endpoint: 'nope' })).status).toBe(400)
    const r = await fetch(srv.url + '/api/push/subscribe', { method: 'POST', headers: H, body: '{bad' })
    expect(r.status).toBe(400)
    const big = await post('/api/push/subscribe', { endpoint: EP.chrome, keys: KEYS, userAgent: 'x'.repeat(20000) })
    expect(big.status).toBe(413)
  })
})

describe('"10 dəq sonra" növbəsi (createSnoozeQueue) və /api/push/snooze', () => {
  it('növbə: vaxtı çatanda çıxır; eyni namaz təkrarlanmır; gündə ≤ 5; yaddaş həddi; abunəlik silinəndə atılır', () => {
    let t = Date.UTC(2026, 11, 20, 10, 0)
    const q = push.createSnoozeQueue({ delayMs: 600e3, max: 3, now: () => t })
    expect(q.add({ endpoint: 'e1', prayer: 'asr', date: '2026-12-20' })).toMatchObject({ ok: true, due: t + 600e3 })
    expect(q.add({ endpoint: 'e1', prayer: 'asr', date: '2026-12-20' })).toMatchObject({ ok: true, already: true })
    expect(q.takeDue(t + 599e3)).toEqual([])
    expect(q.takeDue(t + 600e3)).toEqual([{ endpoint: 'e1', prayer: 'asr', date: '2026-12-20', due: t + 600e3 }])
    expect(q.size).toBe(0)
    for (const p of ['fajr', 'dhuhr', 'maghrib']) expect(q.add({ endpoint: 'e2', prayer: p, date: '2026-12-20' }).ok).toBe(true)
    expect(q.size).toBe(3)
    expect(q.add({ endpoint: 'e3', prayer: 'asr', date: '2026-12-20' })).toEqual({ ok: false, code: 'busy' })
    q.dropEndpoint('e2')
    expect(q.size).toBe(0)
    const q2 = push.createSnoozeQueue({ delayMs: 1, now: () => t })
    for (let i = 0; i < push.SNOOZE_PER_DAY; i++) { expect(q2.add({ endpoint: 'e4', prayer: push.SNOOZE_PRAYERS[i], date: '2026-12-20' }).ok).toBe(true); t += 2; q2.takeDue() }
    expect(q2.add({ endpoint: 'e4', prayer: 'asr', date: '2026-12-21' }).ok).toBe(true)          // başqa gün
    expect(q2.add({ endpoint: 'e4', prayer: 'fajr', date: '2026-12-20' })).toEqual({ ok: false, code: 'daily_limit' })
  })
  it('snoozeDateOk: yalnız dünən / bu gün / sabah (UTC)', () => {
    const t = Date.UTC(2026, 11, 20, 12)
    for (const d of ['2026-12-19', '2026-12-20', '2026-12-21']) expect(push.snoozeDateOk(d, t), d).toBe(true)
    for (const d of ['2026-12-18', '2026-12-22', '2026-13-01', '', null, 5]) expect(push.snoozeDateOk(d, t), String(d)).toBe(false)
  })

  describe('HTTP', () => {
    let srv, store, q
    const ORIGIN = 'https://muslims.cc'
    const H = { 'content-type': 'application/json', 'x-requested-with': 'fetch', origin: ORIGIN }
    const today = new Date().toISOString().slice(0, 10)
    const snooze = (body, headers = H) => fetch(srv.url + '/api/push/snooze', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) })
    beforeAll(async () => {
      store = push.createPushStore(openDb(':memory:'))
      store.upsert({ endpoint: EP.chrome, keys: KEYS, lang: 'ru', loc: null, prefs: { azan: true } })
      q = push.createSnoozeQueue({ delayMs: 600e3 })
      const app = express()
      app.use('/api', push.createPushRouter({ store, publicKey: 'BPUBLICKEY', snooze: q, allowedOrigins: [ORIGIN] }))
      srv = await listen(app)
    })
    afterAll(() => srv.close())

    it('CSRF: X-Requested-With yoxdur və ya yad origin → 403', async () => {
      expect((await snooze({ endpoint: EP.chrome, prayer: 'asr', date: today }, { 'content-type': 'application/json' })).status).toBe(403)
      expect((await snooze({ endpoint: EP.chrome, prayer: 'asr', date: today }, { ...H, origin: 'https://evil.example' })).status).toBe(403)
      expect(q.size).toBe(0)
    })
    it('validasiya: gövdə yoxdur / yanlış endpoint / namaz / tarix → 400; naməlum abunəlik → 404', async () => {
      expect((await snooze('')).status).toBe(400)
      expect((await snooze('{bad')).status).toBe(400)
      expect((await (await snooze({ endpoint: 'https://evil.example/x', prayer: 'asr', date: today })).json()).code).toBe('bad_endpoint')
      expect((await (await snooze({ endpoint: EP.chrome, prayer: 'sunrise', date: today })).json()).code).toBe('bad_prayer')
      expect((await (await snooze({ endpoint: EP.chrome, prayer: 'asr', date: '2020-01-01' })).json()).code).toBe('bad_date')
      expect((await snooze({ endpoint: EP.firefox, prayer: 'asr', date: today })).status).toBe(404)
      expect(q.size).toBe(0)
    })
    it('düzgün sorğu → 202, növbədə; abunəlikdən çıxanda növbədən atılır', async () => {
      const r = await snooze({ endpoint: EP.chrome, prayer: 'asr', date: today })
      expect(r.status).toBe(202)
      expect((await r.json()).at).toMatch(/^\d{4}-\d{2}-\d{2}T/)
      expect(q.size).toBe(1)
      await fetch(srv.url + '/api/push/unsubscribe', { method: 'POST', headers: H, body: JSON.stringify({ endpoint: EP.chrome }) })
      expect(q.size).toBe(0)
    })
  })

  it('sw.js: azan push-unda düymələr yalnız dəstəklənəndə (feature-detect), "snooze" serverə gedir', () => {
    const src = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8')
    expect(src).toMatch(/function canActions\(\)/)
    expect(src).toMatch(/'actions' in Notification\.prototype/)
    expect(src).toMatch(/action: 'snooze'/)
    expect(src).toMatch(/fetch\('\/api\/push\/snooze'/)
    expect(src).toMatch(/'X-Requested-With': 'fetch'/)
    // payload: azan data-sı parsePush-dan keçir
    const msg = { notification: { title: 'Asr', body: 'x' }, data: { ...checkin.azanActionData('az', 'asr', '2026-12-20'), url: '/prayer' }, webpush: { notification: { tag: 'azan-asr' }, link: '/prayer' } }
    const m = parsePush(pushEvent(push.toWebPush(msg).payload))
    expect(m.tag).toBe('azan-asr')
    expect(m.data).toMatchObject({ kind: 'azan', prayer: 'asr', date: '2026-12-20', actSnooze: checkin.AZAN_ACTIONS.az.snooze })
  })
})
