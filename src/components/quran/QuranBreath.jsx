// ═══════════════════════════════════════════════════════
// «Tilavətin nəfəsi» — qari oxuyarkən oxunan ayənin ərəb mətni onun canlı səs gücü ilə
// yumşaq işıqlanır, altında isə nazik xəttatlıq işıq lenti sağdan sola axır.
//
// • Mətnə, hərflərə TOXUNULMUR: kartın içinə (portal) ayrıca qat qoyulur — mətnin arxasında
//   işıq (yalnız opacity dəyişir — kompozitor) və altında kiçik <canvas> lent.
// • Səs: QuranPlayer → utils/quranBreath (AnalyserNode). Yalnız CORS-lu quran.com faylı
//   qoşulur; başqa mənbədə komponent ümumiyyətlə render olunmur (player.breathing=false).
// • Xərc: TƏK requestAnimationFrame dövrü, yalnız oxuyarkən, vərəq görünəndə və kart ekranda
//   olanda (IntersectionObserver). Dövrdə layout oxunmur; ölçü yalnız ResizeObserver-dən.
// • Hərəkəti azalt (sistem / html.a11y-reduce-motion) — heç nə çəkilmir.
// • Səs yazılmır, saxlanmır, göndərilmir: analizatorun hər kadrı ölçülüb atılır.
// • Lentin qələm ucu — VoiceRibbon ilə eyni (utils/voiceRibbon → nibQuad, ~70°).
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useReduced } from '../../motion/reduced'
import { frameRms, rmsToLevel, follow, glowOpacity, withAlpha } from '../../utils/quranBreath'
import { nibQuad } from '../../utils/voiceRibbon'
import '../../styles/QuranBreath.css'

const COLS = 44          // lentin nöqtələri
const STEP_MS = 45       // yeni nöqtə hər 45 ms (lent ~2 s-də sağdan sola keçir)
const RIBBON_H = 16      // CSS ilə eyni (.qbr__ribbon)

/**
 * analyser() — AnalyserNode və ya null; ayah — oxunan ayə; listRef — ayə siyahısı
 */
export default function QuranBreath({ analyser, ayah, listRef }) {
  const reduced = useReduced('decor')
  const [host, setHost] = useState(null)   // { card, box: { top, left, width, height } }
  const glowRef = useRef(null)
  const canvasRef = useRef(null)

  // Oxunan ayənin kartı və ərəb mətninin yeri (kartın içində)
  useEffect(() => {
    if (reduced) { setHost(null); return undefined }
    const card = listRef?.current?.querySelector(`#ayah-${ayah}`) || document.getElementById(`ayah-${ayah}`)
    const ar = card?.querySelector('.ayah-arabic')
    if (!card || !ar) { setHost(null); return undefined }
    const measure = () => {
      const c = card.getBoundingClientRect()
      const a = ar.getBoundingClientRect()
      const box = {
        top: Math.round(a.top - c.top - card.clientTop),
        left: Math.round(a.left - c.left - card.clientLeft),
        width: Math.round(a.width),
        height: Math.round(a.height),
      }
      setHost(h => (h && h.card === card && h.box.top === box.top && h.box.left === box.left
        && h.box.width === box.width && h.box.height === box.height ? h : { card, box }))
    }
    measure()
    let ro = null
    if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(measure); ro.observe(ar); ro.observe(card) }
    // React kartın className-ini idarə edir — işarə ayrıca atributdadır (CSS: [data-breath])
    card.setAttribute('data-breath', '')
    return () => { ro?.disconnect(); card.removeAttribute('data-breath') }
  }, [ayah, reduced, listRef])

  // Tək rAF dövrü
  useEffect(() => {
    const an = host ? analyser?.() : null
    const glow = glowRef.current
    const cv = canvasRef.current
    if (!an || !glow || !cv) return undefined
    const g = cv.getContext('2d')
    if (!g) return undefined
    const W = Math.max(1, host.box.width)
    const H = RIBBON_H
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    cv.width = Math.round(W * dpr)
    cv.height = Math.round(H * dpr)
    // Rənglər bir dəfə (açıq / tünd mövzu CSS dəyişənlərindən)
    const css = getComputedStyle(host.card)
    // Kanvas rəngi normallaşdırır (#hex / rgb) — color-mix və s. də düzgün oxunsun
    g.fillStyle = css.getPropertyValue('--accent').trim() || '#c9a227'
    const accent = g.fillStyle
    const grad = g.createLinearGradient(W, 0, 0, 0)   // sağdan (yeni) sola (köhnə)
    grad.addColorStop(0, withAlpha(accent, 0.85))
    grad.addColorStop(0.55, withAlpha(accent, 0.45))
    grad.addColorStop(1, withAlpha(accent, 0))

    const buf = new Float32Array(an.fftSize)
    const hist = new Float32Array(COLS)
    const step = W / (COLS - 2)
    const pts = Array.from({ length: COLS }, () => ({ x: 0, y: 0, w: 0 }))
    let raf = 0
    let last = 0
    let lvl = 0
    let acc = 0
    let onScreen = true

    const frame = (t) => {
      raf = 0
      const dt = last ? Math.min(64, t - last) : 16
      last = t
      an.getFloatTimeDomainData(buf)
      lvl = follow(lvl, rmsToLevel(frameRms(buf)), dt)
      glow.style.opacity = String(glowOpacity(lvl))
      acc += dt
      while (acc >= STEP_MS) { hist.copyWithin(0, 1); hist[COLS - 1] = lvl; acc -= STEP_MS }
      // Lent: ən yeni nöqtə sağ kənarda, köhnələr sola axır və solur
      const shift = (acc / STEP_MS) * step
      for (let i = 0; i < COLS; i++) {
        const p = pts[i]
        p.x = W - (COLS - 1 - i) * step - shift + step
        p.y = H / 2 + Math.sin(i * 0.55 + t * 0.0016) * H * 0.14
        p.w = 0.5 + hist[i] * H * 0.55
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      g.fillStyle = grad
      g.beginPath()
      for (let i = 1; i < COLS; i++) {
        const q = nibQuad(pts[i - 1], pts[i])
        g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.lineTo(q[4], q[5]); g.lineTo(q[6], q[7]); g.closePath()
      }
      g.fill()
      schedule()
    }
    const schedule = () => {
      if (!raf && onScreen && document.visibilityState === 'visible') raf = requestAnimationFrame(frame)
    }
    const halt = () => { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0 }
    const onVis = () => { if (document.visibilityState === 'visible') schedule(); else halt() }
    let io = null
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver((es) => {
        onScreen = es[es.length - 1].isIntersecting
        if (onScreen) schedule(); else halt()
      })
      io.observe(host.card)
    }
    document.addEventListener('visibilitychange', onVis)
    schedule()
    return () => {
      halt()
      io?.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      glow.style.opacity = '0'
    }
  }, [host, analyser])

  if (!host || reduced) return null
  const { top, left, width, height } = host.box
  return createPortal(
    <span className="qbr" aria-hidden="true" data-testid="quran-breath" style={{ top, left, width, height }}>
      <span className="qbr__glow" ref={glowRef} />
      <canvas className="qbr__ribbon" ref={canvasRef} />
    </span>,
    host.card,
  )
}
