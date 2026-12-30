// Şaquli XƏRİTƏ Shorts (server/shortmap-queue.js) + günlük 3-Short rotasiyası (server/film-queue.js: [xəritə, ayə, xəritə]).
// Dini mətn: hər kəsik sətri hekayənin ÖZ sətrinin (longfilm-queue, indeks i) SÖZBƏSÖZ surəti olmalıdır. Şəbəkə yoxdur.
import { describe, it, expect } from 'vitest'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { require } from './server-helpers.js'
import { beatTimes, isMapShort, sidecar, trText, ttsText } from '../../scripts/film/films.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SQ = require('../../server/shortmap-queue.js')
const LQ = require('../../server/longfilm-queue.js')
const FQ = require('../../server/film-queue.js')
const FILMS = require('../../server/films.js')
const dayOf = (i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)

describe('shortmap-queue: kəsiklər', () => {
  it('45 kəsik (26 + shortmap-more 19), s-l8-5 yoxdur, id-lər unikal və server FILM_ID_RE-yə uyğun', () => {
    expect(SQ.CUTS).toHaveLength(45)
    const ids = SQ.CUTS.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).not.toContain('s-l8-5')
    for (const id of ids) { expect(id).toMatch(/^[a-z][a-z0-9-]{1,23}$/); expect(isMapShort(id)).toBe(true) }
    expect(isMapShort('q94-5')).toBe(false)
  })
  it('hər sətir hekayənin həmin indeksli sətri ilə SÖZBƏSÖZ eynidir; ayələr hekayənin alt çoxluğudur', () => {
    for (const c of SQ.CUTS) {
      const e = LQ.byId(c.story); expect(e, c.id).toBeTruthy()
      const T = e.items.flatMap((it) => it.tafsir.lines), Hd = e.hadith ? e.hadith.lines : []
      expect(c.lines.length).toBeGreaterThanOrEqual(1); expect(c.lines.length).toBeLessThanOrEqual(4)
      for (const l of c.lines) expect(l.text, `${c.id} ${l.src}${l.i}`).toBe(l.src === 'tafsir' ? T[l.i] : Hd[l.i])
      for (const a of c.ayahs) expect(e.items[0].ayahs, c.id).toContain(a)
    }
  })
  it('entry(): başlıq yalnız ad ("— Quran" caption-da əlavə olunur), mənbə ref-ləri hekayədən, beat indeksləri xəritənin sətirlərinə düşür', async () => {
    for (const c of SQ.CUTS) {
      const e = SQ.entry(c.id), story = LQ.byId(c.story)
      expect(e.title).not.toMatch(/—|Quran \d/)
      expect(e.items[0].tafsir.ref).toBe(story.items[0].tafsir.ref)
      if (e.hadith) expect(e.hadith.ref).toBe(story.hadith.ref)
      const map = (await import(pathToFileURL(path.join(ROOT, 'scripts/film/maps', `${c.story}.js`)).href)).default
      expect(e.beats).toHaveLength(c.lines.length)
      for (const b of e.beats) { expect(b).toBeGreaterThanOrEqual(0); expect(b).toBeLessThan(map.beats.length) }
      expect([...e.beats].sort((a, b) => a - b)).toEqual(e.beats)
    }
    // yalnız hədis sətirli kəsik: təfsir bölməsi boş, hədis beat-i təfsir sayından sonra
    const h = SQ.entry('s-l3-152'), nT = LQ.byId('l3-152').items[0].tafsir.lines.length
    expect(h.items[0].tafsir.lines).toEqual([]); expect(h.hadith.lines).toHaveLength(2); expect(h.beats).toEqual([nT, nT + 1])
  })
  it('rotasiyada 3 ardıcıl slotda (dövrə ilə) eyni hekayə yoxdur; -b/-c/-d şəkilçisi kəsiləndə hekayə id-si qalır (render.mjs xəritəni belə tapır)', () => {
    const L = SQ.live(), n = L.length
    for (let i = 0; i < n; i++) expect(new Set([0, 1, 2].map((k) => L[(i + k) % n].story)).size, L[i].id).toBe(3)
    for (const c of SQ.CUTS) expect(c.id.replace(/^s-/, '').replace(/-[b-z]$/, ''), c.id).toBe(c.story)
  })
  it('rotasiya: TOO_LONG və hold hekayələr çıxır', () => {
    for (const id of SQ.TOO_LONG) expect(SQ.byId(id)).toBeTruthy()
    const live = SQ.live().map((c) => c.id)
    for (const id of SQ.TOO_LONG) expect(live).not.toContain(id)
    for (const c of SQ.live()) expect(LQ.byId(c.story).hold).toBeFalsy()
    expect(live.length).toBe(SQ.CUTS.filter((c) => !SQ.TOO_LONG.has(c.id) && !LQ.byId(c.story).hold).length)
  })
})

