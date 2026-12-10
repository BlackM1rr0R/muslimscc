// ═══════════════════════════════════════════════════════
// Hourglass — növbəti namaza qədər qum saatı (/hourglass)
//
// • Vaxt: hooks/usePrayerTimes (next.at, next.prevAt) — burada heç nə hesablanmır. Şəhər və keş yalnız mount-dan
//   sonra oxunur (prerender = ilk render: yarıya qədər dolu saat, «yüklənir»).
// • Qum: hər qab öz klipində düzbucaqlı — yalnız transform dəyişir. Saniyədə bir (azaldılmış hərəkətdə — 30 s),
//   yalnız ekranda və vərəq görünəndə.
// • Çevirmə: çərçivə 180° fırlanır (simmetrikdir — sonda eynidir), qum bu vaxt sönüb yenidən görünür; vaxt dəyişmir.
//   Telefon başıaşağı çevriləndə bütün saat 180° dönür — ağırlığa görə düz qalır.
// • Sensor (deviceorientation) yalnız düymə ilə; iOS icazəsi həmin basışda soruşulur.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Icon from '../Icon'
import CityPicker from '../CityPicker'
import usePrayerTimes, { PRAYER_NAMES } from '../../hooks/usePrayerTimes'
import { useReduced } from '../../motion/reduced.js'
import { remainingShare, splitLeft, topLevel, bottomLevel, flipFromBeta } from './hourglassModel'

const TOP = 'M62 34H178C178 92 150 128 126 152H114C90 128 62 92 62 34Z'
const BOTTOM = 'M114 168H126C150 192 178 228 178 286H62C62 228 90 192 114 168Z'
const H = 118 // qabın hündürlüyü (SVG vahidi)
const SENSOR_WAIT = 2500

function GlassSvg({ share, live, label, uid, frameRef, sandRef }) {
  const s = share ?? 0.5
  const ty = H * (1 - topLevel(s))
  const by = H * (1 - bottomLevel(s))
  return (
    <svg viewBox="0 0 240 320" className="hgl__svg" role="img" aria-label={label} data-testid="hgl-svg">
      <defs>
        <clipPath id={`hgl-t-${uid}`}><path d={TOP} /></clipPath>
        <clipPath id={`hgl-b-${uid}`}><path d={BOTTOM} /></clipPath>
      </defs>
      <path d={`${TOP}${BOTTOM}M114 150h12v20h-12z`} className="hgl__glass" />
      <g ref={sandRef} className="hgl__sand">
        <g clipPath={`url(#hgl-t-${uid})`}><rect x="60" y="34" width="120" height={H + 2} className="hgl__grain" style={{ transform: `translateY(${ty.toFixed(2)}px)` }} data-testid="hgl-top" /></g>
        <g clipPath={`url(#hgl-b-${uid})`}><rect x="60" y="168" width="120" height={H + 2} className="hgl__grain" style={{ transform: `translateY(${by.toFixed(2)}px)` }} data-testid="hgl-bottom" /></g>
        {s > 0 && s < 1 && (
          <svg x="118" y="148" width="4" height={Math.max(10, 138 - (H - by)).toFixed(1)} viewBox="0 0 4 138" preserveAspectRatio="xMidYMin slice" overflow="hidden">
            <g className={live ? 'hgl__stream is-live' : 'hgl__stream'}>
              {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={i % 2 ? 1.4 : 2.6} cy={i * 6 - 12} r="1.2" />)}
            </g>
          </svg>
        )}
      </g>
      <g ref={frameRef} className="hgl__frame">
        <path d={TOP} className="hgl__line" /><path d={BOTTOM} className="hgl__line" />
        <rect x="46" y="16" width="148" height="16" rx="6" className="hgl__wood" />
        <rect x="46" y="288" width="148" height="16" rx="6" className="hgl__wood" />
        <path d="M54 32V288M186 32V288" className="hgl__post" />
      </g>
    </svg>
  )
}

