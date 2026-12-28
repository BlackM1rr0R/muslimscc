// Filmlərin ssenarisi: yalnız saytın mövcud, mənbəli mətnləri (src/data/seerah.js, seo-data/quran) + nəşr olunmuş tərcümə.
import fs from 'node:fs'
import dns from 'node:dns'
import * as seerah from '../../src/data/seerah.js'

// CI runner-lərində IPv6 marşrutu yoxdur və api.alquran.cloud (Hetzner) çox A qeydli-dir: əvvəlcə IPv4,
// hər cəhddə qısa timeout + yenidən cəhd (ölü IP-də asılıb qalmasın, keçici kəsintidə yıxılmasın).
dns.setDefaultResultOrder('ipv4first')
export async function rfetch(url, tries = 5) {
  let err
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`${url} ${r.status}`); return r }
    catch (e) { err = e; if (i < tries - 1) await new Promise((s) => setTimeout(s, 500 * (i + 1))) }
  }
  throw new Error(`fetch alınmadı (${tries} cəhd): ${url}\n  ${err?.message || err}`)
}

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

// ═══════════════════════════════════════════════════════════════════════
// Universal ayə filmi: İSTƏNİLƏN surə:ayə üçün abstrakt səhnə (xəritə/relyef/qoşun/ox/döyüş/canlı varlıq YOXDUR).
// Mətn mənbələri Badr ilə eyni və hamısı render.mjs-də hər dəfə yoxlanır (uyğunsuzluqda throw):
//   • Ərəbcə — seo-data/quran (Uthmani), yerli.   • Tərcümə — Saheeh International (api.alquran.cloud en.sahih), hər ayə ayrıca.
//   • Təfsir — Ibn Kathir (Abridged) 169 (api.quran.com), yalnız sözbəsöz BÜTÖV cümlələr (əllə seçilir, "excerpts").
//   • Tilavət — Alafasy söz vaxtları (api.quran.com recitations/7 segments), audio verses.quran.com/Alafasy.
// YENİ/AI dini mətn yoxdur: tərcümə mətni API-nin verdiyi mətndir, render.mjs eyni API ilə yenidən tutuşdurur.
// Diktor (voice.mjs) varsa onun söz vaxtları işlədilir; yoxdursa (yalnız still) oxu tempi ilə stub-lanır. Kreditdə "synthetic voice" qalır.
const meta = JSON.parse(fs.readFileSync(new URL('../../seo-data/quran/meta.json', import.meta.url), 'utf8'))
const arWords = (ar) => ar.split(' ').reduce((acc, w) => { if (/[\u0621-\u064A\u0671]/.test(w)) acc.push(w); else acc[acc.length - 1] += ' ' + w; return acc }, [])
const sahihUrl = (s, a) => `https://api.alquran.cloud/v1/ayah/${s}:${a}/en.sahih`
const segUrl = (s, a) => `https://api.quran.com/api/v4/recitations/7/by_ayah/${s}:${a}?fields=segments`
const pad3 = (n) => String(n).padStart(3, '0')

// Təfsir cümləsini oxu tempi ilə qısa hissələrə böl (diktor faylı yoxdursa stub; ekranda sözbəsöz göstərilir)
function synthChunks(line, wps = 0.34) {
  const words = line.split(' '), starts = words.map((_, i) => +(i * wps).toFixed(2)), cuts = [0]
  words.forEach((w, i) => { const left = words.length - 1 - i; if (left >= 2 && (/[,.;:)]$/.test(w) || i - cuts.at(-1) >= 4)) cuts.push(i + 1) })
  return cuts.map((a, k) => { const b = cuts[k + 1] ?? words.length, from = starts[a], end = starts[b] ?? +(starts.at(-1) + wps).toFixed(2); return { words: words.slice(a, b), starts: starts.slice(a, b), from, end, to: cuts[k + 1] ? +(end - 0.08).toFixed(2) : +(end + 0.5).toFixed(2) } })
}