describe('film-queue: günün 3 Short-u = 3 xəritə (3D ayə Short-ları müvəqqəti sönülü)', () => {
  it('slotlar, ref-lər və byId (server/films.js dailyForDay dəyişmədən işləyir)', () => {
    const d = dayOf(0), f = FQ.forDay(d)
    expect(f).toHaveLength(3)
    for (const x of f) expect(x.kind).toBe('map')
    const daily = FILMS.dailyForDay(d)
    expect(daily.map((x) => x.id)).toEqual(f.map((x) => x.id))
    for (const x of daily) { expect(FQ.byId(x.id)).toBeTruthy(); expect(x.ref).toMatch(/^\d{1,3}:\d{1,3}(-\d{1,3})?$/); expect(x.link).toMatch(/^\/en\/quran\/\d+$/) }
    expect(FQ.forDay('bad')).toEqual([])
  })
  it('xəritə kəsikləri hamısı bir dəfə çıxmadan təkrarlanmır; bir gündə eyni hekayə yoxdur', () => {
    const live = SQ.live().map((c) => c.id), n = live.length, seq = []
    // dayOf(2) = 2027-01-03 (POOL2_FROM): bu gündən hovuz tamdır
    for (let i = 0; i < n; i++) { const f = FQ.forDay(dayOf(i + 2)); seq.push(...f.map((x) => x.id)); expect(new Set(f.map((x) => x.story)).size).toBe(3) }
    const firstN = seq.slice(0, n)
    expect(new Set(firstN).size).toBe(n)
    for (const q of FQ.QUEUE) expect(FQ.byId(q.id)).toBeTruthy()   // 3D ayə filmləri byId ilə əlçatandır
  })
  it('deterministikdir', () => {
    expect(FQ.forDay('2027-03-05').map((x) => x.id)).toEqual(FQ.forDay('2027-03-05').map((x) => x.id))
  })
})

describe('films.mjs: kəsik köməkçiləri', () => {
  it('beatTimes: oxunan sətirlər öz beat-inə, oxunmayanlar boşluqlara (artan sıra)', () => {
    // hekayədə 6 beat, kəsik 2 və 4-ü oxuyur
    const r = beatTimes([2, 4], 6, [20, 30], [28, 38], 4, 45)
    expect(r.at[2]).toBe(20); expect(r.end[2]).toBe(28); expect(r.at[4]).toBe(30); expect(r.end[4]).toBe(38)
    expect(r.at[0]).toBe(4); expect(r.end[1]).toBeCloseTo(19.6, 1)   // tilavət vaxtına sıxılır (ilk sətirdən 0.4 s əvvəl bitir)
    expect(r.at[3]).toBe(28); expect(r.end[3]).toBe(30)              // iki oxunan sətir arasında
    expect(r.at[5]).toBe(38); expect(r.end[5]).toBe(45)              // sonuncudan sonra → outro
    for (let i = 1; i < 6; i++) expect(r.at[i]).toBeGreaterThanOrEqual(r.at[i - 1])
    const h = beatTimes([2, 4], 6, [20, 30], [28, 38], 4, 45, true)   // shortTail: 'hold' → son beat Short bitəndən sonra
    expect(h.at.slice(0, 5)).toEqual(r.at.slice(0, 5)); expect(h.at[5]).toBeGreaterThan(100)
  })
  it('yan-fayl: başlıq + ref caption-da "The Day of Badr — Quran 3:123" olur; hədis sətirləri hədis ref-i ilə', () => {
    const film = { title: 'The Day of Badr', link: '/en/quran/3', verse: { ref: 'Quran 3:123' }, time: { outro: 58.5 },
      verify: [{ type: 'translation', expect: 'And already had Allah given you victory at [the battle of] Badr while you were few in number.' }, { type: 'tafsir', lines: [] }],
      tafsir: { ref: 'Tafsir Ibn Kathir (Abridged), 3:121-123', lines: ['The Muslims numbered three hundred and thirteen men, with two horses and seventy camels.'] } }
    const meta = FILMS.parseFilmMeta(sidecar(film, 's-l3-123', '2027-01-01'))
    expect(meta).toBeTruthy()
    expect(FILMS.caption(meta).split('\n')[0]).toBe('The Day of Badr — Quran 3:123')
    expect(meta.tafsirRef).toBe('Tafsir Ibn Kathir (Abridged), 3:121-123')
  })
  it('trText: hər iki tərcümə mənbəyi; quran.com-dan yalnız haşiyə nömrəsi atılır, [i.e., …] qalır', () => {
    expect(trText({ data: { text: 'abc' } })).toBe('abc')
    expect(trText({ translations: [{ text: 'soldiers [i.e., angels]<sup foot_note="1">1</sup> whom' }] })).toBe('soldiers [i.e., angels] whom')
  })
  it('TTS: mötərizələr (cüt olmayanlar da) səslənmir, "following.Allah" ayrılır — ekrandakı mətn dəyişmir', () => {
    expect(ttsText('his following.Allah also')).toBe('his following. Allah also')
    expect(ttsText('(the Day of the Clarification), by which')).toBe('the Day of the Clarification, by which')
    expect(ttsText('placed a batch of archers (at a special place')).toBe('placed a batch of archers at a special place')
    expect(ttsText('said, "Do not leave this place;')).toBe('said, Do not leave this place;')
  })
})
