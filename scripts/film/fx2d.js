// Ayə Shorts üçün 2D ATMOSFER qatları (ayah-film.js; render.mjs /fx.js kimi verir) — 3D səhnənin ÜSTÜNDƏ, mətndən ƏVVƏL.
// Hamısı yalnız t-dən asılıdır (deterministik), heç bir mətn / canlı varlıq yoxdur:
//   rays    — günəş şüaları (günəşin ekrandakı proyeksiyasından), sky / su mövzuları
//   motes   — işıq zərrələri (bokeh), dərinlik qatları ilə parallaks (kamera hərəkətinə görə sürüşür)
//   rain    — ön planda yağış zolaqları + yerdə damla halqaları; uzaqda nadir ildırım parıltısı
//   sand    — qum küləyi (aşağı yarıda üfüqi axınlar)
//   aurora  — qütb parıltısı pərdələri + axan ulduzlar (kosmos)
//   spray   — dəniz sıçrayışı parıltıları (aşağı hissə)
// Bahalı qatlar (şüa, aurora) kiçik kətanda çəkilib böyüdülür — CPU render (CI swiftshader) üçün ucuz.
/* global OffscreenCanvas */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const h1 = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
const wr = (x) => x - Math.floor(x)

export const FX_OF = {
  dawn: ['rays', 'motes'], mountains: ['rays', 'motes'], desert: ['rays', 'sand'], garden: ['rays', 'motes'],
  water: ['rain'], sea: ['rays', 'spray', 'motes'], cosmos: ['aurora', 'motes'],
}

