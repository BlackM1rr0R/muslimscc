// Günlük UZUN film (hekayə növü) — ANİMASİYALI İLLÜSTRASİYALI XƏRİTƏ (render.mjs idarə edir). window.draw(t) → JPEG data URL.
// Yuxarıdan baxış, rənglənmiş prosedural relyef (qum / dağ / vadi / quyu / çadır / xurmalıq / xəndək / ev blokları), qoşunlar =
// NÖQTƏ DƏSTƏLƏRİ (insan / heyvan təsviri YOXDUR), hərəkət oxları, toz, işıq (gecə / dan / gündüz), kamera (pan / zoom).
// Xoreoqrafiya film.json → mapData (scripts/film/maps/<id>.js; yalnız data). Vaxtlar: rəqəm (san) və ya "anchor+san" /
// "anchor%pay" (anchor: title, audio, voice, outro, total və ya diktor sətrinin beat adı — maps/<id>.js `beats`).
// Bayraqlarda YALNIZ mətn (yer adı / say — yoxlanmış mənbədən); emblem, şəxs nişanı YOXDUR. Musiqi yoxdur.
// Hər kadr yalnız t-dən asılıdır (deterministik) — seqmentlər ayrı proseslərdə çəkilib birləşdirilə bilər.
/* global document, window, OffscreenCanvas */
import { makeText } from '/text.js'

const F = await (await fetch('/film.json')).json()
const { W, H } = F, S = F.time
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t
const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v) }
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = ss(0, 1, x - i), b = ss(0, 1, y - j); return lerp(lerp(h2(i, j), h2(i + 1, j), a), lerp(h2(i, j + 1), h2(i + 1, j + 1), a), b) }
const fbm = (x, y, o = 5) => { let r = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { r += a * vn(x * f + k * 17.3, y * f + k * 9.1); f *= 2.03; a *= 0.5 } return r / (1 - 0.5 ** o) }
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

const out = document.getElementById('out'); out.width = W; out.height = H
const g = out.getContext('2d')
await Promise.all(['AQ', 'AB', 'MI', 'MS'].map((f) => document.fonts.load(`40px ${f}`)))
const u = Math.min(W, H) / 1080   // 16:9 → H/1080; 9:16 (Short) → W/1080 (etiket / bayraq ölçüsü ekran eninə görə)
const PORTRAIT = H > W
const TXT = makeText(g, F, W, H)

// ── Xəritə məlumatı — yoxdursa mövzuya görə ümumi mənzərə (yalnız kamera gəzintisi, etiket yoxdur) ──
const PALETTES = {
  desert: { ramp: [[0, '#dcc092'], [0.45, '#d0a874'], [0.68, '#bb8c5c'], [0.86, '#946b46'], [1, '#6e5038']], bed: '#ead7ae', bank: '#9c7650' },
  // Hicaz dağları: qırmızımtıl qranit → tünd qəhvəyi-qara lava qayası (zirvə HEÇ VAXT ağ / qar deyil)
  mountains: { ramp: [[0, '#cdbd99'], [0.4, '#b29c76'], [0.62, '#93694a'], [0.8, '#5e4232'], [1, '#2f2520']], bed: '#ddd0b4', bank: '#7f6a52' },
  garden: { ramp: [[0, '#bdb680'], [0.4, '#929d5c'], [0.7, '#717f46'], [0.9, '#5c5c3d'], [1, '#7a6a50']], bed: '#d2ca9c', bank: '#6a6240' },
}
const PAL_OF = { desert: 'desert', mountains: 'mountains', dawn: 'mountains', cosmos: 'mountains', water: 'garden', garden: 'garden', sea: 'desert' }
const defaultMap = () => ({
  world: { w: 3600, h: 2250 }, palette: PAL_OF[F.theme] || 'desert', features: { mountains: [{ x: 700, y: 600, r: 520 }, { x: 2900, y: 1700, r: 600 }], wadis: [{ pts: [[200, 1900], [1200, 1300], [2400, 1100], [3500, 500]], w: 90 }] },
  camera: [{ t: 0, x: 1500, y: 1000, z: 1.05 }, { t: 'voice', x: 1900, y: 1150, z: 1.35 }, { t: 'outro', x: 2200, y: 1200, z: 1.15 }],
  light: [{ t: 0, v: 1.6 }, { t: 'voice', v: 0.2 }],
})
const M = F.mapData || defaultMap()
const WW = M.world.w, WH = M.world.h, PAL = PALETTES[M.palette] || PALETTES.desert

// ── Vaxt ifadələri ──
const anchors = { title: S.title, audio: S.audio, voice: S.voice, outro: S.outro, total: S.total }
const beats = {}; (M.beats || []).forEach((b, i) => { if (b && S.lineAt[i] != null) beats[b] = [S.lineAt[i], S.lineEnd[i]] })
const T = (x) => {
  if (typeof x === 'number') return x
  const m = /^([A-Za-z][A-Za-z0-9_]*)(?:([+-])(\d+(?:\.\d+)?)|%(\d*\.?\d+))?$/.exec(String(x))
  if (!m) return 0
  const b = beats[m[1]], a = b ? b[0] : anchors[m[1]] ?? S.voice
  if (m[4] != null) return b ? lerp(b[0], b[1], +m[4]) : a
  return a + (m[2] ? (m[2] === '-' ? -1 : 1) * +m[3] : 0)
}
// sahə mirası (açarlar qısa yazılsın) + vaxta görə sıra
const keysOf = (arr) => { let p = {}; return (arr || []).map((k) => (p = { ...p, ...k })).map((k) => ({ ...k, t: T(k.t) })).sort((a, b) => a.t - b.t) }
function at(keys, t, fields) {
  if (!keys.length) return null
  if (t <= keys[0].t) return keys[0]
  const last = keys.at(-1); if (t >= last.t) return last
  let i = 0; while (keys[i + 1].t < t) i++
  const a = keys[i], b = keys[i + 1], k = ss(0, 1, (t - a.t) / Math.max(1e-3, b.t - a.t)), r = { ...a }
  for (const f of fields) if (typeof a[f] === 'number' && typeof b[f] === 'number') r[f] = lerp(a[f], b[f], k)
  return r
}

