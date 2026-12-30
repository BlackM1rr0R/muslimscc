// Universal ayə filmi — KİNEMATİK 3D MÖVZU SİSTEMİ (render.mjs idarə edir). window.draw(t) → JPEG data URL.
// Badr mühərrikini (film.js) təkrar işlədir: prosedural terrain() + fbm küyü, səma şeyderi (dawn/sun), kamera near/orbit,
// işıq zərrələri. film.json-dakı `theme` sahəsi səhnəni seçir. Hamısı qaydalara uyğun:
//   REAL XƏRİTƏ/DEM YOX (relyef proseduraldır), CANLI VARLIQ YOX (insan/heyvan/mələk), QOŞUN/SİLAH/DÖYÜŞ YOX, MUSİQİ YOX.
// Mövzular: dawn (gecə→gün doğuşu, dağlar), cosmos (ulduz/dumanlıq), water (yağış+işıq), mountains (gündüz dağlar),
//   desert (qum təpələri), sea (qızıl saatda sakit dəniz), garden (abstrakt yaşıl vadi, yalnız bitki siluetləri).
// Bütün yazılar film.json-dan gəlir (saytın öz, mənbəli mətni); burada heç bir dini mətn yoxdur.
/* global document, window, OffscreenCanvas */
import * as THREE from 'three'
import { createWorld } from '/themes3d.js'
import { makeFx } from '/fx.js'

const F = await (await fetch('/film.json')).json()
const { W, H } = F, V = H > W, S = F.time, THEME = F.theme || 'dawn'
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.22
const out = document.getElementById('out'); out.width = W; out.height = H
const g = out.getContext('2d')
await Promise.all(['AQ', 'AB', 'MI', 'MS'].map((f) => document.fonts.load(`40px ${f}`)))

// ── 3D dünyalar: themes3d.js (kolleksiya filmi ilə ortaq) — Short 3 PLANDAN ibarətdir: A (əsas mövzu) → B (qoşa mövzu) → A (başqa bucaq),
// planlar arasında ~1.2 s yumşaq keçid (iki dünya üst-üstə + qısa işıq parıltısı). Kamera hər planda fasiləsiz hərəkətdədir (dolly / orbit / crane).
const PAIR = { dawn: 'sea', garden: 'water', desert: 'cosmos', mountains: 'dawn', sea: 'cosmos', cosmos: 'dawn', water: 'garden' }
const THEME_B = PAIR[THEME] || 'cosmos'
const WA = createWorld(THREE, THEME, S, { W, H, V, renderer }), WB = createWorld(THREE, THEME_B, S, { W, H, V, renderer })
const T_B = S.trans, T_C = S.voice + (S.outro - S.voice) * 0.5, XF = 1.2   // B planı: tərcümədən diktorun ortasına qədər
const mixB = (t) => ss(T_B - XF / 2, T_B + XF / 2, t) * (1 - ss(T_C - XF / 2, T_C + XF / 2, t))
const layer = new OffscreenCanvas(W, H), lyr = layer.getContext('2d')
function paint(w, t, ctx) {
  const sh = w.shots.find((x) => t < x[1]) || w.shots.at(-1)
  w.world(t, sh, true); ctx.drawImage(renderer.domElement, 0, 0)
  const c = w.cam, { dawn, dir } = w.light(t), v = new THREE.Vector3().copy(c.position).addScaledVector(dir, 300).project(c)
  return { dawn, sun: { sx: (v.x + 1) / 2 * W, sy: (1 - v.y) / 2 * H, behind: v.z > 1 }, px: c.position.x * 0.5, py: c.position.y * 0.5 }
}
const FX = makeFx(g, W, H)

