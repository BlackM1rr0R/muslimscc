// GÜNLÜK UZUN FİLM (SOCIAL_DAILY_LONGFILM=1): növbə (hekayə/kolleksiya növbələşir, hold atlanır), yan-faylın sərt yoxlanması,
// YouTube "long" slotu (20:00, bir dəfə, Shorts DEYİL, synthetic media, böyük faylın hissə-hissə yüklənməsi), ci-gate
// longfilm əmrləri, workflow-ların iki qatlı açarla bağlanması. Şəbəkə yoxdur: fetch saxtadır.
import { describe, it, expect, afterEach, beforeAll, afterAll } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { require } from './server-helpers.js'
import { ttsText, normText } from '../../scripts/film/films.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const { openDb } = require('../../server/db.js')
const L = require('../../server/longfilm-queue.js')
const FILMS = require('../../server/films.js')
const yt = require('../../server/youtube.js')

const dayOf = (i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)

describe('longfilm-queue — növbə', () => {
  it('48 element (33 hekayə + 15 kolleksiya), hamısı keçərli; hold olanlar (l9-117, l11-44) növbədə yoxdur', () => {
    expect(L.ALL).toHaveLength(48)
    expect(L.ALL.filter((e) => e.kind === 'story')).toHaveLength(33)
    expect(L.ALL.filter((e) => e.kind === 'collection')).toHaveLength(15)
    expect(L.QUEUE.map((e) => e.id)).not.toContain('l9-117')
    expect(L.QUEUE.map((e) => e.id)).not.toContain('l11-44')
    // hekayə yalnız xəritəsi hazır olanda (MAP_READY) və sahib baxışı tələb olunmayanda canlıdır
    const live = L.QUEUE.filter((e) => e.kind === 'story').map((e) => e.id)
    expect(live).toHaveLength(22)   // 16 + 6 yeni (2027-01-03-dən)
    for (const id of ['l9-117', 'l11-44', 'l59-2', 'l2-144']) expect(live).not.toContain(id)
    // hər canlı hekayənin xəritə xoreoqrafiyası var
    for (const id of live) expect(fs.existsSync(new URL(`../../scripts/film/maps/${id}.js`, import.meta.url)), id).toBe(true)
    expect(L.QUEUE.filter((e) => e.kind === 'collection')).toHaveLength(15)
    expect(L.byId('l59-2')?.hold).toBe(true); expect(L.byId('l2-144')?.hold).toBe(true)
    expect(new Set(L.ALL.map((e) => e.id)).size).toBe(48)
    for (const e of L.ALL) {
      expect(e.items.length, e.id).toBeGreaterThanOrEqual(1)
      for (const it of e.items) { expect(L.THEMES).toContain(it.theme); expect(it.tafsir.lines.length).toBeGreaterThan(0); expect(it.tafsir.api).toMatch(/^https:\/\/api\.quran\.com\//) }
      expect(e.link).toMatch(/^\/en\/quran\/\d{1,3}$/)
    }
  })
  it('növlər gün-gün növbələşir; ardıcıl günlərdə eyni element yoxdur; hold heç vaxt çıxmır; hər element dövrdə görünür', () => {
    // tam hovuz (bütün xəritələr hazır olduqda) — yalnız ilkin hold-lar (l9-117, l11-44) çıxarılır
    const pool = L.ALL.map((e) => ({ ...e, hold: ['l9-117', 'l11-44'].includes(e.id) }))
    const seq = Array.from({ length: 2 * pool.length }, (_, i) => L.forDay(dayOf(i), pool))
    for (let i = 1; i < seq.length; i++) { expect(seq[i].kind).not.toBe(seq[i - 1].kind); expect(seq[i].id).not.toBe(seq[i - 1].id) }
    expect(seq.some((e) => e.hold)).toBe(false)
    const seen = new Set(seq.map((e) => e.id))
    // l8-5 çıxarılıb (dayOf(0) = 2027-01-01, POOL2_FROM-dan əvvəlki 2 gün istisna)
    for (const e of pool.filter((x) => !x.hold && !L.RETIRED.has(x.id))) expect(seen.has(e.id), e.id).toBe(true)
    // ardıcıl iki HEKAYƏ günündə Badr (3:121-126) mövzusu təkrarlanmır
    const stories = seq.filter((e) => e.kind === 'story').map((e) => e.id)
    for (let i = 1; i < stories.length; i++) expect(/^l3-12/.test(stories[i]) && /^l3-12/.test(stories[i - 1]), `${stories[i - 1]} → ${stories[i]}`).toBe(false)
    expect(L.forDay('bad')).toBeNull()
    expect(L.byId('l9-117')?.hold).toBe(true)
  })
  it('cümə: 62:9 olan kolleksiya FRIDAY_FROM-dan sonrakı dövrlərdə cüməyə düşür, dövrdə yenə bir dəfə; Əl-Kəhf elementi yoxdur', () => {
    const at = (from, n) => Array.from({ length: n }, (_, i) => new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10))
    const days = at('2027-02-10', 400), hits = days.filter((d) => L.FRIDAY_IDS.has(L.forDay(d).id))
    expect(hits.length).toBeGreaterThanOrEqual(13)
    expect(hits.every((d) => new Date(d).getUTCDay() === 5)).toBe(true)
    days.slice(1).forEach((d, i) => expect(L.forDay(d).id).not.toBe(L.forDay(days[i]).id))
    expect(new Set(days.map((d) => L.forDay(d).id)).size).toBe(new Set(at('2026-12-31', 400).map((d) => L.forDay(d).id)).size)
    expect(JSON.stringify(L.byId('c-prayer'))).toMatch(/62:9|"s":62,"a":9/)
  })
  it('l8-5 POOL2_FROM günündən seçilmir, amma silinməyib', () => {
    expect([...L.RETIRED]).toEqual(['l8-5'])
    expect(L.byId('l8-5')).toBeTruthy()
    const after = Array.from({ length: 400 }, (_, i) => L.forDay(dayOf(i + 2)).id)
    expect(after).not.toContain('l8-5')
  })
  it('validEntry: yararsız kolleksiya / hekayə rədd olunur', () => {
    const c = L.COLLECTIONS[0]
    expect(L.validEntry(c)).toBe(true)
    expect(L.validEntry({ ...c, items: c.items.slice(0, 1) })).toBe(false)
    expect(L.validEntry({ ...c, items: c.items.map((x, i) => (i ? x : { ...x, theme: 'lava' })) })).toBe(false)
    expect(L.validEntry({ ...c, items: c.items.map((x, i) => (i ? x : { ...x, tafsir: { ...x.tafsir, lines: [] } })) })).toBe(false)
    expect(L.validEntry({ ...c, id: 'Bad Id' })).toBe(false)
    const s = L.ENTRIES[0]
    expect(L.validEntry(s)).toBe(true)
    expect(L.validEntry({ ...s, ayahs: [] })).toBe(false)
    expect(L.validEntry({ ...s, tafsir: undefined })).toBe(false)
  })
  it('TTS təmizləməsi: ﷺ səssiz, işarələr silinir, sözlər qalır; normText rəyçinin normallaşdırıcısıdır', () => {
    expect(ttsText('the Prophet (ﷺ) said, "`Ali [said]"')).toBe('the Prophet said, Ali said')
    expect(normText('<p>a&amp;b</p><br/>c&#39;d  e')).toBe("a&b c'd e")
  })
})

// ── Yan-fayl + təsvir ──
const META = {
  kind: 'long', type: 'story', id: 'l3-123', day: '2027-01-02', title: 'The Day of Badr — Quran 3:123-126',
  items: [{ ref: '3:123-126', verse: 'And already had Allah given you victory at Badr while you were few.', tafsir: 'Badr is an area between Makkah and Al-Madinah.', tafsirRef: 'Tafsir Ibn Kathir (Abridged), 3:121-123' }],
  hadith: 'Narrated Al-Bara: We used to say that the number of the Companions of Badr was 313.', hadithRef: 'Sahih al-Bukhari 3957',
  link: '/en/quran/3', durationS: 218.6, audio: 'alafasy',
}
const COLMETA = {
  kind: 'long', type: 'collection', id: 'c-rain', day: '2027-01-05', title: 'Rain and the Revival of the Earth',
  items: [1, 2, 3].map((i) => ({ ref: `30:${i}`, verse: `Verse ${i}.`, tafsir: `Tafsir ${i}.`, tafsirRef: `Tafsir Ibn Kathir (Abridged), 30:${i}` })),
  hadith: null, hadithRef: null, link: '/en/quran/30', durationS: 340, audio: 'alafasy',
}

describe('films.js — uzun film yan-faylı', () => {
  it('parseLongMeta yaxşını qəbul, yararsızı rədd edir', () => {
    expect(FILMS.parseLongMeta(JSON.stringify(META))?.id).toBe('l3-123')
    expect(FILMS.parseLongMeta(COLMETA)?.items).toHaveLength(3)
    const bad = [
      { ...META, kind: 'film' }, { ...META, type: 'x' }, { ...META, id: '../x' }, { ...META, title: 'a <b>' }, { ...META, audio: 'music' },
      { ...META, durationS: 30 }, { ...META, durationS: 5000 }, { ...META, link: 'http://evil' }, { ...META, hadithRef: null },
      { ...META, items: [] }, { ...META, items: [...META.items, ...META.items] }, { ...COLMETA, items: COLMETA.items.slice(0, 1) },
      { ...META, items: [{ ...META.items[0], ref: 'x' }] }, { ...META, items: [{ ...META.items[0], verse: '' }] },
    ]
    for (const b of bad) expect(FILMS.parseLongMeta(b), JSON.stringify(b).slice(0, 80)).toBeNull()
    expect(FILMS.parseLongMeta('{bad json')).toBeNull()
  })
  it('təsvir: sözbəsöz mətn + istinadlar + "synthetic voice"; #Shorts yoxdur; variantlar ≤ 5000 bayt', () => {
    const d = FILMS.longDescriptions(FILMS.parseLongMeta(META), 'https://muslims.cc')
    expect(d[0]).toContain(META.items[0].verse)
    expect(d[0]).toContain(META.items[0].tafsir)
    expect(d[0]).toContain(META.hadith)
    expect(d[0]).toContain('Sahih al-Bukhari 3957')
    expect(d[0]).toContain('Saheeh International')
    expect(d[0]).toMatch(/Narration: synthetic voice/)
    expect(d[0]).toContain('https://muslims.cc/en/quran/3')
    for (const x of d) { expect(x).not.toMatch(/#shorts/i); expect(x).toMatch(/synthetic voice/) }
    expect(Buffer.byteLength(d.at(-1))).toBeLessThan(5000)
    expect(FILMS.longFileBase('2027-01-02', 'l3-123')).toBe('2027-01-02-long-l3-123')
    expect(FILMS.longForDay('2027-01-02')).toMatchObject({ id: L.forDay('2027-01-02').id })
  })
})

// ── YouTube "long" slotu ──
const YENV = { YOUTUBE_ENABLED: '1', YOUTUBE_CLIENT_ID: '1234567890-abc123.apps.googleusercontent.com', YOUTUBE_CLIENT_SECRET: 'GOCSPX' + '-test-secret-0123456789', SOCIAL_DAILY_LONGFILM: '1' }
const silent = () => { const a = []; const f = (...x) => a.push(x.join(' ')); return { all: a, log: f, warn: f, error: f } }
const res = (status, body, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: new Headers(headers), json: async () => { if (body === undefined) throw new Error('empty'); return body } })
const SESSION = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=xa1'
function google({ put = [] } = {}) {
  const calls = []
  const fn = async (url, o = {}) => {
    const u = String(url)
    if (u === 'https://oauth2.googleapis.com/token') return res(200, { access_token: 'ya29.access', expires_in: 3599, scope: yt.SCOPES[0], refresh_token: '1//refresh' })
    if (o.method === 'POST') { calls.push({ t: 'init', url: u, headers: o.headers, json: JSON.parse(o.body) }); return res(200, undefined, { location: SESSION }) }
    calls.push({ t: 'put', headers: o.headers, size: o.body ? o.body.length : 0 })
    return put.length ? put.shift() : res(201, { id: 'LongVid0001', snippet: { channelTitle: 'muslims.cc' }, status: { privacyStatus: 'public' } })
  }
  fn.of = (t) => calls.filter((c) => c.t === t)
  return fn
}
let dir = null, dbs = []
afterEach(() => { for (const d of dbs) { try { d.close() } catch { /* */ } } dbs = []; if (dir) fs.rmSync(dir, { recursive: true, force: true }); dir = null })
const at = (day, hhmm) => Date.parse(`${day}T${hhmm}:30+04:00`)
function putLong(day, size = 20000) {
  const e = L.forDay(day), meta = e.kind === 'story' ? { ...META, id: e.id, day, title: e.title.slice(0, 100) } : { ...COLMETA, id: e.id, day, title: e.title.slice(0, 100) }
  const mp4 = Buffer.alloc(size, 1); mp4.writeUInt32BE(16, 0); mp4.write('ftypisom', 4, 'latin1')
  fs.writeFileSync(path.join(dir, `${day}-long-${e.id}.mp4`), mp4)
  fs.writeFileSync(path.join(dir, `${day}-long-${e.id}.json`), JSON.stringify(meta))
  return e
}
function mk({ env = YENV, clock, fetchImpl = google(), log = silent() }) {
  if (!dir) dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-long-'))
  const db = openDb(path.join(dir, 'test.db')); dbs.push(db)
  const media = { cardDir: dir, filmsOnly: true, mediaInfo: () => null, captionFor: async () => ({ caption: 'x' }) }
  return yt.createYouTube({ db, media, env, fetchImpl, now: clock, sleep: async () => {}, log })
}
async function connect(m) {
  const { url, nonce } = m._oauth.connectUrl('a1')
  return m._oauth.handleCallback({ code: 'auth-code-1', state: new URL(url).searchParams.get('state'), error: '', cookieNonce: nonce })
}

describe('youtube — günlük uzun film slotu', () => {
  const DAY = '2027-01-02'
  it('konfiqurasiya: default sönülü; vaxt default 20:00, "off" bağlayır', () => {
    expect(yt.parseConfig({ ...YENV, SOCIAL_DAILY_LONGFILM: '' }).dailyLong).toBe(false)
    expect(yt.parseConfig(YENV)).toMatchObject({ dailyLong: true, longTime: '20:00' })
    expect(yt.parseConfig({ ...YENV, YOUTUBE_LONG_TIME: '21:30' }).longTime).toBe('21:30')
    expect(yt.parseConfig({ ...YENV, YOUTUBE_LONG_TIME: 'off' }).longTime).toBe(null)
    expect(yt.parseConfig({ ...YENV, YOUTUBE_LONG_TIME: '99:00' }).longTime).toBe('20:00')
  })
  it('20:00-da bir dəfə adi video kimi gedir (Shorts deyil, synthetic, uşaqlar üçün deyil); 19:59-da və təkrar tick-də yox', async () => {
    let t = at(DAY, '19:59')
    const f = google()
    const m = mk({ clock: () => t, fetchImpl: f })
    await connect(m)
    m.setAuto({ on: true, privacy: 'public' })
    const e = (dir && putLong(DAY))
    expect(await m.tick()).toBe(0)
    t = at(DAY, '20:00')
    expect(await m.tick()).toBe(1)
    expect(await m.tick()).toBe(0)
    const init = f.of('init')
    expect(init).toHaveLength(1)
    const { snippet, status } = init[0].json
    expect(status).toEqual({ privacyStatus: 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: true })
    expect(snippet.title).toBe(require('../../server/youtube-seo.js').seoFor(FILMS.parseLongMeta(JSON.parse(fs.readFileSync(path.join(dir, `${DAY}-long-${e.id}.json`), 'utf8')))).title)
    expect(snippet.title.startsWith(e.title.split(' — ')[0])).toBe(true)
    expect(snippet.title + snippet.description).not.toMatch(/#shorts/i)
    expect(snippet.description).toMatch(/synthetic voice/)
    const s = await m.status()
    expect(s.long).toMatchObject({ slot: 'long', time: '20:00', id: e.id })
    expect(s.long.post).toMatchObject({ status: 'published', url: 'https://www.youtube.com/watch?v=LongVid0001' })
  })
  it('açar sönülü → heç nə getmir; fayl yoxdursa bir dəfə loglanır', async () => {
    const f = google()
    const m = mk({ env: { ...YENV, SOCIAL_DAILY_LONGFILM: '0' }, clock: () => at(DAY, '20:01'), fetchImpl: f })
    await connect(m); m.setAuto({ on: true, privacy: 'public' }); putLong(DAY)
    expect(await m.tick()).toBe(0)
    expect(f.of('init')).toHaveLength(0)

    const log = silent(), g = google()
    const m2 = mk({ clock: () => at('2027-01-03', '20:01'), fetchImpl: g, log })
    await connect(m2); m2.setAuto({ on: true, privacy: 'public' })
    await m2.tick(); await m2.tick()
    expect(g.of('init')).toHaveLength(0)
    expect(log.all.filter((x) => /uzun film/.test(x))).toHaveLength(1)
  })
  it('16 MB-dan böyük fayl 8 MiB hissələrlə diskdən göndərilir (Content-Range, 308 → davam)', async () => {
    const SZ = 17 * 1024 * 1024
    const f = google({ put: [res(308, undefined, { range: 'bytes=0-8388607' }), res(308, undefined, { range: 'bytes=0-16777215' })] })
    const m = mk({ clock: () => at(DAY, '20:00'), fetchImpl: f })
    await connect(m); m.setAuto({ on: true, privacy: 'unlisted' }); putLong(DAY, SZ)
    expect(await m.tick()).toBe(1)
    const puts = f.of('put')
    expect(puts.map((p) => p.headers['Content-Range'])).toEqual([`bytes 0-8388607/${SZ}`, `bytes 8388608-16777215/${SZ}`, `bytes 16777216-${SZ - 1}/${SZ}`])
    expect(puts.map((p) => p.size)).toEqual([8388608, 8388608, SZ - 16777216])
  })
})

// ── ci-gate: longfilm / longfilm-meta ──
const SCRIPT = path.join(ROOT, 'infra/ci-gate.sh')
const src = fs.readFileSync(SCRIPT, 'utf8')
describe('ci-gate.sh — longfilm (statik)', () => {
  it('əmrlər, regex-lər və ölçü həddləri; serverin fayl adı ilə uyğun', () => {
    const block = src.slice(src.indexOf('  longfilm|longfilm-meta|longfilm-thumb)'), src.indexOf('  status)'))
    expect(block.length).toBeGreaterThan(100)
    expect(block).toContain("grep -Eq '^[a-z][a-z0-9-]{1,23}$'")
    expect(block).toContain('BASE="$DATE-long-$ID"')
    expect(block).toContain('[ "$SIZE" -le 104857600 ]')
    expect(block).toContain('= ftyp ]')
    // kadr şəkli: ≤ 2 MB, JPEG sehri FF D8 FF, eyni BASE (.jpg)
    expect(block).toContain('elif [ "$CMD" = longfilm-thumb ]')
    expect(block).toContain('[ "$SIZE" -le 2097152 ]')
    expect(block).toContain('= ffd8ff ]')
    expect(block).toContain('EXT=jpg')
    for (const e of L.ALL) expect(/^[a-z][a-z0-9-]{1,23}$/.test(e.id), e.id).toBe(true)
    expect(yt.LONG_MAX_BYTES).toBe(104857600)
  })
})
const posix = process.platform !== 'win32' || process.env.MCC_SHELL_TESTS === '1'
const shPath = (p) => (process.platform === 'win32' ? p.replace(/^([A-Za-z]):/, (_, d) => `/${d.toLowerCase()}`).replace(/\\/g, '/') : p)
describe.skipIf(!posix)('ci-gate.sh — longfilm davranış (saxta docker / logger)', { timeout: 60000 }, () => {
  let H, GATE
  const stub = (name, body) => fs.writeFileSync(path.join(H, 'bin', name), `#!/bin/sh\n${body}\n`, { mode: 0o755 })
  const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from('ftypisom', 'latin1'), Buffer.alloc(12 * 1024, 1)])
  beforeAll(() => {
    H = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-gate-long-'))
    fs.mkdirSync(path.join(H, 'bin')); fs.mkdirSync(path.join(H, 'opt'))
    fs.writeFileSync(path.join(H, 'opt', '.current_tag'), 'abc1234\n')
    GATE = path.join(H, 'ci-gate.sh')
    fs.writeFileSync(GATE, src.replace('cd /opt/muslimscc', `cd '${shPath(path.join(H, 'opt'))}'`), { mode: 0o755 })
    stub('docker', `if [ "$1" = compose ]; then echo cid0123; exit 0; fi
if [ "$1" = exec ]; then c=$(printf '%s' "$6" | sed "s#/data/#${shPath(H)}/data/#g"); exec sh -c "$c"; fi
exit 9`)
    stub('logger', 'exit 0')
  })
  afterAll(() => { fs.rmSync(H, { recursive: true, force: true }) })
  const run = (cmd, input) => {
    const r = spawnSync('sh', [GATE], { input, env: { ...process.env, PATH: `${path.join(H, 'bin')}${path.delimiter}${process.env.PATH}`, SSH_ORIGINAL_COMMAND: cmd }, encoding: 'utf8', timeout: 60000 })
    return { code: r.status, out: `${r.stdout}${r.stderr}` }
  }
  const has = (f) => fs.existsSync(path.join(H, 'data/ig-cards', f))
  it('meta + mp4 yazılır; yararsız id / tarix / MP4 olmayan / JSON olmayan rədd', () => {
    expect(run('longfilm-meta 2027-01-02 l3-123', JSON.stringify(META)).code).toBe(0)
    expect(run('longfilm 2027-01-02 l3-123', MP4).code).toBe(0)
    expect(has('2027-01-02-long-l3-123.json') && has('2027-01-02-long-l3-123.mp4')).toBe(true)
    expect(FILMS.parseLongMeta(fs.readFileSync(path.join(H, 'data/ig-cards/2027-01-02-long-l3-123.json'), 'utf8'))?.id).toBe('l3-123')
    for (const cmd of ['longfilm 2027-13-02 l3-123', 'longfilm 2027-01-02 ../x', 'longfilm 2027-01-02 L3', 'longfilm 2027-01-02 a;id']) expect(run(cmd, MP4).code, cmd).toBe(1)
    expect(run('longfilm 2027-01-03 l3-123', Buffer.alloc(20000, 2)).out).toMatch(/MP4 deyil/)
    expect(run('longfilm-meta 2027-01-03 l3-123', Buffer.from('not json')).out).toMatch(/JSON deyil/)
    expect(has('2027-01-03-long-l3-123.mp4')).toBe(false)
  })
  it('longfilm-thumb: JPEG yazılır (atomik); JPEG olmayan, çox kiçik, yararsız id rədd', () => {
    const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(4096, 7)])
    const r = run('longfilm-thumb 2027-01-02 l3-123', JPG)
    expect(r.code, r.out).toBe(0)
    expect(fs.readFileSync(path.join(H, 'data/ig-cards/2027-01-02-long-l3-123.jpg')).equals(JPG)).toBe(true)
    expect(run('longfilm-thumb 2027-01-04 l3-123', Buffer.alloc(4096, 2)).out).toMatch(/JPEG deyil/)
    expect(run('longfilm-thumb 2027-01-04 l3-123', JPG.subarray(0, 500)).code).toBe(1)
    expect(run('longfilm-thumb 2027-01-04 ../x', JPG).code).toBe(1)
    expect(run('longfilm-thumbs 2027-01-04 l3-123', JPG).code).toBe(1)
    expect(has('2027-01-04-long-l3-123.jpg')).toBe(false)
  })
})

