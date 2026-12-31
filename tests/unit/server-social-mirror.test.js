// Güzgü (server/socialMirror.js): Telegram kanalı, Facebook səhifəsi, Threads — açar yoxdursa sönülü, iki proses bir dəfə göndərir,
// təkrar / qeyri-müəyyən nəticə / icazə xətası, caption hədləri, Threads konteyneri və token yenilənməsi, tokenin gizliliyi.
// Şəbəkə yoxdur: fetch saxtadır.
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require, express, listen } from './server-helpers.js'

const { openDb } = require('../../server/db.js')
const M = require('../../server/socialMirror.js')

const TG = { TELEGRAM_BOT_TOKEN: '123456789:AAAbbbCCCdddEEEfffGGGhhhIIIjjjKKK', TELEGRAM_CHANNEL: '@muslims_test' }
const FB = { FB_PAGE_ID: '100200300400', FB_PAGE_TOKEN: 'EAABfbtoken0123456789abcdefABCDEF' }
const TH = { THREADS_USER_ID: '17800000000001', THREADS_TOKEN: 'THAAthreadstoken0123456789abcdef' }
const SECRETS = [TG.TELEGRAM_BOT_TOKEN, FB.FB_PAGE_TOKEN, TH.THREADS_TOKEN]
const T0 = Date.parse('2027-01-10T04:00:00Z')
const MIN = 60e3
const DAY = '2027-01-10'

let dir, dbs = [], srv = null
afterEach(async () => {
  if (srv) await srv.close()
  srv = null
  for (const d of dbs) { try { d.close() } catch { /* */ } }
  dbs = []
  if (dir) fs.rmSync(dir, { recursive: true, force: true })
  dir = null
})
function setup() {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-mirror-'))
  const file = path.join(dir, 'test.db')
  const open = () => { const d = openDb(file); dbs.push(d); return d }
  for (const n of [`${DAY}-0-feed.jpg`, `${DAY}-1-feed.jpg`, `${DAY}-carousel-0.jpg`, `${DAY}-carousel-1.jpg`, `${DAY}-reel.mp4`]) fs.writeFileSync(path.join(dir, n), 'BYTES')
  return { db: open(), open }
}
const image = (o = {}) => ({ day: DAY, item: 'ayah:2:286', type: 'image', files: [`${DAY}-0-feed.jpg`], caption: 'Full caption', short: 'Short', alt: 'ALT', ...o })
const video = (o = {}) => image({ item: 'film:x', type: 'video', files: [`${DAY}-reel.mp4`], ai: true, ...o })
const album = (o = {}) => image({ item: 'carousel:sabr', type: 'album', files: [`${DAY}-carousel-0.jpg`, `${DAY}-carousel-1.jpg`], alts: ['A0', 'A1'], ...o })

/** handler(url, opts, n) → { status, body } və ya Error (atılır) */
function fake(handler) {
  const calls = []
  const fn = async (url, opts = {}) => {
    const u = String(url)
    calls.push({ url: u, method: opts.method, headers: opts.headers || {}, body: opts.body })
    const x = await handler(u, opts, calls.length)
    if (x instanceof Error) throw x
    return { ok: x.status < 300, status: x.status, json: async () => x.body }
  }
  fn.calls = calls
  return fn
}
const ok = (body) => ({ status: 200, body })
const tgOk = () => ok({ ok: true, result: { message_id: 77 } })
const logger = () => {
  const lines = [], push = (...a) => lines.push(a.map(String).join(' '))
  return { lines, log: push, warn: push, error: push }
}
const mk = (db, env, fetchImpl, clock = { t: T0 }, log = logger()) => {
  const m = M.createSocialMirror({ db, cardDir: dir, env, fetchImpl, now: () => clock.t, log })
  return { m, log, clock }
}
const rowsOf = (db) => (db.raw || db).prepare('SELECT * FROM social_mirror ORDER BY id').all()
const netErr = (code) => Object.assign(new TypeError(`fetch failed ${TG.TELEGRAM_BOT_TOKEN}`), code ? { cause: { code } } : {})

