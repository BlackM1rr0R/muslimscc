// Filmlərin ssenarisi: yalnız saytın mövcud, mənbəli mətnləri (src/data/seerah.js, seo-data/quran).
import fs from 'node:fs'
import * as seerah from '../../src/data/seerah.js'

const all = Object.values(seerah)
const EVENTS = all.find((v) => Array.isArray(v) && v.some?.((e) => e?.id === 'badr' && e.text))
const PLACES = all.find((v) => v && !Array.isArray(v) && v.badr?.at)
const quran = (ed, s, a) => JSON.parse(fs.readFileSync(new URL(`../../seo-data/quran/${ed}.json`, import.meta.url), 'utf8')).ayahs[s - 1][a - 1]

export const SEERAH_FILMS = {
  async badr(lang) {
    if (lang !== 'az') throw new Error('hələlik yalnız az')
    const e = EVENTS.find((x) => x.id === 'badr'), text = e.text.az
    // Altyazı — mətnin özü, dörd yerdən bölünüb (sözlər dəyişmir; test: parçaların cəmi = mətn)
    const cuts = ['Bədr quyuları', 'təxminən min', 'və Allah onlara', 'Quran bu günü']
    const parts = cuts.reduce((acc, c) => { const last = acc.pop(), i = last.indexOf(c); if (i < 0) throw new Error(`mətn dəyişib: ${c}`); return [...acc, last.slice(0, i).trim(), last.slice(i)] }, [text])
    const place = (id) => ({ id, at: PLACES[id].at, name: PLACES[id].name.az })
    return {
      parts, title: e.title.az, titleAr: e.title.ar, sub: `Hicrətin ${e.h}-ci ili · miladi ${e.ce}`,
      places: ['madinah', 'badr', 'makkah'].map(place), hosts: [313, 1000], hostNames: ['Müsəlmanlar', 'Qüreyş qoşunu'],
      note: 'Relyef realdır (hündürlük artırılıb), yollar sxematikdir',
      dem: { wide: { z: 9, x0: 306, y0: 218, nx: 12, ny: 10 }, near: { z: 11, x0: 1242, y0: 884, nx: 4, ny: 4 }, center: PLACES.badr.at },
      verse: { s: 3, a: 123, ar: quran('quran-uthmani', 3, 123), tr: quran('az.mammadaliyev', 3, 123), ref: 'Ali-İmran surəsi, 3:123' },
      brand: 'muslims.cc', url: 'muslims.cc/seerah', sources: `Mənbə: ${e.src.map((s) => s.replace('Muslim', 'Müslim').replaceAll(' ', '\u00a0')).join(' · ')}`,
      credit: 'Tərcümə: V. Məmmədəliyev, Z. Bünyadov · Tilavət: Mişari Rəşid əl-Afasi · Relyef: AWS Terrain Tiles (Mapzen, SRTM)',
      plan(sec) {
        const t = { fly: 4, arrive: 12, rise: 17.5, near: 20.5, meet: 24.5 }
        t.verse = 32.5; t.end = t.verse + sec + 1.4; t.outro = t.end + 4.6; t.total = t.outro + 4
        this.time = t
        this.captions = [[4.3, 9.5], [21, 25.3], [25.4, 29.3], [29.4, 32.5], [t.end, t.outro]].map(([from, to], i) => ({ from, to, text: parts[i] }))
      },
    }
  },
}