// Universal filmlərin qeydiyyatı (voice.mjs də buradan təfsir sətirlərini şəbəkəsiz oxuyur)
export const AYAH_FILMS = {
  // Nümunə: Əş-Şərh 94:5-6 — "Çətinliklə bərabər asanlıq var."
  sharh: {
    s: 94, ayahs: [5, 6],
    tafsir: {
      ref: 'Tafsir Ibn Kathir (Abridged), 94:5-6 · excerpts',
      api: 'https://api.quran.com/api/v4/tafsirs/169/by_ayah/94:5',
      // Ibn Kathir (Abridged) mətnində sözbəsöz keçən BÜTÖV cümlə (render.mjs hər dəfə substring kimi yoxlayır):
      lines: ['Allah informs that with difficulty there is ease, and then He reaffirms this information (by repeating it)'],
    },
  },
}

export async function ayahFilm({ id, s, ayahs, tafsir, theme = 'dawn', lang = 'en', gap = 0.4 }) {
  if (lang !== 'en') throw new Error('hələlik yalnız en')
  const m = meta[String(s - 1)], range = `${s}:${ayahs[0]}${ayahs.length > 1 ? '-' + ayahs.at(-1) : ''}`
  const head = `SURAH ${m.en.toUpperCase()} · ${s}:${ayahs[0]}${ayahs.length > 1 ? '\u2013' + ayahs.at(-1) : ''}`
  let off = 0; const phrases = [], verify = [], audioParts = []
  for (const a of ayahs) {
    const ar = quran('quran-uthmani', s, a), words = arWords(ar)
    const seg = (await (await rfetch(segUrl(s, a))).json()).audio_files[0].segments // [idx, söz#, başMs, sonMs]
    if (seg.length !== words.length) throw new Error(`${s}:${a}: söz sayı (${words.length}) ≠ segment sayı (${seg.length})`)
    const starts = words.map((_, i) => +(off + seg[i][2] / 1000).toFixed(3)), to = +(off + seg.at(-1)[3] / 1000).toFixed(3)
    const tr = (await (await rfetch(sahihUrl(s, a))).json()).data.text // Saheeh International, olduğu kimi
    phrases.push({ ar: words, arStarts: starts, en: tr.split(' '), from: starts[0], to })
    verify.push({ type: 'translation', url: sahihUrl(s, a), expect: tr })
    // tilavət audio hissəsi: bu ayə məhz `off` anında başlasın — söz vaxtları ilə üst-üstə düşsün
    audioParts.push({ url: `https://verses.quran.com/Alafasy/mp3/${pad3(s)}${pad3(a)}.mp3`, at: +off.toFixed(3) })
    off = to + gap
  }
  verify.push({ type: 'tafsir', api: tafsir.api, lines: tafsir.lines })
  // Diktor faylı (voice.mjs çıxışı) varsa onun söz vaxtları, yoxdursa stub
  let voiceJson = null
  if (id) { try { voiceJson = JSON.parse(fs.readFileSync(new URL(`./voice/${id}-${lang}.json`, import.meta.url), 'utf8')) } catch { voiceJson = null } }
  if (voiceJson && voiceJson.text.join('\n') !== tafsir.lines.join('\n')) throw new Error(`səs köhnəlib (${id}): voice.mjs-i yenidən işə sal`)
  const chunks = voiceJson ? chunk(voiceJson) : tafsir.lines.flatMap((l) => synthChunks(l))
  const narTo = voiceJson ? voiceJson.lines.at(-1).to + 0.25 : chunks.at(-1).to + 0.1
  return {
    fps: 30, scene: 'ayah-film.js', theme, head,
    title: `Surah ${m.en}`, link: `/${lang}/quran/${s}`,
    verse: { s, a: ayahs[0], phrases, ref: `Quran ${range}`, audio: audioParts[0].url, audioParts },
    tafsir: { ref: tafsir.ref, api: tafsir.api, lines: tafsir.lines, chunks },
    verify,
    brand: 'muslims.cc', url: `muslims.cc/${lang}/quran/${s}`,
    credit: ['Translation: Saheeh International', 'Recitation: Mishary Rashid Alafasy', 'Tafsir Ibn Kathir (Abridged), excerpts', 'Narration: synthetic voice'],
    plan() {
      // Ayə (tilavətlə sözbəsöz) → tərcümə (ərəbcə bitəndən SONRA, tək) → təfsir (diktor). Ərəbcə ilə tərcümə heç vaxt
      // eyni anda ekranda olmur, ona görə uzun ayələrdə üst-üstə düşmür. Tərcümə oxu beati sözlərin sayına görə.
      const audio = 0.1, verseEnd = +(audio + off - gap).toFixed(2)
      const enWords = this.verse.phrases.reduce((n, p) => n + p.en.length, 0)
      const transDur = +Math.min(7, Math.max(2.6, enWords * 0.2)).toFixed(2) // tərcüməni oxumaq üçün vaxt
      const trans = +(verseEnd + 0.45).toFixed(2)          // tərcümə görünməyə başlayır (ərəbcə solur)
      const voice = +(trans + transDur + 0.45).toFixed(2)  // təfsir diktoru
      const outro = +(voice + narTo + 0.7).toFixed(2)
      this.time = { audio, verseEnd, trans, voice, outro, total: +(outro + 3.2).toFixed(2) }
    },
  }
}

