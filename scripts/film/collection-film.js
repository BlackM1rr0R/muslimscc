// Günlük UZUN film (kolleksiya növü) — mövzu üzrə 4–7 ayə, hər ayə öz 3D mənzərəsində (render.mjs idarə edir).
// window.draw(t) → JPEG data URL. Mənzərələr themes3d.js-dəndir (ayah-film.js / Shorts ilə eyni dünyalar); hər element
// öz mövzusunu yerli vaxtla oynadır, elementlər arasında ~1.6 s yumşaq keçid (iki dünya üst-üstə, alfa ilə) olur.
// Bütün yazılar film.json-dan, ortaq mətn qatı /text.js (long-text.js). CANLI VARLIQ YOX, MUSİQİ YOX.
// Hər kadr yalnız t-dən asılıdır (deterministik) — seqmentlər ayrı proseslərdə çəkilib birləşdirilə bilər.
/* global document, window, OffscreenCanvas */
import * as THREE from 'three'
import { makeText } from '/text.js'
import { createWorld } from '/themes3d.js'

const F = await (await fetch('/film.json')).json()
const { W, H } = F, V = H > W, S = F.time
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.22
const out = document.getElementById('out'); out.width = W; out.height = H
const g = out.getContext('2d')
await Promise.all(['AQ', 'AB', 'MI', 'MS'].map((f) => document.fonts.load(`40px ${f}`)))
const TXT = makeText(g, F, W, H)

// ── Elementlər: hər biri öz yerli vaxt cədvəli ilə (Short kimi: audio → verseEnd → voice → outro) ──
const ITEMS = S.items.map((it, i) => {
  const next = S.items[i + 1], end = next ? next.from : S.total
  return { theme: it.theme, from: it.from, end, S: { audio: it.audio - it.from, verseEnd: it.verseEnd - it.from, trans: it.verseEnd - it.from + 0.5, voice: it.narr - it.from, outro: end - it.from, total: end - it.from + 0.1 } }
})
// Dünyalar tələb olunanda qurulur; yaddaş üçün eyni anda ən çox 2 dünya saxlanır (keçid üçün kifayətdir).
const cache = new Map()
const worldOf = (i) => {
  if (cache.has(i)) return cache.get(i)
  if (cache.size >= 2) { const [k, w] = [...cache.entries()].find(([k]) => Math.abs(k - i) > 1) || cache.entries().next().value; w.dispose(); cache.delete(k) }
  const it = ITEMS[i], w = createWorld(THREE, it.theme, it.S, { W, H, V, renderer }); cache.set(i, w); return w
}
const XF = 1.6 // keçid müddəti (san), element sərhədindən əvvəl başlayır
const SUB = 2, SHUTTER = 0.5 / F.fps
const layer = new OffscreenCanvas(W, H), lg = layer.getContext('2d')
function paint(i, t, ctx) {
  const it = ITEMS[i], w = worldOf(i), tl = Math.max(0, t - it.from)
  const sh = w.shots.find((x) => tl < x[1]) || w.shots.at(-1)
  for (let k = 0; k < SUB; k++) { w.world(tl + (k / SUB) * SHUTTER, sh, k === 0); ctx.globalAlpha = 1 / (k + 1); ctx.drawImage(renderer.domElement, 0, 0) }
  ctx.globalAlpha = 1
}
const small = new OffscreenCanvas(W / 6 | 0, H / 6 | 0), sg = small.getContext('2d')

window.draw = (t, q = 0.93) => {
  let i = ITEMS.findIndex((it) => t < it.end); if (i < 0) i = ITEMS.length - 1
  const nx = ITEMS[i + 1], mix = nx ? ss(nx.from - XF, nx.from, t) : 0
  if (mix < 1) paint(i, t, g)
  if (mix > 0) { paint(i + 1, t, mix < 1 ? lg : g); if (mix < 1) { g.globalAlpha = mix; g.drawImage(layer, 0, 0); g.globalAlpha = 1 } }
  // ayah-film.js ilə eyni rəng/parıltı işlənməsi
  g.filter = 'contrast(1.12) saturate(1.12)'; g.drawImage(out, 0, 0); g.filter = 'none'
  sg.filter = 'brightness(.72) contrast(2.3) blur(7px)'; sg.drawImage(out, 0, 0, small.width, small.height); sg.filter = 'none'
  g.globalAlpha = 0.26; g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1
  const band = g.createLinearGradient(0, 0, 0, H); for (const [p, a] of [[0, 0.46], [0.24, 0.24], [0.5, 0.16], [0.78, 0.3], [1, 0.52]]) band.addColorStop(p, 'rgba(6,10,22,' + a + ')'); g.fillStyle = band; g.fillRect(0, 0, W, H)
  TXT.drawText(t, { scrimColor: '6,10,22', scrimMax: 0.5 })
  return out.toDataURL('image/jpeg', q)
}
window.ready = true
