// Pillə lenti: cari düymə lentin ortasına gəlir — YALNIZ lent üfüqi sürüşür, səhifə yerində qalır.
import { useEffect, useRef } from 'react'

export default function useCurrentInView(key) {
  const ref = useRef(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    const box = ref.current, el = box?.querySelector('[aria-current]')
    if (!el) return
    const a = box.getBoundingClientRect(), b = el.getBoundingClientRect()
    box.scrollLeft += (b.left + b.width / 2) - (a.left + a.width / 2)
  }, [key])
  return ref
}
