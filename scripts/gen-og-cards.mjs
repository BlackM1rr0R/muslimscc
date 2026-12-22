// ═══════════════════════════════════════════════════════
// Hər hədis (/hadith/<id>, 672) və hər surə (/quran/<n>, 114) üçün paylaşma kartı (og:image), 2026-12-22.
//   public/og/c/h<id>.jpg · public/og/c/s<n>.jpg — 1200×630 JPEG, dildən asılı deyil (bütün dillər eyni kartı göstərir).
//   Məzmun: scripts/og-card-content.mjs (ərəb mətni hərfi-hərfinə, istinad, "Muslims.cc"); fon — saytın zümrüd/qum
//   palitrası və xatəm (8 guşəli ulduz) naxışı (server/instagramCard.js ilə eyni ornament).
//
// RENDER: sharp (libvips + pango/HarfBuzz — ərəb hərflərinin birləşməsi və hərəkələr düzgün) + repodakı OFL şriftlər
//   (server/fonts: Amiri Quran — ayə, Amiri — hədis, MccInter — latın). Yeni asılılıq YOXDUR (sharp devDependency-dir).
//   Mətn sığmırsa: əvvəl şrift kiçilir (56 → 40 px), sonra SÖZ SƏRHƏDİNDƏ kəsilib "…" qoyulur (söz / hərf dəyişmir).
//   Şriftdə olmayan simvol və ya yetim hərəkə (instagramCard.arabicIssues) — kart çəkilmir, səhifə ümumi kartda qalır.
//
// KEŞ: scripts/og-cards.manifest.json — fayl → məzmun həşi. Yalnız həşi dəyişən / faylı olmayan kart yenidən çəkilir.
//   Kartlar repoya commit olunur (CI-da çəkilmir): CI-ın hər build-də ~786 kart çəkməsi lazım deyil, CI runner-də
//   şrift / pango fərqi kartı dəyişə bilməz, prerender isə yalnız həşi uyğun gələn kartı göstərir (köhnəlmiş kart —
//   dəyişmiş mətnlə — heç vaxt paylaşılmır; ümumi karta düşür).
//
//   node scripts/gen-og-cards.mjs              — dəyişənləri çək
//   node scripts/gen-og-cards.mjs --all        — hamısını yenidən
//   node scripts/gen-og-cards.mjs --only h1,s2 — yalnız bunlar (yoxlama üçün)
//   node scripts/gen-og-cards.mjs --check      — çəkmə; köhnəlmiş / əskik kartları say (exit 1)
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import * as detailData from '../src/seo/detailData.js'
import { HADITH_IDS } from '../src/seo/hadithIds.js'
import {
  hadithCardContent, surahCardContent, joinSegments, cardFile, cardHash, readCardManifest, OG_CARD_MANIFEST, OG_CARD_VERSION,
} from './og-card-content.mjs'

const require = createRequire(import.meta.url)
const IG = require('../server/instagramCard.js')
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'public', 'og')
const FONT_DIR = path.join(ROOT, 'server', 'fonts')

export const W = 1200, H = 630
// Saytın palitrası (instagramCard THEMES.day / scripts/gen-og-pages.py ilə eyni)
const C = { bg1: '#146a53', bg2: '#0a3a2e', gold: '#e6cc95', goldDeep: '#d8b46a', cream: '#f8f3e6', ar: '#f6e7c3' }
// Mətn sahəsi: başlıq zolağından aşağı, ayırıcıdan yuxarı
const BOX = { x: 100, w: W - 200, top: 140, bottom: 440 }
const SIZES = [60, 56, 52, 48]
// q68 mozjpeg (proqressiv, trellis): ~45 KB/kart; q80 ~60 KB, WebP ~37 KB (WebP og:image-i hər klient açmır — JPEG)
const JPEG = { quality: 68, mozjpeg: true, chromaSubsampling: '4:2:0' }

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

let sharpLib = null
const sharp = () => (sharpLib ||= IG.loadSharp())

