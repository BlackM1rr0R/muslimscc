// Bir dəfəlik giriş animasiyası (kisvanın açılması, hilyənin yığılması) — ortaq hook.
// • Animasiya CSS-dədir və ilk kadrdan başlayır (prerender HTML-də də) — hidrasiyada heç nə dəyişmir.
// • Şəkil mount anında ekranda deyilsə: gizlicə yenidən mount olunur (key), animasiya dayandırılır (is-wait)
//   və ekrana girəndə başlayır. Ekrandadırsa — heç nə etmir (sıçrayış yoxdur). IntersectionObserver ilə.
// • Azaldılmış hərəkətdə heç nə etmir (CSS statik, tam yığılmış görünüş verir).
import { useCallback, useEffect, useRef, useState } from 'react'

export const reducedMotion = () => {
  try {
    const c = document.documentElement.classList
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches || c.contains('a11y-reduce-motion') || c.contains('a11y-motion-user')
  } catch { return true }
}

export function useArtPlay() {
  const ref = useRef(null)
  const [key, setKey] = useState(0)
  const [wait, setWait] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion() || typeof IntersectionObserver === 'undefined') return undefined
    let first = true
    const io = new IntersectionObserver(([e]) => {
      if (first) {
        first = false
        if (e.isIntersecting) { io.disconnect(); return }
        setWait(true); setKey(k => k + 1)
        return
      }
      if (e.isIntersecting) { setWait(false); io.disconnect() }
    }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const replay = useCallback(() => { setWait(false); setKey(k => k + 1) }, [])
  return { ref, key, wait, replay }
}
