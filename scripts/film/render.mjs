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
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'
import { SEERAH_FILMS, fromQueue, rfetch, trText, sidecar, longEntry, longFilm, longSidecar, normText, isMapShort, mapShortFilm, SHORT_MAX_SEC, withCues, FILM_META_MAX, LONG_META_MAX, isQuranFilm, isQuranShort, quranFilm, quranSidecar } from './films.mjs'
import { writeAmbience } from './ambience.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..')
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : (process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] == null ? true : process.argv[i + 1]) }
const lang = arg('lang', 'en'), wide = arg('wide', false), ff = arg('ffmpeg', process.env.FFMPEG_PATH || 'ffmpeg'), work = path.resolve(arg('work', 'film-work')), out = path.resolve(arg('out', 'film.mp4')), FPS = 30
fs.mkdirSync(path.join(work, 'tiles'), { recursive: true })
const get = async (u, f) => { if (fs.existsSync(f)) return; const r = await rfetch(u); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())) }

// --id: tanınan film (badr, sharh) VƏ YA günlük növbə id-si (server/film-queue.js → q94-5, …)
// --long: günlük UZUN film (server/longfilm-queue.js; 16:9) — hekayə: map-film.js (+ maps/<id>.js), kolleksiya: collection-film.js
//   Rejimlər (yalnız --long): --print-plan (JSON: müddət, kadr, seqmentlər) · --from-frame A --to-frame B (yalnız video, seqment)
//   · --audio-only (tam səs, m4a) · heç biri — tam film (video + səs).
// --id s-<hekayə>[-b|-c|…]: ŞAQULİ XƏRİTƏ Short (server/shortmap-queue.js; 1080×1920, ≤ 90 s) — uzun filmin mühərriki (səs / seqment / yoxlama), portret kadr.
//   Uzun film rejimləri (--print-plan, --from-frame/--to-frame, --audio-only) burada da işləyir; yan-fayl günlük film formatındadır.
const _id = arg('id', 'badr'), QURAN = isQuranFilm(_id), SHORTMAP = isMapShort(_id) || isQuranShort(_id), LONG = SHORTMAP || QURAN || arg('long', false) === true || arg('long', false) === 'true'
const mapOf = async (id) => { const f = path.join(HERE, 'maps', `${id}.js`); return fs.existsSync(f) ? (await import(pathToFileURL(f).href)).default : null }
const film = QURAN ? await quranFilm(_id, lang) : SHORTMAP ? await mapShortFilm(_id, lang, { map: await mapOf(_id.replace(/^s-/, '').replace(/-[b-z]$/, '')) })
  : LONG ? await longFilm(await longEntry(_id), lang, { map: await mapOf(_id) }) : await (SEERAH_FILMS[_id] || ((l) => fromQueue(_id, l)))(lang)
