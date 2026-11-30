// ═══════════════════════════════════════════════════════
// /dome-of-the-rock — «Planı qurun»: addım düymələri (aria-pressed), «Əvvəlki / Növbəti / Yenidən»
// (aria-disabled — fokus düymədə qalır), «Konstruksiya xətləri» açarı, izah paneli (aria-live),
// plan + kəsik yan-yana, yazı addımında ayələr.
// • Prerender = ilk render: 1-ci addım (qaya), xətlər açıq. Azaldılmış hərəkət mount-dan sonra yoxlanır
//   (yalnız qeyd üçün; keçidləri CSS söndürür).
// • Status (role=status) addımı elan edir; boş role=alert yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import Icon from '../Icon'
import { DrPlan, DrSection, fmtM } from './DrArt'
import DrSources from './DrSources'
import { DrAyahRange } from './DrAyahs'
import { reducedMotion } from '../kiswa/useArtPlay'
import { DR_STEPS, srcList } from './drData'
import { CRESWELL, construction } from './drGeom'

const N = DR_STEPS.length
const C = construction()

export default function DrBuilder({ t, lang, tr, err }) {
  const [step, setStep] = useState(0)
  const [lines, setLines] = useState(true)
  const [reduced, setReduced] = useState(false)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  const cur = DR_STEPS[step]
  const ct = t.steps[cur.id]
  const status = `${t.stepOf(step + 1, N)} — ${ct.name}`
  const m = (n) => `${fmtM(n, lang)} ${t.unit}`

  return (
    <div className="dr-build">
      <figure className="ui-card dr-stage" data-testid="dr-art" data-step={cur.id} data-lines={lines ? 'on' : 'off'}>
        <div className="dr-stage__art">
          <DrPlan step={step} lines={lines} lang={lang} unit={t.unit} label={t.planLabel} north={t.north} />
        </div>
        <div className="dr-stage__sec">
          <p className="dr-stage__lbl" aria-hidden="true">{t.secTitle}</p>
          <DrSection step={step} lang={lang} unit={t.unit} label={t.secLabel} />
        </div>
        <div className="dr-tools">
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm dr-toggle" aria-pressed={lines}
            onClick={() => setLines(v => !v)} data-testid="dr-lines">
            <Icon name="ruler" size={16} /> {t.linesBtn}
          </button>
        </div>
        <p className="dr-status" role="status" data-testid="dr-status">{status}</p>
        <figcaption className="dr-stage__cap">
          <small>{t.schematic}</small>
          {reduced && <small data-testid="dr-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="dr-side">
        <h2 id="dr-build-h" className="ui-title ui-title--sm">{t.buildTitle}</h2>
        <ol className="dr-steps" aria-label={t.stepsLabel}>
          {DR_STEPS.map((s, i) => (
            <li key={s.id} className={`dr-steps__item${i < step ? ' is-done' : ''}${i === step ? ' is-on' : ''}`}>
              <button type="button" className="dr-step" aria-pressed={i === step} aria-controls="dr-panel"
                onClick={() => setStep(i)} data-testid="dr-step" data-step={s.id}>
                <span className="dr-step__n" aria-hidden="true">{i + 1}</span> <span>{t.steps[s.id].name}</span>
              </button>
            </li>
          ))}
        </ol>
        <div id="dr-panel" className="ui-card dr-panel" data-testid="dr-panel" data-step={cur.id}>
          <div aria-live="polite">
            <p className="dr-panel__step">{t.stepOf(step + 1, N)}</p>
            <h3 className="dr-panel__h">{ct.name}</h3>
            <p>{ct.text}</p>
            {ct.note && <p className="dr-panel__note">{ct.note}</p>}
          </div>
          <DrSources items={srcList(cur.src)} title={t.sources} />
          <div className="dr-nav">
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" aria-disabled={step === 0}
              onClick={() => setStep(s => Math.max(0, s - 1))} data-testid="dr-prev">
              <Icon name="chevronLeft" size={16} className="ui-flip-rtl" /> {t.prev}
            </button>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setStep(0)} aria-disabled={step === 0} data-testid="dr-restart">
              <Icon name="refresh" size={16} /> {t.restart}
            </button>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" aria-disabled={step === N - 1}
              onClick={() => setStep(s => Math.min(N - 1, s + 1))} data-testid="dr-next">
              {t.next} <Icon name="chevron" size={16} className="ui-flip-rtl" />
            </button>
          </div>
        </div>

        <div className="ui-card ui-card--sunken dr-ratio" data-testid="dr-ratio">
          <h3 className="dr-panel__h">{t.ratioTitle}</h3>
          <p>{t.ratioText}</p>
          <table className="dr-table">
            <caption className="ui-sr-only">{t.ratioTitle}</caption>
            <thead><tr><th scope="col">{t.colPart}</th><th scope="col">{t.colCalc}</th><th scope="col">{t.colMeasured}</th></tr></thead>
            <tbody>
              <tr><th scope="row">{t.rowR}</th><td className="ui-num">—</td><td className="ui-num">{m(CRESWELL.R)}</td></tr>
              <tr><th scope="row">{t.rowAB}</th><td className="ui-num">{m(C.ab)}</td><td className="ui-num">{m(CRESWELL.AB)}</td></tr>
              <tr><th scope="row">{t.rowDE}</th><td className="ui-num">{m(C.de)}</td><td className="ui-num">{m(CRESWELL.DE)}</td></tr>
            </tbody>
          </table>
          <p className="dr-note">{t.ratioNote}</p>
          <DrSources items={srcList(['creswell'])} title={t.sources} />
        </div>
      </div>

      {cur.refs && (
        <section className="dr-ayahs" aria-labelledby="dr-ayah-h" data-testid="dr-ayahs">
          <h3 id="dr-ayah-h" className="dr-sub">{t.ayahTitle}</h3>
          <p className="dr-note">{t.ayahNote}</p>
          {cur.refs.map(r => <DrAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} />)}
        </section>
      )}
    </div>
  )
}
