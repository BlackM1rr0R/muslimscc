// ═══════════════════════════════════════════════════════
// "Aşağı çək — yenilə" — hilal göstəricisi. YALNIZ quraşdırılmış PWA + toxunuş ekranı
// (App.jsx PtrHost yoxlayır; orada brauzerin öz çək-yenilə jesti yoxdur).
//
// • Səhifə ən yuxarıdadırsa (scrollY = 0) aşağı çəkəndə hilal yuxarıdan enir və dolur;
//   həddi (utils/pullRefresh PTR.threshold) keçib buraxanda səhifə yenilənir:
//   səhifənin öz yumşaq yeniləməsi varsa (registerSoftRefresh — məs. /prayer) o, yoxsa tam yükləmə.
// • Başlamır: üfüqi sürüşmədə (mushaf vərəqi, karusellər), dialoqda, yazı sahəsində,
//   öz scroll-u olan paneldə, mushaf səhnəsində (canStartPull).
// • html.qm-ptr-on → overscroll-behavior-y: none — iOS "rezin" sıçrayışı və Android parıltısı
//   göstərici ilə yarışmasın.
// • Dinləyicilər passive-dir (scroll-u heç vaxt bloklamır). Çəkmə zamanı React render etmir:
//   rAF ilə yalnız transform / opacity yazılır.
// • Hərəkəti azalt: göstərici barmağı izləmir, animasiya yoxdur — həddi keçəndə buraxan kimi
//   dərhal yenilənir (fırlanan göstərici də yoxdur).
// ═══════════════════════════════════════════════════════
import { useEffect, useId, useRef, useState } from 'react'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import { isReduced } from '../motion/reduced'
import { PTR, classifyPull, pullDistance, pullProgress, shouldRefresh, canStartPull, runRefresh } from '../utils/pullRefresh'
import { playUi } from '../utils/uiSound'
import '../styles/PullToRefresh.css'

const L = {
  az: { refreshing: 'Yenilənir…', done: 'Yeniləndi' },
  en: { refreshing: 'Refreshing…', done: 'Updated' },
  ru: { refreshing: 'Обновление…', done: 'Обновлено' },
  ar: { refreshing: 'جارٍ التحديث…', done: 'تم التحديث' },
  tr: { refreshing: 'Yenileniyor…', done: 'Yenilendi' },
}

// Hilal (Icon.jsx "moon" ilə eyni forma), 24 şəbəkə
const CRESCENT = 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'
const HIDE_Y = -64

export default function PullToRefresh() {
  const { lang } = useLang()
  const l = pickUi(L, lang)
  const lRef = useRef(l)
  lRef.current = l
  const boxRef = useRef(null)
  const fillRef = useRef(null)
  const [msg, setMsg] = useState('')
  const clipId = `ptr-clip-${useId().replace(/:/g, '')}`

  useEffect(() => {
    const root = document.documentElement
    root.classList.add('qm-ptr-on')
    const box = boxRef.current
    const fill = fillRef.current
    let g = null       // aktiv jest: { x, y, state, d }
    let raf = 0
    let busy = false
    let ready = false

    const paint = () => {
      raf = 0
      if (!box) return
      const d = g ? g.d : 0
      const p = pullProgress(d)
      const reduced = isReduced()
      // Hərəkəti azalt: sabit yerdə görünür, yalnız dolma dəyişir
      const y = reduced ? (d > 0 ? 16 : HIDE_Y) : HIDE_Y + Math.min(d, PTR.max) + 16
      box.style.transform = `translate3d(-50%, ${y}px, 0) rotate(${reduced ? 0 : Math.round(-40 + p * 40)}deg)`
      box.style.opacity = d > 0 ? String(Math.min(1, 0.35 + p)) : '0'
      if (fill) fill.style.transform = `translateY(${(24 * (1 - p)).toFixed(2)}px)`
      const r = shouldRefresh(d)
      if (r !== ready) { ready = r; box.classList.toggle('is-ready', r) }
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(paint) }
    const hide = () => {
      box?.classList.remove('is-busy', 'is-ready', 'is-drag')
      ready = false
      g = null
      schedule()
    }

    const onStart = (e) => {
      if (busy) return
      // Əvvəlki jestdən qalıq (touchend itibsə) — təmizlə
      if (g) hide()
      if (e.touches.length !== 1 || window.scrollY > 0) { g = null; return }
      if (!canStartPull(e.target)) { g = null; return }
      const t = e.touches[0]
      g = { x: t.clientX, y: t.clientY, state: 'wait', d: 0 }
    }
    const onMove = (e) => {
      if (!g) return
      if (e.touches.length !== 1 || window.scrollY > 0) { hide(); return }
      const t = e.touches[0]
      const dx = t.clientX - g.x, dy = t.clientY - g.y
      if (g.state === 'wait') {
        const s = classifyPull(dx, dy)
        if (s === 'cancel') { hide(); return }
        if (s !== 'pull') return
        g.state = 'pull'
        box?.classList.add('is-drag')
        setMsg('')
      }
      g.d = pullDistance(dy - PTR.slop)
      schedule()
    }
    const onEnd = () => {
      if (!g || g.state !== 'pull') { g = null; return }
      const go = shouldRefresh(g.d)
      box?.classList.remove('is-drag')
      if (!go) { hide(); return }
      busy = true
      g = { ...g, d: PTR.threshold }
      schedule()
      box?.classList.add('is-busy')
      setMsg(lRef.current.refreshing)
      runRefresh().then((how) => {
        if (how !== 'soft') return      // tam yükləmə — səhifə gedir
        playUi('confirm')
        setMsg(lRef.current.done)
        busy = false
        hide()
      })
    }

    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: true })
    window.addEventListener('touchend', onEnd, { passive: true })
    window.addEventListener('touchcancel', hide, { passive: true })
    return () => {
      root.classList.remove('qm-ptr-on')
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', hide)
    }
  }, [])

  return (
    <>
      <div ref={boxRef} className="qm-ptr" aria-hidden="true" data-testid="ptr">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <defs>
            <clipPath id={clipId}><path d={CRESCENT} /></clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <rect ref={fillRef} className="qm-ptr__fill" x="0" y="0" width="24" height="24" stroke="none" />
          </g>
          <path d={CRESCENT} />
        </svg>
      </div>
      {/* Ekran oxuyucusu üçün vəziyyət (boş role=status zərərsizdir; role=alert deyil) */}
      <span className="qm-sr-only" role="status" aria-live="polite">{msg}</span>
    </>
  )
}
