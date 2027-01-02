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
const BASMALA = () => quran('quran-uthmani', 1, 1).replace(/^\uFEFF/, '') // 1:1 = bəsmələ (yerli məlumatdan)
// 95 və 97-ci surələrdə bəsmələ "بِّسْمِ" (şəddəli) yazılır — müqayisə şəddəsiz
const noShadda = (x) => x.replace(/\u0651/g, '')
const arWords = (ar) => ar.split(' ').reduce((acc, w) => { if (/[\u0621-\u064A\u0671]/.test(w)) acc.push(w); else acc[acc.length - 1] += ' ' + w; return acc }, [])
// alquran.cloud nüsxəsi izah mötərizələrini atır; bu ayələrdə nəticə pozuq çıxır (9:26 "soldiers angels"; nəşrdə "soldiers [i.e., angels]") →
// həmin Saheeh International mətni quran.com-dan (nəşr 20) götürülür. Yoxlama (render.mjs) eyni URL ilə aparılır.
const SAHIH_QC = new Set(['9:26'])
const sahihUrl = (s, a) => SAHIH_QC.has(`${s}:${a}`) ? `https://api.quran.com/api/v4/quran/translations/20?verse_key=${s}:${a}` : `https://api.alquran.cloud/v1/ayah/${s}:${a}/en.sahih`
/** Tərcümə cavabından mətn (hər iki mənbə); quran.com-da yalnız haşiyə nömrəsi <sup> atılır. */
export const trText = (j) => j.data ? j.data.text : j.translations[0].text.replace(/<sup[^>]*>.*?<\/sup>/g, '')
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

export async function ayahFilm({ id, s, ayahs, tafsir, hadith = null, theme = 'dawn', lang = 'en', gap = 0.4 }) {
  if (lang !== 'en') throw new Error('hələlik yalnız en')
  const m = meta[String(s - 1)], range = `${s}:${ayahs[0]}${ayahs.length > 1 ? '-' + ayahs.at(-1) : ''}`
  const head = `SURAH ${m.en.toUpperCase()} · ${s}:${ayahs[0]}${ayahs.length > 1 ? '\u2013' + ayahs.at(-1) : ''}`
  let off = 0; const phrases = [], verify = [], audioParts = []
  for (const a of ayahs) {
    const seg = (await (await rfetch(segUrl(s, a))).json()).audio_files[0].segments // [idx, söz#, başMs, sonMs]
    let words = arWords(quran('quran-uthmani', s, a))
    // surənin 1-ci ayəsi: yerli mətndə əvvəldə bəsmələ var, tilavət seqmentlərində yox (longFilm ilə eyni qayda)
    if (a === 1 && s !== 1 && s !== 9 && words.length === seg.length + 4 && noShadda(words.slice(0, 4).join(' ')) === noShadda(BASMALA())) words = words.slice(4)
    if (seg.length !== words.length) throw new Error(`${s}:${a}: söz sayı (${words.length}) ≠ segment sayı (${seg.length})`)
    const starts = words.map((_, i) => +(off + seg[i][2] / 1000).toFixed(3)), to = +(off + seg.at(-1)[3] / 1000).toFixed(3)
    const tr = trText(await (await rfetch(sahihUrl(s, a))).json()) // Saheeh International, olduğu kimi
    phrases.push({ ar: words, arStarts: starts, en: tr.split(' '), from: starts[0], to })
    verify.push({ type: 'translation', url: sahihUrl(s, a), expect: tr })
    // tilavət audio hissəsi: bu ayə məhz `off` anında başlasın — söz vaxtları ilə üst-üstə düşsün
    audioParts.push({ url: `https://verses.quran.com/Alafasy/mp3/${pad3(s)}${pad3(a)}.mp3`, at: +off.toFixed(3) })
    off = to + gap
  }
  verify.push({ type: 'tafsir', api: tafsir.api, lines: tafsir.lines, norm: true })
  // Səhih hədis (varsa) təfsirdən sonra oxunur; hər sətir render anında hadith-api ilə sözbəsöz yoxlanır (render.mjs)
  if (hadith) verify.push({ type: 'hadith', url: hadith.api, lines: hadith.lines })
  const lines = ayahLines({ tafsir, hadith }), refs = lines.map((_, i) => (i < tafsir.lines.length ? tafsir.ref : `${hadith.ref} · excerpt`))
  // Diktor faylı (voice.mjs çıxışı) varsa onun söz vaxtları, yoxdursa stub
  let voiceJson = null
  if (id) { try { voiceJson = JSON.parse(fs.readFileSync(new URL(`./voice/${id}-${lang}.json`, import.meta.url), 'utf8')) } catch { voiceJson = null } }
  if (voiceJson && voiceJson.text.join('\n') !== lines.join('\n')) throw new Error(`səs köhnəlib (${id}): voice.mjs-i yenidən işə sal`)
  let at0 = 0
  const chunks = lines.flatMap((l, i) => {
    if (voiceJson) return chunk({ text: [l], lines: [voiceJson.lines[i]] }).map((c) => ({ ...c, ref: refs[i] }))
    const cs = synthChunks(l).map((c) => ({ ...c, starts: c.starts.map((x) => x + at0), from: c.from + at0, end: c.end + at0, to: c.to + at0, ref: refs[i] })); at0 = cs.at(-1).to + LONG_GAP; return cs
  })
  const narTo = voiceJson ? voiceJson.lines.at(-1).to + 0.25 : chunks.at(-1).to + 0.1
  return {
    fps: 30, scene: 'ayah-film.js', theme, head,
    title: `Surah ${m.en}`, surah: m.en, link: `/${lang}/quran/${s}`,
    verse: { s, a: ayahs[0], phrases, ref: `Quran ${range}`, audio: audioParts[0].url, audioParts },
    tafsir: { ref: hadith ? `${tafsir.ref} · ${hadith.ref}` : tafsir.ref, api: tafsir.api, lines, chunks },
    verify,
    brand: 'muslims.cc', url: `muslims.cc/${lang}/quran/${s}`,
    credit: ['Translation: Saheeh International', 'Recitation: Mishary Rashid Alafasy', 'Tafsir Ibn Kathir (Abridged), excerpts', ...(hadith ? [`Hadith: ${hadith.ref} (English)`] : []), 'Narration: synthetic voice'],
    plan() {
      // Giriş adı (surə, Ramazan günü) → Ayə (tilavətlə sözbəsöz) → tərcümə (ərəbcə bitəndən SONRA, tək) → təfsir (diktor). Ərəbcə ilə tərcümə heç vaxt
      // eyni anda ekranda olmur, ona görə uzun ayələrdə üst-üstə düşmür. Tərcümə oxu beati sözlərin sayına görə.
      const intro = 1.9, audio = 2, verseEnd = +(audio + off - gap).toFixed(2)
      const enWords = this.verse.phrases.reduce((n, p) => n + p.en.length, 0)
      // Tərcüməni rahat oxumaq üçün vaxt; film AYAH_MAX_SEC-i keçəndə yalnız bu hissə qısalır (mətn və tilavət HEÇ VAXT kəsilmir)
      const want = Math.min(15, Math.max(3.4, enWords * 0.29 + 0.8)), least = Math.min(want, Math.max(3.4, enWords * 0.17))
      const rest = verseEnd + 0.45 + 0.45 + narTo + 0.7 + 3.2
      const transDur = +Math.max(least, Math.min(want, AYAH_MAX_SEC - rest)).toFixed(2)
      const trans = +(verseEnd + 0.45).toFixed(2)          // tərcümə görünməyə başlayır (ərəbcə solur)
      const voice = +(trans + transDur + 0.45).toFixed(2)  // təfsir diktoru
      const outro = +(voice + narTo + 0.7).toFixed(2)
      this.time = { intro, audio, verseEnd, trans, voice, outro, total: +(outro + 3.2).toFixed(2) }
    },
  }
}

