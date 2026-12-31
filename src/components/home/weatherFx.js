// ═══════════════════════════════════════════════════════
// weatherFx — hava effekti (canvas): hər damcı / qar dənəsi ayrıca hissəcikdir (2026-12-31).
// Əvvəl təkrarlanan CSS naxışı idi — plitələrin birləşmə yeri «kvadrat» kimi görünürdü.
//
//   fxLevel(code, kind)  → 0.45 … 1.5 yağıntının gücü (WMO kodu; saf)
//   slantOf(wind)        → küləyə görə meyl, dx/dy 0.05 … 0.42 (saf)
//   startWeatherFx(canvas, { kind, code, wind, dark, obstacle, quiet, still, lite }) → stop()
//
// obstacle — namaz kartı: yağış onun ARXASINDA görünmür, damcılar üst kənarına dəyib sıçrayır.
// quiet    — mətn: üstündə damcılar solğundur (oxunaqlılıq). still — hərəkət azaldılıb: bir sakit kadr.
// Ekrandan kənarda və gizli tabda dayanır.
// ═══════════════════════════════════════════════════════
const LIGHT = new Set([51, 53, 56, 61, 66, 71, 80, 85])
const HEAVY = new Set([65, 67, 75, 82, 86, 97, 99])

export function fxLevel(code, kind) {
  const c = Number(code)
  if (c === 51 || c === 53 || c === 56) return 0.45
  if (LIGHT.has(c)) return 0.7
  if (HEAVY.has(c)) return 1.5
  return kind === 'thunder' ? 1.35 : 1
}
export const slantOf = (wind) => 0.05 + (Math.min(45, Math.max(0, Number(wind) || 0)) / 45) * 0.37

const rnd = (a, b) => a + Math.random() * (b - a)

function sprite(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  paint(c.getContext('2d'))
  return c
}

