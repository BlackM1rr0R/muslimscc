// ═══════════════════════════════════════════════════════
// useRouteAnnounce — SPA keçidini ekran oxuyucusuna bildirir (App.jsx, bütün qabıqlar).
//
// • İlk açılışda heç nə etmir (prerender HTML-i oxuyucu özü oxuyur).
// • Səhifə dəyişəndə (pageKey fərqli): yeni <main>-in H1-inə fokus (tabindex=-1,
//   preventScroll). Oxuyucu başlığı fokusla oxuyur — canlı bölgə BU halda susur,
//   ikiqat elan olmur. H1 yoxdursa: <main>-ə fokus + canlı bölgədə document.title.
// • Eyni səhifədə yeni ünvan (/quran/2 → /quran/3, hədis nömrəsi): fokus yerində qalır
//   (istifadəçi "Növbəti" düyməsində ola bilər), yalnız canlı bölgə yeni H1-i oxuyur.
// • Fokus oğurlanmır: açıq modal dialoqda, yeni <main>-də artıq fokuslanmış sahə varsa
//   (məs. avtofokus axtarış), ünvanda #hədəf varsa — onda yalnız elan.
// • Köhnə <main> çıxış animasiyasında qala bilər (AnimatePresence) — tək <main> qalana
//   və H1 görünənə qədər ~3 s gözlənilir.
// • Çıxan <main>-dəki fokus dərhal buraxılır: fokuslu element DOM-dan silinəndə brauzer sürüşməni
//   köhnə səhifənin hündürlüyü qədər dəyişirdi — "geri"də /hadith mövqeyi ~5800 px sürüşürdü.
// Canlı bölgə document.body-yə JS ilə əlavə olunur (prerender HTML-i dəyişmir).
// ═══════════════════════════════════════════════════════
import { useEffect, useLayoutEffect, useRef } from 'react'

const STEP_MS = 100
const MAX_TRIES = 30

let region = null
function liveRegion() {
  if (region && region.isConnected) return region
  region = document.createElement('div')
  region.className = 'ui-sr-only'
  region.setAttribute('aria-live', 'polite')
  region.setAttribute('aria-atomic', 'true')
  region.setAttribute('data-testid', 'route-announcer')
  document.body.appendChild(region)
  return region
}

let clearTimer = null
export function announce(text) {
  if (typeof document === 'undefined' || !text) return
  const el = liveRegion()
  el.textContent = ''
  clearTimeout(clearTimer)
  // Boşaldıb sonra yazmaq — eyni mətn də yenidən oxunsun
  clearTimer = setTimeout(() => {
    el.textContent = text
    clearTimer = setTimeout(() => { el.textContent = '' }, 4000)
  }, 60)
}

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim()

// Fokusu dəyişmək olmaz: modal açıqdır və ya yeni səhifə öz sahəsinə fokus verib
function focusBusy(main) {
  const a = document.activeElement
  if (!a || a === document.body || a === main) return false
  if (a.closest('[aria-modal="true"], dialog[open]')) return true
  return Boolean(main && main.contains(a))
}

export default function useRouteAnnounce(pathname, pageKey) {
  const prev = useRef(null)
  useLayoutEffect(() => {
    const mains = document.querySelectorAll('main')
    const a = document.activeElement
    // Yeni <main> həmişə sonuncudur; əvvəlkilər çıxış animasiyasındadır
    for (let i = 0; i < mains.length - 1; i++) if (mains[i].contains(a)) { a.blur(); break }
  }, [pageKey])
  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const p = prev.current
    const cur = { pathname, pageKey, label: p?.label || '' }
    prev.current = cur
    if (!p) { cur.label = clean(document.querySelector('main h1')?.textContent); return undefined }
    if (p.pathname === pathname) return undefined
    const samePage = p.pageKey === pageKey
    const hasHash = Boolean(window.location.hash && window.location.hash.length > 1)
    let tries = 0
    let timer = null
    let cancelled = false
    const run = () => {
      if (cancelled) return
      const mains = document.querySelectorAll('main')
      const main = mains.length === 1 ? mains[0] : null
      const h1 = main ? main.querySelector('h1') : null
      const text = clean(h1?.textContent)
      // Eyni səhifədə başlıq məlumat gələndən sonra dəyişir (surə 1 → 2) — köhnəni oxuma
      const stale = samePage && text && text === p.label
      if ((!main || !h1 || stale) && ++tries < MAX_TRIES) { timer = setTimeout(run, STEP_MS); return }
      const target = main || mains[mains.length - 1]
      const label = text || clean(document.title)
      cur.label = text
      if (samePage || hasHash || !target || focusBusy(target)) { announce(label); return }
      if (h1) {
        if (!h1.hasAttribute('tabindex')) { h1.setAttribute('tabindex', '-1'); h1.setAttribute('data-route-focus', '') }
        h1.focus({ preventScroll: true })
        if (document.activeElement === h1) return   // oxuyucu başlığı fokusla oxuyur
      }
      target.focus({ preventScroll: true })
      announce(label)
    }
    timer = setTimeout(run, 60)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [pathname, pageKey])
}
