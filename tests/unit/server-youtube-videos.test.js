// Server: yüklənmiş YouTube videolarının qeydi, /api/videos/map, gizlətmə və gündəlik statistika (server/youtube-videos.js).
// Şəbəkə yoxdur: fetch saxtadır, baza müvəqqətidir.
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require, express, listen } from './server-helpers.js'
import { pickVideos, videoJsonLd } from '../../src/utils/siteVideos.js'

const { openDb } = require('../../server/db.js')
const FILMS = require('../../server/films.js')
const V = require('../../server/youtube-videos.js')
const yt = require('../../server/youtube.js')

const UP = 'https://www.googleapis.com/auth/youtube.upload', FSSL = 'https://www.googleapis.com/auth/youtube.force-ssl'
const ENV = { YOUTUBE_ENABLED: '1', YOUTUBE_CLIENT_ID: '1234567890-abc123.apps.googleusercontent.com', YOUTUBE_CLIENT_SECRET: 'GOCSPX' + '-test-secret-0123456789', SOCIAL_DAILY_FILMS: '1' }
const BADR = { id: 's-l3-123', ref: '3:123', title: 'The Day of Badr', verse: 'V.', tafsir: 'T.', tafsirRef: 'Tafsir Ibn Kathir (Abridged), 3:123-126', link: '/en/quran/3', audio: 'alafasy' }
const RUM = { id: 'q30-50', ref: '30:50', title: 'Surah Ar-Room', verse: 'V.', tafsir: 'T.', tafsirRef: 'Tafsir Ibn Kathir (Abridged), 30:50', link: '/en/quran/30', audio: 'alafasy' }
const BADR_OLD = 'The Day of Badr — Quran 3:123', BADR_NEW = 'The Day of Badr | Quran 3:123 | Animated Seerah Map'
const DAY = '2027-01-02', H = 3600e3
const at = (day, hhmm) => Date.parse(`${day}T${hhmm}:30+04:00`)
const res = (status, body, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: new Headers(headers), json: async () => { if (body === undefined) throw new Error('empty'); return body } })
const item = (id, title, over = {}) => ({ id, snippet: { title, ...over.snippet }, status: { privacyStatus: 'public', embeddable: true, uploadStatus: 'processed', ...over.status }, contentDetails: over.contentDetails || {}, statistics: over.statistics || { viewCount: '10', likeCount: '2', commentCount: '1' } })

let dir = null, dbs = []
afterEach(() => { for (const d of dbs) { try { d.close() } catch { /* */ } } dbs = []; if (dir) fs.rmSync(dir, { recursive: true, force: true }); dir = null })

/** world: { scope, videos: Map(id → resurs), list?: () => cavab, clock, films } */
function mk(world) {
  dir = dir || fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-ytv-'))
  const db = openDb(path.join(dir, 'test.db')); dbs.push(db)
  const lists = []
  const fetchImpl = async (url, o = {}) => {
    const u = String(url)
    if (u === 'https://oauth2.googleapis.com/token') return res(200, { access_token: 'ya29.access', expires_in: 1e6, scope: world.scope || `${UP} ${FSSL}`, refresh_token: '1//refresh' })
    if (u.startsWith('https://www.googleapis.com/youtube/v3/videos?') && o.method === 'GET') {
      const ids = new URL(u).searchParams.get('id').split(',')
      lists.push({ url: u, ids })
      return world.list ? world.list() : res(200, { items: ids.map((id) => world.videos.get(id)).filter(Boolean) })
    }
    if (u.startsWith('https://www.googleapis.com/upload/youtube/v3/videos?') && o.method === 'POST') return res(200, undefined, { location: 'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=x' })
    if (o.method === 'PUT') return res(201, { id: 'ShortVid001', status: { privacyStatus: world.privacy || 'public' } })
    return res(200, { items: [], id: 'PLabcdefghij12' })
  }
  const filmInfo = (day, id) => {
    try { return { kind: 'film', id, file: `${day}-film-${id}.mp4`, size: 5000, durationMs: 50000, meta: FILMS.parseFilmMeta(fs.readFileSync(path.join(dir, `${day}-film-${id}.json`), 'utf8')) } } catch { return null }
  }
  const m = yt.createYouTube({
    db, env: ENV, fetchImpl, now: world.clock, sleep: async () => {}, log: { log() {}, warn() {}, error() {} },
    media: { cardDir: dir, filmsOnly: true, mediaInfo: () => null, captionFor: async () => ({ caption: 'x' }), filmForDay: () => world.films || [{ id: BADR.id, ref: BADR.ref }], filmInfo, captionForFilm: () => ({ caption: 'x' }) },
  })
  return { m, db: db.raw || db, lists }
}
async function connect(m) {
  const { url, nonce } = m._oauth.connectUrl('a1')
  await m._oauth.handleCallback({ code: 'auth-code-1', state: new URL(url).searchParams.get('state'), error: '', cookieNonce: nonce })
  m.setAuto({ on: true, privacy: 'public' })
}
const sidecar = (day, meta) => { fs.writeFileSync(path.join(dir, `${day}-film-${meta.id}.mp4`), Buffer.alloc(5000, 1)); fs.writeFileSync(path.join(dir, `${day}-film-${meta.id}.json`), JSON.stringify(meta)) }
/** Bu moduldan əvvəl yüklənmiş video: yalnız social_posts sətri */
function published(m, day, slot, ref, t, privacy = 'public') {
  m._store.post.claim.run(day, slot, 'film', privacy, t, t)
  m._store.post.finish.run('published', ref, privacy, null, null, t, m._store.post.get.get(day, slot).id)
}
async function getMap(m) {
  const app = express(); app.use('/api', m.router)
  const srv = await listen(app)
  try { const r = await fetch(`${srv.url}/api/videos/map`); return { status: r.status, cache: r.headers.get('cache-control'), body: await r.json() } } finally { await srv.close() }
}
const ids = (r) => r.body.videos.map((v) => v.id)

