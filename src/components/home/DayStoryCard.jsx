// ═══════════════════════════════════════════════════════
// DayStoryCard — ana səhifə: "Muslims.cc ilə bir gün" yığcam kartı (2026-12-30)
// Tam ekran hekayə (DayStory, 5 × 100svh) telefonda 5 ekran tuturdu — indi yarım ekranlıq kartdır:
// səma zolağı (günəş növbəti namazın üstündə) + beş vaxt, hər biri öz bölməsinə keçid.
// Tam ekran hekayə silinməyib: düymə ilə yerindəcə açılır (chunk yalnız onda yüklənir).
// Vaxtlar və şəhər yalnız mount-dan sonra (ilk render = prerender). Mətnlər DayStory-dəndir.
// ═══════════════════════════════════════════════════════
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import usePrayerTimes from '../../hooks/usePrayerTimes'
import { pickUi } from '../../utils/uiText'
import { pathFor } from '../../seo/routes'
import { DAY_TEXT, STEPS, stepTimes } from './dayStoryData'
import '../../styles/DayStoryCard.css'

const DayStory = lazy(() => import('./DayStory'))
const FULL = { az: 'Tam ekran', en: 'Full screen', ru: 'На весь экран', ar: 'ملء الشاشة', tr: 'Tam ekran' }

export default function DayStoryCard({ lang = 'az', onNavigate }) {
  const t = pickUi(DAY_TEXT, lang)
  const L = (o) => pickUi(o, lang)
  const [ready, setReady] = useState(false)
  const [full, setFull] = useState(false)
  const fullRef = useRef(null)
  const { prayers, next, location } = usePrayerTimes()
  useEffect(() => { setReady(true) }, [])
  useEffect(() => { if (full) fullRef.current?.focus({ preventScroll: true }) }, [full])
  const times = ready ? stepTimes(prayers) : {}
  const city = ready ? (location?.city?.[lang] || location?.city?.en || '') : ''
  const nextIdx = ready ? STEPS.findIndex((s) => s.key === next?.key) : -1
  const go = (page) => (e) => {
    if (onNavigate && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); onNavigate(page) }
  }
  if (full) {
    return (
      <div ref={fullRef} tabIndex={-1} className="dsc-full" data-testid="ds-full">
        <Suspense fallback={<div className="dsc-full__ph" />}><DayStory lang={lang} onNavigate={onNavigate} /></Suspense>
      </div>
    )
  }
  return (
    <section className="ui-section ui-section--tight dsc" aria-labelledby="dsc-ttl" data-testid="ds-card">
      <div className="ui-container">
        <div className="ui-card ui-card--flush dsc__card">
          <div className="dsc__sky" data-at={nextIdx < 0 ? 1 : nextIdx} aria-hidden="true">
            <span className="dsc__orb" /><span className="dsc__ground" />
          </div>
          <div className="dsc__head">
            <h2 id="dsc-ttl" className="dsc__title">{t.title}</h2>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setFull(true)} data-testid="ds-open">{L(FULL)}</button>
          </div>
          <p className="dsc__city">
            <Icon name="pin" size={16} />
            <span data-testid="ds-city">{city ? t.times(city) : t.timesNoCity}</span>
            <a href={pathFor('prayer', lang)} onClick={go('prayer')}>{t.change}</a>
          </p>
          <ol className="dsc__list">
            {STEPS.map((s, i) => (
              <li key={s.key}>
                <a className={`dsc__it${i === nextIdx ? ' is-next' : ''}`} href={pathFor(s.page, lang)} onClick={go(s.page)}>
                  <span className="dsc__name">{L(s.name)}</span>
                  <span className="dsc__time" data-testid={`ds-time-${s.key}`}>
                    {times[s.key] ? <time dir="ltr">{times[s.key]}</time> : <span aria-hidden="true">––:––</span>}
                  </span>
                  <Icon name={s.icon} size={18} />
                  <span className="dsc__cta">{L(s.cta)}</span>
                  {i === nextIdx && <span className="ui-sr-only"> — {t.next}</span>}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