describe('güzgü — açar və format', () => {
  it('env yoxdursa: tam sönülü — sorğu, sətir, log yoxdur', async () => {
    const { db } = setup()
    const f = fake(() => { throw new Error('no network') })
    const { m, log } = mk(db, { TELEGRAM_BOT_TOKEN: TG.TELEGRAM_BOT_TOKEN, FB_PAGE_ID: FB.FB_PAGE_ID }, f)     // yarımçıq açarlar da sönülüdür
    expect(m.enabled).toBe(false)
    expect(m.enqueue(image())).toBe(0)
    expect(await m.tick()).toBe(0)
    expect(await m.refreshTick()).toBe(false)
    expect([f.calls.length, log.lines.length, rowsOf(db).length]).toEqual([0, 0, 0])
  })
  it('formatı yararsız açar — kanal sönülü, dəyər loga düşmür', () => {
    const { db } = setup()
    const { m, log } = mk(db, { ...TG, TELEGRAM_CHANNEL: 'https://t.me/x', FB_PAGE_ID: '1/..', FB_PAGE_TOKEN: FB.FB_PAGE_TOKEN }, fake(tgOk))
    expect(m.enabled).toBe(false)
    expect(m.status().networks.map((n) => n.reason)).toEqual(['bad_format', 'bad_format', 'missing'])
    expect(log.lines.join()).not.toContain(FB.FB_PAGE_TOKEN)
  })
  it('yararsız fayl adı / tip növbəyə düşmür', () => {
    const { db } = setup()
    const { m } = mk(db, TG, fake(tgOk))
    for (const p of [null, image({ files: ['../api.env'] }), image({ files: [] }), image({ type: 'story' }), image({ day: 'x' })]) expect(m.enqueue(p)).toBe(0)
  })
})

describe('güzgü — bir dəfə və təkrar', () => {
  it('eyni baza üzərində iki proses: post bir dəfə gedir; təkrar enqueue yeni sətir açmır', async () => {
    const { db, open } = setup()
    const f = fake(async () => { await new Promise((r) => setTimeout(r, 20)); return tgOk() })
    const a = mk(db, TG, f), b = mk(open(), TG, f)
    expect(a.m.enqueue(image()) + b.m.enqueue(image())).toBe(1)
    await Promise.all([a.m.tick(), b.m.tick()])
    a.clock.t += 60 * MIN; b.clock.t += 60 * MIN
    await Promise.all([a.m.tick(), b.m.tick()])
    expect(f.calls).toHaveLength(1)
    expect(rowsOf(db)[0]).toMatchObject({ status: 'published', ref: '77' })
  })
  it('429: retry_after gözlənilir, sonra gedir', async () => {
    const { db } = setup()
    const f = fake((u, o, n) => (n === 1 ? { status: 429, body: { ok: false, error_code: 429, parameters: { retry_after: 600 } } } : tgOk()))
    const { m, clock } = mk(db, TG, f)
    m.enqueue(image())
    await m.tick()
    clock.t += 5 * MIN; await m.tick()
    expect(f.calls).toHaveLength(1)
    clock.t += 5 * MIN; expect(await m.tick()).toBe(1)
  })
  it('serverə çatmayan sorğu ≤ 5 cəhd, sonra "failed"; 400 — təkrarsız', async () => {
    const { db } = setup()
    const f = fake(() => netErr('ECONNREFUSED'))
    const { m, clock } = mk(db, TG, f)
    m.enqueue(image())
    for (let i = 0; i < 12; i++) { await m.tick(); clock.t += 31 * MIN }
    expect(f.calls).toHaveLength(M.MAX_ATTEMPTS)
    expect(rowsOf(db)[0]).toMatchObject({ status: 'failed', error: 'network' })
    const g = fake(() => ({ status: 400, body: { ok: false, error_code: 400, description: 'Bad Request: IMAGE_PROCESS_FAILED' } }))
    const n = mk(db, TG, g, clock)
    n.m.enqueue(image({ item: 'dua:1' }))
    await n.m.tick(); clock.t += 60 * MIN; await n.m.tick()
    expect(g.calls).toHaveLength(1)
  })
  it('göndərişdən sonra nəticə bilinmir (qırıldı / 5xx) → "unknown", ikinci göndəriş yoxdur', async () => {
    const { db } = setup()
    for (const [i, bad] of [() => netErr('ECONNRESET'), () => ({ status: 502, body: null })].entries()) {
      const f = fake(bad)
      const { m, clock } = mk(db, TG, f)
      m.enqueue(image({ item: `dua:${i}` }))
      await m.tick(); clock.t += 60 * MIN; await m.tick()
      expect(f.calls).toHaveLength(1)
      expect(rowsOf(db)[i].status).toBe('unknown')
    }
  })
  it('proses göndəriş ortasında ölüb: claimed → təkrar, sending → unknown; 12 saatdan köhnə getmir', async () => {
    const { db } = setup()
    const f = fake(tgOk)
    const { m, clock } = mk(db, TG, f)
    const raw = db.raw || db
    m.enqueue(image()); m.enqueue(image({ item: 'dua:2' })); m.enqueue(image({ item: 'dua:3' }))
    raw.prepare("UPDATE social_mirror SET status = 'claimed' WHERE item = 'ayah:2:286'").run()
    raw.prepare("UPDATE social_mirror SET status = 'sending' WHERE item = 'dua:2'").run()
    clock.t += 16 * MIN
    await m.tick()
    expect(rowsOf(db).map((r) => r.status)).toEqual(['published', 'unknown', 'queued'])
    clock.t += 13 * 60 * MIN
    await m.tick()
    expect(rowsOf(db)[2]).toMatchObject({ status: 'failed', error: 'expired' })
    expect(f.calls).toHaveLength(1)
  })
  it('icazə xətası: kanal 1 saat dayanır, loga bir dəfə; digər kanal işləyir', async () => {
    const { db } = setup()
    const f = fake((u) => (u.includes('telegram') ? { status: 403, body: { ok: false, error_code: 403, description: 'Forbidden: bot is not a member of the channel chat' } } : ok({ id: '5', post_id: '100_5' })))
    const { m, log, clock } = mk(db, { ...TG, ...FB }, f)
    m.enqueue(image()); m.enqueue(image({ item: 'dua:2' }))
    await m.tick(); clock.t += MIN; await m.tick()
    expect(f.calls.filter((c) => c.url.includes('telegram'))).toHaveLength(1)
    expect(rowsOf(db).filter((r) => r.network === 'facebook').every((r) => r.status === 'published')).toBe(true)
    expect(m.status().networks[0].paused).toBe(true)
    clock.t += 61 * MIN; await m.tick()
    expect(log.lines.filter((l) => l.includes('icazə xətası'))).toHaveLength(1)
  })
})

