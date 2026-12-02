// ═══════════════════════════════════════════════════════
// /mostar-bridge — tağı daş-daş qurmaq: 15 daş düyməsi, qəlib, geri al, yenidən başla, növbəti addım.
// • Prerender = ilk render: qəlib yerindədir, daş yoxdur. localStorage yoxdur, xal və müqayisə yoxdur.
// • Klaviatura: hər şey adi düymələrdir; qoyulmuş daşın düyməsi də yerində qalır (fokus itmir).
// • Status (role=status) hər addımı cümlə ilə deyir; boş role=alert yoxdur.
// • Azaldılmış hərəkətdə daşlar düşmə animasiyası olmadan yox olur — nəticə həmin cümlədədir.
// ═══════════════════════════════════════════════════════
import { useRef, useState } from 'react'
import Icon from '../Icon'
import MostarArt from './MostarArt'
import CraftSources from '../craft/CraftSources'
import { useReduced } from '../../motion/reduced.js'
import { IDS, MB_SRC, START, changed, nextStep, place, standing, toggleCentering } from './mostarModel'

const LEFT = IDS.slice(0, 7)
const RIGHT = IDS.slice(8).reverse()

export default function MostarBuilder({ t }) {
  const reduced = useReduced('decor')
  const [s, setS] = useState(START)
  const [hist, setHist] = useState([])
  const [hint, setHint] = useState(null)
  const [forces, setForces] = useState(true)
  const sRef = useRef(s)

  const apply = (next) => {
    const prev = sRef.current
    if (next === prev) return
    if (changed(prev, next)) setHist(h => [...h.slice(-59), prev])
    sRef.current = next
    setS(next)
    setHint(null)
  }
  const pick = (id) => apply(place(sRef.current, id))
  const undo = () => {
    if (!hist.length) return
    const prev = hist[hist.length - 1]
    setHist(hist.slice(0, -1))
    const next = { ...prev, fallen: [], id: null, event: 'undone', seq: sRef.current.seq + 1 }
    sRef.current = next
    setS(next)
    setHint(null)
  }
  const restart = () => { sRef.current = START; setS(START); setHist([]); setHint(null) }
  const showNext = () => setHint(nextStep(sRef.current))

  const done = standing(s)
  const stoneName = (id) => (id === 'K' ? t.keystone : id[0] === 'L' ? t.leftStone(id.slice(1)) : t.rightStone(id.slice(1)))
  let status = t.event[s.event]
  if (s.id && s.event !== 'keystone' && s.event !== 'keyEarly') status = `${stoneName(s.id)}: ${status}`
  if (hint === 'centering') status = s.centering ? t.hintRemove : t.hintBack
  else if (hint) status = t.hintStone(stoneName(hint))

  const btn = (id) => (
    <li key={id}>
      <button type="button" className={`crf-opt mbr-stone${hint === id ? ' is-hint' : ''}`} aria-pressed={s.stones.includes(id)} aria-label={stoneName(id)} onClick={() => pick(id)} data-testid="mbr-stone" data-id={id}>
        {id === 'K' ? t.keystone : id.slice(1)}
      </button>
    </li>
  )

  return (
    <figure className="ui-card crf-stage" data-testid="mbr-builder" data-count={s.stones.length} data-centering={s.centering ? 'on' : 'off'} data-standing={done ? 'yes' : 'no'} data-event={s.event}>
      <div className="crf-art"><MostarArt s={s} hint={hint} forces={forces} onPick={pick} /></div>
      <p className="crf-status" role="status" data-testid="mbr-status">{status}</p>
      <div className="crf-controls">
        <div className="crf-group" role="group" aria-labelledby="mbr-l-l">
          <span id="mbr-l-l" className="crf-group__l">{t.leftBank}</span>
          <ol className="mbr-stones">{LEFT.map(btn)}</ol>
        </div>
        <div className="crf-group" role="group" aria-labelledby="mbr-r-l">
          <span id="mbr-r-l" className="crf-group__l">{t.rightBank}</span>
          <ol className="mbr-stones">{RIGHT.map(btn)}</ol>
        </div>
        <div className="crf-group" role="group" aria-labelledby="mbr-k-l">
          <span id="mbr-k-l" className="crf-group__l">{t.middle}</span>
          <ul className="mbr-stones">{btn('K')}</ul>
        </div>
      </div>
      <div className="crf-seg">
        <button type="button" className={`crf-opt crf-opt--main${hint === 'centering' ? ' is-hint' : ''}`} aria-disabled={done || undefined} onClick={() => { if (!done) apply(toggleCentering(sRef.current)) }} data-testid="mbr-centering-btn">
          {s.centering || done ? t.removeCentering : t.backCentering}
        </button>
        <button type="button" className="crf-opt" aria-disabled={done || undefined} onClick={() => { if (!done) showNext() }} data-testid="mbr-hint"><Icon name="bulb" size={16} /> {t.next}</button>
        <button type="button" className="crf-opt" aria-disabled={!hist.length || undefined} onClick={undo} data-testid="mbr-undo">{t.undo}</button>
        <button type="button" className="crf-opt" onClick={restart} data-testid="mbr-restart"><Icon name="refresh" size={16} /> {t.restart}</button>
        <button type="button" className="crf-opt" aria-pressed={forces} onClick={() => setForces(v => !v)} data-testid="mbr-forces-btn">{t.forcesBtn}</button>
      </div>
      <p className="mbr-forcetext">{t.forcesText}</p>
      <CraftSources items={[MB_SRC.centring, MB_SRC.keystone, MB_SRC.voussoir]} title={t.sources} />
      <figcaption className="crf-cap">
        <span className="ui-sr-only">{t.artLabel}. </span>
        <small>{t.schematic}</small>
        {reduced && <small data-testid="mbr-reduced">{t.reduced}</small>}
      </figcaption>
    </figure>
  )
}