export default function Hourglass({ t, lang }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const reduced = useReduced()
  const decorOff = useReduced('decor')
  const pt = usePrayerTimes()
  const [ready, setReady] = useState(false)
  const [now, setNow] = useState(0)
  const [active, setActive] = useState(false)
  const [upside, setUpside] = useState(false)
  const [tilt, setTilt] = useState('off') // off | on | ready | none | denied | stopped
  const [turns, setTurns] = useState(0)
  const rootRef = useRef(null)
  const frameRef = useRef(null)
  const sandRef = useRef(null)
  const stopRef = useRef(null)

  useEffect(() => { setReady(true); setNow(Date.now()) }, [])

  // Saat yalnız ekranda və vərəq görünəndə işləyir
  useEffect(() => {
    const el = rootRef.current
    if (!el) return undefined
    let seen = typeof IntersectionObserver === 'undefined'
    const sync = () => setActive(seen && document.visibilityState !== 'hidden')
    sync()
    let io = null
    if (!seen) { io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync() }); io.observe(el) }
    document.addEventListener('visibilitychange', sync)
    return () => { io?.disconnect(); document.removeEventListener('visibilitychange', sync) }
  }, [])
  useEffect(() => {
    if (!active) return undefined
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), reduced ? 30000 : 1000)
    return () => clearInterval(id)
  }, [active, reduced])

  // Çevirmə animasiyası (yalnız transform/opacity)
  const spin = useCallback(() => {
    if (reduced) return
    frameRef.current?.animate?.([{ transform: 'rotate(0deg)' }, { transform: 'rotate(180deg)' }], { duration: 800, easing: 'cubic-bezier(.4,0,.2,1)' })
    sandRef.current?.animate?.([{ opacity: 1 }, { opacity: 0, offset: 0.2 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }], { duration: 1100 })
  }, [reduced])
  const flip = () => { spin(); setTurns(n => n + 1) }
  const spinRef = useRef(spin)
  spinRef.current = spin

  // ── Əyilmə sensoru ──
  const stopTilt = useCallback(() => { stopRef.current?.(); stopRef.current = null }, [])
  useEffect(() => stopTilt, [stopTilt])
  const startTilt = () => {
    let got = false
    let last = false
    const on = (e) => {
      if (!Number.isFinite(e.beta)) return
      if (!got) { got = true; setTilt('ready') }
      const next = flipFromBeta(e.beta, last, window.screen?.orientation?.angle ?? 0)
      if (next === last) return
      last = next
      spinRef.current()
      setUpside(next)
      setTurns(n => n + 1)
    }
    window.addEventListener('deviceorientation', on)
    const timer = setTimeout(() => { if (!got) { stopTilt(); setTilt('none') } }, SENSOR_WAIT)
    stopRef.current = () => { clearTimeout(timer); window.removeEventListener('deviceorientation', on) }
    setTilt('on')
  }
  const toggleTilt = async () => {
    if (tilt === 'on' || tilt === 'ready') { stopTilt(); setUpside(false); setTilt('stopped'); return }
    const D = window.DeviceOrientationEvent
    if (!D) { setTilt('none'); return }
    if (typeof D.requestPermission === 'function') {
      try { if (await D.requestPermission() !== 'granted') { setTilt('denied'); return } } catch { setTilt('denied'); return }
      if (!rootRef.current) return // icazə pəncərəsi açıq ikən səhifədən çıxılıb
    }
    startTilt()
  }

  const next = ready ? pt.next : null
  const leftMs = next ? next.at - now : 0
  const share = next ? remainingShare(now, next.at, next.prevAt) : null
  const { h, m } = splitLeft(leftMs)
  const name = next ? (PRAYER_NAMES[next.key]?.[lang] || PRAYER_NAMES[next.key]?.en) : ''
  const left = !next ? '' : leftMs <= 0 ? t.now : h > 0 ? t.leftH(h, m) : t.leftM(m)
  const failed = ready && !next && !!pt.error
  const tiltOn = tilt === 'on' || tilt === 'ready'
  const tiltMsg = { ready: t.tiltReady, none: t.tiltNone, denied: t.tiltDenied, stopped: t.tiltStopped }[tilt] || ''

  return (
    <div ref={rootRef} className="ui-card hgl" data-testid="hourglass" data-share={share == null ? '' : share.toFixed(2)} data-turns={turns} data-upside={upside} data-tilt={tilt}>
      <div className={`hgl__glasswrap${upside ? ' is-upside' : ''}`}>
        <GlassSvg share={share} live={active && !decorOff && !reduced && share > 0} uid={uid} frameRef={frameRef} sandRef={sandRef}
          label={next ? t.glassLabel(name, left) : t.glassIdle} />
      </div>
      <div className="hgl__panel">
        <p className="hgl__city"><Icon name="pin" size={16} /> <span>{t.city}:</span> {ready ? <CityPicker variant="inline" /> : <span>…</span>}</p>
        <div className="hgl__text">
          {next ? (
            <>
              <p className="hgl__next" data-testid="hgl-next">{(next.tomorrow ? t.nextTomorrow : t.next)(name, next.adhan)}</p>
              <p className="hgl__left ui-num" role="timer" data-testid="hgl-left">{left}</p>
            </>
          ) : failed ? (
            <>
              <p className="hgl__next" role="status" data-testid="hgl-err">{t.err}</p>
              <button type="button" className="ui-btn ui-btn--secondary hgl__btn" onClick={pt.reload}><Icon name="refresh" size={18} /> {t.retry}</button>
            </>
          ) : <p className="hgl__next" data-testid="hgl-loading">{t.loading}</p>}
        </div>
        <div className="hgl__btns">
          <button type="button" className="ui-btn ui-btn--primary hgl__btn" onClick={flip} data-testid="hgl-flip"><Icon name="refresh" size={18} /> {t.flip}</button>
          {/* Ad vəziyyətlə dəyişir («söndür») — aria-pressed əlavə etmirik, yoxsa «söndür, basılıb» ikiqat deyilir */}
          <button type="button" className="ui-btn ui-btn--secondary hgl__btn" onClick={toggleTilt} data-testid="hgl-tilt" data-on={tiltOn}>{tiltOn ? t.tiltOff : t.tiltOn}</button>
        </div>
        {/* Sonda boşluq növbələşir: mətn hər çevirmədə dəyişir, ona görə ekran oxuyucu yenidən elan edir */}
        <p className="hgl__status" role="status" aria-live="polite" data-testid="hgl-status">{[turns > 0 ? t.flipped : '', tiltMsg].filter(Boolean).join(' ') + (turns > 0 && turns % 2 === 0 ? ' ' : '')}</p>
        {reduced && <p className="hgl__note">{t.reduced}</p>}
      </div>
    </div>
  )
}
