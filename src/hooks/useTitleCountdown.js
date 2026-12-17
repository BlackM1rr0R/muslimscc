// Vərəq fonda olanda başlıqda növbəti namaza qalan vaxt (utils/titleCountdown).
// at — növbəti azanın vaxtı (ms), name — namazın adı (cari dildə), lang — UI dili.
// Vərəq görünəndə / səhifədən çıxanda əsl başlıq bərpa olunur (yalnız başlığı başqası dəyişməyibsə).
import { useEffect, useRef } from 'react'
import { countdownLabel, TITLE_SEP } from '../utils/titleCountdown'

const TICK_MS = 15000

export default function useTitleCountdown(at, name, lang) {
  const ref = useRef({ at, name, lang })
  ref.current.at = at
  ref.current.name = name
  ref.current.lang = lang

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    let base = null      // əsl başlıq (bizim yazmazdan əvvəl)
    let written = null   // son yazdığımız tam başlıq
    let timer = 0
    const restore = () => {
      clearInterval(timer); timer = 0
      if (written != null && document.title === written && base != null) document.title = base
      base = null; written = null
    }
    const paint = () => {
      const { at: a, name: n, lang: l } = ref.current
      const label = a ? countdownLabel(n, a - Date.now(), l) : ''
      // Başlığı arada başqası (seoApply) dəyişibsə — onu yeni əsl başlıq say
      if (written == null || document.title !== written) base = document.title
      if (!label) { restore(); return }
      const next = `${label}${TITLE_SEP}${base}`
      if (document.title !== next) document.title = next
      written = next
    }
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        paint()
        if (!timer) timer = setInterval(paint, TICK_MS)
      } else restore()
    }
    document.addEventListener('visibilitychange', onVis)
    if (document.visibilityState === 'hidden') onVis()
    return () => { document.removeEventListener('visibilitychange', onVis); restore() }
  }, [])
}
