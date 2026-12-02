// ═══════════════════════════════════════════════════════
// /water-clock — interaktiv saat: kran, «Növbəti saat», tənzimləyici, klapan, sincin səsi.
// • Prerender = ilk render: çən dolu, kran bağlı, klapan var, 12 saatlıq gün. Azaldılmış hərəkət mount-dan sonra.
// • Kadrlar (useFrames) yalnız kran açıq, şəkil ekranda və vərəq görünəndə. Azaldılmış hərəkətdə kran bir
//   saatlıq addım edir (animasiyasız). Səs yalnız düymə ilə (WebAudio); eyni məlumat status mətnindədir.
// • Status (role=status) yalnız hadisələrdə dəyişir — hər kadrda elan yoxdur. Boş role=alert yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import WaterClockArt from './WaterClockArt'
import CraftSources from '../craft/CraftSources'
import { useFrames } from '../craft/useFrames'
import { useReduced } from '../../motion/reduced.js'
import { DAY_IDS, HOURS, START, WC_SRC, WHEEL_HOURS, advance, toNextHour } from './waterClockModel'

const SPEED = 20 // 1 saniyə = 20 dəqiqə
let actx = null
function ding() {
  try {
    const C = window.AudioContext || window.webkitAudioContext
    if (!actx && C) actx = new C()
    if (!actx) return
    if (actx.state === 'suspended') actx.resume()
    const t0 = actx.currentTime + 0.02
    for (const [f, a, len] of [[740, 0.12, 1.6], [2035, 0.05, 0.9], [3980, 0.02, 0.5]]) {
      const o = actx.createOscillator(), g = actx.createGain()
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(a, t0 + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len)
      o.connect(g)
      g.connect(actx.destination)
      o.start(t0)
      o.stop(t0 + len + 0.05)
    }
  } catch { /* səs alınmadı — saat yenə işləyir */ }
}

export default function WaterClockLab({ t }) {
  const reduced = useReduced('decor')
  const ref = useRef(null)
  const [st, setSt] = useState(START)
  const [open, setOpen] = useState(false)
  const [day, setDay] = useState('equal')
  const [valve, setValve] = useState(true)
  const [sound, setSound] = useState(false)
  const stRef = useRef(st)
  // Komponent gedəndə səs konteksti də bağlanır
  useEffect(() => () => { try { actx?.close() } catch { /* artıq bağlıdır */ } actx = null }, [])

  const opts = { day, valve }
  const apply = (next) => {
    const prev = stRef.current
    if (next === prev) return
    stRef.current = next
    setSt(next)
    if (next.log.length > prev.log.length && sound) ding()
    if (next.log.length >= HOURS) setOpen(false)
  }
  useFrames(ref, open && !reduced, (dt) => apply(advance(stRef.current, dt * SPEED, opts)))

  const n = st.log.length
  const done = n >= HOURS
  const running = open && !done && !reduced
  const onNext = () => { if (!done) apply(toNextHour(stRef.current, opts)) }
  const onTap = () => { if (reduced) onNext(); else if (!done) setOpen(v => !v) }
  const onRefill = () => { stRef.current = START; setSt(START); setOpen(false) }

  const strike = n ? (WHEEL_HOURS.includes(n) ? t.status.wheel(n) : t.status.strike(n)) : ''
  let status
  if (done) status = `${strike} ${t.status.empty}`
  else if (n) status = strike
  else if (running) status = t.status.run
  else status = st.d > 0 ? t.status.paused : t.status.ready

  return (
    <figure ref={ref} className="ui-card crf-stage" data-testid="wck-lab" data-hour={n} data-open={running ? 'yes' : 'no'} data-day={day} data-valve={valve ? 'on' : 'off'}>
      <div className="crf-controls">
        <div className="crf-seg">
          <button type="button" className="crf-opt crf-opt--main" aria-disabled={done || undefined} onClick={onTap} data-testid="wck-tap">
            <Icon name="drop" size={16} /> {reduced ? t.tapStep : running ? t.tapClose : t.tapOpen}
          </button>
          <button type="button" className="crf-opt" aria-disabled={done || undefined} onClick={onNext} data-testid="wck-next">{t.next}</button>
          <button type="button" className="crf-opt" onClick={onRefill} data-testid="wck-refill"><Icon name="refresh" size={16} /> {t.refill}</button>
          <button type="button" className="crf-opt" aria-pressed={sound} onClick={() => setSound(v => !v)} data-testid="wck-sound"><Icon name="volume" size={16} /> {t.sound}</button>
        </div>
        <div className="crf-group" role="group" aria-labelledby="wck-reg-l">
          <span id="wck-reg-l" className="crf-group__l">{t.regLabel}</span>
          <div className="crf-seg">
            {DAY_IDS.map(k => (
              <button key={k} type="button" className="crf-opt" aria-pressed={day === k} onClick={() => setDay(k)} data-testid="wck-day" data-day={k}>{t.regs[k]}</button>
            ))}
          </div>
        </div>
        <div className="crf-group" role="group" aria-labelledby="wck-valve-l">
          <span id="wck-valve-l" className="crf-group__l">{t.valveLabel}</span>
          <div className="crf-seg">
            <button type="button" className="crf-opt" aria-pressed={valve} onClick={() => setValve(v => !v)} data-testid="wck-valve">{t.valveBtn}</button>
          </div>
        </div>
      </div>
      <div className="crf-art"><WaterClockArt d={st.d} hour={n} open={running} day={day} valve={valve} /></div>
      <p className="crf-status" role="status" data-testid="wck-status">{status}</p>
      <p className="wck-valvetext" data-testid="wck-valvetext">{valve ? t.valveOn : t.valveOff}</p>
      <div>
        <h3 className="wck-logh" id="wck-log-h">{t.logTitle}</h3>
        <ol className="wck-log" aria-labelledby="wck-log-h" data-testid="wck-log">
          {Array.from({ length: HOURS }, (_, i) => (
            <li key={i}>{t.logRow(i + 1, st.log[i] ? Math.round(st.log[i].len) : '—')}{!st.log[i] && <span className="ui-sr-only"> ({t.logEmpty})</span>}</li>
          ))}
        </ol>
      </div>
      <CraftSources items={[WC_SRC.castle]} title={t.sources} />
      <figcaption className="crf-cap">
        <span className="ui-sr-only">{t.artLabel}. </span>
        <small>{t.schematic}</small>
        <small>{t.model}</small>
        {reduced && <small data-testid="wck-reduced">{t.reduced}</small>}
      </figcaption>
    </figure>
  )
}
