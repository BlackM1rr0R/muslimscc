// ═══════════════════════════════════════════════════════
// /caravanserai — Konya → Aksaray yolu: SXEMATİK xəritə (xarici plitə yoxdur, hamısı SVG) + addım-addım səyahət.
// • Dayanacaqlar: caravanData.CV_STOPS (mənbə koordinatları → project()); məsafə — legs() (düz xətt, km).
// • «Karvan» — mücərrəd fənər nişanı (canlı varlıq yoxdur). Yerdəyişmə YALNIZ transform (CSS transition);
//   azaldılmış hərəkətdə keçid yoxdur — nişan dərhal yeni yerdədir.
// • İdarə: «Yola çıx / Növbəti / Yenidən başla», «Əvvəlki» (aria-disabled — fokus düymədə qalır),
//   dayanacaq düymələri (aria-pressed). Kart aria-live ilə elan olunur.
// • Prerender = ilk render: 0-cı addım (Konya, yola çıxış). Azaldılmış hərəkət mount-dan sonra yoxlanır (yalnız qeyd üçün).
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import Icon from '../Icon'
import CvSources from './CvSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { CV_STOPS, MAP, project, legs, kmToPx, clampStep, srcList } from './caravanData'

const PTS = CV_STOPS.map(s => project(s.lat, s.lon))
const LEGS = legs()
const LAST = CV_STOPS.length - 1
const SCALE_PX = kmToPx(20)
// Ad yazısının nöqtəyə görə yeri [dx, dy, anchor] — fənərlə və xətlə üst-üstə düşməsin
const LABEL_POS = { konya: [0, 26, 'middle'], zazadin: [12, 18, 'start'], obruk: [0, 26, 'middle'], sultanhan: [0, -16, 'middle'], aksaray: [0, 26, 'middle'] }
const shortName = (name) => name.split(' (')[0]

