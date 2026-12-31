#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// QURANDA ƏN ÇOX İŞLƏNƏN SÖZLƏR — node scripts/build-quran-freq-words.mjs [--morph <fayl>] [--wbw <qovluq>]
//
// Çıxış: src/data/quranFreqWords.js → /quran-words (gündə 5 söz, aralıqlı təkrar).
//
// Saylar: mustafa0x/quran-morphology — Quranic Arabic Corpus v0.4 morfologiyasının (Leeds Universiteti)
//   düzəlişli forku, GNU GPL v3 (public/data/quran-roots.json və data/quranWords.js ilə eyni mənbə).
//   Söz = lemma + növ (N/V/P) + kök; ön/son şəkilçilər (PREF, SUFF) sayılmır, lemmasız əvəzliklər yoxdur.
//   Bərabər saylarda — Quranda daha əvvəl keçən söz irəlidədir.
// MƏNA FAYLA YAZILMIR. Hər söz üçün Quranda BİR yer (surə:ayə:söz) saxlanılır; səhifə həmin sözün tərcüməsini
//   Quran.com-un söz-söz tərcüməsindən canlı yükləyir (utils/ayahWords → fetchWordInfo; söz menyusu ilə eyni).
// Yerin seçilmə qaydası (sabit, əl ilə seçim yoxdur):
//   1) sözün ən az şəkilçi ilə yazıldığı yerlər (ideal — təkcə sözün özü; müəyyənlik artikli «ال» şəkilçi sayılmır);
//   2) onların içində Quran.com ingiliscə tərcüməsi ən çox təkrarlanan yerlər, sonra eyni qayda ilə türkcəsi;
//   3) onların Quran sırası ilə birincisi. Tərcüməsi en və ya tr-də boş olan yer götürülmür.
// Yoxlama: seçilmiş hər yerin en və tr tərcüməsi var və söz Quran.com mətnində həmin sıradadır — yoxsa xəta.
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'src/data/quranFreqWords.js')
const MORPH = 'https://raw.githubusercontent.com/mustafa0x/quran-morphology/master/quran-morphology.txt'
const SIZE = 500
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : '' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function morphology() {
  if (arg('--morph')) return fs.readFileSync(arg('--morph'), 'utf8')
  const r = await fetch(MORPH)
  if (!r.ok) throw new Error(`HTTP ${r.status} ${MORPH}`)
  return r.text()
}

