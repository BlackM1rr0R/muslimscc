// ═══════════════════════════════════════════════════════
// Namaz kartının üstündə yağış damcıları (2026-12-31): kiçik damcılar yığılır, böyüyəni süzülüb gedir, iz qoyur.
// Yalnız kartın kənar boşluğunda — yazının altına düşmür. WeatherDua yağışda kartın içinə portal edir.
// Hərəkət azaldılıbsa — bir sakit kadr; ekrandan kənarda və gizli tabda dayanır.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef } from 'react'

const rnd = (a, b) => a + Math.random() * (b - a)

export function startDrops(canvas, { still = false, dark = false } = {}) {
  const ctx = canvas.getContext?.('2d')
  if (!ctx) return () => {}
  let W = 0, H = 0, pad = 20, beads = [], run = [], raf = 0, last = 0, wait = 0.6, visible = true, stopped = false
  // Bir damcı: linza kimi — üstü tünd, altı işıqlı, yuxarı solda parıltı
  const drop = document.createElement('canvas')
  drop.width = drop.height = 48
  const g = drop.getContext('2d')
  const body = g.createLinearGradient(0, 4, 0, 44)
  body.addColorStop(0, dark ? 'rgba(10,20,28,.6)' : 'rgba(52,86,104,.5)')
  body.addColorStop(0.55, dark ? 'rgba(120,150,168,.28)' : 'rgba(150,180,194,.3)')
  body.addColorStop(1, 'rgba(255,255,255,.85)')
  g.fillStyle = body; g.beginPath(); g.arc(24, 24, 20, 0, 6.29); g.fill()
  g.strokeStyle = dark ? 'rgba(170,196,210,.35)' : 'rgba(44,76,94,.32)'; g.lineWidth = 1.6; g.stroke()
  g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(17, 14, 5, 3.4, -0.6, 0, 6.29); g.fill()

  const place = () => {
    // yan zolaqlar və üst kənar
    if (Math.random() < 0.24) return { x: rnd(pad, W - pad), y: rnd(3, pad - 5) }
    return { x: Math.random() < 0.5 ? rnd(4, pad - 5) : rnd(W - pad + 5, W - 4), y: rnd(6, H - 8) }
  }
  const bead = (r) => ({ ...place(), r, s: rnd(0.9, 1.25) })
  const paint = (d) => ctx.drawImage(drop, d.x - d.r, d.y - d.r * d.s, d.r * 2, d.r * 2 * d.s)
  const size = () => {
    const b = canvas.getBoundingClientRect()
    if (!b.width || !b.height) return
    W = b.width; H = b.height; pad = W < 420 ? 16 : 22
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    beads = Array.from({ length: Math.round(Math.min(90, (W + 2 * H) / 18)) }, () => bead(0.8 + Math.pow(Math.random(), 2) * 2.6))
    run = []
  }
  const draw = (dt) => {
    ctx.clearRect(0, 0, W, H)
    if ((wait -= dt) < 0 && run.length < 4) {
      wait = rnd(0.7, 2.2)
      const x = Math.random() < 0.5 ? rnd(7, pad - 7) : rnd(W - pad + 7, W - 7)
      run.push({ x, y: rnd(0, H * 0.35), r: rnd(2.6, 4.2), s: 1.35, v: 0, hold: rnd(0.2, 1), trail: 0 })
    }
    for (const d of run) {
      if (d.hold > 0) { d.hold -= dt; d.v *= 0.9 } else {
        d.v = Math.min(150, d.v + 190 * dt)
        if (Math.random() < dt * 0.9) d.hold = rnd(0.15, 0.7)   // damcı ara-sıra ilişib dayanır
      }
      const y0 = d.y
      d.y += d.v * dt
      d.trail += d.y - y0
      if (d.trail > 13) { d.trail = 0; beads.push({ x: d.x + rnd(-0.6, 0.6), y: d.y - d.r * 2, r: rnd(0.7, 1.4), s: 1.1 }) }
      beads = beads.filter((b) => !(Math.abs(b.x - d.x) < d.r + b.r && b.y > y0 && b.y < d.y + d.r && (d.r = Math.min(5, d.r + b.r * 0.08))))
    }
    run = run.filter((d) => d.y < H + 10)
    if (beads.length > 130) beads.splice(0, beads.length - 130)
    if (Math.random() < dt * 5) beads.push(bead(rnd(0.8, 2.6)))
    beads.forEach(paint); run.forEach(paint)
  }
  const loop = (now) => {
    raf = 0
    if (stopped || !visible || document.hidden) { last = 0; return }
    raf = requestAnimationFrame(loop)
    if (last && now - last < 30) return
    const dt = last ? Math.min(0.06, (now - last) / 1000) : 0.016
    last = now
    draw(dt)
  }
  const wake = () => { if (W && !raf && !stopped && !still) { last = 0; raf = requestAnimationFrame(loop) } }
  size()
  if (still && W) beads.forEach(paint)
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const b = canvas.getBoundingClientRect()
    if (Math.abs(b.width - W) > 1 || Math.abs(b.height - H) > 1) { size(); if (still) beads.forEach(paint); else wake() }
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

export default function DropsCanvas() {
  const ref = useRef(null)
  useEffect(() => {
    const root = document.documentElement
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    let stop = () => {}, key = ''
    const start = () => {
      const o = { dark: root.dataset.theme === 'dark', still: Boolean(mq?.matches) || root.classList.contains('a11y-reduce-motion') || root.classList.contains('wow-lite') }
      const k = JSON.stringify(o)
      if (k === key || !ref.current) return
      key = k; stop(); stop = startDrops(ref.current, o)
    }
    start()
    const mo = new MutationObserver(start)
    mo.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] })
    mq?.addEventListener?.('change', start)
    return () => { mo.disconnect(); mq?.removeEventListener?.('change', start); stop() }
  }, [])
  return <canvas ref={ref} className="hp-pc-drops" data-testid="card-drops" aria-hidden="true" />
}
