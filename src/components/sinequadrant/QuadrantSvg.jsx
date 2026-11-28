// ═══════════════════════════════════════════════════════
// QuadrantSvg — sinus rübünün SVG şəkli və idarəsi (/sine-quadrant)
//
// • 60 bölgülü sinus/kosinus şəbəkəsi, qövsdə dərəcə şkalası, sol kənarda iki nişangah,
//   mərkəzdən ip (sonunda şaqul) və ip üzərində sürüşən muncuq. Canlı varlıq təsviri yoxdur.
// • Barmaq/siçan: muncuğa yaxın basanda muncuq, qalan yerdə ip sürüşür (`lock` — yalnız biri).
// • Klaviatura: ip və muncuq ayrıca role="slider" (ox düymələri, Shift / PageUp-Down — iri addım,
//   Home/End). SVG həmişə LTR (riyazi şəkil ərəbcədə də güzgülənmir).
// • Şəbəkə xətləri modul səviyyəsində bir dəfə hesablanır (hər render-də yox).
// ═══════════════════════════════════════════════════════
import { useRef, useState } from 'react'
import { R, pointOn, polarOf } from './quadrantMath'

const S = 5            // 1 hissə = 5 SVG vahidi
const OY = R * S       // mərkəz: (0, OY)
const RIM = R * S + 34 // dərəcə şkalasının xarici kənarı
const sv = (x, y) => [x * S, OY - y * S]
const svp = (p) => sv(p.x, p.y)
const f1 = (n) => n.toFixed(1)

// Şəbəkə: hər 1 hissə, hər 5 — qalın, hər 10 — daha qalın (bir path hər sinif üçün)
function gridPaths() {
  const out = { thin: '', mid: '', bold: '' }
  for (let i = 1; i < R; i++) {
    const h = Math.sqrt(R * R - i * i)
    const cls = i % 10 === 0 ? 'bold' : i % 5 === 0 ? 'mid' : 'thin'
    const [ax, ay] = sv(i, 0), by = sv(i, h)[1]
    const [cx, cy] = sv(0, i), dx = sv(h, i)[0]
    out[cls] += `M${f1(ax)} ${f1(ay)}V${f1(by)}M${f1(cx)} ${f1(cy)}H${f1(dx)}`
  }
  return out
}
function arcTicks() {
  let thin = '', bold = ''
  for (let d = 0; d <= 90; d += 1) {
    const len = d % 10 === 0 ? 18 : d % 5 === 0 ? 12 : 6
    const a = (d * Math.PI) / 180
    const r1 = R * S, r2 = r1 + len
    const p = `M${f1(r1 * Math.cos(a))} ${f1(OY - r1 * Math.sin(a))}L${f1(r2 * Math.cos(a))} ${f1(OY - r2 * Math.sin(a))}`
    if (d % 5 === 0) bold += p; else thin += p
  }
  return { thin, bold }
}
const GRID = gridPaths()
const TICKS = arcTicks()
const ARC_LABELS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90].map((d) => {
  const a = (d * Math.PI) / 180, r = R * S + 27
  return { d, x: r * Math.cos(a), y: OY - r * Math.sin(a) + 3.5 }
})
const EDGE_LABELS = [10, 20, 30, 40, 50, 60]
const BODY = `M-20 ${OY + 20}H${RIM}V${OY}A${RIM} ${RIM} 0 0 0 0 ${OY - RIM}H-20Z`

const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

/**
 * props: alt, bead (hissə), onAlt(a), onBead(r), lock: 'thread' | 'bead' | 'none' | null (null — hər ikisi),
 * stick: { G, xNoon, xAsr?, showAsr } | null, target: dərəcə | null, showProj, labels: { svg, thread, bead, parts }
 */
