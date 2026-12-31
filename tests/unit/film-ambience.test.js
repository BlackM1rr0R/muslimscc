import { describe, it, expect } from 'vitest'
import { ambience, gainAt, kindOf, filmSpans, SR } from '../../scripts/film/ambience.mjs'

const db = (pcm, a, b) => { let s = 0, n = 0; for (let i = Math.round(a * SR) * 2; i < Math.round(b * SR) * 2; i++) { s += pcm[i] ** 2; n++ } return s ? 20 * Math.log10(Math.sqrt(s / n) / 32767) : -Infinity }
const spans = { total: 20, recite: [[4, 9]], narrate: [[13, 17]] }

describe('film təbiət fonu', () => {
  for (const kind of ['wind', 'water', 'leaves']) {
    it(`${kind}: tilavətdə TAM sükut, qalan yerdə heç vaxt sükut deyil`, () => {
      const pcm = ambience({ ...spans, kindAt: () => kind, seed: 5 })
      expect(db(pcm, 4, 9.1)).toBe(-Infinity)
      for (let t = 0.5; t < 3.25; t += 0.25) expect(db(pcm, t, t + 0.25)).toBeGreaterThan(-40)
      for (let t = 10; t < 12.25; t += 0.25) expect(db(pcm, t, t + 0.25)).toBeGreaterThan(-40)
      for (let t = 17.75; t < 19; t += 0.25) expect(db(pcm, t, t + 0.25)).toBeGreaterThan(-40)
      expect(db(pcm, 10, 12.5)).toBeLessThan(-18)                     // diktordan aydın zəif
      expect(db(pcm, 13.5, 16.5)).toBeLessThan(db(pcm, 10, 12.5) - 4) // diktorun altında daha da zəif
    })
  }
  it('deterministikdir', () => { expect(Buffer.from(ambience({ ...spans, seed: 3 }).buffer).equals(Buffer.from(ambience({ ...spans, seed: 3 }).buffer))).toBe(true) })
  it('hündürlük əyrisi: üst-üstə düşəndə tilavət üstündür', () => { const g = gainAt({ total: 20, recite: [[4, 9]], narrate: [[8, 12]] }); expect(g(8.5)).toBe(0); expect(g(11)).toBeCloseTo(0.3) })
  it('mövzu → səs növü', () => { expect([kindOf('sea'), kindOf('garden'), kindOf('desert'), kindOf(undefined)]).toEqual(['water', 'leaves', 'wind', 'wind']) })
  it('uzun filmin aralıqları zaman xəttindən', () => {
    const s = filmSpans({ long: true, time: { total: 60, items: [{ theme: 'sea', from: 4, audio: 5, verseEnd: 15 }, { theme: 'desert', from: 30, audio: 31, verseEnd: 40 }] }, sections: [{ name: 'verse', from: 4, to: 20 }, { name: 'tafsir', from: 21, to: 29 }] })
    expect(s.recite).toEqual([[5, 15], [31, 40]]); expect(s.narrate).toEqual([[21.25, 28.6]]); expect([s.kindAt(0), s.kindAt(10), s.kindAt(35)]).toEqual(['water', 'water', 'wind'])
  })
})
