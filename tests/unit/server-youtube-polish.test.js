// YouTube kanal cilası: uzun filmin kadr şəkli (thumbnails.set), təsvirdə fəsillər (chapters), avtomatik pleylistlər
// (istəyə bağlı youtube scope-u). Heç biri yükləməni uğursuz saymır. Şəbəkə yoxdur: fetch saxtadır, baza müvəqqətidir.
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require } from './server-helpers.js'
import { longChapters } from '../../scripts/film/films.mjs'
import { thumbText, isJpeg } from '../../scripts/film/thumb.mjs'

const { openDb } = require('../../server/db.js')
const L = require('../../server/longfilm-queue.js')
const FILMS = require('../../server/films.js')
const yt = require('../../server/youtube.js')

const UP = 'https://www.googleapis.com/auth/youtube.upload', FULL = 'https://www.googleapis.com/auth/youtube.force-ssl'
const CH = [{ t: 0, label: 'Introduction' }, { t: 12, label: 'Recitation — Quran 3:123-126' }, { t: 40, label: 'Translation' }, { t: 70, label: 'Tafsir Ibn Kathir' }, { t: 150, label: 'Hadith — Sahih al-Bukhari 3957' }]
const META = {
  kind: 'long', type: 'story', id: 'l3-123', title: 'The Day of Badr — Quran 3:123-126',
  items: [{ ref: '3:123-126', verse: 'And already had Allah given you victory at Badr while you were few.', tafsir: 'Badr is an area between Makkah and Al-Madinah.', tafsirRef: 'Tafsir Ibn Kathir (Abridged), 3:121-123' }],
  hadith: 'Narrated Al-Bara: We used to say that the number of the Companions of Badr was 313.', hadithRef: 'Sahih al-Bukhari 3957',
  link: '/en/quran/3', durationS: 218.6, audio: 'alafasy', chapters: CH,
}
const COLMETA = {
  kind: 'long', type: 'collection', id: 'c-rain', title: 'Rain and the Revival of the Earth',
  items: [1, 2, 3].map((i) => ({ ref: `30:${i}`, verse: `Verse ${i}.`, tafsir: `Tafsir ${i}.`, tafsirRef: `Tafsir Ibn Kathir (Abridged), 30:${i}` })),
  hadith: null, hadithRef: null, link: '/en/quran/30', durationS: 340, audio: 'alafasy',
}

