// ═══════════════════════════════════════════════════════
// /silk-road — sxematik xəritə (SVG): quru (Natural Earth), yollar, dayanacaqlar. Canlı təsvir yoxdur.
// • Şəkil aria-hidden-dir; klaviatura yolu — SilkExplore-dakı düymələr. Nöqtəyə toxunma → onPick(id).
// • Telefonda (CSS) yalnız seçilmiş yerin adı görünür — yazılar üst-üstə düşməsin.
// ═══════════════════════════════════════════════════════
import { MAP, proj, smoothPath } from './silkGeo'
import { SILK_LAND } from './silkMap.gen'
import { SR_PLACES, SR_ROUTES, SR_WAY, SR_SCHEMATIC, stopLL } from './silkData'

// Hər yol: mənbədəki hissə bütöv, bizim əlavə etdiyimiz hissə (dashFrom-dan sonra) qırıq
const PARTS = SR_ROUTES.map(r => {
  const k = r.dashFrom ? r.stops.indexOf(r.dashFrom) : r.stops.length - 1
  const d = (ids) => (ids.length > 1 ? smoothPath(ids.map(id => proj(stopLL(id)))) : '')
  return { id: r.id, solid: d(r.stops.slice(0, k + 1)), dash: d(r.stops.slice(k)) }
})

function Mark({ kind }) {
  if (kind === 'caravanserai') return <rect x="-5" y="-5" width="10" height="10" rx="1.5" className="slk-dot" />
  if (kind === 'mosque') return <path d="M-6 5V0A6 6 0 0 1 6 0V5Z" className="slk-dot" />
  return <circle r="5.5" className="slk-dot" />
}

export default function SilkMap({ visible, sel, route, type, onPick, t }) {
  const on = new Set(visible.map(p => p.id))
  return (
    <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} className="slk-svg" aria-hidden="true" focusable="false" direction="ltr" data-testid="slk-svg">
      <rect width={MAP.w} height={MAP.h} className="slk-sea" />
      <path d={SILK_LAND} className="slk-land" fillRule="evenodd" />
      {PARTS.map(r => (
        <g key={r.id} className={`slk-route${route === r.id ? ' is-on' : ''}`} data-route={r.id}>
          {r.solid && <path d={r.solid} />}
          {r.dash && <path d={r.dash} className="slk-route__dash" />}
        </g>
      ))}
      {Object.entries(SR_WAY).filter(([id]) => id !== 'seaexit').map(([id, ll]) => {
        const [x, y] = proj(ll)
        return <circle key={id} cx={x} cy={y} r="2.2" className={`slk-way${SR_SCHEMATIC.has(id) ? ' slk-way--schematic' : ''}`} />
      })}
      {SR_PLACES.map(p => {
        const [x, y] = proj(p.ll)
        const [dx, dy, anchor] = p.at
        const kind = type !== 'all' && p.types.includes(type) ? type : p.types[0]
        return (
          <g key={p.id} className={`slk-place${sel === p.id ? ' is-on' : ''}${on.has(p.id) ? '' : ' is-off'}`} data-place={p.id} transform={`translate(${x} ${y})`}
            onClick={() => on.has(p.id) && onPick(p.id)}>
            <circle r="13" className="slk-hit" />
            <circle r="11" className="slk-ring" />
            <Mark kind={kind} />
            <text x={dx} y={dy} textAnchor={anchor} className="slk-label">{t.places[p.id].name}{SR_SCHEMATIC.has(p.id) ? ' *' : ''}</text>
          </g>
        )
      })}
    </svg>
  )
}
