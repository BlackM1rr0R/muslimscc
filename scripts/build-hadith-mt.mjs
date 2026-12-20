// ═══════════════════════════════════════════════════════
// Hədislərin AI tərcüməsi (sahibin qərarı, 2026-12-14) — src/data/hadithMt/<dil>.json yaradır
//
//   node scripts/build-hadith-mt.mjs --dir <iş qovluğu>
//
// Qovluq: out/<dil>.part<N>.json — [{ id, text, flag? }] (tərcümə), in/<dil>.json — tərcümə olunan ərəb mətni
// (shortMatn) + HE istinadları. Dillər: az, en, ru, tr (ərəbcədə tərcümə yoxdur).
//
// QAYDALAR:
//   • AI tərcüməsi HadeethEnc (HE) mətnindən AYRICA saxlanılır (hadiths.js → text / he sahələrinə yazılmır);
//     HE həmişə üstündür — həmin dildə HE tərcüməsi olan id atılır (xəbərdarlıqla).
//   • Göstərilən yerdə həmişə etiketlə: «Süni intellekt tərcüməsi — əsli ərəbcədir» (src/utils/hadithMt.js).
//   • İndeksləmə dəyişmir: AI tərcüməsi olan, HE-si olmayan dil versiyası noindex qalır (HADITH_TL yalnız HE).
//   • Yoxlama: id HADITH_IDS-dədir; mətn boş deyil; «<» və «>» yoxdur; in/<dil>.json-dakı hər id (HE-si olmayan)
//     tərcümə olunub; id təkrarlanmır. Xəta varsa fayl yazılmır (exit 1).
//   • Matnın sonu əl ilə kəsilən hədislərdə (src/data/hadithMatnEnd.js) tərcümə də orada bitir: MT_TRIM — həmin
//     ravi / müəllif qeydinin tərcüməsinin başlanğıcı; ondan sonrakı hissə SİLİNİR (heç nə yenidən yazılmır).
//   • src/data/hadithSnippets.js qeydlərinin mt sahəsi də yenilənir (kiçik vidjetlər böyük faylı yükləmir).
// Yoxlama: tests/unit/hadith-mt.test.js
//
// II MƏRHƏLƏ — 44 əlavə dil (hazırlıq 2026-12-20; iş qovluğu: node scripts/prep-hadith-mt2.mjs <qovluq>):
//   node scripts/build-hadith-mt.mjs --extra --dir <qovluq>
//   out/<dil>.part<N>.json — [{ id, text }] ərəbcədən həmin dilə; out/labels.json — { <dil>: etiket } (həmin dildə
//   «AI tərcüməsi — əsli ərəbcədir»). Yalnız həmin dildə HE tərcüməsi OLMAYAN id-lər (public/data/hadith-he/<dil>.json).
//   Çıxış: public/data/hadith-mt/<dil>.json — { src: 'ai', from: 'ar', label, t: { id: mətn } } (brauzerdə yüklənir,
//   JS paketinə düşmür). Sonra dil src/utils/hadithMt.js → MT2_LANGS-ə əlavə olunur. Etiketsiz dil yazılmır.
//   İndeksləmə dəyişmir: əlavə dildə hədis səhifəsi onsuz da prerender olunmur, canonical → /en (seo/routes.js).
// Yoxlama: tests/unit/hadith-mt2.test.js
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const MT_LANGS = ['az', 'en', 'ru', 'tr']
export const MT_DIR = path.join(ROOT, 'src', 'data', 'hadithMt')