describe('fəsillər (chapters)', () => {
  it('parseLongMeta: yaxşı fəsillər qəbul; yararsızlar atılır (meta yenə keçərlidir); fəsilsiz köhnə yan-fayl işləyir', () => {
    expect(FILMS.parseLongMeta(META).chapters).toEqual(CH)
    expect(FILMS.parseLongMeta({ ...META, chapters: undefined }).chapters).toBe(null)
    const bad = [
      CH.map((c, i) => (i ? c : { ...c, t: 3 })),                                   // ilki 0 deyil
      [CH[0], { t: 5, label: 'Too close' }, ...CH.slice(2)],                         // < 10 s
      [CH[0], CH[2], CH[1]],                                                         // azalan
      CH.map((c, i) => (i === 1 ? { ...c, label: 'x'.repeat(61) } : c)),            // > 60 simvol
      CH.map((c, i) => (i === 1 ? { ...c, label: '<b>Recitation</b>' } : c)),        // sadə mətn deyil
      CH.map((c, i) => (i === 1 ? { ...c, label: 'Visit https://evil.example' } : c)),
      [...CH, { t: 215, label: 'Closing' }],                                         // sona < 10 s
      Array.from({ length: 21 }, (_, i) => ({ t: i * 10, label: `Part ${i}` })),     // > 20
      [CH[0], { t: '12', label: 'Recitation' }], 'chapters', [null],
    ]
    for (const b of bad) {
      const m = FILMS.parseLongMeta({ ...META, durationS: 300, ...(Array.isArray(b) && b.length === 6 && b[5].t === 215 ? { durationS: 218.6 } : {}), chapters: b })
      expect(m, JSON.stringify(b).slice(0, 80)).not.toBe(null)
      expect(m.chapters, JSON.stringify(b).slice(0, 80)).toBe(null)
    }
  })
  it('chapterLines: "0:00 Introduction" sətirləri; < 3 fəsil → null', () => {
    expect(FILMS.chapterLines(FILMS.parseLongMeta(META))).toBe('0:00 Introduction\n0:12 Recitation — Quran 3:123-126\n0:40 Translation\n1:10 Tafsir Ibn Kathir\n2:30 Hadith — Sahih al-Bukhari 3957')
    expect(FILMS.chapterLines({ chapters: CH.slice(0, 2) })).toBe(null)
    expect(FILMS.chapterLines({ chapters: null })).toBe(null)
    expect(FILMS.chapterLines({ chapters: [{ t: 0, label: 'A' }, { t: 600, label: 'B' }, { t: 3725, label: 'C' }] })).toBe('0:00 A\n10:00 B\n1:02:05 C')
  })
  it('render planından: hekayə — Recitation / Translation / Tafsir / Hadith; kolleksiya — hər element; YouTube qaydaları', () => {
    const story = {
      type: 'story', items: [{ ref: 'Quran 3:123-126', cardsT: [{ from: 41.2 }] }], hadith: { ref: 'Sahih al-Bukhari 3957' },
      sections: [{ name: 'verse', from: 4.4 }, { name: 'hadith', from: 160.3 }],
      time: { total: 205.6, outro: 200.6, items: [{ from: 4.2, audio: 4.7, narr: 75.5 }] },
    }
    const c = longChapters(story)
    expect(c).toEqual([{ t: 0, label: 'Recitation — Quran 3:123-126' }, { t: 41, label: 'Translation' }, { t: 75, label: 'Tafsir Ibn Kathir' }, { t: 160, label: 'Hadith — Sahih al-Bukhari 3957' }])
    const col = { type: 'collection', items: ['30:1', '30:2', '30:3', '30:4'].map((r) => ({ ref: `Quran ${r}` })), hadith: null, sections: [], time: { total: 300, outro: 295, items: [4.2, 70, 140, 215].map((from) => ({ from })) } }
    expect(longChapters(col)).toEqual([{ t: 0, label: 'Quran 30:1' }, { t: 70, label: 'Quran 30:2' }, { t: 140, label: 'Quran 30:3' }, { t: 215, label: 'Quran 30:4' }])
    // ikisi də server yoxlamasından keçir
    for (const [m, ch] of [[META, c], [COLMETA, longChapters(col)]]) expect(FILMS.parseLongMeta({ ...m, durationS: 300, chapters: ch }).chapters).toEqual(ch)
    expect(longChapters({ ...col, items: col.items.slice(0, 1), time: { ...col.time, items: col.time.items.slice(0, 1) } })).toBe(null)   // < 3 → yoxdur
  })
})