describe('güzgü — token gizliliyi', () => {
  it('xəta mətnində token olsa belə loga, bazaya, admin cavabına düşmür; URL-də yalnız Telegram (API belədir)', async () => {
    const { db } = setup()
    const echo = (u) => (u.includes('telegram') ? netErr('ECONNRESET') : { status: 400, body: { error: { code: 100, message: `bad token ${FB.FB_PAGE_TOKEN} ${TH.THREADS_TOKEN}` } } })
    const f = fake(echo)
    const { m, log } = mk(db, { ...TG, ...FB, ...TH }, f)
    m.enqueue(image())
    await m.tick()
    const all = JSON.stringify([log.lines, rowsOf(db), m.status()])
    for (const s of SECRETS) expect(all).not.toContain(s)
    for (const c of f.calls.filter((x) => !x.url.includes('telegram'))) for (const s of SECRETS) expect(c.url + String(c.body)).not.toContain(s)
  })
  it('admin marşrutu: yalnız admin+', async () => {
    const { db } = setup()
    const { m } = mk(db, TG, fake(tgOk))
    const app = express()
    app.use('/api', m.adminRouter({
      requireAdmin: (req, res, next) => { if (!req.headers['x-role']) return res.status(401).json({ error: 'unauthorized' }); req.adminUser = { id: String(req.headers['x-role']), via: 'session' }; next() },
      adminRoleOf: (id) => id,
    }))
    srv = await listen(app)
    const get = async (role) => (await fetch(`${srv.url}/api/admin/social-mirror`, role ? { headers: { 'x-role': role } } : {}))
    expect((await get()).status).toBe(401)
    expect((await get('moderator')).status).toBe(403)
    const r = await get('admin')
    expect(r.status).toBe(200)
    expect((await r.json()).networks[0]).toMatchObject({ id: 'telegram', enabled: true })
  })
})