describe('yükləmə anında yazılır', () => {
  it('film, surə, ayə, hadisə saxlanır; növbə sonradan dəyişsə də xəritə dəyişmir; yalnız açıq sahələr çıxır', async () => {
    const w = { clock: () => at(DAY, '09:30'), videos: new Map() }
    const { m, db } = mk(w)
    await connect(m); sidecar(DAY, BADR)
    expect(await m.tick()).toBe(1)
    w.films = [{ id: RUM.id, ref: RUM.ref }]                               // rotasiya dəyişdi
    fs.rmSync(path.join(dir, `${DAY}-film-${BADR.id}.json`))
    const r = await getMap(m)
    expect(r.status).toBe(200)
    expect(r.cache).toBe('public, max-age=600')
    expect(r.body).toEqual({ videos: [{ id: 'ShortVid001', kind: 'short', title: BADR_NEW, day: DAY, surah: 3, ayahFrom: 123, ayahTo: 123, eventId: 'badr' }] })
    expect(db.prepare('SELECT film_id, film_type, slot FROM youtube_videos').get()).toEqual({ film_id: 's-l3-123', film_type: 'map', slot: 'film-0' })
  })
  it('public olmayan yükləmə çıxmır; sönülü inteqrasiyada boş siyahı (404 yox)', async () => {
    const { m } = mk({ clock: () => at(DAY, '09:30'), videos: new Map(), privacy: 'unlisted' })
    await connect(m); sidecar(DAY, BADR)
    expect(await m.tick()).toBe(1)
    expect((await getMap(m)).body).toEqual({ videos: [] })
    const db = openDb(path.join(dir, 'off.db')); dbs.push(db)
    const off = yt.createYouTube({ db, env: {}, media: {}, log: { log() {}, warn() {}, error() {} } })
    expect(await getMap(off)).toMatchObject({ status: 200, body: { videos: [] } })
    expect(await off.syncVideos()).toBe(0)
  })
  it('qeyd yazıla bilməsə də yükləmə uğurludur', async () => {
    const { m, db } = mk({ clock: () => at(DAY, '09:30'), videos: new Map() })
    await connect(m); sidecar(DAY, BADR)
    db.exec('DROP TABLE youtube_videos')
    expect(await m.tick()).toBe(1)
    expect(m._store.post.get.get(DAY, 'film-0').status).toBe('published')
  })
})

