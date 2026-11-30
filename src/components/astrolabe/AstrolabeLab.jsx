// ═══════════════════════════════════════════════════════
// /astrolabe — işləyən usturlab: üç rejim.
//   • «Ulduzla vaxt» (addım-addım): 1) arxadakı alidada ilə ulduzun hündürlüyünü ölç, 2) örümçəyi fırladıb
//     ulduzu həmin almukantara (doğru tərəfdə) qoy, 3) xətkeşi Günəşin yerinə qoy və vaxtı oxu, 4) nəticə.
//     Tapşırıq sabitdir (astroData.SCENARIO: 15 yanvar, 19:00 həqiqi günəş vaxtı) — prerender = ilk render.
//   • «Zöhr və əsr (tarix)»: Günəş meridianda; kölgə qaydası ilə əsrin hündürlüyü (TDV «İlm-i mîkāt»).
//     Yalnız tarixi nümayiş — namaz vaxtı üçün üsul deyil (mətn qeydi + /prayer keçidi).
//   • «Sərbəst»: örümçək, xətkeş, tarix.
// • İdarə: SVG-ni sürükləmək + hər hərəkət üçün <input type="range"> (klaviatura, ekran oxuyucu).
//   Bucaqlar «açılmış» saxlanılır (0/360 keçidində geri fırlanmasın).
// • Status yalnız vəziyyət dəyişəndə elan olunur (aria-live, boş role="alert" yoxdur).
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import AstrolabeFront from './AstrolabeFront'
import AstrolabeBack from './AstrolabeBack'
import { reducedMotion } from '../kiswa/useArtPlay'
import { isPlainClick } from '../PageLink'
import { pathFor } from '../../seo/routes'
import {
  norm360, wrap180, altitude, sunForDay, ruleHours, hhmm, lstForStarAlt, asrAltitude, noonAltitude,
  hourAngleFor, dayToMonthDay,
} from './astroMath'
import { AS_CITIES, DEFAULT_CITY, SCENARIO, starById } from './astroData'

const MODES = ['guided', 'prayer', 'free']
const STEPS = ['measure', 'set', 'read', 'result']
const TOL_ALID = 0.5, TOL_ALT = 0.6, TOL_RULE = 1
const round05 = (x) => Math.round(x * 2) / 2
// Yeni bucağı cari «açılmış» bucağa ən yaxın götür
const near = (cur, target) => cur + wrap180(target - norm360(cur))

