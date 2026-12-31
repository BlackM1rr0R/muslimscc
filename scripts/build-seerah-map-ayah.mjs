// /seerah interaktiv xəritələrinin ayələri — build-deen-ayah.mjs ilə eyni qayda və eyni nəşrlər.
//   1) src/data/seerahMapAyahs.gen.js — Osmani mətni (seo-data/quran/quran-uthmani), displayAyah ilə
//   2) public/data/seerah-map/ayah-<dil>.json — hər dilin saytda işlənən tərcüməsi (Quran oxuyucusu ilə eyni nəşr)
// Mətn hərfi-hərfinə köçürülür, əl ilə yazılmır. İstinadlar: src/data/seerahMaps.js (addımların `ayah` sahəsi).
//   node scripts/build-seerah-map-ayah.mjs
import fs from 'node:fs'
import path from 'node:path'
import { EXTRA_LANGS, EXTRA_CODES } from '../src/seo/routes.js'
import { displayAyah, stripTranslationNotes } from '../src/utils/quranText.js'
import { MAP_AYAHS } from '../src/data/seerahMaps.js'

const Q = 'seo-data/quran', OUT = 'public/data/seerah-map', GEN = 'src/data/seerahMapAyahs.gen.js'
const EDITION = { az: 'az.mammadaliyev', en: 'en.asad', ru: 'ru.kuliev', tr: 'tr.diyanet',
  ...Object.fromEntries(EXTRA_CODES.map(c => [c, EXTRA_LANGS[c].quran || `qe.${EXTRA_LANGS[c].qe}`])) }
const read = (ed) => JSON.parse(fs.readFileSync(path.join(Q, `${ed}.json`), 'utf8'))
const at = (data, ref) => { const [s, a] = ref.split(':').map(Number); return data.ayahs[s - 1][a - 1] }

const uth = read('quran-uthmani')
const ar = {}
for (const r of MAP_AYAHS) {
  const [s, a] = r.split(':').map(Number)
  const t = at(uth, r)
  if (!t) { console.error('ayə yoxdur:', r); process.exit(1) }
  ar[r] = displayAyah(t, s, a - 1)
}
fs.writeFileSync(GEN,
  '// YARADILIB — əl ilə dəyişməyin: node scripts/build-seerah-map-ayah.mjs\n' +
  '// Mənbə: seo-data/quran/quran-uthmani.json (saytın Quran mətni), utils/quranText.js → displayAyah.\n' +
  `export const SM_AR = ${JSON.stringify(ar, null, 1)}\n`)

fs.mkdirSync(OUT, { recursive: true })
let n = 0
for (const [lang, ed] of Object.entries(EDITION)) {
  if (!fs.existsSync(path.join(Q, `${ed}.json`))) { console.warn('yoxdur:', lang, ed); continue }
  const d = read(ed)
  const tr = Object.fromEntries(MAP_AYAHS.map(r => [r, EXTRA_LANGS[lang]?.notes ? stripTranslationNotes(at(d, r)) : at(d, r)]))
  const by = d.edition?.name || d.edition?.englishName || ed
  fs.writeFileSync(path.join(OUT, `ayah-${lang}.json`), JSON.stringify({ by, tr }))
  n++
}
console.log('ok', MAP_AYAHS.length, 'ayə,', n, 'tərcümə faylı')