// ── Rənglənmiş relyef (bir dəfə, yüklənəndə) ──
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
const RAMP = PAL.ramp.map(([p, c]) => [p, hex(c)])
const ramp = (v) => { let i = 0; while (i < RAMP.length - 2 && v > RAMP[i + 1][0]) i++; const [p0, c0] = RAMP[i], [p1, c1] = RAMP[i + 1], k = clamp((v - p0) / (p1 - p0)); return [lerp(c0[0], c1[0], k), lerp(c0[1], c1[1], k), lerp(c0[2], c1[2], k)] }
const FE = M.features || {}
const segDist = (px, py, pts) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, k = clamp(((px - ax) * dx + (py - ay) * dy) / l); d = Math.min(d, Math.hypot(px - ax - k * dx, py - ay - k * dy)) } return d }
const DUNE = FE.dunes === false ? null : (() => { const d = FE.dunes || (M.palette === 'desert' || !M.palette ? {} : null); if (!d) return null; const an = d.angle ?? 0.62; return { ca: Math.cos(an), sa: Math.sin(an), wl: d.wl ?? 150, amp: d.amp ?? 0.04 } })()
function heightAt(x, y) {
  let h = fbm(x / 900, y / 900, 5) * 0.5 + fbm(x / 240 + 40, y / 240, 3) * 0.1
  for (const m of FE.mountains || []) { const d = Math.hypot(x - m.x, y - m.y) / m.r; if (d < 1.8) h += (m.h ?? 0.62) * Math.exp(-d * d * 2.0) * (0.5 + 0.5 * fbm(x / 110 + m.x, y / 110, 4)) }
  for (const w of FE.wadis || []) { const d = segDist(x, y, w.pts) / (w.w ?? 70); if (d < 3) h -= 0.12 * Math.exp(-d * d) }
  if (DUNE) { // asimmetrik qum dalğaları: yumşaq külək tərəfi, sıldırım arxa tərəf; ləkəli maska ilə
    const q = (x * DUNE.ca + y * DUNE.sa) / DUNE.wl + fbm(x / 620, y / 620, 3) * 2.6, f = q - Math.floor(q), pr = f < 0.78 ? f / 0.78 : (1 - f) / 0.22
    h += DUNE.amp * pr * ss(0.38, 0.62, fbm(x / 1300 + 9, y / 1300 + 3, 3))
  }
  return h
}
const R3 = 2, TW = Math.round(WW / R3), TH = Math.round(WH / R3)
const terr = new OffscreenCanvas(WW, WH), tg = terr.getContext('2d')
{
  const lo = new OffscreenCanvas(TW, TH), lg = lo.getContext('2d'), img = lg.createImageData(TW, TH), hh = new Float32Array(TW * TH)
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) hh[j * TW + i] = heightAt(i * R3, j * R3)
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const v = hh[j * TW + i], dx = hh[j * TW + Math.min(TW - 1, i + 1)] - hh[j * TW + Math.max(0, i - 1)], dy = hh[Math.min(TH - 1, j + 1) * TW + i] - hh[Math.max(0, j - 1) * TW + i]
    const shade = clamp(0.96 - (dx * 0.8 + dy * 0.6) * 34, 0.5, 1.3), c = ramp(clamp(v)), n = (h2(i * 0.37, j * 0.61) - 0.5) * 9
    const o = (j * TW + i) * 4; img.data[o] = c[0] * shade + n; img.data[o + 1] = c[1] * shade + n; img.data[o + 2] = c[2] * shade + n; img.data[o + 3] = 255
  }
  lg.putImageData(img, 0, 0)
  tg.imageSmoothingQuality = 'high'; tg.filter = 'saturate(1.16) contrast(1.06)'; tg.drawImage(lo, 0, 0, WW, WH); tg.filter = 'none'
  // boya ləkələri + incə dən (illüstrasiya / kağız hissi)
  for (let k = 0; k < 900; k++) { const x = h2(k, 1.3) * WW, y = h2(k, 7.7) * WH, r = 30 + h2(k, 3.1) * 140; const gr = tg.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${h2(k, 9) > 0.5 ? '255,240,210' : '120,85,50'},0.07)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); tg.fillStyle = gr; tg.fillRect(x - r, y - r, 2 * r, 2 * r) }
  const gr = new OffscreenCanvas(256, 256), gg = gr.getContext('2d'), gi = gg.createImageData(256, 256)
  for (let k = 0; k < 256 * 256; k++) { const v = h2(k % 256 * 1.7, (k / 256 | 0) * 2.3) * 255; gi.data.set([v, v * 0.95, v * 0.85, 22], k * 4) }
  gg.putImageData(gi, 0, 0); tg.globalCompositeOperation = 'overlay'; tg.fillStyle = tg.createPattern(gr, 'repeat'); tg.fillRect(0, 0, WW, WH); tg.globalCompositeOperation = 'source-over'
}
const path2 = (c, pts) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my) } const l = pts.at(-1); c.lineTo(l[0], l[1]) }
for (const w of FE.wadis || []) {
  const ww = w.w ?? 70; tg.lineCap = tg.lineJoin = 'round'
  tg.save(); tg.filter = 'blur(12px)'; tg.strokeStyle = PAL.bank; tg.globalAlpha = 0.4; tg.lineWidth = ww * 1.6; path2(tg, w.pts); tg.stroke(); tg.restore()
  tg.save(); tg.filter = 'blur(5px)'; tg.strokeStyle = PAL.bed; tg.globalAlpha = 0.9; tg.lineWidth = ww; path2(tg, w.pts); tg.stroke(); tg.restore()
  tg.save(); tg.filter = 'blur(6px)'; tg.strokeStyle = 'rgba(150,120,85,.35)'; tg.lineWidth = ww * 0.28; path2(tg, w.pts); tg.stroke(); tg.restore()
  seed = 13
  const P = []; for (let i = 0; i < w.pts.length - 1; i++) { const [ax, ay] = w.pts[i], [bx, by] = w.pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6); for (let k = 0; k < n; k++) P.push([lerp(ax, bx, k / n), lerp(ay, by, k / n)]) }
  for (const [px, py] of P) {
    if (rnd() < 0.5) { const r = 1.5 + rnd() * 3.5, x = px + (rnd() - 0.5) * ww * 0.9, y = py + (rnd() - 0.5) * ww * 0.9; tg.fillStyle = rnd() > 0.5 ? 'rgba(150,128,100,.55)' : 'rgba(210,196,170,.6)'; tg.beginPath(); tg.ellipse(x, y, r * 1.3, r, rnd() * 3, 0, 7); tg.fill() }
    if (rnd() < 0.06) { const side = rnd() > 0.5 ? 1 : -1, d = ww * (0.6 + rnd() * 0.5), x = px + side * d * 0.5, y = py + side * d * 0.85, r = 6 + rnd() * 9
      tg.fillStyle = 'rgba(40,30,18,.25)'; tg.beginPath(); tg.arc(x + 3, y + 4, r, 0, 7); tg.fill(); tg.fillStyle = rnd() > 0.5 ? '#76804e' : '#8a8a58'; tg.beginPath(); tg.arc(x, y, r, 0, 7); tg.fill(); tg.fillStyle = 'rgba(255,250,220,.18)'; tg.beginPath(); tg.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, 7); tg.fill() }
  }
}
for (const tr of FE.trenches || []) { tg.save(); tg.lineCap = 'round'; tg.strokeStyle = '#5b4330'; tg.lineWidth = tr.w ?? 26; path2(tg, tr.pts); tg.stroke(); tg.strokeStyle = 'rgba(30,20,12,.6)'; tg.lineWidth = (tr.w ?? 26) * 0.45; path2(tg, tr.pts); tg.stroke(); tg.restore() }
for (const r of FE.roads || []) {
  tg.save(); tg.lineCap = tg.lineJoin = 'round'
  tg.filter = 'blur(7px)'; tg.strokeStyle = 'rgba(236,216,176,.55)'; tg.lineWidth = 44; path2(tg, r.pts); tg.stroke(); tg.filter = 'none'
  tg.strokeStyle = 'rgba(128,96,62,.42)'; tg.lineWidth = 3.5; for (const o of [-9, 9]) { tg.save(); tg.translate(o, o * 0.3); path2(tg, r.pts); tg.stroke(); tg.restore() }
  tg.restore()
}
seed = 31
for (let c = 0; c < (FE.rocks ?? 240); c++) {
  const cx = rnd() * WW, cy = rnd() * WH; if ((FE.wells || []).some((w) => Math.hypot(w.x - cx, w.y - cy) < 160)) continue
  for (let k = 0, n = 2 + (rnd() * 6 | 0); k < n; k++) {
    const x = cx + (rnd() - 0.5) * 70, y = cy + (rnd() - 0.5) * 50, r = 3 + rnd() * 9, sides = 5 + (rnd() * 3 | 0), ph = rnd() * 6.283
    const poly = () => { tg.beginPath(); for (let i = 0; i < sides; i++) { const a = ph + i / sides * 6.283, rr = r * (0.7 + h2(c * 7 + k, i) * 0.5); i ? tg.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8) : tg.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8) } tg.closePath() }
    tg.save(); tg.translate(r * 0.4, r * 0.5); tg.fillStyle = 'rgba(40,28,16,.35)'; poly(); tg.fill(); tg.restore()
    tg.fillStyle = rnd() > 0.5 ? '#8c7458' : '#a08664'; poly(); tg.fill(); tg.strokeStyle = 'rgba(255,240,210,.28)'; tg.lineWidth = 1.5; poly(); tg.stroke()
  }
}
const PALMS = [...(FE.palms || [])]
if (FE.wadiPalms !== false) for (const w of FE.wadis || []) for (let i = 1; i < w.pts.length - 1; i++) { const [x, y] = w.pts[i]; if ((FE.wells || []).some((q) => Math.hypot(q.x - x, q.y - y) < 260)) continue; if (rnd() < 0.8) PALMS.push({ x: x + (rnd() - 0.5) * 120, y: y + (rnd() - 0.5) * 120, r: 70 + rnd() * 60, n: 6 + (rnd() * 8 | 0) }) }
seed = 23
for (const gv of PALMS) for (let k = 0; k < (gv.n ?? 20); k++) {
  const a = rnd() * 6.283, r = Math.sqrt(rnd()) * gv.r, x = gv.x + Math.cos(a) * r, y = gv.y + Math.sin(a) * r, s = (gv.s ?? 26) * (0.75 + rnd() * 0.5)
  tg.save(); tg.translate(x, y); tg.fillStyle = 'rgba(40,30,18,.32)'; tg.beginPath(); tg.ellipse(s * 0.35, s * 0.3, s * 0.95, s * 0.8, 0, 0, 7); tg.fill()
  for (let f = 0; f < 8; f++) { tg.save(); tg.rotate(f / 8 * 6.283 + rnd() * 0.3); tg.fillStyle = f % 2 ? '#3f5a2a' : '#4e6b31'; tg.beginPath(); tg.ellipse(s * 0.5, 0, s * 0.55, s * 0.14, 0, 0, 7); tg.fill(); tg.restore() }
  tg.fillStyle = '#6b5a36'; tg.beginPath(); tg.arc(0, 0, s * 0.12, 0, 7); tg.fill(); tg.restore()
}
for (const w of FE.wells || []) { tg.save(); tg.translate(w.x, w.y); tg.fillStyle = 'rgba(40,30,18,.35)'; tg.beginPath(); tg.arc(5, 6, 21, 0, 7); tg.fill(); tg.fillStyle = '#a39a8c'; tg.beginPath(); tg.arc(0, 0, 20, 0, 7); tg.fill(); tg.fillStyle = '#756d62'; tg.beginPath(); tg.arc(0, 0, 14, 0, 7); tg.fill(); tg.fillStyle = '#2d4f63'; tg.beginPath(); tg.arc(0, 0, 10, 0, 7); tg.fill(); tg.fillStyle = 'rgba(200,230,255,.55)'; tg.beginPath(); tg.arc(-3, -3, 3.5, 0, 7); tg.fill(); tg.restore() }
seed = 41
for (const c of FE.camps || []) for (let k = 0; k < (c.n ?? 12); k++) {
  const a = rnd() * 6.283, r = Math.sqrt(rnd()) * c.r, x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r, s = (c.s ?? 24) * (0.8 + rnd() * 0.4), rot = (rnd() - 0.5) * 0.8
  tg.save(); tg.translate(x, y); tg.rotate(rot); tg.fillStyle = 'rgba(40,30,18,.35)'; tg.fillRect(-s * 0.55 + 5, -s * 0.4 + 5, s * 1.1, s * 0.8)
  tg.fillStyle = c.color ?? '#efe3c6'; tg.fillRect(-s * 0.55, -s * 0.4, s * 1.1, s * 0.4); tg.fillStyle = c.shade ?? '#cdbb94'; tg.fillRect(-s * 0.55, 0, s * 1.1, s * 0.4)
  tg.strokeStyle = 'rgba(70,50,30,.6)'; tg.lineWidth = 1.5; tg.strokeRect(-s * 0.55, -s * 0.4, s * 1.1, s * 0.8); tg.beginPath(); tg.moveTo(-s * 0.55, 0); tg.lineTo(s * 0.55, 0); tg.stroke(); tg.restore()
}
// dənizlər: dərin mərkəz, sahilə yaxın dayaz zolaq, incə dalğa izləri, açıq sahil xətti
// qapalı hamar çoxbucaqlı: qonşu təpələrin orta nöqtələrindən keçən kvadratik əyrilər (başlanğıcda düz qırıq xətt qalmır)
const polyPath = (c, pts) => {
  const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m0 = mid(pts[n - 1], pts[0])
  c.beginPath(); c.moveTo(m0[0], m0[1])
  const edge = (p) => p[0] <= 0 || p[1] <= 0 || p[0] >= WW || p[1] >= WH   // dünya kənarındakı künc iti qalır (küncdə quru boşluğu yaranmasın)
  for (let i = 0; i < n; i++) { const p = pts[i], m = mid(p, pts[(i + 1) % n]); if (edge(p)) { c.lineTo(p[0], p[1]); c.lineTo(m[0], m[1]) } else c.quadraticCurveTo(p[0], p[1], m[0], m[1]) }
  c.closePath()
}
seed = 61
for (const sea of FE.seas || []) {
  tg.save(); polyPath(tg, sea.pts); tg.clip()
  tg.fillStyle = sea.deep ?? '#3f7d94'; tg.fillRect(0, 0, WW, WH)
  tg.filter = 'blur(28px)'; tg.strokeStyle = sea.shallow ?? '#8cbcbc'; tg.lineWidth = sea.shore ?? 150; polyPath(tg, sea.pts); tg.stroke(); tg.filter = 'none'
  const xs = sea.pts.map((q) => q[0]), ys = sea.pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  tg.strokeStyle = 'rgba(235,248,250,.28)'; tg.lineWidth = 2.2
  for (let k = 0, n = Math.min(900, ((x1 - x0) * (y1 - y0)) / 9000 | 0); k < n; k++) { const x = lerp(x0, x1, rnd()), y = lerp(y0, y1, rnd()), w = 14 + rnd() * 26; tg.beginPath(); tg.moveTo(x - w, y); tg.quadraticCurveTo(x, y - 6, x + w, y); tg.stroke() }
  tg.restore()
  tg.save(); tg.strokeStyle = 'rgba(244,232,200,.75)'; tg.lineWidth = 7; tg.lineJoin = 'round'; polyPath(tg, sea.pts); tg.stroke(); tg.restore()
}
seed = 67
for (const st of FE.sites || []) {
  tg.save(); tg.translate(st.x, st.y)
  if (st.kind === 'cave') { tg.fillStyle = 'rgba(40,28,16,.35)'; tg.beginPath(); tg.ellipse(6, 8, 34, 22, 0, 0, 7); tg.fill(); tg.fillStyle = '#8a7558'; tg.beginPath(); tg.ellipse(0, 0, 34, 22, 0, 0, 7); tg.fill(); tg.fillStyle = '#2a1d12'; tg.beginPath(); tg.ellipse(0, 3, 15, 10, 0, 0, 7); tg.fill() }
  else if (st.kind === 'city') { for (let k = 0; k < (st.n ?? 26); k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (st.r ?? 60), x = Math.cos(a) * r, y = Math.sin(a) * r, q = 10 + rnd() * 12; tg.fillStyle = 'rgba(40,30,18,.3)'; tg.fillRect(x + 3, y + 3, q, q * 0.8); tg.fillStyle = rnd() > 0.5 ? '#e3d2ae' : '#d2b98e'; tg.fillRect(x, y, q, q * 0.8); tg.strokeStyle = 'rgba(80,60,40,.5)'; tg.lineWidth = 1; tg.strokeRect(x, y, q, q * 0.8) } }
  else { tg.fillStyle = 'rgba(40,28,16,.35)'; tg.beginPath(); tg.arc(4, 5, 15, 0, 7); tg.fill(); tg.fillStyle = '#f3e7c8'; tg.beginPath(); tg.arc(0, 0, 15, 0, 7); tg.fill(); tg.fillStyle = '#7a5a34'; tg.beginPath(); tg.arc(0, 0, 8, 0, 7); tg.fill() }
  tg.restore()
}
seed = 57
for (const c of FE.towns || []) for (let k = 0; k < (c.n ?? 40); k++) {
  const a = rnd() * 6.283, r = Math.sqrt(rnd()) * c.r, x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r, s = 14 + rnd() * 18
  tg.fillStyle = 'rgba(40,30,18,.3)'; tg.fillRect(x + 4, y + 4, s, s * 0.8); tg.fillStyle = rnd() > 0.5 ? '#d9c7a3' : '#cdb48a'; tg.fillRect(x, y, s, s * 0.8); tg.strokeStyle = 'rgba(80,60,40,.5)'; tg.lineWidth = 1; tg.strokeRect(x, y, s, s * 0.8)
}
tg.strokeStyle = 'rgba(70,45,22,.55)'; tg.lineWidth = 10; tg.strokeRect(40, 40, WW - 80, WH - 80); tg.lineWidth = 3; tg.strokeRect(64, 64, WW - 128, WH - 128)

