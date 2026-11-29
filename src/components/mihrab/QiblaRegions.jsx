// ═══════════════════════════════════════════════════════
// /mihrab — «Ənənəvi istiqamət və bugünkü hesab»: bölgə düymələri (aria-pressed) → kompasda
// ənənəvi istiqamət (mənbədəki təsvirdən astronomik hesab) və nümunə şəhər üçün böyük dairə qibləsi
// (saytın ortaq düsturu — mihrabGeom.modernQibla). Prerender = ilk render: birinci bölgə (hesab
// deterministikdir — tarixdən və istifadəçidən asılı deyil).
// Öz qibləniz üçün /qibla, müvəqqitin aləti üçün /sine-quadrant keçidləri.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { isPlainClick } from '../PageLink'
import QiblaCompass from './QiblaCompass'
import MhSources from './MhSources'
import { folkBearing, modernQibla, angleGap, roundDeg } from './mihrabGeom'
import { MH_REGIONS, srcList } from './mihrabData'
import { pathFor } from '../../seo/routes'

export default function QiblaRegions({ t, lang }) {
  const navigate = useNavigate()
  const [id, setId] = useState(MH_REGIONS[0].id)
  const reg = MH_REGIONS.find(r => r.id === id)
  const rt = t.regions[id]
  const trad = folkBearing(reg.kind, reg.lat)
  const modern = modernQibla(reg.lat, reg.lng)
  const go = (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
  const qiblaHref = pathFor('qibla', lang)
  const sineHref = pathFor('sinequadrant', lang)
  return (
    <div className="mh-q" data-testid="mh-regions" data-region={id}>
      <figure className="ui-card mh-q__fig">
        <QiblaCompass testId="mh-region-compass" cardinal={t.cardinal}
          rays={[{ id: 'trad', deg: trad, kind: 'trad' }, { id: 'modern', deg: modern, kind: 'modern' }]} />
        <figcaption className="mh-q__legend">
          <span className="ui-sr-only">{t.compassLabel(rt.city)}. </span>
          <span className="mh-lg"><span className="mh-lg__sw mh-lg__sw--trad" aria-hidden="true" /> {t.tradLabel}</span>
          <span className="mh-lg"><span className="mh-lg__sw mh-lg__sw--modern" aria-hidden="true" /> {t.modernLabel}</span>
        </figcaption>
      </figure>
      <div className="mh-q__side">
        <div className="mh-chips" role="group" aria-label={t.regionLabel}>
          {MH_REGIONS.map(r => (
            <button key={r.id} type="button" className="mh-chip" aria-pressed={id === r.id} aria-controls="mh-region-card"
              onClick={() => setId(r.id)} data-testid="mh-region" data-region={r.id}>{t.regions[r.id].name}</button>
          ))}
        </div>
        <div id="mh-region-card" className="ui-card mh-q__card" data-testid="mh-region-card" data-region={id}>
          <div aria-live="polite">
            <h3 className="mh-panel__h">{rt.name}</h3>
            <p className="mh-q__city">{t.cityOf(rt.city)}</p>
            <dl className="mh-dl">
              <div><dt>{t.tradLabel}</dt><dd data-testid="mh-trad">{t.deg(roundDeg(trad))} — {t.kinds[reg.kind]}</dd></div>
              <div><dt>{t.modernLabel}</dt><dd data-testid="mh-modern">{t.deg(roundDeg(modern))}</dd></div>
              <div><dt>{t.gapLabel}</dt><dd data-testid="mh-gap">{t.deg(Math.round(angleGap(trad, modern)))}</dd></div>
            </dl>
          </div>
          <MhSources items={srcList(reg.src)} title={t.sources} />
        </div>
        <p className="mh-note">{t.approxNote}</p>
        <p className="mh-links">
          <a href={qiblaHref} onClick={go(qiblaHref)} className="mh-link" data-testid="mh-qibla-link"><Icon name="qibla" size={16} /> {t.qiblaLink}</a>
          <a href={sineHref} onClick={go(sineHref)} className="mh-link" data-testid="mh-sine-link"><Icon name="sinequadrant" size={16} /> {t.sineLink}</a>
        </p>
      </div>
    </div>
  )
}
