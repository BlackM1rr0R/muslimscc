// YouTube SEO: başlıq / təsvir / etiket şablonları, lokallaşdırma (seerah.js adları), altyazı (SRT, cues), force-ssl scope,
// köhnə videoların geri doldurulması (kvota həddi). Şəbəkə yoxdur: fetch saxtadır, baza müvəqqətidir.
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require } from './server-helpers.js'
import { SEERAH_BY_ID, SEERAH_PLACES } from '../../src/data/seerah.js'
import { SURAH_TABLE } from '../../src/data/mushafIndex.js'
import { filmCues, withCues, CUE_TEXT_MAX } from '../../scripts/film/films.mjs'

const { openDb } = require('../../server/db.js')
const SEO = require('../../server/youtube-seo.js')
const FILMS = require('../../server/films.js')
const L = require('../../server/longfilm-queue.js')
const SM = require('../../server/shortmap-queue.js')
const FQ = require('../../server/film-queue.js')
const yt = require('../../server/youtube.js')

const VERSE = 'And already had Allah given you victory at [the battle of] Badr while you were few in number. Then fear Allah; perhaps you will be grateful.'
const SHORT = { id: 's-l3-123', ref: '3:123', title: 'The Day of Badr', verse: VERSE, tafsir: 'The Muslims numbered three hundred and thirteen men.', tafsirRef: 'Tafsir Ibn Kathir (Abridged), 3:123-126', link: '/en/quran/3', audio: 'alafasy' }
const AYAH = { id: 'q30-50', ref: '30:50', title: 'Surah Ar-Room', verse: 'So observe the effects of the mercy of Allah.', tafsir: 'Thus Allah draws attention.', tafsirRef: 'Tafsir Ibn Kathir (Abridged), 30:50 · excerpts', link: '/en/quran/30', audio: 'alafasy' }
const LONG = {
  kind: 'long', type: 'story', id: 'l3-123', title: 'The Day of Badr — Quran 3:123-126',
  items: [{ ref: '3:123-126', verse: VERSE, tafsir: 'Badr is an area between Makkah and Al-Madinah.', tafsirRef: 'Tafsir Ibn Kathir (Abridged), 3:123-126' }],
  hadith: 'We used to say that the number of the Companions of Badr was 313.', hadithRef: 'Sahih al-Bukhari 3957', link: '/en/quran/3', durationS: 218.6, audio: 'alafasy',
  chapters: [{ t: 0, label: 'Introduction' }, { t: 12, label: 'Recitation — Quran 3:123-126' }, { t: 70, label: 'Tafsir Ibn Kathir' }],
}
const COL = {
  kind: 'long', type: 'collection', id: 'c-patience', title: 'Patience in the Quran',
  items: [['2:153', 1], ['2:155-157', 3], ['3:200', 1], ['16:127', 1], ['39:10', 1]].map(([ref]) => ({ ref, verse: `Verse ${ref}.`, tafsir: `Tafsir ${ref}.`, tafsirRef: `Tafsir Ibn Kathir (Abridged), ${ref}` })),
  hadith: null, hadithRef: null, link: '/en/quran/2', durationS: 300, audio: 'alafasy',
}
const pm = (o) => FILMS.parseFilmMeta(o), pl = (o) => FILMS.parseLongMeta(o)
const HASH_RE = /^#[A-Za-z0-9]+$/

describe('youtube-seo — mənbə məlumatı ilə eynilik', () => {
  it('hadisə adları, il bayraqları və yer adları src/data/seerah.js ilə SÖZBƏSÖZ eynidir', () => {
    for (const [id, ev] of Object.entries(SEO.EVENTS)) {
      const e = SEERAH_BY_ID[id]
      expect(e, id).toBeTruthy()
      expect(ev.title).toEqual(e.title)
      expect({ h: ev.h, approx: ev.approx, differ: ev.differ }).toEqual({ h: e.h, approx: Boolean(e.approx), differ: Boolean(e.differ) })
      expect(ev.places).toEqual([e.place, ...(e.also || [])].map((p) => SEERAH_PLACES[p].name.en))
    }
  })
  it('surə adları src/data/mushafIndex.js (Quran.com) ilə eynidir', () => {
    expect(SEO.SURAHS).toEqual(SURAH_TABLE.map((r) => r[5]))
  })
  it('hekayə → hadisə xəritəsi yalnız mövcud hekayələrə və hadisələrə baxır', () => {
    for (const [story, ev] of Object.entries(SEO.STORY_EVENT)) {
      expect(L.byId(story), story).toBeTruthy()
      expect(SEO.EVENTS[ev], ev).toBeTruthy()
    }
    for (const id of ['l26-61', 'l30-2', 'l11-44', 'l59-2']) expect(SEO.STORY_EVENT[id]).toBeUndefined()
  })
})

