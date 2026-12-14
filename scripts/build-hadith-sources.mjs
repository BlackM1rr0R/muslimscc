// ═══════════════════════════════════════════════════════
// Hədislər — YALNIZ hərfi mənbə (sahibin qərarı, 2026-12-11: "hibrid")
//
//   node scripts/build-hadith-sources.mjs [--fawaz <dir>] [--he <dir>] [--lists <dir>]
//   node scripts/build-hadith-sources.mjs --init <matches.json> [--lists <dir>]   (bir dəfəlik, mərhələ 1-dən)
//
// QƏRARLAR: src/data/hadithSources.json (yoxlanmış, kiçik, repoda) — hər göstərilən id üçün kitab + nömrə +
// hadith-api nəşrindəki rəvayət (h), mövzu, HadeethEnc id-si (yalnız onun təxricində bizim kitab varsa) və ravi
// açarları; gizlədilənlər səbəbi ilə; "review" (aşağı əminlik) — insan yoxlamasına qədər gizli.
// Bu skript qərarlardan HƏR ŞEYİ yenidən qurur (əl ilə dəyişməyin — çıxışlar avtomatikdir):
//   • src/data/hadiths.js — ərəb mətni fawazahmed0/hadith-api (Unlicense) ərəb nəşrindən OLDUĞU KİMİ (isnadla), tərcümə
//     yalnız HadeethEnc.com-dan (az/en/ru/tr; şərtlər: dəyişməmək, mənbə + versiya). Öz tərcümələrimiz YOXDUR.
//   • src/data/hadithGrades.js — Sünən/Muvatta hökmləri həmin rəvayətin hadith-api qeydindən olduğu kimi.
//   • src/data/hadithFull.js + public/data/hadith-full/<id>.json — ravi, isnad, HadeethEnc şərhi (az/en/ru/tr).
//   • public/data/hadith-he/<dil>.json — 44 əlavə dil üçün HadeethEnc tərcüməsi (yalnız bizim hədislər).
//   • public/data/hadith-he/index.json — "kitab:hadithnumber" → HadeethEnc id (/hadith-library paneli).
//   • src/seo/hadithIds.js — /hadith/<id> səhifələri (yeni səhifə ƏLAVƏ OLUNMUR), tərcümə olan dillər (indekslənən
//     dil versiyaları), köhnə səhifə → yeni id / siyahı yönləndirmələri (nginx: scripts/gen-hadith-redirects.mjs).
// Eyni kitab+nömrəyə düşən id-lər BİRLƏŞİR: səhifəsi olan (sonra kiçik) id qalır, digərləri ona yönləndirilir.
// Məlumat: --fawaz qovluğu (ara-<kitab>.json) yoxdursa node_modules/.cache/hadith-sources/fawaz (CDN-dən yüklənir);
// --he qovluğu (<dil>.csv — HadeethEnc.com rəsmi CSV yükləmələri) yoxdursa node_modules/.cache/hadith-sources/he.
// Testlər: tests/unit/hadith-text-verbatim.test.js, hadith-licensed-translations.test.js
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { BOOK_AZ } from '../src/utils/hadithBooks.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null }
const DEC_FILE = path.join(ROOT, 'src/data/hadithSources.json')
const CACHE = path.join(ROOT, 'node_modules', '.cache', 'hadith-sources')
const FAWAZ_DIR = arg('--fawaz') || path.join(CACHE, 'fawaz')
const HE_DIR = arg('--he') || path.join(CACHE, 'he')
const LISTS = arg('--lists')
const BASE = ['az', 'en', 'ru', 'tr']
// Albaninin hökmü datasetdə səhv düşüb — Albaninin öz kitabındakı hökm (istinadla); köhnə build-hadith-grades.mjs-dən
const GRADE_OVERRIDES = {
  // «طلب العلم فريضة على كل مسلم» — Səhih İbn Macə 184 (əlavəsiz), Səhih əl-Cami 3913
  'ibnmajah:224': { grade: 'Sahih', note: 'Sahih Ibn Majah 184' },
  // «أهل القرآن أهل الله وخاصته» — Səhih İbn Macə 179, Səhih əl-Cami 2165
  'ibnmajah:215': { grade: 'Sahih', note: 'Sahih Ibn Majah 179' },
  // «التائب من الذنب كمن لا ذنب له» — Səhih İbn Macə 3427, Səhih əl-Cami 3008
  'ibnmajah:4250': { grade: 'Hasan', note: 'Sahih Ibn Majah 3427' },
}
// Kiçik vidjetlərin hədisləri (src/data/hadithSnippets.js): [harada, köhnə id]
const SNIPPETS = [['muddWater', 1602], ['jamaat', 35], ['jamaat', 1915], ['jumua', 347], ['jumua', 870],
  ['jumua', 1037], ['QiyamMode', 1808], ['donate', 546], ['donate', 312], ['donate', 552], ['donate', 629]]
const EXTRA = ['id', 'ur', 'bn', 'fa', 'ms', 'fr', 'de', 'es', 'pt', 'hi', 'uz', 'sw', 'ha', 'so', 'ps', 'bs', 'sq', 'it', 'nl', 'zh',
  'ta', 'ml', 'te', 'kn', 'gu', 'pa', 'as', 'am', 'om', 'yo', 'ff', 'rw', 'ku', 'ky', 'tg', 'ug', 'th', 'vi', 'tl', 'km', 'ja', 'sv', 'ro', 'sr', 'si']