describe('gündəlik yoxlama', () => {
  it('köhnə videolar yan-fayl + başlıqla tapılır; başlığı uyğun gəlməyən və ya yan-faylı olmayan göstərilmir', async () => {
    const t = at(DAY, '22:00')
    const w = { clock: () => t, videos: new Map([item('OldBadr0001', BADR_OLD), item('OldOwner001', 'My own title'), item('OldNoFile01', BADR_OLD)].map((x) => [x.id, x])) }
    const { m, db, lists } = mk(w)
    await connect(m)
    published(m, '2027-01-01', 'film-0', 'OldBadr0001', t); published(m, '2027-01-01', 'film-1', 'OldOwner001', t); published(m, '2026-12-30', 'film-0', 'OldNoFile01', t)
    sidecar('2027-01-01', BADR); sidecar('2027-01-01', RUM)
    expect(await m.syncVideos()).toBe(3)
    expect(lists).toHaveLength(1)
    expect(new URL(lists[0].url).searchParams.get('part')).toBe('snippet,status,contentDetails,statistics')
    expect(ids(await getMap(m))).toEqual(['OldBadr0001'])
    expect(db.prepare('SELECT COUNT(*) AS n FROM youtube_video_stats').get().n).toBe(3)       // statistikaya hamısı düşür
    expect(await m.syncVideos()).toBe(0)                                                        // gündə bir dəfə
    expect(lists).toHaveLength(1)
  })
  it('bloklanmış, gizli, yerləşdirilə bilməyən, silinmiş və EXCLUDED videolar çıxarılır; yenidən açılan qayıdır', async () => {
    let t = at('2027-01-20', '22:00')
    const bad = {
      BlockedWld1: { contentDetails: { regionRestriction: { allowed: [] } } }, BlockedSom1: { contentDetails: { regionRestriction: { blocked: ['DE'] } } },
      PrivateVid1: { status: { privacyStatus: 'private' } }, NoEmbedVid1: { status: { embeddable: false } }, RejectedVd1: { status: { uploadStatus: 'rejected' } }, '-8w4BljmQys': {},
    }
    const w = { clock: () => t, videos: new Map(Object.entries(bad).map(([id, o]) => [id, item(id, BADR_OLD, o)])) }
    const { m } = mk(w)
    await connect(m)
    const all = [...Object.keys(bad), 'DeletedVid1', 'GoodVideo01']
    w.videos.set('GoodVideo01', item('GoodVideo01', BADR_OLD))
    all.forEach((id, i) => { const day = `2027-01-${19 - i}`; published(m, day, 'film-0', id, t - i * 1000); sidecar(day, BADR) })
    await m.syncVideos()
    expect(ids(await getMap(m))).toEqual(['GoodVideo01'])
    expect((await m.status()).videoStats).toMatchObject({ available: true, tracked: 8, hidden: 6 })
    w.videos.set('PrivateVid1', item('PrivateVid1', BADR_NEW))
    t += 24 * H
    await m.syncVideos()
    expect(ids(await getMap(m))).toEqual(['PrivateVid1'])                                       // daha yenidir
  })
  it('hər surə / hadisə üzrə ən yenisi; qısa və uzun ayrıca', async () => {
    const { m, db } = mk({ clock: () => at(DAY, '22:00'), videos: new Map() })
    const add = db.prepare('INSERT INTO youtube_videos (video_id, day, slot, kind, film_id, surah, ayah_from, ayah_to, event_id, title, privacy, published_at) VALUES (?, ?, ?, ?, ?, 3, 1, 1, ?, ?, ?, 1)')
    add.run('AAAAAAAAAA1', '2027-01-01', 'film-0', 'short', 'x', 'badr', 'T', 'public')
    add.run('AAAAAAAAAA2', '2027-01-02', 'film-0', 'short', 'x', 'badr', 'T', 'public')
    add.run('AAAAAAAAAA3', '2026-12-30', 'film-0', 'short', 'x', 'uhud', 'T', 'public')
    add.run('AAAAAAAAAA4', '2026-12-29', 'long', 'long', 'x', 'badr', 'T', 'public')
    const list = (await getMap(m)).body.videos
    expect(list.map((v) => v.id)).toEqual(['AAAAAAAAAA2', 'AAAAAAAAAA3', 'AAAAAAAAAA4'])
    expect(pickVideos(list, { eventId: 'badr' }).map((v) => v.id)).toEqual(['AAAAAAAAAA2', 'AAAAAAAAAA4'])
    expect(pickVideos(list, { eventId: 'uhud' }).map((v) => v.id)).toEqual(['AAAAAAAAAA3'])
    expect(pickVideos(list, { surah: 3 })).toHaveLength(2)
    expect(pickVideos(list, { surah: 4 })).toEqual([])
    expect(pickVideos(list, {})).toEqual([])
  })
  it('icazə yoxdursa sorğu getmir və "available: false"; 401 / 403 / boş cavab yükləməni bloklamır, bir saatdan sonra təkrar', async () => {
    const a = mk({ clock: () => at(DAY, '22:00'), scope: UP, videos: new Map() })
    await connect(a.m); published(a.m, DAY, 'film-0', 'GoodVideo01', at(DAY, '10:00'))
    expect(await a.m.syncVideos()).toBe(0)
    expect(a.lists).toHaveLength(0)
    expect((await a.m.status()).videoStats.available).toBe(false)
    dbs.pop().close(); fs.rmSync(dir, { recursive: true, force: true }); dir = null

    let t = at(DAY, '22:00')
    const w = { clock: () => t, videos: new Map([['GoodVideo01', item('GoodVideo01', BADR_OLD)], ['GoodVideo02', item('GoodVideo02', BADR_OLD)]]) }
    const { m, lists } = mk(w)
    await connect(m); sidecar(DAY, BADR)
    published(m, DAY, 'film-0', 'GoodVideo01', t); published(m, DAY, 'film-1', 'GoodVideo02', t)
    const fails = [[() => res(401, { error: { errors: [{ reason: 'authError' }] } }), 'http_401'], [() => res(403, { error: { errors: [{ reason: 'quotaExceeded' }] } }), 'quotaExceeded'], [() => res(200, { items: [] }), 'empty_response'], [() => { throw new Error('net') }, 'network']]
    for (const [fn, code] of fails) {
      w.list = fn
      const n = lists.length
      expect(await m.syncVideos()).toBe(0)
      expect(await m.syncVideos()).toBe(0)                                                       // eyni saatda təkrar yoxdur
      expect(lists.length).toBe(n + 1)
      const s = await m.status()
      expect(s.videoStats.lastError).toBe(code)
      expect(s.authError).toBe(null)
      expect(s.auto).toBeTruthy()
      t += H
    }
    w.list = null
    expect(await m.syncVideos()).toBe(2)
    expect((await m.status()).videoStats.lastError).toBe(null)
  })
})

