// ═══════════════════════════════════════════════════════
// /mihrab — sxematik kompas (SVG, viewBox 0 0 280 280): yuxarı — şimal, bucaqlar şimaldan saat əqrəbi ilə.
// • rays: [{ id, deg, kind: 'trad' | 'modern' | 'rec', label? }], sectors: [{ id, a0, a1, kind }]
// • Kompas coğrafidir — RTL-də güzgülənmir (dir="ltr"). Şəkil aria-hidden: bütün dəyərlər yanındakı
//   siyahıda mətn kimi var.
// ═══════════════════════════════════════════════════════
import { arrowHead, polar, rayPath, sectorPath } from './mihrabGeom'

const C = 140, R = 96

export default function QiblaCompass({ rays = [], sectors = [], cardinal, testId = 'mh-compass' }) {
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10)
  const recs = rays.filter(r => r.kind === 'rec')
  return (
    <svg viewBox="0 0 280 280" className="mh-compass" aria-hidden="true" focusable="false" dir="ltr" data-testid={testId}>
      <circle cx={C} cy={C} r={R} className="mh-compass__face" />
      {ticks.map(d => {
        const [x0, y0] = polar(C, C, R, d)
        const [x1, y1] = polar(C, C, R - (d % 90 === 0 ? 10 : d % 30 === 0 ? 6 : 3), d)
        return <path key={d} d={`M${x0} ${y0} L${x1} ${y1}`} className="mh-compass__tick" />
      })}
      {/* İstiqamət adları dairədən çöldə — oxlar və ox ucları onları örtməsin. Mənbə dərəcəsinin
          etiketi (rec) eyni yerə düşəndə (±16°) istiqamət adı gizlənir, cizgi qalır */}
      {[['n', 0, 'middle', 13], ['e', 90, 'start', 7], ['s', 180, 'middle', 13], ['w', 270, 'end', 7]].map(([k, d, anchor, off]) => {
        if (recs.some(r => Math.abs(((r.deg - d + 540) % 360) - 180) < 16)) return null
        const [x, y] = polar(C, C, R + off, d)
        return <text key={k} x={x} y={y} textAnchor={anchor} dominantBaseline="central" className="mh-compass__card">{cardinal[k]}</text>
      })}
      {sectors.map(s => <path key={s.id} d={sectorPath(C, C, R - 2, s.a0, s.a1)} className={`mh-sector mh-sector--${s.kind}`} data-sector={s.id} />)}
      {rays.map(r => (
        <g key={r.id} className={`mh-ray mh-ray--${r.kind}`} data-ray={r.id} data-deg={Math.round(r.deg)}>
          <path d={rayPath(C, C, r.kind === 'modern' ? R - 4 : R - 2, r.deg)} />
          {r.kind !== 'rec' && <path d={arrowHead(C, C, r.kind === 'modern' ? R - 2 : R, r.deg, 10)} className="mh-ray__head" />}
        </g>
      ))}
      {recs.map((r, i) => {
        const [x, y] = polar(C, C, R + (i % 2 ? 26 : 13), r.deg)
        return <text key={r.id} x={x} y={y} textAnchor="middle" dominantBaseline="central" className="mh-ray__lbl">{r.label}</text>
      })}
      <circle cx={C} cy={C} r="4" className="mh-compass__hub" />
    </svg>
  )
}
