#!/usr/bin/env node
// ═══════════════════════════════════════════════════════
// Animasiyalı siyər filmi (YouTube Short 1080×1920 və ya video 1920×1080)
//   node scripts/film/render.mjs --out badr.mp4 [--id badr] [--lang en] [--wide] [--work <qovluq>] [--ffmpeg <yol>] [--stills 2,10,…] [--remux]
// Mətn: src/data/seerah.js (olduğu kimi, yalnız altyazı parçalarına bölünür), ayə: seo-data/quran (Uthmani + nəşr olunmuş
// tərcümə). YENİ DİNİ MƏTN YAZILMIR. Canlı varlıq təsviri və musiqi yoxdur: külək səsi + ayənin tilavəti (ig-reel ilə eyni mənbə).
// Relyef: AWS Terrain Tiles (Mapzen; SRTM və b.) — mənbə son kadrda yazılır.
// ═══════════════════════════════════════════════════════
/* global window */
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { SEERAH_FILMS } from './films.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..')
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : (process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] == null ? true : process.argv[i + 1]) }
const lang = arg('lang', 'en'), wide = arg('wide', false), ff = arg('ffmpeg', process.env.FFMPEG_PATH || 'ffmpeg'), work = path.resolve(arg('work', 'film-work')), out = path.resolve(arg('out', 'film.mp4')), FPS = 30
fs.mkdirSync(path.join(work, 'tiles'), { recursive: true })
const get = async (u, f) => { if (fs.existsSync(f)) return; const r = await fetch(u); if (!r.ok) throw new Error(`${u} ${r.status}`); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())) }

const film = await SEERAH_FILMS[arg('id', 'badr')](lang)
for (const d of [film.dem.wide, film.dem.near]) await Promise.all(Array.from({ length: d.nx * d.ny }, (_, i) => { const n = [d.z, d.x0 + i % d.nx, d.y0 + ((i / d.nx) | 0)]; return get(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${n.join('/')}.png`, path.join(work, 'tiles', `${n.join('-')}.png`)) }))
const mp3 = path.join(work, `qdc-${film.verse.s}-${film.verse.a}.mp3`) // söz vaxtları məhz bu fayla aiddir
await get(film.verse.audio, mp3)
const pub = (await (await fetch(`https://api.alquran.cloud/v1/ayah/${film.verse.s}:${film.verse.a}/${film.verse.edition}`)).json()).data.text
if (pub !== film.verse.tr) throw new Error(`tərcümə nəşrlə eyni deyil: ${pub}`)
film.plan()
Object.assign(film, wide ? { W: 1920, H: 1080 } : { W: 1080, H: 1920 })

const files = { '/': 'film.html', '/film.js': 'film.js' }, type = { '.js': 'text/javascript', '.png': 'image/png', '.html': 'text/html' }
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0]
  if (u === '/film.json') return r.end(JSON.stringify(film))
  const f = files[u] ? path.join(HERE, files[u]) : u.startsWith('/three/') ? path.join(ROOT, 'node_modules', u) : u.startsWith('/fonts/') ? path.join(ROOT, 'server', u) : path.join(work, u)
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
  '-f', 'lavfi', '-t', String(T.total), '-i', 'anoisesrc=r=48000:c=brown:a=0.6:s=11', '-f', 'lavfi', '-t', String(T.total), '-i', 'anoisesrc=r=48000:c=pink:a=0.6:s=5',
  // külək + keçidlərdə hava səsi (yalnız ayə bitəndən sonra) + zərbədə uğultu; musiqi və zərb aləti yoxdur
  '-filter_complex', `[2:a]asplit[w0][b0];[w0]highpass=f=90,lowpass=f=520,volume='if(lt(t,${T.map}),0.16,1.1)':eval=frame[w];[b0]lowpass=f=110,volume='if(lt(t,${T.clash}),0,6*exp(-(t-${T.clash})*1.5))':eval=frame[b];[3:a]bandpass=f=900:w=900,volume='${[T.map, T.plain, T.host2, T.clash, T.crit, T.outro].map((x) => `3.6*exp(-pow((t-${x})/0.22,2))*gt(t,${T.map - 0.2})`).join('+')}':eval=frame[s];[1:a]aresample=48000,adelay=${Math.round(T.audio * 1000)}:all=1,volume=1.25,aformat=channel_layouts=mono[r];[w][b][s][r]amix=inputs=4:duration=first:normalize=0,afade=t=out:st=${T.total - 1}:d=1,alimiter=limit=0.9,pan=stereo|c0=c0|c1=c0[a]`,
  '-map', '0:v', '-map', '[a]', ...(remux ? ['-c:v', 'copy'] : ['-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p']), '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', String(T.total), tmp], { stdio: ['pipe', 'inherit', 'inherit'] })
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
