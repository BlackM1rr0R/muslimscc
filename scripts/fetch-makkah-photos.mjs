#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// /makkah-then-now — 1889-cu il fotosu (2012-ci il gecə fotosu saytda var: fetch-place-images.mjs). Bir dəfəlik: node scripts/fetch-makkah-photos.mjs
// Wikimedia Commons-dan çəkir, lisenziyanı API ilə yoxlayır (yalnız Public domain / CC0 / CC BY / CC BY-SA), kəsir,
// public/images/places/makkah-1889-{800,1600}.webp yazır (≤ 150 KB) və
// src/components/makkahthennow/mtnCredits.gen.js yaradır. Sorğular arasında fasilə verir (Commons həddi).
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'public/images/places')
const UA = { 'User-Agent': 'MuslimsCC-images/1.0 (https://muslims.cc)' }
const MAX_BYTES = 150 * 1024
const wait = (ms) => new Promise(r => setTimeout(r, ms))
const strip = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

// crop: 3840 px enli nüsxədə { left, top, width } — nisbət 4:3
const IMAGES = [
  { key: 'makkah-1889', file: 'Bilder aus Mekka - DPLA - 0765d118985ff4d138eb8dc3772175f9 (page 3).jpg', gray: true,
    author: 'al-Sayyid ʻAbd al-Ghaffar (attributed), in C. Snouck Hurgronje, Bilder aus Mekka, 1889, pl. III', year: '1889',
    label: 'Public domain (published 1889; Commons: PD US)',
    page2: 'https://commons.wikimedia.org/wiki/File:Zweite_Ansicht_der_Stadt_Mekka_%C3%BCber_die_nordwestliche_(rechts)_und_die_s%C3%BCdwestliche_Seite_(links)_der_Moschee_hinaus_LCCN2012648181.jpg',
    crop: { left: 110, top: 150, width: 3600 } },
]

async function encode(img, w) {
  let q = 78, width = w
  for (;;) {
    const buf = await img.clone().resize({ width, height: Math.round(width * 0.75), fit: 'cover' }).webp({ quality: q, effort: 6 }).toBuffer()
    if (buf.length <= MAX_BYTES) return buf
    if (q > 46) q -= 6
    else width = Math.round(width * 0.92)
  }
}

const credits = {}
for (const it of IMAGES) {
  const p = new URLSearchParams({ action: 'query', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '3840', titles: `File:${it.file}`, format: 'json' })
  const r = await (await fetch(`https://commons.wikimedia.org/w/api.php?${p}`, { headers: UA })).json()
  const ii = Object.values(r.query.pages)[0].imageinfo?.[0]
  if (!ii) throw new Error(`tapılmadı: ${it.file}`)
  const license = strip(ii.extmetadata.LicenseShortName?.value)
  if (!/^(CC0|Public domain|CC BY(-SA)? [\d.]+)/i.test(license) || /NC|ND/.test(license)) throw new Error(`lisenziya uyğun deyil: ${it.file} — ${license}`)
  await wait(6000)
  const src = Buffer.from(await (await fetch(ii.thumburl || ii.url, { headers: UA })).arrayBuffer())
  const m0 = await sharp(src).metadata()
  const k = m0.width / 3840
  const c = it.crop
  const region = { left: Math.round(c.left * k), top: Math.round(c.top * k), width: Math.round(c.width * k), height: Math.round(c.width * 0.75 * k) }
  let base = sharp(src).extract(region)
  if (it.gray) base = base.grayscale()
  base = sharp(await base.toBuffer())
  const out = { key: it.key, file: `File:${it.file}`, page: ii.descriptionurl, author: it.author, page2: it.page2, year: it.year, license: it.label || license, licenseUrl: ii.extmetadata.LicenseUrl?.value || '', sizes: {} }
  for (const w of [800, 1600]) {
    const buf = await encode(base, w)
    const m = await sharp(buf).metadata()
    fs.writeFileSync(path.join(OUT, `${it.key}-${w}.webp`), buf)
    out.sizes[w] = { w: m.width, h: m.height, kb: Math.round(buf.length / 1024) }
  }
  credits[it.key] = out
  console.log(it.key, license, JSON.stringify(out.sizes))
  await wait(6000)
}
fs.writeFileSync(path.join(ROOT, 'src/components/makkahthennow/mtnCredits.gen.js'),
  `// AVTOMATİK YARADILIB: node scripts/fetch-makkah-photos.mjs (əl ilə dəyişmə). Mənbə: Wikimedia Commons; lisenziya API ilə yoxlanıb.\nexport const MTN_CREDITS = ${JSON.stringify(credits, null, 2)}\n`)
