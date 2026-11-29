// /mosque-lamp — səhifədaxili keçid (lampa kartına): URL dəyişmir, kart görünənə qədər sürüşür və fokus alır.
// Element tapılmasa adi #hash keçidi işləyir.
import { reducedMotion } from '../kiswa/useArtPlay'

export const lampCardId = (id) => `ml-lamp-${id}`

export function jumpToLamp(id) {
  return (e) => {
    const el = typeof document !== 'undefined' ? document.getElementById(lampCardId(id)) : null
    if (!el) return
    e.preventDefault()
    el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
    el.focus({ preventScroll: true })
  }
}
