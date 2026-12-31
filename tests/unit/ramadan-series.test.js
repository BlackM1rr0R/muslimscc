// Ramazan seriyası (server/ramadanSeries.js): günlər, id-lər, SÖZBƏSÖZ mətn, gündə təkrar yoxdur, caption / başlıq.
import { describe, it, expect } from 'vitest'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { require } from './server-helpers.js'
import { ayahLines, sidecar, isMapShort } from '../../scripts/film/films.mjs'

const RS = require('../../server/ramadanSeries.js')
const FQ = require('../../server/film-queue.js')
const SQ = require('../../server/shortmap-queue.js')
const FILMS = require('../../server/films.js')
const SEO = require('../../server/youtube-seo.js')
const SOCIAL = require('../../server/social-seo.js')
const DATA = require('../../server/instagram-ramadan-data.js')
const Y = DATA.years.find((y) => y.y === 1448)
const add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10)
const days = Array.from({ length: 29 }, (_, i) => add(Y.s, i))

describe('Ramazan seriyası: məlumat', () => {
  it('30 gün, sıra ilə; id-lər unikal, serverin id formatında və byId ilə tapılır', () => {
    expect(RS.DAYS.map((d) => d.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
    const ids = RS.DAYS.map((d) => d.id || d.map)
    expect(new Set(ids).size).toBe(30)
    for (const id of ids) { expect(id).toMatch(/^[a-z][a-z0-9-]{1,23}$/); expect(FQ.byId(id)?.id).toBe(id) }
  })
  it('mətn content-reviewer-in təsdiqlədiyi faylla SÖZBƏSÖZ eynidir (r50-data/ramadan-series.json barmaq izi)', () => {
    // Barmaq izi: hər günün [gün, id, surə, ayələr, təfsir sətirləri, hədis sətirləri]. Dəyişərsə — content-reviewer yenidən yoxlamalıdır.
    const flat = RS.DAYS.filter((d) => d.id).map((d) => [d.day, d.id, d.s, d.ayahs, d.lines, d.hadith ? d.hadith.lines : null])
    expect(crypto.createHash('sha256').update(JSON.stringify(flat)).digest('hex')).toBe('1a59027105e3d772a168fcd1d3076a7dc1bc240ca1bd4786ee4a73c2a3d52977')
  })
  it('köhnə növbədəki eyni id-li filmlərin ayəsi və mətni eynidir', () => {
    const same = RS.ITEMS.filter((x) => FQ.QUEUE.some((q) => q.id === x.id))
    expect(same.length).toBeGreaterThanOrEqual(7)
    for (const x of same) { const q = FQ.QUEUE.find((f) => f.id === x.id); expect([q.s, q.ayahs, q.tafsir.lines]).toEqual([x.s, x.ayahs, x.tafsir.lines]) }
  })
  it('hər ayə yerli Qurandadır; istinad və mənbə ünvanı ayəyə uyğundur', () => {
    const Q = JSON.parse(fs.readFileSync(new URL('../../seo-data/quran/quran-uthmani.json', import.meta.url), 'utf8'))
    for (const x of RS.ITEMS) {
      for (const a of x.ayahs) expect(Q.ayahs[x.s - 1][a - 1], x.id).toBeTruthy()
      expect(x.tafsir.api).toBe(`https://api.quran.com/api/v4/tafsirs/169/by_ayah/${x.s}:${x.ayahs[0]}`)
      expect(x.link).toBe(`/en/quran/${x.s}`)
    }
  })
})

describe('Ramazan seriyası: cədvəl', () => {
  it('1448: 29 gün, tarixlər saytın məlumatından', () => {
    expect([Y.s, Y.e]).toEqual(['2027-02-08', '2027-03-08'])
    days.forEach((d, i) => expect(RS.dayOf(d)).toBe(i + 1))
    expect(RS.dayOf(add(Y.s, -1))).toBeNull(); expect(RS.dayOf(add(Y.e, 1))).toBeNull()
  })
  it('hər gün: 1-ci slot seriya filmi, 2-ci və 3-cü xəritə Short-u; gündə təkrar id / hekayə yoxdur', () => {
    days.forEach((d, i) => {
      const f = FQ.forDay(d), first = RS.DAYS[i]
      expect(f).toHaveLength(3)
      expect(f[0].id).toBe(first.id || first.map)
      for (const x of f.slice(1)) { expect(x.kind).toBe('map'); expect(isMapShort(x.id)).toBe(true) }
      expect(new Set(f.map((x) => x.id)).size).toBe(3)
      const st = f.map((x) => x.story).filter(Boolean); expect(new Set(st).size).toBe(st.length)
      expect(FILMS.dailyForDay(d).map((x) => x.id)).toEqual(f.map((x) => x.id))
    })
  })
  it('17-ci gün Bədr xəritəsidir (rotasiyada olan kəsik), günün digər filmləri Bədr hekayəsindən deyil', () => {
    const f = FQ.forDay(days[16])
    expect(f[0].id).toBe('s-l3-123-d'); expect(SQ.live(days[16]).some((c) => c.id === f[0].id)).toBe(true)
    expect(f.slice(1).some((x) => x.story === 'l3-123')).toBe(false)
  })
  it('30-cu gün yalnız ay 30 gün olanda çıxır', () => {
    const d30 = add(Y.s, 29)
    expect(FQ.forDay(d30).every((x) => x.kind === 'map')).toBe(true)
    expect(FQ.forDay(d30, [{ y: 1448, s: Y.s, e: d30 }])[0].id).toBe('q16-18')
  })
  it('Ramazandan kənar rotasiya dəyişməyib (3 xəritə), başqa hicri illərdə seriya yoxdur', () => {
    for (const d of [add(Y.s, -1), add(Y.e, 1), '2027-01-15', '2027-06-01']) expect(FQ.forDay(d).map((x) => x.kind)).toEqual(['map', 'map', 'map'])
    // seriya günündə də 2-ci / 3-cü slot adi rotasiyanın davamıdır (toqquşma yoxdursa)
    const base = FQ.forDay(days[2], []), ser = FQ.forDay(days[2])
    expect(ser.slice(1).map((x) => x.id)).toEqual(base.slice(1).map((x) => x.id))
    const other = DATA.years.find((y) => y.y === 1449); if (other) expect(RS.dayOf(other.s)).toBeNull()
  })
})

describe('Ramazan seriyası: diktor, yan-fayl, başlıq', () => {
  const filmOf = (e, series) => {
    const lines = ayahLines(e)
    return { title: 'Surah X', link: e.link, series, verse: { ref: `Quran ${e.tafsir.ref.match(/\d+:[\d-]+/)[0]}` }, tafsir: { ref: e.hadith ? `${e.tafsir.ref} · ${e.hadith.ref}` : e.tafsir.ref, lines }, verify: [{ type: 'translation', expect: 'T.' }], time: { intro: 1.9, outro: 30 } }
  }
  it('19-cu gün: təfsir + Səhih Muslim 1114 sətri oxunur, mənbə yan-faylda və YouTube təsvirində', () => {
    const e = RS.byId('q110-1'), lines = ayahLines(e)
    expect(lines).toHaveLength(2); expect(lines[1]).toBe(e.hadith.lines[0])
    const m = FILMS.parseFilmMeta(sidecar(filmOf(e, 19), e.id, days[18]))
    expect(m.tafsir).toBe(lines.join(' ')); expect(m.tafsirRef).toContain('Sahih Muslim 1114')
    expect(SEO.seoFor(m, {}).description).toContain('Sahih Muslim 1114')
  })
  it('bütün seriya: yan-fayl server yoxlamasından keçir, başlıqda / caption-da gün var, sintetik səs qeyd olunur', () => {
    for (const x of RS.ITEMS) {
      const m = FILMS.parseFilmMeta(sidecar(filmOf(x, x.day), x.id, days[0]))
      expect(m.series).toBe(x.day); expect(m.coverMs).toBe(1000)
      const s = SEO.seoFor(m, {}); expect(s.title).toContain(`Ramadan Day ${x.day}`); expect(s.title.length).toBeLessThanOrEqual(100); expect(s.description).toContain('Narration: synthetic voice')
      for (const net of ['instagram', 'tiktok']) { const c = SOCIAL.caption(m, 'https://muslims.cc', net); expect(c.startsWith(`Ramadan · Day ${x.day} · Surah `)).toBe(true); expect(c).toContain('#Ramadan'); expect(c.match(/#\w+/g).length).toBeLessThanOrEqual(5); expect(c).toContain(m.tafsir) }
    }
  })
  it('seriyadan kənar filmin caption-u dəyişməyib', () => {
    const m = FILMS.parseFilmMeta(sidecar(filmOf(FQ.byId('q94-5')), 'q94-5'))
    expect(m.series).toBeUndefined(); expect(m.coverMs).toBe(30000)
    expect(SEO.seoFor(m, {}).title).not.toContain('Ramadan'); expect(SOCIAL.caption(m, 'https://muslims.cc', 'instagram')).not.toContain('Ramadan')
  })
})
