// ═══════════════════════════════════════════════════════
// /bayt-al-hikma — kitabların tərcümə yolları: SXEMATİK xəritə (SVG; plitə, xarici şəkil, şəbəkə yoxdur).
// • Kitab seçimi: dövrə görə iki qrup düymə (aria-pressed) + izah paneli (aria-live). Şəkil aria-hidden;
//   şəkildəki yola toxunmaq da kitabı seçir.
// • Seçilən yol bir dəfə «çəkilir» (stroke-dashoffset, SONLU) və kitab nişanı yol boyunca bir dəfə gedir
//   (requestAnimationFrame + transform). Azaldılmış hərəkətdə — dərhal son vəziyyət. Sonsuz animasiya yoxdur.
// • Prerender = ilk render: birinci kitab seçilib, nişan yolun sonundadır (hərəkət yalnız istifadəçi seçəndə).
// • Canlı varlıq təsviri yoxdur: dənizlər, çaylar, nöqtələr, xətlər və açıq kitab işarəsi.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import BhSources from './BhSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import {
  MAP, SEAS, BH_LANGS, ISLANDS, RIVERS, BH_NODES, BH_PATHS, BH_ERAS, toPathD, nodePoint, pathSegments, pointAlong, srcList,
} from './bhData'

// Ad etiketlərinin yeri (nöqtəyə görə sürüşmə və hizalama) — üst-üstə düşməsin
const LABEL = {
  baghdad: [-12, 5, 'end'], basra: [0, 22, 'middle'], constantinople: [0, -12, 'middle'], alexandria: [0, 22, 'middle'],
  rasalayn: [-6, -12, 'end'], jundishapur: [10, -6, 'start'], persia: [13, 6, 'start'], india: [0, -14, 'middle'],
  toledo: [0, 24, 'middle'], palermo: [0, -12, 'middle'],
}
const ORDER = BH_PATHS.map(p => p.id)
// Hər seqment 1 san — CSS-dəki bh-draw ilə eyni temp
const SEG_MS = 1000

function BookMark() {
  // Açıq kitab — iki səhifə (sxematik işarə)
  return (
    <g className="bh-book">
      <path d="M0 -6 C-4 -8.5 -9 -8.5 -12 -6.5 V5.5 C-9 3.5 -4 3.5 0 6 Z" />
      <path d="M0 -6 C4 -8.5 9 -8.5 12 -6.5 V5.5 C9 3.5 4 3.5 0 6 Z" />
    </g>
  )
}

