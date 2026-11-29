// ═══════════════════════════════════════════════════════
// MuqarnasView — müqərnəsli tağın aşağıdan görünüşü (canvas 2D, /muqarnas)
//
// • Hesab: ./muqarnasGeom.js → frame() (perspektiv, işıq-kölgə, uzaqdan yaxına sıralama).
//   Burada yalnız çəkiliş: hər üçbucaq öz rəngi ilə doldurulur (tikiş görünməsin deyə eyni rəngli
//   nazik xətt), üzün kənarı tünd xətlə — planın xətləri tağda da görünür.
// • Qurulma: p 0-dan ən uca pilləyə — pillələr bir-bir oturur (rAF, bir dəfəlik, sonsuz deyil).
//   İlk dəfə görünüş ekrana girəndə (IntersectionObserver), sonra «Bir də qur» ilə (playKey).
//   Hərəkət azaldılıbsa — dərhal son vəziyyət.
// • Prerender = ilk render: canvas boşdur, çəkiliş yalnız effektdə. Ölçü ResizeObserver ilə.
// • Sürüşdürmə (barmaq/siçan) — dönmə; touch-action: pan-y (səhifə şaquli sürüşə bilsin).
// ═══════════════════════════════════════════════════════
import { useEffect, useRef } from 'react'
import { fitView, frame, makeCamera, progressAt } from './muqarnasGeom'

const BG = '#17120d'
const EDGE = 'rgba(38, 24, 10, 0.42)'

export default function MuqarnasView({ mesh, view, palette, playKey, reduced, label, onRotate, onDone }) {
  const wrapRef = useRef(null)
  const cvRef = useRef(null)
  const st = useRef({ p: 0, raf: 0, w: 0, h: 0, seen: false })
  const props = useRef({ mesh, view, palette })
  props.current = { mesh, view, palette }
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  const draw = (p) => {
    const cv = cvRef.current
    const s = st.current
    if (!cv || !s.w) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    const { mesh: m, view: v, palette: pal } = props.current
    const dpr = cv.width / s.w
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = BG
    ctx.fillRect(0, 0, s.w, s.h)
    const cam = makeCamera(v, m.top)
    const fit = fitView(cam, m, s.w, s.h)
    const items = frame(m, p, v, fit, pal)
    ctx.lineJoin = 'round'
    for (const it of items) {
      for (const t of it.tris) {
        const q = t.pts
        ctx.beginPath()
        ctx.moveTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); ctx.lineTo(q[4], q[5]); ctx.closePath()
        ctx.fillStyle = t.fill
        ctx.strokeStyle = t.fill
        ctx.lineWidth = 0.7
        ctx.fill(); ctx.stroke()
      }
      const e = it.edge
      ctx.beginPath()
      ctx.moveTo(e[0], e[1])
      for (let k = 2; k < e.length; k += 2) ctx.lineTo(e[k], e[k + 1])
      ctx.closePath()
      ctx.strokeStyle = EDGE
      ctx.lineWidth = 0.8
      ctx.stroke()
    }
  }
  const drawRef = useRef(draw)
  drawRef.current = draw

  const play = (announce) => {
    const s = st.current
    cancelAnimationFrame(s.raf)
    const max = props.current.mesh.maxTier
    if (reduced || typeof requestAnimationFrame !== 'function') {
      s.p = Infinity
      drawRef.current(Infinity)
      doneRef.current?.(announce)
      return
    }
    const t0 = performance.now()
    const step = (now) => {
      const p = progressAt(now - t0, max)
      if (p >= max) {
        s.p = Infinity
        drawRef.current(Infinity)
        doneRef.current?.(announce)
        return
      }
      s.p = p
      drawRef.current(p)
      s.raf = requestAnimationFrame(step)
    }
    s.p = 0
    drawRef.current(0)
    s.raf = requestAnimationFrame(step)
  }
  const playRef = useRef(play)
  playRef.current = play

  // Ölçü: konteynerin eni, kvadrat; piksel sıxlığı ən çox 2
  useEffect(() => {
    const wrap = wrapRef.current, cv = cvRef.current
    if (!wrap || !cv) return undefined
    const fit = () => {
      const w = Math.max(1, Math.round(wrap.clientWidth))
      const h = w
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const s = st.current
      if (s.w === w && cv.width === Math.round(w * dpr)) return
      s.w = w; s.h = h
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr)
      cv.style.height = `${h}px`
      drawRef.current(s.p)
    }
    fit()
    let ro = null
    if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(fit); ro.observe(wrap) }
    else window.addEventListener('resize', fit)
    return () => { if (ro) ro.disconnect(); else window.removeEventListener('resize', fit) }
  }, [])

  // İlk qurulma — görünüş ekrana girəndə bir dəfə
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return undefined
    const s = st.current
    const start = () => { if (!s.seen) { s.seen = true; playRef.current(false) } }
    if (typeof IntersectionObserver !== 'function') { start(); return undefined }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { start(); io.disconnect() } }, { threshold: 0.25 })
    io.observe(wrap)
    return () => io.disconnect()
  }, [])

  // «Bir də qur»
  useEffect(() => {
    if (playKey > 0) { st.current.seen = true; playRef.current(true) }
  }, [playKey])

  // Plan, görünüş və ya material dəyişdi — animasiya getmirsə, cari vəziyyəti yenidən çək
  useEffect(() => {
    const s = st.current
    if (reduced && s.seen) s.p = Infinity
    if (!s.raf || s.p === Infinity || s.p === 0) drawRef.current(s.p)
  }, [mesh, view, palette, reduced])

  useEffect(() => () => cancelAnimationFrame(st.current.raf), [])

  // Sürüşdürərək döndərmə
  const drag = useRef(null)
  const onDown = (e) => {
    drag.current = { x: e.clientX, id: e.pointerId }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onMove = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) < 1) return
    d.x = e.clientX
    onRotate(dx * 0.45)
  }
  const onUp = () => { drag.current = null }

  return (
    <div className="mq-view" ref={wrapRef} dir="ltr">
      <canvas ref={cvRef} className="mq-view__cv" role="img" aria-label={label} data-testid="mq-canvas"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
    </div>
  )
}
