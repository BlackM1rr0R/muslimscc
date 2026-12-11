// Server: Instagram Ramazan seriyası (server/instagramRamadanSeries.js, server/instagram.js → ramadanSeriesTick).
// Gün xəritəsi (Ramazandan əvvəlki 3 gün + Ramazanın günləri, 29/30 gün), elementlər saytın məlumatında var və mətn
// OLDUĞU KİMİ götürülür (hədis — daily-hadith-data, dua — instagram-data / Ramazan bələdçisi, ayə — alquran.cloud),
// IG_RAMADAN_SERIES susmaya görə sönülüdür, bir dəfə dərc, sığmayan element → ehtiyat.
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require, express, listen } from './server-helpers.js'
import { RAMADAN_GUIDE } from '../../src/data/ramadanGuide.js'
import { ramadanRange } from '../../src/utils/ramadanRange.js'
import { ramadanDayLabel } from '../../src/utils/ramadan.js'

const { openDb } = require('../../server/db.js')
const ig = require('../../server/instagram.js')
const RS = require('../../server/instagramRamadanSeries.js')
const dailyHadith = require('../../server/daily-hadith.js')
const dailyAyah = require('../../server/daily-ayah.js')
const IG_DATA = require('../../server/instagram-data.js')

const TOKEN = 'IGAAtesttoken0123456789abcdefABCDEF'
const USER = '17841400000000001'
const ENV = { IG_ENABLED: '1', IG_ACCESS_TOKEN: TOKEN, IG_USER_ID: USER, IG_LANG: 'az', IG_CAPTION_LANGS: 'az,en', IG_SLOTS: '08:00', IG_RAMADAN: '0' }
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9])
const silent = { error: () => {}, warn: () => {}, log: () => {} }
const baku = (iso) => Date.parse(`${iso}+04:00`)

let dir, dbs = []
afterEach(() => {
  for (const d of dbs) { try { d.close() } catch { /* */ } }
  dbs = []
  if (dir) fs.rmSync(dir, { recursive: true, force: true })
  dir = null
})
function setup() {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-igrs-'))
  const db = openDb(path.join(dir, 'test.db'))
  dbs.push(db)
  return { db, cardDir: path.join(dir, 'ig-cards') }
}

function fakeFetch() {
  const calls = []
  let n = 0
  const fn = async (url, opts = {}) => {
    const u = new URL(String(url))
    if (u.hostname === 'api.alquran.cloud') {
      const m = /ayah\/(\d+):(\d+)\/editions\/(.+)$/.exec(u.pathname)
      const [s, a] = [Number(m[1]), Number(m[2])]
      // 97:3 az — nəşrdəki kimi sonda tərcüməçinin mötərizəli qeydi (AYAH_TRIM)
      const txt = (id) => (id === 'quran-uthmani' ? 'بِسْمِ ٱللَّهِ' : id === 'az.mammadaliyev' && s === 97 && a === 3 ? `TEXT-${id}-97:3 xeyirlidir! ${fn.azNote}` : `TEXT-${id}-${s}:${a}`)
      const data = m[3].split(',').map((id) => ({ edition: { identifier: id }, surah: { number: s, englishName: 'Al-Baqara', name: 'سورة' }, numberInSurah: a, text: txt(id) }))
      return { ok: true, status: 200, json: async () => ({ code: 200, data }) }
    }
    calls.push({ method: opts.method, url: u, body: opts.body ? new URLSearchParams(opts.body) : null })
    const reply = (status, body) => ({ ok: status === 200, status, json: async () => body })
    if (opts.method === 'POST' && u.pathname.endsWith(`/${USER}/media`)) return reply(200, { id: String(1000 + (++n)) })
    if (opts.method === 'GET' && /^\/v\d+\.\d+\/\d+$/.test(u.pathname)) return reply(200, { status_code: 'FINISHED' })
    if (opts.method === 'POST' && u.pathname.endsWith(`/${USER}/media_publish`)) return reply(200, { id: String(9000 + n) })
    throw new Error('unexpected fetch ' + u)
  }
  fn.calls = calls
  fn.azNote = '(O, ramazan ayının on doqquzuna, iyirmi birinə, iyirmi üçünə, iyirmi beşinə, bir rəvayətə görə isə iyirmi yeddisinə təsadüf edir).'
  return fn
}

