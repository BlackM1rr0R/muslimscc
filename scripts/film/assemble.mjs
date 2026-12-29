#!/usr/bin/env node
// Uzun filmin seqmentlərini (render.mjs --long --from-frame/--to-frame, eyni kodlayıcı parametrləri) birləşdirir və bütöv
// səsi (render.mjs --long --audio-only) əlavə edir: ffmpeg concat demuxer -c copy (yenidən kodlama YOX) + faststart.
//   node scripts/film/assemble.mjs --segments a.mp4,b.mp4,… --audio audio.m4a --out film.mp4 [--ffmpeg ffmpeg] [--total 212.4]
//   [--audio-offset 155] — yalnız dev nümunə klipi üçün (orta hissədən seqmentlər): səsi həmin saniyədən başladır
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1] }
const ff = arg('ffmpeg', 'ffmpeg'), out = path.resolve(arg('out', 'film.mp4')), audio = path.resolve(arg('audio', 'audio.m4a'))
const segs = String(arg('segments', '')).split(',').filter(Boolean).map((f) => path.resolve(f))
if (!segs.length) throw new Error('seqment yoxdur')
for (const f of segs) if (!fs.existsSync(f)) throw new Error(`seqment yoxdur: ${f}`)
const list = `${out}.list.txt`
fs.writeFileSync(list, segs.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n') + '\n')
const total = arg('total'), aoff = arg('audio-offset')
const r = spawnSync(ff, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...(aoff ? ['-ss', String(aoff)] : []), '-i', audio, '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-movflags', '+faststart', ...(total ? ['-t', String(total)] : []), out], { stdio: 'inherit' })
fs.rmSync(list, { force: true })
if (r.status) process.exit(r.status)
console.log(`✓ ${out} — ${segs.length} seqment, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`)
