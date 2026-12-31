// Hava effektinin canvas-ı (məntiq: weatherFx.js). hero — ana səhifənin hero-su: kart və mətn nəzərə alınır.
// Tema və ya «hərəkəti azalt» dəyişəndə yenidən qurulur.
import { useEffect, useRef } from 'react'
import { startWeatherFx } from './weatherFx'

export default function WeatherCanvas({ kind, code, wind, hero = false, dark = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const root = document.documentElement
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const host = hero ? el.closest('.hp-hero') : null
    let stop = () => {}
    let key = ''
    const run = () => {
      const o = {
        dark: dark || root.dataset.theme === 'dark',
        still: Boolean(mq?.matches) || root.classList.contains('a11y-reduce-motion'),
        lite: root.classList.contains('wow-lite'),
      }
      const k = JSON.stringify(o)
      if (k === key) return
      key = k
      stop()
      stop = startWeatherFx(el, { kind, code, wind, ...o, obstacle: host?.querySelector('.hp-pc'), quiet: host?.querySelector('.hp-hero-content') })
    }
    run()
    const mo = new MutationObserver(run)
    mo.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] })
    mq?.addEventListener?.('change', run)
    return () => { mo.disconnect(); mq?.removeEventListener?.('change', run); stop() }
  }, [kind, code, wind, hero, dark])
  return <canvas ref={ref} className="wx-canvas" data-kind={kind} data-testid={hero ? 'hero-weather' : undefined} aria-hidden="true" />
}
