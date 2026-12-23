// ═══════════════════════════════════════════════════════
// ArabicWordClock — ərəbcə söz-saat (/arabic-clock)
//
// • Model: ./arabicTime.js (sxem orada sənədlənib). Mətnlər: ./wordClockText.js (səhifə ötürür).
// • Saat seçilmiş şəhərin saat qurşağındadır (hooks/usePrayerTimes → tz), növbəti namaza geri sayım da oradan.
// • Prerender = ilk render: heç bir söz yanmır, rəqəm «--:--»; vaxt, şəhər və keş yalnız mount-dan sonra.
// • Saniyədə bir yenilənir, yalnız vərəq görünəndə (gizli vərəqdə interval işləmir).
// • Ekran rejimi: tam ekran (Fullscreen API, olmasa — sabit örtük) + ekran sönməsin (useWakeLock).
//   Esc və ya düymə ilə çıxılır; fokus çıxış düyməsinə keçir, sonra açan düyməyə qayıdır.
// • Hərəkəti azalt: sözlərin yanma keçidi söndürülür (CSS).
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import CityPicker from '../CityPicker'
import usePrayerTimes, { PRAYER_NAMES } from '../../hooks/usePrayerTimes'
import useWakeLock from '../../hooks/useWakeLock'
import { uiDictLang } from '../../utils/uiText'
import { AWC_TOKENS, arabicTime, clockParts, fmtLeft } from './arabicTime'

const p2 = (n) => String(n).padStart(2, '0')