const COLL = Object.keys(BOOK_AZ)

// Ərəbcə müqayisə forması (mərhələ 1 ilə eyni)
export const norm = (s) => String(s || '').replace(/[ً-ٰٟۖ-ۭـ]/g, '')
  .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[^ء-ي\s]/g, ' ').replace(/\s+/g, ' ').trim()
const tk = (t) => t.replace(/^(وال|فال)/, 'ال').replace(/^[وف](?=...)/, '')

// ── hadith-api ərəb nəşrləri ──
async function edition(c) {
  const f = path.join(FAWAZ_DIR, `ara-${c}.json`)
  if (!fs.existsSync(f)) {
    const r = await fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-${c}.min.json`)
    if (!r.ok) throw new Error(`ara-${c}: HTTP ${r.status}`)
    fs.mkdirSync(FAWAZ_DIR, { recursive: true })
    fs.writeFileSync(f, await r.text())
  }
  return JSON.parse(fs.readFileSync(f, 'utf8')).hadiths
}
/** kitab → Map(nömrə → [{ h, text, grades }]) — Muslim: Fuad Əbdülbaqi nömrəsi (arabicnumber) */
async function loadFawaz() {
  const out = {}
  for (const c of COLL) {
    const map = new Map()
    for (const x of await edition(c)) {
      if (!x.text) continue
      const n = c === 'muslim' ? Math.floor(x.arabicnumber) : Math.floor(x.hadithnumber)
      if (!n) continue
      const grades = (x.grades || []).filter(g => g?.name && g?.grade && String(g.grade).trim() !== '-').map(g => [g.name.trim(), String(g.grade).trim()])
      if (!map.has(n)) map.set(n, [])
      map.get(n).push({ h: x.hadithnumber, text: x.text.trim(), grades })
    }
    out[c] = map
  }
  return out
}

// ── HadeethEnc.com rəsmi CSV (dil başına bir fayl) ──
export function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++ } else q = false } else f += ch
    } else if (ch === '"') q = true
    else if (ch === ',') { row.push(f); f = '' }
    else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = '' }
    else if (ch !== '\r') f += ch
  }
  if (f || row.length) { row.push(f); rows.push(row) }
  return rows
}
const clean = (s) => String(s ?? '').split('\r').join('').trim()
async function loadHe(lang) {
  const f = path.join(HE_DIR, `${lang}.csv`)
  if (!fs.existsSync(f)) {
    const r = await fetch(`https://hadeethenc.com/${lang}/browse/download/${lang}/csv`)
    if (!r.ok) return null
    fs.mkdirSync(HE_DIR, { recursive: true })
    fs.writeFileSync(f, await r.text())
  }
  const rows = parseCsv(fs.readFileSync(f, 'utf8'))
  const version = (rows[0]?.[0] || '').match(/\(v(\d+(?:\.\d+)+)\)/)?.[1] || null
  const hi = rows.findIndex(r => r[0] === 'id')
  const head = rows[hi]; const col = (k) => head.indexOf(k)
  const C = { id: col('id'), t: col('hadith_text'), x: col('explanation'), g: col('grade_ar'), a: col('hadith_text_ar') }
  const map = new Map()
  const body = rows.slice(hi + 1)
  // Pozuq CSV (2026-12: pa — dırnaqlar qaçırılmayıb, sütunlar sürüşür) → həmin dil API-dən (eyni məzmun, id başına)
  const broken = body.filter(r => r.length !== head.length).length > body.length * 0.01
  if (!broken) for (const r of body) {
    const id = clean(r[C.id]); const t = clean(r[C.t])
    if (id && t) map.set(id, { t, x: clean(r[C.x]), g: C.g >= 0 ? clean(r[C.g]) : '', a: C.a >= 0 ? clean(r[C.a]) : '' })
  }
  if (broken) map.api = lang
  return { version, map }
}