describe('youtube-seo — başlıqlar', () => {
  it('nümunələr: Short xəritə, uzun hekayə, kolleksiya, 3D ayə Short-u', () => {
    expect(SEO.seoFor(pm(SHORT)).title).toBe('The Day of Badr | Quran 3:123 | Animated Seerah Map')
    expect(SEO.seoFor(pl(LONG)).title).toBe('The Day of Badr Explained | Quran 3:123-126 | Animated Map & Tafsir Ibn Kathir')
    expect(SEO.seoFor(pl(COL)).title).toBe('Patience in the Quran | 7 Ayahs with Tafsir Ibn Kathir')
    expect(SEO.seoFor(pm(AYAH)).title).toBe('Surah Ar-Rum 30:50 | Quran Recitation & Translation')
    expect(SEO.seoFor(pm({ ...SHORT, id: 's-l26-61-b', ref: '26:63', title: 'Musa' })).title).toBe('Musa and the Parting of the Sea | Quran 26:63 | Animated Map')
  })
  it('bütün növbə elementləri üçün ≤ 100 simvol, "<>" yox, açar söz əvvəldə', () => {
    const all = [
      ...L.ALL.map((e) => SEO.classify({ kind: 'long', type: e.kind, id: e.id, title: e.title, items: e.items.map((it) => ({ ref: `${it.s}:${it.ayahs[0]}${it.ayahs.length > 1 ? '-' + it.ayahs.at(-1) : ''}`, tafsirRef: it.tafsir.ref })) })),
      ...SM.CUTS.map((c) => SEO.classify({ id: c.id, ref: `${L.byId(c.story).s}:${c.ayahs[0]}` })),
      ...FQ.QUEUE.map((f) => SEO.classify({ id: f.id, ref: `${f.s}:${f.ayahs[0]}` })),
    ]
    expect(all.length).toBeGreaterThan(50)
    for (const c of all) {
      const t = SEO.titleFor(c)
      expect(t, JSON.stringify(c)).toBeTruthy()
      expect(t.length).toBeLessThanOrEqual(100)
      expect(t).not.toMatch(/[<>]/)
      expect(t.startsWith(c.type === 'ayah' ? 'Surah ' : c.name)).toBe(true)
    }
  })
  it('fitTitle: sığmırsa sondakı hissələr atılır', () => {
    expect(SEO.fitTitle(['x'.repeat(60), 'Quran 1:1', 'y'.repeat(40)])).toBe(`${'x'.repeat(60)} | Quran 1:1`)
    expect(SEO.fitTitle(['x'.repeat(101)])).toBe(null)
  })
})

