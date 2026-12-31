// ═══════════════════════════════════════════════════════
// skyFx — hero səması (canvas): real buludlar, sübh-məğrib işığı, yağışdan sonra göy qurşağı (2026-12-31).
//
//   cloudAmount({ cover, kind })        → 0 … 1 (saf) — 0.12-dən az: bulud çəkilmir
//   sunAltitude({ lat, date, min, noon }) → günəşin hündürlüyü, dərəcə (saf; meyl düsturu ±0.5°)
//   showRainbow({ kind, rained, cover, alt }) → bool (saf)
//   startSkyFx(canvas, opts)            → { update(opts), stop() }
//
// Bulud: fbm küyündən hesablanan sıxlıq + günəşə tərəf fərqdən işıq-kölgə. Bir neçə sprayt bir dəfə
// hesablanır, sonra yalnız sürüşdürülür (külək sürəti ilə) — hər kadrda küy hesablanmır.
// Göy qurşağı fizikaya uyğundur: günəş 42°-dən aşağı olanda, günəşin ƏKS tərəfində, qırmızı çöldə.
// Hərəkət azaldılıbsa — bir sakit kadr. Ekrandan kənarda və gizli tabda dayanır.
// ═══════════════════════════════════════════════════════
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const RAD = Math.PI / 180

export function cloudAmount({ cover, kind } = {}) {
  const c = clamp((Number(cover) || 0) / 100)
  return kind === 'rain' || kind === 'thunder' || kind === 'snow' ? Math.max(0.85, c) : c
}

export function sunAltitude({ lat, date = new Date(), min, noon }) {
  if (![lat, min, noon].every(Number.isFinite)) return NaN
  const day = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 86400000)
  const dec = -23.44 * Math.cos((2 * Math.PI * (day + 10)) / 365) * RAD
  const h = ((min - noon) / 4) * RAD
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(h)) / RAD
}

/** Yağış indicə kəsib (son saatda yağıb, indi yağmır), günəş görünür və alçaqdır */
export const showRainbow = ({ kind, rained, cover, alt } = {}) =>
  !kind && Number(rained) >= 0.2 && Number(cover) <= 85 && alt > 3 && alt < 42

// Buludun işıqlı və kölgəli rəngi: [işıq], [kölgə], alfa
const TINT = {
  light: {
    day: [[255, 255, 255], [158, 182, 200], 1],
    low: [[255, 236, 204], [205, 168, 158], 0.9],
    dusk: [[238, 222, 208], [160, 166, 176], 0.85],
    night: [[236, 243, 241], [158, 178, 178], 0.7],
    wet: [[226, 232, 236], [156, 171, 182], 0.95],
  },
  dark: {
    day: [[126, 150, 158], [40, 62, 72], 0.62],
    low: [[222, 146, 98], [70, 52, 54], 0.62],
    dusk: [[116, 104, 108], [30, 42, 52], 0.6],
    night: [[92, 112, 124], [18, 32, 42], 0.62],
    wet: [[88, 104, 116], [28, 40, 50], 0.72],
  },
}
const toneOf = (period, wet) => (wet ? 'wet' : period === 'dawn' || period === 'sunset' ? 'low' : period === 'dusk' ? 'dusk' : period === 'night' ? 'night' : 'day')

// ── Küy ──
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295 }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
function fbm(x, y) {
  let s = 0, a = 0.5
  for (let i = 0; i < 5; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5 }
  return s / 0.97
}