/** Ayə filminin diktor sətirləri (voice.mjs də buradan oxuyur): təfsir, sonra hədis (varsa) */
export const ayahLines = (e) => [...e.tafsir.lines, ...(e.hadith ? e.hadith.lines : [])]
/** Tilavət iddialı (Content ID) Short 60 s-dən uzundursa YouTube-da bloklanır (server/youtube.js SHORT_MAX_MS) */
export const AYAH_MAX_SEC = 59

// Günlük növbədən (server/film-queue.js) film — render.mjs `--id <q-id>` ilə çağırır.
// Təfsir sətirləri və mövzu növbədə; tərcümə/tilavət/ərəbcə ayahFilm-də (render anında yoxlanır).
export async function fromQueue(id, lang = 'en') {
  const fq = (await import('../../server/film-queue.js')).default
  const e = fq.byId(id)
  if (!e) throw new Error(`növbədə film yoxdur: ${id}`)
  return ayahFilm({ id, s: e.s, ayahs: e.ayahs, tafsir: e.tafsir, hadith: e.hadith, theme: e.theme, lang })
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
    // Ramazan seriyası: üz qabığı giriş kadrıdır ("Ramadan · Day N"), başlıqlar üçün gün nömrəsi (server/youtube-seo.js, social-seo.js)
    coverMs: Math.round((film.series && film.time?.intro ? 1 : film.time?.outro || 0) * 1000),
    audio: 'alafasy',
    ...(film.series ? { series: film.series } : {}),
  }
}

// ── Altyazı cues (YouTube ingiliscə SRT, server/youtube.js captions.insert) — film.plan()-dan SONRA. Mətn ekrandakı sətirlərin ÖZÜDÜR
// (Saheeh tərcümə kartları + diktorun təfsir/hədis parçaları), yeni söz yoxdur. ≤ 300 simvolluq hissələrə söz sərhədində bölünür
// (vaxt hərf sayına görə paylanır). Server FILMS.parseCues yoxlayır: ≤ 400 cue, artan, mətn ≤ 300.
export const CUES_MAX = 400, CUE_TEXT_MAX = 300
function splitCue(text, s, e) {
  if (text.length <= CUE_TEXT_MAX) return [{ s, e, text }]
  const parts = []; let cur = ''
  for (const w of text.split(' ')) { if (cur && cur.length + 1 + w.length > CUE_TEXT_MAX) { parts.push(cur); cur = w } else cur = cur ? `${cur} ${w}` : w }
  if (cur) parts.push(cur)
  const total = parts.reduce((n, p) => n + p.length, 0); let at = s
  return parts.map((p, i) => { const to = i === parts.length - 1 ? e : +(at + (e - s) * (p.length / total)).toFixed(2); const c = { s: +at.toFixed(2), e: to, text: p }; at = to; return c })
}
export function filmCues(film) {
  const T = film && film.time
  if (!T) return null
  const out = []
  const add = (s, e, text) => {
    const t = String(text || '').replace(/\s+/g, ' ').trim(), a = +Number(s).toFixed(2), b = +Number(e).toFixed(2)
    if (t && Number.isFinite(a) && Number.isFinite(b) && b > a && a >= 0) out.push(...splitCue(t, a, b))
  }
  if (film.long) {
    for (const it of film.items || []) for (const c of it.cardsT || []) add(c.from, c.to, c.words.join(' '))
    for (const c of film.chunks || []) add(c.from, c.to, c.words.join(' '))
  } else {
    const ph = (film.verse && film.verse.phrases) || []
    if (ph.some((p) => Array.isArray(p.en))) add(T.trans, T.voice, ph.flatMap((p) => p.en).join(' '))     // ayə filmi: tərcümə tək kadrda
    else for (const p of ph) if (p.text) add(T.audio + p.from, T.audio + p.to, p.text)                      // Badr: tərcümə ifadələri
    for (const c of (film.tafsir && film.tafsir.chunks) || []) add(T.voice + c.from, T.voice + c.to, c.words.join(' '))
  }
  out.sort((x, y) => x.s - y.s)
  return out.length && out.length <= CUES_MAX ? out : null
}
/** Qonşu cue-ları birləşdir (≤ 300 simvol) — yan-fayl ölçü həddinə sığmayanda (film-meta ≤ 8 KB). */
function mergeCues(cues) {
  const out = []
  for (const c of cues) {
    const l = out[out.length - 1]
    if (l && l.text.length + 1 + c.text.length <= CUE_TEXT_MAX && c.s - l.e < 0.6) out[out.length - 1] = { s: l.s, e: Math.max(l.e, c.e), text: `${l.text} ${c.text}` }
    else out.push(c)
  }
  return out
}
/** Yan-fayla cues əlavə et, kompakt JSON ölçüsü maxBytes-ı keçməsin (ci-gate: film-meta 8 KB, longfilm-meta 32 KB); sığmırsa cues-suz. */
export function withCues(side, film, maxBytes) {
  let cues = filmCues(film)
  const size = (o) => Buffer.byteLength(JSON.stringify(o), 'utf8')
  for (let k = 0; cues && k < 4; k++) {
    if (size({ ...side, cues }) <= maxBytes) return { ...side, cues }
    const m = mergeCues(cues); if (m.length === cues.length) break; cues = m
  }
  return side
}
export const FILM_META_MAX = 8000, LONG_META_MAX = 32000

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