/** Bir surənin söz-söz tərcüməsi: { 's:a': [[sıra, mətn, tərcümə, dilin adı], …] } */
async function wordByWord(lang, s) {
  const dir = arg('--wbw')
  const file = dir && path.join(dir, `${lang}-${s}.json`)
  if (file && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'))
  const out = {}
  for (let page = 1; page;) {
    const r = await fetch(`https://api.quran.com/api/v4/verses/by_chapter/${s}?words=true&word_fields=text_uthmani&language=${lang}&per_page=50&page=${page}`)
    if (!r.ok) throw new Error(`HTTP ${r.status} (${lang} ${s})`)
    const d = await r.json()
    for (const v of d.verses) out[v.verse_key] = v.words.filter((w) => w.char_type_name === 'word').map((w) => [w.position, w.text_uthmani, w.translation?.text || '', w.translation?.language_name || ''])
    page = d.pagination.next_page
    await sleep(120)
  }
  if (file) fs.writeFileSync(file, JSON.stringify(out))
  return out
}

const seg = new Map()   // 's:a:w' → [{ tag, feats }]
for (const line of (await morphology()).split(/\r?\n/)) {
  const [loc, , tag, f = ''] = line.split('\t')
  const m = /^(\d+:\d+:\d+):\d+$/.exec(loc || '')
  if (!m) continue
  if (!seg.has(m[1])) seg.set(m[1], [])
  seg.get(m[1]).push({ tag, feats: f.split('|') })
}
const words = new Map()
for (const [loc, list] of seg) {
  for (const x of list) {
    if (x.feats.includes('PREF') || x.feats.includes('SUFF')) continue
    const get = (k) => (x.feats.find((q) => q.startsWith(k)) || '').slice(k.length)
    const ar = get('LEM:'), root = get('ROOT:')
    if (!ar) continue
    const key = `${ar}|${x.tag}|${root}`
    if (!words.has(key)) words.set(key, { ar, tag: x.tag, root, n: 0, at: [] })
    const w = words.get(key)
    w.n++
    w.at.push({ loc, segs: list.filter((q) => !q.feats.includes('DET')).length })
  }
}
// Map daxil olma sırasını (Quran sırası) saxlayır; sort sabitdir — bərabər saylarda əvvəl keçən irəlidə
const top = [...words.values()].sort((a, b) => b.n - a.n).slice(0, SIZE)

const wbw = { en: {}, tr: {} }
for (const lang of ['en', 'tr']) for (let s = 1; s <= 114; s++) Object.assign(wbw[lang], await wordByWord(lang, s))
const LANG_NAME = { en: 'english', tr: 'turkish' }
const gloss = (lang, loc) => {
  const [s, a, p] = loc.split(':')
  const w = wbw[lang][`${s}:${a}`]?.find((x) => x[0] === Number(p))
  return w && w[3] === LANG_NAME[lang] ? w[2].trim() : ''
}
const bare = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** Yerlərdən tərcüməsi ən çox təkrarlananları (sıra saxlanılır) */
function common(list, lang) {
  const g = list.map((x) => bare(gloss(lang, x.loc)))
  const freq = new Map()
  for (const x of g) freq.set(x, (freq.get(x) || 0) + 1)
  const max = Math.max(...freq.values())
  return list.filter((_, i) => freq.get(g[i]) === max)
}

const rows = top.map((w) => {
  const ok = w.at.filter((x) => gloss('en', x.loc) && gloss('tr', x.loc))
  if (!ok.length) throw new Error(`tərcümə yoxdur: ${w.ar} (${w.n})`)
  const min = Math.min(...ok.map((x) => x.segs))
  const best = ok.filter((x) => x.segs === min)
  const pick = common(common(best, 'en'), 'tr')[0]
  return [w.ar, w.tag, w.root, w.n, pick.loc]
})
const sum = rows.reduce((n, r) => n + r[3], 0)
fs.writeFileSync(OUT, `// Avtomatik yaradılır: node scripts/build-quran-freq-words.mjs — əl ilə redaktə etmə
// Quranda ən çox işlənən ${rows.length} söz (lemma): [ərəbcə, növ (N isim · V fel · P ədat), kök, say, 'surə:ayə:söz'].
// Saylar: Quranic Arabic Corpus morfologiyası (mustafa0x/quran-morphology), GNU GPL v3. Məna burada YOXDUR —
// səhifə onu Quran.com-un söz-söz tərcüməsindən həmin yerə görə yükləyir. Seçim qaydası skriptin başındadır.
export const FREQ_TOTAL = ${seg.size}      // Quranda sözlərin sayı (korpusa görə)
export const FREQ_SUM = ${sum}        // bu ${rows.length} sözün ümumi işlənmə sayı
export const FREQ_WORDS = [
${rows.map((r) => `  ${JSON.stringify(r).replace(/"/g, "'")},`).join('\n')}
]
`)
if (arg('--report')) fs.writeFileSync(arg('--report'), rows.map((r, i) => [i + 1, ...r, wbw.en[r[4].replace(/:\d+$/, '')].find((x) => x[0] === Number(r[4].split(':')[2]))[1], gloss('en', r[4]), gloss('tr', r[4])].join('\t')).join('\n'))
console.log(`${rows.length} söz, ${sum} / ${seg.size} (${((sum / seg.size) * 100).toFixed(1)}%)`)
