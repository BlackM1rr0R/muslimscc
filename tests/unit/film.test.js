import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { SEERAH_FILMS } from '../../scripts/film/films.mjs'
import * as seerah from '../../src/data/seerah.js'

const events = Object.values(seerah).find((v) => Array.isArray(v) && v.some?.((e) => e?.id === 'badr' && e.text))
const ayah = (ed, s, a) => JSON.parse(fs.readFileSync(`seo-data/quran/${ed}.json`, 'utf8')).ayahs[s - 1][a - 1]

describe('animasiyalı siyər filmi: Bədr', () => {
  it('altyazılar saytın mətninin özüdür (söz dəyişmir)', async () => {
    const f = await SEERAH_FILMS.badr('az')
    expect(f.parts.join(' ')).toBe(events.find((e) => e.id === 'badr').text.az)
  })
  it('ayə və tərcümə verbatimdir', async () => {
    const { verse } = await SEERAH_FILMS.badr('az')
    expect(verse.ar).toBe(ayah('quran-uthmani', 3, 123))
    expect(verse.tr).toBe(ayah('az.mammadaliyev', 3, 123))
  })
  it('altyazı ayənin üstünə düşmür, film Short həddindədir', async () => {
    const f = await SEERAH_FILMS.badr('az'); f.plan(14.4)
    expect(f.captions).toHaveLength(f.parts.length)
    for (const c of f.captions) expect(c.to <= f.time.verse || c.from >= f.time.end).toBe(true)
    expect(f.time.total).toBeLessThan(60)
  })
})
