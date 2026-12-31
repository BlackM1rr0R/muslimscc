// Universal ayə filmi — KİNO MÜHƏRRİKİ (render.mjs idarə edir). window.draw(t) → JPEG data URL.
// Mənzərə: /cinema.js (eroziyalı dağlar, bulud dənizi, qum təpələri, dalğalı dəniz, yağışlı göl, çəmən, Süd Yolu) — hər mövzu 4 fərqli plan,
// planlar ~7–9 s, arada bulud-pərdə keçidi, kamera daim hərəkətdədir. Mətn qatı: burada (söz-söz işıqlanan ərəbcə → tərcümə → diktor).
// Qaydalar: REAL XƏRİTƏ YOX, CANLI VARLIQ YOX, QOŞUN / SİLAH YOX, EMBLEM YOX, MUSİQİ YOX.
// Bütün yazılar film.json-dan gəlir (saytın öz, mənbəli mətni); burada heç bir dini mətn yoxdur.
// Hər kadr yalnız t-dən asılıdır (deterministik) — kadrlar paralel səhifələrdə çəkilir.
/* global document, window, OffscreenCanvas */
import * as THREE from 'three'
import { createCinema, SHOTS } from '/cinema.js'

const F = await (await fetch('/film.json')).json()
const { W, H } = F, V = H > W, S = F.time, THEME = SHOTS[F.theme] ? F.theme : 'dawn'
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }

const out = document.getElementById('out'); out.width = W; out.height = H
const g = out.getContext('2d')
await Promise.all(['AQ', 'AB', 'MI', 'MS'].map((f) => document.fonts.load(`40px ${f}`)))

// ── Planlar: kəsiklər mətnin mərhələlərinə düşür (tərcümə, diktor); uzun mərhələ bərabər hissələrə bölünür ──
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
const SEED = (hash(F.seed || F.verse.ref) % 9973) + 1
const CINE = createCinema(THREE, renderer, { W, H, seed: SEED })
const XF = 1.1, CUTS = (() => {
  const marks = [0, S.trans, S.voice, S.outro - 0.2], c = [0]
  for (let i = 0; i < 3; i++) { const a = marks[i], b = marks[i + 1], n = Math.max(1, Math.round((b - a) / 7.6)); for (let k = 1; k <= n; k++) c.push(a + (b - a) * k / n) }
  for (let i = c.length - 2; i > 0; i--) if (c[i + 1] - c[i] < 3.6 || c[i] - c[i - 1] < 3.6) c.splice(i, 1)   // çox qısa plan yoxdur
  return [...c.slice(0, -1), S.total + XF]
})()
// Planların sırası toxumdan: dan / yağış / kosmos öz ardıcıllığını (gecə→səhər, yağış→açılma) saxlayır, qalanlarda ilk üç plan yer dəyişir
const ORDER = ['dawn', 'water', 'cosmos'].includes(THEME) ? [0, 1, 2, 3] : [[0, 1, 2, 3], [1, 0, 2, 3], [2, 1, 0, 3]][(SEED / 7 | 0) % 3]
const plans = CUTS.slice(0, -1).map((a, i) => ({ a, b: CUTS[i + 1], d: SHOTS[THEME][ORDER[i % 4]], sd: SEED + 101 * i, s: null }))
const plan = (i) => { const p = plans[i]; p.s ||= CINE.build(p.d, p.sd); return p }
const kOf = (p, t) => clamp((t - p.a + XF / 2) / (p.b - p.a + XF))
function paint(t) {
  let i = plans.findIndex((p) => t < p.b); if (i < 0) i = plans.length - 1
  let j = null, m = 0
  if (i + 1 < plans.length && t > plans[i].b - XF / 2) { j = i + 1; m = ss(plans[i].b - XF / 2, plans[i].b + XF / 2, t) } else if (i > 0 && t < plans[i].a + XF / 2) { j = i; i -= 1; m = ss(plans[j].a - XF / 2, plans[j].a + XF / 2, t) }
  const A = plan(i), B = j != null ? plan(j) : null
  CINE.render({ s: A.s, k: kOf(A, t) }, B && { s: B.s, k: kOf(B, t) }, m, t)
}