describe('statistika', () => {
  it('viewsAtAge: 7 günlük yaşa xətti hesab; bir tərəf yoxdursa və ya kəsik uzaqdırsa null', () => {
    const D = 24 * H
    expect(V.viewsAtAge([{ at: 6.5 * D, views: 100 }, { at: 7.5 * D, views: 200 }], 0, 7 * D)).toBe(150)
    expect(V.viewsAtAge([{ at: 7 * D, views: 90 }], 0, 7 * D)).toBe(90)
    expect(V.viewsAtAge([{ at: 6.5 * D, views: 100 }], 0, 7 * D)).toBe(null)
    expect(V.viewsAtAge([{ at: 4 * D, views: 1 }, { at: 7.5 * D, views: 9 }], 0, 7 * D)).toBe(null)
    expect(V.median([])).toBe(null)
    expect(V.median([5, 1, 3])).toBe(3)
    expect(V.median([1, 2, 3, 10])).toBe(2.5)
  })
  it('gündə bir kəsik, yuva üzrə median və say; 5 videodan az — null; 30 gündən köhnə kəsiklər silinir', async () => {
    let t = at('2027-01-01', '22:00')
    const w = { clock: () => t, videos: new Map() }
    const { m, db } = mk(w)
    await connect(m)
    const pub = (i) => at(`2027-01-0${i}`, '09:30')
    for (let i = 1; i <= 5; i++) { published(m, `2027-01-0${i}`, 'film-0', `VideoNo000${i}`, pub(i)); if (i < 5) published(m, `2027-01-0${i}`, 'film-1', `VideoSec00${i}`, pub(i)) }
    for (let d = 0; d < 13; d++) {
      for (let i = 1; i <= 5; i++) for (const p of ['VideoNo000', 'VideoSec00']) {
        const age = Math.max(0, (t - pub(i)) / (24 * H))
        w.videos.set(`${p}${i}`, item(`${p}${i}`, 'x', { statistics: { viewCount: String(Math.round(age * 10 * i)) } }))
      }
      expect(await m.syncVideos()).toBe(9)
      t += 24 * H
    }
    const s = (await m.status()).videoStats
    expect(s).toMatchObject({ available: true, ageDays: 7, minSamples: 5 })
    const slot = (k) => s.slots.find((x) => x.slot === k)
    expect(slot('film-0').n).toBe(5)
    expect(Math.abs(slot('film-0').medianViews - 210)).toBeLessThanOrEqual(1)                   // i = 3 → 7 × 30
    expect(slot('film-1')).toMatchObject({ n: 4, medianViews: null })
    expect(slot('film-2')).toMatchObject({ n: 0, medianViews: null, time: '19:30' })
    expect(db.prepare('SELECT likes FROM youtube_video_stats LIMIT 1').get().likes).toBe(null)   // gizli sayğac 0 deyil
    const n = () => db.prepare('SELECT COUNT(*) AS n FROM youtube_video_stats').get().n
    expect(n()).toBe(13 * 9)
    t += 40 * 24 * H
    m.purge()
    expect(n()).toBe(0)
  })
})

describe('VideoObject', () => {
  const urls = { thumbnail: 'https://i.ytimg.com/vi/GoodVideo01/hqdefault.jpg', embed: 'https://www.youtube-nocookie.com/embed/GoodVideo01' }
  it('yalnız məcburi sahələr məlum olanda', () => {
    expect(videoJsonLd({ id: 'GoodVideo01', title: 'T', day: DAY }, urls)).toEqual({ '@context': 'https://schema.org', '@type': 'VideoObject', name: 'T', thumbnailUrl: urls.thumbnail, uploadDate: DAY, embedUrl: urls.embed, inLanguage: 'en' })
    expect(videoJsonLd({ id: 'GoodVideo01', title: 'T', day: null }, urls)).toBe(null)
    expect(videoJsonLd({ id: 'GoodVideo01', title: '', day: DAY }, urls)).toBe(null)
  })
})
