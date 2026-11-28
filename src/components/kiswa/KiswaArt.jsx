// ═══════════════════════════════════════════════════════
// Kisvanın bir üzünün SXEMATİK təsviri (SVG). Ölçü, yer və saylar dəqiq deyil.
// • Qara ipək açılır (yuxarıdan aşağı), kəmər qızılı sapla «tikilir» (stroke-dashoffset, bir dəfə),
//   sonra adlı hissələr və nömrələr görünür. Hərəkət CSS-dədir; azaldılmış hərəkətdə hamısı statikdir.
// • Kəmər örtüyün ~üçdə iki hündürlüyündədir (yuxarıdan 0.33). Qızılı xətlər YAZI DEYİL —
//   mücərrəd bəzəkdir (uydurma ərəbcə yoxdur).
// • Toxunma: hissəyə klik → onPick(id). Klaviatura yolu — səhifədəki düymələrdir (şəkil aria-hidden).
// ═══════════════════════════════════════════════════════
import { useId } from 'react'

// Kətanın sərhədləri (viewBox 0 0 400 320)
const X0 = 20, X1 = 380, Y0 = 16, Y1 = 306
const BELT_Y = Math.round(Y0 + (Y1 - Y0) * 0.33), BELT_H = 26
const PANEL_W = (X1 - X0) / 4

/** Mücərrəd «xətt» — dalğalı əsas xətt, arabir şaquli ştrixlər və ilmələr (yazı deyil) */
export function abstractStroke(x, w, y, h, seed = 0) {
  const base = y + h * 0.68, tall = h * 0.5
  const n = Math.max(3, Math.floor((w - 10) / 9))
  const step = (w - 10) / n
  let d = `M${(x + 5).toFixed(1)} ${base.toFixed(1)}`
  for (let k = 0; k < n; k++) {
    const m = (k + seed) % 5
    if (m === 0) d += ` v${(-tall).toFixed(1)} v${tall.toFixed(1)}`
    if (m === 3) d += ` c2 -${(h * 0.3).toFixed(1)} 7 -${(h * 0.3).toFixed(1)} 6 -2 s-5 3 -6 2`
    d += ` q${(step / 2).toFixed(1)} ${m % 2 ? 4 : -3} ${step.toFixed(1)} 0`
  }
  return d
}

function Lamp({ cx, y }) {
  return (
    <>
      <path d={`M${cx} ${y} v7`} />
      <path d={`M${cx - 7} ${y + 12} q7 -7 14 0 l-3 12 q-4 4 -8 0 z`} />
      <path d={`M${cx - 3} ${y + 16} h6`} />
      <path d={`M${cx} ${y + 27} v4`} />
    </>
  )
}

function Marker({ x, y, n }) {
  return (
    <g className="ks-mark">
      <circle cx={x} cy={y} r="10" />
      <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle">{n}</text>
    </g>
  )
}

const CORNER = [{ x: 26 }, { x: 334 }]
const LAMPS = [96, 150, 196]
const DOOR = { x: 232, w: 68, y: 162, h: 110 }