// Günlük növbədən (server/film-queue.js) film — render.mjs `--id <q-id>` ilə çağırır.
// Təfsir sətirləri və mövzu növbədə; tərcümə/tilavət/ərəbcə ayahFilm-də (render anında yoxlanır).
export async function fromQueue(id, lang = 'en') {
  const fq = (await import('../../server/film-queue.js')).default
  const e = fq.byId(id)
  if (!e) throw new Error(`növbədə film yoxdur: ${id}`)
  return ayahFilm({ id, s: e.s, ayahs: e.ayahs, tafsir: e.tafsir, theme: e.theme, lang })
}

// ── Paylaşım üçün yan-fayl (sidecar) — render anında, mətn YOXLANDIQDAN sonra qurulur (render.mjs --sidecar).
// Yalnız artıq nəşrlə sözbəsöz təsdiqlənmiş mətnlər: tərcümə (film.verify[].expect, Saheeh International),
// təfsir (film.tafsir.lines, Ibn Kathir Abridged). Server bunu oxuyub caption qurur — paylaşım anında şəbəkə
// sorğusu / AI yoxdur. Təsvir sahəsi (title, tags) uydurma dini mətn deyil, sabit nəşr etiketidir.
const FILM_TAGS = ['#Islam', '#Quran', '#Ayah', '#QuranRecitation', '#IslamicReminder']
export function sidecar(film, id, day = null) {
  const ref = String(film.verse?.ref || '').replace(/^Quran\s+/i, '').trim()
  // Tərcümə: növbə filmlərində hər ayənin yoxlanmış mətni (verify), Badr-da film.verse.tr
  const verse = Array.isArray(film.verify)
    ? film.verify.filter((v) => v.type === 'translation').map((v) => v.expect).join(' ').trim()
    : String(film.verse?.tr || '').trim()
  const tafsir = (film.tafsir?.lines || []).join(' ').trim()
  return {
    id, day, ref,
    title: String(film.title || film.head || `Quran ${ref}`),
    verse, tafsir,
    tafsirRef: String(film.tafsir?.ref || `Tafsir Ibn Kathir (Abridged), ${ref}`),
    link: String(film.link || '/en'),
    tags: FILM_TAGS,
    coverMs: Math.round((film.time?.outro || 0) * 1000),
    audio: 'alafasy',
  }
}

export const SEERAH_FILMS = {
  sharh: (lang = 'en') => ayahFilm({ id: 'sharh', ...AYAH_FILMS.sharh, lang }),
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
      title: e.title.en, link: '/en/seerah',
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
