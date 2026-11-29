// ═══════════════════════════════════════════════════════
// /charbagh — interaktiv plan: «Suyu aç», elementlər (ağaclar, fəvvarələr, köşk), lək düymələri, nümunələr
// və nümunənin izah paneli (mənbə ilə).
// • Prerender = ilk render: klassik nümunə, su bağlı, nümunənin ilkin elementləri. Azaldılmış hərəkət
//   mount-dan sonra yoxlanır (yalnız qeyd mətni üçün; şəklin statik olmasını CSS özü təmin edir).
// • Nümunə dəyişəndə elementlər həmin nümunənin ilkin vəziyyətinə qayıdır, su açıqdırsa açıq qalır.
// • Status (role=status) suyun vəziyyətini elan edir; boş role=alert yoxdur.
// • Sürüşmə yoxdur: nümunə düymələri şəklin YUXARISINDADIR və onların üstündə heç nə dəyişmir; dəyişən
//   hissələr (lək düymələri, status, panel) şəklin altındadır.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import Icon from '../Icon'
import GardenPlan from './GardenPlan'
import CbSources from './CbSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { CB_PRESETS, srcList } from './charbaghData'
import { initialState, toggleBed } from './charbaghGeom'

const ORDER = CB_PRESETS.map(p => p.id)

export default function GardenBuilder({ t }) {
  const [preset, setPreset] = useState(ORDER[0])
  const [st, setSt] = useState(() => initialState(ORDER[0]))
  const [flow, setFlow] = useState(false)
  const [reduced, setReduced] = useState(false)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  const info = CB_PRESETS.find(p => p.id === preset)
  const pt = t.presets[preset]

  const pick = (id) => { setPreset(id); setSt(initialState(id)) }
  const flip = (k) => setSt(s => ({ ...s, [k]: !s[k] }))
  const bed = (i) => setSt(s => ({ ...s, beds: toggleBed(s.beds, i) }))
  const status = flow ? pt.flow : t.statusOff

  return (
    <div className="cb-explore">
      <figure className="ui-card cb-stage" data-testid="cb-art" data-flow={flow ? 'on' : 'off'} data-preset={preset}>
        <div className="cb-controls">
          <button type="button" className={`ui-btn ${flow ? 'ui-btn--secondary' : 'ui-btn--primary'} cb-flowbtn`}
            aria-pressed={flow} onClick={() => setFlow(f => !f)} data-testid="cb-flow">
            <Icon name={flow ? 'stop' : 'drop'} size={18} /> {flow ? t.flowOff : t.flowOn}
          </button>
          <div className="cb-toggles" role="group" aria-label={t.elementsLabel}>
            {['trees', 'jets', 'pavilion'].map(k => (
              <button key={k} type="button" className="cb-toggle" aria-pressed={st[k]} onClick={() => flip(k)} data-testid={`cb-el-${k}`}>
                <span className="cb-toggle__box" aria-hidden="true"><Icon name="check" size={14} /></span> {t[k]}
              </button>
            ))}
          </div>
        </div>
        <p className="cb-label" id="cb-presets-l">{t.presetsTitle}</p>
        <div className="cb-chips" role="group" aria-labelledby="cb-presets-l">
          {CB_PRESETS.map((p, i) => (
            <button key={p.id} type="button" className="cb-chip" aria-pressed={preset === p.id} aria-controls="cb-panel"
              onClick={() => pick(p.id)} data-testid="cb-preset" data-preset={p.id}>
              <span className="cb-chip__n" aria-hidden="true">{i + 1}</span> {t.presets[p.id].short}
            </button>
          ))}
        </div>
        <div className="cb-stage__art">
          <GardenPlan preset={preset} flow={flow} trees={st.trees} jets={st.jets} pavilion={st.pavilion} beds={st.beds} onBed={bed} />
        </div>
        <div className="cb-beds" role="group" aria-label={t.bedsLabel}>
          {st.beds.map((on, i) => (
            <button key={`${preset}-${i}`} type="button" className="cb-chip cb-chip--bed" aria-pressed={on} onClick={() => bed(i)} data-testid="cb-bed" data-bed={i}>
              <span className="cb-chip__n" aria-hidden="true">{i + 1}</span> {t.bed(i + 1)}
            </button>
          ))}
        </div>
        <p className="cb-status" role="status" data-testid="cb-status">{status}</p>
        <figcaption className="cb-stage__cap">
          <span className="ui-sr-only">{t.artLabel}. </span>
          <small>{t.schematic}</small>
          {reduced && <small data-testid="cb-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="cb-side">
        <div id="cb-panel" className="ui-card cb-panel" data-testid="cb-panel" data-preset={preset}>
          <div aria-live="polite">
            <p className="cb-panel__step">{t.presetOf(ORDER.indexOf(preset) + 1, ORDER.length)} · {pt.place}</p>
            <h3 className="cb-panel__h">{pt.name}</h3>
            <p>{pt.text}</p>
            {pt.note && <p className="cb-panel__note">{pt.note}</p>}
          </div>
          <CbSources items={srcList(info.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