// ═══════════════════════════════════════════════════════════════════════
// GÜNLÜK UZUN FİLM (YouTube, 16:9, 2–3+ dəq) — server/longfilm-queue.js. İki növ:
//   • story      — "ayənin hekayəsi / İslam tarixi": map-film.js (animasiyalı illüstrasiyalı xəritə, qoşunlar = nöqtələr,
//                  xoreoqrafiya scripts/film/maps/<id>.js) — CANLI VARLIQ YOX.
//   • collection — mövzu üzrə 4–7 ayə: collection-film.js (3D mövzu mənzərələri, hər ayədə mövzu dəyişir, keçidlə).
// Ardıcıllıq: başlıq lövhəsi → [ərəbcə ayə(lər) + Alafasy tilavəti → Saheeh tərcümə kartları → Ibn Kathir diktor] × element →
// Səhih hədis diktor (varsa) → son kadr (mənbələr + "Narration: synthetic voice").
// BÜTÜN dini mətn render anında nəşrlə yoxlanır (render.mjs: verify[], normText), uyğunsuzluqda throw. Yeni dini mətn YOXDUR.
// ═══════════════════════════════════════════════════════════════════════

/**
 * Yoxlama normallaşdırması — content-reviewer-in yoxlayıcısı ilə EYNİ (longfilm-verify.mjs): blok teqləri
 * (p/div/br/h1-6/li/ul/ol/blockquote/table/tr/td) → bir boşluq, qalan teqlər silinir, rəqəmli + amp/lt/gt/quot/apos/nbsp
 * entity-ləri açılır, boşluqlar bir boşluğa, kənarlar kəsilir. Dırnaq ƏVƏZLƏNMİR.
 */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
export const normText = (h) => String(h ?? '')
  .replace(/<\/?(p|div|br|h[1-6]|li|ul|ol|blockquote|table|tr|td)\b[^>]*>/gi, ' ')
  .replace(/<[^>]*>/g, '')
  .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] === '#'
    ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
    : (ENT[e.toLowerCase()] ?? m)))
  .replace(/\s+/g, ' ').trim()

