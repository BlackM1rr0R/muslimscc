// ═══════════════════════════════════════════════════════
// /bimaristan — iki xəstəxananın interaktiv SXEMATİK planı (SVG, viewBox 0 0 420 300).
// • Xəstəxana seçimi (aria-pressed), «Suyu aç» (aria-pressed + role=status), hissə düymələri və izah paneli.
// • Şəkil aria-hidden — klaviatura yolu düymələrdir; şəkildə toxunma da hissəni seçir.
// • Su: hovuzlarda dalğa halqaları və kanallarda axın ştrixləri — SONSUZ, yalnız transform/opacity (check-motion).
//   Azaldılmış hərəkətdə statik son vəziyyət (CSS). Prerender = ilk render: Nur əd-Din, su bağlı, birinci hissə.
// • İnsan təsviri yoxdur: yalnız divarlar, otaqlar, hovuzlar, su xətləri.
// ═══════════════════════════════════════════════════════
import { useEffect, useId, useRef, useState } from 'react'
import Icon from '../Icon'
import BmSources from './BmSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { PLANS, HOSPITALS, HOSP_SRC, srcList } from './bimaristanData'

export function PlanArt({ hosp, sel, onPick, water, t }) {
  const uid = useId().replace(/:/g, '')
  const plan = PLANS[hosp]
  const inZone = new Set(plan.zones.flatMap(z => z.rects))
  const rect = (i, extra = '') => {
    const [x, y, w, h, kind] = plan.rects[i]
    return <rect key={`r${i}`} x={x} y={y} width={w} height={h} className={`bm-r bm-r--${kind}${extra}`} />
  }
  const [cx, cy] = hosp === 'nuri' ? [400, 24] : [36, 40]
  return (
    <svg viewBox="0 0 420 300" className={`bm-svg${water ? ' is-water' : ''}`} aria-hidden="true" focusable="false" data-testid="bm-svg">
      <defs>
        <pattern id={`ruin${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0 V6" className="bm-hatch" />
        </pattern>
        {plan.channels.map((c, i) => (
          <clipPath key={i} id={`ch${uid}${i}`}><rect x={c.clip[0]} y={c.clip[1]} width={c.clip[2]} height={c.clip[3]} /></clipPath>
        ))}
      </defs>
      <rect width="420" height="300" className="bm-ground" />
      {hosp === 'nuri'
        ? <rect x="121" y="41" width="258" height="218" className="bm-wall" />
        : <rect x="66" y="6" width="348" height="268" className="bm-wall" />}

      {/* Zonaya aid olmayan otaqlar (statik) */}
      {plan.rects.map((r, i) => (inZone.has(i) ? null : rect(i)))}

      {/* Hissələr: toxunma sahəsi + vurğu */}
      {plan.zones.map(z => (
        <g key={z.id} className={`bm-zone${sel === z.id ? ' is-on' : ''}`} data-zone={z.id} onClick={() => onPick(z.id)}>
          {z.rects.map(i => rect(i))}
          {z.rects.filter(i => plan.rects[i][4] === 'ruin').map(i => {
            const [x, y, w, h] = plan.rects[i]
            return <rect key={`h${i}`} x={x} y={y} width={w} height={h} fill={`url(#ruin${uid})`} className="bm-ruinfill" />
          })}
          {z.rects.map(i => {
            const [x, y, w, h] = plan.rects[i]
            return <rect key={`l${i}`} x={x + 2} y={y + 2} width={w - 4} height={h - 4} rx="3" className="bm-hl" />
          })}
        </g>
      ))}

      {/* Bəzək: günbəzlər (planda qırıq dairə), «T» eyvanının üç tağı, sütunlar — toxunmanı keçirir */}
      <g className="bm-deco">
        {plan.vaults.map(i => {
          const [x, y, w, h] = plan.rects[i]
          return <path key={`v${i}`} d={`M${x} ${y} L${x + w} ${y + h} M${x + w} ${y} L${x} ${y + h}`} className="bm-vault" />
        })}
        {plan.openings.map(([x1, y1, x2, y2], i) => <path key={`o${i}`} d={`M${x1} ${y1} L${x2} ${y2}`} className="bm-open" />)}
        {plan.domes.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} className="bm-dome" />)}
        {hosp === 'mansuri' && (
          <>
            {[118, 150, 182].map((y, i) => (
              <path key={y} d={`M311 ${y - (i === 1 ? 14 : 10)} q8 ${i === 1 ? 14 : 10} 0 ${i === 1 ? 28 : 20}`} className="bm-arch" />
            ))}
            {[[219, 139], [241, 139], [219, 161], [241, 161]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.2" className="bm-col" />)}
            {[[268, 49], [348, 39]].map(([x, y]) => <path key={x} d={`M${x} ${y} h-2`} className="bm-door" />)}
            {/* Kişilər bölməsinin həyətini əhatə edən kiçik otaqlar (hücrələr) */}
            <path d="M300 10 V26 M316 10 V26 M300 72 V88 M316 72 V88 M268 42 H284 M268 58 H284 M332 42 H348 M332 58 H348" className="bm-cells" />
          </>
        )}
        {hosp === 'nuri' && <path d="M60 150 h-14" className="bm-door bm-door--in" />}
      </g>

      {/* Su: hovuzlar, səlsəbil kanalları */}
      <g className="bm-waterg">
        {hosp === 'nuri' && (
          <>
            <rect x="229.5" y="124.5" width="41" height="51" rx="2" className="bm-water" />
            {[0, 1, 2].map(k => <ellipse key={k} cx="250" cy="150" rx="12" ry="15" className="bm-ripple" style={{ '--k': k }} />)}
          </>
        )}
        {plan.pools.map(([x, y, r, state], i) => (state === 'ruin'
          ? <circle key={i} cx={x} cy={y} r={r} className="bm-pool bm-pool--ruin" />
          : (
            <g key={i}>
              <circle cx={x} cy={y} r={r} className="bm-pool bm-water" />
              {[0, 1].map(k => <circle key={k} cx={x} cy={y} r={r * 0.55} className="bm-ripple" style={{ '--k': k }} />)}
            </g>
          )))}
        {plan.channels.map((c, i) => {
          const down = i === 0
          return (
            <g key={i}>
              <path d={c.d} className="bm-chan" />
              <rect x={c.basin[0]} y={c.basin[1]} width={c.basin[2]} height={c.basin[3]} rx="2" className="bm-pool bm-water" />
              <g clipPath={`url(#ch${uid}${i})`}>
                <g className={`bm-run ${down ? 'bm-run--down' : 'bm-run--up'}`}>
                  <path d={`M230 ${down ? 24 : 196} v80`} className="bm-dash" />
                </g>
              </g>
            </g>
          )
        })}
      </g>

      {/* Nömrə nişanları (düymələrdəki sıra ilə) */}
      {plan.zones.map((z, i) => (
        <g key={z.id} className={`bm-mark${sel === z.id ? ' is-on' : ''}`}>
          <circle cx={z.mark[0]} cy={z.mark[1]} r="8.5" />
          <text x={z.mark[0]} y={z.mark[1] + 0.5} textAnchor="middle" dominantBaseline="middle">{i + 1}</text>
        </g>
      ))}

      {/* Şimal oxu */}
      <g className="bm-compass" transform={`translate(${cx} ${cy}) rotate(${plan.north})`}>
        <circle r="13" className="bm-compass__ring" />
        <path d="M0 -10 L4 3 H-4 Z" className="bm-compass__arrow" />
        <text y="-14" textAnchor="middle" className="bm-compass__n" transform={`rotate(${-plan.north} 0 -17)`}>{t.north}</text>
      </g>
    </svg>
  )
}