export default function AstrolabeLab({ t, lang }) {
  const navigate = useNavigate()
  const prayerHref = pathFor('prayer', lang)
  const sineHref = pathFor('sinequadrant', lang)
  const go = (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
  const [cityId, setCityId] = useState(DEFAULT_CITY)
  const [mode, setMode] = useState('guided')
  const [step, setStep] = useState(0)
  const [starId, setStarId] = useState(SCENARIO.star)
  const [alid, setAlid] = useState(10)
  const [measured, setMeasured] = useState(null)
  const [lst, setLst] = useState(300)
  const [rule, setRule] = useState(0)
  const [day, setDay] = useState(SCENARIO.day)
  const [pr, setPr] = useState(null)
  const [anim, setAnim] = useState(false)
  const [reduced, setReduced] = useState(false)
  const animT = useRef(0)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  useEffect(() => () => clearTimeout(animT.current), [])

  const city = AS_CITIES.find(c => c.id === cityId)
  const phi = city.lat
  const guided = mode === 'guided'
  const curDay = guided ? SCENARIO.day : day
  const sun = useMemo(() => sunForDay(curDay), [curDay])
  const star = starById(starId)
  const lstTrue = norm360(sun.ra + (SCENARIO.hours - 12) * 15)
  const Htrue = wrap180(lstTrue - star.ra)
  const starAltTrue = altitude(Htrue, star.dec, phi)
  const east = Htrue < 0

  const Hsun = wrap180(lst - sun.ra)
  const sunAlt = altitude(Hsun, sun.dec, phi)
  const ruleTime = ruleHours(norm360(rule))
  const Hstar = wrap180(lst - star.ra)
  const starAltNow = altitude(Hstar, star.dec, phi)

  // Addımların yoxlanışı
  const okMeasure = Math.abs(alid - starAltTrue) <= TOL_ALID
  const okSet = measured != null && Math.abs(starAltNow - measured) <= TOL_ALT && (Hstar < 0) === east
  const okRule = Math.abs(wrap180(rule - Hsun)) <= TOL_RULE
  const stepOk = [okMeasure, okSet, okRule, true][step]

  const [m, d] = dayToMonthDay(curDay)
  const dateStr = t.dateOf(m, d)
  const num = (x) => (['az', 'ru', 'tr'].includes(lang) ? x.toFixed(1).replace('.', ',') : x.toFixed(1))
  const starLabel = lang === 'ar' ? t.starTr[starId] : `${t.starTr[starId]} (${star.intl})`
  const labels = useMemo(() => ({ names: t.starTr, lang }), [t, lang])

  const jump = (fn) => {
    clearTimeout(animT.current)
    setAnim(true)
    fn()
    animT.current = setTimeout(() => setAnim(false), 1000)
  }
  const resetGuided = () => { setStep(0); setMeasured(null); setAlid(10); setLst(300); setRule(0) }
  const chooseCity = (id) => { setCityId(id); setPr(null); if (guided) resetGuided() }
  const chooseMode = (id) => { setMode(id); setPr(null); if (id === 'guided') resetGuided() }
  const chooseStar = (id) => { setStarId(id); resetGuided() }

  // Sürükləmə: 3-cü addımda xətkeş, qalan hallarda örümçək
  const dragRule = guided && step === 2
  const onDrag = (delta) => {
    setAnim(false)
    setPr(null)
    if (dragRule) setRule(r => r + delta)
    else if (!(guided && step === 0)) setLst(v => v + delta)
  }

  const doForMe = () => {
    if (step === 0) setAlid(round05(starAltTrue))
    else if (step === 1) {
      const v = lstForStarAlt(star, measured, phi, east)
      if (v != null) jump(() => setLst(l => near(l, v)))
    } else if (step === 2) jump(() => setRule(r => near(r, Hsun)))
  }
  const next = () => {
    if (!stepOk) return
    if (step === 0) { setMeasured(alid); setStep(1) }
    else if (step < STEPS.length - 1) setStep(step + 1)
    else resetGuided()
  }
  const back = () => { if (step > 0) setStep(step - 1) }

  // Tarixi nümayiş: zöhr / əsr
  const showDhuhr = () => { setPr('dhuhr'); jump(() => { setLst(l => near(l, sun.ra)); setRule(r => near(r, 0)) }) }
  const showAsr = (k) => {
    const a = asrAltitude(k, phi, sun.dec)
    const H = hourAngleFor(a, sun.dec, phi)
    if (H == null) return
    setPr(k === 1 ? 'asr1' : 'asr2')
    jump(() => { setLst(l => near(l, sun.ra + H)); setRule(r => near(r, H)) })
  }
  const prAlt = pr === 'dhuhr' ? noonAltitude(phi, sun.dec) : pr === 'asr1' ? asrAltitude(1, phi, sun.dec) : pr === 'asr2' ? asrAltitude(2, phi, sun.dec) : null

  const target = guided ? (step === 1 && measured != null ? measured : null) : prAlt
  const highlight = guided ? starId : null
  const readTime = hhmm(ruleTime)
  const diffMin = Math.round(Math.abs(wrap180((ruleTime - SCENARIO.hours) * 15)) / 15 * 60)

  const range = (id, label, value, onChange, valueText, extra = {}) => (
    <div className="as-range">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="range" value={value} onChange={onChange} aria-valuetext={valueText} data-testid={id} {...extra} />
      <output htmlFor={id} className="ui-num">{valueText}</output>
    </div>
  )
  const reteRange = range('as-rete-range', t.reteRange, round05(norm360(lst)),
    (e) => { setAnim(false); setPr(null); setLst(l => near(l, Number(e.target.value))) }, `${Math.round(norm360(lst))}°`,
    { min: 0, max: 359.5, step: 0.5 })
  const ruleRange = range('as-rule-range', t.ruleRange, round05(norm360(rule)),
    (e) => { setAnim(false); setPr(null); setRule(r => near(r, Number(e.target.value))) }, hhmm(ruleTime),
    { min: 0, max: 359.5, step: 0.5 })
  const dayRange = range('as-day-range', t.dayRange, day, (e) => { setPr(null); setDay(Number(e.target.value)) }, dateStr,
    { min: 1, max: 365, step: 1 })

  const sideWord = east ? t.east : t.west
  const stepTitle = [t.g1t, t.g2t, t.g3t, t.g4t][step]
  const stepText = [
    t.g1(starLabel),
    t.g2(starLabel, measured == null ? '' : num(measured), sideWord),
    t.g3(dateStr),
    t.g4(readTime, hhmm(SCENARIO.hours)),
  ][step]

  return (
    <div className="as-lab" data-testid="as-lab" data-mode={mode} data-city={cityId}>
      <div className="as-controls">
        <fieldset className="as-chips">
          <legend>{t.cityLabel}</legend>
          {AS_CITIES.map(c => (
            <button key={c.id} type="button" className="as-chip" aria-pressed={c.id === cityId} onClick={() => chooseCity(c.id)}
              data-testid="as-city" data-city={c.id}>
              <span>{t.cities[c.id]}</span> <small className="ui-num">{num(c.lat)}°</small>
            </button>
          ))}
        </fieldset>
        <fieldset className="as-chips">
          <legend>{t.modeLabel}</legend>
          {MODES.map(id => (
            <button key={id} type="button" className="as-chip" aria-pressed={id === mode} onClick={() => chooseMode(id)}
              data-testid="as-mode" data-mode={id}>{t.modes[id]}</button>
          ))}
        </fieldset>
      </div>

      <div className="as-grid">
        <figure className="ui-card as-stage">
          <AstrolabeFront phi={phi} lst={lst} rule={rule} sunLon={sun.lon} target={target} starId={highlight}
            labels={labels} anim={anim && !reduced} t={t}
            onDrag={onDrag} ariaLabel={t.frontLabel(readTime, Math.round(sunAlt))} />
          <figcaption className="as-legend">
            <span className="ui-sr-only">{t.latOf(num(phi))}. </span>
            <span><i className="as-key as-key--hor" aria-hidden="true" />{t.legend.horizon}</span>
            <span><i className="as-key as-key--almu" aria-hidden="true" />{t.legend.almu}</span>
            <span><i className="as-key as-key--twi" aria-hidden="true" />{t.legend.twilight}</span>
            <span><i className="as-key as-key--ecl" aria-hidden="true" />{t.legend.ecliptic}</span>
            {target != null && <span><i className="as-key as-key--tgt" aria-hidden="true" />{t.legend.target}</span>}
          </figcaption>
          <div className="as-ranges">
            {!(guided && step === 0) && reteRange}
            {(!guided || step >= 2) && ruleRange}
            {!guided && dayRange}
          </div>
          {reduced && <p className="as-small" data-testid="as-reduced">{t.reduced}</p>}
        </figure>

        <div className="ui-card as-panel" data-testid="as-panel" data-step={guided ? STEPS[step] : mode}>
          {guided && (
            <>
              <p className="as-task">{t.task(dateStr)}</p>
              <fieldset className="as-chips as-chips--sm">
                <legend>{t.pickStar}</legend>
                {SCENARIO.stars.map(id => (
                  <button key={id} type="button" className="as-chip" aria-pressed={id === starId} onClick={() => chooseStar(id)}
                    data-testid="as-star" data-star={id}>
                    <span lang={lang === 'ar' ? 'ar' : undefined}>{t.starTr[id]}</span>
                  </button>
                ))}
              </fieldset>
              <p className="as-step ui-num" data-testid="as-stepnum">{t.stepOf(step + 1, STEPS.length)}</p>
              <h3 className="as-panel__h">{stepTitle}</h3>
              <p data-testid="as-steptext">{stepText}</p>
              {step === 0 && (
                <div className="as-backwrap">
                  <AstrolabeBack alid={alid} starAlt={starAltTrue} aligned={okMeasure}
                    ariaLabel={t.backLabel(num(alid))} />
                  {range('as-alid-range', t.alidadeRange, alid, (e) => setAlid(Number(e.target.value)), `${num(alid)}°`,
                    { min: 0, max: 90, step: 0.5 })}
                </div>
              )}
              {step === 3 && <p className="as-result" data-testid="as-result">{t.diff(diffMin)}</p>}
              {step < 3 && (
                <p className={`as-status${stepOk ? ' is-ok' : ''}`} aria-live="polite" data-testid="as-status" data-ok={stepOk ? '1' : '0'}>
                  <Icon name={stepOk ? 'check' : 'info'} size={16} /> {stepOk ? t.aligned : t.notAligned}
                </p>
              )}
              {measured != null && step > 0 && (
                <p className="as-small">{t.measured}: <strong className="ui-num" data-testid="as-measured">{num(measured)}°</strong></p>
              )}
              <div className="as-nav">
                <button type="button" className="ui-btn ui-btn--ghost as-btn" onClick={back} aria-disabled={step === 0} data-testid="as-back">
                  <Icon name="chevronLeft" size={16} className="ui-flip-rtl" /> {t.back}
                </button>
                {step < 3 && (
                  <button type="button" className="ui-btn ui-btn--secondary as-btn" onClick={doForMe} data-testid="as-auto">{t.doForMe}</button>
                )}
                <button type="button" className="ui-btn ui-btn--primary as-btn" onClick={next} aria-disabled={!stepOk} data-testid="as-next">
                  {step === 3 ? t.restart : t.next} <Icon name={step === 3 ? 'refresh' : 'arrow'} size={16} className={step === 3 ? '' : 'ui-flip-rtl'} />
                </button>
              </div>
            </>
          )}

          {mode === 'prayer' && (
            <>
              <p className="as-warn" data-testid="as-prwarn"><Icon name="info" size={16} /> {t.prLead}</p>
              <div className="as-prbtns">
                <button type="button" className="ui-btn ui-btn--secondary as-btn" onClick={showDhuhr} aria-pressed={pr === 'dhuhr'} data-testid="as-dhuhr">{t.dhuhrBtn}</button>
                <button type="button" className="ui-btn ui-btn--secondary as-btn" onClick={() => showAsr(1)} aria-pressed={pr === 'asr1'} data-testid="as-asr1">{t.asr1Btn}</button>
                <button type="button" className="ui-btn ui-btn--secondary as-btn" onClick={() => showAsr(2)} aria-pressed={pr === 'asr2'} data-testid="as-asr2">{t.asr2Btn}</button>
              </div>
              <div aria-live="polite">
                {pr && (
                  <p data-testid="as-prtext">{pr === 'dhuhr' ? t.dhuhrText(num(prAlt)) : t.asrText(num(prAlt), readTime)}</p>
                )}
              </div>
              <p className="as-small">{t.prViews}</p>
              <p className="as-small">{t.prSolar}</p>
              <p className="as-links">
                <a href={prayerHref} onClick={go(prayerHref)} data-testid="as-prayer-link"><Icon name="prayer" size={16} /> {t.prayerLink}</a>
                <a href={sineHref} onClick={go(sineHref)} data-testid="as-sine-link"><Icon name="sinequadrant" size={16} /> {t.sineLink}</a>
              </p>
            </>
          )}

          {mode === 'free' && <p>{t.freeLead}</p>}

          {(!guided || step >= 2) && (
            <dl className="as-read">
              <div><dt>{t.limbTime}</dt><dd className="ui-num" data-testid="as-time">{readTime} <small>({t.solar})</small></dd></div>
              <div><dt>{t.sunAlt}</dt><dd className="ui-num" data-testid="as-sunalt">{Math.round(sunAlt)}°</dd></div>
              {!guided && <div><dt>{t.dayRange}</dt><dd>{dateStr}</dd></div>}
            </dl>
          )}
          {!guided && sunAlt < -0.8 && <p className="as-small">{t.night}</p>}
          {mode === 'free' && (
            <button type="button" className="ui-btn ui-btn--secondary as-btn" onClick={() => jump(() => setRule(r => near(r, Hsun)))} data-testid="as-rulesun">{t.ruleOnSun}</button>
          )}
        </div>
      </div>
    </div>
  )
}
