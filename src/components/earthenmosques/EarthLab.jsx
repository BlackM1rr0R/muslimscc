// ═══════════════════════════════════════════════════════
// /earthen-mosques — «divarı qurun», «bir il», «gecə-gündüz»: rejim və addım düymələri, izah kartı (aria-live).
// • Prerender = ilk render: «divarı qurun», son addım (tam divar). Hərəkət effekti yoxdur.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import Icon from '../Icon'
import HrSources from '../heritage/HrSources'
import EarthWall from './EarthWall'
import { EM_MODES, EM_STEPS, srcList } from './earthData'

export default function EarthLab({ t }) {
  const [mode, setMode] = useState('build')
  const [step, setStep] = useState(EM_STEPS.length - 1)
  const items = EM_MODES[mode]
  const it = items[step]
  const x = t.steps[mode][it.id]
  const pickMode = (m) => { setMode(m); setStep(0) }
  return (
    <div className="hrt-grid" data-testid="emq-lab" data-mode={mode} data-step={it.id}>
      <figure className="ui-card hrt-stage">
        <div className="hrt-group" role="group" aria-labelledby="emq-mode-l">
          <span id="emq-mode-l" className="hrt-group__l">{t.modeLabel}</span>
          <div className="hrt-chips">
            {Object.keys(EM_MODES).map(m => (
              <button key={m} type="button" className="hrt-chip" aria-pressed={mode === m} onClick={() => pickMode(m)} data-testid="emq-mode" data-mode={m}>{t.modes[m]}</button>
            ))}
          </div>
        </div>
        <div className="hrt-stage__art"><EarthWall mode={mode} step={step} t={t} /></div>
        <figcaption className="hrt-cap"><span className="ui-sr-only">{t.wallLabel}. </span>{t.schematic}</figcaption>
      </figure>
      <div className="hrt-side">
        <div className="hrt-chips" role="group" aria-label={t.modes[mode]}>
          {items.map((s, i) => (
            <button key={s.id} type="button" className="hrt-chip" aria-pressed={step === i} onClick={() => setStep(i)} data-testid="emq-step" data-step={s.id}>
              <span className="hrt-chip__n" aria-hidden="true">{i + 1}</span> {t.steps[mode][s.id].name}
            </button>
          ))}
        </div>
        <div className="ui-card hrt-panel" data-testid="emq-panel">
          <div aria-live="polite">
            <h3>{x.name}</h3>
            <p>{x.text}</p>
          </div>
          <div className="emq-nav">
            <button type="button" className="ui-btn ui-btn--secondary" disabled={step === 0} onClick={() => setStep(step - 1)} data-testid="emq-prev">{t.prev}</button>
            <button type="button" className="ui-btn ui-btn--primary" disabled={step === items.length - 1} onClick={() => setStep(step + 1)} data-testid="emq-next">{t.next} <Icon name="arrow" size={16} className="ui-flip-rtl" /></button>
          </div>
          <HrSources items={srcList(it.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