/** YALNIZ diktor (TTS) üçün: ﷺ işarəsi səssiz, ` [ ] silinir, yapışıq durğudan sonra boşluq. Ekrandakı mətn DƏYİŞMİR. */
export const ttsText = (l) => String(l).replace(/\(?\s*ﷺ\s*\)?/g, ' ').replace(/[`[\]()"“”]/g, '').replace(/([a-z])([.,;:])([A-Za-z])/g, '$1$2 $3').replace(/\s+/g, ' ').trim()

export const LONG_GAP = 0.34, LONG_SECTION_GAP = 1.1   // diktor faylında sətirlər / bölmələr arası sükut (san) — voice.mjs ilə eyni

// TEST/DEV fiksturu (kolleksiya): YALNIZ artıq yoxlanmış günlük növbə elementləri (server/film-queue.js) — yeni mətn YOXDUR.
export async function devEntry(id) {
  if (id !== 'cdev-mix') return null
  const fq = (await import('../../server/film-queue.js')).default
  const items = ['q94-5', 'q2-153', 'q42-19'].map((q) => { const e = fq.byId(q); return { s: e.s, ayahs: e.ayahs, theme: e.theme, tafsir: { key: `${e.s}:${e.ayahs[0]}`, ref: e.tafsir.ref, api: e.tafsir.api, lines: e.tafsir.lines } } })
  return { id: 'cdev-mix', kind: 'collection', title: 'Ease, Patience and Provision', items, hadith: null, link: `/en/quran/${items[0].s}` }
}
/** Uzun film elementi: dev fiksturu və ya server/longfilm-queue.js (hold olsa da id ilə tapılır — render yoxlaması üçün) */
export async function longEntry(id) {
  const d = await devEntry(id); if (d) return d
  if (isMapShort(id)) { const e = (await import('../../server/shortmap-queue.js')).default.entry(id); if (!e) throw new Error(`xəritə kəsiyi yoxdur: ${id}`); return e }
  const lq = (await import('../../server/longfilm-queue.js')).default
  const e = lq.byId(id)
  if (!e) throw new Error(`uzun film növbədə yoxdur: ${id}`)
  return e
}
/** Diktorun bölmələri (sıra ilə): hər elementin təfsiri, sonra hədis. voice.mjs və longFilm EYNİ sıranı işlədir. */
export const longSections = (e) => [
  ...e.items.map((it, i) => ({ name: 'tafsir', item: i, ref: it.tafsir.ref, lines: it.tafsir.lines })),
  ...(e.hadith ? [{ name: 'hadith', item: -1, ref: e.hadith.ref, lines: e.hadith.lines }] : []),
].filter((x) => x.lines.length)
const refOfItem = (it) => `${it.s}:${it.ayahs[0]}${it.ayahs.length > 1 ? '-' + it.ayahs.at(-1) : ''}`

/**
 * Kəsikdə oxunan sətir k → hekayə beat-i beats[k] (artan). Oxunmayan beat-lər qonşu oxunan sətirlər arasındakı boşluğa bərabər
 * paylanır (ilk oxunandan əvvəlkilər tilavət vaxtına [audio, ilk sətir − 0.4], sonuncudan sonrakılar [son sətir, outro]) — xəritə
 * vəziyyəti hər oxunan sətrin əvvəlində uzun filmdəki kimi olur.
 * hold (xəritədə shortTail: 'hold'): sonuncu oxunandan SONRAKI beat-lər heç oynanmır (outro-dan çox sonra) — əks halda onlar
 * son ~1 saniyəyə sıxılır: kamera tullanır, halqalar üst-üstə düşür.
 */
export function beatTimes(beats, n, lineAt, lineEnd, audio, outro, hold = false) {
  const at = new Array(n).fill(null), end = new Array(n).fill(null)
  beats.forEach((b, k) => { at[b] = lineAt[k]; end[b] = lineEnd[k] })
  for (let b = 0; b < n; b++) {
    if (at[b] != null) continue
    let pb = b - 1; while (pb >= 0 && !beats.includes(pb)) pb--
    let nb = b + 1; while (nb < n && !beats.includes(nb)) nb++
    if (hold && nb >= n) { at[b] = +(outro + 60 + b).toFixed(2); end[b] = at[b] + 1; continue }
    const lo = pb >= 0 ? end[pb] : audio, hi = nb < n ? at[nb] - (pb >= 0 ? 0 : 0.4) : outro
    const m = nb - pb - 1, j = b - pb - 1, w = Math.max(0, hi - lo) / m
    at[b] = +(lo + j * w).toFixed(2); end[b] = +(lo + (j + 1) * w).toFixed(2)
  }
  return { at, end }
}

export async function longFilm(e, lang = 'en', { gap = 0.6, map = null } = {}) {
  if (lang !== 'en') throw new Error('hələlik yalnız en')
  const type = e.kind === 'collection' ? 'collection' : 'story'
  const verify = [], items = []
  for (const it of e.items) {
    let off = 0; const phrases = [], parts = [], cards = []
    for (const a of it.ayahs) {
      const seg = (await (await rfetch(segUrl(it.s, a))).json()).audio_files[0].segments
      let words = arWords(quran('quran-uthmani', it.s, a))
      // Yerli Uthmani mətnində 1-ci ayənin əvvəlində bəsmələ var (Fatihə/Tövbədən başqa), tilavət seqmentlərində yox → çıxarılır
      if (a === 1 && it.s !== 1 && it.s !== 9 && words.length === seg.length + 4 && noShadda(words.slice(0, 4).join(' ')) === noShadda(BASMALA())) { words = words.slice(4) }
      if (seg.length !== words.length) throw new Error(`${it.s}:${a}: söz sayı (${words.length}) ≠ segment sayı (${seg.length})`)
      const starts = words.map((_, i) => +(off + seg[i][2] / 1000).toFixed(3)), to = +(off + seg.at(-1)[3] / 1000).toFixed(3)
      const tr = trText(await (await rfetch(sahihUrl(it.s, a))).json())
      phrases.push({ ar: words, arStarts: starts, from: starts[0], to })
      cards.push({ a, words: tr.split(' ') })
      verify.push({ type: 'translation', url: sahihUrl(it.s, a), expect: tr, ref: `${it.s}:${a}` })
      parts.push({ url: `https://verses.quran.com/Alafasy/mp3/${pad3(it.s)}${pad3(a)}.mp3`, at: +off.toFixed(3) })
      off = to + gap
    }
    if (it.tafsir.lines.length) verify.push({ type: 'tafsir', api: it.tafsir.api, lines: it.tafsir.lines, norm: true })
    const m = meta[String(it.s - 1)]
    items.push({ s: it.s, ayahs: it.ayahs, theme: it.theme || e.theme || 'desert', ref: `Quran ${refOfItem(it)}`, surah: m.en, tafsir: it.tafsir, phrases, parts, cards, recLen: off - gap })
  }
  if (e.hadith) verify.push({ type: 'hadith', url: e.hadith.api || `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-${e.hadith.book}/${e.hadith.n}.json`, lines: e.hadith.lines })
  const secs = longSections(e), allLines = secs.flatMap((s) => s.lines)
  // Diktor (voice.mjs --long): bütün sətirlər bir faylda, hər sətrin söz vaxtları; yoxdursa (yalnız still) oxu tempi ilə stub
  let vj = null
  try { vj = JSON.parse(fs.readFileSync(new URL(`./voice/${e.id}-${lang}.json`, import.meta.url), 'utf8')) } catch { vj = null }
  if (vj && vj.text.join('\n') !== allLines.join('\n')) throw new Error(`səs köhnəlib (${e.id}): voice.mjs --long-u yenidən işə sal`)
  let vlines
  if (vj) vlines = vj.lines
  else {
    const ends = new Set(); let n = 0; for (const s of secs) { n += s.lines.length; ends.add(n - 1) }
    let at = 0; vlines = allLines.map((l, i) => {
      const w = l.split(' '), starts = w.map((_, k) => +(at + k * 0.36).toFixed(2)), from = +at.toFixed(2), to = +(at + w.length * 0.36).toFixed(2)
      at = to + LONG_GAP + (ends.has(i) && i < allLines.length - 1 ? LONG_SECTION_GAP : 0)
      return { from, to, starts }
    })
  }
  const hasTafsir = e.items.some((it) => it.tafsir.lines.length)
  const credit = ['Translation: Saheeh International', 'Recitation: Mishary Rashid Alafasy', ...(hasTafsir ? ['Tafsir Ibn Kathir (Abridged), excerpts'] : []), ...(e.hadith ? [`Hadith: ${e.hadith.ref} (English)`] : []), 'Narration: synthetic voice']
  // Şaquli xəritə kəsiyi (server/shortmap-queue.js): yan-fayl üçün diktorun BÜTÜN sətirləri (təfsir + hədis) və mənbələri
  const shortTafsir = e.short ? { ref: [...(hasTafsir ? [items[0].tafsir.ref] : []), ...(e.hadith ? [e.hadith.ref] : [])].join(' · '), lines: allLines } : null
  return {
    long: true, type, fps: 30, scene: type === 'collection' ? 'collection-film.js' : 'map-film.js', theme: items[0].theme,
    title: e.title, head: e.title, link: e.link || `/${lang}/quran/${items[0].s}`, mapData: map,
    plateSub: (!e.short && map?.plate?.sub) || items.map((x) => x.ref).join(' · '), short: Boolean(e.short),
    verse: { ref: items[0].ref }, items, hadith: e.hadith ? { ref: e.hadith.ref, lines: e.hadith.lines } : null,
    tafsir: shortTafsir || { ref: items.length === 1 ? items[0].tafsir.ref : 'Tafsir Ibn Kathir (Abridged), excerpts', lines: items.flatMap((x) => x.tafsir.lines) },
    verify, brand: 'muslims.cc', url: `muslims.cc${e.link || `/${lang}/quran/${items[0].s}`}`, credit,
    plan() {
      // Mütləq zaman xətti: lövhə → hər element (tilavət → kartlar → diktor) → hədis → son kadr
      const title = e.short ? 3.2 : 4.2; let t = title, li = 0   // Short: qısa giriş (ilk saniyələr həlledicidir)
      const chunks = [], sections = [], lineAt = [], lineEnd = [], rec = [], voice = [], itemsT = []
      const narrate = (sec, start, item) => {
        const first = li, L = sec.lines.length, base = vlines[first].from
        for (let k = 0; k < L; k++, li++) {
          const v = vlines[li], sh = start - base
          const abs = { from: v.from + sh, to: v.to + sh, starts: v.starts.map((x) => +(x + sh).toFixed(3)) }
          lineAt.push(+abs.from.toFixed(2)); lineEnd.push(+abs.to.toFixed(2))
          for (const c of chunk({ text: [allLines[li]], lines: [abs] })) chunks.push({ ...c, line: li, item })
        }
        const end = vlines[li - 1].to + (start - base)
        voice.push({ from: +Math.max(0, base - 0.02).toFixed(3), to: +(vlines[li - 1].to + 0.15).toFixed(3), at: +(start - 0.02).toFixed(3) })
        sections.push({ name: sec.name, ref: sec.ref, from: +(start - 0.25).toFixed(2), to: +(end + 0.4).toFixed(2) })
        void first
        return end
      }
      items.forEach((it, i) => {
        const from = t, audio = +(t + 0.5).toFixed(2), verseEnd = +(audio + it.recLen).toFixed(2)
        for (const p of it.parts) rec.push({ url: p.url, at: +(audio + p.at).toFixed(3) })
        it.phrasesT = it.phrases.map((p, k) => ({ ar: p.ar, arStarts: p.arStarts.map((x) => +(audio + x).toFixed(3)), to: +(audio + p.to).toFixed(3), from: +(audio + p.from).toFixed(3), until: +(k + 1 < it.phrases.length ? audio + it.phrases[k + 1].from - 0.3 : verseEnd + 0.35).toFixed(3) }))
        let c = +(verseEnd + 0.5).toFixed(2)
        it.cardsT = it.cards.map((cd) => { const d = Math.min(10, Math.max(3.6, cd.words.length * 0.3 + 1.2)); const r = { words: cd.words, ref: `Quran ${it.s}:${cd.a} · Saheeh International`, from: c, to: +(c + d).toFixed(2) }; c = +(c + d + 0.25).toFixed(2); return r })
        sections.push({ name: 'verse', ref: it.ref, from: +(audio - 0.3).toFixed(2), to: +(c - 0.1).toFixed(2) })
        const sec = secs.find((x) => x.name === 'tafsir' && x.item === i)
        const narr = +(c + 0.35).toFixed(2), end = sec ? narrate(sec, narr, i) : c
        t = +(end + 0.9).toFixed(2)
        itemsT.push({ theme: it.theme, from, audio, verseEnd, narr, to: t })
      })
      const hsec = secs.find((x) => x.name === 'hadith')
      if (hsec) { const end = narrate(hsec, +(t + 0.3).toFixed(2), -1); t = +(end + 0.6).toFixed(2) }
      const outro = +(t + 0.6).toFixed(2)
      // Kəsik: xəritə beat-ləri hekayənin BÜTÜN sətirlərinə görədir → oxunan sətirlər öz beat-inə, oxunmayanlar ara boşluqlara sıxılır
      if (e.beats) { const r = beatTimes(e.beats, map?.beats?.length || Math.max(...e.beats) + 1, lineAt, lineEnd, itemsT[0].audio, outro, map?.shortTail === 'hold'); lineAt.splice(0, lineAt.length, ...r.at); lineEnd.splice(0, lineEnd.length, ...r.end) }
      this.chunks = chunks; this.sections = sections; this.audioEvents = { rec, voice }
      this.time = { title, outro, total: +(outro + (e.short ? 4 : 5)).toFixed(2), lineAt, lineEnd, items: itemsT, voice: items.length ? itemsT[0].narr : title, audio: itemsT[0].audio, verseEnd: itemsT[0].verseEnd, trans: itemsT[0].verseEnd + 0.5 }
    },
  }
}