const SW = 288, SH = 136
let fields = null
/** 4 fərqli buludun sıxlıq xəritəsi: altı yastı, üstü topa */
function density() {
  if (fields) return fields
  fields = [3, 41, 87, 129].map((seed, k) => {
    const f = new Float32Array(SW * SH)
    const wide = [1, 0.86, 1, 0.74][k]
    for (let y = 0; y < SH; y++) {
      const v = y / SH
      for (let x = 0; x < SW; x++) {
        const u = (x / SW - 0.5) / (0.47 * wide)
        const base = 0.7
        const dy = v < base ? (base - v) / 0.62 : (v - base) / 0.2
        const body = 1 - Math.sqrt(u * u + dy * dy)
        if (body <= -0.15) continue
        const n = fbm((x / SH) * 3.1 + seed, v * 3.7 + seed * 1.7)
        f[y * SW + x] = smooth(0.06, 0.62, body * 0.95 + (n - 0.5) * 1.35) * smooth(-0.15, 0.12, body)
      }
    }
    return f
  })
  return fields
}
function paint(f, [lit, shade, alpha], dirX, low) {
  const c = document.createElement('canvas')
  c.width = SW; c.height = SH
  const g = c.getContext('2d')
  const img = g.createImageData(SW, SH), px = img.data
  // İki məsafədə işıq fərqi: yaxın — topaların kənarı, uzaq — buludun həcmi. Alçaq günəş yandan və altdan vurur.
  const at = (x, y) => (x >= 0 && x < SW && y >= 0 && y < SH ? f[y * SW + x] : 0)
  const nx = Math.round(dirX * (low ? 4 : 2)), ny = low ? 2 : -4
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const i = y * SW + x, d = f[i]
    if (!d) continue
    const near = d - at(x + nx, y + ny), far = d - at(x + nx * 4, y + ny * 4)
    const l = clamp((low ? 0.5 : 0.86 - smooth(0.3, 0.86, y / SH) * 0.62) + near * 1.15 + far * 0.4)
    for (let k = 0; k < 3; k++) px[i * 4 + k] = shade[k] + (lit[k] - shade[k]) * l
    px[i * 4 + 3] = 255 * alpha * d
  }
  g.putImageData(img, 0, 0)
  return c
}

const BOW = [[214, 72, 70], [235, 140, 62], [240, 208, 92], [104, 178, 104], [76, 144, 204], [84, 92, 178], [128, 84, 168]]

