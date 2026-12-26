// Filmlərin ssenarisi: yalnız saytın mövcud, mənbəli mətnləri (src/data/seerah.js, seo-data/quran) + nəşr olunmuş tərcümə.
import fs from 'node:fs'
import * as seerah from '../../src/data/seerah.js'

const all = Object.values(seerah)
const EVENTS = all.find((v) => Array.isArray(v) && v.some?.((e) => e?.id === 'badr' && e.text))
const PLACES = all.find((v) => v && !Array.isArray(v) && v.badr?.at)
const quran = (ed, s, a) => JSON.parse(fs.readFileSync(new URL(`../../seo-data/quran/${ed}.json`, import.meta.url), 'utf8')).ayahs[s - 1][a - 1]

// Təfsir: Ibn Kathir (Abridged), 3:123 — BÜTÖV cümlələr, sözbəsöz; aralarda buraxılan cümlələr var, ona görə ekranda "excerpts" yazılır.
// render.mjs hər dəfə api.quran.com/api/v4/tafsirs/169 ilə tutuşdurur.
export const TAFSIR = {
  badr: {
    ref: 'Tafsir Ibn Kathir (Abridged), 3:123 · excerpts',
    api: 'https://api.quran.com/api/v4/tafsirs/169/by_ayah/3:123',
    lines: [
      'The Muslims numbered three hundred and thirteen men, with two horses and seventy camels.',
      'The enemy army consisted of nine hundred to a thousand men, having enough shields and supplies, battle-ready horses and even various adornments.',
      'However, Allah gave victory to His Messenger, supported His revelation, and illuminated success on the faces of the Prophet and his following.',
      'This Ayah reminds them that victory is only from Allah, not because of a large army and adequate supplies.',
    ],
  },
}

// Diktor sözlərini ekranda 2–5 sözlük hissələrə böl: durğu işarəsində, yoxsa uzunluğa görə
function chunk({ text, lines }) {
  return lines.flatMap((l, n) => {
    const words = text[n].split(' '), cuts = [0]; let len = 0
    words.forEach((w, i) => { len += w.length + 1; const left = words.length - 1 - i; if (left && ((/[,.;]$/.test(w) && i - cuts.at(-1) >= 1) || (len > 21 && left >= 2 && !/[,.;]$/.test(words[i + 1]) && !/^(a|an|the|of|to|and|with|on|His|is|only|three|nine|hundred|having)$/i.test(w)))) { cuts.push(i + 1); len = 0 } })
    return cuts.map((a, k) => { const b = cuts[k + 1] ?? words.length, end = l.starts[b] ?? l.to; return { words: words.slice(a, b), starts: l.starts.slice(a, b), from: l.starts[a], end, to: cuts[k + 1] ? end - 0.1 : l.to + 0.25 } })
  })
}

export const SEERAH_FILMS = {
  async badr(lang = 'en') {
    if (lang !== 'en') throw new Error('hələlik yalnız en')
    const e = EVENTS.find((x) => x.id === 'badr'), voice = JSON.parse(fs.readFileSync(new URL('./voice/badr-en.json', import.meta.url), 'utf8'))
    if (voice.text.join() !== TAFSIR.badr.lines.join()) throw new Error('səs köhnəlib: voice.mjs-i yenidən işə sal')
    // Vəqf işarəsi ayrıca söz deyil — əvvəlki sözə qoşulur
    const ar = quran('quran-uthmani', 3, 123), words = ar.split(' ').reduce((acc, w) => { if (/[\u0621-\u064A\u0671]/.test(w)) acc.push(w); else acc[acc.length - 1] += ' ' + w; return acc }, [])
    // Söz vaxtları (san): api.quran.com/api/v4/recitations/7/by_ayah/3:123?fields=segments (Alafasy)
    const times = [[0.07, 0.9], [0.91, 2.07], [2.08, 2.89], [2.9, 3.92], [3.93, 6.6], [6.61, 8.08], [8.09, 8.96], [8.97, 9.92], [9.93, 11.23], [11.24, 13.84]]
    // Saheeh International, olduğu kimi (render.mjs hər dəfə api.alquran.cloud en.sahih ilə tutuşdurur)
    const phrases = [['And already had Allah given you victory', 0, 2], ['at [the battle of] Badr', 3, 3], ['while you were few in number.', 4, 5], ['Then fear Allah;', 6, 7], ['perhaps you will be grateful.', 8, 9]].map(([t, a, b]) => ({ text: t, a, b, from: times[a][0], to: times[b][1] }))
    return {
      fps: 30, head: `${e.title.en} · ${e.ce} CE`.toUpperCase(), hosts: [313, 950],
      dem: { z: 11, x0: 1242, y0: 881, nx: 6, ny: 7 }, center: PLACES.badr.at,
      verse: { s: 3, a: 123, ar, words, times, phrases, edition: 'en.sahih', tr: phrases.map((p) => p.text).join(' '), ref: 'Quran 3:123', audio: 'https://verses.quran.com/Alafasy/mp3/003123.mp3' },
      tafsir: { ...TAFSIR.badr, chunks: chunk(voice) },
      brand: 'muslims.cc', url: 'muslims.cc/en/seerah',
      credit: ['Translation: Saheeh International', 'Recitation: Mishary Rashid Alafasy', 'Tafsir Ibn Kathir (Abridged), excerpts', 'Narration: synthetic voice', 'Terrain: AWS Terrain Tiles (Mapzen, SRTM)'],
      // Kəsiklər ayənin sözlərinə, sonra diktorun cümlələrinə düşür
      plan() {
        const audio = 0.1, story = 14.3, v = story + 0.15, [, b, c, d] = voice.lines
        const t = { audio, badr: times[3][0] + audio, few: times[4][0] + audio, up: times[6][0] + audio, story, voice: v, enemy: v + b.from - 0.1, volley: v + c.from - 0.1, clash: v + c.starts[10] - 0.1, calm: v + d.from - 0.1, outro: v + d.to + 0.35 }
        t.total = t.outro + 2.4; this.time = t
      },
    }
  },
}