export default function BmPlan({ t }) {
  const [hosp, setHosp] = useState(HOSPITALS[0])
  const [sel, setSel] = useState(PLANS[HOSPITALS[0]].zones[0].id)
  const [water, setWater] = useState(false)
  const [reduced, setReduced] = useState(false)
  const panelRef = useRef(null)
  useEffect(() => { setReduced(reducedMotion()) }, [])

  const plan = PLANS[hosp]
  const zone = plan.zones.find(z => z.id === sel) || plan.zones[0]
  const zt = t.zones[hosp][zone.id]
  const ht = t.hosp[hosp]
  const idx = plan.zones.indexOf(zone)

  const pickHosp = (k) => { if (k === hosp) return; setHosp(k); setSel(PLANS[k].zones[0].id) }
  // Şəkildə toxunma: hissəni seç; telefonda panel şəklin altındadır — görünmürsə ona sürüşdür
  const pickFromArt = (id) => {
    setSel(id)
    const el = panelRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }
  const status = water ? t.statusOn[hosp] : t.statusOff

  return (
    <div className="bm-explore">
      <figure className="ui-card bm-stage" data-testid="bm-art" data-hosp={hosp} data-water={water ? 'on' : 'off'}>
        <div className="bm-controls">
          <div className="ui-segmented bm-hosp-seg" role="group" aria-label={t.hospLabel}>
            {HOSPITALS.map(k => (
              <button key={k} type="button" aria-pressed={hosp === k} onClick={() => pickHosp(k)} data-testid={`bm-hosp-${k}`}>
                {t.hosp[k].short}
              </button>
            ))}
          </div>
          <button type="button" className={`ui-btn ${water ? 'ui-btn--secondary' : 'ui-btn--primary'} bm-waterbtn`}
            aria-pressed={water} onClick={() => setWater(w => !w)} data-testid="bm-water">
            <Icon name={water ? 'stop' : 'drop'} size={18} /> {water ? t.waterOff : t.waterOn}
          </button>
        </div>
        <div className="bm-stage__art">
          <PlanArt hosp={hosp} sel={zone.id} onPick={pickFromArt} water={water} t={t} />
        </div>
        <p className="bm-status" role="status" data-testid="bm-status">{status}</p>
        <figcaption className="bm-stage__cap">
          <span className="ui-sr-only">{ht.art}. </span>
          <small>{t.schematic}</small>
          {reduced && <small data-testid="bm-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="bm-side">
        <div className="ui-card ui-card--sunken bm-hcard" data-testid="bm-hosp-card" data-hosp={hosp}>
          <h3 className="bm-hcard__h">{ht.name}</h3>
          <p className="bm-hcard__y"><span>{t.yearLabel}:</span> <span className="ui-num">{plan.year}</span></p>
          <p>{ht.text}</p>
          <BmSources items={srcList(HOSP_SRC[hosp])} title={t.sources} />
        </div>
        <h2 id="bm-parts-h" className="ui-title ui-title--sm">{t.partsTitle}</h2>
        <div className="bm-chips" role="group" aria-labelledby="bm-parts-h">
          {plan.zones.map((z, i) => (
            <button key={z.id} type="button" className="bm-chip" aria-pressed={zone.id === z.id} aria-controls="bm-panel"
              onClick={() => setSel(z.id)} data-testid="bm-chip" data-zone={z.id}>
              <span className="bm-chip__n" aria-hidden="true">{i + 1}</span> {t.zones[hosp][z.id].name}
            </button>
          ))}
        </div>
        <div id="bm-panel" ref={panelRef} className="ui-card bm-panel" data-testid="bm-panel" data-zone={zone.id} data-hosp={hosp}>
          <div aria-live="polite">
            <p className="bm-panel__step">{t.partOf(idx + 1, plan.zones.length)}</p>
            <h3 className="bm-panel__h">{zt.name}</h3>
            <p>{zt.text}</p>
            {zt.note && <p className="bm-panel__note">{zt.note}</p>}
          </div>
          <BmSources items={srcList(zone.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
