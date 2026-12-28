#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// Animasiyalı siyər filmi (YouTube Short 1080×1920 və ya video 1920×1080)
//   node scripts/film/render.mjs --out badr.mp4 [--id badr] [--lang en] [--wide] [--work <qovluq>] [--ffmpeg <yol>] [--stills 2,10,…] [--remux]
// Mətn: ayə — seo-data/quran (Uthmani) + Saheeh International, izah — Ibn Kathir (nəşrdən sözbəsöz, hər dəfə yoxlanır).
// YENİ DİNİ MƏTN YAZILMIR. Canlı varlıq təsviri və musiqi yoxdur: yalnız ayənin tilavəti + təfsirin diktor səsi (voice.mjs).
// Relyef: AWS Terrain Tiles (Mapzen; SRTM və b.) — mənbə son kadrda yazılır.
// ═══════════════════════════════════════════════════════
/* global window */
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { SEERAH_FILMS, fromQueue, rfetch, sidecar } from './films.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..')
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : (process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] == null ? true : process.argv[i + 1]) }
const lang = arg('lang', 'en'), wide = arg('wide', false), ff = arg('ffmpeg', process.env.FFMPEG_PATH || 'ffmpeg'), work = path.resolve(arg('work', 'film-work')), out = path.resolve(arg('out', 'film.mp4')), FPS = 30
fs.mkdirSync(path.join(work, 'tiles'), { recursive: true })
const get = async (u, f) => { if (fs.existsSync(f)) return; const r = await rfetch(u); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())) }

