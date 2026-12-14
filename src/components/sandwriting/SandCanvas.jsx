// ═══════════════════════════════════════════════════════
// SandCanvas — qumda yazı (/sand-writing)
//
// • Barmaq, siçan, qələm — QalamPen-dəki hamarlama və təzyiq (utils/qalam.js), izin çəkilişi sandModel.js.
//   Klaviatura: kətan fokusda ikən oxlar ucu aparır, Boşluq/Enter çubuğu endirir və qaldırır.
// • Üç qat: qum (bir dəfə çəkilir), bitmiş izlər (yalnız dəyişəndə), cari iz. Dövr yalnız küləkdə və yavaş silinmədə işləyir.
// • Külək: izlər bir az sürüşüb itir; azaldılmış hərəkətdə dərhal silinir. Yavaş silinmə — istəyə bağlıdır (söndürülmüş başlayır).
// • Heç nə saxlanmır və göndərilmir. Şəkil (PNG) yalnız düymə ilə, cihazda yaradılır (QalamPen/EbruCanvas ilə eyni yol).
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import { useReduced } from '../../motion/reduced.js'
import { pressureScale, smoothPoint } from '../../utils/qalam'
import { canShareFile, preopenWindow, saveBlob } from '../../utils/quoteCard'
import { ASPECT, EXPORT_W, WIDTHS, WIND_MS, KEY_STEP, clampPoint, fadeAlpha, strokeAlpha, freeze, thaw, windFrame, paintSand, paintStroke } from './sandModel'

const FILE = 'sand-muslims-cc.png'