export default function ArabicWordClock({ t, lang }) {
  const pt = usePrayerTimes()
  const [ready, setReady] = useState(false)
  const [now, setNow] = useState(0)
  const [display, setDisplay] = useState(false)
  const wake = useWakeLock(display)
  const rootRef = useRef(null)
  const openRef = useRef(null)
  const exitRef = useRef(null)
  const fsRef = useRef(false)

  useEffect(() => { setReady(true); setNow(Date.now()) }, [])

  // Saniyədə bir — yalnız vərəq görünəndə
  useEffect(() => {
    if (!ready) return undefined
    let id = 0
    const start = () => { clearInterval(id); setNow(Date.now()); id = setInterval(() => setNow(Date.now()), 1000) }
    const onVis = () => { if (document.visibilityState === 'hidden') clearInterval(id); else start() }
    start()
    document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis) }
  }, [ready])

  // Ekran rejimi: tam ekran, Esc, fokus
  useEffect(() => {
    if (!display) return undefined
    const el = rootRef.current
    exitRef.current?.focus()
    try {
      if (el?.requestFullscreen && !document.fullscreenElement) {
        el.requestFullscreen().then(() => { fsRef.current = true }).catch(() => { /* örtük qalır */ })
      }
    } catch { /* dəstəklənmir */ }
    const onKey = (e) => { if (e.key === 'Escape') setDisplay(false) }
    const onFs = () => { if (!document.fullscreenElement && fsRef.current) { fsRef.current = false; setDisplay(false) } }
    document.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onFs)
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFs)
      html.style.overflow = prev
      if (fsRef.current && document.fullscreenElement) { try { document.exitFullscreen?.().catch?.(() => {}) } catch { /* */ } }
      fsRef.current = false
    }
  }, [display])
  // Çıxandan sonra fokus açan düyməyə qayıdır (o, yenidən render olunub)
  const wasDisplay = useRef(false)
  useEffect(() => {
    if (display) { wasDisplay.current = true; return }
    if (wasDisplay.current) { wasDisplay.current = false; openRef.current?.focus() }
  }, [display])

  const parts = ready && now ? clockParts(pt.tz, now) : null
  const at = parts ? arabicTime(parts.h, parts.m) : null
  const lit = new Set(at?.ids || [])
  const next = ready ? pt.next : null
  const name = next ? (PRAYER_NAMES[next.key]?.[lang] || PRAYER_NAMES[next.key]?.en) : ''
  const failed = ready && !next && !!pt.error
  const meaning = at ? t.meaning(at.base, at.hour, at.slot) : ''
  const literal = at ? t.literal(at.hour, at.slot) : ''
  const digits = parts ? `${p2(parts.h)}:${p2(parts.m)}` : '--:--'

  return (
    <div ref={rootRef} className={`ui-card awc${display ? ' awc--display' : ''}`} data-testid="awc"
      data-slot={at ? at.slot : ''} data-hour={at ? at.hour : ''}
      role={display ? 'dialog' : undefined} aria-modal={display ? 'true' : undefined} aria-label={display ? t.title : undefined}>
      <div className="awc__grid" lang="ar" dir="rtl" role="img" aria-label={at ? at.ar : t.gridLabel} data-testid="awc-grid">
        {AWC_TOKENS.map(tok => (
          <span key={tok.id} className={`awc__w${lit.has(tok.id) ? ' is-on' : ''}`} data-id={tok.id} aria-hidden="true">{tok.ar}</span>
        ))}
      </div>
      <div className="awc__dots" aria-hidden="true">
        {[1, 2, 3, 4].map(i => <i key={i} className={at && at.dots >= i ? 'is-on' : ''} />)}
      </div>

      <div className="awc__info">
        <p className="awc__sentence" lang="ar" dir="rtl" data-testid="awc-sentence">{at ? at.ar : '…'}</p>
        <dl className="awc__facts">
          <div><dt>{t.digits}</dt><dd className="ui-num" dir="ltr" data-testid="awc-digits">{digits}{at && at.dots > 0 && <span className="awc__plus"> ({t.dotsLabel(at.dots)})</span>}</dd></div>
          <div><dt>{t.translit}</dt><dd dir="ltr" lang="ar-Latn" data-testid="awc-translit">{at ? at.lat : '…'}</dd></div>
          {/* əlavə dillərdə mənası funksiyadır — lüğətə düşmür, ingiliscə qalmasın deyə göstərilmir */}
          {lang !== 'ar' && !uiDictLang() && (
            <>
              <div><dt>{t.meaningL}</dt><dd data-testid="awc-meaning">{meaning || '…'}</dd></div>
              <div><dt>{t.literalL}</dt><dd data-testid="awc-literal">{literal || '…'}</dd></div>
            </>
          )}
        </dl>

        <div className="awc__prayer">
          {!display && <p className="awc__city"><Icon name="pin" size={16} /> <span>{t.city}:</span> {ready ? <CityPicker variant="inline" /> : <span>…</span>}</p>}
          {next ? (
            <p className="awc__next" data-testid="awc-next">
              <span>{(next.tomorrow ? t.nextTomorrow : t.next)(name, next.adhan)}</span>
              <span className="awc__left"><span className="awc__left-l">{t.left}</span> <b className="ui-num" dir="ltr" role="timer" data-testid="awc-left">{fmtLeft(next.at - now)}</b></span>
            </p>
          ) : failed ? (
            <p className="awc__next" role="status">
              <span>{t.err}</span>{' '}
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={pt.reload}><Icon name="refresh" size={16} /> {t.retry}</button>
            </p>
          ) : <p className="awc__next">{t.loading}</p>}
        </div>

        <div className="awc__btns">
          {display ? (
            <button ref={exitRef} type="button" className="ui-btn ui-btn--secondary awc__btn" onClick={() => setDisplay(false)} data-testid="awc-exit">
              <Icon name="close" size={18} /> {t.exit}
            </button>
          ) : (
            <>
              <button ref={openRef} type="button" className="ui-btn ui-btn--primary awc__btn" onClick={() => setDisplay(true)} data-testid="awc-display">
                <Icon name="expand" size={18} /> {t.display}
              </button>
              <span className="awc__hint">{t.displayHint}</span>
            </>
          )}
        </div>
        {display && wake === 'unsupported' && <p className="awc__hint" role="status">{t.wakeOff}</p>}
      </div>
    </div>
  )
}