describe('güzgü — mətn', () => {
  it('həddi aşan caption KƏSİLMİR — qısa variant gedir', async () => {
    const { db } = setup()
    const f = fake(tgOk)
    const { m } = mk(db, TG, f)
    m.enqueue(image({ caption: 'x'.repeat(1025) }))
    m.enqueue(video())
    await m.tick()
    expect(f.calls[0].url.endsWith('/sendPhoto')).toBe(true)
    expect(f.calls[0].body.get('caption')).toBe('Short')
    expect(f.calls[0].body.get('chat_id')).toBe(TG.TELEGRAM_CHANNEL)
    expect(f.calls[0].body.get('photo').size).toBe(5)
    await m.tick()
    expect(f.calls[1].url.endsWith('/sendVideo')).toBe(true)
    expect(f.calls[1].body.get('caption')).toBe('Full caption')
  })
  it('karusel → sendMediaGroup, caption yalnız birincidə', async () => {
    const { db } = setup()
    const f = fake(() => ok({ ok: true, result: [{ message_id: 5 }, { message_id: 6 }] }))
    const { m } = mk(db, TG, f)
    m.enqueue(album())
    expect(await m.tick()).toBe(1)
    expect(JSON.parse(f.calls[0].body.get('media'))).toEqual([{ type: 'photo', media: 'attach://f0', caption: 'Full caption' }, { type: 'photo', media: 'attach://f1' }])
  })
  it('Threads: heşteq sətri çıxır, bir mövzu teqi qalır; 500 hədd; emoji bayt sayılır', () => {
    expect(M.threadsText('Başlıq\n\nMətn\n\n#muslimscc #quran #dua', 's')).toEqual({ text: 'Başlıq\n\nMətn', tag: 'quran' })
    expect(M.threadsText('y'.repeat(501), 'Short\n\n#a').text).toBe('Short')
    expect(M.threadsLength('a🌙')).toBe(5)
    expect(M.fitText('abc', 'line1 long\nb', 2)).toBe('')
  })
})

describe('güzgü — Facebook', () => {
  it('şəkil, karusel, Reel: rəsmi addımlar; token yalnız başlıqda', async () => {
    const { db } = setup()
    let n = 0
    const f = fake((u) => {
      if (u.includes('rupload')) return ok({ success: true })
      if (u.endsWith('/video_reels')) return ok({ video_id: '900', success: true })
      return ok({ id: String(500 + ++n) })
    })
    const { m } = mk(db, FB, f)
    m.enqueue(image()); m.enqueue(album()); m.enqueue(video())
    await m.tick(); await m.tick(); await m.tick()
    expect(rowsOf(db).map((r) => r.status)).toEqual(['published', 'published', 'published'])
    const p = f.calls.map((c) => new URL(c.url).pathname)
    expect(p).toEqual(['/v27.0/100200300400/photos', '/v27.0/100200300400/photos', '/v27.0/100200300400/photos', '/v27.0/100200300400/feed', '/v27.0/100200300400/video_reels', '/video-upload/v27.0/900', '/v27.0/100200300400/video_reels'])
    expect(f.calls[0].body.get('alt_text_custom')).toBe('ALT')
    expect(f.calls[1].body.get('published')).toBe('false')
    const feed = new URLSearchParams(f.calls[3].body)
    expect([feed.get('attached_media[0]'), feed.get('attached_media[1]')]).toEqual(['{"media_fbid":"502"}', '{"media_fbid":"503"}'])
    expect(f.calls[5].headers).toMatchObject({ offset: '0', file_size: '5', Authorization: `OAuth ${FB.FB_PAGE_TOKEN}` })
    expect(new URLSearchParams(f.calls[6].body).get('video_state')).toBe('PUBLISHED')
  })
  it('Reel yüklənməsi alınmır → təkrar (heç nə dərc olunmayıb)', async () => {
    const { db } = setup()
    const f = fake((u) => (u.includes('rupload') ? { status: 500, body: null } : ok({ video_id: '900', success: true })))
    const { m } = mk(db, FB, f)
    m.enqueue(video()); await m.tick()
    expect(rowsOf(db)[0]).toMatchObject({ status: 'retry', error: 'upload_500' })
  })
})