export default function QuadrantSvg({ alt, bead, onAlt, onBead, lock = null, stick = null, target = null, showProj = false, labels }) {
  const svgRef = useRef(null)
  const drag = useRef(null)
  const [focus, setFocus] = useState('')
  const threadOn = lock !== 'bead' && lock !== 'none'
  const beadOn = lock !== 'thread' && lock !== 'none'

  const toParts = (e) => {
    const svg = svgRef.current
    const m = svg?.getScreenCTM?.()
    if (!m) return null
    const pt = svg.createSVGPoint()
    pt.x = e.clientX; pt.y = e.clientY
    const p = pt.matrixTransform(m.inverse())
    return { x: p.x / S, y: (OY - p.y) / S }
  }
  const apply = (mode, p) => {
    if (mode === 'thread') onAlt(polarOf(p.x, p.y).alt, 'pointer')
    else {
      const a = (alt * Math.PI) / 180
      onBead(clamp(p.x * Math.cos(a) + p.y * Math.sin(a), 1, R), 'pointer')
    }
  }
  const onDown = (e) => {
    const p = toParts(e)
    if (!p || (!threadOn && !beadOn)) return
    const b = pointOn(alt, bead)
    const nearBead = Math.hypot(p.x - b.x, p.y - b.y) < 6
    const mode = beadOn && (nearBead || !threadOn) ? 'bead' : 'thread'
    drag.current = mode
    e.currentTarget.setPointerCapture?.(e.pointerId)
    e.preventDefault()
    apply(mode, p)
  }
  const onMove = (e) => { if (drag.current) { const p = toParts(e); if (p) apply(drag.current, p) } }
  const onUp = () => { drag.current = null }

  const keyStep = (e, value, min, max, small, big, set) => {
    let v = null
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') v = value + (e.shiftKey ? big : small)
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') v = value - (e.shiftKey ? big : small)
    else if (e.key === 'PageUp') v = value + big
    else if (e.key === 'PageDown') v = value - big
    else if (e.key === 'Home') v = min
    else if (e.key === 'End') v = max
    if (v == null) return
    e.preventDefault()
    set(clamp(Math.round(v * 10) / 10, min, max), 'key')
  }

  const [tx, ty] = svp(pointOn(alt, R + 3))
  const [px, py] = svp(pointOn(alt, R + 6.2))
  const bp = pointOn(alt, bead)
  const [bx, by] = svp(bp)
  const altTxt = alt.toFixed(1)
  const beadTxt = bead.toFixed(1)

  let stickEls = null
  if (stick) {
    const len = Math.sqrt(R * R - stick.G * stick.G)
    const [x0, y0] = sv(0, stick.G), [x1] = sv(len, stick.G)
    const [nx] = sv(stick.xNoon, stick.G)
    const [ax] = stick.xAsr != null ? sv(stick.xAsr, stick.G) : [null]
    stickEls = (
      <g className="sq__stick" data-testid="sq-stick">
        <line x1={x0} y1={y0} x2={x1} y2={y0} className="sq__stick-line" />
        <line x1={x0} y1={y0} x2={x0} y2={OY} className="sq__stick-pole" />
        <line x1={x0} y1={y0} x2={nx} y2={y0} className="sq__stick-noon" />
        <circle cx={nx} cy={y0} r="4.5" className="sq__stick-mark" />
        {stick.showAsr && ax != null && <>
          <line x1={nx} y1={y0} x2={ax} y2={y0} className="sq__stick-add" />
          <circle cx={ax} cy={y0} r="6" className="sq__stick-mark sq__stick-mark--asr" data-testid="sq-asr-mark" />
        </>}
      </g>
    )
  }
  let targetEl = null
  if (target != null) {
    const a = (target * Math.PI) / 180, r1 = R * S + 2, r2 = R * S + 20
    const p1 = [r1 * Math.cos(a), OY - r1 * Math.sin(a)]
    const n = [-Math.sin(a) * 6, -Math.cos(a) * 6]
    const p2 = [r2 * Math.cos(a), OY - r2 * Math.sin(a)]
    targetEl = <path data-testid="sq-target" className="sq__target"
      d={`M${f1(p1[0])} ${f1(p1[1])}L${f1(p2[0] + n[0])} ${f1(p2[1] + n[1])}L${f1(p2[0] - n[0])} ${f1(p2[1] - n[1])}Z`} />
  }

  return (
    <div className="sq__stage" dir="ltr">
      <svg ref={svgRef} viewBox={`-44 ${OY - RIM - 10} ${RIM + 56} ${RIM + 40}`} className="sq__svg"
        role="group" aria-label={labels.svg(altTxt, beadTxt)} data-testid="sq-svg"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <defs>
          <linearGradient id="sq-brass" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#c99a45" /><stop offset="55%" stopColor="#e8cc85" /><stop offset="100%" stopColor="#b98633" />
          </linearGradient>
          <radialGradient id="sq-face" cx="0%" cy="100%" r="110%">
            <stop offset="0%" stopColor="#f6e6b8" /><stop offset="100%" stopColor="#e2c47c" />
          </radialGradient>
        </defs>
        {/* Gövdə və üz */}
        <path d={BODY} className="sq__body" />
        <path d={`M0 ${OY}H${R * S}A${R * S} ${R * S} 0 0 0 0 0Z`} className="sq__face" />
        {/* Nişangahlar (hədəfə) — sol kənarda iki lövhə, ortasında deşik */}
        <g className="sq__sights" aria-hidden="true">
          <rect x="-40" y="4" width="22" height="30" rx="3" /><circle cx="-29" cy="19" r="3.4" className="sq__hole" />
          <rect x="-40" y={OY - 34} width="22" height="30" rx="3" /><circle cx="-29" cy={OY - 19} r="3.4" className="sq__hole" />
        </g>
        <path d={GRID.thin} className="sq__grid sq__grid--thin" />
        <path d={GRID.mid} className="sq__grid sq__grid--mid" />
        <path d={GRID.bold} className="sq__grid sq__grid--bold" />
        <path d={`M${R * S} ${OY}A${R * S} ${R * S} 0 0 0 0 0`} className="sq__arc" />
        <path d={TICKS.thin} className="sq__tick" />
        <path d={TICKS.bold} className="sq__tick sq__tick--bold" />
        <g className="sq__labels" aria-hidden="true">
          {ARC_LABELS.map((l) => <text key={l.d} x={l.x} y={l.y}>{l.d}</text>)}
          {EDGE_LABELS.map((n) => <text key={`x${n}`} x={n * S} y={OY + 14}>{n}</text>)}
          {EDGE_LABELS.slice(0, 5).map((n) => <text key={`y${n}`} x={-10} y={OY - n * S + 3.5} className="sq__ylab">{n}</text>)}
        </g>
        {targetEl}
        {stickEls}
        {showProj && (
          <g className="sq__proj" aria-hidden="true">
            <line x1={bx} y1={by} x2={bx} y2={OY} />
            <line x1={bx} y1={by} x2={0} y2={by} />
          </g>
        )}
        {/* İp (slider) */}
        <g role="slider" tabIndex={threadOn ? 0 : -1} aria-label={labels.thread} aria-orientation="vertical"
          aria-valuemin={0} aria-valuemax={90} aria-valuenow={Number(altTxt)} aria-valuetext={`${altTxt}°`}
          aria-disabled={threadOn ? undefined : 'true'} data-testid="sq-thread"
          className={`sq__thread${focus === 'thread' ? ' is-focus' : ''}`}
          onFocus={() => setFocus('thread')} onBlur={() => setFocus('')}
          onKeyDown={(e) => threadOn && keyStep(e, alt, 0, 90, 0.5, 5, onAlt)}>
          <line x1="0" y1={OY} x2={tx} y2={ty} className="sq__thread-hit" />
          <line x1="0" y1={OY} x2={tx} y2={ty} className="sq__thread-line" />
          <circle cx={px} cy={py} r="7" className="sq__plumb" />
        </g>
        {/* Muncuq (slider) */}
        <g role="slider" tabIndex={beadOn ? 0 : -1} aria-label={labels.bead}
          aria-valuemin={1} aria-valuemax={R} aria-valuenow={Number(beadTxt)} aria-valuetext={labels.parts(beadTxt)}
          aria-disabled={beadOn ? undefined : 'true'} data-testid="sq-bead"
          className={`sq__bead${focus === 'bead' ? ' is-focus' : ''}`}
          onFocus={() => setFocus('bead')} onBlur={() => setFocus('')}
          onKeyDown={(e) => beadOn && keyStep(e, bead, 1, R, 0.5, 5, onBead)}>
          <circle cx={bx} cy={by} r="24" className="sq__bead-hit" />
          <circle cx={bx} cy={by} r="14" className="sq__bead-ring" />
          <circle cx={bx} cy={by} r="6.5" className="sq__bead-dot" />
        </g>
        <circle cx="0" cy={OY} r="5" className="sq__pin" />
      </svg>
    </div>
  )
}
