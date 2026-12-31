// Həftənin sualı (server/instagramQuiz.js), WhatsApp mətni və onPublished (server/instagram.js). Şəbəkə yoxdur: fetch saxtadır.
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require, express, listen } from './server-helpers.js'
import { SURAH_TABLE } from '../../src/data/mushafIndex.js'
import { getSurahLocal } from '../../src/data/surahNamesAz.js'

const { openDb } = require('../../server/db.js')
const ig = require('../../server/instagram.js')
const QUIZ = require('../../server/instagramQuiz.js')

const ENV = { IG_ENABLED: '1', IG_ACCESS_TOKEN: 'IGAAtesttoken0123456789abcdefABCDEF', IG_USER_ID: '17841400000000001', IG_RAMADAN: '0' }
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9])
const silent = { error: () => {}, warn: () => {}, log: () => {} }
const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const WED = Date.parse('2027-01-13T08:00:30Z')          // çərşənbə 12:00 Bakı
const DAY = 864e5

let dir, db, srv
afterEach(async () => {
  if (srv) await srv.close()
  if (db) db.close()
  if (dir) fs.rmSync(dir, { recursive: true, force: true })
  srv = db = dir = null
})
/** ayahFail — ayə mənbəyi cavab vermir */
function mk(env, clock, { publishFail = false, ayahFail = false, onPublished } = {}) {
  if (!db) { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-quiz-')); db = openDb(path.join(dir, 't.db')) }
  const media = [], texts = []
  const fetchImpl = async (url, o = {}) => {
    const u = new URL(String(url)), r = (status, body) => ({ ok: status === 200, status, json: async () => body })
    if (u.hostname === 'api.alquran.cloud') {
      if (ayahFail) return r(500, {})
      const m = /ayah\/(\d+):(\d+)\/editions\/(.+)$/.exec(u.pathname)
      return r(200, { code: 200, data: m[3].split(',').map((id) => ({ edition: { identifier: id }, surah: { number: +m[1], englishName: 'Al-Test', name: 'سورة' }, numberInSurah: +m[2], text: id === 'quran-uthmani' ? 'بِسْمِ ٱللَّهِ' : `TEXT-${id}` })) })
    }
    if (u.pathname.endsWith('/media')) { media.push(new URLSearchParams(o.body)); return r(200, { id: '1001' }) }
    if (u.pathname.endsWith('/media_publish')) return publishFail ? r(400, { error: { code: 100 } }) : r(200, { id: '9001' })
    return r(200, { status_code: 'FINISHED', id: '1001' })
  }
  const m = ig.createInstagram({
    db, cardDir: path.join(dir, 'cards'), env: { ...ENV, ...env }, publicOrigin: 'https://muslims.cc', now: () => clock.t, fetchImpl, onPublished,
    sleep: async () => {}, log: silent, pollMs: 0, render: async () => JPEG, renderText: async (c, o) => { texts.push({ c, o }); return JPEG },
  })
  return { m, media, texts }
}
const ON = { SOCIAL_FILMS_ONLY: '1', IG_WEEKLY_QUESTION: '1' }

describe('həftənin sualı — məlumat', () => {
  it('surə adları və ayə sayları saytın cədvəlləri ilə eynidir', () => {
    for (let n = 1; n <= 114; n++) {
      for (const l of ['az', 'ru', 'tr']) expect(QUIZ.NAMES[l][n - 1]).toBe((getSurahLocal(n, l) || {}).name || getSurahLocal(n, l))
      expect(QUIZ.NAMES.ar[n - 1]).toBe(SURAH_TABLE[n - 1][4])
    }
    for (const l of LANGS) {
      const q = QUIZ.byKey('quiz:ayahs:2', l)
      expect(JSON.stringify(QUIZ.cardContent(q, l, { answer: true }))).toContain('286')
      expect(JSON.stringify(QUIZ.cardContent(q, l))).not.toContain('286')        // sual kartında cavab yoxdur
    }
  })
  it('seçim determinikdir; yararsız açar → null', () => {
    expect(QUIZ.keyFor('2027-01-13')).toBe(QUIZ.keyFor('2027-01-13'))
    expect(QUIZ.keyFor('2027-01-13')).not.toBe(QUIZ.keyFor('2027-01-20'))
    for (const k of ['quiz:ayahs:115', 'quiz:month:13', 'quiz:x:1', '', null]) expect(QUIZ.byKey(k, 'az')).toBeNull()
  })
})

describe('həftənin sualı — story-lər', () => {
  it('susmaya görə sönülü', async () => {
    const { m, media } = mk({ SOCIAL_FILMS_ONLY: '1' }, { t: WED })
    expect(m.status().quiz.enabled).toBe(false)
    await m.tick()
    expect(media).toHaveLength(0)
  })
  it('film rejimində də işləyir: çərşənbə sual, ertəsi gün həmin sualın cavabı; hərəsi bir dəfə; story-də caption yoxdur', async () => {
    const clock = { t: WED }
    const seen = []
    const { m, media, texts } = mk(ON, clock, { onPublished: (p) => seen.push(p) })
    expect(await m.tick()).toBe(1)
    expect(await m.tick()).toBe(0)
    clock.t += DAY
    expect(await m.tick()).toBe(1)
    clock.t += DAY
    expect(await m.tick()).toBe(0)
    expect(media.map((b) => [b.get('media_type'), b.get('image_url'), b.get('caption')])).toEqual([
      ['STORIES', 'https://muslims.cc/api/ig/card/2027-01-13-quiz-q-story.jpg', null], ['STORIES', 'https://muslims.cc/api/ig/card/2027-01-14-quiz-a-story.jpg', null]])
    const q = QUIZ.byKey(QUIZ.keyFor('2027-01-13'), 'az')
    expect(texts.map((x) => x.c)).toEqual([QUIZ.cardContent(q, 'az', { answer: false }), QUIZ.cardContent(q, 'az', { answer: true })])
    expect(texts[0].o.format).toBe('story')
    expect(seen).toHaveLength(0)                                                // story-lər digər kanallara getmir
  })
  it('sual dərc olunmayıbsa cavab da getmir', async () => {
    const clock = { t: WED }
    const { m, media } = mk(ON, clock, { publishFail: true })
    await m.tick()
    const n = media.length
    clock.t += DAY
    await m.tick()
    expect(media).toHaveLength(n)
  })
})

describe('onPublished', () => {
  it('feed kartı ötürülür (story yox); oradakı xəta dərcə təsir etmir', async () => {
    const seen = []
    const { m } = mk({}, { t: Date.parse('2027-01-13T04:00:30Z') }, { onPublished: (p) => { seen.push(p); throw new Error('x') } })
    expect(await m.tick()).toBe(2)                                              // feed + story
    expect(seen).toHaveLength(1)
    expect(seen[0]).toMatchObject({ day: '2027-01-13', type: 'image', files: ['2027-01-13-0-feed.jpg'] })
    expect(seen[0].caption).toContain('TEXT-')
    expect(seen[0].short).not.toContain('TEXT-')
    expect(seen[0].short.length).toBeLessThan(500)
  })
})

describe('WhatsApp mətni', () => {
  const app = async (m, role) => {
    const a = express()
    a.use('/api', m.adminRouter({ requireAdmin: (req, res, next) => { req.adminUser = { id: 'a1', via: 'session' }; next() }, adminRoleOf: () => role }))
    srv = await listen(a)
    return (q) => fetch(`${srv.url}/api/admin/instagram/whatsapp${q}`)
  }
  it('5 dil: qalın başlıq, ərəbcə, tərcümə, _istinad_, saytın dilinə uyğun keçid; heç nə dərc olunmur', async () => {
    const { m, media } = mk({}, { t: WED })
    const get = await app(m, 'admin')
    for (const l of LANGS) {
      const j = await (await get(`?lang=${l}`)).json()
      expect(j.items.map((x) => x.kind).slice(0, 2)).toEqual(['ayah', 'hadith'])
      expect(j.items).toHaveLength(3)
      for (const it of j.items) {
        expect(it.text).toMatch(/^\*[^*\n]+\*\n\n/)
        expect(it.text).toContain(l === 'az' ? 'https://muslims.cc/' : `https://muslims.cc/${l}/`)
        expect(it.text).not.toMatch(/undefined|null|\[object/)
      }
      expect(j.items[0].text).toContain('بِسْمِ ٱللَّهِ')
    }
    expect(media).toHaveLength(0)
    expect((await get('?lang=xx')).status).toBe(400)
  })
  it('ayə mənbəyi cavab vermirsə qalanları göstərilir', async () => {
    const { m } = mk({}, { t: WED }, { ayahFail: true })
    const j = await (await (await app(m, 'admin'))('?lang=en')).json()
    expect(j.items.some((x) => x.kind === 'ayah')).toBe(false)
    expect(j.items.length).toBeGreaterThan(0)
  })
  it('moderator → 403', async () => {
    const { m } = mk({}, { t: WED })
    expect((await (await app(m, 'moderator'))('?lang=az')).status).toBe(403)
  })
})