const mk = (db, cardDir, { now = () => baku('2027-02-08T16:05:00'), env = {}, fetchImpl = fakeFetch(), render = async () => JPEG } = {}) => ig.createInstagram({
  db, cardDir, env: { ...ENV, ...env }, publicOrigin: 'https://muslims.cc', now, fetchImpl, sleep: async () => {}, log: silent, pollMs: 0,
  render, checkArabic: () => [],
})

const guideDuaBlocks = () => RAMADAN_GUIDE.flatMap((s) => (s.blocks || []).filter((b) => b.t === 'dua').map((b) => ({ sec: s.id, b })))

describe('Ramazan seriyası — gün xəritəsi', () => {
  it('Ramazan 1448: gözlənilən başlanğıc 2027-02-08 (saytın ramadanRange-i ilə eyni), 29 gün', () => {
    expect(ramadanRange(1448)).toMatchObject({ s: '2027-02-08', e: '2027-03-08', days: 29 })
    expect(RS.seriesDay('2027-02-04')).toBeNull()
    expect(RS.seriesDay('2027-02-05')).toMatchObject({ phase: 'before', n: 3, year: 1448, start: '2027-02-08', days: 29 })
    // 2026-12-11: hədisi HadeethEnc tərcüməsi olmayan günlər (null) dərc olunmur — 2 və 1 gün qalmış, 2-ci gün və s.
    expect(RS.seriesDay('2027-02-06')).toBeNull()
    expect(RS.seriesDay('2027-02-07')).toBeNull()
    expect(RS.seriesDay('2027-02-08')).toMatchObject({ phase: 'ramadan', n: 1, item: RS.DAYS[0] })
    expect(RS.seriesDay('2027-02-27')).toMatchObject({ phase: 'ramadan', n: 20, item: { kind: 'ayah', ref: '97:1-3' } })
    expect(RS.seriesDay('2027-02-09')).toBeNull()
    expect(RS.seriesDay('2027-03-05')).toMatchObject({ n: 26, item: { kind: 'dua', id: 84 } })
    expect(RS.seriesDay('2027-03-07')).toMatchObject({ phase: 'ramadan', n: 28 })
    expect(RS.seriesDay('2027-03-08')).toBeNull()
    expect(RS.seriesDay('2027-03-09')).toBeNull()
    expect(RS.seriesDay('2026-12-10')).toBeNull()
    expect(RS.seriesDay('2027-02-30')).toBeNull()
    expect(RS.seriesDay('bad')).toBeNull()
  })

  it('29 günlük ayda 18 post, 30 günlük ayda (1447) 19 — boş (null) günlər dərc olunmur, 30-cu gün yalnız ay 30 gündürsə', () => {
    const nulls = RS.DAYS.filter((x) => !x).length
    expect(nulls).toBe(12)
    const p48 = RS.seriesPlan(1448)
    expect(p48).toHaveLength(1 + 29 - nulls)
    expect(p48[0].date).toBe('2027-02-05')
    expect(p48.at(-1)).toMatchObject({ date: '2027-03-07', n: 28 })
    expect(ramadanRange(1447).days).toBe(30)
    const p47 = RS.seriesPlan(1447)
    expect(p47).toHaveLength(1 + 30 - nulls)
    expect(p47.at(-1)).toMatchObject({ date: '2026-03-19', n: 30, item: RS.DAYS[29] })
    expect(RS.seriesPlan(1300)).toEqual([])
    // Hər gün tək, tarixlər ardıcıl
    const dates = p47.map((d) => d.date)
    expect(new Set(dates).size).toBe(dates.length)
  })

  it('başlıq — saytın ifadələri (ramadanDayLabel, "N gün qaldı"), bütöv cümlə', () => {
    for (const L of ['az', 'en', 'ru', 'tr', 'ar']) {
      expect(RS.titleFor(RS.seriesDay('2027-02-11'), L)).toBe(ramadanDayLabel(4, L))
      expect(RS.titleFor({ phase: 'ramadan', n: 5 }, L)).toBe(ramadanDayLabel(5, L))
    }
    expect(RS.titleFor({ phase: 'before', n: 1 }, 'en')).toBe('1 day until Ramadan')
    expect(RS.titleFor(RS.seriesDay('2027-02-05'), 'en')).toBe('3 days until Ramadan')
    expect(RS.titleFor(RS.seriesDay('2027-02-05'), 'az')).toBe('Ramazana 3 gün qaldı')
  })

  it('ehtiyat namizədlər: qonşu günlər fərqli ehtiyatla başlayır, siyahı bitəndə null', () => {
    const a = RS.seriesDay('2027-02-08'), b = RS.seriesDay('2027-02-09')
    expect(RS.candidateFor(a, 0)).toBe(a.item)
    expect(RS.candidateFor(a, 1)).not.toEqual(RS.candidateFor(b, 1))
    expect(RS.candidateFor(a, RS.RESERVE.length + 1)).toBeNull()
  })
})