describe('güzgü — Threads', () => {
  const flow = (statuses, publish = () => ok({ id: '8800' })) => {
    const s = [...statuses]
    let c = 0
    return fake((u, o) => {
      const p = new URL(u).pathname
      if (p.endsWith('/threads_publish')) return publish()
      if (p.endsWith('/threads')) return ok({ id: String(3000 + ++c) })
      if (o.method === 'GET') return ok({ status: s.length > 1 ? s.shift() : s[0] })
      return new Error('unexpected ' + u)
    })
  }
  it('konteyner → gözləmə → dərc; gözləmə digər prosesdə də davam edir', async () => {
    const { db, open } = setup()
    const f = flow(['IN_PROGRESS', 'FINISHED'])
    const { m, clock } = mk(db, TH, f)
    m.enqueue(video()); await m.tick(); await m.tick()
    expect(f.calls).toHaveLength(1)
    const b = new URLSearchParams(f.calls[0].body)
    expect(b.get('video_url')).toBe(`https://muslims.cc/api/ig/card/${DAY}-reel.mp4`)
    expect(b.get('is_made_with_ai')).toBe('true')
    const other = mk(open(), TH, f, clock)
    clock.t += 31e3; await other.m.tick()
    clock.t += 61e3; expect(await other.m.tick()).toBe(1)
    expect(rowsOf(db)[0]).toMatchObject({ status: 'published', ref: '8800' })
    expect(f.calls.every((c) => c.headers.Authorization === `Bearer ${TH.THREADS_TOKEN}`)).toBe(true)
  })
  it('dərc sorğusu qırılır → EYNİ konteynerlə təkrar, yeni konteyner yaranmır', async () => {
    const { db } = setup()
    let k = 0
    const f = flow(['FINISHED'], () => (++k === 1 ? netErr('ECONNRESET') : ok({ id: '8800' })))
    const { m, clock } = mk(db, TH, f)
    m.enqueue(image()); await m.tick()
    clock.t += 31e3; await m.tick()
    clock.t += 3 * MIN; expect(await m.tick()).toBe(1)
    expect(f.calls.filter((c) => c.url.endsWith('/threads'))).toHaveLength(1)
    expect(f.calls.filter((c) => c.url.endsWith('/threads_publish')).map((c) => c.body)).toEqual(['creation_id=3001', 'creation_id=3001'])
  })
  it('ERROR → yeni konteyner; karusel uşaqları', async () => {
    const { db } = setup()
    const f = flow(['ERROR', 'FINISHED'])
    const { m, clock } = mk(db, TH, f)
    m.enqueue(album()); await m.tick()
    expect(new URLSearchParams(f.calls[2].body).get('children')).toBe('3001,3002')
    clock.t += 31e3; await m.tick()
    expect(rowsOf(db)[0]).toMatchObject({ status: 'retry', state: null, error: 'container_error' })
  })
  it('token: 2 gündən tez yenilənmir, sonra bir proses yeniləyir; bazada şifrəli; yeni token işlənir', async () => {
    const { db, open } = setup()
    const NEW = 'THAArefreshed0123456789abcdefXYZ'
    const f = fake((u, o) => (u.includes('/refresh_access_token') ? ok({ access_token: NEW, expires_in: 5183944 }) : o.method === 'POST' ? ok({ id: '1' }) : ok({ status: 'FINISHED' })))
    const { m, clock, log } = mk(db, TH, f)
    const other = mk(open(), TH, f, clock)
    expect(await m.refreshTick()).toBe(false)
    clock.t += 49 * 60 * MIN
    expect([await m.refreshTick(), await other.m.refreshTick()]).toEqual([true, false])
    expect(new URL(f.calls[0].url).searchParams.get('grant_type')).toBe('th_refresh_token')
    m.enqueue(image()); await m.tick()
    expect(f.calls.at(-1).headers.Authorization).toBe(`Bearer ${NEW}`)
    expect(m.status().threadsExpiresAt).toBe(clock.t + 5183944e3)
    const raw = db.raw || db
    const dump = JSON.stringify([log.lines, m.status(), raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().filter((t) => /mirror/.test(t.name)).map((t) => raw.prepare(`SELECT * FROM ${t.name}`).all())])
    expect(dump).not.toContain(NEW)
    expect(dump).not.toContain(TH.THREADS_TOKEN)
  })
})
