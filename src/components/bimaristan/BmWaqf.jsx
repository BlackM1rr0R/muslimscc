// ═══════════════════════════════════════════════════════
// «Vəqf xəstəxananı necə saxlayırdı» — addım-addım axın (/bimaristan).
// • Addımlar: banisi → gəlir gətirən mülk → vəqfnamə → idarəçi → xərclər → xəstə (bimaristanData.BM_WAQF).
// • Addım düymələri (aria-pressed) + «Əvvəlki/Növbəti» (aria-disabled — fokus düymədə qalır); panel aria-live ilə elan olunur.
// • Aktiv addıma «sikkə» əvvəlki addımdan enir (transform, bir dəfə; key ilə yenidən başlayır). Azaldılmış hərəkətdə yoxdur (CSS).
//   Prerender = ilk render: birinci addım.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import Icon from '../Icon'
import BmSources from './BmSources'
import { BM_WAQF, srcList } from './bimaristanData'

export default function BmWaqf({ t }) {
  const [step, setStep] = useState(0)
  const n = BM_WAQF.length
  const cur = BM_WAQF[step]
  const ct = t.waqf[cur.id]
  return (
    <div className="bm-wf" data-testid="bm-waqf" data-step={cur.id}>
      <ol className="bm-wf__list" aria-label={t.waqfFlowLabel}>
        {BM_WAQF.map((w, i) => (
          <li key={w.id} className={`bm-wf__item${i < step ? ' is-done' : ''}${i === step ? ' is-on' : ''}`}>
            {i === step && i > 0 && <span key={step} className="bm-wf__coin" aria-hidden="true" />}
            <button type="button" className="bm-wf__btn" aria-pressed={i === step} aria-controls="bm-wf-panel"
              onClick={() => setStep(i)} data-testid="bm-waqf-step" data-step={w.id}>
              <span className="bm-wf__n" aria-hidden="true">{i + 1}</span>
              <span>{t.waqf[w.id].name}</span>
            </button>
          </li>
        ))}
      </ol>
      <div id="bm-wf-panel" className="ui-card bm-wf__panel" data-testid="bm-waqf-panel" data-step={cur.id}>
        <div aria-live="polite">
          <p className="bm-panel__step">{t.stepOf(step + 1, n)}</p>
          <h3 className="bm-panel__h">{ct.name}</h3>
          <p>{ct.text}</p>
          {ct.note && <p className="bm-panel__note">{ct.note}</p>}
        </div>
        <BmSources items={srcList(cur.src)} title={t.sources} />
        <div className="bm-wf__nav">
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setStep(s => Math.max(0, s - 1))}
            aria-disabled={step === 0} data-testid="bm-waqf-prev">
            <Icon name="chevronLeft" size={16} className="ui-flip-rtl" /> {t.prev}
          </button>
          <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => setStep(s => Math.min(n - 1, s + 1))}
            aria-disabled={step === n - 1} data-testid="bm-waqf-next">
            {t.next} <Icon name="chevron" size={16} className="ui-flip-rtl" />
          </button>
        </div>
      </div>
    </div>
  )
}