describe('Ramazan seriyası — elementlər saytın verbatim məlumatıdır', () => {
  it('heç bir element təkrarlanmır; hər biri saytın məlumatında var', () => {
    const keys = RS.allItems().map(RS.itemKey)
    expect(new Set(keys).size).toBe(keys.length)
    expect(RS.DAYS).toHaveLength(30)
    expect(Object.keys(RS.BEFORE).sort()).toEqual(['3'])
    for (const it of RS.allItems()) {
      if (it.kind === 'ayah') expect(dailyAyah.parseRef(it.ref), it.ref).toBeTruthy()
      else if (it.kind === 'hadith') {
        const h = dailyHadith.LIST.find((x) => x.id === it.id)
        expect(h, `hadith ${it.id}`).toBeTruthy()
        // Yalnız Buxari / Müslim ("Səhih" qaydası) və bütün dillərdə saytın mətni
        expect(ig.isBukhariMuslim(h.src.az), `hadith ${it.id} ${h.src.az}`).toBe(true)
        for (const L of ['ar', 'az', 'en', 'ru', 'tr']) expect(h.t[L], `hadith ${it.id} ${L}`).toBeTruthy()
        // Tərcümə yalnız HadeethEnc.com — id daily-hadith-data-da
        expect(h.he, `hadith ${it.id} he`).toBeTruthy()
      } else if (it.kind === 'dua') {
        const d = IG_DATA.duas.find((x) => x.id === it.id)
        expect(d, `dua ${it.id}`).toBeTruthy()
        for (const L of ['az', 'en', 'ru', 'tr']) expect(d.t[L], `dua ${it.id} ${L}`).toBeTruthy()
      } else if (it.kind === 'gdua') expect(RS.guideDua(it.id), `gdua ${it.id}`).toBeTruthy()
      else throw new Error(`naməlum növ ${it.kind}`)
    }
  })

  it('bələdçi duaları src/data/ramadanGuide.js ilə hərfbəhərf eynidir (ərəbcə, tərcümə, mənbə)', () => {
    const blocks = guideDuaBlocks()
    expect(blocks.length).toBe(RS.DATA.guideDuas.length)
    for (const { sec, b } of blocks) {
      const d = RS.guideDua(sec)
      expect(d.ar).toBe(b.ar)
      for (const L of ['az', 'en', 'ru', 'tr']) expect(d.t[L]).toBe(b.text[L])
      for (const L of ['az', 'en', 'ru', 'tr', 'ar']) expect(d.src[L]).toBe(b.src[L])
      for (const L of ['az', 'en', 'ru', 'tr']) {
        const c = ig.guideDuaContent(L, d, 'https://muslims.cc')
        expect(c).toMatchObject({ kind: 'dua', key: `gdua:${sec}`, ar: b.ar, text: b.text[L], ref: b.src[L] })
        expect(c.link).toBe(`https://muslims.cc${L === 'az' ? '' : `/${L}`}/ramadan#rp-g-${sec}`)
      }
      expect(ig.guideDuaContent('ar', d, '')).toMatchObject({ ar: b.ar, text: '', ref: b.src.ar })
    }
  })

  it('seriyanın hər günü kartı və caption-u saytın mətni ilə qurulur (hədis / dua dəyişdirilmir)', async () => {
    const { db, cardDir } = setup()
    const igr = mk(db, cardDir)
    for (const d of RS.seriesPlan(1447)) {
      const p = await igr.prepareRamadanSeries(d.date, { lang: 'az' })
      expect(p, d.date).toBeTruthy()
      expect(p.primary).toBe(true)
      expect(p.key).toBe(`rseries:1447:${d.phase === 'before' ? 'b' : 'd'}${d.n}`)
      expect(p.content.title).toBe(RS.titleFor(d, 'az'))
      const en = p.content.variant('en')
      expect(en.title).toBe(RS.titleFor(d, 'en'))
      const it = d.item
      if (it.kind === 'hadith') {
        const h = dailyHadith.LIST.find((x) => x.id === it.id)
        expect(p.content).toMatchObject({ key: `hadith:${h.id}`, ar: h.t.ar, text: h.t.az, ref: `${h.src.az} · Səhih · ${dailyHadith.heCredit('az')}` })
        expect(en).toMatchObject({ ar: h.t.ar, text: h.t.en, ref: `${h.src.en} · Sahih · ${dailyHadith.heCredit('en')}` })
        expect(p.caption).toContain(h.t.ar)
        expect(p.caption).toContain(`${h.t.az}\n—\n${h.t.en}`)
      } else if (it.kind === 'dua') {
        const x = IG_DATA.duas.find((v) => v.id === it.id)
        expect(p.content).toMatchObject({ key: `dua:${x.id}`, ar: x.ar, text: x.t.az })
        expect(p.caption).toContain(x.ar)
        expect(p.caption).toContain(x.t.en)
      } else if (it.kind === 'gdua') {
        const x = RS.guideDua(it.id)
        expect(p.content).toMatchObject({ ar: x.ar, text: x.t.az, ref: x.src.az })
        expect(p.caption).toContain(x.t.en)
      } else {
        const pk = dailyAyah.parseRef(it.ref)
        expect(p.content.key).toBe(`ayah:${it.ref}`)
        expect(p.content.text).toContain(`TEXT-az.mammadaliyev-${pk.s}:${pk.a}`)
        expect(p.content.text).not.toContain('ramazan ayının')
        expect(p.caption).not.toContain('ramazan ayının')
      }
      expect(p.caption.split('\n')[0]).toBe(`${RS.titleFor(d, 'az')}: ${p.content.ref} | ${RS.titleFor(d, 'en')}`)
      // Hər caption-da tarix qeydi (az + en), keçiddən əvvəl
      expect(p.caption).toContain(`${RS.DATE_NOTE.az}\n${RS.DATE_NOTE.en}\n\nSaytda oxuyun: `)
      expect(p.caption).toContain('#muslimscc')
      expect(p.caption).toContain('#ramazan')
      expect(p.caption.length).toBeLessThanOrEqual(ig.CAPTION_MAX)
    }
  })

  it('kart sığmırsa — ehtiyat element (mətn qısaldılmır); heç biri sığmırsa null', async () => {
    const { db, cardDir } = setup()
    const igr = mk(db, cardDir, { render: async (c) => (c.key === 'hadith:62' ? null : JPEG) })
    const p = await igr.prepareRamadanSeries('2027-02-08')
    expect(p.primary).toBe(false)
    expect(RS.RESERVE.map(RS.itemKey)).toContain(p.content.key)
    const none = mk(db, cardDir, { render: async () => null })
    expect(await none.prepareRamadanSeries('2027-02-08')).toBeNull()
    expect(await none.prepareRamadanSeries('2027-04-01')).toBeNull()
  })
})