// ── Workflow-lar: iki qatlı açar ──
describe('longfilm workflow-ları', () => {
  const rd = (f) => fs.readFileSync(path.join(ROOT, '.github/workflows', f), 'utf8')
  it('render + push yalnız SOCIAL_DAILY_LONGFILM=1 ilə; seqment / concat / yoxlama / buraxılış', () => {
    const r = rd('longfilm-render.yml'), p = rd('longfilm.yml')
    expect(r).toMatch(/if: vars\.SOCIAL_DAILY_LONGFILM == '1'/)
    expect(r).toContain('--from-frame "$A" --to-frame "$B"')
    expect(r).toContain('scripts/film/assemble.mjs')
    expect(r).toMatch(/>= 120/)
    expect(r).toContain('-le 104857600')
    expect(r).toContain('gh release upload films "$OUT" "$META"')
    expect(r).toContain('scripts/film/thumb.mjs --video "$OUT" --meta "$META" --out "$THUMB"')
    expect(p).toContain('ssh prod "longfilm-thumb $D $ID" < long.jpg')
    expect(r).not.toMatch(/ssh prod/)
    expect(p).toMatch(/if: vars\.SOCIAL_DAILY_LONGFILM == '1' && \(github\.event_name == 'workflow_dispatch' \|\| github\.event\.workflow_run\.conclusion == 'success'\)/)
    expect(p).toContain('workflows: ["Long film render (CI)"]')
    expect(p).toContain('ssh prod "longfilm-meta $D $ID" < long.json && ssh prod "longfilm $D $ID" < long.mp4')
    for (const w of [r, p]) { expect(w).not.toMatch(/\r/); expect(w).not.toMatch(/uses: [^@\n]+@v\d/) }
  })
})
