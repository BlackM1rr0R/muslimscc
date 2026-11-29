// ═══════════════════════════════════════════════════════
// MuqarnasPlan — müqərnəsin planı (8 × 8 xana, aşağıdan baxış), /muqarnas
//
// • role="grid": bir tab dayanacağı (roving tabindex), ox düymələri ilə gəzmək, Home/End —
//   sətrin başı/sonu, Ctrl+Home/End — planın başı/sonu; Enter/Boşluq — fırçanı vur (adi düymə).
// • Siçanla basıb sürüşdürəndə boyayır (yalnız siçan: barmaqla səhifə sürüşsün).
// • Hər xananın içində formanın üzləri (kiçik SVG), rəng — pillə (açıq/tünd mövzu tokenləri CSS-də).
// • Plan həmişə LTR (həndəsi şəkil ərəbcədə güzgülənmir; sətir/sütun nömrələri də eyni qalır).
// ═══════════════════════════════════════════════════════
import { useRef, useState } from 'react'
import { N, shapeFacets } from './muqarnasGeom'

// Formanın SVG nöqtələri — (s, d) üzrə bir dəfə
const CACHE = new Map()
function facetsOf(s, d) {
  const k = `${s}${d}`
  let v = CACHE.get(k)
  if (!v) {
    v = shapeFacets(s, d).map((f) => ({ role: f.role, pts: f.pts.map((p) => `${p[0]},${p[1]}`).join(' ') }))
    CACHE.set(k, v)
  }
  return v
}

export function ShapeGlyph({ s, d = 0, className = '' }) {
  return (
    <svg viewBox="-0.04 -0.04 1.08 1.08" className={`mq-glyph ${className}`} aria-hidden="true" focusable="false">
      {facetsOf(s, d).map((f, k) => <polygon key={k} points={f.pts} className={`mq-glyph__${f.role}`} />)}
    </svg>
  )
}

/** props: cells, onApply(i, j, drag, first), label, cellLabel(r, c, shapeName, tier), shapeName: { sq, rh, oct, half } */
export default function MuqarnasPlan({ cells, onApply, label, cellLabel, shapeName }) {
  const [focus, setFocus] = useState(0)
  const btns = useRef([])
  const painting = useRef(null)

  const move = (k) => {
    const n = Math.max(0, Math.min(N * N - 1, k))
    setFocus(n)
    btns.current[n]?.focus()
  }
  const onKey = (e, k) => {
    const i = k % N, j = Math.floor(k / N)
    let n = null
    if (e.key === 'ArrowRight') n = i < N - 1 ? k + 1 : null
    else if (e.key === 'ArrowLeft') n = i > 0 ? k - 1 : null
    else if (e.key === 'ArrowDown') n = j < N - 1 ? k + N : null
    else if (e.key === 'ArrowUp') n = j > 0 ? k - N : null
    else if (e.key === 'Home') n = e.ctrlKey ? 0 : j * N
    else if (e.key === 'End') n = e.ctrlKey ? N * N - 1 : j * N + N - 1
    else return
    e.preventDefault()
    if (n != null) move(n)
  }

  // Siçanla boyama: basılan xana click ilə, üstündən keçilən digərləri pointerenter ilə
  const onDown = (e, k) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    painting.current = new Set([k])
  }
  const onEnter = (e, k) => {
    const set = painting.current
    if (!set || !(e.buttons & 1) || set.has(k)) return
    // Basılan xananı sürüşdürmə başlayanda boya (siçan başqa xanada buraxılsa, click gəlmir)
    const first = set.size === 1
    if (first) { const s0 = [...set][0]; onApply(s0 % N, Math.floor(s0 / N), true, true) }
    set.add(k)
    onApply(k % N, Math.floor(k / N), true, false)
  }
  const stop = () => { painting.current = null }

  const rows = []
  for (let j = 0; j < N; j++) {
    const row = []
    for (let i = 0; i < N; i++) {
      const k = j * N + i
      const c = cells[k]
      row.push(
        <div role="gridcell" key={i} className="mq-plan__gc">
          <button type="button" ref={(el) => { btns.current[k] = el }}
            className={`mq-plan__cell mq-tier-${c.t}`} tabIndex={k === focus ? 0 : -1}
            aria-label={cellLabel(j + 1, i + 1, shapeName[c.s], c.t)}
            data-testid={`mq-cell-${i}-${j}`} data-shape={c.s} data-tier={c.t} data-dir={c.d}
            onFocus={() => setFocus(k)} onKeyDown={(e) => onKey(e, k)}
            onClick={() => onApply(i, j, false)}
            onPointerDown={(e) => onDown(e, k)} onPointerEnter={(e) => onEnter(e, k)}>
            <ShapeGlyph s={c.s} d={c.d} />
            <span className="mq-plan__t" aria-hidden="true">{c.t}</span>
          </button>
        </div>,
      )
    }
    rows.push(<div role="row" key={j} className="mq-plan__row">{row}</div>)
  }

  return (
    <div className="mq-plan" role="grid" aria-label={label} aria-rowcount={N} aria-colcount={N}
      dir="ltr" data-testid="mq-plan" onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
      {rows}
    </div>
  )
}
