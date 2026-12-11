// ═══════════════════════════════════════════════════════
// Sitatlar kitabxanası (src/data/quotes.js) — YALNIZ hərfi mənbə (sahibin qərarı, 2026-12-11)
//
//   node scripts/build-quotes.mjs [--fawaz <dir>] [--he <dir>]
//   node scripts/build-quotes.mjs --init <köhnə quotes.js> [--lists <dir>]   (bir dəfəlik: köhnə sitatlardan qərarlar)
//
// QƏRARLAR: src/data/quotesSources.json — hər sitat yalnız İSTİNADDIR, mətn yox:
//   { cat: 'quran' | 'dua', q: '2:255' | '103:1-2' }       → Quran: seo-data/quran (api.alquran.cloud nəşrləri, saytdakı
//       kimi): ərəbcə quran-uthmani, tərcümə az.mammadaliyev / en.asad / ru.kuliev / tr.diyanet — TAM ayə(lər)
//   { cat: 'hadith' | 'dua', id }                          → saytın hədisi (src/data/hadiths.js): ərəbcə matn (hadith-api),
//       tərcümə yalnız HadeethEnc (he); həmin dildə yoxdursa — açar yazılmır (ərəbcə + istinad)
//   { cat: 'hadith' | 'dua', c, n, h, m, he? }             → saytda olmayan hədis: hadith-api «ara-<c>» (h — hadithnumber,
//       m — matnın başlanğıcı); he — yalnız HE ərəb mətni bizimki ilə tutuşursa (he-csv-lib.mjs → hePairBoth);
//       end — matnın sonu əl ilə (yalnız ilk N danışıq). Hədisin SONU: src/utils/hadithMatn.js → cutMatn (şərh / ikinci
//       isnaddan əvvəl kəsilir, hadith-api dırnaq işarələri atılır; HE ərəb mətni yalnız sonun yerini göstərir)
//   { cat: 'dua', hisn: [fəsil id, bənd indeksi] }         → public/data/hisn/{ar,az,en,ru,tr}.json (Hisnul-Müslim
//       nəşrləri, scripts/check-hisn-sources.mjs) — bənd OLDUĞU KİMİ; mənbə "Hisnul-Müslim, fəsil N"
// "dropped" — çıxarılanlar səbəbi ilə (hikmət sözləri: ərəb mətninin çap mənbəyi yoxdur; Əhməd / Təbərani / Beyhəqi:
//   hərfi mənbəmiz yoxdur; nömrə mətnlə tutuşmur — nömrə TƏXMİN EDİLMİR).
// Çıxış: src/data/quotes.js (avtomatik). Testlər: tests/unit/quotes-verbatim.test.js
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT, BASE_TR, argOf, fawazBook, loadHeLang, nearestHe, hePairBoth, skelCoverage, skelSequence, genHeader } from './he-csv-lib.mjs'
import { matnOffset, norm } from './build-hadith-sources.mjs'
import { stripTranslationNotes } from '../src/utils/quranText.js'

const DEC = path.join(ROOT, 'src/data/quotesSources.json')
const OUT = path.join(ROOT, 'src/data/quotes.js')
const Q_DIR = path.join(ROOT, 'seo-data/quran')
const Q_ED = { ar: 'quran-uthmani', az: 'az.mammadaliyev', en: 'en.asad', ru: 'ru.kuliev', tr: 'tr.diyanet' }
const BOOK = { Buxari: 'bukhari', Muslim: 'muslim', Müslim: 'muslim', Tirmizi: 'tirmidhi', 'Əbu Davud': 'abudawud', Nəsai: 'nasai', 'Ibn Macə': 'ibnmajah', 'İbn Macə': 'ibnmajah' }
const BOOK_AZ = { bukhari: 'Buxari', muslim: 'Muslim', tirmidhi: 'Tirmizi', abudawud: 'Əbu Davud', nasai: 'Nəsai', ibnmajah: 'İbn Macə' }
/** Boşluqsuz samit skeleti (yalnız Quran istinadının yoxlanması üçün) */
const skelStr = (s) => norm(s).replace(/[اويىءهئؤ\s]/g, '').replace(/(.)\1+/g, '$1') // Osmani: ٱلَّيْلِ (bir lam)
const MIN_QUOTE_COV = 0.8
const MIN_CUT_COV = 0.5
const MAX_AR = 720, MAX_TR = 1000 // sitat kartının həddi (simvol) // köhnə sitatın sözlərinin bu hissəsi mənbə mətnində olmalıdır (eyni hədis / dua)

