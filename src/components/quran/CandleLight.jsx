// ═══════════════════════════════════════════════════════
// CandleLight — "Şam işığı" gecə oxu rejimi (/quran/<surə>, /mushaf). Saf hissə: utils/candleLight.js
//
//   <CandleLight rootRef={listRef} itemSelector="[data-ayah]" activeSelector=".ayah-card.is-playing" raise />
//
// • Bir sabit qat (body-yə portal, pointer-events: none): radial gradient — kənarlar isti
//   qaranlıq, ortada şam işığı. Qat 2×ekran ölçüsündədir və YALNIZ transform ilə hədəfin
//   üstünə gəzir (layout yox, rəngləmə yox — kompozitor).
// • Hədəf: activeSelector (oxunan ayə / söz) varsa o, yoxsa ekranın ortasındakı element
//   (IntersectionObserver görünənləri verir; onların arasından mərkəzə ən yaxını — yalnız IO
//   hadisəsində). Yeni kartlar və sinif dəyişikliyi — MutationObserver; sürüşmədə rAF-da TƏK
//   getBoundingClientRect (yazı — yalnız transform).
// • raise: aktiv kart qatdan yuxarı qalxır (.is-candle) — mətni heç qaralmır.
// • QuranZen-in tam ekran gecə qaralmasını təkrarlamır: bu, adi sürüşən oxuyucu üçündür.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { glowCenter, veilTransform } from '../../utils/candleLight'
import '../../styles/CandleLight.css'

export default function CandleLight({ rootRef, itemSelector, activeSelector = '', raise = false }) {
  const veilRef = useRef(null)

  useEffect(() => {
    const root = rootRef?.current
    const veil = veilRef.current
    if (!root || !veil) return undefined
    let target = null
    let centred = null
    let raf = 0
    const visible = new Set()
    // Görünənlərdən ekranın mərkəzinə ən yaxın olan (oxular bir yerdə, yazı yoxdur)
    const nearest = () => {
      const mid = window.innerHeight / 2
      let best = null, bestD = Infinity
      for (const el of visible) {
        if (!el.isConnected) { visible.delete(el); continue }
        const r = el.getBoundingClientRect()
        const d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid))
        if (d < bestD) { bestD = d; best = el }
      }
      return best
    }

    const paint = () => {
      raf = 0
      const vw = window.innerWidth, vh = window.innerHeight
      const r = target && target.isConnected ? target.getBoundingClientRect() : null
      veil.style.transform = veilTransform(glowCenter(r, vw, vh), vw, vh)
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(paint) }

    const pick = () => {
      const active = activeSelector ? root.querySelector(activeSelector) : null
      const next = active || (centred && centred.isConnected ? centred : null)
      if (next !== target) {
        if (raise) { target?.classList.remove('is-candle'); next?.classList.add('is-candle') }
        target = next
      }
      schedule()
    }

    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
      for (const e of entries) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target) }
      centred = nearest()
      pick()
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] })
    const observeAll = () => { if (io) root.querySelectorAll(itemSelector).forEach(el => io.observe(el)) }
    observeAll()

    let pending = false
    const mo = new MutationObserver((list) => {
      if (list.some(m => m.type === 'childList')) observeAll()
      if (pending) return
      pending = true
      requestAnimationFrame(() => { pending = false; pick() })
    })
    mo.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    pick()
    return () => {
      io?.disconnect(); mo.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (raf) cancelAnimationFrame(raf)
      if (raise) target?.classList.remove('is-candle')
    }
  }, [rootRef, itemSelector, activeSelector, raise])

  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="candle" aria-hidden="true" data-testid="candle-light">
      <div className="candle__veil" ref={veilRef} />
    </div>,
    document.body,
  )
}