describe('Ramazan seriyası — 97:3 az qeydi (AYAH_TRIM)', () => {
  it('yalnız sabit nümunə kəsilir; nümunə yoxdursa null (element yararsızdır); başqa dil / ayə dəyişmir', () => {
    const note = '(O, ramazan ayının on doqquzuna, iyirmi birinə, iyirmi üçünə, iyirmi beşinə, bir rəvayətə görə isə iyirmi yeddisinə təsadüf edir).'
    expect(RS.trimAyahText('97:1-3', 'az', `Qədr gecəsi (savab cəhətdən) min aydan daha xeyirlidir! ${note}`)).toBe('Qədr gecəsi (savab cəhətdən) min aydan daha xeyirlidir!')
    expect(RS.trimAyahText('97:1-3', 'az', 'Qədr gecəsi min aydan daha xeyirlidir!')).toBeNull()
    expect(RS.trimAyahText('97:1-3', 'en', 'better than a thousand months (x).')).toBe('better than a thousand months (x).')
    expect(RS.trimAyahText('2:186', 'az', 'mətn (qeyd).')).toBe('mətn (qeyd).')
  })
})

describe('Ramazan seriyası — planlayıcı', () => {
  it('susmaya görə SÖNÜLÜDÜR: IG_RAMADAN_SERIES olmadan Ramazanın günü 16:05-də heç nə dərc olunmur', async () => {
    expect(ig.parseConfig(ENV)).toMatchObject({ ramadanSeries: false, ramadanSeriesTime: '16:00' })
    expect(ig.parseConfig({ ...ENV, IG_RAMADAN_SERIES: '1', IG_RAMADAN_SERIES_TIME: '17:30' })).toMatchObject({ ramadanSeries: true, ramadanSeriesTime: '17:30' })
    expect(ig.parseConfig({ ...ENV, IG_RAMADAN_SERIES: 'yes', IG_RAMADAN_SERIES_TIME: '25:00' })).toMatchObject({ ramadanSeries: false, ramadanSeriesTime: '16:00' })
    const { db, cardDir } = setup()
    const f = fakeFetch()
    const igr = mk(db, cardDir, { fetchImpl: f })
    expect(await igr.tick()).toBe(0)
    expect(f.calls).toHaveLength(0)
    expect(igr.status().ramadanSeries).toMatchObject({ enabled: false, today: { phase: 'ramadan', n: 1, year: 1448 } })
  })

  it('IG_RAMADAN_SERIES=1: vaxtında bir feed postu (caption + alt_text), ikinci dəfə yox; kart marşrutu', async () => {
    const { db, cardDir } = setup()
    const f = fakeFetch()
    let t = baku('2027-02-08T15:59:00')
    const igr = mk(db, cardDir, { fetchImpl: f, now: () => t, env: { IG_RAMADAN_SERIES: '1' } })
    expect(await igr.tick()).toBe(0)
    t = baku('2027-02-08T16:05:00')
    expect(await igr.tick()).toBe(1)
    const media = f.calls.filter((c) => c.method === 'POST' && c.url.pathname.endsWith('/media'))
    expect(media).toHaveLength(1)
    const body = media[0].body
    expect(body.get('media_type')).toBeNull()
    expect(body.get('image_url')).toBe('https://muslims.cc/api/ig/card/2027-02-08-rseries-feed.jpg')
    expect(body.get('caption').split('\n')[0]).toBe(`Ramazanın 1-ci günü: Buxari 38 · Səhih · ${dailyHadith.heCredit('az')} | Day 1 of Ramadan`)
    expect(body.get('alt_text')).toContain('Ramazanın 1-ci günü')
    expect(igr._q.get.get('2027-02-08', ig.RSERIES_SLOT, 'feed')).toMatchObject({ status: 'published', item: 'rseries:1448:d1:hadith:62' })
    t = baku('2027-02-08T16:30:00')
    expect(await igr.tick()).toBe(0)
    expect(f.calls.filter((c) => c.method === 'POST' && c.url.pathname.endsWith('/media'))).toHaveLength(1)
    // 90 dəqiqədən sonra tutmur; seriyadan kənar gün — heç nə
    t = baku('2027-02-09T17:40:00')
    expect(await igr.tick()).toBe(0)
    t = baku('2027-03-20T16:05:00')
    expect(await igr.tick()).toBe(0)

    const app = express()
    app.use('/api', igr.router)
    const srv = await listen(app)
    try {
      const r = await fetch(`${srv.url}/api/ig/card/2027-02-08-rseries-feed.jpg`)
      expect(r.status).toBe(200)
      expect(r.headers.get('content-type')).toBe('image/jpeg')
      expect((await fetch(`${srv.url}/api/ig/card/2027-02-08-rseries-story.jpg`)).status).toBe(404)
    } finally { await srv.close() }
  })

  it('sətir adı və kart adı regex-i', () => {
    expect(ig.RSERIES_NAME_RE.test('2027-02-08-rseries-feed.jpg')).toBe(true)
    expect(ig.RSERIES_NAME_RE.test('../2027-02-08-rseries-feed.jpg')).toBe(false)
    expect(ig.DEFAULT_RSERIES_TIME).toBe('16:00')
  })
})
