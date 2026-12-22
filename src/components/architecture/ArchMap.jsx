// ═══════════════════════════════════════════════════════
// /architecture — sxematik xəritə: d3-geo Equal Earth + world-atlas qurusu (AdhanWave ilə ortaq keş,
// saytın öz statik faylı). Yerlər — SVG-nin üstündə HTML düymələri (klaviatura, ekran oxuyucusu).
// • Yerə toxunanda altda panel açılır: həmin yerdəki səhifələr (həqiqi keçidlər). Panel aria-live.
// • Prerender = ilk render: düymələrin yeri saf hesabdır (archGeo), quru mount-dan sonra gəlir.
// • Canlı varlıq təsviri yoxdur: quru, dəniz, nöqtələr.
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react'
import { geoPath, geoGraticule10 } from 'd3-geo'
import Icon from '../Icon'
import PageLink from '../PageLink'
import { loadLand } from '../prayer/landShape'
import { navLabel } from '../../data/navigation'
import { MAP_W, MAP_H, archProjection, pinPos } from './archGeo'
import { pickUi } from '../../utils/uiText'

export default function ArchMap({ t, lang, places, sel, onSel, hi, setPage }) {
  const [land, setLand] = useState(null)
  useEffect(() => {
    let alive = true
    loadLand().then(l => { if (alive) setLand(l) }).catch(() => {})
    return () => { alive = false }
  }, [])
  const path = useMemo(() => geoPath(archProjection()), [])
  const landD = useMemo(() => (land ? path(land) : ''), [land, path])
  const gratD = useMemo(() => path(geoGraticule10()), [path])
  const cur = places.find(p => p.id === sel) || null
  const N = (o) => pickUi(o, lang, 'en')
  return (
    <div className="arc-map">
      <div className="arc-map__frame">
        <svg className="arc-map__svg" viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden="true" focusable="false">
          <rect className="arc-map__sea" width={MAP_W} height={MAP_H} />
          <path className="arc-map__grat" d={gratD} />
          {landD && <path className="arc-map__land" d={landD} />}
        </svg>
        <ul className="arc-map__pins" aria-label={t.mapLabel}>
          {places.map(p => {
            const { x, y } = pinPos(p.lng, p.lat)
            const on = p.id === sel, lit = p.items.some(it => it.page === hi)
            return (
              <li key={p.id} style={{ left: `${x}%`, top: `${y}%` }}>
                <button type="button" className={`arc-pin${on ? ' is-on' : ''}${lit ? ' is-hi' : ''}`} aria-pressed={on}
                  onClick={() => onSel(on ? null : p.id)} data-testid={`arc-pin-${p.id}`}>
                  <span className="arc-pin__dot" aria-hidden="true">{p.items.length > 1 ? p.items.length : ''}</span>
                  <span className="arc-pin__name">{N(p.name)}</span>
                  <span className="ui-sr-only">{` — ${t.pages(p.items.length)}`}</span>
                </button>
              </li>
            )
          })}
        </ul>
        {!land && <span className="arc-map__loading">{t.loading}</span>}
      </div>
      <div className="arc-panel" aria-live="polite" data-testid="arc-panel">
        {cur ? (
          <div className="ui-card arc-panel__card">
            <div className="arc-panel__head">
              <h3 className="arc-panel__title"><Icon name="pin" size={18} /> {N(cur.name)}</h3>
              <span className="arc-panel__meta">{t.here} · {t.pages(cur.items.length)}</span>
              <button type="button" className="arc-panel__x" onClick={() => onSel(null)} aria-label={t.close}><Icon name="close" size={18} /></button>
            </div>
            <ul className="arc-panel__list">
              {cur.items.map(it => (
                <li key={it.page}>
                  <PageLink to={it.page} setPage={setPage} className="arc-panel__link">
                    <Icon name={it.page} size={20} />
                    <span>{navLabel(it.page, lang)}{it.when && <small dir="ltr">{it.when}</small>}</span>
                    <Icon name="chevron" size={16} className="ui-flip-rtl" />
                  </PageLink>
                </li>
              ))}
            </ul>
          </div>
        ) : <p className="arc-panel__hint">{t.choose}</p>}
      </div>
    </div>
  )
}
