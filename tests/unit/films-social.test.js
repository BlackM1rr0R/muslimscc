// Film rejimi (server/films.js, SOCIAL_FILMS_ONLY=1): Instagram / YouTube / TikTok yalnız animasiyalı filmləri paylaşır,
// köhnə gündəlik postlar (şəkil, story, karusel, Ramazan, hədis / dua videoları) dayanır. Şəbəkə yoxdur: fetch saxtadır.
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require } from './server-helpers.js'
import { SEERAH_FILMS, TAFSIR } from '../../scripts/film/films.mjs'

const { openDb } = require('../../server/db.js')
const FILMS = require('../../server/films.js')
const ig = require('../../server/instagram.js')
const { createTikTok } = require('../../server/tiktok.js')
const REEL = require('../../server/instagramReel.js')

const film = FILMS.FILMS[0], silent = { error() {}, warn() {}, log() {} }
const at = (day, hhmm) => Date.parse(`${day}T${hhmm}:30+04:00`)
const next = (day) => new Date(Date.parse(`${day}T00:00:00Z`) + 864e5).toISOString().slice(0, 10)
const ENV = { SOCIAL_FILMS_ONLY: '1', IG_ENABLED: '1', IG_ACCESS_TOKEN: 'IGAAtesttoken0123456789abcdefABCDEF', IG_USER_ID: '17841400000000001', IG_CAROUSEL: '1', IG_CAROUSEL_DAY: '6', IG_RAMADAN_SERIES: '1' }

let dir, db
afterEach(() => { try { db.close() } catch { /* */ } if (dir) fs.rmSync(dir, { recursive: true, force: true }); dir = null })
function setup() { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-film-')); db = openDb(path.join(dir, 't.db')); return path.join(dir, 'ig-cards') }
function fakeMp4(ms = 48130) {
  const ftyp = Buffer.alloc(16); ftyp.writeUInt32BE(16, 0); ftyp.write('ftypisom', 4, 'latin1')
  const mvhd = Buffer.alloc(108); mvhd.writeUInt32BE(108, 0); mvhd.write('mvhd', 4, 'latin1'); mvhd.writeUInt32BE(1000, 20); mvhd.writeUInt32BE(ms, 24)
  const moov = Buffer.concat([Buffer.alloc(8), mvhd]); moov.writeUInt32BE(moov.length, 0); moov.write('moov', 4, 'latin1')
  return Buffer.concat([ftyp, moov, Buffer.alloc(4096, 7)])
}
function put(cardDir, day, ref) {
  fs.mkdirSync(cardDir, { recursive: true })
  fs.writeFileSync(path.join(cardDir, `${day}-reel.mp4`), fakeMp4()); fs.writeFileSync(path.join(cardDir, `${day}-reel.json`), JSON.stringify({ ref, audio: 'alafasy', lang: 'en' }))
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
const mkIg = (cardDir, now, fetchImpl) => ig.createInstagram({ db, cardDir, env: ENV, now, fetchImpl, sleep: async () => {}, log: silent, render: async () => Buffer.from('x') })

describe('film kataloqu', () => {
  it('caption-dakı ayə və təfsir filmin öz mətnidir; hər film ayrı gündədir', async () => {
    for (const f of FILMS.FILMS) {
      const s = await SEERAH_FILMS[f.id]('en')
      expect(f.verse).toBe(s.verse.tr); expect(TAFSIR[f.id].lines).toContain(f.tafsir); expect(f.ref).toBe(`${s.verse.s}:${s.verse.a}`)
      expect(FILMS.caption(f).length).toBeLessThan(2200)
    }
    expect(new Set(FILMS.FILMS.map((f) => f.day)).size).toBe(FILMS.FILMS.length)
  })
  it('server meta-nı qəbul edir', () => { expect(REEL.parseMeta({ ref: film.ref, audio: 'alafasy', lang: 'en' })?.ref).toBe(film.ref) })
})

describe('Instagram — yalnız film', () => {
  it('bütün gün ərzində köhnə postların heç biri getmir, film bir dəfə dərc olunur', async () => {
    const dirC = setup(), g = graph(); let t = at(film.day, '00:00'); put(dirC, film.day, film.ref)
    const m = mkIg(dirC, () => t, g)
    for (let h = 0; h < 24; h++) for (const mm of ['00', '30']) { t = at(film.day, `${String(h).padStart(2, '0')}:${mm}`); await m.tick() }
    const rows = db.raw ? db.raw.prepare('SELECT format, status, item FROM instagram_posts').all() : db.prepare('SELECT format, status, item FROM instagram_posts').all()
    expect(rows.map((r) => ({ ...r }))).toEqual([{ format: 'reel', status: 'published', item: `film:${film.id}` }])
    expect(g.calls.filter((c) => /media_publish/.test(c.path))).toHaveLength(1)
    expect(decodeURIComponent(g.calls.map((c) => c.body).join('').replaceAll('+', ' '))).toContain(film.title)
  })
  it('film olmayan gündə və köhnə reel faylında susur', async () => {
    const dirC = setup(), g = graph(), day = next(film.day); put(dirC, day, '33:3')
    const m = mkIg(dirC, () => at(day, '18:01'), g)
    expect(await m.tick()).toBe(0); expect(g.calls).toHaveLength(0)
    expect((await m.status()).next).toBeNull()
  })
})

describe('TikTok (əl ilə) və YouTube mənbəyi', () => {
  it('panel yalnız filmi göstərir; ertəsi gün də son film qalır', async () => {
    const dirC = setup(); put(dirC, film.day, film.ref); const later = next(next(film.day))
    const tt = createTikTok({ db, cardDir: dirC, env: { SOCIAL_FILMS_ONLY: '1' }, now: () => at(later, '12:00'), fetchImpl: async () => { throw new Error('şəbəkə olmamalıdır') }, log: silent })
    const d = await tt.manualData()
    expect(d.day).toBe(film.day); expect(d.items).toHaveLength(1)
    expect(d.items[0]).toMatchObject({ file: `${film.day}-reel.mp4`, caption: FILMS.caption(film) })
    expect(tt.setManual({ day: d.day, slot: 'ayah', posted: true })).toMatchObject({ ok: true })
    expect(tt.mediaDay(later)).toBe(film.day); expect(tt.mediaInfo(film.day, 'hadith')).toBeNull()
  })
  it('son filmin faylı təmizlənmir, köhnə reel təmizlənir', () => {
    const dirC = setup(); put(dirC, film.day, film.ref); put(dirC, '2026-12-01', '33:3')
    mkIg(dirC, () => at(film.day, '12:00') + 60 * 864e5, graph()).purgeCards()
    expect(fs.readdirSync(dirC).sort()).toEqual([`${film.day}-reel.json`, `${film.day}-reel.mp4`])
  })
})

describe('iş qaydaları (GitHub Actions)', () => {
  it('qurulmamış dəyişən film rejimidir: şərt mətnlə müqayisə olunur (null == \'0\' tələsi)', async () => {
    const { readFileSync } = await import('node:fs')
    const wf = (n) => readFileSync(new URL(`../../.github/workflows/${n}.yml`, import.meta.url), 'utf8')
    // film.yml HİBRİD günlük filmlər üçün SOCIAL_DAILY_FILMS=1 ilə işləyir (köhnə tək-film SOCIAL_FILMS_ONLY deyil)
    expect(wf('film')).toContain("vars.SOCIAL_DAILY_FILMS == '1'")
    expect(wf('ig-reel')).toContain("if: format('{0}', vars.SOCIAL_FILMS_ONLY) == '0'")
  })
})
