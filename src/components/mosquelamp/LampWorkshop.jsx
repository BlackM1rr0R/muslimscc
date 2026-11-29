// ═══════════════════════════════════════════════════════
// /mosque-lamp — emalatxana: addımlar (üfürmək → qızıl → mina → bişirmək → yandırmaq), «Lampanı yandır»,
// medalyondakı nişanın seçimi, izah paneli (mənbə ilə).
// • Prerender = ilk render: birinci addım (şüşə), birinci nişan (salfet). Azaldılmış hərəkət mount-dan sonra
//   yoxlanır (yalnız qeyd mətni üçün; şəklin statik olmasını CSS özü təmin edir).
// • Status (role=status) addımın vəziyyətini elan edir; boş role=alert yoxdur.
// • Əvvəlki/Növbəti — aria-disabled (fokus düymədə qalır). Panel şəklin altındadır — şəkil yerindən oynamır.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import Icon from '../Icon'
import LampArt from './LampArt'
import { KhSources } from '../kiswa/KhAyahs'
import { reducedMotion } from '../kiswa/useArtPlay'
import { clampStep, STEP_COUNT } from './lampGeom'
import { jumpToLamp, lampCardId } from './jump'
import { ML_STEPS, ML_STEP_IDS, ML_BLAZONS, mlSrcList } from '../../data/mosquelamp'

const LAST = STEP_COUNT - 1

export default function LampWorkshop({ t }) {
  const [step, setStep] = useState(0)
  const [lit, setLit] = useState(false)
  const [blazon, setBlazon] = useState(ML_BLAZONS[0].id)
  const [reduced, setReduced] = useState(false)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  const id = ML_STEP_IDS[step]
  const st = t.steps[id]
  const bz = ML_BLAZONS.find(b => b.id === blazon)
  // Son addıma keçəndə lampa yanır, ondan çıxanda söndürülür; «Söndür» son addımda hazır lampanı saxlayır
  const go = (i) => { const k = clampStep(i); setStep(k); setLit(k === LAST) }

  return (
    <div className="ml-explore">
      <figure className="ui-card ml-stage" data-testid="ml-art" data-step={id} data-lit={lit ? 'on' : 'off'} data-blazon={blazon}>
        <div className="ml-controls">
          <button type="button" className={`ui-btn ${lit ? 'ui-btn--secondary' : 'ui-btn--primary'} ml-lightbtn`}
            aria-pressed={lit} onClick={() => (lit ? setLit(false) : go(LAST))} data-testid="ml-light">
            <Icon name={lit ? 'moon' : 'sparkle'} size={18} /> {lit ? t.lightOff : t.lightOn}
          </button>
        </div>
        <div className="ml-stage__art">
          <LampArt step={step} lit={lit} blazon={blazon} />
        </div>
        <p className="ml-status" role="status" data-testid="ml-status">{step === LAST && !lit ? t.statusOut : t.status[id]}</p>
        <div className="ml-blazon">
          <p className="ml-blazon__label" id="ml-blazon-l">{t.blazonLabel}</p>
          <div className="ui-segmented ml-blazon-seg" role="group" aria-labelledby="ml-blazon-l">
            {ML_BLAZONS.map(b => (
              <button key={b.id} type="button" aria-pressed={blazon === b.id} onClick={() => setBlazon(b.id)}
                data-testid="ml-blazon" data-blazon={b.id}>{t.blazons[b.id].name}</button>
            ))}
          </div>
          <div className="ml-blazon__about" data-testid="ml-blazon-about" aria-live="polite">
            <p>{t.blazons[blazon].text}</p>
            <p className="ml-blazon__lamp">
              <a href={`#${lampCardId(bz.lamp)}`} className="ml-link" onClick={jumpToLamp(bz.lamp)} data-testid="ml-blazon-lamp">{t.blazonFrom(t.lamps[bz.lamp].name)}</a>
            </p>
          </div>
          <KhSources items={mlSrcList(bz.src)} title={t.sources} />
        </div>
        <figcaption className="ml-stage__cap">
          <span className="ui-sr-only">{t.artLabel}. </span>
          <small>{t.schematic}</small>
          <small>{t.blazonNote}</small>
          {reduced && <small data-testid="ml-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="ml-side">
        <h2 id="ml-steps-h" className="ui-title ui-title--sm">{t.stepsTitle}</h2>
        <ol className="ml-steps" aria-labelledby="ml-steps-h">
          {ML_STEPS.map((s, i) => (
            <li key={s.id} className={`ml-steps__item${i < step ? ' is-done' : ''}${i === step ? ' is-on' : ''}`}>
              <button type="button" className="ml-step" aria-pressed={i === step} aria-controls="ml-panel"
                onClick={() => go(i)} data-testid="ml-step" data-step={s.id}>
                <span className="ml-step__n" aria-hidden="true">{i + 1}</span> {t.steps[s.id].name}
              </button>
            </li>
          ))}
        </ol>
        <div id="ml-panel" className="ui-card ml-panel" data-testid="ml-panel" data-step={id}>
          <div aria-live="polite">
            <p className="ml-panel__step">{t.stepOf(step + 1, STEP_COUNT)}</p>
            <h3 className="ml-panel__h">{st.name}</h3>
            <p>{st.text}</p>
            {st.note && <p className="ml-panel__note">{st.note}</p>}
          </div>
          <KhSources items={mlSrcList(ML_STEPS[step].src)} title={t.sources} />
          <div className="ml-nav">
            <button type="button" className="ui-btn ui-btn--ghost" aria-disabled={step === 0}
              onClick={() => { if (step > 0) go(step - 1) }} data-testid="ml-prev">
              <Icon name="chevronLeft" size={16} className="ui-flip-rtl" /> {t.prev}
            </button>
            <button type="button" className="ui-btn ui-btn--primary" aria-disabled={step === LAST}
              onClick={() => { if (step < LAST) go(step + 1) }} data-testid="ml-next">
              {t.next} <Icon name="chevron" size={16} className="ui-flip-rtl" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