describe('kadr şəkli şablonu (thumb.mjs)', () => {
  it('başlıq " — Quran s:a" hissəsindən ayrılır; kolleksiyada istinadlar; JPEG sehri', () => {
    expect(thumbText(FILMS.parseLongMeta(META))).toEqual({ kicker: 'Seerah & Islamic History', title: 'The Day of Badr', sub: 'Quran 3:123-126' })
    expect(thumbText(FILMS.parseLongMeta(COLMETA))).toEqual({ kicker: 'Quran Themes', title: 'Rain and the Revival of the Earth', sub: 'Quran 30:1 · 30:2 · 30:3' })
    expect(thumbText({ ...COLMETA, items: [1, 2, 3, 4, 5].map((i) => ({ ref: `2:${i}` })) }).sub).toBe('Quran 2:1 · 2:2 · 2:3 · 2:4 · …')
    expect(thumbText({ ...META, title: 'Musa — and the Sea' }).title).toBe('Musa — and the Sea')
    expect(isJpeg(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(true)
    expect(isJpeg(Buffer.from('GIF89a'))).toBe(false)
    for (const e of L.ALL) expect(thumbText({ title: e.title, type: e.kind, items: [] }).title.length, e.id).toBeGreaterThan(3)
  })
})

// ── Server: yükləmədən sonrakı addımlar ──
const YENV = { YOUTUBE_ENABLED: '1', YOUTUBE_CLIENT_ID: '1234567890-abc123.apps.googleusercontent.com', YOUTUBE_CLIENT_SECRET: 'GOCSPX' + '-test-secret-0123456789', SOCIAL_DAILY_LONGFILM: '1' }
const silent = () => { const a = []; const f = (...x) => a.push(x.join(' ')); return { all: a, log: f, warn: f, error: f } }
const res = (status, body, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: new Headers(headers), json: async () => { if (body === undefined) throw new Error('empty'); return body } })
const SESSION = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=xa1'
const err = (status, reason) => res(status, { error: { code: status, errors: [{ reason }] } })
/** Saxta Google: token (scope seçilir), videos.insert, thumbnails.set, playlists.list/insert, playlistItems.insert */
function google({ scope = `${UP} ${FULL}`, thumb = () => res(200, { items: [] }), lists = [], item = () => res(200, { id: 'PLI1' }) } = {}) {
  const calls = []
  let pl = 0
  const fn = async (url, o = {}) => {
    const u = String(url)
    if (u === 'https://oauth2.googleapis.com/token') return res(200, { access_token: 'ya29.access', expires_in: 3599, scope, refresh_token: '1//refresh' })
    if (u.startsWith('https://www.googleapis.com/upload/youtube/v3/thumbnails/set')) { calls.push({ t: 'thumb', url: u, headers: o.headers, size: o.body.length }); return thumb() }
    if (u.startsWith('https://www.googleapis.com/youtube/v3/playlists?') && o.method === 'GET') { calls.push({ t: 'plist' }); return res(200, { items: lists }) }
    if (u.startsWith('https://www.googleapis.com/youtube/v3/playlists?')) { const j = JSON.parse(o.body); calls.push({ t: 'pins', json: j }); return res(200, { id: `PLmade${String(++pl).padStart(6, '0')}` }) }
    if (u.startsWith('https://www.googleapis.com/youtube/v3/playlistItems?')) { const j = JSON.parse(o.body); calls.push({ t: 'item', json: j }); return item(j) }
    if (u.startsWith('https://www.googleapis.com/upload/youtube/v3/videos?') && o.method === 'POST') { calls.push({ t: 'init', json: JSON.parse(o.body) }); return res(200, undefined, { location: SESSION }) }
    calls.push({ t: 'put' })
    return res(201, { id: 'LongVid0001', snippet: { channelTitle: 'muslims.cc', channelId: 'UCchannel0000000000001' }, status: { privacyStatus: 'public' } })
  }
  fn.of = (t) => calls.filter((c) => c.t === t)
  return fn
}
let dir = null, dbs = []
afterEach(() => { for (const d of dbs) { try { d.close() } catch { /* */ } } dbs = []; if (dir) fs.rmSync(dir, { recursive: true, force: true }); dir = null })
const at = (day, hhmm) => Date.parse(`${day}T${hhmm}:30+04:00`)
const DAY = '2027-01-02'
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(4096, 7)])
function putLong(day, { thumb = true } = {}) {
  const e = L.forDay(day), base = e.kind === 'story' ? META : COLMETA
  const meta = e.kind === 'surah' ? { id: e.id, kind: 'long', type: 'surah', quran: true, full: true, title: e.title.slice(0, 100), link: e.link, audio: 'alafasy', items: [{ ref: e.ref || `${e.items[0].s}:1-9`, verse: 'x' }], durationS: 300 }
    : { ...base, id: e.id, title: e.title.slice(0, 100) }
  const mp4 = Buffer.alloc(20000, 1); mp4.writeUInt32BE(16, 0); mp4.write('ftypisom', 4, 'latin1')
  fs.writeFileSync(path.join(dir, `${day}-long-${e.id}.mp4`), mp4)
  fs.writeFileSync(path.join(dir, `${day}-long-${e.id}.json`), JSON.stringify(meta))
  if (thumb) fs.writeFileSync(path.join(dir, `${day}-long-${e.id}.jpg`), JPG)
  return e
}
function mk({ env = YENV, clock = () => at(DAY, '20:00'), fetchImpl = google(), log = silent(), media = {} } = {}) {
  if (!dir) dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-ytp-'))
  const db = openDb(path.join(dir, 'test.db')); dbs.push(db)
  return yt.createYouTube({ db, media: { cardDir: dir, filmsOnly: true, mediaInfo: () => null, captionFor: async () => ({ caption: 'x' }), ...media }, env, fetchImpl, now: clock, sleep: async () => {}, log })
}
async function connect(m) {
  const { url, nonce } = m._oauth.connectUrl('a1')
  return m._oauth.handleCallback({ code: 'auth-code-1', state: new URL(url).searchParams.get('state'), error: '', cookieNonce: nonce })
}

