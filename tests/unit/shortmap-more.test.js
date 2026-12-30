// Yeni xəritə Short kəsikləri (server/shortmap-more.js): hər sətir hekayənin ÖZ sətrinin sözbəsöz surəti; xəritə
// hazır olmayana qədər hekayə rotasiyaya düşmür. Şəbəkə yoxdur.
import { existsSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { require } from './server-helpers.js'

const CUTS = require('../../server/shortmap-more.js')
const SQ = require('../../server/shortmap-queue.js')
const LQ = require('../../server/longfilm-queue.js')

describe('shortmap-more: yeni kəsiklər', () => {
  it('id-lər unikal (köhnələrlə də) və növbəyə qoşulub, server FILM_ID_RE-yə uyğun', () => {
    const ids = CUTS.map((c) => c.id), all = SQ.CUTS.map((c) => c.id)
    expect(new Set(all).size).toBe(all.length)
    for (const id of ids) { expect(all, id).toContain(id); expect(SQ.POOL2.has(id), id).toBe(true) }
    for (const id of ids) expect(id).toMatch(/^s-[a-z][a-z0-9-]{1,21}$/)
  })
  it('sətirlər sözbəsöz və sıra ilə; ayələr hekayənin ardıcıl alt çoxluğudur', () => {
    for (const c of CUTS) {
      const e = LQ.byId(c.story); expect(e, c.id).toBeTruthy()
      expect(c.title).toBe(e.title)
      expect(c.lines.length).toBeGreaterThanOrEqual(2); expect(c.lines.length).toBeLessThanOrEqual(4)
      const nT = e.items[0].tafsir.lines.length
      const at = c.lines.map((l) => (l.src === 'tafsir' ? l.i : nT + l.i))
      expect([...at].sort((a, b) => a - b), c.id).toEqual(at)
      for (const l of c.lines) expect(l.text, `${c.id} ${l.src}${l.i}`).toBe((l.src === 'tafsir' ? e.items[0].tafsir : e.hadith).lines[l.i])
      for (const [i, a] of c.ayahs.entries()) { expect(e.items[0].ayahs, c.id).toContain(a); if (i) expect(a).toBe(c.ayahs[i - 1] + 1) }
    }
  })
  it('yeni hekayələrin hər faktı yoxlanmış sətrin dəqiq hissəsidir; xəritə modulu var, hekayə yalnız POOL2_FROM-dan rotasiyadadır', () => {
    for (const id of new Set(CUTS.map((c) => c.story))) {
      const e = LQ.byId(id), lines = [...e.items[0].tafsir.lines, ...(e.hadith?.lines || [])]
      for (const f of e.facts) expect(lines.some((l) => l.includes(f.src)), `${id}: ${f.fact}`).toBe(true)
      expect(e.hold, id).toBeFalsy(); expect(existsSync(new URL(`../../scripts/film/maps/${id}.js`, import.meta.url)), id).toBe(true)
      expect(LQ.POOL2.has(id), id).toBe(true)
    }
  })
  it('shortsOnly hekayələr uzun film rotasiyasında deyil (xəritə hazır olsa belə)', () => {
    const only = LQ.ALL.filter((e) => e.shortsOnly).map((e) => e.id)
    expect([...only].sort()).toEqual(['l2-127', 'l2-199', 'l29-56', 'l34-18', 'l37-139', 'l72-1', 'l95-1'])
    for (const id of only) expect(CUTS.some((c) => c.story === id), id).toBe(true)
  })
})
