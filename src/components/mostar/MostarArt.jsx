// ═══════════════════════════════════════════════════════
// Mostar körpüsü — tağın qurulması (SVG, viewBox 0 0 560 340, sxematik). İnsan və canlı çəkilmir.
// • Qəlib (taxta), 15 daş yeri (kəsik xətlərlə), qoyulmuş daşlar, düşən daşlar (yalnız hərəkətə icazə varsa — SONLU
//   animasiya; azaldılmış hərəkətdə düşən daş sadəcə görünmür), tağ dayananda körpünün üstü və qüllələr, itələmə oxları.
// • Siçanla yerə klikləmək olar; klaviatura üçün hər daşın öz düyməsi var (şəkil aria-hidden).
// ═══════════════════════════════════════════════════════
import { useId } from 'react'
import { C, IDS, R, RING, SPRING_Y, at, forceArrows, standing, stoneMid, stonePath, ALPHA } from './mostarModel'

const F = forceArrows()
const RIBS = [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map(f => at(f * ALPHA, R - 14))
const sy = +SPRING_Y.toFixed(1)
const LBL = at(-ALPHA, R)[0]
const RBL = at(ALPHA, R)[0]
const bedL = at(-ALPHA, R + RING)
const bedR = at(ALPHA, R + RING)

export default function MostarArt({ s, hint, forces, onPick }) {
  const uid = useId().replace(/:/g, '')
  const done = standing(s)
  return (
    <svg viewBox="0 0 560 340" className={`crf-svg mbr-svg${done ? ' is-done' : ''}`} aria-hidden="true" focusable="false" direction="ltr" data-testid="mbr-svg">
      <defs>
        <marker id={`mbf${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" className="mbr-fhead" /></marker>
      </defs>
      <rect width="560" height="340" className="mbr-sky" />
      <rect y="308" width="560" height="32" className="mbr-water" />
      {/* Sahillər: yataq üstündə dayaqlar */}
      <path d={`M0 340 V${sy + 16} H${bedL[0] - 30} V${bedL[1] - 6} L${bedL[0]} ${bedL[1]} L${LBL} ${sy} L${LBL + 4} 340 Z`} className="mbr-rock" />
      <path d={`M560 340 V${sy + 16} H${bedR[0] + 30} V${bedR[1] - 6} L${bedR[0]} ${bedR[1]} L${RBL} ${sy} L${RBL - 4} 340 Z`} className="mbr-rock" />

      {/* Tağ dayananda: körpünün üstü, qüllələr (sadə formalar) */}
      <g className="mbr-deck" data-testid="mbr-deck">
        <path d={`M${bedL[0] - 30} ${bedL[1]} V150 L190 80 L280 52 L370 80 L${bedR[0] + 30} 150 V${bedR[1]} L${bedR[0]} ${bedR[1]} A${(R + RING).toFixed(1)} ${(R + RING).toFixed(1)} 0 0 0 ${bedL[0]} ${bedL[1]} Z`} className="mbr-span" />
        <path d={`M${bedL[0] - 30} 150 L190 80 L280 52 L370 80 L${bedR[0] + 30} 150`} className="mbr-rail" />
        <path d="M6 250 V118 H52 V250 Z M508 250 V118 H554 V250 Z" className="mbr-tower" />
      </g>

      {/* Qəlib */}
      {s.centering && (
        <g className="mbr-centering" data-testid="mbr-centering">
          <path d={`M${at(-ALPHA, R - 4).join(' ')} A${(R - 4).toFixed(1)} ${(R - 4).toFixed(1)} 0 0 1 ${at(ALPHA, R - 4).join(' ')}`} className="mbr-wood" />
          <path d={`M${LBL + 14} ${sy} H${RBL - 14}`} className="mbr-wood" />
          {RIBS.map(([x, y]) => <path key={x} d={`M${x} ${y} V${sy} M${x} ${sy} L${C.x} ${sy + 46}`} className="mbr-wood mbr-wood--thin" />)}
          <path d={`M${C.x} ${sy + 46} V312 M${C.x - 90} ${sy} V312 M${C.x + 90} ${sy} V312`} className="mbr-wood" />
        </g>
      )}

      {/* Daş yerləri və daşlar */}
      {IDS.map(id => {
        const on = s.stones.includes(id)
        const [x, y] = stoneMid(id)
        return (
          <g key={id} className={`mbr-slot${on ? ' is-on' : ''}${hint === id ? ' is-hint' : ''}${id === 'K' ? ' is-key' : ''}`} data-slot={id} data-on={on ? 'yes' : 'no'} data-testid="mbr-slot" onClick={() => onPick(id)}>
            <path d={stonePath(id)} />
            <text x={x} y={y + 4} textAnchor="middle">{id === 'K' ? '◆' : id.slice(1)}</text>
          </g>
        )
      })}

      {/* Düşən daşlar — yalnız hərəkətə icazə varsa görünür (MostarPage.css) */}
      {s.fallen.length > 0 && (
        <g key={s.seq} className="mbr-fallen" data-testid="mbr-fallen" data-count={s.fallen.length}>
          {s.fallen.map((id, i) => <path key={id} d={stonePath(id)} style={{ '--i': i }} />)}
        </g>
      )}

      {done && forces && (
        <g className="mbr-forces" data-testid="mbr-forces">
          {F.line.map(([x1, y1, x2, y2]) => <path key={x1} d={`M${x1} ${y1} L${x2} ${y2}`} markerEnd={`url(#mbf${uid})`} />)}
          {[F.left, F.right].map(([x1, y1, x2, y2]) => <path key={x1} d={`M${x1} ${y1} L${x2} ${y2}`} className="is-push" markerEnd={`url(#mbf${uid})`} />)}
          <path d="M280 10 V44" className="is-load" markerEnd={`url(#mbf${uid})`} />
        </g>
      )}
    </svg>
  )
}
