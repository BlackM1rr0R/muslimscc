// ═══════════════════════════════════════════════════════
// /silk-road — xəritə, süzgəc (hamısı/şəhər/məscid/karvansara), yol seçimi və yer kartı.
// • Hər şey düymə ilə: süzgəc və yol — aria-pressed, kart — aria-live. Xəritəyə toxunmaq əlavə yoldur.
// • Süzgəc seçilmiş yeri gizlədirsə, ilk görünən yer seçilir. Prerender = ilk render: hamısı, əsas yol, Sian.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import PageLink from '../PageLink'
import HrSources from '../heritage/HrSources'
import SilkMap from './SilkMap'
import { reducedMotion } from '../kiswa/useArtPlay'
import { SR_PLACES, SR_ROUTES, SR_TYPES, filterPlaces, placeById, srcList } from './silkData'
import { MAP, proj } from './silkGeo'

export default function SilkExplore({ t, setPage }) {
  const [type, setType] = useState('all')
  const [route, setRoute] = useState('main')
  const [sel, setSel] = useState(SR_PLACES[0].id)
  const panelRef = useRef(null)
  const artRef = useRef(null)
  const visible = filterPlaces(type)
  const p = placeById(sel)
  const r = SR_ROUTES.find(x => x.id === route)

  const pickType = (v) => {
    setType(v)
    const list = filterPlaces(v)
    if (!list.some(x => x.id === sel)) setSel(list[0].id)
  }
  const pickFromMap = (id) => {
    setSel(id)
    const el = panelRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }
  // Telefonda xəritə 2 qat endədir və üfüqi sürüşür (CSS) — seçilmiş yer görünən hissənin ortasına gətirilir
  useEffect(() => {
    const el = artRef.current
    if (!el || el.scrollWidth <= el.clientWidth + 1) return
    const x = proj(placeById(sel).ll)[0] / MAP.w * el.scrollWidth
    el.scrollTo({ left: Math.max(0, x - el.clientWidth / 2), behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [sel])
  // Yolun dayanacağı süzgəcdən kənardırsa, süzgəc «hamısı»na qayıdır
  const pickStop = (id) => {
    if (!visible.some(x => x.id === id)) setType('all')
    setSel(id)
  }

  return (
    <div className="slk-explore" data-testid="slk-explore" data-type={type} data-route={route}>
      <div className="slk-controls">
        <div className="hrt-group" role="group" aria-labelledby="slk-type-l">
          <span id="slk-type-l" className="hrt-group__l">{t.typeLabel}</span>
          <div className="hrt-chips">
            {['all', ...SR_TYPES].map(v => (
              <button key={v} type="button" className="hrt-chip" aria-pressed={type === v} onClick={() => pickType(v)} data-testid="slk-type" data-type={v}>
                {v !== 'all' && <span className={`slk-key slk-key--${v}`} aria-hidden="true" />}{t.types[v]}
              </button>
            ))}
          </div>
        </div>
        <div className="hrt-group" role="group" aria-labelledby="slk-route-l">
          <span id="slk-route-l" className="hrt-group__l">{t.routeLabel}</span>
          <div className="hrt-chips">
            {SR_ROUTES.map(x => (
              <button key={x.id} type="button" className="hrt-chip" aria-pressed={route === x.id} onClick={() => setRoute(x.id)} data-testid="slk-routebtn" data-route={x.id}>{t.routes[x.id].name}</button>
            ))}
          </div>
        </div>
      </div>

      <figure className="ui-card hrt-stage">
        {/* Telefonda xəritə üfüqi sürüşür — klaviatura ilə də sürüşdürülə bilsin (axe: scrollable-region-focusable) */}
        <div className="hrt-stage__art slk-art" ref={artRef} tabIndex={0} role="region" aria-label={t.mapLabel}><SilkMap visible={visible} sel={sel} route={route} type={type} onPick={pickFromMap} t={t} /></div>
        <p className="slk-count" role="status" data-testid="slk-count">{t.shown(visible.length)}</p>
        <figcaption className="hrt-cap"><span className="ui-sr-only">{t.mapLabel}. </span>{t.schematic}</figcaption>
      </figure>

      <div className="hrt-grid slk-grid">
        <div className="hrt-group" role="group" aria-labelledby="slk-pl-l">
          <h3 id="slk-pl-l" className="slk-h">{t.placesTitle}</h3>
          <div className="hrt-chips">
            {visible.map(x => (
              <button key={x.id} type="button" className="hrt-chip" aria-pressed={sel === x.id} aria-controls="slk-panel" onClick={() => setSel(x.id)} data-testid="slk-chip" data-place={x.id}>
                <span className={`slk-key slk-key--${type !== 'all' ? type : x.types[0]}`} aria-hidden="true" />{t.places[x.id].name}
              </button>
            ))}
          </div>
          <div id="slk-panel" ref={panelRef} className="ui-card hrt-panel" data-testid="slk-panel" data-place={sel}>
            <div aria-live="polite">
              <h3>{t.places[sel].name}</h3>
              <p className="hrt-panel__meta">{p.types.map(v => t.types[v]).join(' · ')}</p>
              <p>{t.places[sel].text}</p>
              {p.ib && <p>{t.ibNote}</p>}
            </div>
            {(p.link || p.ib) && (
              <p className="slk-links">
                {p.link && <PageLink to={p.link} setPage={setPage} className="slk-link"><Icon name="arrow" size={16} className="ui-flip-rtl" /> {t.links[p.link]}</PageLink>}
                {p.ib && <PageLink to="history" setPage={setPage} className="slk-link"><Icon name="arrow" size={16} className="ui-flip-rtl" /> {t.links.history}</PageLink>}
              </p>
            )}
            <HrSources items={srcList(p.src)} title={t.sources} />
          </div>
        </div>
        <div className="ui-card hrt-panel" data-testid="slk-routecard" data-route={route}>
          <h3>{t.routes[route].name}</h3>
          <p>{t.routes[route].text}</p>
          <ol className="slk-stops">
            {r.stops.filter(id => id !== 'seaexit').map(id => (
              <li key={id}>
                {placeById(id)
                  ? <button type="button" className="slk-stop" aria-pressed={sel === id} onClick={() => pickStop(id)} data-testid="slk-stop" data-place={id}>{t.places[id].name}</button>
                  : <span className="slk-stop slk-stop--way">{t.way[id]}</span>}
                {r.schematic.includes(id) && <small className="slk-schem" data-testid="slk-schem">({t.schemTag})</small>}
              </li>
            ))}
          </ol>
          <HrSources items={srcList(r.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
