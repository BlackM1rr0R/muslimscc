// ═══════════════════════════════════════════════════════
// SpatialAdhan — saytın azanı qulaqlıqda, sxematik məscid planında (/spatial-adhan)
//
// • Səs: public/audio/azan.mp3 (utils/adhanBuffer — /dome-acoustics və /adhan-reach ilə ortaq) → PannerNode (HRTF) → çıxış.
//   Dinləyici (0,0,0)-dadır və −z-ə baxır; mənbənin NİSBİ yeri dəyişir (./spatialModel.js). Güc heç vaxt 1-dən çox deyil.
// • Yalnız düymə ilə başlayır; başlayanda saytın qalan səsləri dayanır, başqa səs başlayanda bu dayanır (utils/otherAudio).
//   Vərəq gizlənəndə / bağlananda dayanır, səhifədən çıxanda kontekst bağlanır.
// • Yer: sürükləmə, ox düymələri (plan fokusda) və 4 düymə. Dinləyici yalnız nöqtə + ox işarəsidir.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import { loadAdhan } from '../../utils/adhanBuffer'
import { pauseOtherAudio, onOtherAudio } from '../../utils/otherAudio'
import useSettled from '../../hooks/useSettled'
import { PLAN, HALL, COURT, MINARET, PANNER, START, MOVE_IDS, move, distanceTo, directionOf, placeOf, relSource, pointToPlan } from './spatialModel'

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
const MOVE_ICON = { up: 'arrowUp', down: 'arrowDown', left: 'chevronLeft', right: 'chevron' }

function setPanner(g, p, now) {
  const s = relSource(p)
  const { panner, ctx } = g
  if (!panner.positionX) { panner.setPosition(s.x, s.y, s.z); return } // köhnə Safari
  for (const [k, v] of [['positionX', s.x], ['positionY', s.y], ['positionZ', s.z]]) {
    if (now) panner[k].value = v
    else panner[k].setTargetAtTime(v, ctx.currentTime, 0.06)
  }
}

