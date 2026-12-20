#!/usr/bin/env node
// v5.9: hər surə və hər ad üçün paylaşma kartının məlumatı → scripts/gen-og-pages.py
// 2026-12-20: + hədis topluları üçün 8 kart (src/seo/ogCards.js → OG_HADITH_BOOKS; mətn yox, yalnız toplunun adı)
//   node scripts/gen-og-pages.mjs && python scripts/gen-og-pages.py   (bir dəfəlik, nəticə public/og/-ə commit olunur)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SURAH_TABLE } from '../src/data/mushafIndex.js'
import { NAMES_99 } from '../src/data/names99.js'
import { OG_HADITH_BOOKS } from '../src/seo/ogCards.js'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = {
  quran: SURAH_TABLE.map(([, , ayahs, , ar, en], i) => ({ n: i + 1, ar, en, ayahs })),
  names: NAMES_99.map(x => ({ n: x.n, ar: x.ar, en: x.tr })),
  hadith: Object.entries(OG_HADITH_BOOKS).map(([key, b]) => ({ key, ar: b.ar, en: b.en })),
}
fs.writeFileSync(path.join(ROOT, 'scripts', '.og-pages.json'), JSON.stringify(out))
console.log('✓', out.quran.length, 'surə,', out.names.length, 'ad,', out.hadith.length, 'hədis toplusu')