// ── Quran ──
const quran = Object.fromEntries(Object.entries(Q_ED).map(([l, ed]) => [l, JSON.parse(fs.readFileSync(path.join(Q_DIR, `${ed}.json`), 'utf8')).ayahs]))
/** '103:1-2' → [[103,1],[103,2]] | null */
function refAyahs(q) {
  const m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(q || '')
  if (!m) return null
  const s = +m[1], a = +m[2], b = m[3] ? +m[3] : a
  if (!quran.ar[s - 1] || b < a || !quran.ar[s - 1][b - 1]) return null
  return Array.from({ length: b - a + 1 }, (_, i) => [s, a + i])
}
// Surənin 1-ci ayəsinə bəsmələ qoşulub (Fatihə və Tövbədən başqa) — 4 söz çıxarılır (build-quran-animals.mjs kimi)
const ayahAr = (s, a) => {
  const t = quran.ar[s - 1][a - 1].replace(/^﻿/, '')
  return a === 1 && s !== 1 && s !== 9 && t.startsWith('بِسْمِ') ? t.split(' ').slice(4).join(' ') : t
}
function quranItem(q, cat) {
  const list = refAyahs(q)
  if (!list) throw new Error(`Quran istinadı səhvdir: ${q}`)
  const text = {}
  for (const l of BASE_TR) text[l] = list.map(([s, a]) => stripTranslationNotes(quran[l][s - 1][a - 1])).join(' ')
  return { ar: list.map(([s, a]) => ayahAr(s, a)).join(' '), text, source: `Quran ${q}`, cat }
}

// ── Saytın hədisləri ──
const { HADITHS } = await import(pathToFileURL(path.join(ROOT, 'src/data/hadiths.js')).href)
const { matnOf, cutMatn } = await import(pathToFileURL(path.join(ROOT, 'src/utils/hadithMatn.js')).href)
const siteById = new Map(HADITHS.en.map(h => [h.id, h]))
const siteTr = Object.fromEntries(BASE_TR.map(l => [l, new Map(HADITHS[l].map(h => [h.id, h]))]))
async function siteItem(id, cat, end) {
  const h = siteById.get(id)
  if (!h) throw new Error(`saytda hədis yoxdur: ${id}`)
  const ar = cutMatn(matnOf(h), await heAr(h.he), end)
  const text = {}
  for (const l of BASE_TR) {
    const x = siteTr[l].get(id)
    const t = String(x?.text || '').trim()
    if (x?.he && t && t !== String(x.ar || '').trim()) text[l] = t
  }
  return { ar, text, source: h.source, cat, hid: id, ...(Object.keys(text).length && h.he ? { he: h.he } : {}) }
}