// Ramazan seriyası: --day Ramazan günüdürsə və film həmin günün seriya filmidirsə "Ramadan · Day N" nişanı (server/ramadanSeries.js)
if (QURAN) { const day = arg('day'), FQ = (await import('../../server/film-queue.js')).default; if (typeof day === 'string') film.series = FQ.seriesDay(day, _id) || undefined } else { const day = arg('day'), RS = (await import('../../server/ramadanSeries.js')).default; if (typeof day === 'string' && RS.idFor(day) === _id) film.series = RS.dayOf(day) }
if (arg('bare') || arg('cover')) film.bare = true // önizləmə: yazısız səhnə
if (arg('theme') && film.theme) film.theme = arg('theme') // önizləmə üçün mövzunu dəyişdir (yalnız universal ayə filmi)
// Relyef yalnız xəritəli filmdə (Badr); universal ayə filmində film.dem yoxdur
if (film.dem) for (const d of [film.dem]) await Promise.all(Array.from({ length: d.nx * d.ny }, (_, i) => { const n = [d.z, d.x0 + i % d.nx, d.y0 + ((i / d.nx) | 0)]; return get(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${n.join('/')}.png`, path.join(work, 'tiles', `${n.join('-')}.png`)) }))
const mp3 = path.join(work, `qdc-${film.verse.s}-${film.verse.a}.mp3`) // söz vaxtları məhz bu fayla aiddir
if (LONG) { /* uzun filmdə səs aşağıda (longAudio) audioEvents-dən qurulur */ } else if (film.verse.audioParts && !arg('stills')) {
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
    if (v.type === 'translation') { const pub = trText(await (await rfetch(v.url)).json()); if (pub !== v.expect) throw new Error(`tərcümə nəşrlə eyni deyil: ${v.url}\n  gözlənilən: ${v.expect}\n  gələn:      ${pub}`) }
    if (v.type === 'tafsir') { const raw = (await (await rfetch(v.api)).json()).tafsir.text, taf = v.norm ? normText(raw) : raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); for (const l of v.lines) if (!taf.includes(l)) throw new Error(`təfsir nəşrlə eyni deyil: ${l}`) }
    // Hədis (yalnız Səhih Buxari / Muslim, ingiliscə — fawazahmed0/hadith-api): hər sətir sözbəsöz parça olmalıdır
    if (v.type === 'hadith') { const pub = normText((await (await rfetch(v.url)).json()).hadiths[0].text); for (const l of v.lines) if (!pub.includes(l)) throw new Error(`hədis nəşrlə eyni deyil: ${l}`) }
  }
} else {
  const pub = (await (await rfetch(`https://api.alquran.cloud/v1/ayah/${film.verse.s}:${film.verse.a}/${film.verse.edition}`)).json()).data.text
  if (pub !== film.verse.tr) throw new Error(`tərcümə nəşrlə eyni deyil: ${pub}`)
  // Təfsir cümlələri nəşrdə eynilə olmalıdır
  const taf = (await (await rfetch(film.tafsir.api)).json()).tafsir.text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  for (const l of film.tafsir.lines) if (!taf.includes(l)) throw new Error(`təfsir nəşrlə eyni deyil: ${l}`)
}
const ambSeed = [..._id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7)
const voice = path.join(HERE, 'voice', `${arg('id', 'badr')}-${lang}.mp3`)
film.plan()
// Instagram Reels ≤ 90 s (server: durationMs > 90e3 → atlanır). Ayə HEÇ VAXT kəsilmir — uzun kəsik render olunmur (çıxış kodu 3; CI xəbərdarlıq yazır).
if (SHORTMAP && film.time.total > SHORT_MAX_SEC && !arg('allow-long')) { console.error(`::warning::${_id}: ${film.time.total.toFixed(1)} s > ${SHORT_MAX_SEC} s — kəsik rotasiyadan çıxarılmalıdır (server/shortmap-queue.js TOO_LONG)`); process.exit(3) }
if (LONG && arg('print-plan')) {
  // Seqment planı (CI matrix job-u < 50 dəq): xəritə (2D) ≤ 8 seqment ~28 s; kolleksiya (3D, CI CPU-da ~2 s/kadr) ≤ 20 seqment ~20 s
  const COL = film.type === 'collection' || QURAN, frames = Math.round(film.time.total * FPS), segSec = +arg('seg-sec', COL ? 20 : 28)
  const per = Math.max(Math.ceil(segSec * FPS), Math.ceil(frames / +arg('max-seg', COL ? 20 : 8))), segments = []
  for (let a = 0, i = 0; a < frames; a += per, i++) segments.push({ i, from: a, to: Math.min(frames, a + per) })
  console.log(JSON.stringify({ id: _id, type: SHORTMAP ? 'shortmap' : film.type, total: film.time.total, frames, segments }))
  process.exit()
}
// Paylaşım yan-faylı (sidecar): mətn YUXARIDA nəşrlə yoxlandıqdan sonra, yalnız təsdiqlənmiş mətnlərlə qurulur.
// --day verilirsə sidecar-a yazılır (server fayl adından da gün bilir; bu çarpaz yoxlamadır).
if (arg('sidecar')) {
  const day = arg('day'); const d = typeof day === 'string' ? day : null
  // cues — YouTube altyazısı (ekrandakı sətirlər + vaxt); kompakt JSON, ci-gate ölçü həddinə sığmırsa cues-suz
  if (QURAN) { fs.writeFileSync(path.resolve(String(arg('sidecar'))), JSON.stringify(quranSidecar(film, _id, d)) + '\n') } else {
  const isLongSide = LONG && !SHORTMAP
  const side = withCues((isLongSide ? longSidecar : sidecar)(film, String(arg('id', 'badr')), d), film, isLongSide ? LONG_META_MAX : FILM_META_MAX)
  fs.writeFileSync(path.resolve(String(arg('sidecar'))), JSON.stringify(side) + '\n')
  }
}
Object.assign(film, SHORTMAP ? { W: 1080, H: 1920 } : wide || LONG ? { W: 1920, H: 1080 } : { W: 1080, H: 1920 })

// ── Uzun filmin səsi: tilavət hissələri (mütləq anlarda) + diktor faylının hissələri (atrim → adelay), musiqi YOX; səssiz yerlərdə təbiət fonu (ambience.mjs, tilavətdə 0) ──
async function longAudio(file) {
  const { rec, voice: vs } = film.audioEvents, inputs = [], fc = []
  for (const [i, r] of rec.entries()) { const f = path.join(work, path.basename(new URL(r.url).pathname)); await get(r.url, f); inputs.push('-i', f); fc.push(`[${i}:a]aresample=48000,aformat=channel_layouts=mono,volume=1.25,adelay=${Math.round(r.at * 1000)}:all=1[r${i}]`) }
  const vi = rec.length; if (vs.length) inputs.push('-i', voice)   // Quran filmində diktor yoxdur
  if (vs.length) fc.push(`[${vi}:a]aresample=48000,aformat=channel_layouts=mono,asplit=${vs.length}${vs.map((_, k) => `[vs${k}]`).join('')}`)
  vs.forEach((v, k) => fc.push(`[vs${k}]atrim=start=${v.from}:end=${v.to},asetpts=PTS-STARTPTS,adelay=${Math.round(v.at * 1000)}:all=1[n${k}]`))
  fc.push(`${rec.map((_, i) => `[r${i}]`).join('')}${vs.map((_, k) => `[n${k}]`).join('')}amix=inputs=${rec.length + vs.length}:duration=longest:normalize=0,apad=whole_dur=${film.time.total},pan=stereo|c0=c0|c1=c0[sp]`)
  const amb = writeAmbience(film, path.join(work, `amb-${_id}.wav`), ambSeed); inputs.push('-i', amb)
  fc.push(`[sp][${vi + (vs.length ? 1 : 0)}:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95:level=0[a]`)
  if (vs.length === 1) fc[vi] = fc[vi].replace(/,asplit=1\[vs0\]$/, '[vs0]')
  await new Promise((res, rej) => { const p = spawn(ff, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', fc.join(';'), '-map', '[a]', '-c:a', 'aac', '-b:a', '160k', '-t', String(film.time.total), file], { stdio: ['ignore', 'inherit', 'inherit'] }); p.once('close', (c) => (c ? rej(new Error('ffmpeg uzun film səsi ' + c)) : res())) })
}
if (LONG && arg('audio-only')) { await longAudio(out); console.log(`✓ səs ${out} — ${film.time.total.toFixed(1)} s`); process.exit() }

// Səhnə faylı filmə görə dəyişir: Badr → film.js, universal ayə → ayah-scene.js (film.scene)
const files = { '/': 'film.html', '/film.js': film.scene || 'film.js', '/text.js': 'long-text.js', '/cinema.js': 'cinema.js' }, type = { '.js': 'text/javascript', '.png': 'image/png', '.html': 'text/html' }
// node_modules worktree-də olmaya bilər: yuxarı qovluqlarda three/-i axtar (Badr də daxil hər film üçün)
const nmRoot = (() => { let d = ROOT; for (let i = 0; i < 6; i++) { if (fs.existsSync(path.join(d, 'node_modules', 'three'))) return d; const up = path.dirname(d); if (up === d) break; d = up } return ROOT })()
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0]
  if (u === '/film.json') return r.end(JSON.stringify(film))
  const f = files[u] ? path.join(HERE, files[u]) : u.startsWith('/three/') ? path.join(nmRoot, 'node_modules', u) : u.startsWith('/film-fonts/') ? path.join(HERE, 'fonts', path.basename(u)) : u.startsWith('/fonts/') ? path.join(ROOT, 'server', u) : path.join(work, u)
  fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); r.end(b) })
}).listen(0, '127.0.0.1')
await new Promise((r) => srv.once('listening', r))
// FILM_SWIFTSHADER=1 — CI kimi CPU (swiftshader) ilə çək: yerli ölçü → CI müddətinin təxmini
const browser = await chromium.launch({ args: process.platform === 'win32' && process.env.FILM_SWIFTSHADER !== '1' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const open = async () => { const p = await browser.newPage(); p.on('pageerror', (e) => console.error('səhifə:', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.error('səhifə:', m.text()) }); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.ready, null, { timeout: 90000 }); return p }
const shot = async (p, t) => Buffer.from((await p.evaluate((x) => window.draw(x), t)).split(',')[1], 'base64')

// --cover <şəkil.jpg>: kolleksiya filminin yazısız, işıqlı kadrı (YouTube üz qabığının fonu, thumb.mjs --frame … --clean)
if (arg('cover')) {
  if (film.type !== 'collection' && !QURAN) { console.error('--cover yalnız kolleksiya filmi üçündür'); process.exit(1) }
  const p = await open(); fs.writeFileSync(path.resolve(String(arg('cover'))), await shot(p, await p.evaluate(() => window.cover)))
  await browser.close(); srv.close(); process.exit()
}
if (arg('stills')) {
  const p = await open(); console.log(film.time)
  for (const t of String(arg('stills')).split(',')) { const s = Date.now(); fs.writeFileSync(path.join(work, `still-${wide ? 'w-' : ''}${t}.jpg`), await shot(p, +t)); console.log(t, Date.now() - s, 'ms') }
  await browser.close(); srv.close(); process.exit()
}
if (LONG) {
  // Uzun film: kadr aralığı (seqment) və ya bütöv; YALNIZ video kodlanır (eyni parametrlər → concat -c copy), səs ayrıca
  const frames = Math.round(film.time.total * FPS), A = Math.max(0, +arg('from-frame', 0)), B = Math.min(frames, +arg('to-frame', frames)), N = +arg('pages', 3)
  const pages = await Promise.all(Array.from({ length: N }, open)), seg = arg('from-frame') != null && arg('from-frame') !== false
  // Bitrate tavanı filmin uzunluğuna görə: bütöv fayl ≤ ~88 MB qalsın (server/ci-gate həddi 150 MB; səs ~160 kb/s)
  const cap = SHORTMAP ? 14.2e6 : QURAN ? 140e6 : 88e6, vk = Math.max(SHORTMAP ? 600 : 1200, Math.min(SHORTMAP ? 4000 : 3600, Math.floor(cap * 8 / film.time.total / 1000) - 180)), maxrate = String(arg('maxrate', vk + 'k'))
  const vtmp = seg ? `${out}.part.mp4` : path.join(work, `long-${_id}-video.mp4`)
  const venc = spawn(ff, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', String(arg('crf', '21')), '-maxrate', maxrate, '-bufsize', (parseInt(maxrate) * 2) + 'k',
    '-g', '60', '-keyint_min', '60', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-video_track_timescale', '15360', '-an', vtmp], { stdio: ['pipe', 'inherit', 'inherit'] })
  const ended = new Promise((r) => venc.once('close', r)), t0 = Date.now()
  for (let f = A; f < B; f += N) {
    const bufs = await Promise.all(pages.map((p, i) => (f + i < B ? shot(p, (f + i) / FPS) : null)))
    for (const b of bufs) if (b && !venc.stdin.write(b)) await new Promise((r) => venc.stdin.once('drain', r))
  }
  venc.stdin.end(); const code = await ended; await browser.close(); srv.close()
  if (code) { console.error('ffmpeg', code); process.exit(1) }
  if (seg) { fs.renameSync(vtmp, out); console.log(`✓ seqment ${out} — kadr ${A}–${B} (${((B - A) / FPS).toFixed(1)} s), çəkiliş ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit() }
  const atmp = path.join(work, `long-${_id}-audio.m4a`); await longAudio(atmp)
  await new Promise((res, rej) => { const p = spawn(ff, ['-y', '-loglevel', 'error', '-i', vtmp, '-i', atmp, '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-movflags', '+faststart', '-t', String(film.time.total), out], { stdio: ['ignore', 'inherit', 'inherit'] }); p.once('close', (c) => (c ? rej(new Error('mux ' + c)) : res())) })
  console.log(`✓ ${out} — ${film.time.total.toFixed(1)} s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, çəkiliş ${((Date.now() - t0) / 1000).toFixed(0)} s`)
  process.exit()
}
const remux = arg('remux', false) // yalnız səsi təzələ: hazır videonun şəkli olduğu kimi qalır
const total = remux ? 0 : Math.round(film.time.total * FPS), N = +arg('pages', 3), pages = await Promise.all(Array.from({ length: remux ? 0 : N }, open)), T = film.time
const tmp = `${out}.part.mp4`
// Bitrate tavanı: Short faylı ≤ ~14 MB qalsın (instagramReel REEL_MAX_BYTES 15 MB; yağış / zərrə qatları sıxılmanı çətinləşdirir)
const vmax = Math.max(900, Math.min(6000, Math.floor(14.2e6 * 8 / Math.max(1, T.total) / 1000) - 180))
const enc = spawn(ff, ['-y', '-loglevel', 'error', ...(remux ? ['-i', out] : ['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0']), '-i', mp3,
  // tilavət + diktor + təbiət fonu (ambience.mjs: tilavət zamanı tam 0); musiqi yoxdur
  '-i', voice, '-i', writeAmbience(film, path.join(work, `amb-${_id}.wav`), ambSeed), '-filter_complex', `[1:a]aresample=48000,adelay=${Math.round(T.audio * 1000)}:all=1,volume=1.25,aformat=channel_layouts=mono[r];[2:a]aresample=48000,adelay=${Math.round(T.voice * 1000)}:all=1,aformat=channel_layouts=mono[n];[r][n]amix=inputs=2:duration=longest:normalize=0,apad=whole_dur=${T.total},pan=stereo|c0=c0|c1=c0[sp];[sp][3:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95:level=0[a]`,
  '-map', '0:v', '-map', '[a]', ...(remux ? ['-c:v', 'copy'] : ['-c:v', 'libx264', '-preset', 'medium', '-crf', String(arg('crf', '19')), '-maxrate', vmax + 'k', '-bufsize', vmax * 2 + 'k', '-pix_fmt', 'yuv420p']), '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', String(T.total), tmp], { stdio: ['pipe', 'inherit', 'inherit'] })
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