// Matnın sonu əl ilə (hadithMatnEnd.js) — tərcümədə ravi / müəllif qeydinin BAŞLANĞICI (bu yerdən sona qədər silinir)
export const MT_TRIM = {
  125: { az: '— Ravi hədisi', en: 'And he narrated the hadith similar', ru: 'И (передатчик) изложил', tr: '–(Ravi) hadisi' },
  511: { az: 'Osman dedi:', ru: 'Сказал ‘Усман', tr: 'Osman, Muâviye' },
  699: { az: 'Əhməd dedi:' },
  782: { az: 'Muaz bunu əs-Sunabihiyə' },
  795: { az: '[Buxari və Müslim' },
  940: { az: 'İbn İsa öz', en: 'Ibn ‘Isa said', ru: 'А Ибн Иса', tr: 'İbn Îsâ kendi' },
  1082: { az: 'Amr ibn Əli dedi', en: '‘Amr ibn ‘Ali said', ru: 'Амр ибн Али сказал', tr: 'Amr b. Ali dedi' },
  1101: { az: 'Müslim dedi:', en: 'Muslim said: I heard', ru: 'Муслим сказал:', tr: 'Müslim dedi ki:' },
  1276: { az: 'Quteybənin hədisində', en: 'The words “while they are like that” are not', ru: 'А в хадисе Кутайбы', tr: 'Kuteybe\'nin hadisinde' },
  1444: { az: 'Abbas bu rəvayətdə', en: '‘Abbas said in it', ru: 'Аббас сказал в своей', tr: 'Abbâs bu rivayette' },
  1512: { az: 'Süfyan öz rəvayətində', en: 'Sufyan said in his', ru: 'А Суфьян сказал', tr: 'Süfyân kendi hadisinde' },
  1600: { az: 'Mahmud öz rəvayətində', en: 'Mahmud said in his', ru: 'А Махмуд сказал', tr: 'Mahmûd kendi hadisinde' },
  1686: { az: 'Süfyana dedim', en: 'I said to Sufyan', ru: 'Я сказал Суфьяну', tr: 'Süfyân\'a: “Ma\'mer' },
  1786: { en: '[Reported by al-Bukhari', ru: '(Передали аль-Бухари', tr: '(Buhârî ve Müslim' },
  1817: { az: 'Səidə deyildi', en: 'It was said to Sa‘id', ru: 'Саиду сказали', tr: 'Saîd\'e:' },
  1903: { az: 'Dedi: Əbu Hureyradan', en: 'He said: And Abu ‘Uthman', ru: 'Он (ат-Тирмизи) сказал', tr: 'Dedi ki: Ebû Hureyre\'den' },
  1921: { az: 'İbn Nümeyr dedi', en: 'Ibn Numayr said', ru: 'А Ибн Нумайр', tr: 'İbn Nümeyr ise' },
  1959: { en: '[Reported by Muslim]', ru: '(Передал Муслим)', tr: '(Müslim rivayet' },
}

const count = (s, ch) => s.split(ch).length - 1
/** Kəsimdən sonra qoşa qalmayan bağlayan dırnağı at (yalnız sondan; açılan dırnaqdan çox bağlayan varsa) */
function dropUnpaired(s) {
  let t = s.trimEnd()
  for (const [o, c] of [['“', '”'], ['«', '»']]) {
    while (t.endsWith(c) && count(t, c) > count(t, o)) t = t.slice(0, -1).trimEnd()
  }
  return t
}

/** MT_TRIM: tərcüməni ravi qeydinin başlanğıcında kəs. Nümunə tapılmasa — xəta (tərcümə dəyişib). */
export function trimMt(id, lang, text) {
  const m = MT_TRIM[id]?.[lang]
  if (!m) return text
  const i = text.indexOf(m)
  if (i <= 0) throw new Error(`MT_TRIM ${lang} ${id}: «${m}» tapılmadı`)
  return dropUnpaired(text.slice(0, i).replace(/[\s—–-]+$/, ''))
}

/**
 * Bir dilin tərcümələrini yoxla və birləşdir.
 *   parts — [{ id, text, flag? }] (bütün hissələr), expected — in/<dil>.json id-ləri,
 *   ids — HADITH_IDS (Set, sətir), heHas(id) — həmin dildə HE tərcüməsi varmı.
 * Nəticə: { map: { id: text }, errors: [], skipped: [] }
 */
