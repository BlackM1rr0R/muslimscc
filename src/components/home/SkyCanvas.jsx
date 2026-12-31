// Hero səmasının canvas-ı (məntiq: skyFx.js): buludlar, sübh-məğrib işığı, göy qurşağı.
// HeroSkyClock çəkir — dövr və günəşin yeri oradan gəlir, günəşi sürüşdürəndə bulud da rəngini dəyişir.
import { useEffect, useRef } from 'react'
import { startSkyFx } from './skyFx'

export default function SkyCanvas({ amount, wind, wet, period, sunX, rainbow }) {
  const ref = useRef(null)
  const fx = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const root = document.documentElement
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const env = () => ({
      dark: root.dataset.theme === 'dark',
      still: Boolean(mq?.matches) || root.classList.contains('a11y-reduce-motion'),
      lite: root.classList.contains('wow-lite'),
    })
    let key = JSON.stringify(env())
    fx.current = startSkyFx(el, { ...env(), amount: 0, sunX: 0.5 })
    const run = () => { const e = env(), k = JSON.stringify(e); if (k !== key) { key = k; fx.current?.update(e) } }
    const mo = new MutationObserver(run)
    mo.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] })
    mq?.addEventListener?.('change', run)
    return () => { mo.disconnect(); mq?.removeEventListener?.('change', run); fx.current?.stop(); fx.current = null }
  }, [])
  useEffect(() => { fx.current?.update({ amount, wind, wet, period, sunX, rainbow }) }, [amount, wind, wet, period, sunX, rainbow])
  return <canvas ref={ref} className="hp-clouds" data-testid="hero-clouds" data-amount={amount.toFixed(2)} data-rainbow={rainbow ? '1' : undefined} aria-hidden="true" />
}