/**
 * YouTube fəsilləri (chapters) — film.plan() zaman xəttindən. Adlar YALNIZ sabit ingiliscə sözlər + istinad (dini mətn yox).
 * Hekayə: Introduction → Recitation — Quran s:a → Translation → Tafsir Ibn Kathir → Hadith — <istinad> → Closing.
 * Kolleksiya: hər element bir fəsil ("Quran s:a") (+ hədis, son kadr). YouTube qaydası: ilki 0:00, hər biri ≥ 10 s —
 * 10 s-dən yaxın fəsil əvvəlkini əvəz edir (ilk fəsil 0:00-da qalır, adı yenisinin adı olur); sonuncu sona ≥ 10 s qalmalıdır.
 */
export function longChapters(film) {
  const T = film.time, total = T && T.total
  if (!T || !Array.isArray(T.items) || !(total > 0)) return null
  const raw = [{ t: 0, label: 'Introduction' }]
  const sec = (name, ref) => (film.sections || []).find((x) => x.name === name && (ref == null || x.ref === ref))
  film.items.forEach((it, i) => {
    const IT = T.items[i], ref = it.ref.replace(/^Quran\s+/i, '')
    if (!IT) return
    if (film.type === 'collection') { raw.push({ t: IT.from, label: `Quran ${ref}` }); return }
    raw.push({ t: IT.audio, label: `Recitation — Quran ${ref}` })
    if (it.cardsT && it.cardsT.length) raw.push({ t: it.cardsT[0].from, label: 'Translation' })
    raw.push({ t: IT.narr, label: 'Tafsir Ibn Kathir' })
  })
  const h = film.hadith && sec('hadith')
  if (h) raw.push({ t: Math.max(0, h.from), label: `Hadith — ${film.hadith.ref}`.slice(0, 60) })
  raw.push({ t: T.outro, label: 'Closing' })
  const out = []
  for (const c of raw) {
    const t = Math.floor(c.t)
    if (!out.length) { out.push({ t: 0, label: c.label }); continue }
    if (t - out.at(-1).t >= 10) { out.push({ t, label: c.label }); continue }
    if (out.length === 1) out[0].label = c.label
    else { out.pop(); if (t - out.at(-1).t >= 10) out.push({ t, label: c.label }) }
  }
  while (out.length > 1 && Math.floor(total) - out.at(-1).t < 10) out.pop()
  return out.length >= 3 ? out.slice(0, 20) : null
}