export function mergeLang(lang, parts, expected, ids, heHas) {
  const map = {}
  const errors = []
  const skipped = []
  for (const x of parts) {
    const id = Number(x?.id)
    const text = String(x?.text ?? '').trim()
    if (!Number.isInteger(id) || !ids.has(String(id))) { errors.push(`${lang} ${x?.id}: id HADITH_IDS-də yoxdur`); continue }
    if (!text) { errors.push(`${lang} ${id}: boş mətn`); continue }
    if (/[<>]/.test(text)) { errors.push(`${lang} ${id}: «<» və ya «>» var`); continue }
    if (map[id] != null) { errors.push(`${lang} ${id}: təkrar id`); continue }
    if (heHas(id)) { skipped.push(id); continue }
    let t
    try { t = trimMt(id, lang, text) } catch (e) { errors.push(e.message); continue }
    if (!t) { errors.push(`${lang} ${id}: kəsimdən sonra boş`); continue }
    map[id] = t
  }
  for (const id of expected) {
    if (map[id] == null && !skipped.includes(Number(id)) && !heHas(Number(id))) errors.push(`${lang} ${id}: tərcümə yoxdur (in/${lang}.json-da var)`)
  }
  const sorted = Object.fromEntries(Object.keys(map).map(Number).sort((a, b) => a - b).map(k => [k, map[k]]))
  return { map: sorted, errors, skipped }
}

/** Qovluqdan oxu: { parts: { lang: [...] }, expected: { lang: [id] } } */
export function readDir(dir, langs = MT_LANGS) {
  const parts = {}
  const expected = {}
  const files = fs.readdirSync(path.join(dir, 'out'))
  for (const l of langs) {
    parts[l] = files.filter(f => new RegExp(`^${l}\\.part\\d+\\.json$`).test(f)).sort()
      .flatMap(f => JSON.parse(fs.readFileSync(path.join(dir, 'out', f), 'utf8')))
    const inF = path.join(dir, 'in', `${l}.json`)
    expected[l] = fs.existsSync(inF) ? JSON.parse(fs.readFileSync(inF, 'utf8')).map(x => Number(x.id)) : []
  }
  return { parts, expected }
}

/** src/data/hadithMt/<dil>.json — { id: mətn } (yoxdursa boş) */
export function loadMt(lang) {
  const f = path.join(MT_DIR, `${lang}.json`)
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}
}

/** Kiçik vidjet qeydinin mt sahəsi: HE-si olmayan dillərdə AI tərcüməsi */
export function snippetMt(id, heText, mt) {
  return Object.fromEntries(MT_LANGS.filter(l => !heText?.[l] && mt[l]?.[id]).map(l => [l, mt[l][id]]))
}

export const MT2_DIR = path.join(ROOT, 'public', 'data', 'hadith-mt')
const HE_DIR = path.join(ROOT, 'public', 'data', 'hadith-he')

/** II mərhələ etiketi: boş deyil, «<»/«>» yoxdur, 120 simvoldan qısa */
export function checkLabel(lang, label) {
  const t = String(label ?? '').trim()
  if (!t) return `${lang}: etiket yoxdur (out/labels.json)`
  if (/[<>]/.test(t) || t.length > 120) return `${lang}: etiket yararsızdır`
  return null
}

/** HE tərcüməsi varmı? — saytın hədisinin he id-si + həmin dilin HE faylı */
export function heHasFor(heT, heOf) {
  return (id) => { const he = heOf.get(id); return Boolean(he && heT[he] && String(heT[he]).trim()) }
}

