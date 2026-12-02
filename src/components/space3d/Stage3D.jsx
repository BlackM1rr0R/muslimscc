// ═══════════════════════════════════════════════════════
// Stage3D — 3D səhnənin React qabığı: altda SVG (children), üstdə WebGL kətanı
//
//   <Stage3D load={() => import('./xScene')} params={{…}} onEvent={fn}><svg…/></Stage3D>
//
// • Prerender = ilk render: yalnız SVG. Mount-dan sonra: hərəkət azaldılıbsa — SVG-də qalır; deyilsə səhnə
//   ekrana yaxınlaşanda ayrıca chunk yüklənir (three.js), WebGL yoxdursa yenə SVG.
// • Səhnə modulu: mount(host, params, { onEvent, onLost }) → { update(params), dispose() }.
// • load modul səviyyəsində sabit funksiya olmalıdır. Ölçü CSS-dədir — yüklənmə zamanı tullanma yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '../kiswa/useArtPlay'

export default function Stage3D({ load, params, onEvent, children, className = '', testId }) {
  const hostRef = useRef(null)
  const inst = useRef(null)
  const latest = useRef(params)
  const cb = useRef(onEvent)
  const [mode, setMode] = useState('svg')   // svg | reduced | loading | gl | nogl
  useEffect(() => {
    latest.current = params
    cb.current = onEvent
    inst.current?.update(params)
  })

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    if (reducedMotion()) { setMode('reduced'); return undefined }
    let dead = false
    const stop = () => { inst.current?.dispose(); inst.current = null }
    const start = async () => {
      setMode('loading')
      try {
        const m = await load()
        if (dead) return
        inst.current = m.mount(host, latest.current, {
          onEvent: (e) => cb.current?.(e),
          onLost: () => { stop(); if (!dead) setMode('nogl') },
        })
        setMode('gl')
      } catch { if (!dead) { host.replaceChildren(); setMode('nogl') } }
    }
    let io = null
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver((es) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start() } }, { rootMargin: '300px 0px' })
      io.observe(host)
    } else start()
    return () => { dead = true; io?.disconnect(); stop() }
  }, [load])

  return (
    <div className={`s3-stage ${className}`} data-testid={testId} data-mode={mode}>
      <div className="s3-fallback">{children}</div>
      <div className="s3-canvas" ref={hostRef} aria-hidden="true" />
    </div>
  )
}
