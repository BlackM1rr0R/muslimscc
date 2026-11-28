// ═══════════════════════════════════════════════════════
// DomeAcoustics — saytın azanı üç məkanda (/dome-acoustics)
//
// • Səs: public/audio/azan.mp3 (eyni mənbə) → AudioBufferSourceNode → quru yol (Gain) +
//   ConvolverNode (./impulse.js — sintetik IR, xarici fayl yoxdur) → əks-səda yolu (Gain) →
//   AnalyserNode → çıxış. Quru/əks-səda — bərabər güclü qarışıq (mixGains).
// • Yalnız düymə ilə başlayır. Səhifədən çıxanda (unmount), vərəq gizlənəndə və ya bağlananda dayanır.
// • Şəkil: məkanın kəsiyi (./domeGeometry.js), divarlardan əks olunan şüalar səslə birlikdə hərəkət edir;
//   dalğa halqalarının parlaqlığı AnalyserNode-un səs gücündən. Kadrlar ref-lərlə yazılır (React render yox).
// • Hərəkət azaldılıbsa: şəkil sabitdir, səs işləyir. Musiqi yoxdur — yalnız azan.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import { AZAN_URL } from '../../utils/azanAudio'
import { SPACES, SPACE_IDS, makeImpulse, mixGains, levelOf } from './impulse'
import { SHAPES, VIEW, raysFor } from './domeGeometry'

const RINGS = 3
const COMET = 44
const SPEED = 240   // SVG vahidi / saniyə (şəkil üçün, real səs sürəti deyil)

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
// IR keşi: məkan + tezlik
const irCache = new Map()
function irBuffer(ctx, id) {
  const key = `${id}@${ctx.sampleRate}`
  if (!irCache.has(key)) {
    const [l, r] = makeImpulse(id, ctx.sampleRate)
    const b = ctx.createBuffer(2, l.length, ctx.sampleRate)
    b.copyToChannel(l, 0)
    b.copyToChannel(r, 1)
    irCache.set(key, b)
  }
  return irCache.get(key)
}

