// ═══════════════════════════════════════════════════════
// /mihrab — «Mehrabı qurun»: üslub seçimi, addım düymələri (aria-pressed), «Əvvəlki / Növbəti»
// (aria-disabled — fokus düymədə qalır), izah paneli (aria-live), yazı addımında ayələr.
// • Prerender = ilk render: «erkən» üslub, 1-ci addım (yalnız qiblə divarı). Azaldılmış hərəkət
//   mount-dan sonra yoxlanır (yalnız qeyd üçün; şəklin statikliyini CSS təmin edir).
// • Status (role=status) addımı və üslubu elan edir; boş role=alert yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import Icon from '../Icon'
import MihrabArt, { MihrabPlan } from './MihrabArt'
import MhSources from './MhSources'
import { MhAyahRange } from './MhAyahs'
import { reducedMotion } from '../kiswa/useArtPlay'
import { MH_STEPS, MH_STYLES, srcList } from './mihrabData'

const N = MH_STEPS.length

export default function MihrabBuilder({ t, lang, tr, err }) {
  const [styleId, setStyleId] = useState(MH_STYLES[0].id)
  const [step, setStep] = useState(0)
  const [reduced, setReduced] = useState(false)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  const style = MH_STYLES.find(s => s.id === styleId)
  const cur = MH_STEPS[step]
  const ct = t.steps[cur.id]
  const st = t.styles[styleId]
  const noCrest = cur.id === 'crest' && !style.crest
  const status = `${t.stepOf(step + 1, N)} — ${ct.name} · ${st.name}`

  return (
    <div className="mh-build">
      <figure className="ui-card mh-stage" data-testid="mh-art" data-style={styleId} data-step={cur.id}>
        <div className="ui-segmented mh-style-seg" role="group" aria-label={t.styleLabel}>
          {MH_STYLES.map(s => (
            <button key={s.id} type="button" aria-pressed={styleId === s.id} onClick={() => setStyleId(s.id)}
              data-testid="mh-style" data-style={s.id}>{t.styles[s.id].name}</button>
          ))}
        </div>
        <div className="mh-stage__art">
          <MihrabArt style={style} step={step} />
        </div>
        <div className="mh-stage__plan">
          <MihrabPlan shape={style.plan} />
          <p className="mh-stage__planlbl"><span className="ui-sr-only">{t.planLabel}. </span>{t.planOf(t.planShapes[style.plan])}</p>
        </div>
        <p className="mh-status" role="status" data-testid="mh-status">{status}</p>
        <figcaption className="mh-stage__cap">
          <span className="ui-sr-only">{t.artLabel}. </span>
          <small>{t.schematic} {t.planCap}</small>
          {reduced && <small data-testid="mh-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="mh-side">
        <h2 id="mh-build-h" className="ui-title ui-title--sm">{t.buildTitle}</h2>
        <ol className="mh-steps" aria-label={t.stepsLabel}>
          {MH_STEPS.map((s, i) => (
            <li key={s.id} className={`mh-steps__item${i < step ? ' is-done' : ''}${i === step ? ' is-on' : ''}`}>
              <button type="button" className="mh-step" aria-pressed={i === step} aria-controls="mh-panel"
                onClick={() => setStep(i)} data-testid="mh-step" data-step={s.id}>
                <span className="mh-step__n" aria-hidden="true">{i + 1}</span> <span>{t.steps[s.id].name}</span>
              </button>
            </li>
          ))}
        </ol>
        <div id="mh-panel" className="ui-card mh-panel" data-testid="mh-panel" data-step={cur.id}>
          <div aria-live="polite">
            <p className="mh-panel__step">{t.stepOf(step + 1, N)}</p>
            <h3 className="mh-panel__h">{ct.name}</h3>
            <p>{ct.text}</p>
            {ct.note && <p className="mh-panel__note">{ct.note}</p>}
            {noCrest && <p className="mh-panel__note" data-testid="mh-nocrest">{t.noCrest}</p>}
          </div>
          <MhSources items={srcList(cur.src)} title={t.sources} />
          <div className="mh-nav">
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" aria-disabled={step === 0}
              onClick={() => setStep(s => Math.max(0, s - 1))} data-testid="mh-prev">
              <Icon name="chevronLeft" size={16} className="ui-flip-rtl" /> {t.prev}
            </button>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setStep(0)} aria-disabled={step === 0} data-testid="mh-restart">
              <Icon name="refresh" size={16} /> {t.restart}
            </button>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" aria-disabled={step === N - 1}
              onClick={() => setStep(s => Math.min(N - 1, s + 1))} data-testid="mh-next">
              {t.next} <Icon name="chevron" size={16} className="ui-flip-rtl" />
            </button>
          </div>
        </div>

        <div className="ui-card ui-card--sunken mh-stylecard" data-testid="mh-stylecard" data-style={styleId}>
          <h3 className="mh-panel__h">{st.name}</h3>
          <p>{st.text}</p>
          <MhSources items={srcList(style.src)} title={t.sources} />
        </div>
      </div>

      {cur.refs && (
        <section className="mh-ayahs" aria-labelledby="mh-ayah-h" data-testid="mh-ayahs">
          <h3 id="mh-ayah-h" className="mh-sub">{t.ayahTitle}</h3>
          {cur.refs.map(r => <MhAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} />)}
        </section>
      )}
    </div>
  )
}