/** Pango mətn qatı (şəffaf PNG). markup — hazır <span>…</span> (esc olunmuş). */
async function layer({ markup, family, file, size, width, align = 'centre', spacing = 0 }) {
  const { data, info } = await sharp()({
    text: {
      text: markup, font: `${family} ${size}`, fontfile: path.join(FONT_DIR, file),
      width, align, rgba: true, wrap: 'word', dpi: 72, ...(spacing ? { spacing } : {}),
    },
  }).png().toBuffer({ resolveWithObject: true })
  return { data, w: info.width, h: info.height }
}
const arLayer = (text, font, size, color = C.ar, width = BOX.w) => layer({
  markup: `<span foreground="${color}" lang="ar">${esc(text)}</span>`,
  family: IG.FONT[font].family, file: IG.FONT[font].file, size, width, spacing: Math.round(size * 0.12),
})

/** Söz sərhədində kəsmə: ilk k söz + "…" (sondakı durğu işarəsi atılır). */
export function cutWords(words, k) {
  const head = words.slice(0, k).join(' ').replace(/[\s،؛,:.\-–—]+$/u, '')
  return `${head}…`
}

/**
 * Mətni sahəyə sığdır: ən böyük ölçü; ən kiçikdə də sığmırsa — söz sərhədində kəsilir (ikili axtarış).
 * candidates — azalan sıra ilə tam variantlar (surə: k ayə; hədis: tək mətn); sonuncu kəsilə bilər.
 * → { layer, text, size, k (namizədin indeksi), cut }
 */
async function fitText(candidates, font) {
  const maxH = BOX.bottom - BOX.top
  const fits = (l) => l.h <= maxH && l.w <= BOX.w + 2
  for (let ci = 0; ci < candidates.length; ci++) {
    for (const size of SIZES) {
      const l = await arLayer(candidates[ci], font, size)
      if (fits(l)) return { layer: l, text: candidates[ci], size, k: ci, cut: false }
    }
  }
  // Heç biri tam sığmır — sonuncu namizədi ən kiçik ölçüdə söz-söz kəs
  const size = SIZES[SIZES.length - 1]
  const words = candidates[candidates.length - 1].split(' ')
  let lo = 1, hi = words.length - 1, best = null
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const text = cutWords(words, mid)
    const l = await arLayer(text, font, size)
    if (fits(l)) { best = { layer: l, text, size, k: candidates.length - 1, cut: true }; lo = mid + 1 } else hi = mid - 1
  }
  return best
}