// ── hadith-api (saytda olmayan) ──
let HE = null
async function heBase() {
  if (HE) return HE
  HE = {}
  for (const l of BASE_TR) { const d = await loadHeLang(l); if (d) HE[l] = d.map }
  return HE
}
/** HadeethEnc ərəb mətni — yalnız matnın SONUNU tapmaq üçün bələdçi (göstərilmir) */
async function heAr(id) {
  if (!id) return ''
  const he = await heBase()
  for (const l of BASE_TR) { const a = he[l]?.get(id)?.ar; if (a) return a }
  return ''
}
async function fawazItem(d, cat) {
  const sub = ((await fawazBook(d.c)).get(d.n) || []).find(x => x.h === d.h)
  if (!sub) throw new Error(`hadith-api-də yoxdur: ${d.c} ${d.n} (${d.h})`)
  // matn: başlanğıc — m, son — şərh / ikinci isnaddan əvvəl (cutMatn; HE ərəb mətni yalnız bələdçidir)
  const ar = cutMatn(sub.text.slice(d.m).replace(/^[\s"«‏]+/, '').trim(), await heAr(d.he), d.end)
  const text = {}
  if (d.he) {
    const he = await heBase()
    const any = BASE_TR.map(l => he[l]?.get(d.he)).find(Boolean)
    if (!any || !hePairBoth(sub.text, any.ar, d.m).ok) throw new Error(`HE ${d.he} ${d.c} ${d.n} ilə tutuşmur`)
    for (const l of BASE_TR) { const x = he[l]?.get(d.he); if (x) text[l] = x.t }
  }
  return { ar, text, source: `${BOOK_AZ[d.c]} ${d.n}`, cat, ...(d.he ? { he: d.he } : {}) }
}

// ── Hisnul-Müslim ──
const hisn = Object.fromEntries(['ar', ...BASE_TR].map(l => [l, JSON.parse(fs.readFileSync(path.join(ROOT, `public/data/hisn/${l}.json`), 'utf8')).chapters]))
function hisnItem([ch, i], cat) {
  const k = hisn.ar.findIndex(c => c.id === ch)
  const it = hisn.ar[k]?.items[i]
  if (!it) throw new Error(`Hisn ${ch}:${i} yoxdur`)
  const text = {}
  for (const l of BASE_TR) { const t = String(hisn[l][k].items[i]?.text || '').trim(); if (t) text[l] = t }
  return { ar: it.ar.trim(), text, source: `Hisnul-Müslim, fəsil ${ch}`, cat }
}

// ═══════════ --init: köhnə sitatlardan qərarlar ═══════════
// content-review (2026-12-11) düzəlişləri — köhnə sitatın mənbə sətri üzrə:
// səhvən "hikmət" sayılmış, əslində Quran / hədis olanlar — adi hərfi yol ilə (Quran — tam ayə; hədis — hadith-api)
const RESTORE = { 'Quran 2:197': 'quran', 'Buxari 6021': 'hadith', 'Buxari 6416': 'hadith', 'Əbu Davud 4699': 'hadith', 'Əbu Davud 4918': 'hadith' }
// dua deyil, hədisdir (zikrin fəziləti / ölüm arzusu qadağası)
const RECAT = { 'Buxari 6351': 'hadith', 'Buxari 6406': 'hadith' }
// Hisnul-Müslim bəndi rəvayət çərçivəsindədir («وزاد الترمذي …», «وقال صلى الله عليه وسلم …») — dua kimi göstərilmir
const HISN_DROP = { '10:1': 'Hisnul-Müslim bəndi rəvayət çərçivəlidir («وزاد الترمذي بعد ذكر الشهادتين…») — dua kimi göstərilmir',
  '130:2': 'Hisnul-Müslim bəndi rəvayət çərçivəlidir («وقال صلى الله عيه وسلم…») — dua kimi göstərilmir' }
// Matnın sonu əl ilə (cutMatn end): yalnız ilk N danışıq — sonrakı ayrı hədisdir
const END = { 'Buxari 6026': 1 }
async function init(oldFile) {
  const { QUOTES: OLD } = await import(pathToFileURL(path.resolve(oldFile)).href)
  const items = [], dropped = [], seen = new Map()
  const drop = (q, i, why) => dropped.push({ i, cat: q.cat, source: q.source || '', ar: q.ar, why })
  const add = async (q, i, d, key) => {
    if (seen.has(key)) return drop(q, i, `təkrar — ${seen.get(key)} ilə eyni mənbə`)
    // Sitat kartına sığmayan uzun mətn çıxarılır — hərfi mətn QISALDILMIR
    const o = await itemOf(d)
    const trMax = Math.max(0, ...Object.values(o.text).map(t => t.length))
    if (o.ar.length > MAX_AR || trMax > MAX_TR) return drop(q, i, `mətn sitat kartı üçün çox uzundur (ərəbcə ${o.ar.length}, tərcümə ${trMax} simvol) — hərfi mətn qısaldılmır`)
    // Hədis: matn sonunda kəsildikdən sonra sitatın sözlərinin yarısı göstərilən mətndə qalmalıdır (dua ikinci rəvayətdədirsə
    // — Tirmizi 3235 — matn başqa sözdür). Sitat sözləri sərbəst ola bilər (Tirmizi 1899: «رضا الله في رضا الوالدين» → 0.6).
    const cov = d.q || d.hisn ? 1 : skelCoverage(q.ar, o.ar)
    if (cov < MIN_CUT_COV) return drop(q, i, `sitatın sözləri göstərilən matnda yoxdur (örtük ${Math.round(cov * 100) / 100}) — matn şərh / ikinci isnaddan əvvəl kəsilir`)
    seen.set(key, `#${i}`); items.push(d)
  }
  const siteByCN = new Map()
  for (const h of HADITHS.en) { const k = `${h.c}:${h.n}`; if (!siteByCN.has(k)) siteByCN.set(k, []); siteByCN.get(k).push(h) }
  const hisnFlat = hisn.ar.flatMap(c => c.items.map((it, i) => ({ ch: c.id, i, ar: it.ar })))

  async function hadithDec(q) {
    const sm = /^(Buxari|Muslim|Müslim|Tirmizi|Əbu Davud|Nəsai|Ibn Macə|İbn Macə) (\d+)(?:\s*\(([^)]*)\))?$/.exec(String(q.source).trim())
    if (!sm) return { why: /^(Əhməd|Təbərani|Beyhəqi)/.test(q.source) ? 'mənbə hadith-api-də yoxdur (Əhməd / Təbərani / Beyhəqi) — hərfi mətn tapılmadı' : 'mənbədə nömrə yoxdur — nömrə təxmin edilmir' }
    const c = BOOK[sm[1]], n = +sm[2]
    // 1) saytın hədisi (eyni kitab + nömrə, sitatın sözləri onun mətnində)
    const site = (siteByCN.get(`${c}:${n}`) || []).map(h => ({ h, cov: skelCoverage(q.ar, h.ar) })).sort((a, b) => b.cov - a.cov)[0]
    if (site && site.cov >= MIN_QUOTE_COV) return { dec: { id: site.h.id }, key: `site:${site.h.id}` }
    // 2) hadith-api (eyni nömrənin alt rəvayətləri)
    const subs = ((await fawazBook(c)).get(n) || []).map(x => ({ x, cov: skelCoverage(q.ar, x.text) })).sort((a, b) => b.cov - a.cov)
    const best = subs[0]
    if (!best || best.cov < MIN_QUOTE_COV) return { why: `${sm[1]} ${n} mətni sitatla tutuşmur (örtük ${best ? Math.round(best.cov * 100) / 100 : 0}) — nömrə təxmin edilmir` }
    const m = matnOffset(best.x.text, q.ar)
    const he = await heBase()
    const ar = best.x.text.slice(m)
    const cand = nearestHe(ar, he.en, 3).find(r => hePairBoth(best.x.text, he.en.get(r.id).ar, m).ok)
    return { dec: { c, n, h: best.x.h, m, ...(cand ? { he: cand.id } : {}) }, key: `${c}:${n}:${best.x.h}` }
  }

  for (let [i, q] of OLD.entries()) {
    const src = String(q.source || '').trim()
    if (q.cat === 'wisdom' && RESTORE[src]) q = { ...q, cat: RESTORE[src] }
    if (RECAT[src]) q = { ...q, cat: RECAT[src] }
    if (q.cat === 'wisdom') { drop(q, i, 'hikmət sözü: ərəb mətninin çap mənbəyi yoxdur, tərcümə bizimdir'); continue }
    const qm = /^Quran (\d+:\d+(?:-\d+)?)$/.exec(src)
    if (qm) {
      const list = refAyahs(qm[1])
      if (!list) { drop(q, i, 'Quran istinadı səhvdir'); continue }
      const full = list.map(([s, a]) => ayahAr(s, a)).join(' ')
      // Osmani rəsmdə sözlər birləşə bilər (يَٰٓأَيُّهَا ↔ يا أيها) — söz örtüyü ya da boşluqsuz skelet ardıcıllığı
      const cov = skelCoverage(q.ar, full)
      if (cov < 0.9 && !skelStr(full).includes(skelStr(q.ar))) { drop(q, i, `ərəb mətni ${qm[1]} ayəsi ilə tutuşmur (örtük ${Math.round(cov * 100) / 100})`); continue }
      await add(q, i, { cat: q.cat, q: qm[1] }, `q:${qm[1]}`)
      continue
    }
    if (q.cat === 'quran') { drop(q, i, 'Quran istinadı yoxdur'); continue }
    if (q.cat === 'dua') {
      // Hisnul-Müslim bəndi: sitatın sözlərinin ≥85%-i bənddə EYNİ SIRA ilə, və sitat bəndin ≥40%-idir (uzun başqa
      // zikrin içində təsadüfən keçən ifadə — məs. azana cavabdakı «لا حول ولا قوة إلا بالله» — sayılmır); ən qısa bənd
      const hb = hisnFlat.map(x => ({ x, cov: skelSequence(q.ar, x.ar), rev: skelCoverage(x.ar, q.ar) }))
        .filter(r => r.cov >= 0.85 && r.rev >= 0.4)
        .sort((a, b) => (b.cov - a.cov) || (a.x.ar.length - b.x.ar.length))[0]
      if (hb && HISN_DROP[`${hb.x.ch}:${hb.x.i}`]) { drop(q, i, HISN_DROP[`${hb.x.ch}:${hb.x.i}`]); continue }
      if (hb) { await add(q, i, { cat: 'dua', hisn: [hb.x.ch, hb.x.i] }, `hisn:${hb.x.ch}:${hb.x.i}`); continue }
    }
    const r = await hadithDec(q)
    if (r.dec) await add(q, i, { cat: q.cat, ...r.dec, ...(END[src] ? { end: END[src] } : {}) }, r.key)
    else drop(q, i, r.why)
  }
  fs.writeFileSync(DEC, JSON.stringify({ items, dropped }, null, 1) + '\n')
  const lists = argOf('--lists')
  if (lists) {
    fs.mkdirSync(lists, { recursive: true })
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    fs.writeFileSync(path.join(lists, 'quotes-dropped.csv'), '﻿' + [['file', 'id/ref', 'cat', 'ar', 'reason'],
      ...dropped.map(d => ['src/data/quotes.js', `#${d.i} ${d.source}`, d.cat, d.ar, d.why])].map(r => r.map(esc).join(',')).join('\n') + '\n')
  }
  const by = () => items.reduce((a, x) => { const t = x.q ? 'quran' : x.hisn ? 'hisn' : x.id ? 'site' : 'fawaz'; a[`${x.cat}/${t}`] = (a[`${x.cat}/${t}`] || 0) + 1; return a }, {})
  console.log(JSON.stringify({ kept: items.length, dropped: dropped.length, by: by() }))
}

/** Qərar → sitat */
async function itemOf(d) {
  if (d.q) return quranItem(d.q, d.cat)
  if (d.hisn) return hisnItem(d.hisn, d.cat)
  if (d.id) return siteItem(d.id, d.cat, d.end)
  return fawazItem(d, d.cat)
}

// ═══════════ build ═══════════
async function build() {
  const dec = JSON.parse(fs.readFileSync(DEC, 'utf8'))
  const out = []
  for (const d of dec.items) out.push(await itemOf(d))
  const lines = out.map(o => '  ' + JSON.stringify(o))
  fs.writeFileSync(OUT, `${genHeader('build-quotes.mjs', '// Qərarlar (yalnız istinadlar): src/data/quotesSources.json')}// Sitatlar — YALNIZ hərfi mənbə (sahibin qərarı, 2026-12-11), mətn dəyişdirilmir:
//   quran — seo-data/quran (api.alquran.cloud): quran-uthmani + az.mammadaliyev / en.asad / ru.kuliev / tr.diyanet, tam ayə;
//   hadith — ərəbcə hadith-api (Unlicense) matnı (sonu şərh / ikinci isnaddan əvvəl kəsilib, dırnaq işarələri atılıb); tərcümə yalnız HadeethEnc.com (he — id; göstərəndə istinad), yoxdursa açar yoxdur;
//   dua — Hisnul-Müslim (public/data/hisn) bəndi olduğu kimi, ya Quran ayəsi, ya hədis (yuxarıdakı kimi).
// hid — saytın hədis id-si (/hadith/<id>). Hikmət (sahabə / alim sözləri) kateqoriyası çıxarılıb: çap mənbəli ərəb mətni yoxdur.
export const QUOTES = [
${lines.join(',\n')},
]
`)
  const stat = out.reduce((a, o) => { a[o.cat] = (a[o.cat] || 0) + 1; return a }, {})
  const tr = Object.fromEntries(BASE_TR.map(l => [l, out.filter(o => o.cat === 'hadith' && o.text[l]).length]))
  console.log(JSON.stringify({ total: out.length, stat, hadithTr: tr }))
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const o = argOf('--init')
  if (o) await init(o)
  else await build()
}
