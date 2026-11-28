// ═══════════════════════════════════════════════════════
// SineQuadrant — sinus rübü ilə bugünkü əsr (/sine-quadrant)
//
// • Addım-addım: 1) ip — günortanın hündürlüyü; 2) muncuq — çubuq xəttinə (günorta kölgəsi);
//   3) xətt boyunca k çubuq əlavə et, ipi yeni nişandan keçir (əsrin hündürlüyü);
//   4) hündürlük → vaxt və saytın cədvəli (usePrayerTimes) ilə müqayisə, fərq dəqiqə ilə.
// • k: Şafii/standart 1×, Hənəfi 2× — ilk dəyər saytın məzhəb ayarından (utils/madhab), səhifədə
//   dəyişmək ayarı dəyişmir. Cədvəl eyni k ilə istənilir (loc.asr).
// • Sərbəst rejim: ip və muncuq sərbəst, sinus/kosinus/kölgə oxunuşu.
// • Prerender = ilk render: şəhər, məzhəb və "bu gün" yalnız mount-dan sonra oxunur.
// Hesab: ./quadrantMath.js (testlər: tests/unit/sine-quadrant.test.js)
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState } from 'react'
import CityPicker from '../CityPicker'
import Icon from '../Icon'
import QuadrantSvg from './QuadrantSvg'
import { R, quadrantAsr, sineParts, cosineParts, shadowRatio, sexagesimal, minutesDiff } from './quadrantMath'
import { usePrayerLocation } from '../../utils/prayerLocation'
import usePrayerTimes from '../../hooks/usePrayerTimes'
import { useMadhab, asrFactorOf } from '../../utils/madhab'
import { localDayStart } from '../../utils/asrShadow'

const N = 4
const EPS = 1e-6
// Yapışma radiusu: barmaq/siçan üçün geniş, klaviatura üçün addımın yarısından bir az çox
// (0,5 addımla hədəfin yanından keçmək olsun, ilişib qalmasın)
const SNAP = { pointer: { alt: 0.8, bead: 1.5 }, key: { alt: 0.3, bead: 0.3 } }

