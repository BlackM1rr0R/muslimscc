// Filmlərin ssenarisi: yalnız saytın mövcud, mənbəli mətnləri (src/data/seerah.js, seo-data/quran) + nəşr olunmuş tərcümə.
import fs from 'node:fs'
import * as seerah from '../../src/data/seerah.js'

const all = Object.values(seerah)
const EVENTS = all.find((v) => Array.isArray(v) && v.some?.((e) => e?.id === 'badr' && e.text))
const PLACES = all.find((v) => v && !Array.isArray(v) && v.badr?.at)
const quran = (ed, s, a) => JSON.parse(fs.readFileSync(new URL(`../../seo-data/quran/${ed}.json`, import.meta.url), 'utf8')).ayahs[s - 1][a - 1]

export const SEERAH_FILMS = {
  async badr(lang = 'en') {
    if (lang !== 'en') throw new Error('hələlik yalnız en')
    const e = EVENTS.find((x) => x.id === 'badr'), text = e.text.en
    // Altyazı — mətnin özü, dörd yerdən bölünüb (sözlər dəyişmir; test: parçaların cəmi = mətn)
    const cuts = ['a little over', 'met a Quraysh', 'and Allah gave', 'The Quran calls']
    const parts = cuts.reduce((acc, c) => { const last = acc.pop(), i = last.indexOf(c); if (i < 0) throw new Error(`mətn dəyişib: ${c}`); return [...acc, last.slice(0, i).trim(), last.slice(i)] }, [text])
    const place = (id) => ({ id, at: PLACES[id].at, name: PLACES[id].name.en })
    // Vəqf işarəsi ayrıca söz deyil — əvvəlki sözə qoşulur
    const ar = quran('quran-uthmani', 3, 123), words = ar.split(' ').reduce((acc, w) => { if (/[\u0621-\u064A\u0671]/.test(w)) acc.push(w); else acc[acc.length - 1] += ' ' + w; return acc }, [])
    // Söz vaxtları (san): api.quran.com/api/v4/recitations/7/by_ayah/3:123?fields=segments (Alafasy)
    const times = [[0.07, 0.9], [0.91, 2.07], [2.08, 2.89], [2.9, 3.92], [3.93, 6.6], [6.61, 8.08], [8.09, 8.96], [8.97, 9.92], [9.93, 11.23], [11.24, 13.84]]
    // Saheeh International, olduğu kimi (render.mjs hər dəfə api.alquran.cloud en.sahih ilə tutuşdurur)
    const phrases = [['And already had Allah given you victory', 0, 2], ['at [the battle of] Badr', 3, 3], ['while you were few in number.', 4, 5], ['Then fear Allah;', 6, 7], ['perhaps you will be grateful.', 8, 9]].map(([t, a, b]) => ({ text: t, from: times[a][0], to: times[b][1] }))
    return {
      parts, fps: 30, head: `${e.title.en} · ${e.ce} CE`,
      places: ['madinah', 'badr', 'makkah'].map(place), hosts: [313, 1000], hot: ['three', 'hundred', 'thousand', 'Badr', 'victory', 'Criterion', 'Hijrah'],
      note: 'Real terrain (heights exaggerated), schematic routes',
      dem: { wide: { z: 9, x0: 306, y0: 218, nx: 14, ny: 10 }, near: { z: 11, x0: 1242, y0: 881, nx: 6, ny: 7 }, center: PLACES.badr.at },
      verse: { s: 3, a: 123, ar, words, times, phrases, edition: 'en.sahih', tr: phrases.map((p) => p.text).join(' '), ref: 'Quran 3:123', audio: 'https://verses.quran.com/Alafasy/mp3/003123.mp3' },
      brand: 'muslims.cc', url: 'muslims.cc/en/seerah', sources: `Sources: ${e.src.map((s) => s.replace('Buxari', 'Bukhari').replaceAll(' ', '\u00a0')).join('\u00a0· ')}`,
      credit: 'Translation: Saheeh International\u00a0· Recitation: Mishary Rashid Alafasy\u00a0· Terrain: AWS Terrain Tiles (Mapzen, SRTM)',
      // Kəsiklər ayənin sözlərinə düşür: "Badr", "few in number", "fear Allah"
      plan() {
        const audio = 0.1, t = { audio, badr: times[3][0] + audio, few: times[4][0] + audio, up: times[6][0] + audio, map: 14.4 }
        Object.assign(t, { plain: 18.8, host2: 21.4, clash: 25, crit: 27.8, outro: 31.2, total: 34 }); this.time = t
        this.captions = [[t.map, t.plain], [t.plain, t.host2], [t.host2, t.clash], [t.clash, t.crit], [t.crit, t.outro]].map(([from, to], i) => ({ from: from + 0.05, to, text: parts[i] }))
      },
    }
  },
}
