// Günlük UZUN film (kolleksiya növü) — mövzu üzrə 4–7 ayə, hər ayə öz 3D mənzərəsində (render.mjs idarə edir).
// window.draw(t) → JPEG data URL. Mənzərə: /cinema.js — Ramazan seriyası / Shorts ilə eyni kino mühərriki (dalğalı dəniz, dağ, bağ, su, səhra, Süd Yolu).
// Bütün yazılar film.json-dan, ortaq mətn qatı /text.js (long-text.js). CANLI VARLIQ YOX, MUSİQİ YOX.
// Hər kadr yalnız t-dən asılıdır (deterministik) — seqmentlər ayrı proseslərdə çəkilib birləşdirilə bilər.
/* global document, window */
import * as THREE from 'three'
import { makeText } from '/text.js'
import { createCinema, SHOTS, MORE } from '/cinema.js'

const F = await (await fetch('/film.json')).json()
const { W, H } = F, S = F.time
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

const lerp = (a, b, t) => a + (b - a) * t
const hash = (x) => { let h = 2166136261; for (const c of String(x)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }

const out = document.getElementById('out'); out.width = W; out.height = H
const g = out.getContext('2d')
await Promise.all(['AQ', 'AB', 'MI', 'MS'].map((f) => document.fonts.load(`40px ${f}`)))
const TXT = makeText(g, F, W, H)

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
const SEED = (hash(F.title) % 9973) + 1, CINE = createCinema(THREE, renderer, { W, H, seed: SEED })
// ── Planlar: hər ayənin öz mövzusu; kəsiklər ayə → diktor keçidinə düşür, uzun hissə ~10 s-lik planlara bölünür.
// Mövzu filmdə təkrarlananda növbəti kadrlardan davam edir (POOL sırası) — ardıcıl iki plan heç vaxt eyni kadr deyil. ──
const XF = 1.4, POOL = Object.fromEntries(Object.entries(SHOTS).map(([k, v]) => [k, [...v, ...(MORE[k] || [])]]))
const TINTS = [[1, 1, 1], [1.07, 0.94, 1.09], [0.9, 0.98, 1.1], [1.07, 1, 0.86]]
const plans = [], used = {}
S.items.forEach((it, i) => {
  const theme = POOL[it.theme] ? it.theme : 'dawn', end = S.items[i + 1]?.from ?? S.total + XF, marks = [i ? it.from : 0, it.narr, end]
  used[theme] ??= (SEED + i) % POOL[theme].length
  for (let q = 0; q < 2; q++) {
    const a = marks[q], b = marks[q + 1], n = Math.max(1, Math.round((b - a) / 10))
    for (let k = 0; k < n; k++) { const d = POOL[theme][used[theme]++ % POOL[theme].length]; plans.push({ a: lerp(a, b, k / n), b: lerp(a, b, (k + 1) / n), d: { ...d, tint: TINTS[(SEED + i) % 4] }, sd: SEED + 101 * plans.length, s: null }) }
  }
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
// Mətn arxası səhnənin öz son emalında tündləşir (cinema.js shade): rəng çaları qalır, boz pərdə görünmür
const shade = (stops, a) => { if (a > 0) for (let i = 0; i < 17; i++) { const y = i / 16, j = Math.max(1, stops.findIndex(([p]) => p >= y)), [p0, o0] = stops[j - 1], [p1, o1] = stops[j], v = lerp(o0, o1, (y - p0) / (p1 - p0)) * a; CINE.shade[i] = 1 - (1 - CINE.shade[i]) * (1 - v) } }

window.draw = (t, q = 0.93) => {
  CINE.shade.fill(0)
  if (F.bare) { paint(t); g.imageSmoothingQuality = 'high'; g.drawImage(renderer.domElement, 0, 0, W, H); return out.toDataURL('image/jpeg', q) }   // yazısız: üz qabığı / önizləmə
  shade([[0, 0.4], [0.16, 0.1], [0.5, 0], [1, 0.12]], 1)
  shade([[0, 0.1], [0.18, 0.4], [0.47, 0.52], [0.74, 0.4], [0.92, 0.1], [1, 0]], TXT.verseOn(t))
  paint(t); g.imageSmoothingQuality = 'medium'; g.drawImage(renderer.domElement, 0, 0, W, H)
  TXT.drawText(t, { scrimColor: '6,10,22', scrimMax: 0.12 })
  return out.toDataURL('image/jpeg', q)
}
// Üz qabığı anı: ilk işıqlı planın ortası (gecə / tufan yox)
const lit = plans.filter((p) => ['sunrise', 'morning', 'day', 'golden'].includes(p.d.mood[1] || p.d.mood[0])), cv = lit.find((p) => p.a > 0) || lit[0] || plans[0]
window.cover = (cv.a + Math.min(cv.b, S.total)) / 2
window.plans = plans.map((p) => [p.a, p.b])
window.ready = true
