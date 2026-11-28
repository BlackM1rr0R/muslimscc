// ═══════════════════════════════════════════════════════
// Namaz geri sayımı — "şəkil içində şəkil" (PiP) pəncərəsi
//
// • Document Picture-in-Picture (Chrome/Edge masaüstü): kiçik, həmişə üstdə
//   qalan pəncərə; içində adi DOM (namazın adı, vaxtı, geri sayım).
// • Yalnız video PiP varsa (Android Chrome, Safari): kanvasa çəkilir →
//   canvas.captureStream() → səssiz <video> → requestPictureInPicture().
// • Heç biri yoxdursa düymə göstərilmir (pipSupport() → null).
//
// Vaxtlar YENİDƏN HESABLANMIR: getData() səhifənin öz usePrayerTimes →
// next məlumatını (at — epoch ms) qaytarır; burada yalnız at − indi.
// CSP: PiP pəncərəsində skript YOXDUR — hər şeyi açan səhifə idarə edir,
// stil isə <style> mətni ilə (style-src 'unsafe-inline' icazəlidir).
// tests/unit/prayer-pip.test.js
// ═══════════════════════════════════════════════════════

const pad2 = (n) => String(n).padStart(2, '0')

/** Qalan vaxt (ms) → "HH:MM:SS" (PrayerPage-in useCountdownTo ilə eyni format). */
export function formatCountdown(ms) {
  if (!Number.isFinite(ms)) return '--:--:--'
  const diff = Math.max(0, ms)
  const h = Math.floor(diff / 3.6e6)
  const m = Math.floor((diff % 3.6e6) / 6e4)
  const s = Math.floor((diff % 6e4) / 1e3)
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`
}

/** Hansı PiP mümkündür: 'document' | 'video' | null (yalnız mount-dan SONRA çağırın). */
export function pipSupport(w = typeof window !== 'undefined' ? window : undefined) {
  if (!w) return null
  try {
    if (w.documentPictureInPicture && typeof w.documentPictureInPicture.requestWindow === 'function' && w.isSecureContext !== false) {
      return 'document'
    }
    const d = w.document
    const V = w.HTMLVideoElement
    const C = w.HTMLCanvasElement
    if (d && d.pictureInPictureEnabled && V && typeof V.prototype.requestPictureInPicture === 'function'
      && C && typeof C.prototype.captureStream === 'function') {
      return 'video'
    }
  } catch { /* köhnə brauzer */ }
  return null
}

// Saytın rəngləri (globals.css dəyişənləri) — işıqlı/qaranlıq mövzu özü gəlir
const THEME_VARS = {
  bg: ['--surface-1', '#ffffff'],
  bg2: ['--surface-2', '#f4f1ea'],
  text: ['--text-strong', '#14201c'],
  muted: ['--text-secondary', '#4a5651'],
  brand: ['--brand', '#0f5a47'],
  accent: ['--accent', '#9a6b1c'],
  line: ['--line', '#e3ded2'],
}

/** Açan səhifənin cari mövzusu (rənglər + şrift) */
export function readTheme(doc = typeof document !== 'undefined' ? document : undefined) {
  const out = { dark: false, font: 'system-ui, sans-serif' }
  for (const [k, [, fb]] of Object.entries(THEME_VARS)) out[k] = fb
  if (!doc) return out
  try {
    const root = doc.documentElement
    const cs = doc.defaultView.getComputedStyle(root)
    for (const [k, [v]] of Object.entries(THEME_VARS)) {
      const val = cs.getPropertyValue(v).trim()
      if (val) out[k] = val
    }
    out.dark = root.getAttribute('data-theme') === 'dark'
    const f = doc.body ? doc.defaultView.getComputedStyle(doc.body).fontFamily : ''
    if (f) out.font = f
  } catch { /* SSR / test */ }
  return out
}

/** PiP sənədinin stili (yalnız mətn — skript yoxdur) */
export function pipCss(th) {
  return `
:root{color-scheme:${th.dark ? 'dark' : 'light'}}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{display:grid;place-items:center;background:${th.bg};color:${th.text};font-family:${th.font};overflow:hidden}
.pip{display:grid;gap:2px;justify-items:center;text-align:center;padding:10px 14px;width:100%;border-top:3px solid ${th.brand}}
.pip-label{font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:${th.muted}}
.pip-name{font-size:18px;font-weight:700;color:${th.text}}
.pip-at{color:${th.accent};font-weight:600;margin-inline-start:6px;font-variant-numeric:tabular-nums}
.pip-cd{font-size:clamp(28px,16vw,56px);font-weight:700;line-height:1.1;color:${th.brand};font-variant-numeric:tabular-nums;direction:ltr}
.pip-rem{font-size:12px;color:${th.muted}}
`
}

// Saniyə sərhədinə düzlənmiş taymer (hər saniyə bir dəfə; win — taymerin pəncərəsi)
function secondTicker(win, fn) {
  let iv = 0
  const to = win.setTimeout(() => { fn(); iv = win.setInterval(fn, 1000) }, 1000 - (Date.now() % 1000) + 5)
  return () => { win.clearTimeout(to); if (iv) win.clearInterval(iv) }
}

// ── Document PiP ──
async function openDocumentPip({ getData, onClose }) {
  const dpip = window.documentPictureInPicture
  const win = await dpip.requestWindow({ width: 280, height: 160 })
  const doc = win.document
  const d0 = getData()
  doc.documentElement.lang = d0.lang || 'en'
  doc.documentElement.dir = d0.dir || 'ltr'
  doc.title = d0.title || d0.name || ''

  const style = doc.createElement('style')
  style.textContent = pipCss(readTheme())
  doc.head.append(style)

  const el = (tag, cls) => { const n = doc.createElement(tag); n.className = cls; return n }
  const box = el('div', 'pip')
  const label = el('div', 'pip-label')
  const nameRow = el('div', 'pip-name')
  const name = el('span', '')
  const at = el('span', 'pip-at')
  nameRow.append(name, at)
  const cd = el('div', 'pip-cd')
  cd.setAttribute('role', 'timer')
  const rem = el('div', 'pip-rem')
  box.append(label, nameRow, cd, rem)
  doc.body.append(box)

  // Yalnız dəyişən mətni yaz (hər saniyə yalnız geri sayım dəyişir)
  const set = (node, v) => { if (node.textContent !== v) node.textContent = v }
  const render = () => {
    const d = getData()
    set(label, d.label || '')
    set(name, d.name || '')
    set(at, d.time || '')
    set(cd, formatCountdown(d.at ? d.at - Date.now() : NaN))
    set(rem, d.remaining || '')
  }
  render()

  // Mövzu dəyişəndə (qaranlıq ↔ işıqlı) rəngləri yenilə
  let mo = null
  try {
    mo = new MutationObserver(() => { style.textContent = pipCss(readTheme()) })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
  } catch { /* MutationObserver yoxdur */ }

  // Taymer PiP pəncərəsinin özündədir: o görünür — açan tab gizli olanda belə yavaşlamır
  const stopTick = secondTicker(win, render)
  let closed = false
  const cleanup = () => {
    if (closed) return
    closed = true
    stopTick()
    mo?.disconnect()
    onClose?.()
  }
  win.addEventListener('pagehide', cleanup, { once: true })

  return {
    kind: 'document',
    refresh: render,
    close: () => { cleanup(); try { win.close() } catch { /* artıq bağlıdır */ } },
  }
}

// ── Video PiP (kanvas → səssiz video) ──
const CW = 480, CH = 270

function drawCanvas(ctx, d, th) {
  const rtl = d.dir === 'rtl'
  ctx.fillStyle = th.bg
  ctx.fillRect(0, 0, CW, CH)
  ctx.fillStyle = th.brand
  ctx.fillRect(0, 0, CW, 6)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  try { ctx.direction = rtl ? 'rtl' : 'ltr' } catch { /* köhnə brauzer */ }
  const font = th.font || 'sans-serif'
  ctx.fillStyle = th.muted
  ctx.font = `500 22px ${font}`
  ctx.fillText(d.label || '', CW / 2, 44, CW - 32)
  ctx.fillStyle = th.text
  ctx.font = `700 34px ${font}`
  ctx.fillText(`${d.name || ''}${d.time ? `  ${d.time}` : ''}`, CW / 2, 92, CW - 32)
  ctx.fillStyle = th.brand
  ctx.font = `700 84px ${font}`
  try { ctx.direction = 'ltr' } catch { /* köhnə brauzer */ }
  ctx.fillText(formatCountdown(d.at ? d.at - Date.now() : NaN), CW / 2, 168, CW - 32)
  try { ctx.direction = rtl ? 'rtl' : 'ltr' } catch { /* köhnə brauzer */ }
  ctx.fillStyle = th.muted
  ctx.font = `500 22px ${font}`
  ctx.fillText(d.remaining || '', CW / 2, 236, CW - 32)
}

/**
 * Video PiP üçün hazırlıq — düyməyə toxunanda (pointerdown) çağırılır ki, klikdə
 * video artıq oynasın (Safari requestPictureInPicture-i yalnız istifadəçi jesti ilə icazə verir).
 */
export function prepareVideoPip(getData) {
  const canvas = document.createElement('canvas')
  canvas.width = CW
  canvas.height = CH
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  let th = readTheme()
  let track = null
  const draw = () => {
    drawCanvas(ctx, getData(), th)
    // captureStream(0) olanda kadr əl ilə verilir; adi axında bu yoxdur
    try { track?.requestFrame?.() } catch { /* dəstək yoxdur */ }
  }
  draw()
  const stream = canvas.captureStream()
  track = stream.getVideoTracks()[0] || null
  draw() // axın yarandıqdan SONRA ilk kadr (əvvəlki çəkiliş axına düşmür)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.setAttribute('playsinline', '')
  video.setAttribute('aria-hidden', 'true')
  video.setAttribute('tabindex', '-1')
  // Safari videonu DOM-da istəyir; ekranda görünmür
  Object.assign(video.style, { position: 'fixed', width: '1px', height: '1px', opacity: '0', pointerEvents: 'none', insetInlineStart: '0', bottom: '0' })
  video.srcObject = stream
  document.body.append(video)
  const playing = video.play().catch(() => {})
  let stopTick = secondTicker(window, draw)

  const dispose = () => {
    stopTick?.()
    stopTick = null
    try { stream.getTracks().forEach(t => t.stop()) } catch { /* artıq dayanıb */ }
    video.srcObject = null
    video.remove()
  }
  return {
    video, playing, dispose,
    refresh: () => { th = readTheme(); draw() },
  }
}

async function openVideoPip({ getData, onClose, prepared }) {
  const p = prepared || prepareVideoPip(getData)
  if (!p) throw new Error('canvas')
  const { video } = p
  try {
    await p.playing
    if (video.readyState < 1) {
      await new Promise((res, rej) => {
        const to = setTimeout(() => rej(new Error('metadata')), 3000)
        video.addEventListener('loadedmetadata', () => { clearTimeout(to); res() }, { once: true })
      })
    }
    await video.requestPictureInPicture()
  } catch (e) {
    p.dispose()
    throw e
  }
  let closed = false
  const cleanup = () => {
    if (closed) return
    closed = true
    p.dispose()
    onClose?.()
  }
  video.addEventListener('leavepictureinpicture', cleanup, { once: true })
  return {
    kind: 'video',
    refresh: p.refresh,
    close: () => {
      const wasPip = document.pictureInPictureElement === video
      cleanup()
      if (wasPip) document.exitPictureInPicture?.().catch(() => {})
    },
  }
}

/**
 * PiP pəncərəsini aç. getData() → { label, name, time, remaining, at, lang, dir, title }.
 * Qaytarır: { kind, refresh(), close() }. İstifadəçi pəncərəni bağlayanda onClose().
 */
export async function openPrayerPip({ getData, onClose, prepared }) {
  const kind = pipSupport()
  if (kind === 'document') return openDocumentPip({ getData, onClose })
  if (kind === 'video') return openVideoPip({ getData, onClose, prepared })
  throw new Error('unsupported')
}
