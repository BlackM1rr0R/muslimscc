#!/usr/bin/env node
// Diktor səsi: films.mjs-dəki təfsir cümlələrini (nəşrdən sözbəsöz) yerli modellə (Kokoro, Apache-2.0) səsləndirir, söz vaxtlarını
// Whisper ilə ölçür → voice/<id>-<lang>.mp3 + .json. Mətn heç bir xidmətə göndərilmir. Yalnız mətn dəyişəndə işə salınır:
//   npm i kokoro-js (iş qovluğunda) → node scripts/film/voice.mjs --work <qovluq> --ffmpeg <yol> [--voice bm_george]
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { TAFSIR, AYAH_FILMS, ayahLines, longEntry, longSections, ttsText, LONG_GAP, LONG_SECTION_GAP, isMapShort } from './films.mjs'

const require = createRequire(import.meta.url)
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1] }
const work = path.resolve(arg('work', 'film-work')), ff = arg('ffmpeg', 'ffmpeg'), id = arg('id', 'badr'), voice = arg('voice', 'bm_george'), GAP = LONG_GAP, SR = 24000
// Təfsir sətirləri: Badr → TAFSIR, universal ayə filmləri → AYAH_FILMS, günlük növbə → server/film-queue.js (hamısı şəbəkəsiz, sözbəsöz nəşrdən)
const fromQueue = (() => { try { return require('../../server/film-queue.js').byId(id) } catch { return undefined } })()
// --long: günlük uzun film (server/longfilm-queue.js və ya dev fiksturu) — təfsir + hədis sətirləri, bölmə arasında uzun sükut
// s-<hekayə>: şaquli xəritə Short (server/shortmap-queue.js) — uzun filmlə eyni səs qurulması (təfsir / hədis bölmələri)
const LONG = process.argv.includes('--long') || isMapShort(id)
const SECS = LONG ? longSections(await longEntry(id)) : null
const TLINES = LONG ? SECS.flatMap((x) => x.lines) : TAFSIR[id]?.lines || (AYAH_FILMS[id] || fromQueue ? ayahLines(AYAH_FILMS[id] || fromQueue) : null)
if (!TLINES) throw new Error(`naməlum film id: ${id}`)
const SEC_END = new Set(); if (SECS) { let n = 0; for (const x of SECS) { n += x.lines.length; SEC_END.add(n - 1) } }
const mod = (p) => import(pathToFileURL(path.join(work, 'node_modules', p)).href)
// transformers.js 'sharp'-i sonradan (ASR konveyeri qurulanda) yükləyir; onnxruntime-node aktiv olandan sonra Windows-da
// libvips DLL-i "procedure not found" ilə yıxılır. Ona görə sharp-i ƏVVƏLCƏDƏN ES modul keşinə yüklə — transformers həmin
// keşlənmiş modulu işlədir (şəkil işlənmir, yalnız yüklənmə sırası düzəlir). Sharp yoxdursa zərərsiz keçir.
await mod('sharp/dist/index.mjs').catch(() => {})
const { KokoroTTS } = await mod('kokoro-js/dist/kokoro.js'), { pipeline } = await mod('@huggingface/transformers/dist/transformers.node.mjs')
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' })
const asr = await pipeline('automatic-speech-recognition', 'onnx-community/whisper-base.en_timestamped', { dtype: 'fp32', device: 'cpu' })

const chunks = [], lines = []; let at = 0
for (const [li, text] of TLINES.entries()) {
  // TTS-ə təmizlənmiş variant (ﷺ səssiz, mötərizə işarələri yox) — ekranda və json-da mətn OLDUĞU KİMİ qalır
  let { audio } = await tts.generate(ttsText(text), { voice, speed: 1.12 })
  let a = 0, b = audio.length - 1; while (Math.abs(audio[a]) < 0.01) a++; while (Math.abs(audio[b]) < 0.01) b--
  audio = audio.slice(Math.max(0, a - 480), b + 1200); const sec = audio.length / SR
  const pcm = new Float32Array(Math.floor(audio.length * 2 / 3)).map((_, i) => { const x = i * 1.5, j = x | 0; return audio[j] * (1 - x + j) + (audio[j + 1] ?? 0) * (x - j) })
  const heard = (await asr(pcm, { return_timestamps: 'word' })).chunks, words = text.split(' ')
  console.log(sec.toFixed(2), '|', heard.map((h) => h.text.trim()).join(' '))
  // Eşidilən sözləri mətnlə hərf payına görə üst-üstə sal (rəqəm/söz fərqi olsa belə vaxt düz qalır)
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, ''); let k = 0
  const starts = words.map((w) => { for (let j = k; j < Math.min(heard.length, k + 4); j++) if (norm(heard[j].text) === norm(w)) { k = j + 1; return heard[j].timestamp[0] } return null })
  starts[0] = 0.02
  for (let i = 0; i < starts.length; i++) if (starts[i] == null) { let j = i; while (j < starts.length && starts[j] == null) j++; const s = starts[i - 1], e = starts[j] ?? sec; for (let m = i; m < j; m++) starts[m] = s + (e - s) * (m - i + 1) / (j - i + 1) }
  for (let i = 1; i < starts.length - 1; i++) if (starts[i] >= starts[i + 1]) starts[i] = (starts[i - 1] + starts[i + 1]) / 2
  lines.push({ from: +at.toFixed(2), to: +(at + sec).toFixed(2), starts: starts.map((s) => +(at + s).toFixed(2)) })
  const gap = GAP + (SEC_END.has(li) && li < TLINES.length - 1 ? LONG_SECTION_GAP : 0)
  chunks.push(audio, new Float32Array(Math.round(gap * SR))); at += sec + gap
}
const all = new Float32Array(chunks.reduce((n, c) => n + c.length, 0)); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length }
const raw = path.join(work, 'voice.f32'), base = path.join(path.dirname(fileURLToPath(import.meta.url)), 'voice', `${id}-en`)
fs.writeFileSync(raw, Buffer.from(all.buffer))
// Otaq tutumu + bərabər səs səviyyəsi
const r = spawnSync(ff, ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', raw, '-af', 'highpass=f=75,equalizer=f=140:t=q:w=1:g=2.5,equalizer=f=3800:t=q:w=1:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=8:release=120,aecho=0.9:0.6:46|73:0.10|0.07,loudnorm=I=-16:TP=-1.5,aresample=48000', '-b:a', '160k', `${base}.mp3`], { stdio: 'inherit' })
if (r.status) process.exit(r.status)
fs.writeFileSync(`${base}.json`, JSON.stringify({ voice: `Kokoro ${voice}`, text: TLINES, lines }, null, 1) + '\n')
console.log('✓', at.toFixed(1), 's')
