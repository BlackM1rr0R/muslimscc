// ═══════════════════════════════════════════════════════
// /astrolabe — usturlabın arxa üzü (SVG): hündürlük şkalası (0–90°, sağ yuxarı dörddəbir) və alidada.
// Ulduz kənardan, əsl hündürlüyündə göstərilir (rəqəmsiz) — istifadəçi alidadanı ona tuşlayır və
// hündürlüyü şkaladan oxuyur. Alidada CSS transform: rotate() ilə fırlanır (yalnız transform).
// ═══════════════════════════════════════════════════════
import { polar } from './astroMath'

const R = 92
const f1 = (n) => n.toFixed(1)
// Şkala: 0° sağda (üfüqi), 90° yuxarıda → saat bucağı 90 − a; 5°-dən xətt, 15°-dən rəqəm
const TICKS = Array.from({ length: 19 }, (_, i) => {
  const a = i * 5, long = a % 15 === 0
  const [x1, y1] = polar(90 - a, R - 2), [x2, y2] = polar(90 - a, R - (long ? 12 : 7))
  const [lx, ly] = polar(90 - a, R - 20)
  return { a, long, d: `M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}`, lx: f1(lx), ly: f1(ly + 3) }
})

export default function AstrolabeBack({ alid, starAlt, aligned, ariaLabel }) {
  const [sx, sy] = polar(90 - starAlt, R + 22)
  return (
    <svg viewBox="-128 -142 256 262" className={`as-back${aligned ? ' is-aligned' : ''}`} role="img"
      aria-label={ariaLabel} data-testid="as-backview" direction="ltr">
      <circle cx="0" cy="-124" r="7" className="as-ring" />
      <path d="M-22 -88 Q-18 -112 0 -112 Q18 -112 22 -88 Z" className="as-throne" />
      <circle r={R + 6} className="as-mater" />
      <circle r={R - 2} className="as-backface" />
      {/* Şaqul (asılan usturlab) və üfüqi xətt */}
      <path d={`M0 ${-R + 2}V${R - 2}M${-R + 2} 0H${R - 2}`} className="as-mer" />
      <g className="as-ticks">{TICKS.map(k => <path key={k.a} d={k.d} className={k.long ? 'is-long' : undefined} />)}</g>
      <g className="as-backnums">{TICKS.filter(k => k.long).map(k => <text key={k.a} x={k.lx} y={k.ly} textAnchor="middle">{k.a}</text>)}</g>
      {/* Ulduz — kənarda */}
      {aligned && <path d={`M0 0L${f1(sx)} ${f1(sy)}`} className="as-sightline" />}
      <g transform={`translate(${f1(sx)} ${f1(sy)})`} className="as-backstar">
        <path d="M0 -7L1.8 -1.8L7 0L1.8 1.8L0 7L-1.8 1.8L-7 0L-1.8 -1.8Z" />
      </g>
      {/* Alidada: iki nişangahlı xətt */}
      <g className="as-alid" style={{ transform: `rotate(${-alid}deg)` }} data-testid="as-alid">
        <path d={`M${-R + 4} -3H${R - 4}V3H${-R + 4}Z`} className="as-alid__bar" />
        <rect x={R - 26} y="-9" width="6" height="18" rx="1" className="as-alid__vane" />
        <rect x={-R + 20} y="-9" width="6" height="18" rx="1" className="as-alid__vane" />
        <path d={`M${R - 4} 0L${R + 6} 0`} className="as-alid__tip" />
      </g>
      <circle r="5" className="as-pin" />
    </svg>
  )
}
