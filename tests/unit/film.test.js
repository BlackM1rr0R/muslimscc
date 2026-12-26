import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { SEERAH_FILMS } from '../../scripts/film/films.mjs'
import * as seerah from '../../src/data/seerah.js'

const events = Object.values(seerah).find((v) => Array.isArray(v) && v.some?.((e) => e?.id === 'badr' && e.text))
const film = async () => { const f = await SEERAH_FILMS.badr('en'); f.plan(); return f }

describe('animasiyalı siyər filmi: Bədr (en)', () => {
  it('altyazılar saytın mətninin özüdür (söz dəyişmir)', async () => {
    expect((await film()).parts.join(' ')).toBe(events.find((e) => e.id === 'badr').text.en)
  })
  it('ayə verbatimdir, tərcümə Saheeh International nəşridir', async () => {
    const { verse } = await film()
    expect(verse.words.join(' ')).toBe(JSON.parse(fs.readFileSync('seo-data/quran/quran-uthmani.json', 'utf8')).ayahs[2][122])
    expect(verse.tr).toBe('And already had Allah given you victory at [the battle of] Badr while you were few in number. Then fear Allah; perhaps you will be grateful.')
  })
  it('hər ərəb sözünün öz vaxtı var, vaxtlar artandır', async () => {
    const { words, times } = (await film()).verse
    expect(times).toHaveLength(words.length)
    times.forEach(([a, b], i) => { expect(b).toBeGreaterThan(a); if (i) expect(a).toBeGreaterThanOrEqual(times[i - 1][1]) })
  })
  it('ayə ilk saniyədə başlayır, altyazı onun üstünə düşmür, film qısadır', async () => {
    const { time, captions, verse, parts } = await film()
    expect(time.audio + verse.times[0][0]).toBeLessThan(0.5)
    expect(captions).toHaveLength(parts.length)
    for (const c of captions) expect(c.from).toBeGreaterThan(time.audio + verse.times.at(-1)[1])
    expect(time.total).toBeLessThan(40)
  })
})