// ── Fon: qradiyent, xatəm naxışı, ikiqat çərçivə, künc ulduzları, ayırıcı ──
function background(sepY) {
  const k = IG._khatam
  // Böyük xana (168 px): xətt az — JPEG ölçüsü kiçik (120 px xana kartı ~+9 KB edirdi)
  const P = 168
  const pat = k(P / 2, P / 2, 48, { stroke: C.gold, width: 1.4, opacity: 0.09 }) +
    [[0, 0], [P, 0], [0, P], [P, P]].map(([x, y]) => k(x, y, 22, { stroke: C.gold, width: 1.2, opacity: 0.07 })).join('')
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <linearGradient id="g" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="${C.bg1}"/><stop offset="1" stop-color="${C.bg2}"/></linearGradient>
  <radialGradient id="glow" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="${C.gold}" stop-opacity="0.12"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></radialGradient>
  <pattern id="p" width="${P}" height="${P}" x="${(W / 2) % P - P / 2}" y="0" patternUnits="userSpaceOnUse">${pat}</pattern>
</defs>
<rect width="${W}" height="${H}" fill="url(#g)"/>
<rect width="${W}" height="${H}" fill="url(#p)"/>
<rect width="${W}" height="${H}" fill="url(#glow)"/>
<rect x="24" y="24" width="${W - 48}" height="${H - 48}" rx="22" fill="none" stroke="${C.gold}" stroke-opacity="0.5" stroke-width="2"/>
<rect x="36" y="36" width="${W - 72}" height="${H - 72}" rx="16" fill="none" stroke="${C.gold}" stroke-opacity="0.18" stroke-width="1"/>
${[[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]].map(([x, y]) => k(x, y, 9, { stroke: C.gold, width: 1.5, opacity: 0.75, fill: C.bg2 })).join('')}
<line x1="${W / 2 - 220}" y1="${sepY}" x2="${W / 2 - 26}" y2="${sepY}" stroke="${C.gold}" stroke-opacity="0.55" stroke-width="1.6"/>
<line x1="${W / 2 + 26}" y1="${sepY}" x2="${W / 2 + 220}" y2="${sepY}" stroke="${C.gold}" stroke-opacity="0.55" stroke-width="1.6"/>
${k(W / 2, sepY, 12, { stroke: C.gold, width: 1.8, opacity: 0.9, dot: 3, dotColor: C.gold })}
</svg>`)
}

let staticLayers = null
async function chrome() {
  if (staticLayers) return staticLayers
  const word = await layer({
    markup: `<span foreground="${C.cream}">Muslims</span><span foreground="${C.goldDeep}">.cc</span>`,
    family: IG.FONT.uiSemi.family, file: IG.FONT.uiSemi.file, size: 30, width: 400, align: 'left',
  })
  const labels = {}
  for (const t of ['الحديث النبوي', 'القرآن الكريم']) labels[t] = await arLayer(t, 'ar', 30, C.gold, 400)
  staticLayers = { word, labels, bg: await sharp()(background(476)).png().toBuffer() }
  return staticLayers
}

/** Kartın məzmunu → JPEG Buffer | null (çəkilə bilmir). png: itkisiz PNG (yalnız ölçmə / testlər). */
export async function renderOgCard(content, { png = false } = {}) {
  const font = content.kind === 'quran' ? 'quran' : 'ar'
  if (IG.arabicIssues(content.ar, font).length) return null
  let candidates, refEn = content.refEn
  if (content.kind === 'quran') {
    // k ayə (k = hamısı … 1); kəsilə bilən sonuncu — 1-ci ayə (işarəsiz, "…" ilə)
    // displayArabic hər ayəyə ayrıca: birləşmiş mətnə tətbiq olunsa ﴿n﴾ qarşısındakı NBSP adi boşluğa çevrilir və
    // işarə yeni sətrə tək düşür
    const segs = content.segments.map((s) => ({ a: s.a, text: IG.displayArabic(s.text) }))
    const n = segs.length
    candidates = [...Array.from({ length: n }, (_, i) => joinSegments(segs, n - i)), segs[0].text]
  } else candidates = [IG.displayArabic(content.ar)]
  const fit = await fitText(candidates, font)
  if (!fit) return null
  if (content.kind === 'quran') {
    const n = content.segments.length
    const shown = fit.k < n ? n - fit.k : 1
    const s = content.segments
    refEn = refEn.replace(/·.*$/, `· ${content.param}:${s[0].a}${shown > 1 ? `–${s[shown - 1].a}` : ''}`)
  }
  const { word, labels, bg } = await chrome()
  const label = labels[content.label]
  const refA = await arLayer(content.refAr, 'arBold', 34, C.gold, 520)
  const refL = await layer({
    markup: `<span foreground="${C.gold}">${esc(refEn)}</span>`,
    family: IG.FONT.uiSemi.family, file: IG.FONT.uiSemi.file, size: 26, width: 520,
  })
  // İstinad sətri: [latın] ✦ [ərəb], mərkəzdə
  const GAP = 44
  const rowW = refL.w + GAP + refA.w
  const rowY = 518
  const rowX = Math.round((W - rowW) / 2)
  const dot = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20">${IG._khatam(10, 10, 7, { stroke: C.gold, width: 1.4, opacity: 0.85 })}</svg>`)
  const textY = BOX.top + Math.max(0, Math.round((BOX.bottom - BOX.top - fit.layer.h) / 2))
  return sharp()(bg).composite([
    { input: word.data, top: 58, left: 70 },
    { input: label.data, top: 52, left: W - 70 - label.w },
    { input: fit.layer.data, top: textY, left: Math.round((W - fit.layer.w) / 2) },
    { input: refL.data, top: rowY + Math.round((refA.h - refL.h) / 2) + 2, left: rowX },
    { input: dot, top: rowY + Math.round(refA.h / 2) - 10, left: rowX + refL.w + GAP / 2 - 10 },
    { input: refA.data, top: rowY, left: rowX + refL.w + GAP },
  ]).flatten({ background: C.bg2 }).toColourspace('srgb')[png ? 'png' : 'jpeg'](png ? {} : JPEG).toBuffer()
}

