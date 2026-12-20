#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// Hədislərin AI tərcüməsi — II mərhələ (44 əlavə dil) üçün İŞ QOVLUĞUNU hazırlayır. Tərcümə ETMİR.
//
//   node scripts/prep-hadith-mt2.mjs <qovluq> [--langs de,fr,…] [--part 120]
//
// Yaradır:
//   in/<dil>.part<N>.json — [{ id, source, ar, refHE, refMT }] — həmin dildə HadeethEnc (HE) tərcüməsi OLMAYAN,
//                           səhifəsi olan (HADITH_IDS) hədislər; ar — I mərhələ ilə eyni mətn (shortMatn).
//                           refHE — bu hədisin başqa dillərdəki HE tərcümələri (yalnız anlamağı yoxlamaq üçün),
//                           refMT.en — I mərhələnin ingiliscə AI tərcüməsi (etiketli, yalnız köməkçi).
//   in/<dil>.json         — bütün id-lər (build-hadith-mt.mjs --extra "hamısı tərcümə olunubmu?" yoxlayır)
//   in/labels.json        — etiketin ingiliscə əsli; hər dil üçün out/labels.json-a tərcüməsi yazılır
//   PROMPT.md             — tərcüməçi agentlər üçün qaydalar (I mərhələnin qaydaları + dilə görə)
//   out/                  — boş (tərcüməçilər yazır)
//   STATS.json            — dil üzrə say və ərəbcə simvol həcmi
// Sonra: node scripts/build-hadith-mt.mjs --extra --dir <qovluq> → public/data/hadith-mt/<dil>.json
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href)
export const MT2_LABEL_EN = 'AI translation — the Arabic is the original'

/** Bir dil üçün tərcümə olunacaq hədislər (saf — test üçün). */
export function needFor(lang, { list, ids, heT, refHEOf, mtEn, shortMatn }) {
  const out = []
  for (const h of list) {
    if (!ids.has(String(h.id))) continue
    if (h.he && heT[h.he] && String(heT[h.he]).trim()) continue
    const ar = shortMatn(h)
    if (!ar) continue
    out.push({ id: h.id, source: h.source, ar, refHE: refHEOf(h), ...(mtEn[h.id] ? { refMT: { en: mtEn[h.id] } } : {}) })
  }
  return out
}

function prompt(langs, names) {
  return `# Hadith translation job — phase 2 (muslims.cc, 44 extra languages)

The site owner approved AI translation for hadiths that have no licensed (HadeethEnc) translation (decision 2026-12-14).
Every translation is shown next to the Arabic, labelled "${MT2_LABEL_EN}" in the reader's language, and these
language versions are not indexed.

Languages in this job: ${langs.map(l => `${l} (${names[l]})`).join(', ')}.

## Input
\`in/<lang>.partN.json\` — array of { id, source, ar, refHE, refMT }:
- \`ar\`: the Arabic text (last narrator + matn; the compiler's commentary is already cut). This is what you translate.
- \`refHE\`: HadeethEnc translations of the same hadith in other languages — only to check names, rare words, who speaks.
- \`refMT.en\`: the site's English AI translation (phase 1) — a helper only; it is NOT authoritative.

## Output
\`out/<lang>.partN.json\` — JSON array of { "id": <number>, "text": "<translation>" }, same ids, same order, nothing skipped.
Also add your language to \`out/labels.json\` (one shared object; merge, do not overwrite others):
{ "<lang>": "<translation of: ${MT2_LABEL_EN}>" }.

## Rules (strict)
1. Translate the ARABIC faithfully and completely, meaning-for-meaning and close to the wording. No summary, no
   explanation, no commentary, no softening, no added praise or titles that are not in the Arabic.
2. refHE / refMT only help understanding. Never translate the English helper instead of the Arabic.
3. An isnad fragment at the start (عن فلان … قال) becomes "From X, who said:" in the natural form of the target language.
4. Quran verses inside a hadith: translate as part of the text; keep a surah/verse reference only if the Arabic gives it.
5. After the Prophet's name use ﷺ. Companions: the language's customary short form of "may Allah be pleased with him".
6. Terminology: match the HadeethEnc translations of your language in public/data/hadith-he/<lang>.json (read 10 first).
7. Keep every digit as a digit. Never put \`<\` or \`>\` in the text. No markdown.
8. If the Arabic is unclear or garbled, translate what is clear and add "flag": "<short reason>" instead of guessing.
9. Work part by part; write each out file completely. Report: count written, count flagged, flagged ids.
`
}