export default function KiswaArt({ sel, onPick, order }) {
  const uid = useId().replace(/:/g, '')
  const num = (id) => order.indexOf(id) + 1
  const pick = (id) => () => onPick(id)
  const cls = (id) => `ks-part${sel === id ? ' is-on' : ''}`
  return (
    <svg viewBox="0 0 400 320" className="ks-svg" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={`w${uid}`} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 6 6 0M-1.5 1.5l3-3M4.5 7.5l3-3" className="ks-weave-a" />
          <path d="M0 0 6 6" className="ks-weave-b" />
        </pattern>
        <linearGradient id={`s${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1b1b1f" />
          <stop offset=".45" stopColor="#0a0a0c" />
          <stop offset=".7" stopColor="#151518" />
          <stop offset="1" stopColor="#060607" />
        </linearGradient>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d98a" />
          <stop offset=".5" stopColor="#d4a640" />
          <stop offset="1" stopColor="#9b7424" />
        </linearGradient>
      </defs>

      {/* Qara ipək — yuxarıdan aşağı açılır */}
      <g className="ks-cloth">
        <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} rx="3" fill={`url(#s${uid})`} />
        <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} rx="3" fill={`url(#w${uid})`} />
        {/* parçaların tikiş xətləri (sxematik) */}
        {[1, 2, 3].map(i => <path key={i} d={`M${X0 + PANEL_W * i} ${Y0} V${Y1}`} className="ks-seam" />)}
      </g>
      <rect x={X0 - 4} y={Y0 - 4} width={X1 - X0 + 8} height="12" rx="6" className="ks-roll" />

      {/* 1. Hizam — kəmər: haşiyə və mücərrəd ştrixlər qızılı sapla «tikilir» */}
      <g className={cls('hizam')} data-part="hizam" onClick={pick('hizam')}>
        <rect x={X0} y={BELT_Y - 4} width={X1 - X0} height={BELT_H + 8} className="ks-hit" />
        <rect x={X0} y={BELT_Y} width={X1 - X0} height={BELT_H} className="ks-belt-bg ks-in" style={{ '--d': 0 }} />
        <path d={`M${X0} ${BELT_Y + 1.5} H${X1}`} pathLength="1" className="ks-stitch ks-gold" style={{ '--d': 0 }} />
        <path d={`M${X0} ${BELT_Y + BELT_H - 1.5} H${X1}`} pathLength="1" className="ks-stitch ks-gold" style={{ '--d': 1 }} />
        {[0, 1, 2, 3].map(i => (
          <g key={i}>
            {i > 0 && <path d={`M${X0 + PANEL_W * i} ${BELT_Y + 3} V${BELT_Y + BELT_H - 3}`} pathLength="1" className="ks-stitch ks-gold ks-thin" style={{ '--d': 2 + i }} />}
            <path d={abstractStroke(X0 + PANEL_W * i + 4, PANEL_W - 8, BELT_Y + 4, BELT_H - 8, i)} pathLength="1"
              className="ks-stitch ks-gold ks-script" style={{ '--d': 3 + i }} />
          </g>
        ))}
      </g>

      {/* 3. Künc panelləri (kəmərin altında, künclərdə) */}
      <g className={cls('corners')} data-part="corners" onClick={pick('corners')}>
        {CORNER.map((c, i) => (
          <g key={i} className="ks-in" style={{ '--d': 8 + i }}>
            <rect x={c.x - 4} y={BELT_Y + BELT_H + 4} width="48" height="58" className="ks-hit" />
            <rect x={c.x} y={BELT_Y + BELT_H + 8} width="40" height="50" rx="2" className="ks-gold ks-frame" />
            <circle cx={c.x + 20} cy={BELT_Y + BELT_H + 33} r="14" className="ks-gold ks-frame" />
            <path d={abstractStroke(c.x + 8, 24, BELT_Y + BELT_H + 26, 12, i + 1)} className="ks-gold ks-script" />
          </g>
        ))}
      </g>

      {/* 4. Qənadil — kəmərin altında qəndil şəkilli medalyonlar (say sxematikdir) */}
      <g className={cls('qanadil')} data-part="qanadil" onClick={pick('qanadil')}>
        {LAMPS.map((cx, i) => (
          <g key={cx} className="ks-in" style={{ '--d': 10 + i * 0.5 }}>
            <rect x={cx - 14} y={BELT_Y + BELT_H} width="28" height="40" className="ks-hit" />
            <g className="ks-gold ks-frame"><Lamp cx={cx} y={BELT_Y + BELT_H} /></g>
          </g>
        ))}
      </g>

      {/* 2. Sitarə / bürqu — qapı pərdəsi, ən bəzəkli hissə */}
      <g className={cls('sitara')} data-part="sitara" onClick={pick('sitara')}>
        <g className="ks-in" style={{ '--d': 12 }}>
          <path d={`M${DOOR.x} ${DOOR.y + DOOR.h} V${DOOR.y + 18} Q${DOOR.x + DOOR.w / 2} ${DOOR.y - 8} ${DOOR.x + DOOR.w} ${DOOR.y + 18} V${DOOR.y + DOOR.h} Z`}
            className="ks-curtain" />
          <path d={`M${DOOR.x + 6} ${DOOR.y + DOOR.h - 6} V${DOOR.y + 22} Q${DOOR.x + DOOR.w / 2} ${DOOR.y} ${DOOR.x + DOOR.w - 6} ${DOOR.y + 22} V${DOOR.y + DOOR.h - 6} Z`}
            className="ks-gold ks-frame" />
          <circle cx={DOOR.x + DOOR.w / 2} cy={DOOR.y + 48} r="13" className="ks-gold ks-frame" />
          <circle cx={DOOR.x + DOOR.w / 2} cy={DOOR.y + 48} r="7" className="ks-gold ks-frame ks-thin" />
          {[70, 82, 94].map((dy, i) => <path key={dy} d={abstractStroke(DOOR.x + 10, DOOR.w - 20, DOOR.y + dy - 8, 10, i + 2)} className="ks-gold ks-script" />)}
        </g>
      </g>

      {/* 5. İthaf parçası — pərdənin altında */}
      <g className={cls('dedication')} data-part="dedication" onClick={pick('dedication')}>
        <g className="ks-in" style={{ '--d': 13 }}>
          <rect x={DOOR.x - 2} y={DOOR.y + DOOR.h + 2} width={DOOR.w + 4} height="28" className="ks-hit" />
          <rect x={DOOR.x + 6} y={DOOR.y + DOOR.h + 8} width={DOOR.w - 12} height="16" rx="2" className="ks-gold ks-frame" />
          <path d={abstractStroke(DOOR.x + 10, DOOR.w - 20, DOOR.y + DOOR.h + 10, 11, 4)} className="ks-gold ks-script" />
        </g>
      </g>

      {/* Nömrələr — aşağıdakı düymələrlə eyni */}
      <g className="ks-marks">
        <Marker x={X0 + 18} y={BELT_Y - 13} n={num('hizam')} />
        <Marker x={DOOR.x + DOOR.w + 14} y={DOOR.y + 10} n={num('sitara')} />
        <Marker x={CORNER[0].x + 20} y={BELT_Y + BELT_H + 74} n={num('corners')} />
        <Marker x={LAMPS[1]} y={BELT_Y + BELT_H + 50} n={num('qanadil')} />
        <Marker x={DOOR.x - 14} y={DOOR.y + DOOR.h + 16} n={num('dedication')} />
      </g>
    </svg>
  )
}
