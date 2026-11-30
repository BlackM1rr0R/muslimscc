// ═══════════════════════════════════════════════════════
// /hejaz-railway — interaktiv xəritə: tikinti ili düymələri, «Qatarı yola sal», stansiya düymələri və izah paneli.
// • Prerender = ilk render: 1908 (bütün xətt), qatar Dəməşqdə, birinci stansiya seçilib. Azaldılmış hərəkət
//   yalnız düymə basılanda yoxlanır (mount-dan sonra) — hidrasiya fərqi yoxdur.
// • Qatar requestAnimationFrame ilə hərəkət edir; transform birbaşa DOM-a yazılır, React yalnız stansiya
//   dəyişəndə yenidən çəkir (status). Səhifədən çıxanda kadr ləğv olunur.
// • Status (role=status) həmişə mətnlidir; boş role=alert yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import HejazMap from './HejazMap'
import HjSources from './HjSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { HJ_STATIONS, HJ_ORDER, HJ_YEARS, builtIndex, pointAt, stationIndexAt, srcList } from './hejazData'

const RUN_MS = 9000
const LAST = HJ_ORDER.length - 1

export default function HejazExplore({ t }) {
  const [year, setYear] = useState(1908)
  const [sel, setSel] = useState(HJ_ORDER[0])
  const [running, setRunning] = useState(false)
  const [trainP, setTrainP] = useState(0)
  const [passed, setPassed] = useState(-1)
  const [status, setStatus] = useState('idle')
  const [reduced, setReduced] = useState(false)
  const trainRef = useRef(null)
  const raf = useRef(0)
  const panelRef = useRef(null)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const st = HJ_STATIONS.find(s => s.id === sel)
  const stt = t.stations[sel]
  const bi = builtIndex(year)

  const stop = () => {
    cancelAnimationFrame(raf.current)
    setRunning(false)
  }

  const finish = () => {
    setTrainP(1); setPassed(LAST); setRunning(false); setStatus('done')
    if (trainRef.current) { const p = pointAt(1); trainRef.current.setAttribute('transform', `translate(${p.x} ${p.y})`) }
  }

  const run = () => {
    if (running) { stop(); return }
    const needLine = year !== 1908
    if (needLine) setYear(1908)
    if (reducedMotion()) { setReduced(true); finish(); return }
    setRunning(true); setPassed(0); setStatus(needLine ? 'needLine' : 'at:0')
    const t0 = performance.now()
    let last = 0
    const step = (now) => {
      const p = Math.min(1, (now - t0) / RUN_MS)
      const pt = pointAt(p)
      if (trainRef.current) trainRef.current.setAttribute('transform', `translate(${pt.x} ${pt.y})`)
      const k = stationIndexAt(p)
      if (k !== last) { last = k; setPassed(k); setStatus(`at:${k}`) }
      if (p < 1) raf.current = requestAnimationFrame(step)
      else finish()
    }
    raf.current = requestAnimationFrame(step)
  }

  const pickYear = (y) => {
    stop()
    setYear(y)
    setTrainP(0); setPassed(-1); setStatus('idle')
    if (trainRef.current) { const p = pointAt(0); trainRef.current.setAttribute('transform', `translate(${p.x} ${p.y})`) }
  }

  // Şəkildə toxunma: stansiyanı seç; telefonda panel şəklin altındadır — görünmürsə ona sürüşdür
  const pickFromMap = (id) => {
    setSel(id)
    const el = panelRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }

  const statusText = status === 'done' ? t.trainDone
    : status === 'needLine' ? t.trainNeedsLine
      : status.startsWith('at:') ? t.trainAt(t.stations[HJ_ORDER[+status.slice(3)]].name)
        : t.trainIdle

  return (
    <div className="hj-explore">
      <figure className="ui-card hj-stage" data-testid="hj-art" data-year={year} data-running={running ? 'yes' : 'no'}>
        <div className="hj-years" role="group" aria-labelledby="hj-years-l">
          <span id="hj-years-l" className="hj-years__l">{t.yearsLabel}</span>
          <div className="hj-years__row">
            {HJ_YEARS.map(y => (
              <button key={y.year} type="button" className="hj-year ui-num" aria-pressed={year === y.year}
                onClick={() => pickYear(y.year)} data-testid="hj-year" data-year={y.year}>{y.year}</button>
            ))}
          </div>
        </div>
        <p className="hj-yeartext" aria-live="polite" data-testid="hj-yeartext">{t.years[year]}</p>
        <div className="hj-stage__art">
          <HejazMap year={year} sel={sel} onPick={pickFromMap} trainRef={trainRef} trainP={trainP} passed={passed} t={t} />
        </div>
        <div className="hj-controls">
          <button type="button" className={`ui-btn ${running ? 'ui-btn--secondary' : 'ui-btn--primary'} hj-runbtn`}
            aria-pressed={running} onClick={run} data-testid="hj-run">
            <Icon name={running ? 'stop' : 'play'} size={18} /> {running ? t.stop : t.run}
          </button>
          <p className="hj-status" role="status" data-testid="hj-status">{statusText}</p>
        </div>
        <ul className="hj-legend" aria-label={t.mapTitle}>
          <li><span className="hj-key hj-key--built" aria-hidden="true" />{t.legend.built}</li>
          <li><span className="hj-key hj-key--future" aria-hidden="true" />{t.legend.future}</li>
          <li><span className="hj-key hj-key--branch" aria-hidden="true" />{t.legend.branch}</li>
          <li><span className="hj-key hj-key--planned" aria-hidden="true" />{t.legend.planned}</li>
        </ul>
        <figcaption className="hj-stage__cap">
          <span className="ui-sr-only">{t.mapLabel}. </span>
          <small>{t.schematic}</small>
          {reduced && <small data-testid="hj-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="hj-side">
        <h2 id="hj-st-h" className="ui-title ui-title--sm">{t.stationsTitle}</h2>
        <div className="hj-chips" role="group" aria-labelledby="hj-st-h">
          {HJ_STATIONS.map((s, i) => (
            <button key={s.id} type="button" className={`hj-chip${i > bi ? ' is-future' : ''}`} aria-pressed={sel === s.id} aria-controls="hj-panel"
              onClick={() => setSel(s.id)} data-testid="hj-chip" data-station={s.id}>
              <span className="hj-chip__n" aria-hidden="true">{i + 1}</span> {t.stations[s.id].name}
            </button>
          ))}
        </div>
        <div id="hj-panel" ref={panelRef} className="ui-card hj-panel" data-testid="hj-panel" data-station={sel}>
          <div aria-live="polite">
            <p className="hj-panel__step">{t.stationOf(HJ_ORDER.indexOf(sel) + 1, HJ_ORDER.length)}</p>
            <h3 className="hj-panel__h">{stt.name}</h3>
            <dl className="hj-dl">
              <div><dt>{t.yearLabel}</dt><dd className="ui-num">{st.year || t.noYear}</dd></div>
              {st.km != null && st.km > 0 && <div><dt>{t.kmLabel}</dt><dd className="ui-num">{t.km(st.km)}</dd></div>}
            </dl>
            <p>{stt.text}</p>
            {stt.note && <p className="hj-panel__note">{stt.note}</p>}
          </div>
          <HjSources items={srcList(st.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
