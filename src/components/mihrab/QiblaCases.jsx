// ═══════════════════════════════════════════════════════
// /mihrab — «Fərqli istiqamətli məscidlər»: şəhər/ölkə düymələri → kompasda mənbədə qeyd olunan
// istiqamətlər (dərəcə və ya aralıq) və bugünkü böyük dairə qibləsi (saytın ortaq düsturu).
// Yalnız akademik mənbələrdəki rəqəmlər (mihrabData.MH_CASES). Prerender = ilk render: Qahirə.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import QiblaCompass from './QiblaCompass'
import MhSources from './MhSources'
import { modernQibla, roundDeg } from './mihrabGeom'
import { MH_CASES, srcList } from './mihrabData'

export default function QiblaCases({ t }) {
  const [id, setId] = useState(MH_CASES[0].id)
  const cs = MH_CASES.find(c => c.id === id)
  const ct = t.cases[id]
  const modern = modernQibla(cs.lat, cs.lng)
  const rays = cs.dirs.filter(d => d.deg != null).map(d => ({ id: d.id, deg: d.deg, kind: 'rec', label: `${d.deg}°` }))
  const sectors = cs.dirs.filter(d => d.range).map(d => ({ id: d.id, a0: d.range[0], a1: d.range[1], kind: d.id === 'modern' ? 'modern' : 'rec' }))
  return (
    <div className="mh-q" data-testid="mh-cases" data-case={id}>
      <figure className="ui-card mh-q__fig">
        <QiblaCompass testId="mh-case-compass" cardinal={t.cardinal}
          rays={[...rays, { id: 'modern', deg: modern, kind: 'modern' }]} sectors={sectors} />
        <figcaption className="mh-q__legend">
          <span className="ui-sr-only">{t.casesCompassLabel(ct.name)}. </span>
          <span className="mh-lg"><span className="mh-lg__sw mh-lg__sw--rec" aria-hidden="true" /> {t.recordedLabel}</span>
          <span className="mh-lg"><span className="mh-lg__sw mh-lg__sw--modern" aria-hidden="true" /> {t.modernLabel}</span>
        </figcaption>
      </figure>
      <div className="mh-q__side">
        <div className="mh-chips" role="group" aria-label={t.caseLabel}>
          {MH_CASES.map(c => (
            <button key={c.id} type="button" className="mh-chip" aria-pressed={id === c.id} aria-controls="mh-case-card"
              onClick={() => setId(c.id)} data-testid="mh-case" data-case={c.id}>{t.cases[c.id].name}</button>
          ))}
        </div>
        <div id="mh-case-card" className="ui-card mh-q__card" data-testid="mh-case-card" data-case={id}>
          <div aria-live="polite">
            <h3 className="mh-panel__h">{ct.name}</h3>
            <p>{ct.text}</p>
            <h4 className="mh-q__sub">{t.recordedLabel}</h4>
            <ul className="mh-dirs">
              {cs.dirs.map(d => (
                <li key={d.id} data-dir={d.id}>
                  <b>{d.range ? t.rangeDeg(d.range[0], d.range[1]) : t.deg(d.deg)}</b> — {ct.dirs[d.id]}
                </li>
              ))}
            </ul>
            <p className="mh-q__modern" data-testid="mh-case-modern">{t.modernCalc(roundDeg(modern))}</p>
          </div>
          <MhSources items={srcList(cs.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
