// ═══════════════════════════════════════════════════════
// AdhanReach — «Azanın səsi şəhərdə» (/adhan-reach): minarə, binalar, külək, küy → azanın çatdığı məsafə
//
// • Model: ./reachModel.js (təmiz funksiyalar, unit testli). Şəkil: ./cityGeometry.js.
// • Səs: public/audio/azan.mp3 (saytın öz yazısı) → BiquadFilter (aşağı keçirici, məsafə ilə) → Gain (modeldən)
//   → çıxış; seçimli sintetik fon küyü (çəhrayı küy, brauzerdə yaradılır). Yalnız düymə ilə başlayır;
//   vərəq gizlənəndə / bağlananda dayanır, səhifədən çıxanda kontekst bağlanır.
// • Prerender = ilk render: hərəkət ayarı və IntersectionObserver yalnız mount-dan sonra oxunur.
// • Halqalar: CSS animasiyası (yalnız transform/opacity), yalnız kadrda görünəndə; hərəkət azaldılıbsa sabit.
// • Müəzzin və dinləyici yalnız nöqtədir — canlı təsviri yoxdur.
// ═══════════════════════════════════════════════════════
import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import { AZAN_URL } from '../../utils/azanAudio'
import {
  AUDIBLE_SNR, BUILDING_IDS, CLEAR_SNR, NOISE, NOISE_IDS, WIND_DIRS, WIND_IDS,
  contour, levelAt, lowpassHz, noiseGain, pinkNoise, radiusFor, roundMeters, verdict, voiceGain,
} from './reachModel'
import { DIST_RINGS, SIDE, TOP, cityBlocks, contourPoints, sideSection, topPx } from './cityGeometry'

const RINGS = 3
const isReduced = () => typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-reduce-motion'))

// Azan bir dəfə yüklənib açılır (AudioBuffer kontekstlər arasında işlənə bilir)
let adhanPromise = null
function loadAdhan(ctx) {
  if (!adhanPromise) {
    adhanPromise = fetch(AZAN_URL)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() })
      .then((b) => ctx.decodeAudioData(b))
      .catch((e) => { adhanPromise = null; throw e })
  }
  return adhanPromise
}
function noiseBuffer(ctx) {
  const n = Math.round(ctx.sampleRate * 4)
  const data = pinkNoise(n, 7)
  // Dövrün kənarlarında qısa keçid — tıqqıltı olmasın
  const fade = Math.round(ctx.sampleRate * 0.02)
  for (let i = 0; i < fade; i++) { const k = i / fade; data[i] *= k; data[n - 1 - i] *= k }
  const b = ctx.createBuffer(1, n, ctx.sampleRate)
  b.copyToChannel(data, 0)
  return b
}