export function startSkyFx(canvas, first = {}) {
  const ctx = canvas.getContext?.('2d')
  if (!ctx) return { update() {}, stop() {} }
  let o = {}, W = 0, H = 0, clouds = [], sprites = [], key = '', raf = 0, last = 0, visible = true, stopped = false

  const spawn = (c, any) => {
    c.z = Math.random()
    c.i = Math.floor(Math.random() * 4)
    c.w = clamp(W * 0.42, 280, 520) * (0.55 + c.z * 0.75)
    c.h = c.w * (SH / SW) * (0.85 + Math.random() * 0.3)
    c.y = -c.h * 0.3 + Math.random() * Math.min(H * 0.36, 230) * (1.1 - c.z * 0.5)
    c.a = (0.55 + c.z * 0.45) * (W < 640 ? 0.62 : 1)   // telefonda mətn buludun üstündədir
    c.x = any ? Math.random() * (W + c.w) - c.w : -c.w - Math.random() * W * 0.25
    return c
  }
  const count = () => (o.amount < 0.12 ? 0 : Math.round((o.lite ? 2 : 3) + o.amount * (o.lite ? 4 : 2 + W / 200)))
  const fill = () => {
    const n = count()
    clouds = clouds.slice(0, n)
    while (clouds.length < n) clouds.push(spawn({}, true))
    clouds.sort((a, b) => a.z - b.z)
  }
  const size = () => {
    const r = canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    W = r.width; H = r.height
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25)   // bulud onsuz da yumşaqdır
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    clouds = []; fill()
  }

  // Üfüq işığı: günəşin yanında isti, uzaqlaşdıqca sönən
  const glow = () => {
    const p = o.period
    if (!o.dark && (p === 'morning' || p === 'noon' || p === 'afternoon')) {   // gündüz mavisi — ağ bulud seçilsin
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.55)
      const a = 0.62 * Math.max(0, 1 - o.amount * 0.8)
      g.addColorStop(0, `rgba(118,182,218,${a})`); g.addColorStop(1, 'rgba(150,204,222,0)')
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
    }
    if (p !== 'dawn' && p !== 'sunset' && p !== 'dusk') return
    const k = (p === 'dusk' ? 0.5 : 1) * (1 - o.amount * 0.45) * (o.dark ? 0.62 : 0.8)
    const sx = o.sunX * W, sy = H * 0.8
    ctx.save()
    ctx.translate(sx, sy); ctx.scale(1, 0.5)
    const R = Math.max(W * 0.72, H * 0.9)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R)
    const c = p === 'dawn' ? ['255,214,150', '248,168,140', '232,168,168'] : ['255,190,104', '244,138,92', '222,130,122']
    g.addColorStop(0, `rgba(${c[0]},${0.95 * k})`); g.addColorStop(0.28, `rgba(${c[1]},${0.6 * k})`)
    g.addColorStop(0.6, `rgba(${c[2]},${0.24 * k})`); g.addColorStop(1, `rgba(${c[2]},0)`)
    ctx.fillStyle = g; ctx.fillRect(-R, -R, 2 * R, 2 * R)
    ctx.restore()
  }
  const rainbow = () => {
    if (!o.rainbow) return
    const R = clamp(W * 0.33, 210, 430), t = R * 0.08
    const cx = W * (o.sunX < 0.5 ? 0.74 : 0.26), cy = R + H * 0.045   // tağ mətnin üstündədir, qolları mətnə çatmadan əriyir
    const g = ctx.createRadialGradient(cx, cy, R - t, cx, cy, R)
    g.addColorStop(0, 'rgba(128,84,168,0)')
    BOW.forEach((c, i) => g.addColorStop(0.94 - i * 0.13, `rgba(${c},${o.dark ? 0.3 : 0.42})`))
    g.addColorStop(1, 'rgba(214,72,70,0)')
    ctx.fillStyle = g
    // zolaq-zolaq: aşağı düşdükcə solur
    const fade = H * 0.2, steps = 24
    for (let i = 0; i < steps; i++) {
      const y = cy - R + (fade * i) / steps
      ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, fade / steps); ctx.clip()
      ctx.globalAlpha = 1 - smooth(0.45, 1, i / steps)
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 0); ctx.arc(cx, cy, R - t, 0, Math.PI, true); ctx.fill()
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }
  const draw = (dt) => {
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, W, H)
    glow()
    rainbow()
    if (o.amount > 0.6 && clouds.length) {   // tutqun səma: buludların arxasında bütöv örtük
      const [, sh] = TINT[o.dark ? 'dark' : 'light'][toneOf(o.period, o.wet)]
      const g = ctx.createLinearGradient(0, 0, 0, Math.min(H * 0.6, 380))
      g.addColorStop(0, `rgba(${sh},${(o.amount - 0.6) * 0.95})`); g.addColorStop(1, `rgba(${sh},0)`)
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
    }
    const v = 3 + Math.min(60, o.wind || 0) * 0.55
    for (const c of clouds) {
      c.x += v * (0.45 + c.z * 0.8) * dt
      if (c.x > W + 10) spawn(c)
      ctx.globalAlpha = c.a
      ctx.drawImage(sprites[c.i], c.x, c.y, c.w, c.h)
    }
  }
  const loop = (now) => {
    raf = 0
    if (stopped || !visible || document.hidden) { last = 0; return }
    raf = requestAnimationFrame(loop)
    if (last && now - last < 31) return   // yavaş sürüşmə üçün saniyədə ~30 kadr bəsdir
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
    last = now
    draw(dt)
  }
  const wake = () => {
    if (stopped || !W) return
    if (o.still || !clouds.length) { draw(0); return }
    if (!raf) { last = 0; raf = requestAnimationFrame(loop) }
  }
  const update = (next) => {
    o = { ...o, ...next }
    const tone = toneOf(o.period, o.wet), dir = o.sunX < 0.4 ? -1 : o.sunX > 0.6 ? 1 : 0
    const k = `${o.dark}|${tone}|${dir}`
    if (k !== key && o.amount >= 0.12) {
      key = k
      sprites = density().map((f) => paint(f, TINT[o.dark ? 'dark' : 'light'][tone], dir, tone === 'low'))
    }
    if (W) fill()
    if (raf && (o.still || !clouds.length)) { cancelAnimationFrame(raf); raf = 0 }
    wake()
  }
  size()
  update(first)
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect()
    if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) { size(); wake() }
  }) : null
  ro?.observe(canvas)
  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake() }) : null
  io?.observe(canvas)
  document.addEventListener('visibilitychange', wake)
  return {
    update,
    stop() {
      stopped = true
      cancelAnimationFrame(raf)
      ro?.disconnect(); io?.disconnect()
      document.removeEventListener('visibilitychange', wake)
    },
  }
}