describe('youtube-seo — təsvir və etiketlər', () => {
  it('ilk sətir faktiki qarmaqdır (~150 simvol), mətn, mənbələr, keçidlər, heşteqlər SONDA (3–5)', () => {
    const d = SEO.seoFor(pm(SHORT), { origin: 'https://muslims.cc', playlistUrl: 'https://www.youtube.com/playlist?list=PLabcdefghij12' }).description
    const first = d.split('\n')[0]
    expect(first).toBe('Animated map of the Battle of Badr (2 AH) with Quran 3:123 recited by Mishary Rashid Alafasy, the Saheeh International translation and Tafsir Ibn Kathir.')
    expect(first.length).toBeLessThanOrEqual(SEO.HOOK_TARGET + 10)
    expect(d).toContain(`“${VERSE}”\n— Quran 3:123 (Saheeh International)`)
    expect(d).toContain('Narration: synthetic voice')
    expect(d).toContain('Seerah timeline and map: https://muslims.cc/en/seerah')
    expect(d).toContain('https://muslims.cc/en/quran/3?a=123')
    expect(d).toContain('More videos: https://www.youtube.com/playlist?list=PLabcdefghij12')
    const last = d.split('\n').at(-1).split(' ')
    expect(last.length).toBeGreaterThanOrEqual(3)
    expect(last.length).toBeLessThanOrEqual(5)
    for (const h of last) expect(h).toMatch(HASH_RE)
    expect(last.slice(0, 3)).toEqual(['#Quran', '#Seerah', '#IslamicHistory'])
    expect(d.slice(0, d.lastIndexOf('\n'))).not.toMatch(/(^|\s)#[A-Za-z]/)        // heşteq yalnız son sətirdə
  })
  it('hədis istinadı qarmaqda; fəsillər qarmaqdan dərhal sonra; siyər olmayan hekayədə #Seerah yox', () => {
    const d = SEO.seoFor(pl(LONG), { chapters: FILMS.chapterLines(pl(LONG)) }).description
    expect(d.split('\n')[0]).toMatch(/Tafsir Ibn Kathir and Sahih al-Bukhari 3957\.$/)
    expect(d.split('\n\n')[1]).toMatch(/^0:00 Introduction\n0:12 /)
    const musa = SEO.seoFor(pl({ ...LONG, id: 'l26-61', title: 'Musa and the Parting of the Sea — Quran 26:61-63', items: [{ ...LONG.items[0], ref: '26:61-63' }] }))
    expect(musa.description).not.toMatch(/#Seerah|en\/seerah/)
    expect(musa.localizations).toBe(null)
  })
  it('≤ 5000 bayt: sığmayan sözbəsöz mətn bütöv çıxarılır, heşteqlər qalır', () => {
    const big = pl({ ...LONG, hadith: 'x '.repeat(1400).trim(), items: [{ ...LONG.items[0], tafsir: 'y '.repeat(1900).trim() }] })
    const d = SEO.seoFor(big, { chapters: FILMS.chapterLines(big) }).description
    expect(Buffer.byteLength(d)).toBeLessThanOrEqual(5000)
    expect(d).not.toContain('x x x')
    expect(d).toContain('Hadith: Sahih al-Bukhari 3957')
    expect(d.split('\n').at(-1)).toMatch(/^#Quran /)
  })
  it('etiketlər: cəmi ≤ 500 (YouTube sayımı), təkrarsız, əsas açar sözlər', () => {
    for (const m of [pm(SHORT), pm(AYAH), pl(LONG), pl(COL)]) {
      const t = SEO.seoFor(m).tags
      expect(SEO.tagsLength(t)).toBeLessThanOrEqual(500)
      expect(new Set(t.map((x) => x.toLowerCase())).size).toBe(t.length)
      expect(t).toContain('Tafsir Ibn Kathir')
      expect(t).toContain('Mishary Alafasy')
    }
    expect(SEO.seoFor(pm(SHORT)).tags).toEqual(expect.arrayContaining(['Battle of Badr', "Surah Ali 'Imran", 'Quran 3:123', 'Seerah', 'Islamic history', 'Badr', 'animated map']))
    expect(SEO.tagsLength(['a b', 'cd'])).toBe(3 + 2 + 1 + 2)
    expect(SEO.seoFor(pm(SHORT)).audioLang).toBe('en')
  })
})

describe('youtube-seo — lokallaşdırılmış başlıqlar', () => {
  it('YALNIZ hadisə adı (seerah.js) + " | Quran s:a"; təsvir ingiliscə ilə eyni', () => {
    const o = SEO.seoFor(pm(SHORT))
    expect(Object.fromEntries(Object.entries(o.localizations).map(([k, v]) => [k, v.title]))).toEqual({
      az: 'Bədr döyüşü | Quran 3:123', ru: 'Битва при Бадре | Quran 3:123', ar: 'غزوة بدر | Quran 3:123', tr: 'Bedir Savaşı | Quran 3:123',
    })
    for (const v of Object.values(o.localizations)) expect(v.description).toBe(o.description)
    expect(SEO.seoFor(pm(AYAH)).localizations).toBe(null)
    expect(SEO.seoFor(pl(COL)).localizations).toBe(null)
  })
})

describe('altyazı (cues → SRT)', () => {
  const CUES = [{ s: 1.2, e: 3.4, text: 'And already had Allah' }, { s: 3.4, e: 62.05, text: 'given you victory' }]
  it('parseCues: yaxşı → qəbul; yararsız → yalnız cues atılır (meta keçərli qalır)', () => {
    expect(pm({ ...SHORT, cues: CUES }).cues).toEqual(CUES)
    expect(pm(SHORT).cues).toBe(null)
    const bad = [[], 'x', [{ s: 2, e: 1, text: 'a' }], [{ s: 3, e: 4, text: 'a' }, { s: 1, e: 2, text: 'b' }], [{ s: 1, e: 2, text: '' }],
      [{ s: 1, e: 2, text: 'x'.repeat(301) }], [{ s: 1, e: 2, text: 'a --> b' }], [{ s: 1, e: 2, text: '<i>a</i>' }], [{ s: 1, e: 999, text: 'a' }],
      Array.from({ length: 401 }, (_, i) => ({ s: i / 10, e: i / 10 + 0.05, text: 'a' })), [{ s: '1', e: 2, text: 'a' }]]
    for (const b of bad) { const m = pm({ ...SHORT, cues: b }); expect(m, JSON.stringify(b).slice(0, 60)).not.toBe(null); expect(m.cues).toBe(null) }
    expect(pl({ ...LONG, cues: [{ s: 200, e: 219, text: 'a' }] }).cues).toHaveLength(1)
    expect(pl({ ...LONG, cues: [{ s: 200, e: 230, text: 'a' }] }).cues).toBe(null)
  })
  it('toSrt: nömrə, HH:MM:SS,mmm, mətn olduğu kimi', () => {
    expect(SEO.toSrt(CUES)).toBe('1\n00:00:01,200 --> 00:00:03,400\nAnd already had Allah\n\n2\n00:00:03,400 --> 00:01:02,050\ngiven you victory\n')
    expect(SEO.toSrt([])).toBe(null)
  })
  it('render tərəfi (filmCues): uzun / xəritə — kartlar + diktor parçaları, artan; ayə filmi — tərcümə + təfsir; server yoxlamasından keçir', () => {
    const long = { long: true, time: { total: 100 }, items: [{ cardsT: [{ from: 10, to: 14, words: VERSE.split(' ') }] }], chunks: [{ from: 20, to: 22.5, words: ['The', 'Muslims'] }, { from: 15, to: 18, words: ['Badr', 'is'] }] }
    const c = filmCues(long)
    expect(c.map((x) => x.text)).toEqual([VERSE, 'Badr is', 'The Muslims'])
    expect(FILMS.parseCues(c, 100)).toEqual(c)
    const ayah = { time: { trans: 8, voice: 15, audio: 0.1 }, verse: { phrases: [{ en: ['So', 'observe'] }, { en: ['the', 'effects.'] }] }, tafsir: { chunks: [{ from: 0.2, to: 2, words: ['Thus', 'Allah'] }] } }
    expect(filmCues(ayah)).toEqual([{ s: 8, e: 15, text: 'So observe the effects.' }, { s: 15.2, e: 17, text: 'Thus Allah' }])
    const longText = Array.from({ length: 120 }, (_, i) => `word${i}`).join(' ')
    const split = filmCues({ long: true, time: {}, items: [{ cardsT: [{ from: 0, to: 30, words: longText.split(' ') }] }], chunks: [] })
    expect(split.length).toBeGreaterThan(1)
    expect(split.map((x) => x.text).join(' ')).toBe(longText)
    for (const x of split) expect(x.text.length).toBeLessThanOrEqual(CUE_TEXT_MAX)
    expect(FILMS.parseCues(split, 30)).toEqual(split)
    expect(filmCues({})).toBe(null)
  })
  it('withCues: ölçü həddinə sığmırsa birləşdirir, yenə sığmırsa cues-suz', () => {
    const film = { long: true, time: {}, items: [], chunks: Array.from({ length: 60 }, (_, i) => ({ from: i, to: i + 0.9, words: ['abc', 'def'] })) }
    expect(withCues({ id: 'x' }, film, 100000).cues).toHaveLength(60)
    const merged = withCues({ id: 'x' }, film, 1500)
    expect(merged.cues.length).toBeLessThan(60)
    expect(Buffer.byteLength(JSON.stringify(merged))).toBeLessThanOrEqual(1500)
    expect(withCues({ id: 'x' }, film, 50).cues).toBeUndefined()
  })
})

// ── Server inteqrasiyası ──
const UP = 'https://www.googleapis.com/auth/youtube.upload', FSSL = 'https://www.googleapis.com/auth/youtube.force-ssl', FULL = 'https://www.googleapis.com/auth/youtube'
const YENV = { YOUTUBE_ENABLED: '1', YOUTUBE_CLIENT_ID: '1234567890-abc123.apps.googleusercontent.com', YOUTUBE_CLIENT_SECRET: 'GOCSPX' + '-test-secret-0123456789', SOCIAL_DAILY_FILMS: '1' }
const silent = () => { const a = []; const f = (...x) => a.push(x.join(' ')); return { all: a, log: f, warn: f, error: f } }
const res = (status, body, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: new Headers(headers), json: async () => { if (body === undefined) throw new Error('empty'); return body } })
const SESSION = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=xa1'
function google({ scope = `${UP} ${FSSL}`, caption = () => res(200, { id: 'cap1' }), videos = [], update = () => res(200, {}) } = {}) {
  const calls = []
  const fn = async (url, o = {}) => {
    const u = String(url)
    if (u === 'https://oauth2.googleapis.com/token') return res(200, { access_token: 'ya29.access', expires_in: 3599, scope, refresh_token: '1//refresh' })
    if (u.startsWith('https://www.googleapis.com/upload/youtube/v3/captions')) { calls.push({ t: 'caption', url: u, headers: o.headers, body: o.body.toString('utf8') }); return caption() }
    if (u.startsWith('https://www.googleapis.com/youtube/v3/playlists?') && o.method === 'GET') return res(200, { items: [] })
    if (u.startsWith('https://www.googleapis.com/youtube/v3/playlists?')) return res(200, { id: `PLmade${Math.random().toString(36).slice(2, 10)}` })
    if (u.startsWith('https://www.googleapis.com/youtube/v3/playlistItems?')) return res(200, { id: 'PLI1' })
    if (u.startsWith('https://www.googleapis.com/youtube/v3/videos?') && o.method === 'GET') { calls.push({ t: 'vlist', url: u }); const ids = new URL(u).searchParams.get('id').split(','); return res(200, { items: videos.filter((v) => ids.includes(v.id)) }) }
    if (u.startsWith('https://www.googleapis.com/youtube/v3/videos?') && o.method === 'PUT') { calls.push({ t: 'update', url: u, json: JSON.parse(o.body) }); return update() }
    if (u.startsWith('https://www.googleapis.com/upload/youtube/v3/videos?') && o.method === 'POST') { calls.push({ t: 'init', url: u, json: JSON.parse(o.body) }); return res(200, undefined, { location: SESSION }) }
    calls.push({ t: 'put' })
    return res(201, { id: 'ShortVid001', snippet: { channelTitle: 'muslims.cc', channelId: 'UCchannel0000000000001' }, status: { privacyStatus: 'public' } })
  }
  fn.of = (t) => calls.filter((c) => c.t === t)
  return fn
}
let dir = null, dbs = []
afterEach(() => { for (const d of dbs) { try { d.close() } catch { /* */ } } dbs = []; if (dir) fs.rmSync(dir, { recursive: true, force: true }); dir = null })
const at = (day, hhmm) => Date.parse(`${day}T${hhmm}:30+04:00`)
const DAY = '2027-01-02'
const mp4 = () => { const b = Buffer.alloc(20000, 1); b.writeUInt32BE(16, 0); b.write('ftypisom', 4, 'latin1'); return b }
function mk({ clock = () => at(DAY, '09:30'), fetchImpl = google(), media = {}, db = null } = {}) {
  if (!dir) dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-yts-'))
  const d = db || openDb(path.join(dir, 'test.db')); if (!db) dbs.push(d)
  const filmInfo = (day, id) => {
    let meta = null
    try { meta = FILMS.parseFilmMeta(fs.readFileSync(path.join(dir, `${day}-film-${id}.json`), 'utf8')) } catch { return null }
    return meta ? { kind: 'film', id, file: `${day}-film-${id}.mp4`, size: 20000, durationMs: 60000, meta } : null
  }
  return yt.createYouTube({
    db: d, env: YENV, fetchImpl, now: clock, sleep: async () => {}, log: silent(),
    media: { cardDir: dir, filmsOnly: true, mediaInfo: () => null, captionFor: async () => ({ caption: 'x' }), filmForDay: () => [{ id: 's-l3-123', ref: '3:123' }], filmInfo, captionForFilm: () => ({ caption: 'Old — Quran 3:123\n\nV.' }), ...media },
  })
}
async function connect(m) {
  const { url, nonce } = m._oauth.connectUrl('a1')
  return m._oauth.handleCallback({ code: 'auth-code-1', state: new URL(url).searchParams.get('state'), error: '', cookieNonce: nonce })
}
const putShort = (day, meta) => { fs.writeFileSync(path.join(dir, `${day}-film-${meta.id}.mp4`), mp4()); fs.writeFileSync(path.join(dir, `${day}-film-${meta.id}.json`), JSON.stringify(meta)) }

describe('youtube — SEO yükləmə + altyazı', () => {
  it('Short: yeni başlıq, etiketlər, səs dili, lokallaşdırma (part=…,localizations), altyazı captions.insert multipart', async () => {
    const f = google()
    const m = mk({ fetchImpl: f })
    await connect(m); m.setAuto({ on: true, privacy: 'public' })
    putShort(DAY, { ...SHORT, cues: [{ s: 1, e: 3, text: 'And already had Allah' }] })
    expect(await m.tick()).toBe(1)
    const [init] = f.of('init')
    expect(init.url).toContain('part=snippet,status,localizations')
    expect(init.json.snippet).toMatchObject({ title: 'The Day of Badr | Quran 3:123 | Animated Seerah Map', categoryId: '27', defaultLanguage: 'en', defaultAudioLanguage: 'en' })
    expect(init.json.snippet.tags).toContain('Battle of Badr')
    expect(init.json.localizations.az.title).toBe('Bədr döyüşü | Quran 3:123')
    const [cap] = f.of('caption')
    expect(cap.url).toBe('https://www.googleapis.com/upload/youtube/v3/captions?uploadType=multipart&part=snippet')
    expect(cap.headers['Content-Type']).toMatch(/^multipart\/related; boundary=mcc[0-9a-f]{24}$/)
    expect(cap.body).toContain('{"snippet":{"videoId":"ShortVid001","language":"en","name":"English","isDraft":false}}')
    expect(cap.body).toContain('1\n00:00:01,000 --> 00:00:03,000\nAnd already had Allah\n')
    const s = await m.status()
    expect(s.captions).toMatchObject({ ok: true, needsReconnect: false, lastError: null })
    expect(s.films[0].title).toBe('The Day of Badr | Quran 3:123 | Animated Seerah Map')
  })
  it('YALNIZ youtube.upload: yükləmə işləyir (scopeOk), altyazı atlanır, needsReconnect; köhnə youtube scope-u pleylist üçün qəbul, altyazı üçün yox', async () => {
    const f = google({ scope: UP })
    const m = mk({ fetchImpl: f })
    expect(await connect(m)).toBe('connected')
    expect(m._oauth.tokenStatus().scopeOk).toBe(true)
    m.setAuto({ on: true, privacy: 'public' }); putShort(DAY, { ...SHORT, cues: [{ s: 1, e: 3, text: 'a' }] })
    expect(await m.tick()).toBe(1)
    expect(f.of('caption')).toHaveLength(0)
    const s = await m.status()
    expect(s.captions.needsReconnect).toBe(true)
    expect(s.seoBackfill.needsReconnect).toBe(true)
    expect(m.setSeoBackfill({ on: true })).toEqual({ error: 'scope_missing' })

    const g = google({ scope: `${UP} ${FULL}` })
    const m2 = mk({ fetchImpl: g, db: dbs[0] })
    await m2._oauth.disconnect(); await connect(m2)
    const s2 = await m2.status()
    expect(s2.playlists.ok).toBe(true)
    expect(s2.captions.needsReconnect).toBe(true)
  })
  it('altyazı xətası yükləməni uğursuz saymır; statusda lastError', async () => {
    const f = google({ caption: () => res(403, { error: { errors: [{ reason: 'forbidden' }] } }) })
    const m = mk({ fetchImpl: f })
    await connect(m); m.setAuto({ on: true, privacy: 'public' }); putShort(DAY, { ...SHORT, cues: [{ s: 1, e: 3, text: 'a' }] })
    expect(await m.tick()).toBe(1)
    const s = await m.status()
    expect(s.films[0].post.status).toBe('published')
    expect(s.captions.lastError).toBe('forbidden')
    expect(s.authError).toBe(null)
  })
  it('60 s-dən uzun film Short-u YouTube-a yüklənmir (Content ID bloku)', async () => {
    const f = google()
    const m = mk({ fetchImpl: f, media: { filmInfo: (day, id) => { const meta = FILMS.parseFilmMeta(fs.readFileSync(path.join(dir, `${day}-film-${id}.json`), 'utf8')); return { kind: 'film', id, file: `${day}-film-${id}.mp4`, size: 20000, durationMs: 72730, meta } } } })
    await connect(m); m.setAuto({ on: true, privacy: 'public' }); putShort(DAY, SHORT)
    expect(await m.tick()).toBe(0)
    expect(f.of('init')).toHaveLength(0)
  })
  it('qoşulma URL-i youtube.force-ssl istəyir (youtube yox)', () => {
    const m = mk()
    expect(new URL(m._oauth.connectUrl('a1').url).searchParams.get('scope')).toBe(`${UP} ${FSSL}`)
    expect(yt.SCOPES).toEqual([UP])
    expect(yt.MANAGE_SCOPE).toBe(FSSL)
  })
})

describe('youtube — köhnə videoların SEO yenilənməsi (geri doldurma)', () => {
  function seed(m, n) {
    const days = []
    for (let i = 0; i < n; i++) {
      const day = new Date(Date.parse('2026-12-01T00:00:00Z') + i * 864e5).toISOString().slice(0, 10)
      const t = Date.now()
      m._store.post.claim.run(day, 'film-0', 'film', 'public', t, t)
      const row = m._store.post.get.get(day, 'film-0')
      m._store.post.finish.run('published', `Vid${String(i).padStart(8, '0')}`, 'public', null, null, t, row.id)
      putShort(day, SHORT)
      days.push(day)
    }
    return days
  }
  const oldTitle = 'The Day of Badr — Quran 3:123'
  it('yalnız sahib açanda; köhnə başlığa uyğun video videos.update ilə; gündə ≤ 20; 10 dəqiqədə bir dövrə', async () => {
    const videos = Array.from({ length: 30 }, (_, i) => ({ id: `Vid${String(i).padStart(8, '0')}`, snippet: { title: oldTitle, description: 'old', categoryId: '27' } }))
    let t = at(DAY, '22:00')
    const f = google({ videos })
    const m = mk({ fetchImpl: f, clock: () => t })
    await connect(m)
    seed(m, 30)
    expect(await m.seoBackfill()).toBe(0)                                  // açılmayıb
    expect(m.setSeoBackfill({ on: 'yes' })).toEqual({ error: 'bad_param' })
    expect(m.setSeoBackfill({ on: true, adminId: 'a1' })).toEqual({ ok: true })
    expect(await m.seoBackfill()).toBe(5)
    expect(await m.seoBackfill()).toBe(0)                                  // kilid: 10 dəq
    const [u] = f.of('update')
    expect(u.url).toBe('https://www.googleapis.com/youtube/v3/videos?part=snippet,localizations')
    expect(u.json.snippet).toMatchObject({ title: 'The Day of Badr | Quran 3:123 | Animated Seerah Map', categoryId: '27', defaultLanguage: 'en', defaultAudioLanguage: 'en' })
    expect(u.json.localizations.tr.title).toBe('Bedir Savaşı | Quran 3:123')
    for (let k = 0; k < 10; k++) { t += 11 * 60e3; await m.seoBackfill() }
    expect(f.of('update')).toHaveLength(yt.BACKFILL_PER_DAY)
    const s = await m.status()
    expect(s.seoBackfill).toMatchObject({ on: true, done: false, perDay: 20, updated: 20 })
    t = at('2027-01-03', '22:00')                                          // ertəsi gün davam edir, bitəndə done
    for (let k = 0; k < 4; k++) { t += 11 * 60e3; await m.seoBackfill() }
    expect(f.of('update')).toHaveLength(30)
    expect((await m.status()).seoBackfill.done).toBe(true)
  })
  it('sahibin dəyişdiyi başlığa, yan-faylı olmayan və silinmiş videoya toxunulmur; kvota bitəndə sabaha qədər dayanır', async () => {
    const videos = [
      { id: 'Vid00000000', snippet: { title: 'My own title', description: '' } },
      { id: 'Vid00000001', snippet: { title: oldTitle, description: '' } },
      { id: 'Vid00000002', snippet: { title: oldTitle, description: '' } },
    ]
    let t = at(DAY, '22:00')
    const f = google({ videos, update: () => res(403, { error: { errors: [{ reason: 'quotaExceeded' }] } }) })
    const m = mk({ fetchImpl: f, clock: () => t })
    await connect(m)
    const days = seed(m, 4)
    fs.rmSync(path.join(dir, `${days[2]}-film-s-l3-123.json`))
    m.setSeoBackfill({ on: true })
    await m.seoBackfill()
    expect(f.of('update')).toHaveLength(1)                                 // yalnız Vid…1
    const s = await m.status()
    expect(s.seoBackfill.lastError).toBe('quotaExceeded')
    expect(s.authError).toBe(null)
    t += 11 * 60e3; await m.seoBackfill()
    expect(f.of('vlist')).toHaveLength(1)                                  // eyni gün — dayanıb
    const mark = (d) => m._store.get(`seo:${m._store.post.get.get(d, 'film-0').id}`)
    expect(mark(days[3]).v).toBe('skip:gone')                             // ən yenidən köhnəyə: silinmiş video
    expect(mark(days[2]).v).toBe('skip:no_sidecar')
    expect(mark(days[1])).toBeUndefined()                                  // kvota xətası — sabah yenidən
    expect(mark(days[0])).toBeUndefined()
    t = at('2027-01-03', '22:00')
    await m.seoBackfill()                                                  // ertəsi gün yenidən cəhd (saxta fetch hələ də quotaExceeded)
    expect(f.of('vlist')).toHaveLength(2)
    expect(mark(days[1])).toBeUndefined()
  })
  it('yeni şablonla yüklənən video geri doldurmaya düşmür', async () => {
    const f = google()
    const m = mk({ fetchImpl: f })
    await connect(m); m.setAuto({ on: true, privacy: 'public' }); putShort(DAY, SHORT)
    expect(await m.tick()).toBe(1)
    m.setSeoBackfill({ on: true })
    await m.seoBackfill()
    expect(f.of('vlist')).toHaveLength(0)
    expect((await m.status()).seoBackfill.done).toBe(true)
  })
  it('legacyTitle köhnə formulaları təkrarlayır', () => {
    expect(SEO.legacyTitle(pm(SHORT))).toBe(yt.textFrom(FILMS.caption(pm(SHORT))).title)
    expect(SEO.legacyTitle(pl(LONG))).toBe('The Day of Badr — Quran 3:123-126')
  })
})
