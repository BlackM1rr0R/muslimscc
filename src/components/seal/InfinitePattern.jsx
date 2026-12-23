// ═══════════════════════════════════════════════════════
// InfinitePattern — «Sonsuz naxış»: səkkizguşəli ulduz naxışına çox yavaş, sonsuz yaxınlaşma (tam ekran)
//
//   <InfinitePattern onClose={…} />     (tənbəl chunk — /seal və /dhikr düyməsindən açılır)
//
// • Hesab — utils/infinitePattern (iki qat, nisbət 1+√2, şəffaflıqlar cəmi 1 → tikişsiz dövr).
// • Canvas 2D: naxış bir dəfə Path2D xanalarına yığılır; hər kadrda yalnız setTransform + stroke
//   (yalnız ekrana düşən xanalar). DPR ≤ 1.25. Səhifə gizlənəndə və ya «Dayandır»da dövr dayanır.
// • Hərəkət azaldılıbsa — hərəkətsiz tək qat (yalnız ölçü dəyişəndə yenidən çəkilir).
// • İstəyə görə: zikr sayğacı (toxunuş = 1, useHaptic titrəməsi, 33-də uzun) və yumşaq külək səsi
//   (utils/ambient — cihazda sintez). Say heç yerdə saxlanmır.
// • Brauzerin <dialog>-u: fokus tələsi, Esc, telefonda Geri (useBackToClose); bağlananda fokus açan
//   düyməyə qayıdır, səs dayanır.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { useBackToClose } from '../../utils/useBackToClose'
import { isReduced } from '../../motion/reduced.js'
import { haptic } from '../../hooks/useHaptic'
import { playAmbient, stopAmbient, ambientKind, onAmbientChange } from '../../utils/ambient'
import { layersAt, patternSegments, chainSegments, gridLines, viewBox, cellsIn, baseScale, PERIOD_MS } from '../../utils/infinitePattern'
import { SEAL_T } from './sealText'
import '../../styles/InfinitePattern.css'

// Naxışın radiusu (vahid) və xananın tərəfi — ən incə görünən qat telefonun hündür ekranını da örtsün
const MAX_R = 48
const GRID = 6
const SOUND = 'wind'
// Rənglər: [fon, zolaq, zolağın içi]
const COLORS = { dark: ['#07101f', '#d8b46a', '#07101f'], light: ['#f5efe1', '#1c3b5a', '#f5efe1'] }

// Naxış bir dəfə hesablanır — hər xana üçün bir Path2D (brauzerdə)
let cache = null
function paths() {
  if (cache) return cache
  const grid = gridLines(chainSegments(patternSegments(MAX_R)), GRID)
  const byKey = new Map()
  for (const [key, lines] of grid.cells) {
    const p = new Path2D()
    for (const l of lines) l.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
    byKey.set(key, p)
  }
  cache = { grid, byKey }
  return cache
}

