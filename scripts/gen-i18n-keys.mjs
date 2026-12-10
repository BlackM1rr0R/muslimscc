#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// Tərcümə təklifləri üçün açar siyahısı → server/i18nKeys.js (AVTOMATİK yazılır)
//
//   node scripts/gen-i18n-keys.mjs           — faylı yenilə
//   node scripts/gen-i18n-keys.mjs --check   — köhnədirsə exit 1 (heç nə yazmır)
//
// Server (server/i18nSuggest.js) "bu ingiliscə açar həmin dilin lüğətində varmı?" sualını
// buradan cavablandırır. API image-i yalnız server/ qovluğundan qurulur (src/i18n ora düşmür),
// lüğətlərin özü isə ~800 KB-dır — ona görə yalnız açarların SHA-256 heşinin ilk 6 baytı
// (48 bit) saxlanır: ~120 KB. Toqquşma olsa skript dayanır.
// Format: hashes — bütün dillərdəki açarların birləşməsi (heşə görə sıralı, base64),
//         missing[dil] — həmin dilin lüğətində OLMAYAN açarların indeksləri.
// scripts/merge-i18n-parts.mjs birləşmədən sonra bunu özü çağırır.
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(ROOT, 'src/i18n')
const OUT = path.join(ROOT, 'server/i18nKeys.js')
const BYTES = 6

export function buildKeyData(dir = DIR) {
  const files = fs.readdirSync(dir).filter((f) => /^[a-z]{2}\.json$/.test(f)).sort()
  const dicts = {}
  const union = new Map()   // hex → key
  for (const f of files) {
    const lang = f.slice(0, 2)
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))
    dicts[lang] = new Set()
    for (const k of Object.keys(d)) {
      if (typeof d[k] !== 'string' || !d[k]) continue
      const h = crypto.createHash('sha256').update(k, 'utf8').digest().subarray(0, BYTES).toString('hex')
      const prev = union.get(h)
      if (prev !== undefined && prev !== k) throw new Error(`heş toqquşması: ${JSON.stringify(prev)} ↔ ${JSON.stringify(k)}`)
      union.set(h, k)
      dicts[lang].add(h)
    }
  }
  const hexes = [...union.keys()].sort()
  const missing = {}
  for (const lang of Object.keys(dicts)) {
    const out = []
    hexes.forEach((h, i) => { if (!dicts[lang].has(h)) out.push(i) })
    missing[lang] = out
  }
  return { version: 1, bytes: BYTES, langs: Object.keys(dicts), missing, hashes: Buffer.from(hexes.join(''), 'hex').toString('base64') }
}

export function render(data) {
  return [
    '// AVTOMATİK YAZILIB — scripts/gen-i18n-keys.mjs (əl ilə dəyişməyin). Bax: server/i18nSuggest.js',
    "'use strict'",
    `module.exports = ${JSON.stringify({ version: data.version, bytes: data.bytes, langs: data.langs, missing: data.missing, hashes: data.hashes })}`,
    '',
  ].join('\n')
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const text = render(buildKeyData())
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''
  if (process.argv.includes('--check')) {
    if (cur !== text) { console.error('✗ server/i18nKeys.js köhnədir — node scripts/gen-i18n-keys.mjs'); process.exit(1) }
    console.log('✓ server/i18nKeys.js lüğətlərlə eynidir')
  } else if (cur !== text) {
    fs.writeFileSync(OUT, text)
    console.log(`server/i18nKeys.js yeniləndi (${Math.round(text.length / 1024)} KB)`)
  } else {
    console.log('server/i18nKeys.js artıq aktualdır')
  }
}