export function makeFx(g, W, H) {
  const u = Math.min(W, H) / 1080, lo = new OffscreenCanvas(W / 4 | 0, H / 4 | 0), lg = lo.getContext('2d'), LW = lo.width, LH = lo.height
  // kiçik kətan böyüdülərək çəkilir — böyütmə özü yumşaldır (tam ölçülü ctx.filter blur CPU render-də çox bahalıdır)
  const bloomUp = (alpha) => { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha; g.imageSmoothingQuality = 'high'; g.drawImage(lo, 0, 0, W, H); g.restore() }

  // günəş şüaları: ekrandakı (və ya kadrdan kənardakı) günəş nöqtəsindən fırlanan pərdə-şüalar
  function rays(t, a, view) {
    if (!view || view.dawn < 0.2) return
    const { sx, sy, behind } = view.sun; if (behind) return
    const x = sx / 4, y = sy / 4, R = Math.hypot(LW, LH) * 1.3, k = a * ss(0.2, 0.7, view.dawn) * (1 - ss(LH * 0.2, LH * 1.1, y))
    if (k <= 0.01) return
    lg.clearRect(0, 0, LW, LH); lg.save(); lg.translate(x, y)
    for (let i = 0; i < 22; i++) {
      const an = (i / 22) * Math.PI * 2 + t * 0.03 + Math.sin(t * 0.21 + i) * 0.04, w = 0.035 + h1(i) * 0.06, op = (0.25 + 0.75 * h1(i + 9)) * (0.6 + 0.4 * Math.sin(t * 0.7 + i * 1.7))
      const gr = lg.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, `rgba(255,226,170,${0.5 * op})`); gr.addColorStop(0.45, `rgba(255,200,130,${0.16 * op})`); gr.addColorStop(1, 'rgba(255,190,120,0)')
      lg.fillStyle = gr; lg.beginPath(); lg.moveTo(0, 0); lg.arc(0, 0, R, an - w, an + w); lg.closePath(); lg.fill()
    }
    const core = lg.createRadialGradient(0, 0, 0, 0, 0, LW * 0.35); core.addColorStop(0, 'rgba(255,236,190,.3)'); core.addColorStop(1, 'rgba(255,220,160,0)'); lg.fillStyle = core; lg.fillRect(-LW, -LH, LW * 2, LH * 2)
    lg.restore(); bloomUp(k * 0.3)
  }
  // işıq zərrələri: 3 dərinlik qatı; kamera yan hərəkəti (view.px) yaxın qatı daha çox sürüşdürür (parallaks)
  function motes(t, a, view, tint = '255,232,190') {
    g.save(); g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 46; i++) {
      const d = 0.35 + 0.65 * h1(i * 3.1), r = (6 + 34 * d * d) * u, sp = 0.006 + 0.02 * h1(i + 4)
      const x = wr(h1(i) + t * sp * (h1(i + 2) > 0.5 ? 1 : -1) + (view ? view.px * d * 0.04 : 0)) * (W + 2 * r) - r
      const y = wr(h1(i + 7) - t * sp * 0.6 + (view ? view.py * d * 0.02 : 0)) * (H + 2 * r) - r
      const op = a * (0.05 + 0.13 * d) * (0.5 + 0.5 * Math.sin(t * (0.6 + h1(i + 5)) + i))
      if (op <= 0.004) continue
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${tint},${op})`); gr.addColorStop(0.55, `rgba(${tint},${op * 0.45})`); gr.addColorStop(1, `rgba(${tint},0)`)
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    g.restore()
  }
  // yağış: yaxın zolaqlar (iri, sürətli) + yerdə halqalar + nadir ildırım parıltısı
  function rain(t, a) {
    g.save(); g.strokeStyle = 'rgba(210,228,250,1)'; g.lineCap = 'round'
    for (let i = 0; i < 150; i++) {
      const d = 0.4 + 0.6 * h1(i * 1.7), len = (40 + 90 * d) * u, sp = (1.1 + 1.4 * d) * H, x0 = h1(i) * (W + 200 * u) - 100 * u, y = wr(h1(i + 3) + t * sp / H) * (H + len) - len
      g.globalAlpha = a * (0.08 + 0.2 * d); g.lineWidth = (1 + 1.6 * d) * u; g.beginPath(); g.moveTo(x0 + y * 0.08, y); g.lineTo(x0 + (y + len) * 0.08, y + len); g.stroke()
    }
    g.strokeStyle = 'rgba(220,236,255,1)'
    for (let i = 0; i < 26; i++) {
      const per = 1.1 + h1(i + 11) * 0.9, ph = wr(t / per + h1(i + 13)), cyc = Math.floor(t / per + h1(i + 13)), x = h1(i * 7 + cyc) * W, y = H * (0.66 + 0.3 * h1(i * 5 + cyc + 1)), r = (8 + 50 * ph) * u * (0.6 + (y / H - 0.6))
      g.globalAlpha = a * 0.35 * (1 - ph); g.lineWidth = 1.6 * u; g.beginPath(); g.ellipse(x, y, r, r * 0.28, 0, 0, Math.PI * 2); g.stroke()
    }
    const L = 9.3, lt = t % L, fl = lt > 6.4 && lt < 6.75 ? (Math.sin((lt - 6.4) * 60) > 0 ? 1 : 0.4) * (1 - (lt - 6.4) / 0.35) : 0
    if (fl > 0) { g.globalAlpha = a * 0.22 * fl; g.fillStyle = '#dfe8ff'; g.fillRect(0, 0, W, H) }
    g.restore()
  }
  // qum küləyi: aşağı yarıda üfüqi axın xətləri və toz bulud ləkələri
  function sand(t, a) {
    g.save(); g.lineCap = 'round'
    for (let i = 0; i < 170; i++) {
      const d = 0.3 + 0.7 * h1(i * 2.3), len = (30 + 140 * d) * u, y = H * (0.45 + 0.55 * h1(i + 1)) + Math.sin(t * 2 + i) * 6 * u, x = wr(h1(i + 5) + t * (0.12 + 0.3 * d)) * (W + len * 2) - len
      g.globalAlpha = a * (0.05 + 0.16 * d); g.strokeStyle = 'rgb(240,214,170)'; g.lineWidth = (0.8 + 1.4 * d) * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x - len, y + len * 0.04); g.stroke()
    }
    for (let i = 0; i < 7; i++) {
      const x = wr(h1(i + 31) + t * 0.05) * (W * 1.6) - W * 0.3, y = H * (0.62 + 0.3 * h1(i + 33)), r = (180 + 160 * h1(i + 35)) * u
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(230,190,130,${a * 0.1})`); gr.addColorStop(1, 'rgba(230,190,130,0)'); g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    g.restore()
  }
  // qütb parıltısı: yuxarı yarıda dalğalanan şaquli pərdələr (yaşıl → firuzəyi → bənövşəyi) + axan ulduzlar
  function aurora(t, a) {
    lg.clearRect(0, 0, LW, LH)
    const bands = [[0.16, '80,255,170', 0.9], [0.24, '70,210,255', 0.7], [0.1, '190,110,255', 0.55]]
    bands.forEach(([yb, col, str], b) => {
      for (let x = 0; x <= LW; x += 2) {
        const q = x / LW, y = LH * (yb + 0.06 * Math.sin(q * 5.2 + t * 0.32 + b * 2) + 0.03 * Math.sin(q * 13 - t * 0.6 + b)), h = LH * (0.12 + 0.1 * (0.5 + 0.5 * Math.sin(q * 7 + t * 0.45 + b * 3)))
        const op = str * (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(q * 9 + t * 0.8 + b * 1.3), 2)) * ss(0, 0.12, q) * ss(1, 0.88, q)
        const gr = lg.createLinearGradient(0, y - h, 0, y + h * 0.15); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.75, `rgba(${col},${0.5 * op})`); gr.addColorStop(1, `rgba(${col},0)`)
        lg.fillStyle = gr; lg.fillRect(x, y - h, 2.2, h * 1.15)
      }
    })
    bloomUp(a * 0.75)
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'
    for (let i = 0; i < 3; i++) {
      const per = 5.5 + i * 2.3, ph = (t + i * 1.9) % per; if (ph > 0.9) continue
      const n = Math.floor((t + i * 1.9) / per), x0 = W * (0.15 + 0.7 * h1(n * 3 + i)), y0 = H * (0.06 + 0.25 * h1(n * 5 + i)), k = ph / 0.9, L = 260 * u, dx = -0.8, dy = 0.45
      const x = x0 + dx * L * 1.6 * k, y = y0 + dy * L * 1.6 * k, gr = g.createLinearGradient(x, y, x - dx * L, y - dy * L)
      gr.addColorStop(0, `rgba(255,255,255,${a * 0.9 * Math.sin(k * Math.PI)})`); gr.addColorStop(1, 'rgba(255,255,255,0)')
      g.strokeStyle = gr; g.lineWidth = 2.6 * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x - dx * L, y - dy * L); g.stroke()
    }
    g.restore()
  }
  // dəniz sıçrayışı: aşağıda yanıb-sönən parıltılar və yüngül köpük dumanı
  function spray(t, a) {
    g.save(); g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 90; i++) {
      const per = 0.9 + h1(i + 2) * 1.4, ph = wr(t / per + h1(i)), n = Math.floor(t / per + h1(i)), x = h1(i * 3 + n) * W, y0 = H * (0.72 + 0.26 * h1(i * 7 + n)), y = y0 - Math.sin(ph * Math.PI) * 60 * u * (0.5 + h1(i + 9)), r = (2 + 5 * h1(i + 4)) * u
      g.globalAlpha = a * 0.55 * Math.sin(ph * Math.PI); g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
    }
    g.restore()
  }
  const FN = { rays, motes, rain, sand, aurora, spray }
  /** view: { dawn, sun:{sx,sy,behind}, px, py } — 3D kameradan; a — qatın ümumi şəffaflığı (keçid zamanı qarışdırmaq üçün) */
  return (t, theme, view, a = 1) => { for (const k of FX_OF[theme] || ['motes']) FN[k](t, a, view, theme === 'cosmos' ? '180,210,255' : undefined) }
}
