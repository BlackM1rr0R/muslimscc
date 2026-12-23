// ═══════════════════════════════════════════════════════
// Daxili keçid önbaxışı — hadisələr (2026-12-22). Kartın özü (components/LinkPreviewCard) ayrı chunk-dır və
// İLK ehtiyacda (hover / fokus / uzun basış) import olunur; bu host da App.jsx-də boş vaxtda yüklənir —
// əsas paketə heç nə əlavə olunmur.
//
//   • Siçan: ayə / hədis keçidi üzərində ~350 ms dayananda açılır; keçiddən karta keçmək olar (bağlanmır).
//   • Klaviatura: keçid :focus-visible alanda dərhal açılır, fokus gedəndə bağlanır; Esc — bağlayır.
//   • Toxunma: ~500 ms uzun basış açır (ardınca gələn klik / sistem menyusu bu dəfəlik dayandırılır); kartdan
//     kənara toxunuş bağlayır.
//   • Sürüşdürmə / ölçü dəyişməsi bağlayır. Keçidə aria-describedby verilir (ekran oxuyucusu kartı oxuyur).
// Hansı keçidlər: utils/linkPreview → previewTarget + shouldPreview (#qm-main içində, [data-no-preview] yox).
// ═══════════════════════════════════════════════════════
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import { previewTarget, shouldPreview, targetKey } from '../utils/linkPreview'

const loadCard = () => import('./LinkPreviewCard')
const LinkPreviewCard = lazy(loadCard)
export const CARD_ID = 'qm-link-preview'
const HOVER_MS = 350, CLOSE_MS = 220, PRESS_MS = 500, MOVE_PX = 10

/** Hadisənin hədəfindən önbaxış verən keçid → { a, target } | null */
function linkFrom(node) {
  const a = node && node.closest ? node.closest('a[href]') : null
  if (!a || a.target === '_blank' || a.origin !== window.location.origin) return null
  const target = previewTarget(a.pathname, a.search)
  if (!target) return null
  const ok = shouldPreview({
    inMain: Boolean(a.closest('#qm-main')),
    optOut: Boolean(a.closest('[data-no-preview]')),
    sameAsCurrent: a.pathname === window.location.pathname && a.search === window.location.search,
    text: a.textContent,
  })
  return ok ? { a, target } : null
}