export default function DomeAcoustics({ t, lang }) {
  const uid = useId().replace(/:/g, '')
  const [space, setSpace] = useState('dome')
  const [mix, setMix] = useState(70)
  const [state, setState] = useState('idle')   // idle | loading | playing | stopped | error | unsupported
  const [reduced, setReduced] = useState(false)
  useEffect(() => { setReduced(isReduced()) }, [])

  const graph = useRef(null)      // { ctx, src, dry, wet, conv, master, an, data }
  const playId = useRef(0)
  const raf = useRef(0)
  const rayEls = useRef([])
  const ringEls = useRef([])
  const spaceRef = useRef(space)
  spaceRef.current = space
  const mixRef = useRef(mix)
  mixRef.current = mix

  const rays = useMemo(() => raysFor(space), [space])
  const raysRef = useRef(rays)
  raysRef.current = rays
  const shape = SHAPES[space]
  const sp = SPACES[space]
  const num = (x) => String(x).replace('.', lang === 'en' || lang === 'ar' ? '.' : ',')

  const stop = useCallback((next = 'stopped') => {
    playId.current++
    cancelAnimationFrame(raf.current)
    raf.current = 0
    for (const el of rayEls.current) if (el) el.style.opacity = '0'
    for (const el of ringEls.current) if (el) el.style.opacity = '0'
    const g = graph.current
    if (g?.src) {
      try { g.src.onended = null; g.src.stop() } catch { /* artıq dayanıb */ }
      try { g.src.disconnect() } catch { /* */ }
      g.src = null
    }
    setState((s) => (s === 'idle' && next === 'stopped' ? 'idle' : next))
  }, [])

  const loop = useCallback(() => {
    const g = graph.current
    if (!g?.an) return
    let level = 0
    const t0 = performance.now()
    const frame = (now) => {
      g.an.getFloatTimeDomainData(g.data)
      level = level * 0.8 + levelOf(g.data) * 0.2
      const el = (now - t0) / 1000
      const rt = SPACES[spaceRef.current].rt60
      const fadeLen = rt * 140 + 60
      const rs = raysRef.current
      for (let i = 0; i < rs.length; i++) {
        const p = rayEls.current[i]
        if (!p) continue
        const span = rs[i].len + COMET * 3
        const pos = (el * SPEED + i * 37) % span
        p.style.strokeDashoffset = String(-pos + COMET)
        p.style.opacity = String(Math.min(1, (0.25 + level * 1.2) * Math.exp(-pos / fadeLen)))
      }
      for (let i = 0; i < RINGS; i++) {
        const c = ringEls.current[i]
        if (!c) continue
        const ph = (el * 0.55 + i / RINGS) % 1
        c.setAttribute('r', (8 + ph * 210).toFixed(1))
        c.style.opacity = String(Math.min(1, level * 1.6) * (1 - ph) * Math.min(1, 0.35 + rt / 3))
      }
      raf.current = requestAnimationFrame(frame)
    }
    raf.current = requestAnimationFrame(frame)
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
        const an = ctx.createAnalyser()
        an.fftSize = 1024
        master.connect(an)
        an.connect(ctx.destination)
        graph.current = { ctx, master, an, data: new Float32Array(an.fftSize) }
      }
      const g = graph.current
      if (g.ctx.state === 'suspended') await g.ctx.resume()
      const buf = await loadAdhan(g.ctx)
      if (id !== playId.current) return
      const { dry, wet } = mixGains(mixRef.current / 100)
      g.dry = g.dry || g.ctx.createGain()
      g.wet = g.wet || g.ctx.createGain()
      g.dry.gain.value = dry
      g.wet.gain.value = wet
      g.dry.connect(g.master)
      g.wet.connect(g.master)
      if (!g.conv) {
        g.conv = g.ctx.createConvolver()
        g.conv.normalize = false
        g.conv.buffer = irBuffer(g.ctx, spaceRef.current)
        g.conv.connect(g.wet)
      }
      const src = g.ctx.createBufferSource()
      src.buffer = buf
      src.connect(g.dry)
      src.connect(g.conv)
      src.onended = () => { if (graph.current?.src === src) stop('stopped') }
      g.src = src
      src.start()
      setState('playing')
      if (!isReduced()) loop()
    } catch {
      if (id === playId.current) setState('error')
    }
  }

  // Məkan dəyişəndə: yeni konvolver, köhnəsi yumşaq söndürülür
  useEffect(() => {
    const g = graph.current
    if (!g?.ctx || !g.conv) return
    const old = g.conv, oldWet = g.wet
    const now = g.ctx.currentTime
    const conv = g.ctx.createConvolver()
    conv.normalize = false
    conv.buffer = irBuffer(g.ctx, space)
    const wet = g.ctx.createGain()
    const target = mixGains(mixRef.current / 100).wet
    wet.gain.setValueAtTime(0, now)
    wet.gain.linearRampToValueAtTime(target, now + 0.2)
    conv.connect(wet)
    wet.connect(g.master)
    if (g.src) g.src.connect(conv)
    oldWet.gain.setValueAtTime(oldWet.gain.value, now)
    oldWet.gain.linearRampToValueAtTime(0, now + 0.2)
    const src = g.src
    setTimeout(() => {
      try { if (src) src.disconnect(old) } catch { /* */ }
      try { old.disconnect(); oldWet.disconnect() } catch { /* */ }
    }, 260)
    g.conv = conv
    g.wet = wet
  }, [space])

  // Quru/əks-səda
  useEffect(() => {
    const g = graph.current
    if (!g?.dry || !g.wet) return
    const { dry, wet } = mixGains(mix / 100)
    const now = g.ctx.currentTime
    g.dry.gain.setTargetAtTime(dry, now, 0.03)
    g.wet.gain.setTargetAtTime(wet, now, 0.03)
  }, [mix])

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
  const name = t.spaces[space].name
  const status = state === 'loading' ? t.loading : playing ? t.playing(name) : state === 'stopped' ? t.stopped
    : state === 'error' ? t.err : state === 'unsupported' ? t.noAudio : ''

  return (
    <div className="ui-card da" data-testid="dome-acoustics" data-state={state} data-space={space}>
      <div className="da__spaces ui-segmented" role="group" aria-label={t.spacesLabel}>
        {SPACE_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={space === id} onClick={() => setSpace(id)} data-testid={`da-space-${id}`}>
            <span>{t.spaces[id].name}</span>
            <small>{t.rt(num(SPACES[id].rt60))}</small>
          </button>
        ))}
      </div>

      <div className="da__grid">
        <figure className="da__fig">
          <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className={`da__svg${playing ? ' is-playing' : ''}`} role="img"
            aria-label={t.svgLabel(name)} data-testid="da-svg" dir="ltr">
            <defs>
              <clipPath id={`da-clip-${uid}`}><path d={shape.interior} /></clipPath>
            </defs>
            <path d={shape.outline} className="da__mass" />
            <path d={shape.room} className={`da__room${shape.open ? ' da__room--open' : ''}`} />
            {shape.deco.map((d, i) => <path key={i} d={d} className="da__deco" />)}
            <line x1="0" y1="245" x2={VIEW.w} y2="245" className="da__ground" />
            <g clipPath={`url(#da-clip-${uid})`}>
              {Array.from({ length: RINGS }, (_, i) => (
                <circle key={i} ref={(el) => { ringEls.current[i] = el }} cx={shape.src[0]} cy={shape.src[1]}
                  r={reduced ? 40 + i * 50 : 8} className="da__ring" style={{ opacity: reduced ? 0.35 - i * 0.1 : 0 }} />
              ))}
            </g>
            <g className="da__rays">
              {rays.map((r, i) => <path key={`b${space}${i}`} d={r.d} className="da__ray-base" />)}
              {!reduced && rays.map((r, i) => (
                <path key={`c${space}${i}`} ref={(el) => { rayEls.current[i] = el }} d={r.d} className="da__ray"
                  style={{ strokeDasharray: `${COMET} ${Math.ceil(r.len + COMET * 4)}`, opacity: 0 }} />
              ))}
            </g>
            <g className="da__src" transform={`translate(${shape.src[0]} ${shape.src[1]})`}>
              <circle r="6" />
              <path d="M9 -6a10 10 0 0 1 0 12M13 -10a16 16 0 0 1 0 20" className="da__src-waves" />
            </g>
          </svg>
          <figcaption className="da__legend">
            <span><i className="da__lg da__lg--src" />{t.legendSrc}</span>
            <span><i className="da__lg da__lg--ray" />{t.legendRay}</span>
            <span><i className="da__lg da__lg--ring" />{t.legendRing}</span>
          </figcaption>
        </figure>

        <div className="da__panel">
          <h2 className="da__name">{name}</h2>
          <p className="da__desc">{t.spaces[space].desc}</p>
          <p className="da__rt ui-num" data-testid="da-rt">{t.rt(num(sp.rt60))}</p>
          <button type="button" className={`ui-btn ${playing ? 'ui-btn--secondary' : 'ui-btn--primary'} da__play`}
            onClick={play} aria-pressed={playing} disabled={state === 'loading'} data-testid="da-play">
            <Icon name={playing ? 'stop' : 'play'} size={18} /> {playing ? t.stop : t.play}
          </button>
          <div className="da__mix">
            <label htmlFor={`da-mix-${uid}`}>{t.mix}</label>
            <div className="da__mix-row">
              <span aria-hidden="true">{t.mixDry}</span>
              <input id={`da-mix-${uid}`} type="range" min="0" max="100" step="5" value={mix}
                onChange={(e) => setMix(Number(e.target.value))} aria-valuetext={t.mixValue(mix)} data-testid="da-mix" />
              <span aria-hidden="true">{t.mixWet}</span>
            </div>
          </div>
          <p className="da__status" role="status" aria-live="polite" data-testid="da-status">{status}</p>
          {reduced && <p className="da__note">{t.reduced}</p>}
          <p className="da__note da__note--adhan"><Icon name="info" size={16} /> {t.adhanNote}</p>
        </div>
      </div>
    </div>
  )
}
