// ═══════════════════════════════════════════════════════
// /badgir — interaktiv kəsik: külək (soldan / sağdan / küləksiz), vaxt (gündüz / gecə), kəhriz düyməsi.
// • Prerender = ilk render: külək soldan, gündüz, kəhriz bağlı. Azaldılmış hərəkət mount-dan sonra yoxlanır
//   (yalnız qeyd mətni üçün; şəklin statik olmasını CSS özü təmin edir).
// • Status (role=status) havanın yolunu cümlə ilə deyir — həmişə mətnlidir; boş role=alert yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import Icon from '../Icon'
import PageLink from '../PageLink'
import BadgirArt from './BadgirArt'
import BgSources from './BgSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { WINDS, TIMES, FLOW_KEY_SRC, flowFor, srcList } from './badgirData'

export default function BadgirExplore({ t, setPage }) {
  const [wind, setWind] = useState('left')
  const [time, setTime] = useState('day')
  const [qanat, setQanat] = useState(false)
  const [reduced, setReduced] = useState(false)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  const f = flowFor({ wind, time, qanat })
  const status = t.flow[f.key] + (time === 'night' ? ` ${t.nightExtra}` : '')

  return (
    <div className="bg-explore">
      <figure className="ui-card bg-stage" data-testid="bg-art" data-wind={wind} data-time={time} data-qanat={qanat ? 'on' : 'off'}>
        <div className="bg-controls">
          <div className="bg-group" role="group" aria-labelledby="bg-wind-l">
            <span id="bg-wind-l" className="bg-group__l"><Icon name="wind" size={16} /> {t.windLabel}</span>
            <div className="bg-seg">
              {WINDS.map(w => (
                <button key={w} type="button" className="bg-opt" aria-pressed={wind === w} onClick={() => setWind(w)} data-testid="bg-wind-opt" data-wind={w}>{t.winds[w]}</button>
              ))}
            </div>
          </div>
          <div className="bg-group" role="group" aria-labelledby="bg-time-l">
            <span id="bg-time-l" className="bg-group__l"><Icon name={time === 'night' ? 'moon' : 'sun'} size={16} /> {t.timeLabel}</span>
            <div className="bg-seg">
              {TIMES.map(x => (
                <button key={x} type="button" className="bg-opt" aria-pressed={time === x} onClick={() => setTime(x)} data-testid="bg-time-opt" data-time={x}>{t.times[x]}</button>
              ))}
            </div>
          </div>
          <div className="bg-group" role="group" aria-labelledby="bg-qanat-l">
            <span id="bg-qanat-l" className="bg-group__l">{t.qanatLabel}</span>
            <div className="bg-seg">
              <button type="button" className="bg-opt bg-opt--toggle" aria-pressed={qanat} onClick={() => setQanat(v => !v)} data-testid="bg-qanat-btn">
                <span className="bg-switch" aria-hidden="true" /> {t.qanatBtn}
              </button>
            </div>
          </div>
        </div>
        <div className="bg-stage__art">
          <BadgirArt wind={wind} time={time} qanat={qanat} t={t} />
        </div>
        <p className="bg-status" role="status" data-testid="bg-status">{status}</p>
        <BgSources items={srcList(FLOW_KEY_SRC[f.key])} title={t.sources} />
        <figcaption className="bg-stage__cap">
          <span className="ui-sr-only">{t.artLabel}. </span>
          <small>{t.schematic}</small>
          <small>{t.qanatMore} <PageLink to="charbagh" setPage={setPage} className="bg-inlink" data-testid="bg-charbagh-link">{t.qanatLink}</PageLink></small>
          {reduced && <small data-testid="bg-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>
    </div>
  )
}