async function mainExtra(dir) {
  const { HADITHS } = await import('../src/data/hadiths.js')
  const { HADITH_IDS } = await import('../src/seo/hadithIds.js')
  const { EXTRA_LANGS } = await import('../src/seo/langs.js')
  const ids = new Set(HADITH_IDS.map(String))
  const heOf = new Map(HADITHS.en.map(h => [h.id, h.he]))
  const langs = Object.keys(EXTRA_LANGS).filter(l => EXTRA_LANGS[l].ui)
  const outFiles = fs.readdirSync(path.join(dir, 'out'))
  const ready = langs.filter(l => outFiles.some(f => new RegExp(`^${l}\\.part\\d+\\.json$`).test(f)))
  if (!ready.length) { console.error('out/<dil>.part<N>.json yoxdur'); process.exit(1) }
  const labelsF = path.join(dir, 'out', 'labels.json')
  const labels = fs.existsSync(labelsF) ? JSON.parse(fs.readFileSync(labelsF, 'utf8')) : {}
  const { parts, expected } = readDir(dir, ready)
  let errors = []
  const out = {}
  for (const l of ready) {
    const heF = path.join(HE_DIR, `${l}.json`)
    const heT = fs.existsSync(heF) ? JSON.parse(fs.readFileSync(heF, 'utf8')).t || {} : {}
    const r = mergeLang(l, parts[l], expected[l], ids, heHasFor(heT, heOf))
    const le = checkLabel(l, labels[l])
    errors = errors.concat(r.errors, le ? [le] : [])
    if (r.skipped.length) console.warn(`${l}: HE tərcüməsi olan ${r.skipped.length} id atıldı`)
    out[l] = { src: 'ai', from: 'ar', label: String(labels[l] || '').trim(), t: r.map }
  }
  if (errors.length) {
    console.error(`XƏTA (${errors.length}):\n` + errors.slice(0, 200).join('\n'))
    process.exit(1)
  }
  fs.mkdirSync(MT2_DIR, { recursive: true })
  let bytes = 0
  for (const l of ready) {
    const body = JSON.stringify(out[l]) + '\n'
    fs.writeFileSync(path.join(MT2_DIR, `${l}.json`), body)
    bytes += Buffer.byteLength(body)
    console.log(`hadith-mt/${l}.json: ${Object.keys(out[l].t).length}`)
  }
  console.log(`cəmi ${(bytes / 1024 / 1024).toFixed(2)} MB — indi src/utils/hadithMt.js → MT2_LANGS: ${JSON.stringify(ready)}`)
}

async function main() {
  if (process.argv.includes('--extra')) {
    const j = process.argv.indexOf('--dir')
    if (j < 0) { console.error('istifadə: node scripts/build-hadith-mt.mjs --extra --dir <qovluq>'); process.exit(2) }
    return mainExtra(process.argv[j + 1])
  }
  const i = process.argv.indexOf('--dir')
  const dir = i > 0 ? process.argv[i + 1] : null
  if (!dir) { console.error('istifadə: node scripts/build-hadith-mt.mjs --dir <qovluq>'); process.exit(2) }
  const { HADITHS } = await import('../src/data/hadiths.js')
  const { HADITH_IDS } = await import('../src/seo/hadithIds.js')
  const ids = new Set(HADITH_IDS.map(String))
  const { parts, expected } = readDir(dir)
  const out = {}
  let errors = []
  for (const l of MT_LANGS) {
    const he = new Map(HADITHS[l].map(h => [h.id, h]))
    const heHas = (id) => { const h = he.get(id); return Boolean(h && h.he && String(h.text || '').trim()) }
    const r = mergeLang(l, parts[l], expected[l], ids, heHas)
    errors = errors.concat(r.errors)
    if (r.skipped.length) console.warn(`${l}: HE tərcüməsi olan ${r.skipped.length} id atıldı: ${r.skipped.join(', ')}`)
    out[l] = r.map
  }
  if (errors.length) {
    console.error(`XƏTA (${errors.length}):\n` + errors.join('\n'))
    process.exit(1)
  }
  fs.mkdirSync(MT_DIR, { recursive: true })
  for (const l of MT_LANGS) {
    fs.writeFileSync(path.join(MT_DIR, `${l}.json`), JSON.stringify(out[l], null, 1) + '\n')
    console.log(`hadithMt/${l}.json: ${Object.keys(out[l]).length}`)
  }
  // ── src/data/hadithSnippets.js — mt sahəsi (qalan hər şey olduğu kimi) ──
  const snipFile = path.join(ROOT, 'src', 'data', 'hadithSnippets.js')
  const src = fs.readFileSync(snipFile, 'utf8')
  const k = src.indexOf('export const HADITH_SNIPPETS')
  const { HADITH_SNIPPETS } = await import('../src/data/hadithSnippets.js')
  const snippets = {}
  for (const [id, s] of Object.entries(HADITH_SNIPPETS)) {
    const { mt: _old, g, ...rest } = s
    const mt = snippetMt(Number(id), s.text, out)
    snippets[id] = { ...rest, ...(Object.keys(mt).length ? { mt } : {}), g }
  }
  fs.writeFileSync(snipFile, src.slice(0, k) + `export const HADITH_SNIPPETS = ${JSON.stringify(snippets, null, 1)}\n`)
  console.log('hadithSnippets.js: mt yeniləndi')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