export function startWeatherFx(canvas, { kind, code, wind = 0, dark = false, obstacle = null, quiet = null, still = false, lite = false } = {}) {
  const ctx = canvas.getContext?.('2d')
  if (!ctx) return () => {}
  const level = fxLevel(code, kind)
  const slant = slantOf(wind)
  const rgb = dark ? '196,220,245' : '44,84,122'
  const wet = kind === 'rain' || kind === 'thunder'
  let W = 0, H = 0, card = null, calm = null, parts = [], splashes = []
  let raf = 0, last = 0, visible = true, stopped = false, bolt = null, nextBolt = 2.5, time = 0

  // Yuxarısı şəffaf, ucu parlaq — hərəkətdəki damcının izi
  const streak = sprite(4, 64, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 64)
    gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(0.75, `rgba(${rgb},.55)`); gr.addColorStop(1, `rgba(${rgb},1)`)
    g.fillStyle = gr; g.fillRect(0, 0, 4, 64)
  })
  const flake = sprite(32, 32, (g) => {
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    const c = dark ? '255,255,255' : '148,172,198'
    gr.addColorStop(0, `rgba(${c},1)`); gr.addColorStop(0.35, `rgba(${c},.75)`); gr.addColorStop(1, `rgba(${c},0)`)
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32)
  })

  const box = (el) => {
    if (!el) return null
    const a = canvas.getBoundingClientRect(), b = el.getBoundingClientRect()
    return b.width ? { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height } : null
  }
  const spawn = (p, any) => {
    // z: 0 — uzaq (qısa, yavaş, solğun), 1 — yaxın
    p.z = Math.pow(Math.random(), 1.6)
    if (wet) {
      p.len = 12 + p.z * 34; p.v = 620 + p.z * 720; p.w = 0.8 + p.z * 1; p.a = 0.24 + p.z * 0.46
      p.vx = p.v * slant
      p.x = rnd(-H * slant, W); p.y = any ? rnd(-20, H) : rnd(-90, -20)
      p.end = p.z > 0.45 ? H - rnd(0, 10) : H + 40
    } else if (kind === 'snow') {
      p.r = 1.6 + p.z * 3.8; p.v = 26 + p.z * 46; p.vx = p.v * slant * 1.6; p.a = 0.4 + p.z * 0.55
      p.ph = rnd(0, 6.28); p.sw = rnd(8, 22)
      p.x = rnd(-H * slant, W); p.y = any ? rnd(-10, H) : rnd(-24, -8)
    } else {
      p.v = 260 + p.z * 380; p.len = 60 + p.z * 150; p.a = 0.2 + p.z * 0.3; p.w = 0.7 + p.z * 0.7
      p.ph = rnd(0, 6.28); p.amp = rnd(4, 14)
      p.x = any ? rnd(-p.len, W) : rnd(-p.len * 2.5, -p.len); p.y = rnd(0, H)
    }
    return p
  }
  const size = () => {
    const r = canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2)
    W = r.width; H = r.height
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    card = box(obstacle); calm = box(quiet)
    const area = (W * H) / 10000
    const n = kind === 'wind' ? Math.min(40, 8 + area * 0.25) : Math.min(lite ? 160 : 620, area * (kind === 'snow' ? 2.2 : 5) * level)
    parts = Array.from({ length: Math.round(Math.max(8, n)) }, () => spawn({}, true))
    splashes = []
  }
  const calmAt = (x, y) => (calm && x > calm.x && x < calm.x + calm.w && y > calm.y && y < calm.y + calm.h ? 0.4 : 1)
  const splash = (x, y, z) => {
    if (splashes.length > 70) return
    splashes.push({ x, y, z, t: 0, d: Array.from({ length: 2 + (Math.random() > 0.5) }, () => ({ vx: rnd(-42, 42), vy: rnd(-95, -45) })) })
  }

  const drawRain = (dt) => {
    // Meyl hamı üçün eynidir — bir ümumi transform (hər damcıda save/restore yoxdur)
    ctx.save(); ctx.transform(1, 0, slant, 1, 0, 0)
    for (const p of parts) {
      p.x += p.vx * dt; p.y += p.v * dt
      const hit = card && p.z > 0.45 && p.x > card.x + 14 && p.x < card.x + card.w - 14 && p.y >= card.y && p.y - p.v * dt < card.y
      if (hit) { splash(p.x, card.y, p.z); spawn(p); continue }
      if (p.y > p.end) { if (p.z > 0.45) splash(p.x, p.end, p.z); spawn(p); continue }
      ctx.globalAlpha = p.a * calmAt(p.x, p.y)
      ctx.drawImage(streak, p.x - slant * p.y - p.w / 2, p.y - p.len, p.w, p.len)
    }
    ctx.restore()
    ctx.fillStyle = `rgb(${rgb})`; ctx.strokeStyle = `rgb(${rgb})`
    splashes = splashes.filter((s) => (s.t += dt) < 0.34)
    for (const s of splashes) {
      const k = s.t / 0.34
      ctx.globalAlpha = (1 - k) * 0.5 * (0.5 + s.z / 2)
      ctx.lineWidth = 0.8
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 1 + k * 8, 0.4 + k * 1.8, 0, 0, 6.29); ctx.stroke()
      for (const d of s.d) { ctx.beginPath(); ctx.arc(s.x + d.vx * s.t, s.y + d.vy * s.t + 210 * s.t * s.t, 0.9, 0, 6.29); ctx.fill() }
    }
  }
  const drawSnow = (dt) => {
    for (const p of parts) {
      p.x += p.vx * dt; p.y += p.v * dt; p.ph += dt * 0.9
      if (p.y > H + 10 || p.x > W + 30) { spawn(p); continue }
      const x = p.x + Math.sin(p.ph) * p.sw
      ctx.globalAlpha = p.a * calmAt(x, p.y)
      ctx.drawImage(flake, x - p.r, p.y - p.r, p.r * 2, p.r * 2)
    }
  }
  const drawWind = (dt) => {
    for (const p of parts) {
      p.x += p.v * dt; p.ph += dt * 1.6
      if (p.x > W + 20) { spawn(p); continue }
      const g = ctx.createLinearGradient(p.x, 0, p.x + p.len, 0)
      g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.7, `rgba(${rgb},1)`); g.addColorStop(1, `rgba(${rgb},0)`)
      ctx.globalAlpha = p.a * calmAt(p.x + p.len / 2, p.y); ctx.strokeStyle = g; ctx.lineWidth = p.w
      const s = Math.sin(p.ph) * p.amp
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.bezierCurveTo(p.x + p.len * 0.35, p.y - s, p.x + p.len * 0.65, p.y + s, p.x + p.len, p.y); ctx.stroke()
    }
  }
  // İldırım: 8–15 saniyədə bir yumşaq işıq və budaqlı xətt (saniyədə 1-dən çox parıltı olmur)
  const drawBolt = (dt) => {
    if (!bolt) {
      if ((nextBolt -= dt) > 0) return
      const pts = [[rnd(W * 0.35, W * 0.62), -5]]
      while (pts[pts.length - 1][1] < H * 0.55) { const q = pts[pts.length - 1]; pts.push([q[0] + rnd(-24, 24), q[1] + rnd(14, 34)]) }
      const b0 = pts[Math.floor(pts.length / 2)], br = [b0]
      for (let i = 0; i < 4; i++) { const q = br[br.length - 1]; br.push([q[0] + rnd(8, 30), q[1] + rnd(10, 24)]) }
      bolt = { t: 0, lines: [pts, br] }; nextBolt = rnd(8, 15)
    }
    bolt.t += dt
    const k = 1 - bolt.t / 0.55
    if (k <= 0) { bolt = null; return }
    ctx.globalAlpha = k * k * (dark ? 0.2 : 0.4); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = dark ? '#eef3ff' : '#8f86c9'; ctx.lineJoin = 'round'
    bolt.lines.forEach((ln, i) => {
      ctx.globalAlpha = k * (i ? 0.5 : 0.85); ctx.lineWidth = i ? 1 : 1.8
      ctx.beginPath(); ln.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke()
    })
  }

  const draw = (dt) => {
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, W, H)
    ctx.save()
    if (card) {   // kart yarımşəffafdır — arxasında damcı görünməsin
      ctx.beginPath(); ctx.rect(0, 0, W, H)
      if (ctx.roundRect) ctx.roundRect(card.x, card.y, card.w, card.h, 24); else ctx.rect(card.x, card.y, card.w, card.h)
      ctx.clip('evenodd')
    }
    if (kind === 'thunder' && !still) drawBolt(dt)
    if (wet) drawRain(dt); else if (kind === 'snow') drawSnow(dt); else drawWind(dt)
    ctx.restore()
  }
  const loop = (now) => {
    raf = 0
    if (stopped || !visible || document.hidden) { last = 0; return }
    raf = requestAnimationFrame(loop)
    if (lite && last && now - last < 30) return
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
    last = now; time += dt
    if (time > 1) { time = 0; card = box(obstacle); calm = box(quiet) }   // kart açılıb-yığıla bilər
    draw(dt)
  }
  const wake = () => { if (!raf && !stopped && !still) { last = 0; raf = requestAnimationFrame(loop) } }

  const resized = () => { size(); if (still && W) draw(0) }
  resized()
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect()
    if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) resized()
  }) : null
  ro?.observe(canvas)
  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake() }) : null
  io?.observe(canvas)
  document.addEventListener('visibilitychange', wake)
  wake()
  return () => {
    stopped = true
    cancelAnimationFrame(raf)
    ro?.disconnect(); io?.disconnect()
    document.removeEventListener('visibilitychange', wake)
  }
}