describe('youtube — kadr şəkli', () => {
  it('uzun yükləmədən sonra thumbnails.set (image/jpeg, videoId); təsvirdə fəsillər', async () => {
    const f = google()
    const m = mk({ fetchImpl: f })
    await connect(m); m.setAuto({ on: true, privacy: 'public' })
    const e = putLong(DAY)
    expect(await m.tick()).toBe(1)
    const th = f.of('thumb')
    expect(th).toHaveLength(1)
    expect(th[0].url).toBe('https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=LongVid0001')
    expect(th[0].headers['Content-Type']).toBe('image/jpeg')
    expect(th[0].size).toBe(JPG.length)
    const s = await m.status()
    expect(s.thumbs.lastError).toBe(null)
    const desc = f.of('init')[0].json.snippet.description
    if (e.kind === 'story') {
      expect(desc).toContain('0:00 Introduction\n0:12 Recitation — Quran 3:123-126')
      expect(desc.indexOf('0:00 Introduction')).toBeLessThan(desc.indexOf('(Saheeh International)'))
    } else expect(desc).not.toMatch(/^0:00 /m)
    expect(Buffer.byteLength(desc)).toBeLessThanOrEqual(5000)
  })
  it('403 (kanal təsdiqlənməyib) yükləməni uğursuz saymır; gündə bir log; statusda lastError', async () => {
    const log = silent(), f = google({ thumb: () => err(403, 'forbidden') })
    const m = mk({ fetchImpl: f, log })
    await connect(m); m.setAuto({ on: true, privacy: 'public' }); putLong(DAY)
    expect(await m.tick()).toBe(1)
    const s = await m.status()
    expect(s.long.post).toMatchObject({ status: 'published' })
    expect(s.thumbs.lastError).toBe('forbidden')
    expect(s.authError).toBe(null)
    expect(log.all.filter((x) => /kadr şəkli/.test(x))).toHaveLength(1)
  })
  it('şəkil yoxdursa thumbnails.set çağırılmır; Shorts-da heç vaxt', async () => {
    const f = google()
    const m = mk({ fetchImpl: f })
    await connect(m); m.setAuto({ on: true, privacy: 'public' }); putLong(DAY, { thumb: false })
    expect(await m.tick()).toBe(1)
    expect(f.of('thumb')).toHaveLength(0)
  })
  it('uzun mətnlə: fəsillər qalır, sığmayan sözbəsöz mətn bütöv çıxarılır (kəsilmir), təsvir ≤ 5000 bayt', async () => {
    const f = google()
    const m = mk({ fetchImpl: f })
    await connect(m); m.setAuto({ on: true, privacy: 'public' })
    const e = L.forDay(DAY)
    const big = e.kind === 'story'
      ? { ...META, id: e.id, title: e.title, hadith: 'x '.repeat(1400).trim(), items: [{ ...META.items[0], tafsir: 'y '.repeat(1900).trim() }] }
      : { ...COLMETA, id: e.id, title: e.title, items: COLMETA.items.map((it) => ({ ...it, tafsir: 'y '.repeat(900).trim() })), chapters: [{ t: 0, label: 'Quran 30:1' }, { t: 60, label: 'Quran 30:2' }, { t: 120, label: 'Quran 30:3' }] }
    const mp4 = Buffer.alloc(20000, 1); mp4.writeUInt32BE(16, 0); mp4.write('ftypisom', 4, 'latin1')
    fs.writeFileSync(path.join(dir, `${DAY}-long-${e.id}.mp4`), mp4)
    fs.writeFileSync(path.join(dir, `${DAY}-long-${e.id}.json`), JSON.stringify(big))
    expect(await m.tick()).toBe(1)
    const desc = f.of('init')[0].json.snippet.description
    expect(Buffer.byteLength(desc)).toBeLessThanOrEqual(5000)
    expect(desc).toMatch(/^0:00 /m)
    expect(desc).not.toContain('x x x')                        // hədis mətni bütöv çıxarıldı (istinad qalır)
    expect(desc).not.toMatch(/y…|x…/)
  })
})

