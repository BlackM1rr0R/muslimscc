#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// U+FFFD ("əvəzedici simvol") yoxlaması — UTF-8 pozulmasının izi (yarımçıq kəsilmiş çoxbaytlı simvol,
// səhv kodlaşdırma ilə oxunub-yazılmış fayl). Mətn fayllarında YENİ U+FFFD çıxanda yıxılır.
//
// İstisnalar (KNOWN) — mənbədən OLDUĞU KİMİ gələn pozulmalar. 2026-12-20 yoxlanıb: fawazahmed0/hadith-api-nin
// özündə (ara-muslim 1522 və ara-bukhari 834, həm hərəkəli, həm hərəkəsiz nəşrdə) eyni yerdə iki U+FFFD var — ərəb mətni
// siyasətinə görə (verbatim, heç vaxt təxmin yox) burada düzəldilmir; doğru mətn yoxlanmış ikinci mənbədən
// (content) alınanda istisna silinməlidir. th.json — köhnəlmiş (kodda olmayan) açar, i18n-də silinəcək.
//
//   node scripts/check-replacement-chars.mjs           — yoxla (npm run check)
//   node scripts/check-replacement-chars.mjs --list    — bütün tapıntıları (istisnalar daxil) göstər
// ═══════════════════════════════════════════════════════
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DIRS = ['src', 'server', 'scripts', 'public', 'tests', 'infra', 'docs', '.github']
const FILES = ['index.html', 'package.json', 'vite.config.js']
const TEXT = new Set(['.js', '.jsx', '.mjs', '.cjs', '.json', '.css', '.html', '.md', '.txt', '.xml', '.yml', '.yaml', '.conf', '.svg', '.webmanifest', '.sh', '.sql'])
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', 'test-results', 'playwright-report', '.vite'])
// fayl → bu faylda gözlənilən U+FFFD sayı (artıq — yeni pozulma)
export const KNOWN = {
  'src/data/hadiths.js': 4, // id 529 (Muslim 667) "بِه" + 2×U+FFFD + "نَّ", id 1429 (Bukhari 834) 2×U+FFFD + "َلاَ" — hadith-api-də də belədir
  'public/data/hadith-full/529.json': 2,
  'public/data/hadith-full/1429.json': 2,
  'src/i18n/th.json': 4, // köhnəlmiş açar "بارك الله في" + 2×U+FFFD (kodda "بارك الله فيك") və onun dəyəri
}

function* walk(dir) {
  let ents
  try { ents = readdirSync(dir, { withFileTypes: true }) } catch { return }
  for (const e of ents) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) yield* walk(join(dir, e.name)) }
    else if (TEXT.has(extname(e.name).toLowerCase())) yield join(dir, e.name)
  }
}

/** Mətndə U+FFFD-lərin yerləri: [{ at, ctx }] */
export function findReplacementChars(text) {
  const out = []
  for (let i = text.indexOf('\uFFFD'); i >= 0; i = text.indexOf('\uFFFD', i + 1)) {
    out.push({ at: i, ctx: text.slice(Math.max(0, i - 30), i + 15).replace(/\s+/g, ' ') })
  }
  return out
}

export function scan(root = ROOT) {
  const hits = {}
  const files = [...DIRS.flatMap((d) => [...walk(join(root, d))]), ...FILES.map((f) => join(root, f))]
  for (const f of files) {
    let buf
    try { buf = readFileSync(f) } catch { continue }
    // tez süzgəc: UTF-8-də U+FFFD = EF BF BD
    if (buf.indexOf(Buffer.from([0xef, 0xbf, 0xbd])) < 0) continue
    const found = findReplacementChars(buf.toString('utf8'))
    if (found.length) hits[relative(root, f).split(sep).join('/')] = found
  }
  return hits
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) {
  const list = process.argv.includes('--list')
  const hits = scan()
  let bad = 0
  for (const [file, found] of Object.entries(hits)) {
    const known = KNOWN[file] || 0
    const fresh = found.length > known
    if (fresh) bad++
    if (fresh || list) {
      console.log(`${fresh ? '✗' : '·'} ${file}: ${found.length} U+FFFD${known ? ` (gözlənilən ${known})` : ''}`)
      for (const h of found.slice(0, 5)) console.log(`    @${h.at}: …${h.ctx}…`)
    }
  }
  for (const [file, n] of Object.entries(KNOWN)) {
    if (!hits[file]) console.log(`ℹ ${file}: gözlənilən ${n} U+FFFD artıq yoxdur — KNOWN-dan silin`)
  }
  if (bad) {
    console.error(`\nU+FFFD: ${bad} faylda yeni pozulmuş simvol. Faylı UTF-8 kimi yenidən yazın (mənbədən), təxmin etməyin.`)
    process.exit(1)
  }
  console.log(`✓ U+FFFD yoxlaması: yeni pozulma yoxdur (${Object.keys(hits).length} faylda yalnız məlum istisnalar)`)
}