// bulud kölgələri: dünya enindən 3200 px geniş, 1/8 ölçü; kadrda yalnız sürüşdürülür (ucuz)
const CS = 8, CLW = Math.round((WW + 3400) / CS), CLH = Math.round(WH / CS), clouds = new OffscreenCanvas(CLW, CLH)
{ const c = clouds.getContext('2d'), im = c.createImageData(CLW, CLH); for (let j = 0; j < CLH; j++) for (let i = 0; i < CLW; i++) { const v = ss(0.52, 0.72, fbm(i / 46 + 3.3, j / 46 + 1.7, 5)), o = (j * CLW + i) * 4; im.data[o] = 52; im.data[o + 1] = 36; im.data[o + 2] = 22; im.data[o + 3] = v * 70 } c.putImageData(im, 0, 0) }
const grade = new OffscreenCanvas(W, H) // isti yuxarı-sol işıq, sərin aşağı-sağ kölgə (soft-light)
{ const c = grade.getContext('2d'), r = c.createLinearGradient(0, 0, W, H); r.addColorStop(0, 'rgba(255,214,150,.55)'); r.addColorStop(0.55, 'rgba(128,128,128,0)'); r.addColorStop(1, 'rgba(40,60,96,.45)'); c.fillStyle = r; c.fillRect(0, 0, W, H) }
const vig = new OffscreenCanvas(W, H)
{ const v = vig.getContext('2d'), r = v.createRadialGradient(W / 2, H / 2, H * 0.38, W / 2, H / 2, W * 0.75); r.addColorStop(0, 'rgba(30,18,8,0)'); r.addColorStop(1, 'rgba(30,18,8,.55)'); v.fillStyle = r; v.fillRect(0, 0, W, H) }