describe('youtube — pleylistlər', () => {
  it('youtube scope-u ilə: pleylistlər bir dəfə yaradılır (public, ingiliscə), uzun hekayə / kolleksiya düzgün pleylistə düşür', async () => {
    const f = google()
    const m = mk({ fetchImpl: f })
    expect(await connect(m)).toBe('connected')
    m.setAuto({ on: true, privacy: 'public' })
    const e = putLong(DAY)
    expect(await m.tick()).toBe(1)
    const pins = f.of('pins')
    expect(pins.map((p) => p.json.snippet.title).sort()).toEqual(['Daily Ayah Shorts', 'Full Surahs with English Translation', 'Quran Themes', 'Seerah & Battle Maps'])
    for (const p of pins) { expect(p.json.status.privacyStatus).toBe('public'); expect(p.json.snippet.description).toContain('https://muslims.cc') }
    const items = f.of('item')
    expect(items).toHaveLength(1)
    const ids = JSON.parse(m._store.get('playlists').v).ids
    expect(items[0].json.snippet).toEqual({ playlistId: ids[e.kind], resourceId: { kind: 'youtube#video', videoId: 'LongVid0001' } })
    expect((await m.status()).playlists).toEqual({ ok: true, needsReconnect: false, lastError: null })
    // ertəsi gün — yenidən yaradılmır
    const m2 = yt.createYouTube({ db: dbs[0], media: { cardDir: dir, filmsOnly: true, mediaInfo: () => null }, env: YENV, fetchImpl: f, now: () => at('2027-01-03', '20:00'), sleep: async () => {}, log: silent() })
    m2.setAuto({ on: true, privacy: 'public' }); putLong('2027-01-03')
    expect(await m2.tick()).toBe(1)
    expect(f.of('pins')).toHaveLength(4)
    expect(f.of('plist')).toHaveLength(4)
    expect(f.of('item')).toHaveLength(2)
  })
  it('kanalda eyni adlı pleylist varsa təkrar yaradılmır; saxlanmış pleylist silinibsə (404) yenidən yaradılır', async () => {
    const lists = [{ id: 'PLexisting00000004', snippet: { title: 'Full Surahs with English Translation' } }, { id: 'PLexisting00000001', snippet: { title: 'Seerah & Battle Maps' } }, { id: 'PLexisting00000002', snippet: { title: 'Quran Themes' } }, { id: 'PLexisting00000003', snippet: { title: 'Daily Ayah Shorts' } }]
    let first = true
    const f = google({ lists, item: () => { if (first) { first = false; return err(404, 'playlistNotFound') } return res(200, { id: 'PLI' }) } })
    const m = mk({ fetchImpl: f })
    await connect(m); m.setAuto({ on: true, privacy: 'public' }); putLong(DAY)
    expect(await m.tick()).toBe(1)
    expect(f.of('pins')).toHaveLength(0)   // siyahıdan tapıldı, 404-dən sonra yenə siyahıdan
    expect(f.of('item')).toHaveLength(2)
    expect((await m.status()).playlists.lastError).toBe(null)
  })
  it('YALNIZ youtube.upload token-i: yükləmə işləyir (scopeOk dəyişməyib), pleylist addımı atlanır, needsReconnect', async () => {
    const f = google({ scope: UP })
    const m = mk({ fetchImpl: f })
    expect(await connect(m)).toBe('connected')
    expect(m._oauth.tokenStatus().scopeOk).toBe(true)
    m.setAuto({ on: true, privacy: 'public' }); putLong(DAY)
    expect(await m.tick()).toBe(1)
    expect(f.of('pins').length + f.of('plist').length + f.of('item').length).toBe(0)
    expect(f.of('thumb')).toHaveLength(1)                     // thumbnails.set youtube.upload ilə də işləyir
    expect((await m.status()).playlists).toEqual({ ok: false, needsReconnect: true, lastError: null })
  })
  it('pleylist xətası yükləməni uğursuz saymır və auth blokuna salmır', async () => {
    const f = google({ item: () => err(403, 'playlistOperationUnsupported') })
    const m = mk({ fetchImpl: f })
    await connect(m); m.setAuto({ on: true, privacy: 'public' }); putLong(DAY)
    expect(await m.tick()).toBe(1)
    const s = await m.status()
    expect(s.long.post.status).toBe('published')
    expect(s.authError).toBe(null)
    expect(s.playlists.lastError).toBe('playlistOperationUnsupported')
  })
  it('Shorts (günlük film) → Daily Ayah Shorts; uzun filmə kadr şəkli yox', async () => {
    const f = google()
    const media = {
      filmForDay: () => [{ id: 'q94-5', ref: '94:5' }],
      filmInfo: (d, id) => ({ kind: 'film', id, file: `${d}-film-${id}.mp4`, size: 20000, durationMs: 30000 }),
      captionForFilm: () => ({ caption: 'Ease — Quran 94:5\n\nVerse.' }),
    }
    const m = mk({ fetchImpl: f, env: { ...YENV, SOCIAL_DAILY_LONGFILM: '0', SOCIAL_DAILY_FILMS: '1' }, clock: () => at(DAY, '09:30'), media })
    const buf = Buffer.alloc(20000, 1); buf.writeUInt32BE(16, 0); buf.write('ftypisom', 4, 'latin1')
    fs.writeFileSync(path.join(dir, `${DAY}-film-q94-5.mp4`), buf)
    await connect(m); m.setAuto({ on: true, privacy: 'public' })
    expect(await m.tick()).toBe(1)
    const ids = JSON.parse(m._store.get('playlists').v).ids
    expect(f.of('item')[0].json.snippet.playlistId).toBe(ids.shorts)
    expect(f.of('thumb')).toHaveLength(0)
  })
})

describe('socialOauth — istəyə bağlı scope', () => {
  it('qoşulma URL-i hər iki scope-u istəyir; hasScope token-ə baxır', async () => {
    const m = mk({ fetchImpl: google({ scope: `${UP} ${FULL}` }) })
    expect(new URL(m._oauth.connectUrl('a1').url).searchParams.get('scope')).toBe(`${UP} ${FULL}`)
    expect(m._oauth.hasScope(FULL)).toBe(false)
    await connect(m)
    expect(m._oauth.hasScope(FULL)).toBe(true)
    expect(yt.SCOPES).toEqual([UP])
    expect(yt.PLAYLIST_SCOPE).toBe(FULL)
  })
})