async function main() {
  const dir = process.argv[2]
  if (!dir || dir.startsWith('--')) { console.error('istifadə: node scripts/prep-hadith-mt2.mjs <qovluq> [--langs a,b] [--part 120]'); process.exit(2) }
  const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null }
  const partSize = Number(arg('--part')) || 120
  const { HADITHS } = await imp('src/data/hadiths.js')
  const { HADITH_IDS } = await imp('src/seo/hadithIds.js')
  const { EXTRA_LANGS } = await imp('src/seo/langs.js')
  const { shortMatn } = await imp('src/utils/hadithMatn.js')
  const all = Object.keys(EXTRA_LANGS).filter(l => EXTRA_LANGS[l].ui)
  const langs = arg('--langs') ? arg('--langs').split(',').filter(l => all.includes(l)) : all
  const ids = new Set(HADITH_IDS.map(String))
  const heDir = path.join(ROOT, 'public', 'data', 'hadith-he')
  const heAll = Object.fromEntries(fs.readdirSync(heDir).filter(f => /^[a-z]{2,3}\.json$/.test(f) && f !== 'index.json')
    .map(f => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(heDir, f), 'utf8')).t || {}]))
  const base = Object.fromEntries(['az', 'en', 'ru', 'tr'].map(l => [l, new Map(HADITHS[l].map(h => [h.id, h]))]))
  const mtEn = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'hadithMt', 'en.json'), 'utf8'))
  // Başqa dillərin HE tərcümələri (ən çox 4 — əsas dillər, sonra fr/de/es/id)
  const refHEOf = (h) => {
    const ref = {}
    for (const l of ['en', 'ru', 'tr', 'az']) { const t = base[l].get(h.id)?.text; if (t && base[l].get(h.id)?.he) ref[l] = t }
    for (const l of ['fr', 'de', 'es', 'id']) { if (Object.keys(ref).length >= 4) break; const t = h.he && heAll[l]?.[h.he]; if (t) ref[l] = t }
    return ref
  }
  fs.mkdirSync(path.join(dir, 'in'), { recursive: true })
  fs.mkdirSync(path.join(dir, 'out'), { recursive: true })
  const stats = {}
  for (const l of langs) {
    const need = needFor(l, { list: HADITHS.en, ids, heT: heAll[l] || {}, refHEOf, mtEn, shortMatn })
    fs.writeFileSync(path.join(dir, 'in', `${l}.json`), JSON.stringify(need.map(x => ({ id: x.id })), null, 1))
    for (let i = 0, n = 1; i < need.length; i += partSize, n++) {
      fs.writeFileSync(path.join(dir, 'in', `${l}.part${n}.json`), JSON.stringify(need.slice(i, i + partSize), null, 1))
    }
    stats[l] = { hadiths: need.length, arChars: need.reduce((a, x) => a + x.ar.length, 0), parts: Math.ceil(need.length / partSize) }
  }
  fs.writeFileSync(path.join(dir, 'in', 'labels.json'), JSON.stringify({ en: MT2_LABEL_EN }, null, 1))
  fs.writeFileSync(path.join(dir, 'PROMPT.md'), prompt(langs, Object.fromEntries(langs.map(l => [l, EXTRA_LANGS[l].en]))))
  const total = Object.values(stats).reduce((a, s) => ({ hadiths: a.hadiths + s.hadiths, arChars: a.arChars + s.arChars }), { hadiths: 0, arChars: 0 })
  fs.writeFileSync(path.join(dir, 'STATS.json'), JSON.stringify({ total, langs: stats }, null, 1))
  console.log(`${langs.length} dil · ${total.hadiths} tərcümə · ${total.arChars} ərəbcə simvol → ${dir}`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
