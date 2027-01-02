#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// Günlük uzun filmin YouTube kadr şəkli (thumbnail): 1280×720 JPEG, ≤ 2 MB.
//   node scripts/film/thumb.mjs --video <film.mp4> --meta <yan-fayl.json> --out <şəkil.jpg> [--ffmpeg ffmpeg] [--at 0.55]
//   [--clean] — kadrda yazı yoxdur (render.mjs --cover): bulanıqlıqsız, daha işıqlı fon
//   [--frame <hazır kadr.jpg>] — video əvəzinə hazır kadr (yerli önizləmə)
// Kadr filmin özündəndir (~55% — hekayədə hərəkət anı; xəritə / mənzərə, canlı varlıq yoxdur). Üstünə thumb.html şablonu:
// sol tərəfdə tünd keçid, yan-fayldakı başlıq (" — Quran s:a" hissəsi kiçik ikinci sətrə), pirinc / perqament vurğu,
// kiçik "muslims.cc" nişanı. YENİ / AI dini mətn YOXDUR, klikbeyt yoxdur — yalnız yan-faylın başlığı və istinadı.
// ═══════════════════════════════════════════════════════
/* global window */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..')
const require = createRequire(import.meta.url)
const { SURAHS } = require(path.join(ROOT, 'server/quran-names.js')), NAMES = require(path.join(ROOT, 'seo-data/quran/meta.json'))
const MAX_BYTES = 2 * 1024 * 1024, W = 1280, H = 720

/** Yan-fayl meta → şablon mətni { kicker, title, sub }. Sırf funksiya (test olunur). */
export function thumbText(meta) {
  const raw = String(meta.title || '').replace(/\s+/g, ' ').trim()
  const i = raw.lastIndexOf(' — ')
  const tail = i > 0 ? raw.slice(i + 3) : ''
  const title = i > 0 && /^Quran \d{1,3}:\d{1,3}(?:-\d{1,3})?$/.test(tail) ? raw.slice(0, i) : raw
  const refs = (meta.items || []).map((it) => it.ref).filter(Boolean)
  const sub = title !== raw ? tail : refs.length ? `Quran ${refs.slice(0, 4).join(' · ')}${refs.length > 4 ? ' · …' : ''}` : ''
  if (meta.type === 'surah') {
    const s = Number(String((meta.items || [])[0]?.ref || '').split(':')[0])
    return { kicker: '', title: `Surah ${SURAHS[s - 1]}`, sub: 'Full recitation · English translation', arabic: NAMES[s - 1].name, surah: true }
  }
  return { kicker: meta.type === 'collection' ? 'Quran Themes' : 'Seerah & Islamic History', title, sub }
}
export const isJpeg = (b) => Buffer.isBuffer(b) && b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff

async function main() {
  const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 || process.argv[i + 1] == null ? d : process.argv[i + 1] }
  const ff = arg('ffmpeg', process.env.FFMPEG_PATH || 'ffmpeg'), out = path.resolve(arg('out', 'thumb.jpg')), at = Math.min(0.95, Math.max(0.05, Number(arg('at', 0.55)) || 0.55))
  const metaRaw = fs.readFileSync(path.resolve(arg('meta', 'meta.json')), 'utf8')
  const meta = require(path.join(ROOT, 'server/films.js')).parseLongMeta(metaRaw)
  if (!meta) throw new Error('yan-fayl yararsızdır')
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mcc-thumb-')), frame = path.join(tmp, 'frame.jpg')
  try {
    if (arg('frame')) fs.copyFileSync(path.resolve(arg('frame')), frame)
    else {
      const video = path.resolve(arg('video', 'film.mp4'))
      const t = (meta.durationS * at).toFixed(2)
      const r = spawnSync(ff, ['-y', '-loglevel', 'error', '-ss', t, '-i', video, '-frames:v', '1', '-vf', `scale=${W}:${H}:flags=lanczos`, '-q:v', '2', frame], { stdio: 'inherit' })
      if (r.status || !fs.existsSync(frame)) throw new Error('kadr çıxarılmadı')
    }
    const data = JSON.stringify({ ...thumbText(meta), clean: process.argv.includes('--clean') })
    const files = { '/': [path.join(HERE, 'thumb.html'), 'text/html'], '/frame.jpg': [frame, 'image/jpeg'],
      '/fonts/QH.ttf': [path.join(HERE, 'fonts/UthmanicHafs.ttf'), 'font/ttf'], '/fonts/ME.ttf': [path.join(HERE, 'fonts/Montserrat-ExtraBold.ttf'), 'font/ttf'] }
    const srv = http.createServer((q, res) => {
      const u = q.url.split('?')[0]
      if (u === '/data.json') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(data) }
      const m = /^\/fonts\/(Amiri-Bold|MccInter-SemiBold)\.ttf$/.exec(u)
      const [f, type] = files[u] || (m ? [path.join(ROOT, 'server/fonts', `${m[1]}.ttf`), 'font/ttf'] : [])
      if (!f) { res.writeHead(404); return res.end() }
      fs.readFile(f, (e, b) => { res.writeHead(e ? 404 : 200, { 'content-type': type }); res.end(b) })
    }).listen(0, '127.0.0.1')
    await new Promise((r) => srv.once('listening', r))
    const { chromium } = await import('@playwright/test')
    const browser = await chromium.launch()
    try {
      const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
      page.on('pageerror', (e) => console.error('şablon:', e.message))
      await page.goto(`http://127.0.0.1:${srv.address().port}/`)
      await page.waitForFunction(() => window.ready === true, null, { timeout: 30000 })
      let buf = null
      for (const quality of [90, 82, 72, 60]) { buf = await page.screenshot({ type: 'jpeg', quality }); if (buf.length <= MAX_BYTES) break }
      if (!isJpeg(buf) || buf.length > MAX_BYTES || buf.length < 1024) throw new Error(`şəkil yararsızdır (${buf && buf.length} bayt)`)
      fs.writeFileSync(`${out}.part`, buf); fs.renameSync(`${out}.part`, out)
      console.log(`✓ ${out} — ${W}×${H}, ${(buf.length / 1024).toFixed(0)} KB`)
    } finally { await browser.close(); srv.close() }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e && e.message); process.exit(1) })
}