/** Bütün kartların məzmunu (hədis: 672, surə: 114). */
export function allCardContents() {
  const out = []
  for (const id of HADITH_IDS) { const c = hadithCardContent(detailData.hadithInfo(id, 'en')); if (c) out.push(c) }
  for (let n = 1; n <= 114; n++) { const c = surahCardContent(n); if (c) out.push(c) }
  return out
}

async function main() {
  const args = process.argv.slice(2)
  const all = args.includes('--all'), check = args.includes('--check')
  const onlyArg = args[args.indexOf('--only') + 1]
  const only = args.includes('--only') && onlyArg ? new Set(onlyArg.split(',')) : null
  const t0 = Date.now()
  const manifest = readCardManifest()
  // skip — çəkilə bilməyən məzmunun həşi (məs. mətndə U+FFFD): məzmun dəyişməyibsə hər dəfə yenidən cəhd edilmir
  if (manifest.v !== OG_CARD_VERSION) { manifest.cards = {}; manifest.skip = {} }
  manifest.skip ||= {}
  manifest.v = OG_CARD_VERSION
  const contents = allCardContents().filter((c) => !only || only.has(`${c.kind === 'hadith' ? 'h' : 's'}${c.param}`))
  const todo = contents.filter((c) => {
    const f = cardFile(c.kind, c.param)
    if (all || only) return true
    if (manifest.skip[f] === cardHash(c)) return false
    return manifest.cards[f] !== cardHash(c) || !fs.existsSync(path.join(OUT, f))
  })
  if (check) {
    console.log(`og kartları: ${contents.length} məzmun, ${todo.length} köhnəlmiş / əskik, ${Object.keys(manifest.skip).length} çəkilə bilmir (ümumi kart)`)
    process.exit(todo.length ? 1 : 0)
  }
  fs.mkdirSync(path.join(OUT, 'c'), { recursive: true })
  let done = 0, skipped = 0, bytes = 0
  const failed = []
  for (const c of todo) {
    const f = cardFile(c.kind, c.param)
    const buf = await renderOgCard(c)
    if (!buf) { failed.push(f); delete manifest.cards[f]; fs.rmSync(path.join(OUT, f), { force: true }); manifest.skip[f] = cardHash(c); skipped++; continue }
    fs.writeFileSync(path.join(OUT, f), buf)
    manifest.cards[f] = cardHash(c)
    delete manifest.skip[f]
    bytes += buf.length
    if (++done % 50 === 0) console.log(`  … ${done}/${todo.length} (${((Date.now() - t0) / 1000).toFixed(0)} san.)`)
  }
  // Artıq məzmunu olmayan kartlar (silinmiş hədis) — fayl və qeyd silinir
  if (!only) {
    const live = new Set(allCardContents().map((c) => cardFile(c.kind, c.param)))
    for (const f of Object.keys(manifest.cards)) if (!live.has(f)) { delete manifest.cards[f]; fs.rmSync(path.join(OUT, f), { force: true }) }
    for (const f of Object.keys(manifest.skip)) if (!live.has(f)) delete manifest.skip[f]
  }
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })))
  fs.writeFileSync(OG_CARD_MANIFEST, JSON.stringify({ v: manifest.v, cards: sorted(manifest.cards), skip: sorted(manifest.skip) }) + '\n')
  let total = 0, files = 0
  for (const f of fs.readdirSync(path.join(OUT, 'c'))) { total += fs.statSync(path.join(OUT, 'c', f)).size; files++ }
  console.log(`✓ og kartları: ${done} çəkildi (${(bytes / 1048576).toFixed(1)} MB), ${skipped} çəkilmədi${failed.length ? ` [${failed.slice(0, 20).join(', ')}]` : ''}; ` +
    `qovluqda ${files} fayl, ${(total / 1048576).toFixed(1)} MB; ${((Date.now() - t0) / 1000).toFixed(1)} san.`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e); process.exit(1) })
}