// ── Matnın başlanğıcı (başlıq / qısa mətn bunun ardından götürülür; mətn özü DƏYİŞMİR) ──
export function matnOffset(text, frag) {
  const words = [...text.matchAll(/\S+/g)].map(m => ({ i: m.index, n: tk(norm(m[0])) })).filter(w => w.n)
  const fr = norm(frag).split(' ').filter(Boolean).map(tk)
  let f = -1
  if (fr.length) {
    for (let k = 0; k < words.length && f < 0; k++) if (words[k].n === fr[0] && (fr.length < 2 || words[k + 1]?.n === fr[1])) f = words[k].i
    for (let k = 0; k < words.length && f < 0; k++) if (words[k].n === fr[0]) f = words[k].i
  }
  const q = text.search(/["«]/)
  if (q >= 0 && (f < 0 || q <= f)) return q
  return Math.max(0, f)
}

const sim = (a, b) => { // söz örtüyü (sıra nəzərə alınmır) — eyni nömrənin alt rəvayətini seçmək üçün kifayətdir
  const A = norm(a).split(' ').filter(Boolean).map(tk), B = new Set(norm(b).split(' ').filter(Boolean).map(tk))
  return A.length ? A.filter(w => B.has(w)).length / A.length : 0
}
// ── HadeethEnc cütləşməsinin yoxlanması (2026-12-11 content-review: təxricdə kitabın olması kifayət deyil) ──
// HadeethEnc-in ərəb mətni (CSV hadith_text_ar) bizim hərfi ərəb mətnimizlə (hadith-api) tutuşmalıdır:
//   1) matn: HE-nin «…» içindəki sözlərinin ≥ HE_MIN_COV hissəsi bizim mətnimizdə var (HE bizimkindən UZUN deyil —
//      qismən cüt: HE daha çox söz deyirsə tərcümə bizim göstərdiyimizdən artığını deyər);
//   2) ravi: HE "عن X …" ilə başlayırsa, X-in adı bizim isnadın sonunda (matndan əvvəl) olmalıdır (Kufə isnadında
//      İbn Məsud "عبد الله" kimi gəlir). Ravi müəyyən olunmursa — yalnız matn yoxlanır.
// Keçməyən cüt — tərcüməsiz (ərəbcə + "lisenziyalı tərcümə yoxdur"); təxmin edilmir.
export const HE_MIN_COV = 0.85
const skel = (w) => { const s = w.replace(/^ال(?=..)/, '').replace(/[اويىءهئؤ]/g, ''); return s.length >= 2 ? s : w }
const skToks = (s) => norm(s).split(' ').filter(Boolean).map(tk).map(skel)
const NARR_STOP = new Set(['عن', 'ابن', 'بن', 'ابي', 'ابو', 'ام', 'عبد', 'الله', 'رضي', 'عنه', 'عنها', 'عنهما', 'عنهم', 'جميعا',
  'مرفوعا', 'المومنين', 'قال', 'قالت', 'ان', 'انه', 'انها', 'النبي', 'رسول', 'صلي', 'عليه', 'سلم', 'او', 'الانصاري'].map(skel))
/** HE ərəb mətnindən ravinin ad sözləri (skelet) | null */
export function heNarrator(heAr) {
  const m = /^\s*عَ?نْ?\s+([^،,:«"]{2,80}?)(?:\s*[-–(]?\s*رَ?ضِ?يَ?\s|[،,:«"]|\s+قَ?الَ?)/.exec(String(heAr || ''))
  if (!m) return null
  const t = skToks(m[1]).filter(w => !NARR_STOP.has(w) && w.length > 1)
  return t.length ? t.slice(0, 3) : null
}
/** HE-nin Peyğəmbərə aid sözləri («…»); yoxdursa ilk ":"-dan sonrası */
const heMatn = (heAr) => {
  const s = String(heAr || '')
  const q = [...s.matchAll(/«([^»]+)»/g)].map(x => x[1]).join(' ')
  return q.trim() ? q : s.slice(s.indexOf(':') + 1)
}
/** { ok, cov, narr } — HadeethEnc ərəb mətni bizim rəvayətlə eynidirmi */
export function hePairCheck(ourAr, m, heAr) {
  if (!heAr) return { ok: false, cov: 0, narr: null, why: 'he-ar-yox' }
  const Q = skToks(heMatn(heAr)); const T = new Set(skToks(ourAr))
  const cov = Q.length ? Q.filter(w => T.has(w)).length / Q.length : 0
  const names = heNarrator(heAr)
  let narr = null
  if (names) {
    const head = String(ourAr).slice(0, (m || 0) + 40)
    const H = skToks(head)
    // ad sözü: eyni və ya önşəkilçi / sonluqla (لعائشة, جابرا) — fərq ≤ 2 hərf
    narr = names.some(n => H.some(w => w === n || (w.length - n.length <= 2 && w.length > n.length && (w.startsWith(n) || w.endsWith(n)))))
    const tail = norm(String(ourAr).slice(Math.max(0, (m || 0) - 160), (m || 0) + 10))
    if (!narr && names.includes(skel('مسعود')) && tail.includes('عبد الله')) narr = true
  }
  // HE bir neçə rəvayəti birləşdirir ("وفي رواية", ikinci "عن X رضي الله…") — tərcümə göstərdiyimizdən artığını deyir
  const nh = norm(heAr)
  const multi = /في روايه|في لفظ/.test(nh) || /[».]\s*و?عَ?نْ?\s[^«».]{0,80}?رَ?ضِ?يَ?\s/.test(String(heAr))
  const ok = cov >= HE_MIN_COV && narr !== false && !multi
  return { ok, cov: Math.round(cov * 100) / 100, narr, multi, why: ok ? '' : (narr === false ? 'ravi fərqlidir' : multi ? 'HE bir neçə rəvayəti birləşdirir' : 'matn tutuşmur / HE daha uzundur') }
}

const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
const writeCsv = (file, head, rows) => fs.writeFileSync(file, '﻿' + [head, ...rows].map(r => r.map(esc).join(',')).join('\n') + '\n')
const isQuranSource = (src) => /^(Quran\b|Bəqərə|Ali İmran|Nisa|Maidə|Ənam|Əraf|Ənfal|Tövbə|Yunus|Hud|Yusuf|Rə?ad|İbrahim|Hicr|Nəhl|İsra|Kəhf|Məryəm|Taha|Ənbiya|Həcc|Muminun|Nur|Furqan|Şuəra|Nəml|Q[əa]s[əa]s|Ənkəbut|Rum|Loğman|Səcdə|Əhzab|Səba|Fatir|Yasin|Saffat|Sad|Zumər|Ğafir|Fussilət|Şura|Zuxruf|Duxan|Casiyə|Əhqaf|Muhəmməd|Fəth|Hucurat|Qaf|Zariyat|Tur|Nəcm|Qəmər|Rəhman|Vaqiə|Hədid|Mucadələ|Həşr|Mumtəhinə|Səff|Cumuə|Munafiqun|Təğabun|Talaq|Təhrim|Mulk|Qələm|Haqqə|Məaric|Nuh|Cin|M[uü]zzəmmil|Muddəssir|Qiyamə|İnsan|Mursəlat|Nəbə|Naziat|Əbəsə|Təkvir|İnfitar|Mutəffifin|İnşiqaq|Buruc|Tariq|Əla|Ğaşiyə|Fəcr|Bələd|Şəms|Leyl|Duha|İnşirah|Tin|Ələq|Qədr|Bəyyinə|Zəlzələ|Adiyat|Qariə|Təkasur|Əsr|Huməzə|Fil|Qureyş|Maun|Kövsər|Kafirun|Nəsr|Məsəd|İxlas|Fələq|Nas)( \d|$)/.test(String(src || '').trim())

// ═══════════ --init: mərhələ 1-in nəticəsindən qərarlar faylı ═══════════
async function init(matchesFile) {
  const M = JSON.parse(fs.readFileSync(matchesFile, 'utf8'))
  // köhnə hadiths.js (mövzu üçün) — yalnız bir dəfə, qərarlar faylı yaranana qədər
  const src = fs.readFileSync(path.join(ROOT, 'src/data/hadiths.js'), 'utf8')
  if (src.includes('AVTOMATİK YARADILIB')) throw new Error('--init köhnə (əl ilə yazılmış) hadiths.js tələb edir')
  const tmp = path.join(CACHE, 'raw-old.mjs'); fs.mkdirSync(CACHE, { recursive: true })
  fs.writeFileSync(tmp, src.slice(src.indexOf('const RAW')).replace('const RAW =', 'export const RAW ='))
  const { RAW } = await import(pathToFileURL(tmp).href)
  const cat = new Map(RAW.map(h => [h.id, h.cat]))
  const { HADITH_IDS } = await import(pathToFileURL(path.join(ROOT, 'src/seo/hadithIds.js')).href)
  const pages = new Set(HADITH_IDS.map(Number))
  const { HADITH_FULL } = await import(pathToFileURL(path.join(ROOT, 'src/data/hadithFull.js')).href)
  const F = await loadFawaz()
  const shown = {}, hidden = {}, review = {}
  const REASON = { 'not-found': 'Ərəb mətni hadith-api nəşrlərində tapılmadı', 'found-elsewhere-low': 'Mənbədə yalnız zəif oxşarlıq var', 'number-verified-close': 'Mətn göstərilən nömrə ilə tam tutuşmur' }
  const renum = []
  for (const o of Object.values(M).sort((a, b) => a.id - b.id)) {
    if (!o.shown) continue
    if (isQuranSource(o.ourCitation)) { hidden[o.id] = 'Quran ayəsidir — hədis kimi göstərilmir'; continue }
    if (o.action === 'hide' || !o.collection) { hidden[o.id] = REASON[o.status] || 'Etibarlı mənbə tapılmadı'; continue }
    if (o.confidence === 'review') {
      review[o.id] = { old: o.ourCitation, proposed: o.citation, sim: o.action === 'keep-number' ? o.citedSim : o.candidate?.sim, action: o.action, ...(pages.has(o.id) ? { p: 1 } : {}) }
      continue
    }
    const subs = F[o.collection].get(o.number) || []
    if (!subs.length) { hidden[o.id] = 'Nömrə hadith-api nəşrində yoxdur'; continue }
    const best = subs.map(s => ({ s, v: sim(o.ourAr, s.text) })).sort((a, b) => b.v - a.v)[0].s
    const he = o.hadeethenc && o.hadeethenc.attributionCompatible ? String(o.hadeethenc.id) : null
    // Ravi — köhnə tam mətn faylı ilə EYNİ rəvayətdirsə (kitab + nömrə)
    let nid = ''
    const oldFull = path.join(ROOT, 'public/data/hadith-full', `${o.id}.json`)
    if (HADITH_FULL[o.id] && fs.existsSync(oldFull)) {
      const ref = JSON.parse(fs.readFileSync(oldFull, 'utf8')).ref
      if (ref && ref[0] === o.collection && String(ref[2]) === String(o.number)) nid = HADITH_FULL[o.id]
    }
    shown[o.id] = { cat: cat.get(o.id) || 'Faith', c: o.collection, n: o.number, h: best.h, m: matnOffset(best.text, o.ourAr), ...(he ? { he } : {}), ...(nid ? { nid } : {}), ...(pages.has(o.id) ? { p: 1 } : {}) }
    if (o.action === 'renumber') renum.push([o.id, o.ourCitation, `${BOOK_AZ[o.collection]} ${o.number}`])
  }
  const dec = {
    _: 'Yoxlanmış qərarlar (mərhələ 1, 2026-12-11) — scripts/build-hadith-sources.mjs oxuyur. c/n: kitab + nömrə, h: hadith-api rəvayət nömrəsi, m: matnın başlanğıcı (simvol), he: HadeethEnc id (təxricdə bizim kitab var), nid: ravi, p: köhnə səhifə',
    shown, hidden, hiddenPages: Object.keys(hidden).map(Number).filter(id => pages.has(id)), review,
  }
  fs.writeFileSync(DEC_FILE, JSON.stringify(dec, null, 0).replace(/\},"/g, '},\n"') + '\n')
  if (LISTS) {
    fs.mkdirSync(LISTS, { recursive: true })
    writeCsv(path.join(LISTS, 'renumbered.csv'), ['id', 'köhnə mənbə', 'yeni mənbə'], renum)
    writeCsv(path.join(LISTS, 'review-later.csv'), ['id', 'köhnə mənbə', 'təklif olunan mənbə', 'oxşarlıq', 'təklif', 'səhifə idi'],
      Object.entries(review).map(([id, r]) => [id, r.old, r.proposed, r.sim, r.action === 'keep-number' ? 'nömrəni saxla' : 'yenidən nömrələ', pages.has(+id) ? 'bəli' : 'xeyr']))
  }
  console.log(`qərarlar: göstərilən ${Object.keys(shown).length}, gizli ${Object.keys(hidden).length}, yoxlamaya ${Object.keys(review).length}`)
}

// ═══════════ əsas qurma ═══════════
async function build() {
  const dec = JSON.parse(fs.readFileSync(DEC_FILE, 'utf8'))
  const F = await loadFawaz()
  const HE = {}
  for (const l of [...BASE, ...EXTRA]) { const d = await loadHe(l); if (d) HE[l] = d }
  const ids = Object.keys(dec.shown).map(Number).sort((a, b) => a - b)
  // Pozuq CSV-li dil: lazım olan id-lər API-dən (keş: <he>/api-<dil>-<id>.json)
  const needHe = [...new Set(ids.map(id => dec.shown[id].he).filter(Boolean))]
  for (const [l, d] of Object.entries(HE)) {
    if (!d.map.api) continue
    for (const he of needHe) {
      const f = path.join(HE_DIR, `api-${l}-${he}.json`)
      if (!fs.existsSync(f)) {
        await new Promise(r => setTimeout(r, 400))
        const r = await fetch(`https://hadeethenc.com/api/v1/hadeeths/one/?language=${l}&id=${he}`)
        fs.writeFileSync(f, r.ok ? await r.text() : 'null')
      }
      const j = JSON.parse(fs.readFileSync(f, 'utf8'))
      if (j && String(j.id) === he && clean(j.hadeeth)) d.map.set(he, { t: clean(j.hadeeth), x: clean(j.explanation) })
    }
  }
  // Birləşmə: eyni kitab + nömrə → səhifəsi olan, sonra kiçik id qalır
  const groups = new Map()
  // Açar kitab + nömrə + hadith-api rəvayəti (h): eyni Fuad nömrəsindəki FƏRQLİ rəvayətlər birləşmir (content-review 2026-12-11)
  for (const id of ids) { const s = dec.shown[id]; const k = `${s.c}:${s.n}:${s.h}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(id) }
  const merged = {}, keep = []
  for (const g of groups.values()) {
    // r — content-review-dən bərpa olunan: mövcud saxlanılan id qalır, bərpa olunan ona yönləndirilir
    const k = g.find(id => dec.shown[id].p && !dec.shown[id].r) ?? g.find(id => dec.shown[id].p) ?? g[0]
    keep.push(k)
    for (const id of g) if (id !== k) merged[id] = k
  }
  keep.sort((a, b) => a - b)
  const rows = [], grades = {}, full = {}, expl = Object.fromEntries(BASE.map(l => [l, []]))
  const usedHe = new Set()
  // HadeethEnc ərəb mətni (hər dil faylında eyni sütun) — cütləşmənin yoxlanması üçün
  const heArOf = (he) => { for (const d of Object.values(HE)) { const a = d.map.get(he)?.a; if (a) return a } return '' }
  const heDropped = []
  const fullDir = path.join(ROOT, 'public/data/hadith-full')
  fs.rmSync(fullDir, { recursive: true, force: true }); fs.mkdirSync(fullDir, { recursive: true })
  const { parseIsnad } = await import(pathToFileURL(path.join(ROOT, 'src/utils/isnad.js')).href)
  for (const id of keep) {
    const s = dec.shown[id]
    const sub = (F[s.c].get(s.n) || []).find(x => String(x.h) === String(s.h))
    if (!sub) throw new Error(`${id}: ${s.c} ${s.n} (${s.h}) hadith-api-də yoxdur`)
    const t = {}
    // HadeethEnc cütü yalnız onun ərəb mətni bizim rəvayətlə tutuşanda (hePairCheck) — yoxsa tərcüməsiz
    const heAr = s.he ? heArOf(s.he) : ''
    const pc = s.he ? hePairCheck(sub.text, s.m, heAr) : null
    const he = pc?.ok ? s.he : null
    if (s.he && !he) heDropped.push([id, `${BOOK_AZ[s.c]} ${s.n}`, s.he, pc.why, pc.cov, pc.narr === false ? 'fərqli' : pc.narr ? 'eyni' : '—'])
    if (he) for (const l of BASE) { const r = HE[l]?.map.get(he); if (r) t[l] = r.t }
    if (he && Object.keys(t).length) usedHe.add(he)
    if (he) for (const l of EXTRA) if (HE[l]?.map.get(he)) usedHe.add(he)
    rows.push({ id, cat: s.cat, c: s.c, n: s.n, m: s.m, ar: sub.text, ...(he ? { he } : {}), t })
    if (!['bukhari', 'muslim'].includes(s.c)) {
      // Albaninin datasetdə səhv düşmüş hökmləri (köhnə build-hadith-grades.mjs-dən, istinadla) — GRADE_OVERRIDES
      const ov = GRADE_OVERRIDES[`${s.c}:${sub.h}`]
      const g = sub.grades.map(([n, gr]) => (ov && n === 'Al-Albani' ? [n, ov.grade, ov.note] : [n, gr]))
      if (g.length) grades[id] = g
      // hadith-api-də hökm yoxdursa — HadeethEnc-in hökmü OLDUĞU KİMİ (ərəbcə sütun grade_ar)
      else if (he && HE.en?.map.get(he)?.g) grades[id] = [['HadeethEnc', HE.en.map.get(he).g, `he:${he}`]]
    }

    full[id] = s.nid || ''
    const o = { ref: [s.c, sub.h, String(s.n)], ar: sub.text }
    const chain = parseIsnad(sub.text)
    if (chain) o.isnad = chain
    if (he) {
      const x = {}
      for (const l of BASE) { const r = HE[l]?.map.get(he); if (r?.x) { x[l] = r.x; expl[l].push(id) } }
      // ar — HadeethEnc-in ərəb mətni olduğu kimi (cütləşmənin yoxlanması: tests/unit/hadith-licensed-translations.test.js)
      o.he = { id: he, ar: heAr, ...(Object.keys(x).length ? { x } : {}) }
    }
    fs.writeFileSync(path.join(fullDir, `${id}.json`), JSON.stringify(o))
  }
  const version = Object.fromEntries(Object.entries(HE).map(([l, d]) => [l, d.version]))

  // ── src/data/hadiths.js ──
  const q = (v) => JSON.stringify(v)
  const rowJs = (r) => `  {id:${r.id},cat:${q(r.cat)},c:${q(r.c)},n:${r.n},m:${r.m},${r.he ? `he:${q(r.he)},` : ''}ar:${q(r.ar)},t:{${BASE.filter(l => r.t[l]).map(l => `${l}:${q(r.t[l])}`).join(',')}}},`
  fs.writeFileSync(path.join(ROOT, 'src/data/hadiths.js'), `// AVTOMATİK YARADILIB — scripts/build-hadith-sources.mjs (əl ilə dəyişməyin; qərarlar: src/data/hadithSources.json)
// Saytın hədisləri — YALNIZ hərfi mənbə (sahibin qərarı, 2026-12-11):
//   ar — fawazahmed0/hadith-api (Unlicense) ərəb nəşrində c + n nömrəli rəvayət OLDUĞU KİMİ (isnadla); m — matnın
//        başlanğıcı (simvol indeksi; başlıq və qısa görünüş üçün, mətn kəsilmir və dəyişmir);
//   t  — HadeethEnc.com tərcüməsi (he — onun id-si), dəyişdirilmədən; yalnız HadeethEnc təxricində bizim kitab varsa.
//        Tərcümə olmayan dildə yalnız ərəbcə + "lisenziyalı tərcümə yoxdur" qeydi. Öz tərcümələrimiz YOXDUR.
// Göstərilməyənlər (mənbədə hərfi tapılmayan, aşağı əminlikli, Quran ayəsi) bu faylda yoxdur — hadithSources.json-da səbəbi ilə.
export const BOOK_AZ = ${q(BOOK_AZ)}
const RAW = [
${rows.map(rowJs).join('\n')}
]
/** Eyni kitab + nömrəli köhnə id → saxlanılan id (sevimlilər, köhnə ünvanlar) */
export const HADITH_MERGED = ${q(merged)}
/** Mənbə sətri (az yazılışı; localizeSource digər dillərə çevirir) */
export const sourceOf = (h) => \`\${BOOK_AZ[h.c]} \${h.n}\`

function buildForLang(l) {
  return RAW.map(h => {
    const text = l === 'ar' ? h.ar : (h.t[l] || '')
    return { id: h.id, cat: h.cat, source: sourceOf(h), c: h.c, n: h.n, m: h.m, ar: h.ar, text, ...(l !== 'ar' && text ? { he: h.he } : {}) }
  })
}

export const HADITHS = {
  az: buildForLang('az'),
  en: buildForLang('en'),
  ru: buildForLang('ru'),
  tr: buildForLang('tr'),
  ar: buildForLang('ar'),
}
`)

  // ── src/data/hadithGrades.js ──
  fs.writeFileSync(path.join(ROOT, 'src/data/hadithGrades.js'), `// ═══════════════════════════════════════════════════════
// AVTOMATİK YARADILIB — scripts/build-hadith-sources.mjs (əl ilə dəyişməyin)
// Sünən / Muvatta hədislərinə alimlərin hökmləri — kartda göstərilən rəvayətin fawazahmed0/hadith-api
// (Unlicense) ərəb nəşrindəki qeydindən OLDUĞU KİMİ: { hədis id: [[alim, hökm], …] }. Oxuyan: src/utils/hadithGrade.js
// (Albani birinci; Buxari / Müslim — icma ilə səhih, burada yazılmır).
// ═══════════════════════════════════════════════════════
export const SUNAN_GRADES = {
${Object.entries(grades).map(([id, g]) => `  ${id}: ${q(g)},`).join('\n')}
}
`)

  // ── src/data/hadithSnippets.js — kiçik vidjetlər üçün (böyük hədis faylını yükləməsinlər) ──
  // Köhnə id → saxlanılan id (birləşmə). Hər qeyd hadiths.js-in OLDUĞU KİMİ surətidir (ar — matn, text — HadeethEnc).
  // ar — matn, sonu şərh / ikinci isnaddan əvvəl kəsilir və hadith-api dırnaq işarələri atılır (cutMatn; HE ərəb mətni
  // yalnız sonun yerini göstərir) — content-review 2026-12-11
  const { matnOf, cutMatn } = await import(pathToFileURL(path.join(ROOT, 'src/utils/hadithMatn.js')).href)
  const { gradeOf } = await import(pathToFileURL(path.join(ROOT, 'src/utils/hadithGrade.js')).href)
  // mt — AI tərcüməsi (src/data/hadithMt, scripts/build-hadith-mt.mjs): yalnız HE-si olmayan dildə, ayrıca sahə
  const { loadMt, snippetMt, MT_LANGS } = await import(pathToFileURL(path.join(ROOT, 'scripts/build-hadith-mt.mjs')).href)
  const MT = Object.fromEntries(MT_LANGS.map(l => [l, loadMt(l)]))
  const snippets = {}
  for (const [use, oldId] of SNIPPETS) {
    const fin = merged[oldId] ?? oldId
    const r = rows.find(x => x.id === fin)
    if (!r) throw new Error(`snippet ${use}: hədis ${oldId} göstərilmir (gizlədilib)`)
    const source = `${BOOK_AZ[r.c]} ${r.n}`
    const text = Object.fromEntries(BASE.filter(l => r.t[l]).map(l => [l, r.t[l]]))
    const mt = snippetMt(fin, text, MT)
    snippets[fin] = { id: fin, source, ar: cutMatn(matnOf(r), r.he ? heArOf(r.he) : '', 0, fin), ...(r.he && Object.keys(text).length ? { he: r.he } : {}), text, ...(Object.keys(mt).length ? { mt } : {}), g: gradeOf({ id: fin, source }, grades) }
  }
  fs.writeFileSync(path.join(ROOT, 'src/data/hadithSnippets.js'), `// AVTOMATİK YARADILIB — scripts/build-hadith-sources.mjs (əl ilə dəyişməyin)
// Kiçik vidjetlərin hədisləri — src/data/hadiths.js qeydinin OLDUĞU KİMİ surəti (1 MB-lıq faylı yükləməsinlər deyə):
//   ar — hadith-api ərəb mətninin matnı (isnaddan sonrası), text — HadeethEnc.com tərcüməsi (he — id), g — dərəcə.
//   Tərcümə olmayan dildə ərəbcə + "lisenziyalı tərcümə yoxdur" (components/HeCredit.jsx → HadithTr).
// İstifadə: ${SNIPPETS.map(([u, id]) => `${u} ${id}`).join(', ')}. Yoxlama: tests/unit/hadith-text-verbatim.test.js, hadith-licensed-translations.test.js.
export const HADITH_SNIPPETS = ${JSON.stringify(snippets, null, 1)}
`)

  // ── src/data/hadithFull.js ──
  fs.writeFileSync(path.join(ROOT, 'src/data/hadithFull.js'), `// AVTOMATİK YARADILIB — scripts/build-hadith-sources.mjs (əl ilə dəyişməyin)
// Tam mətni olan hədislər: { id: 'ravi açarları' ('' — ravi tanınmadı). Mətn: /data/hadith-full/<id>.json
export const HADITH_FULL = {
${Object.entries(full).map(([k, v]) => `  ${k}: '${v}',`).join('\n')}
}
// HadeethEnc.com şərhi olan hədislər (dil → id-lər) — kartın arxa üzü
const EXPL = ${q(expl)}
export const HADITH_HE_EXPL = Object.fromEntries(Object.entries(EXPL).map(([l, a]) => [l, new Set(a)]))
// HadeethEnc.com tərcümə versiyaları (rəsmi CSV faylının başlığından) — şərt 3–4: mənbə ilə birlikdə göstərilir
export const HADITH_HE_VERSION = ${q(version)}
`)

  // ── public/data/hadith-he/<dil>.json (əlavə dillər) ──
  const heDir = path.join(ROOT, 'public/data/hadith-he')
  fs.rmSync(heDir, { recursive: true, force: true }); fs.mkdirSync(heDir, { recursive: true })
  const perLang = {}
  for (const l of EXTRA) {
    if (!HE[l]) continue
    const t = {}
    for (const he of [...usedHe].sort((a, b) => a - b)) { const r = HE[l].map.get(he); if (r) t[he] = r.t }
    perLang[l] = Object.keys(t).length
    fs.writeFileSync(path.join(heDir, `${l}.json`), JSON.stringify({ src: 'HadeethEnc.com', v: HE[l].version, t }))
  }
  // ── public/data/hadith-he/index.json — /hadith-library üçün "kitab:hadithnumber" → HadeethEnc id ──
  // Yalnız yoxlanmış uyğunluqlar (mətn oxşarlığı + HE-nin təxricində bizim kitab var).
  const heIndex = {}
  for (const r of rows) if (r.he && usedHe.has(r.he)) heIndex[`${r.c}:${dec.shown[r.id].h}`] = Number(r.he)
  fs.writeFileSync(path.join(heDir, 'index.json'), JSON.stringify(heIndex))

  // ── src/seo/hadithIds.js — yalnız köhnə səhifələrdən saxlananlar ──
  const pageIds = keep.filter(id => dec.shown[id].p)
  const bits = { az: 1, en: 2, ru: 4, tr: 8 }
  const tl = pageIds.map(id => { const r = rows.find(x => x.id === id); return BASE.reduce((a, l) => a | (r.t[l] ? bits[l] : 0), 0) })
  const redirects = {}
  for (const id of ids) if (dec.shown[id].p && merged[id] != null) redirects[id] = merged[id]
  for (const id of dec.hiddenPages || []) redirects[id] = 0
  for (const [id, r] of Object.entries(dec.review)) if (r.p) redirects[id] = 0
  fs.writeFileSync(path.join(ROOT, 'src/seo/hadithIds.js'), `// Avtomatik yaradılır: node scripts/build-hadith-sources.mjs — əl ilə redaktə etmə.
// /hadith/<id> səhifələri (${pageIds.length}): hərfi mənbəli, birləşmədən sonra qalan hədislər (yeni səhifə əlavə olunmur)
export const HADITH_IDS = ${q(pageIds.map(String))}
// Hər səhifənin HadeethEnc tərcüməsi olan əsas dilləri (bit: az 1, en 2, ru 4, tr 8) — HADITH_IDS ilə eyni sıra.
// Tərcüməsiz dil versiyası noindex-dir (ərəbcə həmişə indekslənir) — src/seo/routes.js → hadithIndexLangs
export const HADITH_TL = ${q(tl)}
// Köhnə səhifə → yeni id (eyni kitab + nömrə) və ya 0 (gizlədilib → /hadith siyahısı). nginx 301: scripts/gen-hadith-redirects.mjs
export const HADITH_REDIRECTS = ${q(redirects)}
`)

  // ── sahibin siyahıları ──
  if (LISTS) {
    fs.mkdirSync(LISTS, { recursive: true })
    writeCsv(path.join(LISTS, 'merged.csv'), ['id', 'saxlanılan id', 'mənbə', 'səhifə idi'],
      Object.entries(merged).map(([id, k]) => [id, k, `${BOOK_AZ[dec.shown[id].c]} ${dec.shown[id].n}`, dec.shown[id].p ? 'bəli (301 → saxlanılan)' : 'xeyr']))
    writeCsv(path.join(LISTS, 'hidden.csv'), ['id', 'səbəb', 'səhifə idi'],
      [...Object.entries(dec.hidden).map(([id, r]) => [id, r, dec.hiddenPages?.includes(+id) ? 'bəli (301 → /hadith)' : 'xeyr']),
        ...Object.entries(dec.review).map(([id, r]) => [id, `Aşağı əminlik — insan yoxlaması gözləyir (təklif: ${r.proposed})`, r.p ? 'bəli (301 → /hadith)' : 'xeyr'])]
        .sort((a, b) => a[0] - b[0]))
    writeCsv(path.join(LISTS, 'review-later.csv'), ['id', 'köhnə mənbə', 'təklif olunan mənbə', 'oxşarlıq', 'təklif', 'səhifə idi'],
      Object.entries(dec.review).map(([id, r]) => [id, r.old, r.proposed, r.sim, r.action === 'keep-number' ? 'nömrəni saxla' : 'yenidən nömrələ', r.p ? 'bəli' : 'xeyr']))
    writeCsv(path.join(LISTS, 'he-dropped.csv'), ['id', 'mənbə', 'HadeethEnc id', 'səbəb', 'matn örtüyü', 'ravi'], heDropped)
  }
  const stat = { kept: keep.length, merged: Object.keys(merged).length, hidden: Object.keys(dec.hidden).length, review: Object.keys(dec.review).length, pages: pageIds.length, redirects: Object.keys(redirects).length,
    base: Object.fromEntries(BASE.map(l => [l, rows.filter(r => r.t[l]).length])), basePages: Object.fromEntries(BASE.map((l, i) => [l, tl.filter(b => b & (1 << i)).length])), extra: perLang, grades: Object.keys(grades).length, heDropped: heDropped.length }
  console.log(JSON.stringify(stat))
  return stat
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const m = arg('--init')
  if (m) await init(m)
  else await build()
}
