// ═══════════════════════════════════════════════════════
// Brauzer əlavəsi (Chrome / Edge, Manifest V3) → qovluq + zip
//
//   node scripts/build-extension.mjs            → extension/dist/popup  + muslimscc-extension-<versiya>.zip
//   node scripts/build-extension.mjs --newtab   → extension/dist/newtab + …-newtab-<versiya>.zip (yeni vərəqi də dəyişir)
//   … --out <qovluq>                          → yalnız açıq qovluq, zip-siz (tests/e2e/extension.spec.js)
//
// Sayt build-inə DAXİL DEYİL (vite və prerender bu qovluğu görmür). Vaxt hesabı, şəhərlər, hicri tarix və
// ayələr saytın öz fayllarından yığılır — əlavədə surət saxlanılmır. Uzaqdan kod yüklənmir: hər şey zip-dədir.
// Niyə iki variant: Manifest V3-də yeni vərəq (chrome_url_overrides) manifestdə sabitdir, istifadəçi onu
// ayarla söndürə bilmir. Ona görə susmaya görə variant yeni vərəqə toxunmur. Ətraflı: docs/BROWSER-EXTENSION.md
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { createZip } from './build-wp-plugin.mjs'
import { QUOTES } from '../src/data/quotes.js'
import { TADABBUR_SOURCES } from '../src/data/tadabbur.js'
import { buildDailyPools } from '../src/utils/dailyPools.js'
import { QURAN_WORD } from '../src/utils/sourceNames.js'
import { LANGS, SITE, pathFor } from '../src/seo/routes.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const EXT_DIR = path.join(ROOT, 'extension')
const FONT = path.join(ROOT, 'src/assets/fonts/amiri-arabic-400.woff2')

/** Yol hər dildə eyni olmalıdır (yalnız prefiks fərqlənir) — əlavə '/en' + yol yazır */
function commonPath(key, param) {
  const base = pathFor(key, 'az', param)
  for (const l of LANGS) if (l !== 'az' && pathFor(key, l, param) !== `/${l}${base}`) throw new Error(`${key}: yol ${l} dilində fərqlidir`)
  return base
}

/** Saytdan götürülən məlumat ("virtual:site-data"). Ayə hovuzu və sırası ana səhifədəki ilə eynidir. */
export function siteData() {
  const ayahs = buildDailyPools(QUOTES, []).AYAH_POOL.map(({ ar, text, source }) => {
    const m = /^Quran ((\d+):(\d+)(?:-\d+)?)$/.exec(source)
    if (!m) throw new Error(`ayənin mənbəyi oxunmadı: ${source}`)
    return { ar, t: text, ref: m[1], path: `${commonPath('quran', Number(m[2]))}?a=${m[3]}` }
  })
  return {
    origin: SITE,
    ayahs,
    quranWord: QURAN_WORD,
    translators: Object.fromEntries(TADABBUR_SOURCES.filter((s) => s.edition).map((s) => [s.part, s.name])),
    pages: Object.fromEntries(['prayer', 'quran', 'hadith', 'duas', 'qibla'].map((k) => [k, commonPath(k)])),
  }
}

export function buildManifest({ newtab = false } = {}) {
  const m = JSON.parse(fs.readFileSync(path.join(EXT_DIR, 'manifest.base.json'), 'utf8'))
  if (newtab) {
    m.description = '__MSG_extDescNewtab__'
    m.chrome_url_overrides = { newtab: 'today.html' }
  }
  return m
}

/** Əlavəni outDir-ə yığır (qovluq əvvəlcə təmizlənir) → { dir, files, manifest } */
export async function buildExtension({ outDir, newtab = false }) {
  fs.rmSync(outDir, { recursive: true, force: true })
  fs.mkdirSync(outDir, { recursive: true })
  await build({
    entryPoints: ['boot', 'view', 'options'].map((n) => path.join(EXT_DIR, 'src', `${n}.js`)),
    outdir: outDir,
    bundle: true,
    format: 'iife',
    target: 'chrome102',
    charset: 'utf8',
    minifySyntax: true,      // adlar qalır — mağazanın yoxlayıcısı kodu oxuya bilsin
    legalComments: 'none',
    logLevel: 'warning',
    plugins: [{
      name: 'site-data',
      setup(b) {
        b.onResolve({ filter: /^virtual:site-data$/ }, (a) => ({ path: a.path, namespace: 'site-data' }))
        b.onLoad({ filter: /.*/, namespace: 'site-data' }, () => ({ contents: JSON.stringify(siteData()), loader: 'json' }))
      },
    }],
  })
  const manifest = buildManifest({ newtab })
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
  for (const f of ['popup.html', 'today.html', 'options.html']) fs.copyFileSync(path.join(EXT_DIR, f), path.join(outDir, f))
  fs.copyFileSync(path.join(EXT_DIR, 'src/styles.css'), path.join(outDir, 'styles.css'))
  fs.cpSync(path.join(EXT_DIR, '_locales'), path.join(outDir, '_locales'), { recursive: true })
  fs.mkdirSync(path.join(outDir, 'icons'))
  fs.mkdirSync(path.join(outDir, 'fonts'))
  for (const n of [16, 32, 48]) fs.copyFileSync(path.join(ROOT, `public/favicon-${n}x${n}.png`), path.join(outDir, `icons/icon-${n}.png`))
  fs.copyFileSync(path.join(EXT_DIR, 'icons/icon-128.png'), path.join(outDir, 'icons/icon-128.png'))
  fs.copyFileSync(FONT, path.join(outDir, 'fonts/amiri-arabic-400.woff2'))
  fs.copyFileSync(path.join(EXT_DIR, 'fonts/OFL.txt'), path.join(outDir, 'fonts/OFL.txt'))
  const files = fs.readdirSync(outDir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
    .map((e) => path.relative(outDir, path.join(e.parentPath, e.name)).replaceAll('\\', '/')).sort()
  return { dir: outDir, files, manifest }
}

async function main() {
  const newtab = process.argv.includes('--newtab')
  const outAt = process.argv.indexOf('--out')
  if (outAt > -1) { await buildExtension({ outDir: path.resolve(process.argv[outAt + 1]), newtab }); return }
  const dist = path.join(EXT_DIR, 'dist')
  const { dir, files, manifest } = await buildExtension({ outDir: path.join(dist, newtab ? 'newtab' : 'popup'), newtab })
  const zip = createZip(files.map((name) => ({ name, data: fs.readFileSync(path.join(dir, name)) })))
  const out = path.join(dist, `muslimscc-extension-${newtab ? 'newtab-' : ''}${manifest.version}.zip`)
  fs.writeFileSync(out, zip)
  console.log(`✓ ${path.relative(ROOT, out)} — ${files.length} fayl, ${(zip.length / 1024).toFixed(0)} KB`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
