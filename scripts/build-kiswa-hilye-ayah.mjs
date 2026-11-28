// Kisva (/kiswa) və Hilyə (/hilye) səhifələrinin ayələri — build-kaaba-ayah.mjs ilə eyni qayda və eyni nəşrlər.
//   1) src/data/kiswaHilyeAyahs.gen.js — Osmani mətni (seo-data/quran/quran-uthmani), saytın göstərmə
//      qaydası ilə (utils/quranText.js → displayAyah: BOM atılır, 1-ci ayədə təkrar Bəsmələ gizlənir)
//   2) public/data/kiswa-hilye-ayah/<dil>.json — hər dilin saytda işlənən tərcüməsi (QuranPage ilə eyni nəşr)
// Mətn hərfi-hərfinə köçürülür, əl ilə yazılmır. İstinadlar: src/data/kiswaHilye.js (KH_REFS).
//   node scripts/build-kiswa-hilye-ayah.mjs
import fs from 'node:fs'
import path from 'node:path'
import { EXTRA_LANGS, EXTRA_CODES } from '../src/seo/routes.js'
import { displayAyah, stripTranslationNotes } from '../src/utils/quranText.js'
import { KH_REFS } from '../src/data/kiswaHilye.js'

const Q = 'seo-data/quran', OUT = 'public/data/kiswa-hilye-ayah', GEN = 'src/data/kiswaHilyeAyahs.gen.js'
const EDITION = { az: 'az.mammadaliyev', en: 'en.asad', ru: 'ru.kuliev', tr: 'tr.diyanet',
  ...Object.fromEntries(EXTRA_CODES.map(c => [c, EXTRA_LANGS[c].quran || `qe.${EXTRA_LANGS[c].qe}`])) }
const read = (ed) => JSON.parse(fs.readFileSync(path.join(Q, `${ed}.json`), 'utf8'))
const at = (data, ref) => { const [s, a] = ref.split(':').map(Number); return data.ayahs[s - 1][a - 1] }

const uth = read('quran-uthmani')
const ar = {}
for (const r of KH_REFS) {
  const [s, a] = r.split(':').map(Number)
  const t = at(uth, r)
  if (!t) { console.error('ayə yoxdur:', r); process.exit(1) }
  ar[r] = displayAyah(t, s, a - 1)
}
fs.writeFileSync(GEN,
  '// YARADILIB — əl ilə dəyişməyin: node scripts/build-kiswa-hilye-ayah.mjs\n' +
  '// Mənbə: seo-data/quran/quran-uthmani.json (saytın Quran mətni), utils/quranText.js → displayAyah.\n' +
  `export const KH_AR = ${JSON.stringify(ar, null, 1)}\n`)

fs.mkdirSync(OUT, { recursive: true })
let n = 0
for (const [lang, ed] of Object.entries(EDITION)) {
  if (!fs.existsSync(path.join(Q, `${ed}.json`))) { console.warn('yoxdur:', lang, ed); continue }
  const d = read(ed)
  const tr = Object.fromEntries(KH_REFS.map(r => [r, EXTRA_LANGS[lang]?.notes ? stripTranslationNotes(at(d, r)) : at(d, r)]))
  const by = d.edition?.name || d.edition?.englishName || ed
  fs.writeFileSync(path.join(OUT, `${lang}.json`), JSON.stringify({ by, tr }))
  n++
}
console.log('ok', KH_REFS.length, 'ayə,', n, 'tərcümə faylı')
