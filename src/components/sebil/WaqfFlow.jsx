// ═══════════════════════════════════════════════════════
// «Vəqf necə ödəyir» — addım-addım axın sxemi (/sebil).
// • Addımlar: vaqif → gəlir gətirən mülk → vəqfnamə → mütəvəlli → xərclər → yoldan keçən (sebilData.SB_WAQF).
// • Addım düymələri (aria-pressed) + «Əvvəlki/Növbəti» (aria-disabled — fokus düymədə qalır); panel aria-live ilə elan olunur.
// • Aktiv addıma «sikkə» əvvəlki addımdan enir (transform, bir dəfə; key ilə yenidən başlayır).
//   Azaldılmış hərəkətdə sikkə yoxdur (CSS). Prerender = ilk render: birinci addım.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import Icon from '../Icon'
import SbSources from './SbSources'
import { SB_WAQF, srcList } from './sebilData'

export default function WaqfFlow({ t }) {
  const [step, setStep] = useState(0)
  const n = SB_WAQF.length
  const cur = SB_WAQF[step]
  const ct = t.waqf[cur.id]
  return (
    <div className="sb-wf" data-testid="sb-waqf" data-step={cur.id}>
      <ol className="sb-wf__list" aria-label={t.waqfFlowLabel}>
        {SB_WAQF.map((w, i) => (
          <li key={w.id} className={`sb-wf__item${i < step ? ' is-done' : ''}${i === step ? ' is-on' : ''}`}>
            {i === step && i > 0 && <span key={step} className="sb-wf__coin" aria-hidden="true" />}
            <button type="button" className="sb-wf__btn" aria-pressed={i === step} aria-controls="sb-wf-panel"
              onClick={() => setStep(i)} data-testid="sb-waqf-step" data-step={w.id}>
              <span className="sb-wf__n" aria-hidden="true">{i + 1}</span>
              <span>{t.waqf[w.id].name}</span>
            </button>
          </li>
        ))}
      </ol>
      <div id="sb-wf-panel" className="ui-card sb-wf__panel" data-testid="sb-waqf-panel" data-step={cur.id}>
        <div aria-live="polite">
          <p className="sb-panel__step">{t.stepOf(step + 1, n)}</p>
          <h3 className="sb-panel__h">{ct.name}</h3>
          <p>{ct.text}</p>
        </div>
        <SbSources items={srcList(cur.src)} title={t.sources} />
        <div className="sb-wf__nav">
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setStep(s => Math.max(0, s - 1))}
            aria-disabled={step === 0} data-testid="sb-waqf-prev">
            <Icon name="chevronLeft" size={16} className="ui-flip-rtl" /> {t.prev}
          </button>
          <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => setStep(s => Math.min(n - 1, s + 1))}
            aria-disabled={step === n - 1} data-testid="sb-waqf-next">
            {t.next} <Icon name="chevron" size={16} className="ui-flip-rtl" />
          </button>
        </div>
      </div>
    </div>
  )
}
