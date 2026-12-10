// ═══════════════════════════════════════════════════════
// /round-city-baghdad — addım-addım yığılan şəhər. Növbəti / əvvəlki, addım siyahısı; döndərmə: sürüşdürmə, düymə, ← / →,
// hündürlük: ↑ / ↓. Prerender = ilk render: birinci addım (yerdə plan), SVG.
// ═══════════════════════════════════════════════════════
import { useCallback, useState } from 'react'
import useCurrentInView from '../space3d/useCurrentInView'
import Icon from '../Icon'
import Stage3D from '../space3d/Stage3D'
import S3Sources from '../space3d/S3Sources'
import RcFallback from './RcFallback'
import { RC_GATES, RC_LAST, RC_STEPS, srcList } from './rcData'

const load = () => import('./rcScene')

export default function RoundCityExplore({ t }) {
  const [step, setStep] = useState(0)
  const [yaw, setYaw] = useState(0)
  const [tilt, setTilt] = useState(42)
  const turn = useCallback((d) => setYaw(a => a + d), [])
  const stepsRef = useCurrentInView(step)
  const st = RC_STEPS[step], x = t.steps[st.id]
  const go = (n) => setStep(Math.min(RC_LAST, Math.max(0, n)))
  const lift = (d) => setTilt(v => Math.min(80, Math.max(16, v + d)))
  const onKey = (e) => {
    const k = { ArrowLeft: () => turn(-15), ArrowRight: () => turn(15), ArrowUp: () => lift(8), ArrowDown: () => lift(-8) }[e.key]
    if (k) { e.preventDefault(); k() }
  }
  return (
    <figure className="ui-card s3-panel" data-testid="rc-explore" data-step={st.id} data-yaw={Math.round(yaw)}>
      <div className="s3-focus" tabIndex={0} role="group" aria-label={t.stageLabel} onKeyDown={onKey} data-testid="rc-keys">
        <Stage3D load={load} params={{ step, yaw, tilt, onYaw: turn }} className="s3-stage--rc" testId="rc-stage">
          <RcFallback step={step} yaw={yaw} label={`${t.artLabel}: ${x.name}`} gates={t.gates} />
        </Stage3D>
      </div>
      <div className="s3-btns">
        {/* aria-disabled, disabled yox: sonda klaviatura fokusu <body>-yə düşməsin (go() onsuz da sərhəddə qalır) */}
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm s3-nav" onClick={() => go(step - 1)} aria-disabled={step === 0 || undefined} data-testid="rc-prev"><Icon name="chevronLeft" className="ui-btn__icon ui-flip-rtl" />{t.prev}</button>
        <button type="button" className="ui-btn ui-btn--primary ui-btn--sm s3-nav" onClick={() => go(step + 1)} aria-disabled={step === RC_LAST || undefined} data-testid="rc-next">{t.next}<Icon name="chevron" className="ui-btn__icon ui-flip-rtl" /></button>
        <span className="s3-pair" dir="ltr">
          <button type="button" className="s3-btn" onClick={() => turn(-30)} aria-label={t.left} data-testid="rc-left"><Icon name="chevronLeft" size={18} /></button>
          <button type="button" className="s3-btn" onClick={() => turn(30)} aria-label={t.right} data-testid="rc-right"><Icon name="chevron" size={18} /></button>
        </span>
        <button type="button" className="s3-btn s3-btn--text" aria-pressed={tilt > 70} onClick={() => setTilt(v => (v > 70 ? 42 : 80))} data-testid="rc-top">{t.top}</button>
      </div>
      <ol className="s3-steps" ref={stepsRef}>
        {RC_STEPS.map((s, k) => <li key={s.id}><button type="button" className="s3-chip" aria-current={k === step ? 'step' : undefined} onClick={() => go(k)} data-testid="rc-step" data-step={s.id}>{t.steps[s.id].name}</button></li>)}
      </ol>
      <div className="s3-panel__text" aria-live="polite" data-testid="rc-text">
        <h3 className="s3-panel__h">{x.name}</h3>
        <p>{x.text}</p>
        <S3Sources items={srcList(st.src)} title={t.sources} />
      </div>
      {step >= 3 && (
        <ul className="rc-gates" data-testid="rc-gates" aria-label={t.gatesTitle}>
          {RC_GATES.map(g => <li key={g.id} className="rc-gatecard"><strong>{t.gates[g.id].name}</strong><span>{t.gates[g.id].text}</span><S3Sources items={srcList(g.src)} title={t.sources} /></li>)}
        </ul>
      )}
      <figcaption><small>{t.schematic}</small></figcaption>
    </figure>
  )
}