/** Uzun film yan-faylı (render anında, mətn YOXLANDIQDAN sonra) — server FILMS.parseLongMeta oxuyur. */
export function longSidecar(film, id, day = null) {
  const tr = film.verify.filter((v) => v.type === 'translation')
  return {
    kind: 'long', type: film.type, id, day, title: String(film.title),
    items: film.items.map((it) => ({
      ref: it.ref.replace(/^Quran\s+/i, ''),
      verse: tr.filter((v) => v.ref.split(':')[0] === String(it.s) && it.ayahs.includes(Number(v.ref.split(':')[1]))).map((v) => v.expect).join(' ').trim(),
      tafsir: it.tafsir.lines.join(' ').trim(), tafsirRef: it.tafsir.ref,
    })),
    hadith: film.hadith ? film.hadith.lines.join(' ').trim() : null, hadithRef: film.hadith ? film.hadith.ref : null,
    link: film.link, durationS: Math.round(film.time.total), audio: 'alafasy',
    ...(longChapters(film) ? { chapters: longChapters(film) } : {}),
  }
}

// ── Şaquli XƏRİTƏ Short (9:16, ≤ 90 s): server/shortmap-queue.js kəsiyi → longFilm (eyni yoxlama / səs / xəritə), portret kadr ──
export const SHORT_MAX_SEC = 90
export const isMapShort = (id) => /^s-[a-z0-9-]+$/.test(String(id || ''))
export async function mapShortFilm(id, lang = 'en', { map = null } = {}) {
  const e = await longEntry(id)
  const film = await longFilm(e, lang, { map })
  return Object.assign(film, { portrait: true, story: e.story })
}

// ═══════════════════════════════════════════════════════════════════════
// YALNIZ QURAN filmi (server/quran-queue.js; id a<surə>-<ayə>[-<ayə>] — 9:16 Short, surah-<n> — 16:9 tam surə): quran-film.js.
// Mətn mənbələri (hamısı nəşrdən, render anında): ərəbcə — KFGQPC Hafs mətni (api.quran.com text_qpc_hafs; şriftin öz mətni, ayə nömrəsi
// daxil) və saytın yerli Uthmani mətni ilə hərf skeleti tutuşdurulur; tərcümə — Saheeh International (quran.com 20); tilavət — Alafasy.
// ═══════════════════════════════════════════════════════════════════════
export const isQuranFilm = (id) => /^(a\d|surah-\d)/.test(String(id || ''))
export const isQuranShort = (id) => /^a\d/.test(String(id || ''))
/** Hərf skeleti: hərəkə, kiçik işarə, həmzə, əlif (yazı qaydası fərqi) atılır; ى ئ ي → ي, ؤ و → و, ة → ه */
export const skeleton = (x) => String(x).replace(/[ىئيی]/g, 'ي').replace(/ؤ/g, 'و').replace(/ة/g, 'ه').replace(/[^\u0628-\u063A\u0641-\u064A]/g, '')
const arDigits = (x) => String(x).replace(/\D/g, '') || [...String(x)].map((c) => c.charCodeAt(0) - 0x660).filter((n) => n >= 0 && n <= 9).join('')
/** Transliterasiya işarələri (ā ḥ ū ʿ …) sadə latın hərfinə — saytdakı Saheeh International nüsxəsinin yazılışı ("Allah"); söz dəyişmir */
export const plainLatin = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ʿʾ]/g, '').normalize('NFC')
const qcVerse = (s, a) => `https://api.quran.com/api/v4/verses/by_key/${s}:${a}?fields=text_qpc_hafs`

