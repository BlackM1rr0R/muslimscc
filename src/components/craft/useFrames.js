// Animasiya kadrları (təxminən 30 kadr/s): yalnız active olanda, element ekranda və vərəq görünəndə işləyir.
// cb(dt) — keçən vaxt saniyə ilə (ən çox 0.1, uzun fasilədən sonra sıçrayış olmasın).
import { useEffect, useRef } from 'react'

export function useFrames(ref, active, cb) {
  const fn = useRef(cb)
  fn.current = cb
  useEffect(() => {
    const el = ref.current
    if (!active || !el) return undefined
    let raf = 0, last = 0, seen = true, alive = true
    const tick = (now) => {
      raf = 0
      if (!alive) return
      if (!last) last = now
      const dt = (now - last) / 1000
      if (dt >= 0.03) { last = now; fn.current(Math.min(dt, 0.1)) }
      run()
    }
    const run = () => { if (alive && seen && !document.hidden && !raf) raf = requestAnimationFrame(tick) }
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0 }
    const onVis = () => { if (document.hidden) stop(); else run() }
    let io
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run(); else stop() })
      io.observe(el)
    }
    document.addEventListener('visibilitychange', onVis)
    run()
    return () => { alive = false; stop(); io?.disconnect(); document.removeEventListener('visibilitychange', onVis) }
  }, [ref, active])
}