// --id: tanınan film (badr, sharh) VƏ YA günlük növbə id-si (server/film-queue.js → q94-5, …)
const _id = arg('id', 'badr')
const film = await (SEERAH_FILMS[_id] || ((l) => fromQueue(_id, l)))(lang)
if (arg('theme') && film.theme) film.theme = arg('theme') // önizləmə üçün mövzunu dəyişdir (yalnız universal ayə filmi)
// Relyef yalnız xəritəli filmdə (Badr); universal ayə filmində film.dem yoxdur
if (film.dem) for (const d of [film.dem]) await Promise.all(Array.from({ length: d.nx * d.ny }, (_, i) => { const n = [d.z, d.x0 + i % d.nx, d.y0 + ((i / d.nx) | 0)]; return get(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${n.join('/')}.png`, path.join(work, 'tiles', `${n.join('-')}.png`)) }))
const mp3 = path.join(work, `qdc-${film.verse.s}-${film.verse.a}.mp3`) // söz vaxtları məhz bu fayla aiddir
if (film.verse.audioParts && !arg('stills')) {
  // Çox ayəli tilavət: hər ayəni öz `at` anına yerləşdir (adelay) və birləşdir (amix) — söz vaxtları ilə üst-üstə düşsün
  const parts = []
  for (const p of film.verse.audioParts) { const f = path.join(work, path.basename(new URL(p.url).pathname)); await get(p.url, f); parts.push({ f, at: p.at }) }
  const inputs = parts.flatMap((p) => ['-i', p.f])
  const fc = parts.map((p, i) => `[${i}:a]aresample=48000,adelay=${Math.round(p.at * 1000)}:all=1[a${i}]`).join(';') + ';' + parts.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${parts.length}:duration=longest:normalize=0[a]`
  await new Promise((res, rej) => { const p = spawn(ff, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', fc, '-map', '[a]', '-c:a', 'libmp3lame', '-q:a', '2', mp3], { stdio: ['ignore', 'inherit', 'inherit'] }); p.once('close', (c) => c ? rej(new Error('ffmpeg tilavət birləşdirmə ' + c)) : res()) })
} else {
  await get(film.verse.audio, mp3)
}
if (film.verify) {
  // Universal film: hər ayənin tərcüməsi və təfsir cümlələri nəşrlə eynilə (uyğunsuzluqda throw)
  for (const v of film.verify) {
    if (v.type === 'translation') { const pub = (await (await rfetch(v.url)).json()).data.text; if (pub !== v.expect) throw new Error(`tərcümə nəşrlə eyni deyil: ${v.url}\n  gözlənilən: ${v.expect}\n  gələn:      ${pub}`) }
    if (v.type === 'tafsir') { const taf = (await (await rfetch(v.api)).json()).tafsir.text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); for (const l of v.lines) if (!taf.includes(l)) throw new Error(`təfsir nəşrlə eyni deyil: ${l}`) }
  }
} else {
  const pub = (await (await rfetch(`https://api.alquran.cloud/v1/ayah/${film.verse.s}:${film.verse.a}/${film.verse.edition}`)).json()).data.text
  if (pub !== film.verse.tr) throw new Error(`tərcümə nəşrlə eyni deyil: ${pub}`)
  // Təfsir cümlələri nəşrdə eynilə olmalıdır
  const taf = (await (await rfetch(film.tafsir.api)).json()).tafsir.text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  for (const l of film.tafsir.lines) if (!taf.includes(l)) throw new Error(`təfsir nəşrlə eyni deyil: ${l}`)
}
const voice = path.join(HERE, 'voice', `${arg('id', 'badr')}-${lang}.mp3`)
film.plan()
// Paylaşım yan-faylı (sidecar): mətn YUXARIDA nəşrlə yoxlandıqdan sonra, yalnız təsdiqlənmiş mətnlərlə qurulur.
// --day verilirsə sidecar-a yazılır (server fayl adından da gün bilir; bu çarpaz yoxlamadır).
if (arg('sidecar')) {
  const day = arg('day'); const d = typeof day === 'string' ? day : null
  fs.writeFileSync(path.resolve(String(arg('sidecar'))), JSON.stringify(sidecar(film, String(arg('id', 'badr')), d), null, 1) + '\n')
}
Object.assign(film, wide ? { W: 1920, H: 1080 } : { W: 1080, H: 1920 })

// Səhnə faylı filmə görə dəyişir: Badr → film.js, universal ayə → ayah-scene.js (film.scene)
const files = { '/': 'film.html', '/film.js': film.scene || 'film.js' }, type = { '.js': 'text/javascript', '.png': 'image/png', '.html': 'text/html' }
// node_modules worktree-də olmaya bilər: yuxarı qovluqlarda three/-i axtar (Badr də daxil hər film üçün)
const nmRoot = (() => { let d = ROOT; for (let i = 0; i < 6; i++) { if (fs.existsSync(path.join(d, 'node_modules', 'three'))) return d; const up = path.dirname(d); if (up === d) break; d = up } return ROOT })()
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0]
  if (u === '/film.json') return r.end(JSON.stringify(film))
  const f = files[u] ? path.join(HERE, files[u]) : u.startsWith('/three/') ? path.join(nmRoot, 'node_modules', u) : u.startsWith('/fonts/') ? path.join(ROOT, 'server', u) : path.join(work, u)
  fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); r.end(b) })
}).listen(0, '127.0.0.1')
await new Promise((r) => srv.once('listening', r))
const browser = await chromium.launch({ args: process.platform === 'win32' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const open = async () => { const p = await browser.newPage(); p.on('pageerror', (e) => console.error('səhifə:', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.error('səhifə:', m.text()) }); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.ready, null, { timeout: 90000 }); return p }
const shot = async (p, t) => Buffer.from((await p.evaluate((x) => window.draw(x), t)).split(',')[1], 'base64')

if (arg('stills')) {
  const p = await open(); console.log(film.time)
  for (const t of String(arg('stills')).split(',')) { const s = Date.now(); fs.writeFileSync(path.join(work, `still-${wide ? 'w-' : ''}${t}.jpg`), await shot(p, +t)); console.log(t, Date.now() - s, 'ms') }
  await browser.close(); srv.close(); process.exit()
}
const remux = arg('remux', false) // yalnız səsi təzələ: hazır videonun şəkli olduğu kimi qalır
const total = remux ? 0 : Math.round(film.time.total * FPS), N = +arg('pages', 3), pages = await Promise.all(Array.from({ length: remux ? 0 : N }, open)), T = film.time
const tmp = `${out}.part.mp4`
const enc = spawn(ff, ['-y', '-loglevel', 'error', ...(remux ? ['-i', out] : ['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0']), '-i', mp3,
  // yalnız tilavət və diktor: fon səsi, musiqi, effekt yoxdur
  '-i', voice, '-filter_complex', `[1:a]aresample=48000,adelay=${Math.round(T.audio * 1000)}:all=1,volume=1.25,aformat=channel_layouts=mono[r];[2:a]aresample=48000,adelay=${Math.round(T.voice * 1000)}:all=1,aformat=channel_layouts=mono[n];[r][n]amix=inputs=2:duration=longest:normalize=0,apad=whole_dur=${T.total},alimiter=limit=0.95,pan=stereo|c0=c0|c1=c0[a]`,
  '-map', '0:v', '-map', '[a]', ...(remux ? ['-c:v', 'copy'] : ['-c:v', 'libx264', '-preset', 'medium', '-crf', String(arg('crf', '19')), '-pix_fmt', 'yuv420p']), '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', String(T.total), tmp], { stdio: ['pipe', 'inherit', 'inherit'] })
const ended = new Promise((r) => enc.once('close', r)), t0 = Date.now()
for (let f = 0; f < total; f += N) {
  const bufs = await Promise.all(pages.map((p, i) => (f + i < total ? shot(p, (f + i) / FPS) : null)))
  for (const b of bufs) if (b && !enc.stdin.write(b)) await new Promise((r) => enc.stdin.once('drain', r))
}
enc.stdin.end(); const code = await ended; await browser.close(); srv.close()
if (code) { console.error('ffmpeg', code); process.exit(1) }
fs.renameSync(tmp, out)
console.log(`✓ ${out} — ${film.time.total.toFixed(1)} s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, çəkiliş ${((Date.now() - t0) / 1000).toFixed(0)} s`)
process.exit()
