// Hündür qabın içində yapışqan (sticky) səhnə: sürüşmə → irəliləyiş 0..1 və geri (setP → window.scrollTo).
// • Qab hündür deyilsə (hərəkət azaldılıb, alçaq ekran — Space3D.css) irəliləyiş birbaşa dəyişir.
// • Prerender = ilk render: p = 0. Ölçü yalnız kadrda bir dəfə və qab ekranda olanda oxunur.
import { useCallback, useEffect, useRef, useState } from 'react'

const clamp01 = (x) => Math.min(1, Math.max(0, x))

export default function useScrollProgress() {
  const wrapRef = useRef(null)
  const stickRef = useRef(null)
  const [p, setState] = useState(0)

  const span = () => {
    const w = wrapRef.current, s = stickRef.current
    return w && s ? w.offsetHeight - s.offsetHeight : 0
  }
  const stickTop = () => parseFloat(getComputedStyle(stickRef.current).top) || 0

  useEffect(() => {
    const w = wrapRef.current
    if (!w) return undefined
    let raf = 0, on = false
    const read = () => {
      raf = 0
      const d = span()
      if (d < 120) return
      setState(Math.round(clamp01((stickTop() - w.getBoundingClientRect().top) / d) * 1000) / 1000)
    }
    const onScroll = () => { if (on && !raf) raf = requestAnimationFrame(read) }
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; onScroll() })
    io.observe(w)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll) }
  }, [])

  const setP = useCallback((v, smooth = false) => {
    const to = clamp01(v)
    const d = span()
    if (d >= 120) {
      const top = window.scrollY + wrapRef.current.getBoundingClientRect().top - stickTop() + to * d
      window.scrollTo({ top, behavior: smooth ? 'smooth' : 'instant' })
      if (smooth) return
    }
    setState(Math.round(to * 1000) / 1000)
  }, [])

  return { wrapRef, stickRef, p, setP }
}