export default function LinkPreviewHost() {
  const { lang, siteLang } = useLang()
  const [st, setSt] = useState(null)   // { target, rect, mode, key }
  const cur = useRef(null)             // açıq kartın keçidi
  const timers = useRef({ open: 0, close: 0, press: 0 })
  const press = useRef(null)           // { a, x, y, fired }
  const closeRef = useRef(() => {})
  const location = useLocation()

  useEffect(() => {
    const T = timers.current
    const clear = (k) => { clearTimeout(T[k]); T[k] = 0 }
    const cardEl = () => document.getElementById(CARD_ID)
    const detach = () => {
      const a = cur.current
      if (a && a.getAttribute('aria-describedby') === CARD_ID) a.removeAttribute('aria-describedby')
      cur.current = null
    }
    const close = () => { clear('open'); clear('close'); detach(); setSt(null) }
    closeRef.current = close
    const open = (a, target, mode) => {
      clear('open'); clear('close')
      if (cur.current && cur.current !== a) detach()
      cur.current = a
      if (!a.hasAttribute('aria-describedby')) a.setAttribute('aria-describedby', CARD_ID)
      const r = a.getBoundingClientRect()
      setSt({ target, mode, key: targetKey(target), rect: { top: r.top, bottom: r.bottom, left: r.left, right: r.right } })
    }
    const inCard = (n) => { const c = cardEl(); return Boolean(c && n && c.contains(n)) }

    const onOver = (e) => {
      if (e.pointerType !== 'mouse') return
      if (inCard(e.target)) { clear('close'); return }
      const hit = linkFrom(e.target)
      if (!hit) return
      if (hit.a === cur.current) { clear('close'); return }
      loadCard().catch(() => {})   // chunk gözləmə müddətində gəlsin
      clear('open')
      T.open = setTimeout(() => open(hit.a, hit.target, 'hover'), HOVER_MS)
    }
    const onOut = (e) => {
      if (e.pointerType !== 'mouse') return
      const to = e.relatedTarget
      const from = e.target.closest ? e.target.closest('a[href]') : null
      if (from && to && from.contains(to)) return
      if (inCard(to) || (cur.current && to && cur.current.contains(to))) return
      clear('open')
      if (cur.current && cur.current.matches(':focus-visible')) return   // klaviatura fokusu qalır
      if (cur.current || cardEl()) { clear('close'); T.close = setTimeout(close, CLOSE_MS) }
    }
    const onFocusIn = (e) => {
      const hit = linkFrom(e.target)
      if (!hit || !hit.a.matches(':focus-visible')) return
      loadCard().catch(() => {})
      open(hit.a, hit.target, 'focus')
    }
    const onFocusOut = (e) => { if (cur.current && e.target === cur.current && !inCard(e.relatedTarget)) close() }
    const onKey = (e) => { if (e.key === 'Escape' && cur.current) close() }

    const onDown = (e) => {
      // Kartdan kənara basış (siçan klikı da — keçid açılır, kart qalmasın) bağlayır
      if (cur.current && !inCard(e.target)) close()
      if (e.pointerType !== 'touch') return
      const hit = linkFrom(e.target)
      if (!hit) return
      press.current = { a: hit.a, x: e.clientX, y: e.clientY, fired: false }
      loadCard().catch(() => {})
      clear('press')
      T.press = setTimeout(() => {
        if (!press.current || press.current.a !== hit.a) return
        press.current.fired = true
        open(hit.a, hit.target, 'touch')
      }, PRESS_MS)
    }
    const onMove = (e) => {
      const p = press.current
      if (p && !p.fired && Math.hypot(e.clientX - p.x, e.clientY - p.y) > MOVE_PX) { clear('press'); press.current = null }
    }
    const onUp = () => { clear('press'); if (press.current && !press.current.fired) press.current = null }
    // Uzun basışdan sonra gələn klik keçidi açmasın, sistemin kontekst menyusu kartı örtməsin (yalnız bu dəfə)
    const onClick = (e) => {
      const p = press.current
      if (p && p.fired && p.a.contains(e.target)) { e.preventDefault(); e.stopPropagation(); press.current = null }
    }
    const onMenu = (e) => {
      const p = press.current
      if (p && p.a.contains(e.target)) e.preventDefault()
    }
    // Kartın yeri keçidə bağlıdır — sürüşdürmədə (hər rejimdə) bağlanır
    const onScroll = () => { clear('open'); if (cur.current) close() }

    document.addEventListener('pointerover', onOver, true)
    document.addEventListener('pointerout', onOut, true)
    document.addEventListener('focusin', onFocusIn, true)
    document.addEventListener('focusout', onFocusOut, true)
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('pointermove', onMove, { capture: true, passive: true })
    document.addEventListener('pointerup', onUp, true)
    document.addEventListener('pointercancel', onUp, true)
    document.addEventListener('click', onClick, true)
    document.addEventListener('contextmenu', onMenu, true)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', close)
    return () => {
      for (const k of Object.keys(T)) clear(k)
      detach()
      document.removeEventListener('pointerover', onOver, true)
      document.removeEventListener('pointerout', onOut, true)
      document.removeEventListener('focusin', onFocusIn, true)
      document.removeEventListener('focusout', onFocusOut, true)
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('pointermove', onMove, { capture: true })
      document.removeEventListener('pointerup', onUp, true)
      document.removeEventListener('pointercancel', onUp, true)
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('contextmenu', onMenu, true)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', close)
    }
  }, [])

  // Başqa səhifəyə keçid — kart köhnə səhifənin keçidinə bağlı idi
  useEffect(() => { closeRef.current() }, [location.pathname, location.search])

  if (!st) return null
  return (
    <Suspense fallback={null}>
      <LinkPreviewCard id={CARD_ID} lang={lang} siteLang={siteLang} target={st.target} rect={st.rect} mode={st.mode} key={st.key} />
    </Suspense>
  )
}