// ── Dinamik qatlar ──
const SIDE = Object.assign({ a: { fill: '#2f7a52', edge: '#163d28' }, b: { fill: '#b2412f', edge: '#5a1c12' }, c: { fill: '#c9a24a', edge: '#5e4416' } }, M.sides || {})
const CAM = keysOf(M.camera), LIGHT = keysOf(M.light)
seed = 71
const GROUPS = (M.groups || []).map((gr) => {
  const n = gr.dots ?? 60, w = gr.w ?? 300, h = gr.h ?? 80, offs = []
  const cols = Math.max(1, Math.round(Math.sqrt(n * w / h))), rows = Math.ceil(n / cols)
  for (let k = 0; k < n; k++) {
    const c = k % cols, r = (k / cols) | 0, jx = (rnd() - 0.5) * 0.55, jy = (rnd() - 0.5) * 0.55
    offs.push({ x: ((c + 0.5 + jx) / cols - 0.5) * w, y: ((r + 0.5 + jy) / rows - 0.5) * h, ang: rnd() * 6.283, sd: 0.4 + rnd() * 0.9, ph: rnd() * 6.283 })
  }
  return { ...gr, offs, keys: keysOf(gr.keys) }
})
const ARROWS = (M.arrows || []).map((a) => ({ ...a, t0: T(a.t0), t1: T(a.t1), t2: a.t2 != null ? T(a.t2) : null }))
const DUST = (M.dust || []).map((d) => ({ ...d, t0: T(d.t0), t1: T(d.t1), ps: Array.from({ length: d.n ?? 30 }, () => [rnd(), rnd(), rnd(), rnd()]) }))
const PULSES = (M.pulses || []).map((p) => ({ ...p, t: T(p.t) }))
const LABELS = (M.labels || []).map((l) => ({ ...l, t0: l.t0 != null ? T(l.t0) : -1, t1: l.t1 != null ? T(l.t1) : 1e9 }))
const FIRES = (FE.fires || []).map((f) => ({ ...f, t1: f.t1 != null ? T(f.t1) : null }))
const hexLerp = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})` }
const colOf = (c) => (c && c[0] !== '#' && SIDE[c] ? SIDE[c].fill : c || '#c9a24a')
const REGIONS = (M.regions || []).map((r) => ({ ...r, keys: keysOf(r.keys || [{ t: 0, color: r.color, a: r.a ?? 0.3 }]) }))
const CORRIDORS = (M.corridors || []).map((c) => ({ ...c, keys: keysOf(c.keys) }))
const WIND = (M.wind || []).map((w) => ({ ...w, t0: T(w.t0), t1: T(w.t1), ps: Array.from({ length: w.n ?? 90 }, () => [rnd(), rnd(), rnd()]) }))
// ərazi tonu (məs. iki dövlət arasında dəyişən bölgə): rəng və şəffaflıq açarlarla
function drawRegions(t) {
  for (const r of REGIONS) {
    const ks = r.keys; let i = 0; while (i < ks.length - 1 && ks[i + 1].t <= t) i++
    const a0 = ks[i], b0 = ks[Math.min(ks.length - 1, i + 1)], k = b0 === a0 ? 0 : ss(0, 1, (t - a0.t) / Math.max(1e-3, b0.t - a0.t))
    const col = hexLerp(colOf(a0.color), colOf(b0.color), k), a = lerp(a0.a ?? 0.3, b0.a ?? 0.3, k); if (a <= 0.01) continue
    g.save(); polyPath(g, r.pts); g.globalAlpha = a; g.fillStyle = col; g.fill()
    g.globalAlpha = Math.min(1, a * 2.4); g.strokeStyle = col; g.lineWidth = 7; g.setLineDash([26, 16]); g.stroke(); g.restore()
  }
}
// dənizdə açılan quru yollar: su divarı kölgəsi + qum zolağı (açar: a = 0 bağlı, 1 açıq)
function drawCorridors(t) {
  for (const c of CORRIDORS) {
    const k = at(c.keys, t, ['a']); const a = k ? k.a ?? 0 : 0; if (a <= 0.01) continue
    const w = (c.w ?? 60) * (0.25 + 0.75 * a)
    g.save(); g.lineCap = 'butt'; g.lineJoin = 'round'
    g.globalAlpha = a * 0.55; g.strokeStyle = '#1f4f63'; g.lineWidth = w + 26; path2(g, c.pts); g.stroke()
    g.globalAlpha = a; g.strokeStyle = '#d9c29a'; g.lineWidth = w; path2(g, c.pts); g.stroke()
    g.globalAlpha = a * 0.5; g.strokeStyle = 'rgba(255,250,235,.9)'; g.lineWidth = 3; for (const o of [-1, 1]) { g.save(); g.translate(o * w * 0.5 * (c.nx ?? 1), o * w * 0.5 * (c.ny ?? 0)); path2(g, c.pts); g.stroke(); g.restore() }
    g.restore()
  }
}
// külək zolaqları (ekran fəzasında): bucaq üzrə sürətlə axan açıq xətlər
function drawWind(t) {
  for (const w of WIND) {
    const e = ss(w.t0, w.t0 + 1.5, t) * (1 - ss(w.t1 - 1.5, w.t1, t)); if (e <= 0.01) continue
    const an = (w.angle ?? 0) * Math.PI / 180, dx = Math.cos(an), dy = Math.sin(an), L = W + H
    g.save(); g.strokeStyle = w.color ?? 'rgba(235,240,250,.6)'; g.lineCap = 'round'
    for (const [a, b, c] of w.ps) { const d = ((a * L + t * (w.speed ?? 900) * (0.7 + c * 0.6)) % (L * 1.4)) - L * 0.2, y0 = b * H * 1.2 - H * 0.1, x = -W * 0.1 + d * dx, y = y0 + d * dy, len = 60 + c * 120
      g.globalAlpha = e * (0.25 + c * 0.45); g.lineWidth = 1.5 + c * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - dx * len, y - dy * len); g.stroke() }
    g.restore()
  }
}

// Portret (9:16) kadr: xoreoqrafiya 16:9 üçündür → kamera hərəkətdəki elementləri (dəstələr, ox ucları, nəbzlər) izləyir.
// Fokus = görünən elementlərin ağırlıqlı mərkəzi, ±3 s pəncərədə hamarlanır (deterministik); zoom 16:9 açarından yumşaldılır.
function focusAt(t) {
  let sx = 0, sy = 0, sw = 0
  for (const gr of GROUPS) { const k = at(gr.keys, t, ['x', 'y', 'a']); const a = k ? (k.a ?? 1) : 0; if (a > 0.05) { const w = a * Math.sqrt(gr.dots ?? 60); sx += k.x * w; sy += k.y * w; sw += w } }
  for (const a of ARROWS) {
    if (t < a.t0) continue; const op = a.t2 != null ? 1 - ss(a.t2, a.t2 + 0.8, t) : 1; if (op <= 0.05) continue
    const k = ss(a.t0, a.t1, t), P = a.pts, i = Math.min(P.length - 1, Math.round(k * (P.length - 1))), w = op * 6 * (0.4 + 0.6 * (1 - ss(a.t1, a.t1 + 3, t)))
    sx += P[i][0] * w; sy += P[i][1] * w; sw += w
  }
  for (const p of PULSES) { const d = t - p.t; if (d > -0.5 && d < 2.5) { sx += p.x * 4; sy += p.y * 4; sw += 4 } }
  return sw > 0 ? { x: sx / sw, y: sy / sw, w: sw } : null
}
const FOCUS = new Map()
function portraitAt(t, c) {
  const key = Math.round(t * 10); if (FOCUS.has(key)) return FOCUS.get(key)
  let fx = 0, fy = 0, fw = 0
  for (let d = -3; d <= 3; d += 0.5) { const f = focusAt(t + d), k = Math.exp(-d * d / 4); if (f) { fx += f.x * k; fy += f.y * k; fw += k } }
  // 16:9 açarı yaxın plandırsa (z böyük) mövzunu o özü çərçivələyir → ona etibar; geniş plandırsa (z ≈ 1) fokus izlənir
  const trust = ss(1.05, 1.6, c.z ?? 1), fo = fw > 0 ? { x: fx / fw, y: fy / fw } : null
  const r = fo ? { x: lerp(c.x, fo.x, lerp(0.75, 0.2, trust)), y: lerp(c.y, fo.y, lerp(0.45, 0.1, trust)) } : { x: c.x, y: c.y }
  FOCUS.set(key, r); return r
}
function camAt(t) {
  let c = at(CAM, t, ['x', 'y', 'z']) || { x: WW / 2, y: WH / 2, z: 1 }
  if (PORTRAIT) {
    // 0.1 s addımla hesablanır və xətti qarışdırılır (kadrlar arası titrəmə yoxdur)
    const t0 = Math.floor(t * 10) / 10, k = (t - t0) * 10, a = portraitAt(t0, at(CAM, t0, ['x', 'y', 'z']) || c), b = portraitAt(t0 + 0.1, at(CAM, t0 + 0.1, ['x', 'y', 'z']) || c)
    // hərəkət ekranın yuxarı-orta hissəsində (aşağı ~35% altyazı zolağıdır) → mərkəzi bir az aşağı sürüşdür
    c = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) + 0.05 * WH / Math.max(1, (c.z ?? 1) * 0.78), z: Math.max(1, (c.z ?? 1) * 0.78) }
  }
  // ölçü: xəritə ekranı HƏMİŞƏ doldurur (kənarda boş zolaq yoxdur); mərkəz xəritə sərhədləri içində saxlanır
  const s = Math.max(W / WW, H / WH) * Math.max(1, c.z) * (1 + Math.sin(t * 0.07) * 0.006), hw = W / 2 / s, hh = H / 2 / s
  return { x: clamp(c.x + Math.sin(t * 0.11) * 10, hw, WW - hw), y: clamp(c.y + Math.cos(t * 0.09) * 7, hh, WH - hh), s }
}
// Bayraqlar iki mərhələdə: əvvəl ölçülür (yer etiketləri ilə toqquşma + altyazı zolağından uzaq), sonra çəkilir.
const TOP_Y = 0.115 // portret: yuxarıdakı ad / ref lövhəsinin altı
const CAP_Y = PORTRAIT ? 0.66 : 0.70 // ekran hündürlüyünün bu payından aşağısı altyazı zolağıdır — bayraq qutusu ora girmir
function flagBox(text, x, y, cam) {
  const k = u / cam.s, fs = 30 * k
  g.save(); g.font = `${fs}px AB`; const tw = g.measureText(text).width; g.restore()
  const fw = tw + 40 * k, fh = 52 * k, yMax = cam.y + (H * CAP_Y - H / 2) / cam.s
  let top = -112 * k; if (y + top + fh > yMax) top = Math.min(top, yMax - fh - y)
  if (PORTRAIT) { const yMin = cam.y + (H * TOP_Y - H / 2) / cam.s; if (y + top < yMin) top = Math.min(yMin - y, yMax - fh - y) }   // yuxarıdakı ad lövhəsinə girmir
  const sx = (x - cam.x) * cam.s + W / 2, dx = PORTRAIT && sx + fw * cam.s > W - 28 * u ? -fw : 0
  return { text, x, y, k, fs, fw, fh, top, dx, x0: x + dx, y0: y + top, x1: x + dx + fw, y1: y + top + fh }
}
function flag(b, col, a, t) {
  const { k, fs, fw, fh, top } = b
  g.save(); g.globalAlpha = a; g.translate(b.x, b.y)
  g.font = `${fs}px AB`
  // yüngül dalğalanma: kənara doğru güclənən qaçan dalğa
  const wv = (q) => Math.sin(t * 3.1 - q * 4.2) * 4.5 * k * q
  g.strokeStyle = '#3b2a1a'; g.lineWidth = 4 * k; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, top); g.stroke()
  if (b.dx) g.translate(b.dx, 0)
  const edge = (yy) => { for (let i = 1; i <= 12; i++) { const q = i / 12; g.lineTo(fw * q, yy + wv(q)) } }
  const shape = () => { g.beginPath(); g.moveTo(0, top); edge(top); g.lineTo(fw, top + fh + wv(1)); for (let i = 11; i >= 0; i--) { const q = i / 12; g.lineTo(fw * q, top + fh + wv(q)) } g.closePath() }
  g.save(); g.translate(6 * k, 6 * k); g.fillStyle = 'rgba(30,20,10,.35)'; shape(); g.fill(); g.restore()
  shape(); g.fillStyle = col.fill; g.fill(); g.strokeStyle = col.edge; g.lineWidth = 2.5 * k; g.stroke()
  const sh = g.createLinearGradient(0, 0, fw, 0); for (let i = 0; i <= 6; i++) { const q = i / 6; sh.addColorStop(q, `rgba(${Math.cos(t * 3.1 - q * 4.2) > 0 ? '255,255,255' : '0,0,0'},${0.1 * q})`) } g.fillStyle = sh; shape(); g.fill()
  g.fillStyle = '#fff8e8'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(b.text, 20 * k, top + fh / 2 + 2 * k + wv(0.3))
  g.restore()
}
let FLAGS = []
function drawGroups(t, cam) {
  const R = (M.dotR ?? 8)
  for (const gr of GROUPS) {
    const k = at(gr.keys, t, ['x', 'y', 'rot', 'spread', 'scatter', 'a']); if (!k) continue
    const a = k.a ?? 1; if (a <= 0.01) continue
    const nx = at(gr.keys, t + 0.25, ['x', 'y']), moving = nx ? Math.min(1, Math.hypot(nx.x - k.x, nx.y - k.y) / 5) : 0
    const rot = (k.rot ?? 0) * Math.PI / 180, sp = k.spread ?? 1, sc0 = k.scatter ?? 0, col = SIDE[gr.side] || SIDE.a, cs = Math.cos(rot), sn = Math.sin(rot)
    const pts = gr.offs.map((o) => {
      const ox = o.x * sp, oy = o.y * sp, bob = moving * Math.sin(t * 7 + o.ph) * 2.5, sc = sc0 * (gr.scatterR ?? 280) * o.sd
      return [k.x + ox * cs - oy * sn + Math.cos(o.ang) * sc, k.y + ox * sn + oy * cs + Math.sin(o.ang) * sc * 0.8 + bob]
    })
    g.globalAlpha = a * 0.42; g.fillStyle = '#1e140a'
    for (const [x, y] of pts) { g.beginPath(); g.arc(x + 3, y + 4, R, 0, 7); g.fill() }
    g.globalAlpha = a; g.fillStyle = col.fill; g.strokeStyle = col.edge; g.lineWidth = 2.2
    for (const [x, y] of pts) { g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.stroke() }
    g.fillStyle = 'rgba(255,255,255,.3)'
    for (const [x, y] of pts) { g.beginPath(); g.arc(x - R * 0.3, y - R * 0.35, R * 0.34, 0, 7); g.fill() }
    g.globalAlpha = 1
    // bir və ya bir neçə bayraq mətni (vaxt aralıqları ilə, məs. say dəyişəndə)
    for (const L of gr.labels || (gr.label ? [{ text: gr.label, from: gr.labelFrom, to: gr.labelTo }] : [])) {
      const f0 = T(L.from ?? 0), f1 = T(L.to ?? 'outro'), la = a * ss(f0, f0 + 0.6, t) * (1 - ss(f1, f1 + 0.5, t))
      if (la > 0.01) FLAGS.push({ box: flagBox(L.text, k.x, k.y - (gr.h ?? 80) * sp * 0.5 - 24, cam), col, a: la })
    }
  }
}
function curve(pts) {
  const n = pts.length, P = []
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)]
    for (let s = 0; s < 20; s++) { const q = s / 20, q2 = q * q, q3 = q2 * q; P.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * q + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * q2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * q3))) }
  }
  P.push(pts[n - 1]); return P
}
function drawArrows(t) {
  for (const a of ARROWS) {
    if (t < a.t0) continue
    const op = a.t2 != null ? 1 - ss(a.t2, a.t2 + 0.8, t) : 1; if (op <= 0) continue
    const P = curve(a.pts), k = ss(a.t0, a.t1, t), Q = P.slice(0, Math.max(3, Math.round(P.length * k))), w = a.w ?? 26, col = SIDE[a.side] || SIDE.a
    g.save(); g.globalAlpha = op * 0.92; g.lineCap = g.lineJoin = 'round'
    if (a.dashed) g.setLineDash([w * 1.2, w * 0.9])
    const stroke = (dx, dy, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); Q.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy))); g.stroke() }
    stroke(4, 5, 'rgba(30,20,10,.32)', w + 8); stroke(0, 0, col.edge, w + 6); stroke(0, 0, col.fill, w)
    g.setLineDash([])
    const [x1, y1] = Q.at(-1), [x0, y0] = Q.at(-3), an = Math.atan2(y1 - y0, x1 - x0)
    g.translate(x1, y1); g.rotate(an); g.beginPath(); g.moveTo(w * 1.7, 0); g.lineTo(-w * 0.5, -w * 1.35); g.lineTo(-w * 0.5, w * 1.35); g.closePath(); g.fillStyle = col.fill; g.fill(); g.strokeStyle = col.edge; g.lineWidth = 4; g.stroke()
    g.restore()
  }
}
function drawDust(t) {
  for (const d of DUST) {
    if (t < d.t0 || t > d.t1 + 2.6) continue
    for (const [a, b, c, e] of d.ps) {
      const born = lerp(d.t0, d.t1, a), age = t - born; if (age < 0 || age > 2.6) continue
      const k = age / 2.6, r = (d.r ?? 70) * (0.4 + k * 1.5) * (0.6 + e * 0.6), x = d.x + (b - 0.5) * (d.w ?? 300) + (c - 0.5) * 90 * k, y = d.y + (c - 0.5) * (d.h ?? 90) - 34 * k
      // qum üzərində seçilsin deyə: yumşaq tünd kölgə + açıq krem bulud
      const op = Math.sin(k * Math.PI), sh = g.createRadialGradient(x + r * 0.18, y + r * 0.22, 0, x + r * 0.18, y + r * 0.22, r * 1.05); sh.addColorStop(0, `rgba(70,48,28,${0.22 * op})`); sh.addColorStop(1, 'rgba(70,48,28,0)')
      g.fillStyle = sh; g.beginPath(); g.arc(x + r * 0.18, y + r * 0.22, r * 1.05, 0, 7); g.fill()
      const gr = g.createRadialGradient(x - r * 0.15, y - r * 0.2, 0, x, y, r); gr.addColorStop(0, `rgba(${d.color ?? '250,242,224'},${0.82 * op})`); gr.addColorStop(0.55, `rgba(${d.color ?? '236,222,196'},${0.5 * op})`); gr.addColorStop(1, `rgba(${d.color ?? '236,222,196'},0)`)
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
    }
  }
}
function drawPulses(t) {
  for (const p of PULSES) { const k = (t - p.t) / 1.8; if (k < 0 || k > 1) continue; g.save(); g.strokeStyle = p.color ?? '#ffe6a0'; g.globalAlpha = (1 - k) * 0.95; g.lineWidth = 9 * (1 - k) + 2; g.beginPath(); g.arc(p.x, p.y, (p.r ?? 130) * (0.3 + k), 0, 7); g.stroke(); g.restore() }
}
function drawLabels(t, cam) {
  const k = u / cam.s
  for (let l of LABELS) {
    let a = ss(l.t0, l.t0 + 0.8, t) * (1 - ss(l.t1, l.t1 + 0.8, t)) * (1 - TXT.verseOn(t)); if (a <= 0.01) continue
    const region = l.style === 'region', route = l.style === 'route'; let fs = (l.size ?? (region ? 50 : route ? 24 : 34)) * k
    g.save(); g.font = `${route ? 'italic ' : ''}${fs}px AB`; g.letterSpacing = (region ? 14 : route ? 3 : 2) * k + 'px'
    const txt = region ? l.text.toUpperCase() : l.text; let tw = g.measureText(txt).width
    if (PORTRAIT && !l.rot && tw * cam.s > W * 0.88) { const f = W * 0.88 / (tw * cam.s); fs *= f; g.font = `${route ? 'italic ' : ''}${fs}px AB`; g.letterSpacing = (region ? 14 : route ? 3 : 2) * k * f + 'px'; tw = g.measureText(txt).width }   // dar kadrda uzun etiket kiçilir
    if (!l.rot) { // qismən kadrdan çıxan etiket kadr kənarından təhlükəsiz məsafəyə itələnir (tam kənardakılar toxunulmur)
      // kənardan az çıxan → tam görünür, içəri itələnir; çox çıxdıqca hamar solur (birdən yox olmur)
      const M = 36, tx = tw / 2 * cam.s, ty = fs * 0.6 * cam.s, hw = tx + M, hh2 = ty + M, sx = (l.x - cam.x) * cam.s + W / 2, sy0 = (l.y - cam.y) * cam.s + H / 2
      const ovx = Math.max(0, hw - sx, sx - (W - hw)), ovy = Math.max(0, hh2 - sy0)
      a *= (1 - ss(tx, tx * 2 + M, ovx)) * (1 - ss(ty, ty * 2 + M, ovy))
      if (a > 0.01) {
        const cx2 = clamp(sx, Math.min(hw, W / 2), Math.max(W - hw, W / 2)), cy2 = Math.max(sy0, hh2 + (PORTRAIT ? H * TOP_Y - M : 0))
        l = { ...l, x: cam.x + (cx2 - W / 2) / cam.s, y: cam.y + (cy2 - H / 2) / cam.s }
      }
    }
    if (!l.rot) { // bayraq qutusu ilə örtüşmə payı → etiket solur (bayraq hərəkət etdikcə hamar)
      const bx0 = l.x - tw / 2, bx1 = l.x + tw / 2, by0 = l.y - fs * 0.6, by1 = l.y + fs * 0.6
      for (const f of FLAGS) { const b = f.box, ox = Math.max(0, Math.min(bx1, b.x1) - Math.max(bx0, b.x0)), oy = Math.max(0, Math.min(by1, b.y1) - Math.max(by0, b.y0)); a *= 1 - 0.9 * f.a * clamp(ox * oy / ((bx1 - bx0) * (by1 - by0)) * 4) }
    }
    // altyazı zolağına düşən etiket solur
    const sy = (l.y - cam.y) * cam.s + H / 2; a *= 1 - ss(H * (CAP_Y - 0.06), H * CAP_Y, sy)
    if (a > 0.01) {
      g.globalAlpha = a * (region ? 0.72 : route ? 0.8 : 0.96); g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(l.x, l.y); if (l.rot) g.rotate(l.rot * Math.PI / 180)
      g.lineJoin = 'round'; g.lineWidth = (route ? 5 : 7) * k; g.strokeStyle = 'rgba(246,234,206,.88)'; g.strokeText(txt, 0, 0); g.fillStyle = region ? '#5a3f26' : route ? '#6a4c2c' : '#3b2814'; g.fillText(txt, 0, 0)
    }
    g.restore()
  }
}
const lightAt = (t) => { const l = at(LIGHT, t, ['v']); return l ? l.v : 0 }   // 0 gündüz, 1 dan / qürub, 2 gecə
function drawLight(t, cam) {
  const v = lightAt(t); if (v <= 0.01) return
  const night = clamp(v - 1), dusk = clamp(v) * (1 - night)
  g.save(); g.globalCompositeOperation = 'multiply'
  if (dusk > 0) { g.fillStyle = `rgba(238,168,108,${0.42 * dusk})`; g.fillRect(0, 0, W, H) }
  if (night > 0) { g.fillStyle = `rgba(52,72,128,${0.72 * night})`; g.fillRect(0, 0, W, H); g.fillStyle = `rgba(30,40,78,${0.22 * night})`; g.fillRect(0, 0, W, H) }
  g.restore()
  if (night > 0.05 && FIRES.length) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.setTransform(cam.s, 0, 0, cam.s, W / 2 - cam.x * cam.s, H / 2 - cam.y * cam.s)
    FIRES.forEach((f, i) => { const out = f.t1 != null ? 1 - ss(f.t1, f.t1 + 1.5, t) : 1; if (out <= 0.01) return; const fl = (0.82 + 0.18 * Math.sin(t * 9 + i * 3.1) * Math.sin(t * 5.3 + i)) * out, r = (f.r ?? 110) * fl, gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, r); gr.addColorStop(0, `rgba(255,200,110,${0.95 * night})`); gr.addColorStop(0.22, `rgba(255,135,45,${0.5 * night})`); gr.addColorStop(1, 'rgba(255,100,20,0)'); g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.fill() })
    g.restore()
  }
}

window.draw = (t, q = 0.93) => {
  const cam = camAt(t)
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2a1e12'; g.fillRect(0, 0, W, H)
  g.setTransform(cam.s, 0, 0, cam.s, W / 2 - cam.x * cam.s, H / 2 - cam.y * cam.s)
  g.imageSmoothingQuality = 'high'; g.drawImage(terr, 0, 0)
  const day = 1 - clamp(lightAt(t) - 0.6)
  if (day > 0.02) { g.globalAlpha = day; g.imageSmoothingQuality = 'low'; g.drawImage(clouds, -t * 13, 0, CLW * CS, CLH * CS); g.imageSmoothingQuality = 'high'; g.globalAlpha = 1 }
  FLAGS = []
  drawRegions(t); drawCorridors(t)
  drawArrows(t); drawGroups(t, cam); drawDust(t); drawPulses(t); drawLabels(t, cam)
  const quiet = 1 - TXT.verseOn(t)   // ayə / tərcümə ekranda olanda xəritə yazıları görünmür
  if (quiet > 0.01) for (const f of FLAGS) flag(f.box, f.col, f.a * quiet, t)
  g.setTransform(1, 0, 0, 1, 0, 0)
  drawLight(t, cam)
  drawWind(t)
  g.globalCompositeOperation = 'soft-light'; g.drawImage(grade, 0, 0); g.globalCompositeOperation = 'source-over'
  g.drawImage(vig, 0, 0)
  TXT.drawText(t)
  return out.toDataURL('image/jpeg', q)
}
window.ready = true
