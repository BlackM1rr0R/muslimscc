// ═══════════════════════════════════════════════════════
// /ulugh-beg-observatory — meridian qövsünün kəsiyi (SVG): dəlik, şüa, qövs şkalası, yer səthi.
// • alt — günorta hündürlüyü; form — 'sextant' | 'quadrant' (mənbələr fərqlidir). Qış və yay hədləri qırıq xətlə.
// • Şəkil aria-hidden-dir: bütün oxunuşlar yanındakı siyahıda mətnlə verilir. İnsan təsviri yoxdur.
// ═══════════════════════════════════════════════════════
import { VIEW, C, GROUND_Y, UB_FORMS, UB_R, ALT_MIN, ALT_MAX, arcPt, arcPath } from './ulughData'

const OUT = UB_R + 1.3
const TICKS = Array.from({ length: 19 }, (_, i) => i * 5)

export default function MeridianArc({ alt, form, t }) {
  const [a0, a1] = UB_FORMS[form]
  const [px, py] = arcPt(alt)
  const [sx, sy] = [C.x - 46, C.y - 46 * Math.tan(alt * Math.PI / 180)]
  return (
    <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="ulg-svg" aria-hidden="true" focusable="false" direction="ltr" data-testid="ulg-svg">
      <rect width={VIEW.w} height={VIEW.h} className="ulg-sky" />
      {/* Bina (sxematik): dəlik divarı və şimal divarı */}
      <path d={`M${C.x - 22} ${GROUND_Y} V${C.y - 18} H${C.x - 4} V${C.y - 6} M${C.x - 4} ${C.y + 6} V${GROUND_Y}`} className="ulg-wall" />
      <path d={`M${C.x - 22} ${C.y - 18} H${arcPt(4)[0] + 22} V${GROUND_Y}`} className="ulg-wall ulg-wall--thin" />
      {/* Yer və xəndək: qövsün yeraltı hissəsi */}
      <path d={`M0 ${GROUND_Y} H${VIEW.w} V${VIEW.h} H0 Z`} className="ulg-earth" />
      <path d={`M${C.x - 4} ${GROUND_Y} V${arcPt(90)[1] + 14} L${arcPt(90, OUT).join(' ')} A${OUT * 10.6} ${OUT * 10.6} 0 0 0 ${arcPt(44, OUT).join(' ')} L${arcPt(46.5)[0]} ${GROUND_Y} Z`} className="ulg-trench" />
      <line x1="0" x2={VIEW.w} y1={GROUND_Y} y2={GROUND_Y} className="ulg-ground" />
      <text x={VIEW.w - 8} y={GROUND_Y - 6} textAnchor="end" className="ulg-label">{t.ground}</text>
      {/* Qövs */}
      <path d={arcPath(0, 90)} className="ulg-arc ulg-arc--ghost" />
      <path d={arcPath(a0, a1)} className="ulg-arc" data-testid="ulg-arc" data-form={form} />
      {TICKS.filter(a => a >= a0 && a <= a1).map(a => {
        const [x0, y0] = arcPt(a, UB_R - (a % 10 === 0 ? 1.6 : 0.9)), [x1, y1] = arcPt(a)
        const [lx, ly] = arcPt(a, UB_R - 3.1)
        return (
          <g key={a}>
            <line x1={x0} y1={y0} x2={x1} y2={y1} className="ulg-tick" />
            {a % 10 === 0 && <text x={lx} y={ly + 4} textAnchor="middle" className="ulg-num">{a}°</text>}
          </g>
        )
      })}
      {/* Qış və yay hədləri */}
      {[[ALT_MIN, 'winter'], [ALT_MAX, 'summer']].map(([a, k]) => {
        const [x, y] = arcPt(a)
        const [lx, ly] = arcPt(a, UB_R - 7.2)
        return (
          <g key={k}>
            <line x1={C.x} y1={C.y} x2={x} y2={y} className="ulg-limit" />
            <text x={lx} y={ly - 5} textAnchor="middle" className="ulg-label">{t.presets[k]}</text>
          </g>
        )
      })}
      {/* Günəş şüası */}
      <line x1={sx} y1={sy} x2={px} y2={py} className="ulg-ray" data-testid="ulg-ray" />
      <circle cx={C.x} cy={C.y} r="4" className="ulg-hole" />
      <text x={C.x + 12} y={C.y - 4} className="ulg-label">{t.hole}</text>
      <circle cx={px} cy={py} r="9" className="ulg-spot" data-testid="ulg-spot" />
      <circle cx={px} cy={py} r="4" className="ulg-spot__core" />
      <text x="10" y={VIEW.h - 12} className="ulg-label">{t.south}</text>
      <text x={VIEW.w - 8} y={VIEW.h - 12} textAnchor="end" className="ulg-label">{t.north}</text>
    </svg>
  )
}
