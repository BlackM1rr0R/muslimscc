#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// Namaz bələdçisinin işarəli transliterasiyası — src/data/prayerTranslit.gen.js
//
//   node scripts/build-prayer-translit.mjs           — faylı yenidən yazır
//   node scripts/build-prayer-translit.mjs --check   — köhnəlibsə exit 1
//
// Mənbə: src/data/prayerGuide.js → ZIKR[*].ar (hərəkəli ərəb mətni; Fatihə və
// İxlas — saytın Quran mətni, Osmani yazılış). Çevirici qayda əsaslıdır:
// scripts/arabic-translit-lib.mjs (qaydalar cədvəli orada). Nəticə əl ilə
// düzəldilmir — ərəb mətni dəyişsə bu skript yenidən işlədilir.
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { transliterate, PROFILES as LIB_PROFILES } from './arabic-translit-lib.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'src', 'data', 'prayerTranslit.gen.js')
// Profil açarları dil kodu deyil (check-lang onları dil konteksti saymır)
const PROFILES = [['az', 'az-Latn'], ['en', 'en-Latn'], ['tr', 'tr-Latn']]
// Hərf açarında göstərilən çətin hərflər (TranslitKey)
const KEY_LETTERS = ['ح', 'ه', 'ص', 'س', 'ض', 'ظ', 'ذ', 'ز', 'ط', 'ت', 'ع', 'ء', 'ق', 'ك', 'غ', 'خ', 'ث']

export function buildSource(ZIKR) {
  const lines = [
    '// ═══════════════════════════════════════════════════════',
    '// AVTOMATİK YARADILIB — scripts/build-prayer-translit.mjs (əl ilə dəyişməyin)',
    '// Namaz zikrlərinin işarəli transliterasiyası: ZIKR[*].ar mətnindən qayda',
    '// əsaslı çevirici ilə (scripts/arabic-translit-lib.mjs). ḥ≠h, ṣ≠s, ḍ, ṭ≠t,',
    '// ẓ, ḏ≠z, ṯ, ʿ, ʾ, q≠k, ğ, x; ā ī ū — uzun sait; qoşa hərf — şəddə.',
    '// ═══════════════════════════════════════════════════════',
    'export const PRAYER_TRANSLIT = {',
  ]
  for (const [, key] of PROFILES) {
    lines.push(`  '${key}': {`)
    const prof = key.slice(0, 2)
    for (const [id, z] of Object.entries(ZIKR)) {
      lines.push(`    ${id}: ${JSON.stringify(transliterate(z.ar, prof))},`)
    }
    lines.push('  },')
  }
  lines.push('}', '', '// Hərf açarı: çətin hərf → profildəki işarə (çeviricinin öz cədvəlindən)', 'export const PRAYER_TRANSLIT_MARKS = {')
  for (const [prof, key] of PROFILES) {
    const m = Object.fromEntries(KEY_LETTERS.map(ch => [ch, LIB_PROFILES[prof].cons[ch]]))
    lines.push(`  '${key}': ${JSON.stringify(m)},`)
  }
  lines.push('}', '')
  return lines.join('\n')
}

async function main() {
  const { ZIKR } = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'prayerGuide.js')).href)
  const src = buildSource(ZIKR)
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''
    if (cur !== src) { console.error('prayerTranslit.gen.js köhnəlib — node scripts/build-prayer-translit.mjs'); process.exit(1) }
    console.log('prayerTranslit.gen.js aktualdır')
    return
  }
  fs.writeFileSync(OUT, src)
  console.log(`yazıldı: ${path.relative(ROOT, OUT)} (${Object.keys(ZIKR).length} zikr × ${PROFILES.length} profil)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
