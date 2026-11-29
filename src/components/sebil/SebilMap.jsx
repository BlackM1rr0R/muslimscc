// ═══════════════════════════════════════════════════════
// İstanbulun SXEMATİK xəritəsi (/sebil) — xarici xəritə/plitə yoxdur, hamısı SVG.
// • Sahil xətti əllə sadələşdirilib (təxmini); nöqtələr mənbə məqalələrin koordinatlarından project() ilə.
// • Taksim → Tophane: Taksim su yolunun Tophane–Fındıklı qolu (sxematik qırıq xətt).
// • Seçim: siyahı düymələri (aria-pressed, klaviatura) və ya xəritədəki nöqtə (şəkil aria-hidden).
//   Prerender = ilk render: birinci yer.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import SbSources from './SbSources'
import { MAP, LAND, SB_PLACES, SB_BRANCH, project, srcList } from './sebilData'

export default function SebilMap({ t }) {
  const [sel, setSel] = useState(SB_PLACES[0].id)
  const pts = Object.fromEntries(SB_PLACES.map(p => [p.id, project(p.lat, p.lon)]))
  const place = SB_PLACES.find(p => p.id === sel)
  const pt = t.places[sel]
  const [a, b] = SB_BRANCH.map(id => pts[id])
  return (
    <div className="sb-map" data-testid="sb-map">
      <figure className="ui-card sb-map__fig">
        <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} className="sb-map__svg" aria-hidden="true" focusable="false">
          <rect width={MAP.w} height={MAP.h} className="sb-sea" />
          {LAND.map((d, i) => <path key={i} d={d} className="sb-land" />)}
          <text x="128" y="68" className="sb-sea-label" transform="rotate(42 128 68)" textAnchor="middle">{t.sea.horn}</text>
          <text x="304" y="66" className="sb-sea-label" transform="rotate(-58 304 66)" textAnchor="middle">{t.sea.bosphorus}</text>
          <text x="250" y="228" className="sb-sea-label" textAnchor="middle">{t.sea.marmara}</text>
          <path d={`M${a[0]} ${a[1]} Q${a[0] + 14} ${(a[1] + b[1]) / 2} ${b[0]} ${b[1]}`} className="sb-branch" />
          {SB_PLACES.map((p, i) => {
            const [x, y] = pts[p.id]
            return (
              <g key={p.id} className={`sb-pin${sel === p.id ? ' is-on' : ''}`} data-place={p.id} onClick={() => setSel(p.id)}>
                <circle cx={x} cy={y} r="14" className="sb-hit" />
                <circle cx={x} cy={y} r="10" className="sb-pin__halo" />
                <circle cx={x} cy={y} r="7.5" className="sb-pin__dot" />
                <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle">{i + 1}</text>
              </g>
            )
          })}
        </svg>
        <figcaption className="sb-map__cap">
          <span className="ui-sr-only">{t.mapLabel}. </span>
          <span className="sb-map__legend"><i className="sb-map__lg" aria-hidden="true" />{t.branch}</span>
        </figcaption>
      </figure>

      <div className="sb-map__side">
        <ol className="sb-map__list">
          {SB_PLACES.map((p, i) => (
            <li key={p.id}>
              <button type="button" className="sb-chip" aria-pressed={sel === p.id} aria-controls="sb-place"
                onClick={() => setSel(p.id)} data-testid="sb-place" data-place={p.id}>
                <span className="sb-chip__n" aria-hidden="true">{i + 1}</span>
                <span>{t.places[p.id].name}</span>
              </button>
            </li>
          ))}
        </ol>
        <div id="sb-place" className="ui-card sb-panel" data-testid="sb-place-card" data-place={sel}>
          <div aria-live="polite">
            <h3 className="sb-panel__h">{pt.name}</h3>
            <dl className="sb-dl">
              <div><dt>{t.yearLabel}</dt><dd className="ui-num">{place.years}</dd></div>
              <div><dt>{t.founderLabel}</dt><dd>{pt.founder}</dd></div>
              <div><dt>{t.typeLabel}</dt><dd>{pt.type}</dd></div>
            </dl>
            <p>{pt.text}</p>
          </div>
          <SbSources items={srcList(place.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