export default function AdhanReach({ t }) {
  const uid = useId().replace(/:/g, '')
  const [height, setHeight] = useState(40)
  const [buildings, setBuildings] = useState('low')
  const [noise, setNoise] = useState('night')
  const [windDir, setWindDir] = useState('toListener')
  const [windSpeed, setWindSpeed] = useState(0)
  const [distance, setDistance] = useState(300)
  const [withNoise, setWithNoise] = useState(true)
  const [state, setState] = useState('idle')  // idle | loading | playing | stopped | error | unsupported
  const [reduced, setReduced] = useState(false)
  const [live, setLive] = useState(false)
  useEffect(() => { setReduced(isReduced()) }, [])

  const figRef = useRef(null)
  const graph = useRef(null)       // { ctx, master, voice, lp, src, noise, noiseSrc }
  const playId = useRef(0)

  // ── Model ──
  const params = useMemo(() => ({ balconyH: height, buildings, noise, windSpeed }), [height, buildings, noise, windSpeed])
  const windDeg = WIND_DIRS[windDir]
  const cosListener = Math.cos((0 - windDeg) * Math.PI / 180)
  const listenerLevel = levelAt(distance, { ...params, cosPhi: cosListener })
  const noiseDb = NOISE[noise]
  const snr = listenerLevel - noiseDb
  const v = verdict(snr)

  // Konturlar ağırdır (72 istiqamət × şəbəkə) — sürgü çəkiləndə gecikdirilmiş dəyərlə
  const dParams = useDeferredValue(params)
  const dWindDeg = useDeferredValue(windDeg)
  const shapes = useMemo(() => {
    const aud = contour(dParams, dWindDeg, AUDIBLE_SNR)
    const clr = contour(dParams, dWindDeg, CLEAR_SNR)
    return { aud: contourPoints(aud), clr: contourPoints(clr) }
  }, [dParams, dWindDeg])
  const audibleR = radiusFor({ ...params, cosPhi: 0 }, AUDIBLE_SNR)
  const clearR = radiusFor({ ...params, cosPhi: 0 }, CLEAR_SNR)
  const blocks = useMemo(() => cityBlocks(buildings), [buildings])
  const side = useMemo(() => sideSection(height, buildings), [height, buildings])

  const audibleText = audibleR < 5 ? t.nowhereAudible : t.audibleTo(roundMeters(audibleR))
  const clearText = clearR < 5 ? t.nowhereClear : t.clearTo(roundMeters(clearR))

  // ── Halqalar yalnız kadrda görünəndə hərəkət edir ──
  useEffect(() => {
    const el = figRef.current
    if (!el || reduced || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [reduced])

  // ── Səs ──
  const vGain = voiceGain(listenerLevel)
  const lpHz = lowpassHz(distance)
  const nGainV = withNoise ? noiseGain(noiseDb) : 0
  const target = useRef({ gain: vGain, hz: lpHz, noise: nGainV })

  const stop = useCallback((next = 'stopped') => {
    playId.current++
    const g = graph.current
    for (const k of ['src', 'noiseSrc']) {
      const s = g?.[k]
      if (!s) continue
      try { s.onended = null; s.stop() } catch { /* artıq dayanıb */ }
      try { s.disconnect() } catch { /* */ }
      g[k] = null
    }
    setState((s) => (s === 'idle' && next === 'stopped' ? 'idle' : next))
  }, [])

  const play = async () => {
    if (state === 'loading') return
    if (state === 'playing') { stop(); return }
    const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null
    if (!AC) { setState('unsupported'); return }
    const id = ++playId.current
    setState('loading')
    try {
      if (!graph.current) {
        const ctx = new AC()
        const master = ctx.createGain()
        master.connect(ctx.destination)
        const lp = ctx.createBiquadFilter()
        lp.type = 'lowpass'
        lp.Q.value = 0.5
        const voice = ctx.createGain()
        lp.connect(voice)
        voice.connect(master)
        const nlp = ctx.createBiquadFilter()
        nlp.type = 'lowpass'
        nlp.frequency.value = 2500
        const nGain = ctx.createGain()
        nlp.connect(nGain)
        nGain.connect(master)
        graph.current = { ctx, master, lp, voice, nlp, nGain, nBuf: null }
      }
      const g = graph.current
      if (g.ctx.state === 'suspended') await g.ctx.resume()
      const buf = await loadAdhan(g.ctx)
      if (id !== playId.current) return
      const tg = target.current
      g.lp.frequency.value = tg.hz
      g.voice.gain.value = tg.gain
      g.nGain.gain.value = tg.noise
      const src = g.ctx.createBufferSource()
      src.buffer = buf
      src.connect(g.lp)
      src.onended = () => { if (graph.current?.src === src) stop('stopped') }
      g.src = src
      g.nBuf = g.nBuf || noiseBuffer(g.ctx)
      const ns = g.ctx.createBufferSource()
      ns.buffer = g.nBuf
      ns.loop = true
      ns.connect(g.nlp)
      g.noiseSrc = ns
      src.start()
      ns.start()
      setState('playing')
    } catch {
      if (id === playId.current) setState('error')
    }
  }

  // Parametr dəyişəndə səs yumşaq dəyişir
  useEffect(() => {
    target.current = { gain: vGain, hz: lpHz, noise: nGainV }
    const g = graph.current
    if (!g?.ctx) return
    const now = g.ctx.currentTime
    g.voice.gain.setTargetAtTime(vGain, now, 0.08)
    g.lp.frequency.setTargetAtTime(lpHz, now, 0.08)
    g.nGain.gain.setTargetAtTime(nGainV, now, 0.08)
  }, [vGain, lpHz, nGainV])

  // Vərəq gizlənəndə / bağlananda dayan; səhifədən çıxanda kontekst bağlanır
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'hidden') stop('stopped') }
    const onHide = () => stop('stopped')
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pagehide', onHide)
      stop('idle')
      const g = graph.current
      graph.current = null
      try { g?.ctx?.close() } catch { /* */ }
    }
  }, [stop])

  const playing = state === 'playing'
  const status = state === 'loading' ? t.loading : playing ? t.playing(distance) : state === 'stopped' ? t.stopped
    : state === 'error' ? t.err : state === 'unsupported' ? t.noAudio : ''

  // Küləyin aşağısı / yuxarısı (yalnız külək varsa)
  const downR = windSpeed ? radiusFor({ ...params, cosPhi: 1 }, AUDIBLE_SNR) : 0
  const upR = windSpeed ? radiusFor({ ...params, cosPhi: -1 }, AUDIBLE_SNR) : 0

  const lx = TOP.cx + topPx(distance)
  const animate = !reduced && live
  const seg = (label, ids, cur, set, render, prefix) => (
    <div className="ar__field">
      <span className="ar__label" id={`ar-${prefix}-${uid}`}>{label}</span>
      <div className="ar__seg ui-segmented" role="group" aria-labelledby={`ar-${prefix}-${uid}`}>
        {ids.map((id) => (
          <button key={id} type="button" aria-pressed={cur === id} onClick={() => set(id)} data-testid={`ar-${prefix}-${id}`}>
            {render(id)}
          </button>
        ))}
      </div>
    </div>
  )
  const slider = (id, label, value, min, max, step, set, text) => (
    <div className="ar__field">
      <label className="ar__label" htmlFor={`ar-${id}-${uid}`}>{label}</label>
      <input id={`ar-${id}-${uid}`} type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => set(Number(e.target.value))} aria-valuetext={text} data-testid={`ar-${id}`} />
      <span className="ar__value ui-num" aria-hidden="true">{text}</span>
    </div>
  )

  return (
    <div className="ui-card ar" data-testid="adhan-reach" data-state={state} data-verdict={v}>
      <div className="ar__grid">
        <figure className={`ar__fig${animate ? ' is-live' : ''}`} ref={figRef}>
          <svg viewBox={`0 0 ${TOP.w} ${TOP.h}`} className="ar__top" role="img" dir="ltr"
            aria-label={t.topLabel(roundMeters(audibleR), roundMeters(clearR))} data-testid="ar-top-svg">
            <defs>
              <clipPath id={`ar-clip-${uid}`}><rect width={TOP.w} height={TOP.h} rx="14" /></clipPath>
              <marker id={`ar-arrow-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0 0L10 5L0 10z" className="ar__arrowhead" />
              </marker>
            </defs>
            <g clipPath={`url(#ar-clip-${uid})`}>
              <rect width={TOP.w} height={TOP.h} className="ar__ground" />
              {blocks.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx={b.kind === 'field' ? 4 : 1.5} className={`ar__blk ar__blk--${b.kind}`} />)}
              {DIST_RINGS.map((d) => <circle key={d} cx={TOP.cx} cy={TOP.cy} r={topPx(d).toFixed(1)} className="ar__dist" />)}
              {DIST_RINGS.map((d) => (
                <text key={`l${d}`} x={TOP.cx + 3} y={(TOP.cy - topPx(d) + 11).toFixed(1)} className="ar__dist-l">{t.meters(d)}</text>
              ))}
              <g transform={`translate(${TOP.cx} ${TOP.cy})`}>
                <polygon points={shapes.aud} className="ar__aud" data-testid="ar-aud-shape" />
                <polygon points={shapes.clr} className="ar__clr" />
                {Array.from({ length: RINGS }, (_, i) => (
                  <g key={i} className={animate ? 'ar__ring is-anim' : 'ar__ring'} data-testid="ar-ring"
                    style={animate ? { animationDelay: `${-(i * 3.6) / RINGS}s` } : { transform: `scale(${((i + 1) / (RINGS + 0.5)).toFixed(3)})`, opacity: 0.55 - i * 0.12 }}>
                    <polygon points={shapes.aud} />
                  </g>
                ))}
              </g>
              {/* Məscid: həyət, ibadət salonu, günbəz, minarə — həndəsi fiqurlar */}
              <g className="ar__mosque" transform={`translate(${TOP.cx} ${TOP.cy})`}>
                <rect x="-16" y="-16" width="32" height="32" rx="2" />
                <circle r="8" className="ar__dome" />
              </g>
              {windSpeed > 0 && (
                <g className="ar__wind" transform={`rotate(${windDeg} ${TOP.cx} ${TOP.cy})`} data-testid="ar-wind">
                  {[-120, -60, 60, 120].map((dy) => (
                    <line key={dy} x1={TOP.cx - 150} y1={TOP.cy + dy} x2={TOP.cx - 150 + 26 + windSpeed * 4} y2={TOP.cy + dy} markerEnd={`url(#ar-arrow-${uid})`} />
                  ))}
                </g>
              )}
              <line x1={TOP.cx} y1={TOP.cy} x2={lx} y2={TOP.cy} className="ar__ray" />
              <g transform={`translate(${lx.toFixed(1)} ${TOP.cy})`} className={`ar__lis ar__lis--${v}`} data-testid="ar-listener-dot">
                <circle r="6.5" />
                <circle r="2" className="ar__lis-c" />
              </g>
              <g className="ar__src" transform={`translate(${TOP.cx + 9} ${TOP.cy - 9})`}>
                <circle r="4.5" />
              </g>
              <g className="ar__north" transform={`translate(${TOP.w - 22} 24)`}>
                <circle r="13" />
                <path d="M0 -9L4 3L0 0L-4 3z" />
                <text y="11.5" textAnchor="middle">{t.north}</text>
              </g>
            </g>
          </svg>
          <svg viewBox={`0 0 ${SIDE.w} ${SIDE.h}`} className="ar__side" role="img" dir="ltr"
            aria-label={t.sideLabel(height, distance)} data-testid="ar-side-svg">
            <rect width={SIDE.w} height={SIDE.h} rx="12" className="ar__sky" />
            {side.roofs.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} className="ar__house" />)}
            <line x1="0" y1={SIDE.ground} x2={SIDE.w} y2={SIDE.ground} className="ar__groundline" />
            <rect {...side.shaft} className="ar__shaft" />
            <path d={side.cap} className="ar__shaft" />
            <rect {...side.balcony} className="ar__balcony" />
            <line x1={SIDE.x0} y1={side.yH} x2={SIDE.x1} y2={side.yEar} className="ar__sight" />
            {side.below && <line x1={side.below.x} y1={side.below.y} x2={SIDE.x1} y2={side.yEar} className="ar__sight-below" data-testid="ar-below" />}
            <circle cx={SIDE.x0} cy={side.yH} r="4" className="ar__src-dot" />
            <circle cx={SIDE.x1} cy={side.yEar} r="4" className={`ar__lis-dot ar__lis--${v}`} />
            <text x={SIDE.x0 + 10} y={(side.yH - 6).toFixed(1)} className="ar__side-l">{t.meters(height)}</text>
            <text x={SIDE.x1} y={SIDE.ground + 13} textAnchor="end" className="ar__side-l">{t.meters(distance)}</text>
          </svg>
          <figcaption className="ar__legend">
            <span><i className="ar__lg ar__lg--src" />{t.legendSrc}</span>
            <span><i className="ar__lg ar__lg--aud" />{t.legendAudible}</span>
            <span><i className="ar__lg ar__lg--clr" />{t.legendClear}</span>
            <span><i className="ar__lg ar__lg--lis" />{t.legendListener}</span>
            {windSpeed > 0 && <span><i className="ar__lg ar__lg--wind" />{t.legendWind}</span>}
            {side.below && <span><i className="ar__lg ar__lg--below" />{t.legendBelow}</span>}
            <small className="ar__scale">{t.distScale} {t.notToScale}</small>
          </figcaption>
        </figure>

        <div className="ar__panel">
          <div className="ar__result" data-testid="ar-result">
            <p className="ar__big" data-testid="ar-audible">{audibleText}</p>
            <p className="ar__mid" data-testid="ar-clear">{clearText}</p>
            {windSpeed > 0 && audibleR >= 5 && <p className="ar__small" data-testid="ar-windrange">{t.windRange(roundMeters(downR), roundMeters(upR))}</p>}
            <p className={`ar__verdict ar__verdict--${v}`} data-testid="ar-verdict">
              <span className="ar__dot" aria-hidden="true" /> {t.verdict[v]}
            </p>
            <p className="ar__small ui-num" data-testid="ar-at-listener">{t.atListener(distance, Math.round(listenerLevel), noiseDb)}</p>
            <p className="ar__small ar__simpl"><Icon name="info" size={14} /> {t.simplified}</p>
          </div>

          <div className="ar__controls" role="group" aria-label={t.controlsLabel}>
            {slider('height', t.height, height, 6, 70, 1, setHeight, t.heightValue(height))}
            {seg(t.buildingsLabel, BUILDING_IDS, buildings, setBuildings, (id) => <span>{t.buildings[id].name}</span>, 'b')}
            <p className="ar__hint">{t.buildings[buildings].desc}</p>
            {seg(t.noiseLabel, NOISE_IDS, noise, setNoise, (id) => <><span>{t.noise[id].name}</span><small>{t.noise[id].db}</small></>, 'n')}
            {slider('wind-speed', t.windSpeed, windSpeed, 0, 10, 1, setWindSpeed, t.windValue(windSpeed))}
            {seg(t.windDirLabel, WIND_IDS, windDir, setWindDir, (id) => <span>{t.windDirs[id]}</span>, 'w')}
            {slider('distance', t.distance, distance, 20, 1500, 10, setDistance, t.distanceValue(distance))}
          </div>

          <div className="ar__audio">
            <button type="button" className={`ui-btn ${playing ? 'ui-btn--secondary' : 'ui-btn--primary'} ar__play`}
              onClick={play} aria-pressed={playing} disabled={state === 'loading'} data-testid="ar-play">
              <Icon name={playing ? 'stop' : 'play'} size={18} /> {playing ? t.stop : t.listen}
            </button>
            <label className="ar__check">
              <input type="checkbox" checked={withNoise} onChange={(e) => setWithNoise(e.target.checked)} data-testid="ar-noise-toggle" />
              <span>{t.noiseToggle}</span>
            </label>
            <p className="ar__status" role="status" aria-live="polite" data-testid="ar-status">{status}</p>
            {reduced && <p className="ar__note">{t.reduced}</p>}
            <p className="ar__note">{t.audioMade}</p>
            <p className="ar__note ar__note--adhan"><Icon name="info" size={16} /> {t.adhanNote}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