export default function SpatialAdhan({ t }) {
  const [pos, setPos] = useState(START)
  const [state, setState] = useState('idle') // idle | loading | playing | stopped | error | unsupported
  const graph = useRef(null) // { ctx, panner, src }
  const playId = useRef(0)
  const svgRef = useRef(null)
  const drag = useRef(null)
  const posRef = useRef(pos)
  posRef.current = pos

  const stop = useCallback((next = 'stopped') => {
    playId.current++
    const g = graph.current
    if (g?.src) {
      try { g.src.onended = null; g.src.stop() } catch { /* artıq dayanıb */ }
      try { g.src.disconnect() } catch { /* */ }
      g.src = null
    }
    setState((s) => (next === 'stopped' && s !== 'playing' && s !== 'loading' ? s : next))
  }, [])

  const play = async () => {
    if (state === 'loading') return
    if (state === 'playing') { stop(); return }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) { setState('unsupported'); return }
    const id = ++playId.current
    pauseOtherAudio(graph)
    setState('loading')
    try {
      if (!graph.current) {
        const ctx = new AC()
        const panner = ctx.createPanner()
        Object.assign(panner, PANNER)
        // Mono mənbə: stereo yazı olsa da istiqamət dəqiq qalır
        panner.channelCount = 1
        panner.channelCountMode = 'explicit'
        panner.connect(ctx.destination)
        graph.current = { ctx, panner, src: null }
      }
      const g = graph.current
      if (g.ctx.state === 'suspended') await g.ctx.resume()
      const buf = await loadAdhan(g.ctx)
      if (id !== playId.current) return
      setPanner(g, posRef.current, true)
      const src = g.ctx.createBufferSource()
      src.buffer = buf
      src.connect(g.panner)
      src.onended = () => { if (graph.current?.src === src) stop('stopped') }
      g.src = src
      src.start()
      setState('playing')
    } catch {
      if (id === playId.current) setState('error')
    }
  }

  useEffect(() => { if (graph.current) setPanner(graph.current, pos, false) }, [pos])

  // Başqa səs başladı / vərəq gizləndi / bağlandı → dayan; səhifədən çıxanda kontekst bağlanır
  useEffect(() => {
    const halt = () => stop('stopped')
    const onVis = () => { if (document.visibilityState === 'hidden') halt() }
    const off = onOtherAudio(graph, halt)
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pagehide', halt)
    return () => {
      off()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pagehide', halt)
      stop('idle')
      const g = graph.current
      graph.current = null
      try { g?.ctx?.close() } catch { /* */ }
    }
  }, [stop])

  const go = (dir) => setPos((p) => move(p, dir))
  const onKey = (e) => {
    const dir = KEYS[e.key]
    if (!dir || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    go(dir)
  }
  // Sürükləmə yalnız dinləyicinin özündən başlayır — planın qalan yerində səhifə sürüşə bilir
  const onDown = (e) => {
    if (e.button && e.button !== 0) return
    drag.current = e.pointerId
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* köhnə brauzer */ }
  }
  const onMove = (e) => {
    if (drag.current !== e.pointerId || !svgRef.current) return
    setPos(pointToPlan(e.clientX, e.clientY, svgRef.current.getBoundingClientRect()))
  }
  const onUp = (e) => { if (drag.current === e.pointerId) drag.current = null }

  const playing = state === 'playing'
  const place = placeOf(pos)
  const dir = directionOf(pos)
  // Sürükləmədə məsafə hər metrdə dəyişir — canlı bölgə yalnız dinləyici dayananda yenilənir
  const readout = useSettled(t.readout(t.places[place], t.dirs[dir], Math.round(distanceTo(pos))))
  const status = state === 'loading' ? t.loading : playing ? t.playing : state === 'stopped' ? t.stopped
    : state === 'error' ? t.err : state === 'unsupported' ? t.noAudio : ''

  return (
    <div className="ui-card sad" data-testid="spatial-adhan" data-state={state} data-place={place} data-dir={dir}>
      <div className="sad__grid">
        <figure className="sad__fig">
          <div className="sad__plan" role="group" tabIndex={0} aria-label={t.planLabel} aria-describedby="sad-readout" onKeyDown={onKey} data-testid="sad-plan">
            <svg ref={svgRef} viewBox={`0 0 ${PLAN.w} ${PLAN.h}`} className="sad__svg" aria-hidden="true" dir="ltr">
              <rect width={PLAN.w} height={PLAN.h} rx="1.5" className="sad__ground" />
              <rect x={COURT.x} y={COURT.y} width={COURT.w} height={COURT.h} className="sad__court" />
              <rect x={COURT.x + 3} y={COURT.y + 3} width={COURT.w - 6} height={COURT.h - 6} className="sad__court-in" />
              <rect x={HALL.x} y={HALL.y} width={HALL.w} height={HALL.h} className="sad__hall" />
              <circle cx={HALL.x + HALL.w / 2} cy={HALL.y + HALL.h / 2} r="7" className="sad__dome" />
              {[0, 1, 2, 3].map((i) => <line key={i} x1={HALL.x + 4 + i * 6.67} x2={HALL.x + 4 + i * 6.67} y1={HALL.y + HALL.h - 0.5} y2={HALL.y + HALL.h + 0.5} className="sad__door" />)}
              <path d={`M${HALL.x} ${HALL.y}H${HALL.x + HALL.w}`} className="sad__qibla" />
              <path d={`M${HALL.x + HALL.w / 2 - 1.6} ${HALL.y}a1.6 1.8 0 0 1 3.2 0z`} className="sad__mihrab" />
              <rect x={MINARET.x - MINARET.half} y={MINARET.y - MINARET.half} width={MINARET.half * 2} height={MINARET.half * 2} className="sad__minaret" />
              <circle cx={MINARET.x} cy={MINARET.y} r="1" className="sad__src" />
              <line x1={MINARET.x} y1={MINARET.y} x2={pos.x} y2={pos.y} className="sad__ray" />
              <text x={HALL.x + HALL.w / 2} y={HALL.y - 2.4} textAnchor="middle" className="sad__l">{t.qibla}</text>
              <text x={HALL.x + HALL.w / 2} y={HALL.y + HALL.h - 2} textAnchor="middle" className="sad__l">{t.hall}</text>
              <text x={COURT.x + COURT.w / 2} y={COURT.y + COURT.h - 1} textAnchor="middle" className="sad__l">{t.court}</text>
              <text x={MINARET.x} y={MINARET.y - 3} textAnchor="middle" className="sad__l">{t.minaret}</text>
              <g transform={`translate(${pos.x.toFixed(2)} ${pos.y.toFixed(2)})`} className="sad__lis" data-testid="sad-listener"
                onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
                <circle r="4" className="sad__lis-hit" />
                <circle r="1.6" className="sad__lis-dot" />
                <path d="M0 -3.4L1.3 -1.4H-1.3z" className="sad__lis-nose" />
              </g>
            </svg>
          </div>
          <figcaption className="sad__legend">
            <span><i className="sad__lg sad__lg--src" />{t.legendSrc}</span>
            <span><i className="sad__lg sad__lg--lis" />{t.legendLis}</span>
          </figcaption>
        </figure>

        <div className="sad__panel">
          <p id="sad-readout" className="sad__readout" role="status" aria-live="polite" data-testid="sad-readout">{readout}</p>
          <div className="sad__pad" role="group" aria-label={t.moveLabel} dir="ltr">
            {MOVE_IDS.map((d) => (
              <button key={d} type="button" className={`ui-btn ui-btn--secondary sad__mv sad__mv--${d}`} aria-label={t.move[d]} title={t.move[d]}
                onClick={() => go(d)} data-testid={`sad-${d}`}><Icon name={MOVE_ICON[d]} size={20} /></button>
            ))}
            <button type="button" className="ui-btn ui-btn--ghost sad__mv sad__mv--reset" aria-label={t.reset} title={t.reset}
              onClick={() => setPos(START)} data-testid="sad-reset"><Icon name="refresh" size={18} /></button>
          </div>
          <button type="button" className={`ui-btn ${playing ? 'ui-btn--secondary' : 'ui-btn--primary'} sad__play`}
            onClick={play} aria-disabled={state === 'loading' || undefined} data-testid="sad-play">
            <Icon name={playing ? 'stop' : 'play'} size={18} /> {playing ? t.stop : t.play}
          </button>
          <p className="sad__status" role="status" aria-live="polite" data-testid="sad-status">{status}</p>
          <p className="sad__note"><Icon name="info" size={16} /> {t.adhanNote}</p>
        </div>
      </div>
    </div>
  )
}
