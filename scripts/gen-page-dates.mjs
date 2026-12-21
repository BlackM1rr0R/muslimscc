// ═══════════════════════════════════════════════════════
// Səhifələrin yaranma tarixi → src/data/pageDates.js (AVTOMATİK yazılır)
//
//   node scripts/gen-page-dates.mjs   — git tarixçəsindən yenilə (~1 dəqiqə)
//
// Admin → Sayt statistikası → "Səhifələrin istifadəsi" (utils/pageUsage.js) yeni səhifəni "az baxılır" saymasın deyə.
// Tarix = src/seo/routes.js-ə "key: '<açar>'" sətrinin İLK düşdüyü commit günü. Siyahıda olmayan (sonradan
// əlavə olunmuş) səhifə "qiymətləndirmək tezdir" sayılır — skripti yenidən işlətmək kifayətdir.
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { PAGES } from '../src/seo/routes.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const lines = PAGES.map(({ key }) => {
  const out = execFileSync('git', ['log', '--reverse', '--format=%ad', '--date=short', `-Skey: '${key}'`, '--', 'src/seo/routes.js'], { cwd: ROOT }).toString()
  const day = out.split('\n')[0].trim()
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? `  ${key}: '${day}',` : null
}).filter(Boolean)
fs.writeFileSync(path.join(ROOT, 'src/data/pageDates.js'),
  `// AVTOMATİK — scripts/gen-page-dates.mjs (git tarixçəsi). Əl ilə redaktə etmə.\n// Səhifə açarı → routes.js-ə düşdüyü gün. Yalnız admin statistikası oxuyur (utils/pageUsage.js).\nexport const PAGE_DATES = {\n${lines.join('\n')}\n}\n`)
console.log(`pageDates.js: ${lines.length} / ${PAGES.length}`)
