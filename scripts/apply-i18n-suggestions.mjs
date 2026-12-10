#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// Təsdiqlənmiş tərcümə təkliflərini lüğətə yaz (44 əlavə dil)
//   node scripts/apply-i18n-suggestions.mjs <ixrac.json> [--dry]
//
// <ixrac.json> — admin paneli → «Tərcümə təklifləri» → «Təsdiqlənənləri ixrac et»
//   (GET /api/admin/i18n-suggestions/export: { format, items: [{ id, lang, key, text }] }).
// merge-i18n-parts.mjs-dən fərqi: o YALNIZ yeni açar əlavə edir; bu isə MÖVCUD tərcüməni əvəz edir.
// Yoxlamalar — serverlə EYNİ modul (server/i18nCheck.js; keçməyən ATILIR, səbəbi çap olunur):
//   dil src/i18n-də var; açar həmin lüğətin ÖZ açarıdır (Object.hasOwn; yeni açar yaradılmır) və təklif oluna bilər;
//   yer tutucular, markdown linki/qalın, HTML, keçid, ﷺ/ərəb, uzunluq — checkText. Yazılan mətn normallaşdırılmış formadır.
// Sonda tətbiq olunan id-lər çap olunur — paneldə «Tətbiq olundu» ilə işarələyin.
// Lüğət formatı merge-i18n-parts.mjs ilə eynidir (açara görə sıralı, bir boşluq girinti).
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const file = process.argv[2]
const dry = process.argv.includes('--dry')
if (!file) { console.error('ixrac faylı lazımdır'); process.exit(1) }

const { checkText, keyAllowed } = createRequire(import.meta.url)('../server/i18nCheck.js')

const data = JSON.parse(fs.readFileSync(file, 'utf8'))
if (!data || data.format !== 'muslims.cc/i18n-suggestions@1' || !Array.isArray(data.items)) {
  console.error('naməlum format (gözlənilən: muslims.cc/i18n-suggestions@1)')
  process.exit(1)
}

const byLang = new Map()
for (const it of data.items) {
  if (!it || typeof it.lang !== 'string' || !/^[a-z]{2}$/.test(it.lang)) continue
  if (!byLang.has(it.lang)) byLang.set(it.lang, [])
  byLang.get(it.lang).push(it)
}

const applied = []
for (const [lang, items] of byLang) {
  const dictPath = path.join(ROOT, 'src/i18n', `${lang}.json`)
  if (!fs.existsSync(dictPath)) { console.log(`${lang}: lüğət yoxdur — ${items.length} atıldı`); continue }
  const dict = JSON.parse(fs.readFileSync(dictPath, 'utf8'))
  const bad = []
  let changed = 0
  // Eyni açar bir neçə dəfədirsə — sonuncu (böyük id) qalib gəlir
  for (const it of [...items].sort((a, b) => a.id - b.id)) {
    const { key: k, text: v, id } = it
    if (typeof k !== 'string' || !Object.hasOwn(dict, k) || !keyAllowed(k)) { bad.push(`#${id} naməlum açar: ${String(k).slice(0, 50)}`); continue }
    const r = checkText(k, v)
    if (r.error) { bad.push(`#${id} ${r.error}: ${k.slice(0, 50)}`); continue }
    if (dict[k] !== r.text) { dict[k] = r.text; changed++ }
    applied.push(id)
  }
  if (changed && !dry) {
    const sorted = Object.fromEntries(Object.keys(dict).sort().map((k) => [k, dict[k]]))
    fs.writeFileSync(dictPath, JSON.stringify(sorted, null, 1) + '\n')
  }
  console.log(`${lang}: ${changed} dəyişdi / ${items.length}${bad.length ? `, atıldı: ${bad.length}` : ''}${dry ? ' (--dry)' : ''}`)
  for (const b of bad) console.log('   ·', b)
}
console.log(`tətbiq olunan id-lər (${applied.length}): ${JSON.stringify(applied)}`)