async function surahText(s) {
  const [v, t, r] = await Promise.all([
    (async () => { const out = []; for (let p = 1; p; ) { const j = await (await rfetch(`https://api.quran.com/api/v4/verses/by_chapter/${s}?fields=text_qpc_hafs&per_page=50&page=${p}`)).json(); out.push(...j.verses); p = j.pagination.next_page } return out })(),
    (async () => (await (await rfetch(`https://api.quran.com/api/v4/quran/translations/20?chapter_number=${s}`)).json()).translations)(),
    (async () => { const out = []; for (let p = 1; p; ) { const j = await (await rfetch(`https://api.quran.com/api/v4/recitations/7/by_chapter/${s}?fields=segments&per_page=50&page=${p}`)).json(); out.push(...j.audio_files); p = j.pagination.next_page } return out })(),
  ])
  const n = meta[String(s - 1)].ayahs
  if (v.length !== n || t.length !== n || r.length !== n) throw new Error(`surə ${s}: ayə sayı uyğun deyil (${v.length}/${t.length}/${r.length} ≠ ${n})`)
  return { v, t, r }
}
/** Mənzərə kəsikləri: ayə sərhədlərində, hər plan ~7–15 s; uzun filmdə mövzu hər 4 plandan bir dəyişir */
export function quranScenes(starts, total, themes, per = 4) {
  const cuts = [0], marks = [...starts.slice(1), total]
  for (const m of marks) {
    const gapS = m - cuts.at(-1); if (gapS < 7.5 && m !== total) continue
    const k = Math.max(1, Math.round(gapS / 11)), a = cuts.at(-1)
    for (let i = 1; i <= k; i++) cuts.push(a + gapS * i / k)
  }
  const c = cuts.slice(0, -1); if (c.length > 1 && total - c.at(-1) < 5) c.pop()
  return c.map((from, i) => ({ from: +from.toFixed(2), theme: themes[(i / per | 0) % themes.length] }))
}
// Uzun ayə ekranda hissə-hissə gəlir (sahib, 2027-01-02): kəsik yerləri quran-cuts.json — [ərəbcə söz sonu, ingiliscə söz sonu]; n = söz sayı.
// Mətn dəyişmir, yalnız bölünür; söz sayı uyğun gəlməsə ayə bütöv göstərilir. Kəsikləri content-reviewer yoxlayıb.
const CUTS = JSON.parse(fs.readFileSync(new URL('./quran-cuts.json', import.meta.url), 'utf8'))
const AR_LETTER = /[\u0621-\u064a\u0671]/
/** Ərəbcə sözlər; ayə nömrəsi və səcdə nişanı əvvəlki, ۞ sonrakı sözə bitişik qalır */
export const arTokens = (ar) => { const out = []; let pre = ''; for (const w of ar.split(/\s+/)) { if (AR_LETTER.test(w)) { out.push(pre + w); pre = '' } else if (w.startsWith('\u06de') || !out.length) pre += w + '\u00a0'; else out[out.length - 1] += '\u00a0' + w } return out }
/** r: { s, a, ar, en, seg, len } → [{ ar: [söz], en, at }] (at — ayənin səsində saniyə) */
export function ayahParts(r, cutsOf = CUTS) {
  const ar = arTokens(r.ar), en = r.en.split(' '), c = r.basmala ? null : cutsOf[`${r.s}:${r.a}`]
  if (!c || !c.cuts.length || c.n[0] !== ar.length || c.n[1] !== en.length || !r.seg) return [{ ar, en: r.en, at: 0 }]
  let pa = 0, pe = 0, at = 0
  return [...c.cuts, c.n].map(([b, d]) => {
    const p = { ar: ar.slice(pa, b), en: en.slice(pe, d).join(' '), at }
    const k = r.seg.findLastIndex((x) => x[0] < b); at = k < 0 ? at : r.seg[k][3] / 1000   // qari geri qayıdıb təkrar edirsə — son təkrarın sonu
    pa = b; pe = d; return p
  })
}
export async function quranFilm(id, lang = 'en') {
  if (lang !== 'en') throw new Error('hələlik yalnız en')
  const Q = (await import('../../server/quran-queue.js')).default, short = isQuranShort(id), e = short ? Q.shortById(id) : Q.longById(id)
  if (!e) throw new Error(`Quran növbəsində yoxdur: ${id}`)
  const { s, ayahs } = e, m = meta[String(s - 1)], T = await surahText(s), gap = short ? 0.3 : 0.4, full = ayahs.length === m.ayahs
  const SEO = (await import('../../server/youtube-seo.js')).default, name = `Surah ${SEO.surahName(s)}`
  const rows = []
  if (ayahs[0] === 1 && s !== 9 && s !== 1) {   // bəsmələ: 1:1 tilavəti, nömrəsiz
    const b = await (await rfetch(qcVerse(1, 1))).json(), seg = (await (await rfetch(segUrl(1, 1))).json()).audio_files[0].segments
    rows.push({ basmala: true, s: 1, a: 1, ar: b.verse.text_qpc_hafs.replace(/\s*[\u0660-\u0669]+\s*$/, ''), en: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.', len: seg.at(-1)[3] / 1000 })
    const pub = plainLatin(trText(await (await rfetch('https://api.quran.com/api/v4/quran/translations/20?verse_key=1:1')).json()))
    if (pub !== rows[0].en) throw new Error(`bəsmələ tərcüməsi nəşrlə eyni deyil: ${pub}`)
  }
  for (const a of ayahs) {
    const v = T.v[a - 1], seg = T.r[a - 1].segments, ar = v.text_qpc_hafs.trim(), en = plainLatin(normText(T.t[a - 1].text.replace(/<sup[^>]*>.*?<\/sup>/g, '')))
    if (v.verse_key !== `${s}:${a}` || T.r[a - 1].verse_key !== `${s}:${a}` || !seg?.length || !en) throw new Error(`${s}:${a}: məlumat natamamdır`)
    if (arDigits(ar.split(/\s+/).at(-1)) !== String(a)) throw new Error(`${s}:${a}: ayə nömrəsi uyğun deyil`)
    let loc = quran('quran-uthmani', s, a); if (a === 1 && s !== 1 && s !== 9) { const w = arWords(loc); if (noShadda(w.slice(0, 4).join(' ')) === noShadda(BASMALA())) loc = w.slice(4).join(' ') }
    if (skeleton(ar) !== skeleton(loc)) throw new Error(`${s}:${a}: ərəbcə mətn yerli nüsxə ilə uyğun deyil\n  ${skeleton(ar)}\n  ${skeleton(loc)}`)
    rows.push({ s, a, ar, en, seg, len: seg.at(-1)[3] / 1000 })
  }
  const ref = `${s}:${ayahs[0]}${ayahs.length > 1 ? '-' + ayahs.at(-1) : ''}`
  // Uzun filmdə mövzular növbələşir (sıra surə nömrəsindən); bağ səhnəsi yalnız 55-ci surədə
  const base = ['cosmos', 'mountains', 'sea', 'dawn', 'desert', 'water', ...(s === 55 ? ['garden'] : [])], themes = short ? [e.theme] : base.map((_, i) => base[(i * 5 + s) % base.length])
  return {
    long: true, quran: true, full, type: short ? 'ayah' : 'surah', portrait: short, fps: 30, scene: 'quran-film.js', theme: themes[0], seed: id,
    title: name, head: name, link: e.link, ref: full ? `${name} · ${s}` : `Quran ${ref}`, verse: { s, a: ayahs[0], ref: `Quran ${ref}` }, rows, verify: [],
    brand: 'muslims.cc', credit: ['Recitation: Mishary Rashid Alafasy', 'Translation: Saheeh International'],
    plan() {
      let t = 0.55; const items = [], rec = [], n = rows.length
      for (const r of rows) { rec.push({ url: `https://verses.quran.com/Alafasy/mp3/${pad3(r.s)}${pad3(r.a)}.mp3`, at: +t.toFixed(3) }); items.push({ audio: +t.toFixed(2), verseEnd: +(t + r.len).toFixed(2) }); t += r.len + gap }
      const last = items.at(-1).verseEnd, outro = +(last + 0.75).toFixed(2), total = +(outro + (short ? 2.4 : 4)).toFixed(2)
      // Yazı tilavətdən bir az əvvəl gəlir, növbəti ayəyə qədər qalır
      this.cards = rows.flatMap((r, i) => {
        const from = i ? +(items[i].audio - 0.34).toFixed(2) : 0.05, to = +(i < n - 1 ? items[i + 1].audio - 0.3 : outro).toFixed(2)
        return ayahParts(r).map((p, k, all) => ({ basmala: r.basmala, a: r.a, part: k, ar: p.ar, en: p.en, from: k ? +(items[i].audio + p.at - 0.12).toFixed(2) : from, to: all[k + 1] ? +(items[i].audio + all[k + 1].at - 0.02).toFixed(2) : to }))
      })
      this.scenes = quranScenes(this.cards.map((x) => x.from), total, themes)   // mənzərə yazı ilə birlikdə dəyişir
      const themeAt = (x) => (this.scenes.findLast((c) => x >= c.from) || this.scenes[0]).theme
      this.time = { audio: items[0].audio, verseEnd: last, outro, total, items: items.map((x, i) => ({ ...x, from: i ? x.audio : 0, theme: themeAt(x.audio) })) }
      this.sections = []; this.chunks = []; this.audioEvents = { rec, voice: [] }
    },
  }
}
const quranCues = (film) => film.cards.flatMap((c) => splitCue(c.en, +c.from.toFixed(2), +c.to.toFixed(2)))
/** Yan-fayl (server/films.js parseFilmMeta / parseLongMeta, quran: true) — yalnız nəşr tərcüməsi; təfsir yoxdur */
export function quranSidecar(film, id, day = null, maxBytes = film.portrait ? FILM_META_MAX : LONG_META_MAX) {
  const ref = film.verse.ref.replace(/^Quran /, ''), verse = film.rows.filter((r) => !r.basmala).map((r) => r.en).join(' ')
  const base = { id, day, quran: true, full: film.full, title: film.title, link: film.link, audio: 'alafasy' }
  const side = film.portrait
    ? { ...base, ref, verse, coverMs: Math.round(Math.min(film.time.verseEnd, film.cards.find((c) => !c.basmala).from + 1.2) * 1000), ...(film.series ? { series: film.series } : {}) }
    : { ...base, kind: 'long', type: 'surah', items: [{ ref, verse }], durationS: Math.round(film.time.total), ...(quranChapters(film) ? { chapters: quranChapters(film) } : {}) }
  let cues = quranCues(film); const size = (o) => Buffer.byteLength(JSON.stringify(o), 'utf8')
  for (let k = 0; k < 6; k++) { if (cues.length <= CUES_MAX && size({ ...side, cues }) <= maxBytes) return { ...side, cues }; const mm = mergeCues(cues); if (mm.length === cues.length) break; cues = mm }
  return side
}
/** Fəsillər: ~10 bərabər hissə, "Ayah 1–9" (sabit söz + nömrə) */
export function quranChapters(film) {
  const c = film.cards.filter((x) => !x.basmala && !x.part), step = Math.max(1, Math.ceil(c.length / 10)), out = []
  for (let i = 0; i < c.length; i += step) { const t = out.length ? Math.floor(c[i].from) : 0; if (out.length && (t - out.at(-1).t < 10 || film.time.total - t < 12)) continue; out.push({ t, i }) }
  return out.length >= 3 ? out.map((x, k) => { const b = (out[k + 1]?.i ?? c.length); return { t: x.t, label: b - x.i > 1 ? `Ayahs ${c[x.i].a}-${c[b - 1].a}` : `Ayah ${c[x.i].a}` } }) : null
}