// ── Yazı (film.js phrase/wrap/line/pill — bütün mövzularda eyni mətn qatı) ──
const u = Math.min(W, H) / 1080, GOLD = '#ffd27a'
const wrapTo = (words, max) => { const lines = [[]]; for (const w of words) { const l = lines.at(-1); if (l.length && g.measureText([...l, w].join(' ')).width > max) lines.push([w]); else l.push(w) } return lines }
const wrap = (words, max) => { let best = wrapTo(words, max); const n = best.length; for (let m = max * 0.96; n > 1 && m > max * 0.4; m *= 0.96) { const l = wrapTo(words, m); if (l.length > n) break; best = l } return best }
// Verilən zonaya (maxH hündürlük, max en) sığışacaq ən böyük şrift ölçüsünü tap — uzun ayələrdə mətni kiçildir.
const fit = (words, { font, max, maxH, lh, start, min, rtl = false }) => {
  for (let size = start; size > min; size -= 2) {
    g.save(); g.font = size + 'px ' + font; g.letterSpacing = rtl ? '0px' : (-size * 0.022) + 'px'
    const n = wrap(words, max).length; g.restore()
    if (n * size * lh <= maxH) return size
  }
  return min
}
function phrase(words, starts, end, t, { y, size, font = 'MS', rtl = false, lh = 1.22, op = 1, max = W * 0.84, solo = GOLD }) {
  if (op <= 0) return
  g.save(); g.font = size + 'px ' + font; g.letterSpacing = rtl ? '0px' : (-size * 0.022) + 'px'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.direction = rtl ? 'rtl' : 'ltr'
  const lines = wrap(words, max), sp = g.measureText(' ').width * (rtl ? 1 : 1.3); let n = 0, yy = y - (lines.length - 1) * size * lh / 2
  for (const l of lines) {
    const ws = l.map((w) => g.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (l.length - 1); let x = W / 2 + (rtl ? tot / 2 : -tot / 2)
    l.forEach((w, i) => {
      const a = starts[n], b = starts[n + 1] ?? end, inn = ss(a - 0.14, a + 0.16, t), cur = inn * (1 - ss(b - 0.03, b + 0.16, t)), all = ss(starts[0] - 0.22, starts[0] + 0.06, t); n++
      const pre = ss(starts[0] - 0.3, a - 0.14, t) // söz gəlməmiş: solğun "kölgə" kimi görünür, sonra bulanıqdan aydına çıxır
      g.save(); g.translate(x + (rtl ? -1 : 1) * ws[i] / 2, yy + (1 - all) * size * 0.25 + (1 - inn) * size * 0.3); const z = (0.93 + 0.07 * inn) * (1 + cur * (0.03 + 0.012 * Math.sin(t * 9))); g.scale(z, z)
      const al = op * all * lerp(rtl ? 0.32 : 0.4, 1, inn) * lerp(0.55, 1, Math.max(pre, inn)); g.shadowColor = 'rgba(4,8,18,.85)'; g.shadowBlur = size * 0.42; g.shadowOffsetY = size * 0.03; g.fillStyle = '#fff'
      if (inn > 0.02 && inn < 0.97) { // "bulanıqdan aydına": yayılmış kölgə surətləri yığılır (ctx.filter blur CPU-da çox bahalıdır)
        const d = (1 - inn) * size * 0.09; g.globalAlpha = al * 0.4; g.fillText(w, -d, 0); g.fillText(w, d, 0); g.fillText(w, 0, -d * 0.6); g.globalAlpha = al * inn; g.fillText(w, 0, 0)
      } else { g.globalAlpha = al; g.fillText(w, 0, 0); g.fillText(w, 0, 0) }
      if (cur > 0.02) { g.globalAlpha = op * cur; g.shadowColor = rtl ? 'rgba(255,190,80,.9)' : 'rgba(255,200,110,.55)'; g.shadowBlur = size * (rtl ? 0.7 : 0.5); g.shadowOffsetY = 0; g.fillStyle = solo; g.fillText(w, 0, 0) }
      g.restore(); x += (rtl ? -1 : 1) * (ws[i] + sp)
    }); yy += size * lh
  }
  g.restore()
}
function line(text, { y, size, font = 'MI', color = '#fff', op = 1, sp = 0, max = W * 0.86 }) {
  if (op <= 0) return
  g.save(); g.font = size + 'px ' + font; g.letterSpacing = sp + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = op; g.fillStyle = color; g.shadowColor = 'rgba(4,8,18,.8)'; g.shadowBlur = size * 0.5
  wrap(text.split(' '), max).forEach((l, i) => g.fillText(l.join(' '), W / 2 + sp / 2, y + i * size * 1.4)); g.restore()
}
// başlıq üzərindən keçən yumşaq işıq zolağı (ilk saniyələr)
function sweep(y, t) {
  const k = ss(0.6, 2.4, t); if (k <= 0 || k >= 1) return
  const x = lerp(-W * 0.3, W * 1.3, k), gr = g.createLinearGradient(x - 160 * u, 0, x + 160 * u, 0)
  gr.addColorStop(0, 'rgba(255,240,210,0)'); gr.addColorStop(0.5, 'rgba(255,240,210,.35)'); gr.addColorStop(1, 'rgba(255,240,210,0)')
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(0, y - 30 * u, W, 60 * u); g.restore()
}
function pill(text, y, op) {
  if (op <= 0) return
  const s = 30 * u; g.save(); g.font = s + 'px MS'; const w = g.measureText(text).width + s * 2.2, h = s * 2.1; g.globalAlpha = op; g.beginPath(); g.roundRect(W / 2 - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = 'rgba(10,16,30,.5)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5 * u; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, y + s * 0.04); g.restore()
}

const small = new OffscreenCanvas(W / 6 | 0, H / 6 | 0), sg = small.getContext('2d')
window.draw = (t, q = 0.93) => {
  // Hərəkət bulanıqlığı (2 alt-kadr) əvəzinə: 2–3 plan + keçid + atmosfer qatları (CPU render vaxtı eyni qalır)
  const m = mixB(t); let vA = null, vB = null
  if (m < 1) vA = paint(WA, t, g)
  if (m > 0) { vB = paint(WB, t, m < 1 ? lyr : g); if (m < 1) { g.globalAlpha = m; g.drawImage(layer, 0, 0); g.globalAlpha = 1 } }
  if (m > 0 && m < 1) { g.fillStyle = `rgba(255,236,200,${(0.14 * Math.sin(m * Math.PI)).toFixed(3)})`; g.globalCompositeOperation = 'lighter'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over' }
  if (vA && m < 1) FX(t, THEME, vA, 1 - m)
  if (vB && m > 0) FX(t, THEME_B, vB, m)
  g.filter = 'contrast(1.12) saturate(1.12)'; g.drawImage(out, 0, 0); g.filter = 'none'
  sg.filter = 'brightness(.72) contrast(2.3) blur(7px)'; sg.drawImage(out, 0, 0, small.width, small.height); sg.filter = 'none'
  g.globalAlpha = 0.26; g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1
  const band = (stops) => { const r = g.createLinearGradient(0, 0, 0, H); for (const [p, a] of stops) r.addColorStop(p, 'rgba(6,10,22,' + a + ')'); g.fillStyle = r; g.fillRect(0, 0, W, H) }
  band([[0, 0.52], [0.24, 0.3], [0.5, 0.22], [0.78, 0.36], [1, 0.58]])
  const vt = t - S.audio, vo = 1 - ss(S.voice - 0.3, S.voice, t), end = ss(S.outro, S.outro + 0.5, t)
  const top = H * (V ? 0.115 : 0.075)
  if (end < 1) { line(F.head, { y: top, size: 27 * u, font: 'MS', sp: (4 + 16 * (1 - ss(0.1, 1.8, t))) * u, color: '#f3e6c8', op: 0.92 * ss(0.05, 0.9, t) * (1 - end) }); sweep(top, t); pill(F.verse.ref, top + 62 * u, vo * (1 - end)); pill(F.tafsir.ref, top + 62 * u, (1 - vo) * (1 - end)) }
  // ── Ayə (ərəbcə, tilavətlə sözbəsöz) — YUXARI zona, tək (tərcümə hələ görünmür) ──
  const arMaxW = W * 0.9, arZoneH = H * (V ? 0.50 : 0.46), arY = H * (V ? 0.42 : 0.44)
  const arFade = 1 - ss(S.trans - 0.25, S.trans + 0.05, t) // tərcümədən əvvəl solur
  F.verse.phrases.forEach((pp, i) => {
    const nx = F.verse.phrases[i + 1], a = pp.from - 0.3, b = nx ? nx.from - 0.3 : (S.verseEnd - S.audio) + 0.35
    if ((vt < a && i > 0) || vt >= b) return
    const op = ss(a, a + 0.35, vt) * (1 - ss(b - 0.3, b, vt)) * arFade, tt = i ? vt : vt + 0.3 * (1 - ss(0, 0.5, vt))
    if (op <= 0) return
    const arSize = u * fit(pp.ar, { font: 'AQ', max: arMaxW, maxH: arZoneH, lh: 1.75, start: V ? 150 : 150, min: 88, rtl: true })
    phrase(pp.ar, pp.arStarts, pp.to, tt, { y: arY, size: arSize, font: 'AQ', rtl: true, lh: 1.75, op, max: arMaxW })
  })
  // ── Tərcümə (Saheeh International) — ərəbcə bitəndən SONRA, tək; ORTA zona, avto-ölçü ──
  if (t >= S.trans - 0.1 && t < S.voice) {
    const enAll = F.verse.phrases.flatMap((pp) => pp.en), enMaxW = W * (V ? 0.84 : 0.72), enZoneH = H * (V ? 0.50 : 0.46), enLh = 1.3
    const twin = Math.max(0.1, S.voice - S.trans), estep = Math.min(0.3, twin * 0.72 / enAll.length)
    const op = ss(S.trans, S.trans + 0.4, t) * (1 - ss(S.voice - 0.5, S.voice - 0.15, t))
    const enSize = u * fit(enAll, { font: 'MS', max: enMaxW, maxH: enZoneH, lh: enLh, start: V ? 74 : 70, min: 40 })
    phrase(enAll, enAll.map((_, j) => j * estep), twin, t - S.trans, { y: H * 0.5, size: enSize, lh: enLh, op, max: enMaxW })
  }
  const nar = t - S.voice
  for (const c of F.tafsir.chunks) if (nar >= c.from - 0.1 && nar < c.to) phrase(c.words, c.starts, c.end, nar, { y: H * (V ? 0.52 : 0.82), size: u * (V ? 72 : 64), op: 1 - ss(c.to - 0.12, c.to, nar), max: W * (V ? 0.82 : 0.76) })
  if (end > 0) {
    g.fillStyle = 'rgba(6,10,22,' + 0.5 * end + ')'; g.fillRect(0, 0, W, H)
    line(F.brand, { y: H * 0.4, size: 112 * u, font: 'MS', sp: -3 * u, op: end }); line(F.url, { y: H * 0.4 + 100 * u, size: 38 * u, color: GOLD, op: end })
    F.credit.forEach((c, i) => line(c, { y: H * (V ? 0.6 : 0.72) + i * 42 * u, size: 25 * u, color: '#d9d4ca', op: end }))
  }
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, H - 6 * u, W, 6 * u); g.fillStyle = GOLD; g.fillRect(0, H - 6 * u, W * clamp(t / S.total), 6 * u)
  return out.toDataURL('image/jpeg', q)
}
window.ready = true
