// YALNIZ QURAN filmi (sahib, 2027-01-02) — qısa (9:16) və uzun (16:9) üçün eyni görünüş (render.mjs idarə edir).
// Kadr: canlı 3D mənzərə (/cinema.js) + ərəbcə ayə (KFGQPC Hafs, ayə nömrəsi ilə) + altında böyük hərflə ingiliscə tərcümə, HƏR İKİSİ BİRLİKDƏ.
// Təfsir, diktor, xəritə, canlı varlıq, musiqi YOXDUR. Bütün yazılar film.json-dandır.
// Hər kadr yalnız t-dən asılıdır (deterministik) — seqmentlər ayrı proseslərdə çəkilib birləşdirilə bilər.
/* global document, window, OffscreenCanvas */
import * as THREE from 'three'
import { createCinema, SHOTS, MORE } from '/cinema.js'

const F = await (await fetch('/film.json')).json()
const { W, H } = F, P = H > W, S = F.time, u = Math.min(W, H) / 1080
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t
const hash = (x) => { let h = 2166136261; for (const c of String(x)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }

const out = document.getElementById('out'); out.width = W; out.height = H
const g = out.getContext('2d')
await Promise.all(['QH', 'ME', 'MB'].map((f) => document.fonts.load(`40px ${f}`)))

// ── Mənzərə: F.scenes (films.mjs) — [{ theme, from }]; mövzu təkrarlananda növbəti plandan davam edir ──
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
const SEED = (hash(F.seed) % 9973) + 1, CINE = createCinema(THREE, renderer, { W, H, seed: SEED })
const XF = 1.5, POOL = Object.fromEntries(Object.entries(SHOTS).map(([k, v]) => [k, [...v, ...(MORE[k] || [])]]))
const TINTS = [[1, 1, 1], [1.07, 0.94, 1.09], [0.9, 0.98, 1.1], [1.07, 1, 0.86]]
const used = {}, plans = F.scenes.map((x, i) => {
  const pool = POOL[x.theme]; used[x.theme] ??= SEED % pool.length
  const d = pool[used[x.theme]++ % pool.length]
  return { a: x.from, b: F.scenes[i + 1]?.from ?? S.total + XF, d: { ...d, tint: TINTS[(SEED + (i / 4 | 0)) % 4] }, sd: SEED + 101 * i, s: null }
})
const plan = (i) => { const p = plans[i]; p.s ||= CINE.build(p.d, p.sd); return p }
const kOf = (p, t) => clamp((t - p.a + XF / 2) / (p.b - p.a + XF))
function paint(t) {
  let i = plans.findIndex((p) => t < p.b); if (i < 0) i = plans.length - 1
  let j = null, m = 0
  if (i + 1 < plans.length && t > plans[i].b - XF / 2) { j = i + 1; m = ss(plans[i].b - XF / 2, plans[i].b + XF / 2, t) } else if (i > 0 && t < plans[i].a + XF / 2) { j = i; i -= 1; m = ss(plans[j].a - XF / 2, plans[j].a + XF / 2, t) }
  plans.forEach((p, q) => { if (p.s && q !== i && q !== j) { CINE.free(p.s); p.s = null } })   // yaddaş: eyni anda ən çox 2 plan
  const A = plan(i), B = j != null ? plan(j) : null
  CINE.render({ s: A.s, k: kOf(A, t) }, B && { s: B.s, k: kOf(B, t) }, m, t)
}
const shade = (stops, a) => { if (a > 0) for (let i = 0; i < 17; i++) { const y = i / 16, j = Math.max(1, stops.findIndex(([p]) => p >= y)), [p0, o0] = stops[j - 1], [p1, o1] = stops[j], v = lerp(o0, o1, (y - p0) / (p1 - p0)) * a; CINE.shade[i] = 1 - (1 - CINE.shade[i]) * (1 - v) } }

// ── Yazı ──
const wrapTo = (words, max) => { const ls = [[]]; for (const w of words) { const l = ls.at(-1); if (l.length && g.measureText([...l, w].join(' ')).width > max) ls.push([w]); else l.push(w) } return ls }
// Sətirlər bərabər enlidir: sətir sayı artmadan ən dar en (son sətirdə tək söz qalmasın)
const wrap = (words, max) => { let best = wrapTo(words, max); const n = best.length; for (let m = max * 0.97; n > 1 && m > max * 0.4; m *= 0.97) { const l = wrapTo(words, m); if (l.length > n) break; best = l } return best }
const MAXW = W * (P ? 0.86 : 0.76), AH = H * (P ? 0.37 : 0.43), EH = H * (P ? 0.27 : 0.34)
const fit = (words, font, max, maxH, lh, start, min) => {
  for (let size = start; ; size -= 2) {
    g.font = `${size * u}px ${font}`
    const ls = wrap(words, max)
    if (size <= min || (ls.length * size * u * lh <= maxH && ls.every((l) => g.measureText(l.join(' ')).width <= max))) return { size: size * u, ls, h: ls.length * size * u * lh }
  }
}
// Blok bir dəfə kətana çəkilir (kölgə CPU render-də bahalıdır), kadrda yalnız şəkil kimi qoyulur
function block({ size, ls }, font, lh, rtl, color = '#fff') {
  const c = new OffscreenCanvas(W, Math.ceil(ls.length * size * lh + size * 2)), x = c.getContext('2d')
  x.font = `${size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.direction = rtl ? 'rtl' : 'ltr'; x.fillStyle = color
  const put = () => ls.forEach((l, i) => x.fillText(l.join(' '), W / 2, size + (i + (rtl ? 0.66 : 0.74)) * size * lh))
  x.shadowColor = 'rgba(2,5,14,.95)'; x.shadowBlur = size * 0.55; x.shadowOffsetY = size * 0.05; put()
  x.shadowBlur = size * 0.12; put()
  return c
}
const LH_A = 1.72, LH_E = 1.3, cards = F.cards.map((c) => ({ ...c, img: null }))
function card(c) {
  if (c.img) return c.img
  for (const o of cards) if (o !== c) o.img = null
  const a = fit(c.ar, 'QH', MAXW, AH, LH_A, c.basmala ? 92 : 88, 40), e = c.en ? fit(c.en.toUpperCase().split(' '), 'ME', MAXW * (P ? 1 : 0.94), EH, LH_E, P ? 43 : 40, 22) : null
  const gap = (P ? 44 : 30) * u, tot = a.h + (e ? gap + e.h : 0), y0 = H * (P ? 0.47 : 0.485) - tot / 2
  c.img = { a: block(a, 'QH', LH_A, true), ay: y0 - a.size, e: e && block(e, 'ME', LH_E, false), ey: y0 + a.h + gap - (e ? e.size : 0) }
  return c.img
}
const small = new Map()
function line(text, { y, size, font = 'MB', color = '#fff', op = 1, sp = 0 }) {
  if (op <= 0) return
  const key = `${text}|${size}|${color}`; let c = small.get(key)
  if (!c) { c = new OffscreenCanvas(W, Math.ceil(size * 2.4)); const x = c.getContext('2d'); x.font = `${size}px ${font}`; x.letterSpacing = sp + 'px'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color; x.shadowColor = 'rgba(2,5,14,.9)'; x.shadowBlur = size * 0.5; x.fillText(text, W / 2 + sp / 2, size * 1.2); small.set(key, c) }
  g.globalAlpha = op; g.drawImage(c, 0, y - size * 1.2); g.globalAlpha = 1
}

const GOLD = '#ffdf9e'
window.draw = (t, q = 0.93) => {
  const end = ss(S.outro - 0.1, S.outro + 0.5, t)
  CINE.shade.fill(0)
  if (!F.bare) {
    shade([[0, 0.14], [0.14, 0.24], [0.32, 0.44], [0.62, 0.44], [0.82, 0.22], [0.92, 0.3], [1, 0.2]], ss(0, 0.5, t) * (1 - end) * 0.94 + 0.06)
    shade([[0, 0.5], [1, 0.5]], end)
  }
  paint(t); g.imageSmoothingQuality = 'medium'; g.drawImage(renderer.domElement, 0, 0, W, H)
  if (F.bare) return out.toDataURL('image/jpeg', q)
  for (const c of cards) {
    if (t < c.from || t > c.to) continue
    const inn = ss(c.from, c.from + 0.38, t), op = inn * (1 - ss(c.to - 0.3, c.to, t)), m = card(c), z = (1 - inn) * 14 * u
    g.globalAlpha = op; g.drawImage(m.a, 0, m.ay + z); if (m.e) g.drawImage(m.e, 0, m.ey + z * 1.6); g.globalAlpha = 1
  }
  if (F.series) line(`RAMADAN · DAY ${F.series}`, { y: H * 0.075, size: 30 * u, color: GOLD, sp: 4 * u, op: ss(0, 0.5, t) * (1 - end) })
  line(`${F.title}  ·  muslims.cc`, { y: H * (P ? 0.9 : 0.945), size: 25 * u, color: 'rgba(255,255,255,.82)', sp: 0.5 * u, op: ss(0, 0.5, t) * (1 - end) })
  if (end > 0) {
    line('muslims.cc', { y: H * 0.42, size: 92 * u, font: 'ME', op: end }); line(F.ref, { y: H * 0.42 + 92 * u, size: 34 * u, color: GOLD, op: end })
    F.credit.forEach((c, i) => line(c, { y: H * 0.58 + i * 42 * u, size: 26 * u, op: end * 0.9 }))
  }
  return out.toDataURL('image/jpeg', q)
}
// Üz qabığı anı: ilk işıqlı planın ortası (gecə / tufan yox)
const lit = plans.filter((p) => ['sunrise', 'morning', 'day', 'golden'].includes(p.d.mood[1] || p.d.mood[0])), cv = lit[0] || plans[0]
window.cover = (cv.a + Math.min(cv.b, S.total)) / 2
window.plans = plans.map((p) => [p.a, p.b])
window.ready = true
