// HİBRİD günlük filmlər (SOCIAL_DAILY_FILMS=1): gündə 3 ayə-filmi Reel kimi, KÖHNƏ Stories ilə YANAŞI.
// Caption yalnız yan-fayldakı (sidecar) yoxlanmış mətndən qurulur; şəbəkə / AI yoxdur.
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require } from './server-helpers.js'
import { sidecar } from '../../scripts/film/films.mjs'

const { openDb } = require('../../server/db.js')
const FILMS = require('../../server/films.js')
const QUEUE = require('../../server/film-queue.js')
const ig = require('../../server/instagram.js')
const silent = { error() {}, warn() {}, log() {} }
const at = (day, hhmm) => Date.parse(`${day}T${hhmm}:30+04:00`)
const DAY = '2026-12-28'

let dir, db
afterEach(() => { try { db.close() } catch { /* */ } if (dir) fs.rmSync(dir, { recursive: true, force: true }); dir = null })
function setup() { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-dfilm-')); db = openDb(path.join(dir, 't.db')); return path.join(dir, 'ig-cards') }
function fakeMp4(ms = 24000) {
  const ftyp = Buffer.alloc(16); ftyp.writeUInt32BE(16, 0); ftyp.write('ftypisom', 4, 'latin1')
  const mvhd = Buffer.alloc(108); mvhd.writeUInt32BE(108, 0); mvhd.write('mvhd', 4, 'latin1'); mvhd.writeUInt32BE(1000, 20); mvhd.writeUInt32BE(ms, 24)
  const moov = Buffer.concat([Buffer.alloc(8), mvhd]); moov.writeUInt32BE(moov.length, 0); moov.write('moov', 4, 'latin1')
  return Buffer.concat([ftyp, moov, Buffer.alloc(4096, 7)])
}
function metaFor(day, f) {
  return {
    id: f.id, day, ref: f.ref, title: `Surah Test · ${f.ref}`,
    verse: `Verbatim translation for ${f.ref}.`, tafsir: `Verbatim tafsir sentence for ${f.ref}.`,
    tafsirRef: `Tafsir Ibn Kathir (Abridged), ${f.ref}`, link: f.link, tags: ['#Islam', '#Quran'], coverMs: 20000, audio: 'alafasy',
  }
}
function putFilms(cardDir, day) {
  fs.mkdirSync(cardDir, { recursive: true })
  for (const f of FILMS.dailyForDay(day)) {
    fs.writeFileSync(path.join(cardDir, `${day}-film-${f.id}.mp4`), fakeMp4())
    fs.writeFileSync(path.join(cardDir, `${day}-film-${f.id}.json`), JSON.stringify(metaFor(day, f)))
  }
}
function graph() {
  const calls = []
  const f = async (url, o = {}) => {
    const u = new URL(String(url)); calls.push({ path: u.pathname, body: String(o.body || '') + u.search })
    const j = /media_publish/.test(u.pathname) ? { id: '900' } : /\/media$/.test(u.pathname) ? { id: '800' } : { id: '800', status_code: 'FINISHED' }
    return new Response(JSON.stringify(j), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  return Object.assign(f, { calls })
}
const ENV = {
  SOCIAL_FILMS_ONLY: '0', SOCIAL_DAILY_FILMS: '1', IG_ENABLED: '1',
  IG_ACCESS_TOKEN: 'IGAAtesttoken0123456789abcdefABCDEF', IG_USER_ID: '17841400000000001',
  IG_FILM_TIMES: '09:00,14:00,19:00', IG_RAMADAN: '0',
}
const mkIg = (cardDir, now, fetchImpl) => ig.createInstagram({ db, cardDir, env: ENV, now, fetchImpl, sleep: async () => {}, log: silent, render: async () => Buffer.from('x') })

describe('films.js — günlük film körpüsü', () => {
  it('dailyForDay 3 fərqli id qaytarır, film-queue ilə uyğun; fileBase düzgündür', () => {
    const d = FILMS.dailyForDay(DAY)
    expect(d).toHaveLength(3)
    expect(new Set(d.map((x) => x.id)).size).toBe(3)
    expect(d.map((x) => x.id)).toEqual(QUEUE.forDay(DAY).map((x) => x.id))
    for (const x of d) { expect(QUEUE.byId(x.id)).toBeTruthy(); expect(x.ref).toMatch(/^\d{1,3}:\d{1,3}(-\d{1,3})?$/) }
    expect(FILMS.dailyFileBase(DAY, 'q94-5')).toBe(`${DAY}-film-q94-5`)
  })
  it('parseFilmMeta yaxşı yan-faylı qəbul edir, yararsızı rədd edir', () => {
    const good = metaFor(DAY, FILMS.dailyForDay(DAY)[0])
    expect(FILMS.parseFilmMeta(good)?.id).toBe(good.id)
    expect(FILMS.parseFilmMeta({ ...good, ref: 'xx' })).toBeNull()
    expect(FILMS.parseFilmMeta({ ...good, verse: '' })).toBeNull()
    expect(FILMS.parseFilmMeta({ ...good, tafsir: '' })).toBeNull()
    expect(FILMS.parseFilmMeta({ ...good, audio: 'music' })).toBeNull()
    expect(FILMS.parseFilmMeta({ ...good, link: 'http://x' })).toBeNull()
    expect(FILMS.parseFilmMeta({ ...good, verse: 'x'.repeat(2000) })).toBeNull()
  })
  it('caption yan-fayldakı sözbəsöz mətni + mənbə etiketini daşıyır (< 2200)', () => {
    const m = FILMS.parseFilmMeta(metaFor(DAY, FILMS.dailyForDay(DAY)[0]))
    const cap = FILMS.caption(m, 'https://muslims.cc')
    expect(cap).toContain(m.verse)
    expect(cap).toContain(m.tafsir)
    expect(cap).toContain('Translation: Saheeh International')
    expect(cap).toContain('Recitation: Mishary Rashid Alafasy')
    expect(cap).toContain('Narration: synthetic voice')
    expect(cap.length).toBeLessThan(2200)
  })
})

describe('sidecar (render.mjs → films.mjs)', () => {
  it('tərcüməni verify-dən, təfsiri lines-dan çıxarır (film-queue ilə sinxron)', () => {
    const q = QUEUE.byId('q94-5')
    const film = {
      head: 'SURAH ASH-SHARH · 94:5-6', title: 'Surah Ash-Sharh · 94:5-6', link: '/en/quran/94',
      verse: { ref: 'Quran 94:5-6' }, tafsir: { ref: q.tafsir.ref, lines: q.tafsir.lines },
      verify: [{ type: 'translation', expect: 'For indeed, with hardship [will be] ease.' }, { type: 'tafsir', lines: q.tafsir.lines }],
      time: { outro: 18.5 },
    }
    const sc = sidecar(film, 'q94-5', DAY)
    expect(sc.id).toBe('q94-5'); expect(sc.day).toBe(DAY); expect(sc.ref).toBe('94:5-6')
    expect(sc.verse).toBe('For indeed, with hardship [will be] ease.')
    expect(sc.tafsir).toBe(q.tafsir.lines.join(' '))
    expect(sc.audio).toBe('alafasy'); expect(sc.coverMs).toBe(18500)
    expect(FILMS.parseFilmMeta(sc)?.id).toBe('q94-5')   // sidecar server yoxlamasından keçir
  })
})

describe('Instagram — HİBRİD (film + köhnə məzmun yanaşı)', () => {
  it('3 film 3 slotda Reel kimi dərc olunur; köhnə planlayıcı sönmür', async () => {
    const cardDir = setup(), g = graph(); putFilms(cardDir, DAY)
    let t = at(DAY, '00:00'); const m = mkIg(cardDir, () => t, g)
    for (let h = 0; h < 24; h++) for (const mm of ['00', '30']) { t = at(DAY, `${String(h).padStart(2, '0')}:${mm}`); await m.tick() }
    const raw = db.raw || db
    const rows = raw.prepare("SELECT slot, format, status, item FROM instagram_posts WHERE slot LIKE 'film-%' ORDER BY slot").all().map((r) => ({ ...r }))
    const ids = FILMS.dailyForDay(DAY).map((f) => f.id)
    expect(rows).toEqual([
      { slot: 'film-0', format: 'reel', status: 'published', item: `film:${ids[0]}` },
      { slot: 'film-1', format: 'reel', status: 'published', item: `film:${ids[1]}` },
      { slot: 'film-2', format: 'reel', status: 'published', item: `film:${ids[2]}` },
    ])
    expect(g.calls.filter((c) => /media_publish/.test(c.path)).length).toBeGreaterThanOrEqual(3)
    const st = await m.status()
    expect(st.filmsOnly).toBe(false); expect(st.dailyFilms).toBe(true); expect(st.stories).toBe(true)
    expect(st.next).not.toBeNull()                         // köhnə slot planlayıcısı aktivdir (hibrid)
    expect(st.films.slots).toHaveLength(3)
    expect(st.films.slots.every((s) => s.file && s.post && s.post.status === 'published')).toBe(true)
  })
  it('SOCIAL_DAILY_FILMS sönülü olanda film dərc olunmur', async () => {
    const cardDir = setup(), g = graph(); putFilms(cardDir, DAY)
    const env = { ...ENV, SOCIAL_DAILY_FILMS: '0' }
    const m = ig.createInstagram({ db, cardDir, env, now: () => at(DAY, '09:01'), fetchImpl: g, sleep: async () => {}, log: silent, render: async () => Buffer.from('x') })
    await m.tick()
    const raw = db.raw || db
    expect(raw.prepare("SELECT COUNT(*) AS n FROM instagram_posts WHERE slot LIKE 'film-%'").get().n).toBe(0)
  })
})

describe('iş qaydaları + ci-gate (HİBRİD)', () => {
  it('film-render.yml yan-fayl yükləyir + SOCIAL_DAILY_FILMS; film.yml workflow_run + film-meta', async () => {
    const { readFileSync } = await import('node:fs')
    const wf = (n) => readFileSync(new URL(`../../.github/workflows/${n}.yml`, import.meta.url), 'utf8')
    const r = wf('film-render')
    expect(r).toContain('--sidecar')
    expect(r).toContain("vars.SOCIAL_DAILY_FILMS == '1'")
    const f = wf('film')
    expect(f).toContain('workflow_run')
    expect(f).toContain('film-meta $D $ID')
    expect(f).toContain("vars.SOCIAL_DAILY_FILMS == '1'")
  })
  it('ci-gate.sh film + film-meta əmrlərini tanıyır', async () => {
    const { readFileSync } = await import('node:fs')
    const g = readFileSync(new URL('../../infra/ci-gate.sh', import.meta.url), 'utf8')
    expect(g).toContain('film|film-meta)')
    expect(g).toContain('<tarix>-film-<id>')
  })
})