// ── Yazı ──
const u = Math.min(W, H) / 1080, GOLD = '#ffd27a'
const wrapTo = (words, max) => { const lines = [[]]; for (const w of words) { const l = lines.at(-1); if (l.length && g.measureText([...l, w].join(' ')).width > max) lines.push([w]); else l.push(w) } return lines }
const wrap = (words, max) => { let best = wrapTo(words, max); const n = best.length; for (let m = max * 0.96; n > 1 && m > max * 0.4; m *= 0.96) { const l = wrapTo(words, m); if (l.length > n) break; best = l } return best }
// Verilən zonaya (maxH hündürlük, max en) sığışacaq ən böyük şrift ölçüsünü tap — uzun ayələrdə mətni kiçildir.
const fits = new Map()
const fit = (key, words, { font, max, maxH, lh, start, min, rtl = false }) => {
  if (fits.has(key)) return fits.get(key)
  let size = start
  for (; size > min; size -= 2) {
    g.save(); g.font = size + 'px ' + font; g.letterSpacing = rtl ? '0px' : (-size * 0.02) + 'px'
    const n = wrap(words, max).length; g.restore()
    if (n * size * lh <= maxH) break
  }
  fits.set(key, size); return size
}
const sprites = new Map()
function sprite(w, size, font, rtl, gold) {
  const key = `${w}|${size}|${font}|${gold}`; let c = sprites.get(key)
  if (!c) {
    const px = size * 0.9, cw = Math.ceil(g.measureText(w).width + px * 2), ch = Math.ceil(size * 3.2); c = new OffscreenCanvas(cw, ch); const x = c.getContext('2d')
    x.font = size + 'px ' + font; x.letterSpacing = rtl ? '0px' : (-size * 0.02) + 'px'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = rtl ? 'rtl' : 'ltr'; x.translate(cw / 2, ch / 2)
    if (gold) { x.shadowColor = 'rgba(255,186,84,.85)'; x.shadowBlur = size * 0.5; x.fillStyle = GOLD } else { x.shadowColor = 'rgba(3,6,14,.9)'; x.shadowBlur = size * 0.36; x.shadowOffsetY = size * 0.03; x.fillStyle = '#fffaf0' }
    x.fillText(w, 0, 0); sprites.set(key, c)
  }
  g.drawImage(c, -c.width / 2, -c.height / 2)
}
function phrase(words, starts, end, t, { y, size, font = 'MS', rtl = false, lh = 1.22, op = 1, max = W * 0.84 }) {
  if (op <= 0) return 0
  // sözlər kölgə / parıltı ilə bir dəfə kətana çəkilir, kadrda yalnız şəkil kimi qoyulur (shadowBlur CPU render-də çox bahalıdır)
  g.save(); g.font = size + 'px ' + font; g.letterSpacing = rtl ? '0px' : (-size * 0.02) + 'px'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.direction = rtl ? 'rtl' : 'ltr'
  const lines = wrap(words, max), sp = g.measureText(' ').width * (rtl ? 1 : 1.3); let n = 0, yy = y - (lines.length - 1) * size * lh / 2
  for (const l of lines) {
    const ws = l.map((w) => g.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (l.length - 1); let x = W / 2 + (rtl ? tot / 2 : -tot / 2)
    l.forEach((w, i) => {
      // söz gəlməmiş solğun, gəldikcə aşağıdan yüngülcə qalxıb işıqlanır; oxunan söz qızılı parıltı ilə
      const a = starts[n], b = starts[n + 1] ?? end, inn = ss(a - 0.16, a + 0.2, t), cur = inn * (1 - ss(b - 0.03, b + 0.28, t)), all = ss(starts[0] - 0.24, starts[0] + 0.1, t); n++
      g.save(); g.translate(x + (rtl ? -1 : 1) * ws[i] / 2, yy + (1 - all) * size * 0.2 + (1 - inn) * size * (rtl ? 0.06 : 0.1)); const z = 1 + cur * 0.022; g.scale(z, z)
      g.globalAlpha = op * all * lerp(rtl ? 0.4 : 0.46, 1, inn); sprite(w, size, font, rtl, 0)
      if (cur > 0.02) { g.globalAlpha = op * cur; sprite(w, size, font, rtl, 1) }
      g.restore(); x += (rtl ? -1 : 1) * (ws[i] + sp)
    }); yy += size * lh
  }
  g.restore(); return lines.length * size * lh
}
// Kölgəli sətir: mətn dəyişmir → bir dəfə kətana çəkilir, sonra yalnız şəffaflığı / yeri dəyişir
function line(text, { y, size, font = 'MI', color = '#fff', op = 1, sp = 0, max = W * 0.86, lh = 1.4 }) {
  if (op <= 0) return
  const key = `${text}|${size}|${font}|${color}`; let c = sprites.get(key)
  if (!c) {
    g.save(); g.font = size + 'px ' + font; g.letterSpacing = sp + 'px'; const ls = wrap(text.split(' '), max); g.restore()
    c = new OffscreenCanvas(W, Math.ceil(size * (2.4 + (ls.length - 1) * lh))); const x = c.getContext('2d'); x.font = size + 'px ' + font; x.letterSpacing = sp + 'px'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color; x.shadowColor = 'rgba(3,6,14,.85)'; x.shadowBlur = size * 0.5
    ls.forEach((l, i) => x.fillText(l.join(' '), W / 2 + sp / 2, size * 1.2 + i * size * lh)); sprites.set(key, c)
  }
  g.globalAlpha = op; g.drawImage(c, 0, y - size * 1.2); g.globalAlpha = 1
}
// Nişan (chip): xəritə Short-larındakı ilə eyni üslub; gold — "Ramadan · Day N"
function pill(text, y, op, gold = false) {
  if (op <= 0) return
  const s = 26 * u; g.save(); g.font = s + 'px MS'; g.letterSpacing = gold ? 1.5 * u + 'px' : '0px'; const w = g.measureText(text).width + s * 2.2, h = s * 2.1; g.globalAlpha = op; g.beginPath(); g.roundRect(W / 2 - w / 2, y - h / 2, w, h, h / 2)
  g.fillStyle = gold ? 'rgba(38,24,6,.62)' : 'rgba(10,14,26,.55)'; g.fill(); g.strokeStyle = gold ? 'rgba(255,210,122,.75)' : 'rgba(255,240,214,.3)'; g.lineWidth = (gold ? 2 : 1.5) * u; g.stroke(); g.fillStyle = gold ? '#ffe2a6' : '#fff6e4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, y + s * 0.04); g.restore()
}
// Mətn arxası: səhnənin öz son emalında tündləşdirmə (cinema.js shade) — rəng çaları qalır, boz pərdə görünmür, əlavə qat yoxdur
const shade = (stops, a) => { if (a > 0) for (let i = 0; i < 17; i++) { const y = i / 16, j = Math.max(1, stops.findIndex(([p]) => p >= y)), [p0, o0] = stops[j - 1], [p1, o1] = stops[j], v = lerp(o0, o1, (y - p0) / (p1 - p0)) * a; CINE.shade[i] = 1 - (1 - CINE.shade[i]) * (1 - v) } }

const label = F.series ? `Ramadan · Day ${F.series}` : null, enAll = F.verse.phrases.flatMap((p) => p.en), INTRO = S.intro ?? 0
window.draw = (t, q = 0.93) => {
  const vt = t - S.audio, end = ss(S.outro, S.outro + 0.6, t), top = H * (V ? 0.082 : 0.07)
  const ar = ss(INTRO - 0.4, INTRO + 0.3, t) * (1 - ss(S.voice - 0.5, S.voice + 0.1, t)), nr = ss(S.voice - 0.3, S.voice + 0.2, t) * (1 - end), ti = ss(0, 0.35, t) * (1 - ss(INTRO - 0.35, INTRO + 0.05, t))
  CINE.shade.fill(0)
  if (!F.bare) {
    shade([[0, 0.5], [0.16, 0.12], [0.5, 0], [1, 0.12]], 1)                                                 // yuxarı nişanlar
    shade([[0, 0], [0.26, 0.1], [0.44, 0.5], [0.62, 0.1], [1, 0]], INTRO > 0 ? ti : 0)                       // giriş adı
    shade([[0, 0.05], [0.18, 0.34], [0.42, 0.46], [0.68, 0.34], [0.9, 0.1], [1, 0]], ar)                     // ayə / tərcümə arxası
    shade([[0, 0], [0.56, 0], [0.7, 0.5], [0.84, 0.66], [1, 0.5]], nr)                                       // diktor zolağı
    shade([[0, 0.62], [1, 0.62]], end)                                                                       // son kadr
  }
  paint(t); g.imageSmoothingQuality = 'medium'; g.drawImage(renderer.domElement, 0, 0, W, H)
  if (F.bare) return out.toDataURL('image/jpeg', q)   // --bare: yalnız səhnə (önizləmə)

  // ── Giriş: böyük ad (ilk ~2 s) ──
  if (INTRO > 0 && t < INTRO + 0.2) {
    const a = ti, z = 18 * u * (1 - ss(0, 0.9, t))
    if (label) { line('RAMADAN', { y: H * 0.375 + z, size: 40 * u, font: 'MS', sp: 16 * u, color: GOLD, op: a }); line(`Day ${F.series}`, { y: H * 0.44 + z * 0.6, size: 120 * u, font: 'AB', op: a }) }
    line(`Surah ${F.surah || ''}`.trim(), { y: H * (label ? 0.515 : 0.43) + z * 0.4, size: (label ? 58 : 92) * u, font: 'AB', op: a }); line(F.verse.ref, { y: H * (label ? 0.553 : 0.5) + z * 0.3, size: 32 * u, font: 'MS', sp: 2 * u, color: '#f3e6c8', op: a * 0.95 })
  }
  // ── Yuxarı nişanlar ──
  const hd = ss(INTRO - 0.1, INTRO + 0.4, t) * (1 - end), sec = F.tafsir.chunks.find((c) => t - S.voice < c.to) || F.tafsir.chunks.at(-1), y2 = label ? top + 68 * u : top
  if (label) pill(label, top, hd, true)
  const vo = 1 - ss(S.voice - 0.35, S.voice - 0.05, t); pill(`${F.surah ? `Surah ${F.surah} · ` : ''}${F.verse.ref}`, y2, hd * vo)
  // ── Ayə (ərəbcə, tilavətlə sözbəsöz) ──
  const arFade = 1 - ss(S.trans - 0.3, S.trans + 0.05, t)
  F.verse.phrases.forEach((pp, i) => {
    const nx = F.verse.phrases[i + 1], a = pp.from - 0.3, b = nx ? nx.from - 0.25 : S.verseEnd - S.audio + 0.4
    if (vt < a || vt >= b) return
    const op = ss(a, a + 0.35, vt) * (1 - ss(b - 0.3, b, vt)) * arFade; if (op <= 0) return
    const o = { font: 'AQ', max: W * (V ? 0.8 : 0.66), lh: 1.8, rtl: true }, size = u * fit('ar' + i, pp.ar, { ...o, maxH: H * (V ? 0.42 : 0.5), start: 88, min: 46 })
    phrase(pp.ar, pp.arStarts, pp.to, vt, { ...o, y: H * (V ? 0.46 : 0.5), size, op })
  })
  // ── Tərcümə (Saheeh International) — ərəbcə bitəndən SONRA, tək ──
  if (t >= S.trans - 0.1 && t < S.voice) {
    const twin = Math.max(0.1, S.voice - S.trans), st = Math.min(0.3, twin * 0.66 / enAll.length), op = ss(S.trans, S.trans + 0.4, t) * (1 - ss(S.voice - 0.5, S.voice - 0.15, t))
    const o = { font: 'MS', max: W * (V ? 0.76 : 0.6), lh: 1.36 }, size = u * fit('en', enAll, { ...o, maxH: H * 0.4, start: 48, min: 30 })
    const hh = phrase(enAll, enAll.map((_, j) => 0.1 + j * st), 0.2 + enAll.length * st, t - S.trans, { ...o, y: H * 0.46, size, op })
    line(`${F.verse.ref} · Saheeh International`, { y: H * 0.46 + hh / 2 + 46 * u, size: 26 * u, font: 'MS', color: GOLD, sp: 1.5 * u, op: op * 0.95 })
  }
  // ── Diktor: mənbə + söz-söz hissələr (xəritə Short-larındakı kimi aşağı zolaqda) ──
  const nar = t - S.voice
  if (nr > 0) line(sec.ref || F.tafsir.ref, { y: H * (V ? 0.7 : 0.765), size: 25 * u, font: 'MS', color: GOLD, sp: 1.5 * u, op: nr * 0.95 })
  for (const c of F.tafsir.chunks) if (nar >= c.from - 0.1 && nar < c.to) phrase(c.words, c.starts, c.end, nar, { y: H * (V ? 0.79 : 0.865), size: u * (V ? 50 : 44), op: (1 - ss(c.to - 0.12, c.to, nar)) * (1 - end), max: W * (V ? 0.86 : 0.76) })
  // ── Son kadr (xəritə filmləri ilə eyni quruluş) ──
  if (end > 0) {
    if (label) pill(label, H * 0.27, end, true)
    line(F.brand, { y: H * 0.36, size: 104 * u, font: 'MS', sp: -3 * u, op: end }); line(F.url, { y: H * 0.36 + 92 * u, size: 36 * u, color: GOLD, op: end })
    F.credit.forEach((c, i) => line(c, { y: H * 0.6 + i * 40 * u, size: 25 * u, color: '#e6dccb', op: end }))
  }
  g.save(); g.globalAlpha = 0.75 * (1 - end); g.font = `${24 * u}px MS`; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillStyle = '#fff4de'; g.fillText('muslims.cc', W - 34 * u, H - 26 * u); g.restore()
  g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, H - 5 * u, W, 5 * u); g.fillStyle = GOLD; g.fillRect(0, H - 5 * u, W * clamp(t / S.total), 5 * u)
  return out.toDataURL('image/jpeg', q)
}
window.plans = plans.map((p) => [p.a, p.b])
window.ready = true
