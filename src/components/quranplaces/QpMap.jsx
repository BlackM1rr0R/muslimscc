// ═══════════════════════════════════════════════════════
// /quran-places — xəritə: d3-geo Merkator + world-atlas qurusu (prayer/landShape — saytın öz statik faylı,
// AdhanWave və /architecture ilə ortaq keş). Yerlər SVG-nin üstündə HTML düymələridir (klaviatura, ekran oxuyucusu).
// • 'exact' — nöqtə; 'area' — SVG-də qırıq xətli dairə (geoCircle, r dərəcə) və mərkəzində halqa; 'none' — xəritədə yox.
// • Prerender = ilk render: düymələrin yeri saf hesabdır (qpGeo), quru mount-dan sonra gəlir.
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react'
import { geoPath, geoCircle, geoGraticule10 } from 'd3-geo'
import { loadLand } from '../prayer/landShape'
import { QPM_W, QPM_H, qpProjection, qpPos } from './qpGeo'
import { pickUi } from '../../utils/uiText'

// Etiketin tərəfi: yaxın nöqtələr üst-üstə düşməsin (Məkkə–Hüneyn, Mədinə–Bədr, Mədyən–Tur)
const SIDE = { makkah: 'w', hunayn: 'e', madinah: 'e', badr: 'w', hijr: 'e', madyan: 'e', tur: 'w', aqsa: 'e', misr: 'n', babil: 'e', saba: 'w', ahqaf: 'n', judi: 'e' }

export default function QpMap({ t, lang, places, sel, onSel }) {
  const [land, setLand] = useState(null)
  useEffect(() => {
    let alive = true
    loadLand().then(l => { if (alive) setLand(l) }).catch(() => {})
    return () => { alive = false }
  }, [])
  const path = useMemo(() => geoPath(qpProjection()), [])
  const landD = useMemo(() => (land ? path(land) : ''), [land, path])
  const gratD = useMemo(() => path(geoGraticule10()), [path])
  const onMap = places.filter(p => p.loc !== 'none')
  const areas = useMemo(() => onMap.filter(p => p.loc === 'area').map(p => ({ id: p.id, d: path(geoCircle().center([p.at[1], p.at[0]]).radius(p.r)()) })), [onMap, path])
  return (
    <div className="qpm__frame">
      <svg className="qpm__svg" viewBox={`0 0 ${QPM_W} ${QPM_H}`} aria-hidden="true" focusable="false">
        <rect className="qpm__sea" width={QPM_W} height={QPM_H} />
        <path className="qpm__grat" d={gratD} />
        {landD && <path className="qpm__land" d={landD} />}
        {areas.map(a => <path key={a.id} d={a.d} className={`qpm__area${a.id === sel ? ' is-on' : ''}`} />)}
      </svg>
      <ul className="qpm__pins" aria-label={t.mapLabel}>
        {onMap.map(p => {
          const { x, y } = qpPos(p.at)
          const on = p.id === sel
          return (
            <li key={p.id} style={{ left: `${x}%`, top: `${y}%` }}>
              <button type="button" className={`qpm-pin qpm-pin--${p.loc} qpm-pin--${SIDE[p.id] || 'e'}${p.disputed ? ' is-disputed' : ''}${on ? ' is-on' : ''}`}
                aria-pressed={on} onClick={() => onSel(p.id)} data-testid={`qpm-pin-${p.id}`}>
                <span className="qpm-pin__dot" aria-hidden="true" />
                <span className="qpm-pin__name">{pickUi(p.name, lang, 'en')}{p.loc === 'area' ? ' ~' : ''}</span>
                <span className="ui-sr-only">{` — ${p.loc === 'exact' ? t.legendExact : t.legendArea}${p.disputed ? `, ${t.legendDisputed}` : ''}`}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {!land && <span className="qpm__loading">{t.loadingMap}</span>}
    </div>
  )
}