export default function BhMap({ t }) {
  const [sel, setSel] = useState(ORDER[0])
  const [reduced, setReduced] = useState(false)
  // Çəkilmə animasiyası yalnız istifadəçi seçəndən sonra (ilk render — statik son vəziyyət, prerender ilə eyni)
  const [played, setPlayed] = useState(false)
  const bookRef = useRef(null)
  const first = useRef(true)
  const panelRef = useRef(null)
  useEffect(() => { setReduced(reducedMotion()) }, [])

  const path = BH_PATHS.find(p => p.id === sel)
  const segs = pathSegments(path)
  const end = segs.length ? segs[segs.length - 1].p1 : nodePoint(path.nodes[0])

  // Kitab nişanı yol boyunca bir dəfə gedir (ilk render-də yox — prerender ilə eyni qalsın)
  useEffect(() => {
    if (first.current) { first.current = false; return undefined }
    const el = bookRef.current
    const s = pathSegments(BH_PATHS.find(p => p.id === sel))
    if (!el || !s.length || reducedMotion()) return undefined
    let raf = 0
    const t0 = performance.now()
    const tick = (now) => {
      const u = Math.min(1, (now - t0) / (SEG_MS * s.length))
      const e = u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2
      const [x, y] = pointAlong(s, e)
      el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
      if (u < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [sel])

  const pick = (id) => { setSel(id); setPlayed(true) }
  const pickFromArt = (id) => {
    pick(id)
    const el = panelRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }
  const pt = t.paths[sel]
  const usedNodes = new Set(BH_PATHS.flatMap(p => p.nodes))

  return (
    <div className="bh-explore">
      <figure className="ui-card bh-stage" data-testid="bh-map" data-path={sel}>
        <div className="bh-stage__art">
          <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} className="bh-svg" aria-hidden="true" focusable="false" data-testid="bh-svg">
            <rect width={MAP.w} height={MAP.h} className="bh-land" />
            {Object.entries(SEAS).map(([k, pts]) => <path key={k} d={toPathD(pts)} className="bh-sea" />)}
            {Object.entries(ISLANDS).map(([k, pts]) => <path key={k} d={toPathD(pts)} className="bh-island" />)}
            {RIVERS.map((pts, i) => <path key={i} d={toPathD(pts, false)} className="bh-river" />)}

            {/* Bütün yollar — solğun; toxunma sahəsi geniş */}
            {BH_PATHS.map(p => pathSegments(p).map((s, i) => (
              <g key={`${p.id}${i}`} className="bh-route" data-path={p.id} onClick={() => pickFromArt(p.id)}>
                <path d={s.d} className="bh-route__hit" />
                <path d={s.d} className={`bh-route__line bh-c-${p.langs[i + 1]}`} />
              </g>
            )))}

            {/* Seçilmiş yol — hər seqment hədəf dilin rəngində, bir dəfə «çəkilir» */}
            <g className={`bh-sel${played ? ' is-anim' : ''}`} key={sel}>
              {segs.map((s, i) => (
                <path key={i} d={s.d} pathLength="1" className={`bh-seg bh-c-${path.langs[i + 1]}`} style={{ '--i': i }} />
              ))}
              {!segs.length && <circle cx={end[0]} cy={end[1]} r="16" className={`bh-local bh-c-${path.langs[1]}`} />}
            </g>

            {/* Nöqtələr və adlar */}
            {Object.entries(BH_NODES).filter(([id]) => usedNodes.has(id)).map(([id, n]) => {
              const [x, y] = nodePoint(id)
              const [dx, dy, anchor] = LABEL[id]
              const on = path.nodes.includes(id)
              return (
                <g key={id} className={`bh-node${n.hub ? ' bh-node--hub' : ''}${n.region ? ' bh-node--region' : ''}${on ? ' is-on' : ''}`}>
                  <circle cx={x} cy={y} r={n.hub ? 7 : n.region ? 9 : 5} />
                  <text x={x + dx} y={y + dy} textAnchor={anchor}>{t.nodes[id]}</text>
                </g>
              )
            })}

            {segs.length > 0 && (
              <g ref={bookRef} transform={`translate(${end[0]} ${end[1]})`} className="bh-bookg">
                <g transform="translate(0 -16)"><BookMark /></g>
              </g>
            )}
          </svg>
        </div>
        <div className="bh-legend" aria-label={t.legendTitle} role="group">
          <span className="bh-legend__t">{t.legendTitle}:</span>
          {BH_LANGS.map(l => (
            <span key={l} className="bh-legend__i"><i className={`bh-sw bh-c-${l}`} aria-hidden="true" />{t.langs[l]}</span>
          ))}
        </div>
        <figcaption className="bh-stage__cap">
          <span className="ui-sr-only">{t.mapLabel}. </span>
          <small>{t.mapNote}</small>
          {reduced && <small data-testid="bh-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="bh-side">
        {BH_ERAS.map(era => (
          <div key={era} className="bh-era">
            <h3 id={`bh-era-${era}`} className="bh-era__h">{t.eras[era]}</h3>
            <div className="bh-chips" role="group" aria-labelledby={`bh-era-${era}`}>
              {BH_PATHS.filter(p => p.era === era).map(p => (
                <button key={p.id} type="button" className="bh-chip" aria-pressed={sel === p.id} aria-controls="bh-panel"
                  onClick={() => pick(p.id)} data-testid="bh-chip" data-path={p.id}>
                  <i className={`bh-sw bh-c-${p.langs[p.langs.length - 1]}`} aria-hidden="true" /> {t.paths[p.id].name}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div id="bh-panel" ref={panelRef} className="ui-card bh-panel" data-testid="bh-panel" data-path={sel}>
          <div aria-live="polite">
            <p className="bh-panel__step">{t.pathOf(ORDER.indexOf(sel) + 1, ORDER.length)}</p>
            <h3 className="bh-panel__h">{pt.name}</h3>
            <dl className="bh-dl">
              <div><dt>{t.routeLabel}</dt><dd data-testid="bh-route">
                {segs.length
                  ? path.nodes.map((id, i) => (
                    <span key={id} className="bh-hop">{i > 0 && <Icon name="arrow" size={14} className="bh-hop__arr ui-flip-rtl" />}{t.nodes[id]} <small>({t.langs[path.langs[i]]})</small></span>
                  ))
                  : <span className="bh-hop">{t.nodes[path.nodes[0]]}: {t.local} <small>({t.langs[path.langs[0]]} <Icon name="arrow" size={12} className="ui-flip-rtl" /> {t.langs[path.langs[1]]})</small></span>}
              </dd></div>
              <div><dt>{t.whoLabel}</dt><dd>{pt.who}</dd></div>
              <div><dt>{t.whenLabel}</dt><dd>{pt.when}</dd></div>
            </dl>
            <p>{pt.text}</p>
            {pt.note && <p className="bh-panel__note">{pt.note}</p>}
          </div>
          <BhSources items={srcList(path.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