function canvasOf(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

function exportBlob(strokes, alphaOf) {
  const W = EXPORT_W, H = Math.round(EXPORT_W * ASPECT)
  const c = canvasOf(W, H)
  const ctx = c.getContext('2d')
  paintSand(ctx, W, H)
  for (const st of strokes) { ctx.globalAlpha = alphaOf(st); paintStroke(ctx, st, W) }
  ctx.globalAlpha = 1
  ctx.font = '600 28px Inter, system-ui, sans-serif'
  ctx.fillStyle = 'rgba(70, 46, 16, 0.7)'
  const label = 'muslims.cc'
  ctx.fillText(label, W - ctx.measureText(label).width - 36, H - 32)
  return new Promise(res => c.toBlob(res, 'image/png'))
}

export default function SandCanvas({ t }) {
  const reduced = useReduced()
  const [width, setWidth] = useState('m')
  const [count, setCount] = useState(0)
  const [auto, setAuto] = useState(false)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const [penDown, setPenDown] = useState(false)

  const canvasRef = useRef(null)
  const strokes = useRef([])
  const cur = useRef(null)
  const tip = useRef(null)          // klaviatura ucu { x, y } | null
  const layers = useRef({ sand: null, ink: null, s: 0, dpr: 1 })
  const raf = useRef(0)
  const wind = useRef(0)            // küləyin başlama anı (0 — yoxdur)
  const autoRef = useRef(auto)
  autoRef.current = auto
  const reducedRef = useRef(reduced)
  reducedRef.current = reduced

  // Bitmiş izlər qatı
  const inkLayer = useCallback(() => {
    const L = layers.current
    if (!L.ink) return
    const ctx = L.ink.getContext('2d')
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, L.ink.width, L.ink.height)
    const now = performance.now()
    for (const st of strokes.current) {
      ctx.globalAlpha = strokeAlpha(st, now, autoRef.current, reducedRef.current)
      paintStroke(ctx, st, L.s * L.dpr)
    }
    ctx.globalAlpha = 1
  }, [])

  const draw = useCallback((w = null) => {
    const c = canvasRef.current
    const L = layers.current
    const ctx = c?.getContext('2d')
    if (!ctx || !L.s) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.drawImage(L.sand, 0, 0)
    ctx.globalAlpha = w ? w.alpha : 1
    ctx.drawImage(L.ink, w ? w.shift * c.width : 0, 0)
    ctx.globalAlpha = 1
    if (cur.current) paintStroke(ctx, cur.current, L.s * L.dpr)
    if (tip.current) {
      const r = 7 * L.dpr
      ctx.beginPath()
      ctx.arc(tip.current.x * c.width, tip.current.y * c.width, r, 0, Math.PI * 2)
      ctx.strokeStyle = '#3d2608'
      ctx.lineWidth = 2 * L.dpr
      ctx.stroke()
    }
  }, [])

  const schedule = useCallback(() => {
    if (raf.current || wind.current) return
    raf.current = requestAnimationFrame(() => { raf.current = 0; draw() })
  }, [draw])

  const commit = useCallback((st) => {
    st.at = performance.now()
    strokes.current.push(st)
    const L = layers.current
    if (L.ink) paintStroke(L.ink.getContext('2d'), st, L.s * L.dpr)
    setCount(strokes.current.length)
    setMsg('')
  }, [])

  const wipe = useCallback(() => {
    strokes.current = []
    cur.current = null
    wind.current = 0
    setPenDown(false)
    setCount(0)
    inkLayer()
    draw()
  }, [draw, inkLayer])

  // Ölçü: ResizeObserver + DPR (≤ 2) — QalamPen ilə eyni
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return undefined
    const fit = () => {
      const w = c.clientWidth
      const L = layers.current
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      if (!w || (L.s === w && L.dpr === dpr)) return
      c.width = Math.round(w * dpr)
      c.height = Math.round(w * ASPECT * dpr)
      layers.current = { s: w, dpr, sand: canvasOf(c.width, c.height), ink: canvasOf(c.width, c.height) }
      paintSand(layers.current.sand.getContext('2d'), c.width, c.height)
      inkLayer()
      draw()
    }
    fit()
    let ro = null
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(fit); ro.observe(c) }
    else window.addEventListener('resize', fit)
    return () => { if (ro) ro.disconnect(); else window.removeEventListener('resize', fit) }
  }, [draw, inkLayer])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  // Külək (düymə)
  const blow = () => {
    if (wind.current || !strokes.current.length) return
    setMsg(t.erased)
    cur.current = null
    setPenDown(false)
    if (reduced) { wipe(); return }
    cancelAnimationFrame(raf.current)
    wind.current = performance.now()
    const step = (now) => {
      const p = (now - wind.current) / WIND_MS
      if (p >= 1) { raf.current = 0; wipe(); return }
      draw(windFrame(p))
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }

  // Yavaş silinmə (istəyə bağlı): saniyədə 5 dəfə, yalnız yazı varsa və vərəq görünəndə
  const fading = auto && count > 0
  useEffect(() => {
    // Açılanda izlər olduğu dərəcədən solmağa başlayır, söndürüləndə olduğu kimi qalır
    const now = performance.now()
    strokes.current.forEach(st => { if (auto) thaw(st, now); else freeze(st, now, reducedRef.current) })
    inkLayer()
    schedule()
  }, [auto, inkLayer, schedule])
  useEffect(() => {
    if (!fading) return undefined
    const id = setInterval(() => {
      if (document.visibilityState === 'hidden' || wind.current) return
      const now = performance.now()
      const keep = strokes.current.filter(st => fadeAlpha(now - st.at) > 0)
      if (keep.length !== strokes.current.length) { strokes.current = keep; setCount(keep.length) }
      else if (reduced) return // azaldılmış hərəkət: tədricən yox, vaxtı çatanda birdən
      inkLayer()
      schedule()
    }, 200)
    return () => clearInterval(id)
  }, [fading, reduced, inkLayer, schedule])

  // ── Göstərici ──
  const toModel = (e) => {
    const r = canvasRef.current.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.width }
  }
  const baseW = WIDTHS.find(w => w.id === width).w
  const onDown = (e) => {
    if ((e.button && e.button !== 0) || wind.current || cur.current) return
    e.preventDefault()
    canvasRef.current.focus({ preventScroll: true })
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* köhnə brauzer */ }
    tip.current = null
    cur.current = { id: e.pointerId, w: baseW * pressureScale(e.pointerType, e.pressure), pts: [clampPoint(toModel(e))] }
    schedule()
  }
  const onMove = (e) => {
    const st = cur.current
    if (!st || st.id !== e.pointerId) return
    const evs = e.nativeEvent?.getCoalescedEvents?.() || []
    for (const ev of evs.length ? evs : [e]) {
      const last = st.pts[st.pts.length - 1]
      const p = clampPoint(smoothPoint(last, toModel(ev), 0.5))
      if (Math.hypot(p.x - last.x, p.y - last.y) >= 0.0015) st.pts.push(p)
    }
    schedule()
  }
  const onUp = (e) => {
    const st = cur.current
    if (!st || st.id !== e.pointerId) return
    cur.current = null
    if (e.type !== 'pointercancel' || st.pts.length > 1) commit(st)
    schedule()
  }

  // ── Klaviatura ──
  const liftPen = () => {
    const st = cur.current
    if (st?.id !== 'kbd') return
    cur.current = null
    setPenDown(false)
    commit(st)
  }
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || wind.current) return
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]
    const toggle = e.key === ' ' || e.key === 'Enter'
    if (!d && !toggle) return
    e.preventDefault()
    if (cur.current && cur.current.id !== 'kbd') return
    if (!tip.current) tip.current = { x: 0.5, y: ASPECT / 2 }
    if (d) {
      tip.current = clampPoint({ x: tip.current.x + d[0] * KEY_STEP, y: tip.current.y + d[1] * KEY_STEP })
      if (cur.current) cur.current.pts.push({ ...tip.current })
    } else if (cur.current) {
      liftPen()
      setMsg(t.penUp)
    } else {
      cur.current = { id: 'kbd', w: baseW, pts: [{ ...tip.current }] }
      setPenDown(true)
      setMsg(t.penDown)
    }
    schedule()
  }
  const onBlur = () => { liftPen(); tip.current = null; schedule() }

  const undo = () => {
    if (!strokes.current.length || wind.current) return
    strokes.current.pop()
    setCount(strokes.current.length)
    inkLayer()
    schedule()
  }

  const blobNow = () => {
    const now = performance.now()
    return exportBlob(strokes.current, (st) => strokeAlpha(st, now, autoRef.current, reducedRef.current))
  }
  // aria-disabled (disabled yox): basılan və ya izlər silinəndə fokusda qalan düymədən klaviatura fokusu <body>-yə
  // düşməsin; boş / təkrar basış burada kəsilir
  const download = async () => {
    if (busyRef.current || !strokes.current.length) return
    busyRef.current = true
    const win = preopenWindow()
    setBusy(true)
    try {
      const blob = await blobNow()
      if (blob) saveBlob(blob, FILE, win)
    } finally { busyRef.current = false; setBusy(false) }
  }
  const share = async () => {
    if (busyRef.current || !strokes.current.length) return
    busyRef.current = true
    setBusy(true)
    try {
      const blob = await blobNow()
      if (!blob) return
      const file = new File([blob], FILE, { type: 'image/png' })
      if (canShareFile(file)) {
        try { await navigator.share({ files: [file], title: t.title }) } catch { /* istifadəçi imtina etdi */ }
      } else saveBlob(blob, FILE)
    } finally { busyRef.current = false; setBusy(false) }
  }

  return (
    <div className="ui-card sw" data-testid="sand" data-strokes={count} data-auto={auto} data-pen={penDown ? 'down' : 'up'}>
      <canvas ref={canvasRef} className="sw__canvas" role="img" tabIndex={0} aria-label={`${t.canvas}. ${t.hint}`} data-testid="sw-canvas"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey} onBlur={onBlur} />
      <p className="sw__note" data-testid="sw-respect"><Icon name="info" size={16} /> {t.respect}</p>
      <p className="sw__hint">{t.hint}</p>
      <p className="sw__status" role="status" aria-live="polite" data-testid="sw-status">{msg}</p>
      <div className="sw__bar">
        <div className="ui-segmented sw__seg" role="group" aria-label={t.widthLabel}>
          {WIDTHS.map(w => (
            <button key={w.id} type="button" aria-pressed={width === w.id} onClick={() => setWidth(w.id)} data-testid={`sw-w-${w.id}`}>{t.widths[w.id]}</button>
          ))}
        </div>
        <label className="ui-check sw__check">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} data-testid="sw-auto" />
          <span>{t.auto}</span>
        </label>
      </div>
      <div className="sw__bar">
        <button type="button" className="ui-btn ui-btn--primary sw__btn" onClick={blow} data-testid="sw-wind"><Icon name="wind" size={18} /> {t.wind}</button>
        <button type="button" className="ui-btn ui-btn--ghost sw__btn" onClick={undo} data-testid="sw-undo"><Icon name="refresh" size={18} /> {t.undo}</button>
        <button type="button" className="ui-btn ui-btn--ghost sw__btn" onClick={download} aria-disabled={busy || !count || undefined} data-testid="sw-download"><Icon name="download" size={18} /> {t.download}</button>
        <button type="button" className="ui-btn ui-btn--ghost sw__btn" onClick={share} aria-disabled={busy || !count || undefined} data-testid="sw-share"><Icon name="share" size={18} /> {t.share}</button>
      </div>
      <p className="sw__note"><Icon name="lock" size={16} /> {t.privacy}</p>
    </div>
  )
}
