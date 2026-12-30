// ═══════════════════════════════════════════════════════
// DayStory (v6) — ana səhifə: "Muslims.cc ilə bir gün" — tam ekran sürüşmə hekayəsi
//
//   Ana səhifədə DayStoryCard düyməsi ilə açılır (2026-12-30).
//   <DayStory lang="az" onNavigate={goTo} />
//
// • Ekranı tutan yapışqan (sticky) "səma" səhnəsi: sürüşdükcə Sübhdən İşaya rəng dəyişir, günəş
//   qövs boyu keçir, axırda ay və ulduzlar çıxır (PrayerSky / livingSky rəng ailəsi). Səhnənin
//   üstündən 5 kart keçir — hər birində həmin namazın istifadəçinin şəhəri üçün bugünkü vaxtı
//   (usePrayerTimes — ana səhifənin namaz kartı ilə ortaq keş, ikinci sorğu yoxdur) və bölməyə keçid.
// • İki rejim:
//     1) animation-timeline dəstəklənirsə — səma qatları, günəş, ay, ulduzlar SÜRÜŞMƏYƏ bağlı CSS
//        animasiyasıdır (view-timeline, kompozitorda: yalnız opacity/rotate); JS hər kadrda işləmir.
//     2) Dəstək yoxdursa və ya azaldılmış hərəkətdə — IntersectionObserver aktiv addımı tapır
//        (data-step), qatlar sinif ilə keçir (azaldılmış hərəkətdə keçidsiz).
//   Aktiv addım (data-step, kartın vurğusu) hər iki rejimdə IO ilə tapılır.
// • LCP-yə təsiri yoxdur: bölmə ekranın altındadır, HomePage-də DeferRender + lazy chunk.
// • Vaxtlar və şəhər yalnız mount-dan sonra göstərilir (ilk render = prerender, yaddaş oxunmur).
// • Mətnlər — sadə UI cümlələri (dini hökm/sitat yoxdur).
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import usePrayerTimes from '../../hooks/usePrayerTimes'
import { pickUi } from '../../utils/uiText'
import { pathFor } from '../../seo/routes'
import { DAY_TEXT, STEPS, stepTimes } from './dayStoryData'
import '../../styles/DayStory.css'

// Günəşin qövsdəki bucağı (IO rejimi): Sübh üfüqdə solda, Zöhr zenitdə, Məğrib üfüqdə sağda; İşada ay çıxır
export const ORB_DEG = [-78, 0, 42, 80, 110]

export default function DayStory({ lang = 'az', onNavigate }) {
  const t = pickUi(DAY_TEXT, lang)
  const [act, setAct] = useState(0)
  const [ready, setReady] = useState(false)
  const listRef = useRef(null)
  const { prayers, next, location } = usePrayerTimes()
  useEffect(() => { setReady(true) }, [])
  useEffect(() => {
    const items = listRef.current?.querySelectorAll('[data-ds]')
    if (!items?.length || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver((ens) => {
      for (const en of ens) if (en.isIntersecting) setAct(Number(en.target.dataset.ds))
    }, { rootMargin: '-45% 0px -45% 0px' })
    items.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])
  const L = (o) => pickUi(o, lang)
  const times = ready ? stepTimes(prayers) : {}
  const city = ready ? (location?.city?.[lang] || location?.city?.en || '') : ''
  const nextKey = ready ? next?.key : null
  const go = (page) => (e) => {
    if (onNavigate && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); onNavigate(page) }
  }
  return (
    <section className="ui-section ds" aria-labelledby="ds-ttl" data-step={act}>
      <div className="ui-container">
        <div className="ui-section-head">
          <span className="ui-eyebrow">{t.ey}</span>
          <h2 id="ds-ttl" className="ui-title">{t.title}</h2>
          <p className="ui-lead">{t.lead}</p>
          <p className="ds__city">
            <Icon name="pin" size={16} />
            <span data-testid="ds-city">{city ? t.times(city) : t.timesNoCity}</span>
            <a className="ds__change" href={pathFor('prayer', lang)} onClick={go('prayer')}>{t.change}</a>
          </p>
        </div>
      </div>
      <div className="ds__track">
        <div className="ds__stage" aria-hidden="true">
          <div className="ds__sky">
            {STEPS.map((_, i) => <i key={i} className={`ds__layer ds__layer--${i}${i <= act ? ' is-on' : ''}`} />)}
            <span className="ds__stars" />
            <span className="ds__arm" style={{ '--deg': `${ORB_DEG[act]}deg` }}><span className="ds__sun" /></span>
            <span className="ds__moon" />
            <span className="ds__ground" />
          </div>
          <ol className="ds__ticks">
            {STEPS.map((s, i) => (
              <li key={s.key} className={i === act ? 'is-on' : i < act ? 'is-done' : ''}>
                <span>{L(s.name)}</span>
                {times[s.key] && <time dir="ltr">{times[s.key]}</time>}
              </li>
            ))}
          </ol>
        </div>
        <ol className="ds__steps" ref={listRef}>
          {STEPS.map((s, i) => (
            <li key={s.page} data-ds={i} className={`ds__step${i === act ? ' is-on' : ''}`}>
              <div className="ds__card">
                <div className="ds__row">
                  <h3 className="ds__time">{L(s.name)}</h3>
                  {nextKey === s.key && <span className="ds__badge">{t.next}</span>}
                </div>
                <p className="ds__clock" data-testid={`ds-time-${s.key}`}>
                  <span className="ds__clock-l">{t.adhan}</span>
                  {times[s.key] ? <time dir="ltr">{times[s.key]}</time> : <span className="ds__clock-ph" aria-hidden="true">––:––</span>}
                </p>
                <p className="ds__text">{L(s.text)}</p>
                <a className="ui-btn ui-btn--secondary ui-btn--sm" href={pathFor(s.page, lang)} onClick={go(s.page)}>
                  <Icon name={s.icon} className="ui-btn__icon" />{L(s.cta)}
                </a>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
