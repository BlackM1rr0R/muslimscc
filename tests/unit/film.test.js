import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { SEERAH_FILMS, TAFSIR } from '../../scripts/film/films.mjs'

const film = async () => { const f = await SEERAH_FILMS.badr('en'); f.plan(); return f }

describe('animasiyalı siyər filmi: Bədr (en)', () => {
  it('ayə verbatimdir, tərcümə Saheeh International nəşridir', async () => {
    const { verse } = await film()
    expect(verse.words.join(' ')).toBe(JSON.parse(fs.readFileSync('seo-data/quran/quran-uthmani.json', 'utf8')).ayahs[2][122])
    expect(verse.tr).toBe('And already had Allah given you victory at [the battle of] Badr while you were few in number. Then fear Allah; perhaps you will be grateful.')
  })
  it('ifadələr ayənin bütün sözlərini ardıcıl əhatə edir', async () => {
    const { verse } = await film()
    expect(verse.phrases.flatMap((p) => verse.words.slice(p.a, p.b + 1))).toEqual(verse.words)
    expect(verse.times).toHaveLength(verse.words.length)
    verse.times.forEach(([a, b], i) => { expect(b).toBeGreaterThan(a); if (i) expect(a).toBeGreaterThanOrEqual(verse.times[i - 1][1]) })
  })
  it('ekrandakı təfsir hissələri nəşrin cümlələridir və diktorla ardıcıldır', async () => {
    const { chunks } = (await film()).tafsir
    expect(chunks.flatMap((c) => c.words).join(' ')).toBe(TAFSIR.badr.lines.join(' '))
    const st = chunks.flatMap((c) => c.starts)
    st.forEach((s, i) => { if (i) expect(s).toBeGreaterThanOrEqual(st[i - 1]) })
  })
  it('ayə ilk saniyədə başlayır, diktor tilavətin üstünə düşmür, film bir dəqiqədən qısadır', async () => {
    const { time, verse } = await film()
    expect(time.audio + verse.times[0][0]).toBeLessThan(0.5)
    expect(time.voice).toBeGreaterThan(time.audio + verse.times.at(-1)[1])
    expect(time.total).toBeLessThan(60)
  })
})
