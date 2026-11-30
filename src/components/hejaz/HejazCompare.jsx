// ═══════════════════════════════════════════════════════
// /hejaz-railway — «Karvan və qatar»: eyni miqyaslı iki zolaq (karvan ~40 gün, qatar ~72 saat).
// • Prerender = ilk render: zolaqlar tam (statik müqayisə, JS-siz də oxunur), status «idle».
// • «Yola çıx»: hər iki zolaq sıfırdan böyüyür (requestAnimationFrame, --p dəyişəni birbaşa DOM-da);
//   qatar 3/40 nöqtəsində dayanır, karvan davam edir. Status yalnız üç dəfə dəyişir (yola düşdü, qatar çatdı, karvan çatdı).
// • Azaldılmış hərəkətdə: dərhal son vəziyyət və son status.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import HjSources from './HjSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { HJ_COMPARE, raceAt, TRAIN_SHARE, srcList } from './hejazData'

const RACE_MS = 6000

export default function HejazCompare({ t }) {
  const [phase, setPhase] = useState('idle')
  const cRef = useRef(null)
  const trRef = useRef(null)
  const dayRef = useRef(null)
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const paint = (r) => {
    if (cRef.current) cRef.current.style.setProperty('--p', r.caravan)
    if (trRef.current) trRef.current.style.setProperty('--p', r.train / TRAIN_SHARE)
    if (dayRef.current) dayRef.current.textContent = String(r.day)
  }

  const start = () => {
    cancelAnimationFrame(raf.current)
    if (reducedMotion()) { paint(raceAt(1)); setPhase('done'); return }
    setPhase('running')
    paint(raceAt(0))
    const t0 = performance.now()
    let trainIn = false
    const step = (now) => {
      const r = raceAt((now - t0) / RACE_MS)
      paint(r)
      if (r.trainIn && !trainIn) { trainIn = true; setPhase('trainIn') }
      if (!r.done) raf.current = requestAnimationFrame(step)
      else setPhase('done')
    }
    raf.current = requestAnimationFrame(step)
  }

  const statusText = { idle: t.compareIdle, running: t.compareRunning, trainIn: t.compareTrainIn, done: t.compareDone }[phase]


  return (
    <div className="ui-card hj-cmp" data-testid="hj-compare" data-phase={phase}>
      <div className="hj-cmp__rows">
        <div className="hj-cmp__row">
          <div className="hj-cmp__head"><span className="hj-cmp__name">{t.caravanLabel}</span> <span className="hj-cmp__val">{t.caravanValue}</span></div>
          <div className="hj-cmp__track" aria-hidden="true">
            <span ref={cRef} className="hj-cmp__bar hj-cmp__bar--caravan" style={{ '--p': 1 }} data-testid="hj-bar-caravan" />
          </div>
        </div>
        <div className="hj-cmp__row">
          <div className="hj-cmp__head"><span className="hj-cmp__name">{t.trainLabel}</span> <span className="hj-cmp__val">{t.trainValue}</span></div>
          <div className="hj-cmp__track" aria-hidden="true">
            <span className="hj-cmp__share" style={{ '--share': TRAIN_SHARE }}>
              <span ref={trRef} className="hj-cmp__bar hj-cmp__bar--train" style={{ '--p': 1 }} data-testid="hj-bar-train" />
            </span>
          </div>
        </div>
      </div>
      <div className="hj-cmp__controls">
        <button type="button" className="ui-btn ui-btn--primary hj-runbtn" onClick={start} data-testid="hj-race">
          <Icon name="play" size={18} /> {t.compareStart}
        </button>
        <span className="hj-cmp__day" aria-hidden="true">{t.dayLabel}: <b ref={dayRef} className="ui-num">{HJ_COMPARE.caravan.days}</b></span>
      </div>
      <p className="hj-status" role="status" data-testid="hj-race-status">{statusText}</p>
      <p className="hj-cmp__note">{t.compareNote}</p>
      <p className="hj-cmp__note">{t.fareText}</p>
      <HjSources items={srcList([...new Set([...HJ_COMPARE.caravan.src, ...HJ_COMPARE.train.src])])} title={t.sources} />
    </div>
  )
}