export default function InfinitePattern({ lang: langProp, onClose }) {
  const ctxLang = useLang()
  const lang = langProp || ctxLang.lang
  const t = pickUi(SEAL_T, lang, 'en')
  const dlg = useRef(null)
  const canvas = useRef(null)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [counter, setCounter] = useState(false)
  const [count, setCount] = useState(0)
  const [sound, setSound] = useState(false)
  const [idle, setIdle] = useState(false)
  const st = useRef({ elapsed: 0, last: 0, theme: 'dark', redraw: null })

  const close = useCallback(() => onClose?.(), [onClose])
  useBackToClose(true, close)

  // Dialoq: modal aç, Esc → bağla; bağlananda fokus açan düyməyə qayıtsın, səs dayansın
  useEffect(() => {
    const d = dlg.current
    const opener = document.activeElement
    if (d && !d.open) { try { d.showModal() } catch { d.setAttribute('open', '') } }
    const onCancel = (e) => { e.preventDefault(); close() }
    d?.addEventListener('cancel', onCancel)
    return () => {
      d?.removeEventListener('cancel', onCancel)
      if (ambientKind() === SOUND) stopAmbient()
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus()
    }
  }, [close])

  useEffect(() => {
    setReduced(isReduced())
    try { st.current.theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light' } catch { /* */ }
    setSound(ambientKind() === SOUND)
    return onAmbientChange(k => setSound(k === SOUND))
  }, [])

  // İdarə zolağı 4 s toxunulmayanda sönükləşir (fokus və ya hərəkət — yenə görünür)
  useEffect(() => {
    let timer = 0
    const wake = () => { setIdle(false); clearTimeout(timer); timer = setTimeout(() => setIdle(true), 4000) }
    const d = dlg.current
    wake()
    d?.addEventListener('pointermove', wake)
    d?.addEventListener('pointerdown', wake)
    d?.addEventListener('keydown', wake)
    return () => { clearTimeout(timer); d?.removeEventListener('pointermove', wake); d?.removeEventListener('pointerdown', wake); d?.removeEventListener('keydown', wake) }
  }, [])

  // Çəkiliş dövrü
  useEffect(() => {
    const cv = canvas.current
    const ctx = cv?.getContext?.('2d')
    if (!ctx || typeof Path2D !== 'function') return undefined
    const s = st.current
    const ps = paths()
    let raf = 0, W = 0, H = 0, dpr = 1, base = 1
    const fit = () => {
      dpr = Math.min(1.25, window.devicePixelRatio || 1)
      W = cv.clientWidth; H = cv.clientHeight
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
      base = baseScale(W, H)
    }
    const draw = () => {
      const [bg, strap, inner] = COLORS[s.theme]
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalAlpha = 1
      ctx.fillStyle = bg; ctx.fillRect(0, 0, cv.width, cv.height)
      const u = reduced ? 0 : s.elapsed / PERIOD_MS
      ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'
      for (const L of layersAt(u)) {
        if (L.alpha < 0.01) continue
        const k = base * L.scale
        const c = Math.cos(L.rot) * k * dpr, sn = Math.sin(L.rot) * k * dpr
        ctx.setTransform(c, sn, -sn, c, (W / 2) * dpr, (H / 2) * dpr)
        // Yalnız ekrana düşən xanalar
        const keys = cellsIn(ps.grid, viewBox(W, H, k, L.rot, GRID + 1))
        ctx.globalAlpha = L.alpha
        ctx.strokeStyle = strap; ctx.lineWidth = 0.12
        for (const key of keys) ctx.stroke(ps.byKey.get(key))
        // Zolağın içi — solğun (incə) qatda görünmür, çəkilmir
        if (L.alpha < 0.35) continue
        ctx.strokeStyle = inner; ctx.lineWidth = 0.045
        for (const key of keys) ctx.stroke(ps.byKey.get(key))
      }
    }
    const loop = (ts) => {
      const dt = s.last ? Math.min(50, ts - s.last) : 0
      s.last = ts
      s.elapsed += dt
      draw()
      raf = requestAnimationFrame(loop)
    }
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }
    const start = () => {
      stop()
      s.last = 0
      if (reduced || paused) draw()
      else raf = requestAnimationFrame(loop)
    }
    const onVis = () => { if (document.visibilityState === 'hidden') stop(); else start() }
    fit()
    start()
    let ro = null
    if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => { fit(); if (!raf) draw() }); ro.observe(cv) }
    document.addEventListener('visibilitychange', onVis)
    return () => { stop(); ro?.disconnect(); document.removeEventListener('visibilitychange', onVis) }
  }, [paused, reduced])

  const tap = () => {
    const next = count + 1
    setCount(next)
    haptic(next % 33 === 0 ? 60 : 12)
  }
  const toggleSound = () => {
    if (sound) stopAmbient()
    else playAmbient(SOUND)
  }

  return (
    <dialog ref={dlg} className={`ip${idle ? ' ip--idle' : ''}`} aria-labelledby="ip-ttl" data-testid="infinite-pattern" dir={lang === 'ar' ? 'rtl' : undefined}>
      <canvas ref={canvas} className="ip__cv" role="img" aria-label={t.canvas} data-testid="ip-canvas" data-reduced={reduced ? 'true' : 'false'} />
      <div className="ip__vignette" aria-hidden="true" />
      {counter && (
        <button type="button" className="ip__tap" onClick={tap} aria-label={t.tap} data-testid="ip-tap">
          <span className="ip__count ui-num" aria-hidden="true">{count}</span>
          <span className="ip__hint" aria-hidden="true">{t.tap}</span>
        </button>
      )}
      <span className="ui-sr-only" aria-live="polite" aria-atomic="true" data-testid="ip-live">{counter && count > 0 ? String(count) : paused ? t.paused : ''}</span>
      <header className="ip__bar">
        <h2 id="ip-ttl" className="ip__title">{t.infTitle}</h2>
        <div className="ip__ctrl">
          {!reduced && (
            <button type="button" className="ip__btn" aria-pressed={paused} onClick={() => setPaused(p => !p)} data-testid="ip-pause">
              <Icon name={paused ? 'play' : 'pause'} size={18} /> <span>{paused ? t.resume : t.pause}</span>
            </button>
          )}
          <button type="button" className="ip__btn" aria-pressed={counter} onClick={() => setCounter(v => !v)} data-testid="ip-counter">
            <Icon name="dhikr" size={18} /> <span>{t.counter}</span>
          </button>
          {counter && count > 0 && (
            <button type="button" className="ip__btn" onClick={() => setCount(0)} data-testid="ip-reset">
              <Icon name="refresh" size={18} /> <span>{t.reset}</span>
            </button>
          )}
          <button type="button" className="ip__btn" aria-pressed={sound} onClick={toggleSound} data-testid="ip-sound">
            <Icon name="wind" size={18} /> <span>{t.sound}</span>
          </button>
          <button type="button" className="ip__btn ip__btn--close" onClick={close} aria-label={t.close} data-testid="ip-close">
            <Icon name="close" size={20} />
          </button>
        </div>
      </header>
      {reduced && <p className="ip__still">{t.still}</p>}
    </dialog>
  )
}