export default function SineQuadrant({ t, lang }) {
  const [ready, setReady] = useState(false)
  const [now, setNow] = useState(0)
  useEffect(() => { setReady(true); setNow(Date.now()) }, [])

  const loc = usePrayerLocation()
  const [madhab] = useMadhab()
  const mineK = asrFactorOf(madhab)
  const [kSel, setKSel] = useState(null)   // istifadəçi səhifədə seçibsə
  const k = kSel || (ready ? mineK : 1)

  const tableLoc = useMemo(() => ({ ...loc, asr: k }), [loc, k])
  const pt = usePrayerTimes(tableLoc)

  const [mode, setMode] = useState('guided')
  const [step, setStep] = useState(1)
  const [alt, setAlt] = useState(45)
  const [bead, setBead] = useState(36)
  // Fokus: addım dəyişəndə — addımın başlığına, "Mənim üçün qur"-dan sonra — "Növbəti addım"-a
  const headRef = useRef(null)
  const nextRef = useRef(null)
  const moved = useRef(false)
  useEffect(() => { if (moved.current) headRef.current?.focus() }, [step])

  const res = useMemo(() => {
    if (!ready || !Number.isFinite(loc.lat)) return null
    return quadrantAsr(localDayStart(now, loc.tz), loc.lat, loc.lng, k)
  }, [ready, now, loc.lat, loc.lng, loc.tz, k])
  const q = res && !res.polar ? res.q : null

  // k dəyişəndə 3-cü addımdan sonrakı hesab yenidən qurulur
  useEffect(() => { setStep((s) => (s > 3 ? 3 : s)) }, [k])

  const num = (x, d = 1) => (x == null || !Number.isFinite(x) ? '—' : x.toFixed(d).replace('.', lang === 'en' || lang === 'ar' ? '.' : ','))
  const fmtT = (ms) => {
    if (ms == null) return '—'
    try { return new Intl.DateTimeFormat('en-GB', { timeZone: loc.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms)) } catch { return '—' }
  }

  const guided = mode === 'guided' && !!q
  const target = guided ? (step === 1 ? res.altNoon : step === 3 ? q.altAsr : null) : null

  // Hərəkət: addım-addım rejimdə hədəfə yaxınlaşanda yapışır
  const onAlt = (a, via = 'pointer') => {
    if (!guided) { setAlt(a); return }
    const snap = SNAP[via].alt
    if (step === 1) setAlt(Math.abs(a - res.altNoon) <= snap ? res.altNoon : a)
    else if (step === 3) {
      const v = Math.abs(a - q.altAsr) <= snap ? q.altAsr : Math.max(1, a)
      setAlt(v)
      setBead(Math.min(R, q.G / Math.sin((v * Math.PI) / 180)))
    }
  }
  const onBead = (r, via = 'pointer') => {
    if (guided && step === 2) setBead(Math.abs(r - q.rNoon) <= SNAP[via].bead ? q.rNoon : r)
    else setBead(r)
  }

  const ok = guided && (
    step === 1 ? Math.abs(alt - res.altNoon) < EPS
      : step === 2 ? Math.abs(alt - res.altNoon) < EPS && Math.abs(bead - q.rNoon) < EPS
        : step === 3 ? Math.abs(alt - q.altAsr) < EPS
          : true)

  const setForMe = () => {
    if (!guided) return
    if (step === 1) setAlt(res.altNoon)
    else if (step === 2) { setAlt(res.altNoon); setBead(q.rNoon) }
    else if (step === 3) { setAlt(q.altAsr); setBead(q.rAsr) }
    requestAnimationFrame(() => nextRef.current?.focus())
  }
  const go = (s) => {
    if (!q) return
    if (s === 2) { setAlt(res.altNoon); setBead((b) => (Math.abs(b - q.rNoon) < 3 ? Math.max(1, q.rNoon * 0.45) : b)) }
    if (s === 3) { setAlt(res.altNoon); setBead(q.rNoon) }
    if (s === 4) { setAlt(q.altAsr); setBead(q.rAsr) }
    if (s === 1) setAlt(45)
    moved.current = true
    setStep(s)
  }

  const lock = !guided ? null : step === 1 || step === 3 ? 'thread' : step === 2 ? 'bead' : 'none'
  const stick = guided && step >= 2 ? { G: q.G, xNoon: q.xNoon, xAsr: q.xAsr, showAsr: step >= 3 } : null
  const stepTitle = [t.s1t, t.s2t, t.s3t, t.s4t][step - 1]
  const stepText = !q ? '' : step === 1 ? t.s1(num(res.altNoon)) : step === 2 ? t.s2(String(q.G)) : step === 3 ? (k === 2 ? t.s3k2 : t.s3k1) : t.s4

  const siteAsr = pt.prayers.find((p) => p.key === 'asr')?.adhan || ''
  const myAsr = res?.asr ? fmtT(res.asr) : ''
  const diff = siteAsr && myAsr ? minutesDiff(myAsr, siteAsr) : null

  const labels = { svg: t.svgLabel, thread: t.thread, bead: t.bead, parts: t.parts }
  const bp = { x: bead * Math.cos((alt * Math.PI) / 180), y: bead * Math.sin((alt * Math.PI) / 180) }
  const sh = shadowRatio(alt)

  return (
    <div className="ui-card sq" data-testid="sine-quadrant">
      <div className="sq__bar">
        <div className="ui-segmented sq__mode" role="group" aria-label={t.modeLabel}>
          <button type="button" aria-pressed={mode === 'guided'} onClick={() => setMode('guided')} data-testid="sq-mode-guided">{t.guided}</button>
          <button type="button" aria-pressed={mode === 'free'} onClick={() => setMode('free')} data-testid="sq-mode-free">{t.free}</button>
        </div>
        <p className="sq__city"><Icon name="pin" size={16} /> <span>{t.forCity}:</span> {ready ? <CityPicker variant="inline" /> : <span>…</span>}</p>
      </div>

      <div className="sq__grid">
        <div className="sq__left">
          <QuadrantSvg alt={alt} bead={bead} onAlt={onAlt} onBead={onBead} lock={lock}
            stick={stick} target={target} showProj={!guided} labels={labels} />
          <ul className="sq__legend" aria-hidden="true">
            <li><i className="sq__lg sq__lg--sight" />{t.legendSights}</li>
            <li><i className="sq__lg sq__lg--thread" />{t.legendThread}</li>
            <li><i className="sq__lg sq__lg--bead" />{t.legendBead}</li>
            {guided && <li><i className="sq__lg sq__lg--stick" />{t.legendStick}</li>}
            {guided && <li><i className="sq__lg sq__lg--target" />{t.legendTarget}</li>}
          </ul>
          <p className="sq__flat">{t.flatNote}</p>
        </div>

        <div className="sq__panel">
          {mode === 'guided' && (
            <div className="sq__rule" role="group" aria-label={t.ruleLabel}>
              <span className="sq__rule-h">{t.ruleLabel}</span>
              <div className="ui-segmented sq__rule-seg">
                {[1, 2].map((v) => (
                  <button key={v} type="button" aria-pressed={k === v} onClick={() => setKSel(v)} data-testid={`sq-k${v}`}>
                    {v === 1 ? t.rule1 : t.rule2}{ready && v === mineK && madhab ? <small> · {t.mine}</small> : null}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'guided' && ready && res?.polar && <p className="ui-callout ui-callout--warn" data-testid="sq-polar">{t.polar}</p>}

          {guided && (
            <section className="sq__step" aria-labelledby="sq-step-h" data-testid="sq-step" data-step={step}>
              <ol className="sq__dots" aria-hidden="true">
                {Array.from({ length: N }, (_, i) => <li key={i} className={i + 1 === step ? 'is-on' : i + 1 < step ? 'is-done' : ''} />)}
              </ol>
              <p className="sq__stepof">{t.stepOf(step, N)}</p>
              <h2 id="sq-step-h" className="sq__step-h" ref={headRef} tabIndex={-1}>{stepTitle}</h2>
              <p className="sq__step-text">{stepText}</p>

              <dl className="sq__read">
                {step >= 1 && <div><dt>{t.noonAlt}</dt><dd className="ui-num" data-testid="sq-noon-alt">{num(res.altNoon)}°</dd></div>}
                {step >= 2 && <div><dt>{t.stick}</dt><dd className="ui-num">{t.parts(String(q.G))}</dd></div>}
                {step >= 2 && (step > 2 || ok) && <div><dt>{t.noonShadow}</dt><dd className="ui-num" data-testid="sq-noon-shadow">{num(q.xNoon)} ÷ {q.G} = {t.heights(num(q.L0, 2))}</dd></div>}
                {step >= 3 && (step > 3 || ok) && <div><dt>{t.asrAlt}</dt><dd className="ui-num" data-testid="sq-asr-alt">{num(q.altAsr)}°</dd></div>}
              </dl>

              {step === 4 && (
                <div className="sq__time" data-testid="sq-time">
                  <dl className="sq__read sq__read--sm">
                    <div><dt>{t.lat}</dt><dd className="ui-num">{num(loc.lat, 2)}°</dd></div>
                    <div><dt>{t.dec}</dt><dd className="ui-num">{num(res.decAsr, 2)}°</dd></div>
                    <div><dt>{t.hourAngle}</dt><dd className="ui-num">{num(res.t, 2)}°</dd></div>
                    <div><dt>{t.solarNoon}</dt><dd className="ui-num">{fmtT(res.noon)}</dd></div>
                  </dl>
                  <p className="sq__formula" dir="ltr"><code>{t.formula}</code></p>
                  <div className="sq__compare">
                    <div className="sq__cmp sq__cmp--mine"><span>{t.result}</span><strong className="ui-num" data-testid="sq-result">{myAsr || '—'}</strong></div>
                    <div className="sq__cmp"><span>{t.table}</span>
                      <strong className="ui-num" data-testid="sq-table">{siteAsr || (pt.error ? '—' : '…')}</strong>
                      {!siteAsr && <small>{pt.error ? t.tableErr : t.tableWait}</small>}
                    </div>
                  </div>
                  {diff != null && <p className="sq__diff" data-testid="sq-diff"><strong>{t.diff(diff)}</strong> — {t.diffNote}</p>}
                </div>
              )}

              <p className={`sq__ok${ok && step < 4 ? ' is-ok' : ''}`} aria-live="polite" data-testid="sq-status">
                {step < 4 ? (ok ? <><Icon name="check" size={16} /> {t.statusOk(stepTitle)}</> : t.notAligned) : null}
              </p>

              <div className="sq__btns">
                {step > 1 && <button type="button" className="ui-btn ui-btn--ghost" onClick={() => go(step - 1)}>{t.back}</button>}
                {step < 4 && !ok && <button type="button" className="ui-btn ui-btn--secondary" onClick={setForMe} data-testid="sq-set">{t.setForMe}</button>}
                {step < 4 && <button type="button" className="ui-btn ui-btn--primary" ref={nextRef} onClick={() => go(step + 1)} disabled={!ok} data-testid="sq-next">{t.next}</button>}
                {step === 4 && <button type="button" className="ui-btn ui-btn--secondary" onClick={() => go(1)}>{t.restart}</button>}
              </div>
            </section>
          )}

          {mode === 'free' && (
            <section className="sq__step" aria-label={t.free} data-testid="sq-free">
              <p className="sq__step-text">{t.freeLead}</p>
              <dl className="sq__read">
                <div><dt>{t.alt}</dt><dd className="ui-num" data-testid="sq-free-alt">{num(alt)}°</dd></div>
                <div><dt>{t.sine}</dt><dd className="ui-num" data-testid="sq-free-sin">{sexagesimal(sineParts(alt))}</dd></div>
                <div><dt>{t.cosine}</dt><dd className="ui-num">{sexagesimal(cosineParts(alt))}</dd></div>
                <div><dt>{t.shadow}</dt><dd className="ui-num">{sh == null ? '—' : t.heights(num(sh, 2))}</dd></div>
                <div><dt>{t.legendBead}</dt><dd className="ui-num">x {num(bp.x)} · y {num(bp.y)}</dd></div>
              </dl>
              <p className="sq__flat">{t.sexNote}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
