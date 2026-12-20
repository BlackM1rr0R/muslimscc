#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// Əlavə dillərin lüğətində (src/i18n/<dil>.json) artıq İSTİFADƏ OLUNMAYAN açarlar — yalnız HESABAT.
// CI-ni yıxmır (həmişə exit 0): köhnəlmiş açar zərərsizdir, amma hər dil faylını (və image-i) şişirdir,
// ui-dict-split (vite.config.js) onları heç bir hissəyə qoymur → yalnız tam lüğətdə gəzir.
//
// "İstifadə olunan" = extractUiStrings() (5 dilli obyektlərin en dəyərləri, txt('…')) + META-nın
// hesablanmış ingiliscə başlıq/təsvirləri — yəni `node scripts/extract-ui-strings.mjs`-in _source.json-a
// yazdığı siyahının özü. scripts/i18n-keep-english.json-dakılar (qəsdən ingiliscə, sahibin qərarı D4)
// hesabata düşmür.
//
//   node scripts/report-unused-i18n.mjs              — dillər üzrə cədvəl (açar sayı, köhnəlmiş, bayt)
//   node scripts/report-unused-i18n.mjs --lang fr    — fr.json-un köhnəlmiş açarları (hər sətirdə biri)
//   node scripts/report-unused-i18n.mjs --json       — { lang: [açarlar] } (stdout)
//   node scripts/report-unused-i18n.mjs --catalog    — mənbəni yenidən oxumadan src/i18n/_source.json ilə (tez)
// Silmək lazım gələndə: i18n sahibi (TEAM.md) dil fayllarını özü təmizləyir — bu skript heç nə yazmır.
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { extractUiStrings, keepEnglish, isUiText } from './extract-ui-strings.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const I18N = path.join(ROOT, 'src', 'i18n')

/** dict-in açarlarından live-da və keep-də olmayanlar (sıralı) */
export function unusedKeys(dict, live, keep = new Set()) {
  return Object.keys(dict).filter((k) => !live.has(k) && !keep.has(k)).sort()
}

/** Açar + dəyərin JSON-dakı təxmini bayt payı */
export function bytesOf(dict, keys) {
  let n = 0
  for (const k of keys) n += Buffer.byteLength(JSON.stringify(k)) + Buffer.byteLength(JSON.stringify(dict[k] ?? '')) + 4
  return n
}

export async function liveStrings({ catalog = false } = {}) {
  if (catalog) return new Set(JSON.parse(fs.readFileSync(path.join(I18N, '_source.json'), 'utf8')))
  const { META } = await import('../src/seo/meta.js')
  const metaEn = Object.values(META).flatMap((e) => (e?.en ? [e.en.t, e.en.d] : [])).filter(isUiText)
  return new Set([...extractUiStrings(), ...metaEn])
}

export function langFiles() {
  return fs.readdirSync(I18N).filter((f) => /^[a-z]{2,3}\.json$/.test(f)).map((f) => f.slice(0, -5)).sort()
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
if (isMain) {
  try {
    const args = process.argv.slice(2)
    const li = args.indexOf('--lang')
    const only = li > -1 ? args[li + 1] : null
    const live = await liveStrings({ catalog: args.includes('--catalog') })
    const keep = new Set(keepEnglish())
    const langs = only ? [only] : langFiles()
    const result = {}
    const rows = []
    for (const lang of langs) {
      const file = path.join(I18N, `${lang}.json`)
      if (!fs.existsSync(file)) { console.error(`${lang}.json yoxdur`); continue }
      const dict = JSON.parse(fs.readFileSync(file, 'utf8'))
      const unused = unusedKeys(dict, live, keep)
      result[lang] = unused
      rows.push({ lang, keys: Object.keys(dict).length, unused: unused.length, kb: Math.round(bytesOf(dict, unused) / 1024) })
    }
    if (args.includes('--json')) process.stdout.write(JSON.stringify(result, null, 1) + '\n')
    else if (only) for (const k of result[only] || []) console.log(JSON.stringify(k))
    else {
      console.log('dil   açar   köhnəlmiş   KB')
      for (const r of rows) console.log(`${r.lang.padEnd(5)} ${String(r.keys).padStart(6)} ${String(r.unused).padStart(10)} ${String(r.kb).padStart(5)}`)
      const tot = rows.reduce((a, r) => ({ unused: a.unused + r.unused, kb: a.kb + r.kb }), { unused: 0, kb: 0 })
      console.log(`cəmi: ${tot.unused} köhnəlmiş açar, ~${tot.kb} KB (${rows.length} dil, mənbədə ${live.size} yazı)`)
    }
  } catch (e) {
    // Hesabatdır — CI-ni yıxmır
    console.error('report-unused-i18n:', e && e.message)
  }
  process.exit(0)
}