export default function CaravanRoute({ t }) {
  const [step, setStep] = useState(0)
  const [reduced, setReduced] = useState(false)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  const go = (i) => setStep(clampStep(i))
  const stop = CV_STOPS[step]
  const st = t.stops[stop.id]
  const leg = LEGS[step]
  const [mx, my] = PTS[step]
  const mainLabel = step === 0 ? t.start : step === LAST ? t.restart : t.next
  const mainIcon = step === LAST ? 'refresh' : 'arrow'

  return (
    <div className="cv-route" data-testid="cv-route" data-step={stop.id}>
      <figure className="ui-card cv-route__fig">
        <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} className="cv-map" aria-hidden="true" focusable="false" direction="ltr">
          <rect width={MAP.w} height={MAP.h} className="cv-steppe" />
          {[60, 120, 180].map(y => <path key={`h${y}`} d={`M0 ${y} H${MAP.w}`} className="cv-grid" />)}
          {[80, 160, 240, 320, 400].map(x => <path key={`v${x}`} d={`M${x} 0 V${MAP.h}`} className="cv-grid" />)}
          {/* Yol: bütün xətt (qırıq) və keçilən hissə (bərk) */}
          <polyline points={PTS.map(p => p.join(',')).join(' ')} className="cv-road" />
          {PTS.slice(1).map((p, i) => (
            <path key={i} d={`M${PTS[i][0]} ${PTS[i][1]} L${p[0]} ${p[1]}`} className={`cv-road-done${i < step ? ' is-on' : ''}`} data-leg={i + 1} />
          ))}
          {CV_STOPS.map((s, i) => {
            const [x, y] = PTS[i]
            return (
              <g key={s.id} className={`cv-stop cv-stop--${s.kind}${i === step ? ' is-on' : ''}${i < step ? ' is-done' : ''}`} data-stop={s.id} onClick={() => go(i)}>
                <circle cx={x} cy={y} r="16" className="cv-hit" />
                {s.kind === 'city'
                  ? <rect x={x - 6.5} y={y - 6.5} width="13" height="13" rx="2" className="cv-stop__dot" />
                  : <circle cx={x} cy={y} r="6.5" className="cv-stop__dot" />}
                <text x={x + LABEL_POS[s.id][0]} y={y + LABEL_POS[s.id][1]} textAnchor={LABEL_POS[s.id][2]} className="cv-stop__label">{shortName(t.stops[s.id].name)}</text>
              </g>
            )
          })}
          {/* Fənər — mücərrəd karvan nişanı; yalnız transform ilə hərəkət edir */}
          <g className="cv-lantern" style={{ transform: `translate(${mx}px, ${my - 20}px)` }} data-testid="cv-lantern">
            <circle r="9" className="cv-lantern__glow" />
            <path d="M-3 -9 H3 M0 -11 V-9" className="cv-lantern__top" />
            <path d="M-4.5 -7 H4.5 L3.5 6 H-3.5 Z" className="cv-lantern__body" />
            <path d="M0 -3.5 C1.8 -1.5 1.8 1.5 0 3 C-1.8 1.5 -1.8 -1.5 0 -3.5 Z" className="cv-lantern__flame" />
            <path d="M-2.5 8 H2.5" className="cv-lantern__top" />
          </g>
          {/* Şimal oxu və miqyas */}
          <g className="cv-north" transform="translate(452 26)">
            <path d="M0 -14 L5 4 L0 0 L-5 4 Z" />
            <text y="16" textAnchor="middle">{t.north}</text>
          </g>
          <g className="cv-scale" transform={`translate(${MAP.w - 16 - SCALE_PX} ${MAP.h - 14})`}>
            <path d={`M0 -4 V0 H${SCALE_PX} V-4`} />
            <text x={SCALE_PX / 2} y="-7" textAnchor="middle">{t.scale}</text>
          </g>
        </svg>
        <figcaption className="cv-route__cap">
          <span className="ui-sr-only">{t.mapLabel}. </span>
          <small>{t.straight}</small>
          <small>{t.model}</small>
          {reduced && <small data-testid="cv-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="cv-route__side">
        <div className="cv-route__nav">
          <button type="button" className="ui-btn ui-btn--ghost cv-btn" onClick={() => go(step - 1)}
            aria-disabled={step === 0} data-testid="cv-prev">
            <Icon name="chevronLeft" size={16} className="ui-flip-rtl" /> {t.prev}
          </button>
          <button type="button" className="ui-btn ui-btn--primary cv-btn" onClick={() => go(step === LAST ? 0 : step + 1)} data-testid="cv-next">
            {mainLabel} <Icon name={mainIcon} size={16} className={step === LAST ? '' : 'ui-flip-rtl'} />
          </button>
        </div>
        <ol className="cv-stops" aria-label={t.stopsLabel}>
          {CV_STOPS.map((s, i) => (
            <li key={s.id}>
              <button type="button" className="cv-chip" aria-pressed={i === step} aria-controls="cv-stop-card"
                onClick={() => go(i)} data-testid="cv-stop" data-stop={s.id}>
                <span className="cv-chip__n" aria-hidden="true">{i}</span>
                <span>{shortName(t.stops[s.id].name)}</span>
              </button>
            </li>
          ))}
        </ol>
        <div id="cv-stop-card" className="ui-card cv-panel" data-testid="cv-stop-card" data-stop={stop.id}>
          <div aria-live="polite">
            <p className="cv-day" data-testid="cv-day">{t.day(step)}</p>
            <h3 className="cv-panel__h">{st.name}</h3>
            <p className="cv-km ui-num" data-testid="cv-km">
              {t.kmFrom(leg.total)}{step > 0 && <> · {t.legKm(leg.leg)}</>}
            </p>
            <dl className="cv-dl">
              <div><dt>{t.typeLabel}</dt><dd>{stop.kind === 'city' ? t.city : t.han}</dd></div>
              {stop.kind === 'han' && <div><dt>{t.yearLabel}</dt><dd className="ui-num">{stop.years || t.noDate}</dd></div>}
              {stop.kind === 'han' && st.founder !== '—' && <div><dt>{t.founderLabel}</dt><dd>{st.founder}</dd></div>}
            </dl>
            <p>{st.text}</p>
          </div>
          <CvSources items={srcList(stop.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
