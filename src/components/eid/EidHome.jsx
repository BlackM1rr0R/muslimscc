// ═══════════════════════════════════════════════════════
// EidHome — bayram günlərində ana səhifənin bayram kartı (hero-dan sonra, axında — heç nəyin üstünə düşmür)
//
// • Yalnız bayram günlərində render olunur (HomePage → utils/eid.eidToday; Cümə kartı ilə eyni qayda) — ana
//   səhifənin daimi bölməsi DEYİL. Ana səhifədə EidMode-un alt zolağını bu kart əvəz edir.
// • Sünnələr "Bayram namazı" dərsinin (src/data/lessons/eid-prayer.js → "sunnahs") siyahısıdır, HƏRFİYYƏN;
//   başlıq da dərsin bölmə başlığıdır. Dərsin mətni tənbəl yüklənir.
// • Sünnələr ilk iki gün göstərilir (yerli elan Ümmül-Quradan bir gün gec ola bilər); sonra — təkbir, kart
//   və dərsə keçid qalır.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../../contexts/LangContext'
import { pathFor } from '../../seo/routes'
import { loadLesson } from '../../data/lessons/load'
import { pickUi } from '../../utils/uiText'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import { EID_T, EID_T2, EID_LESSON } from './eidText'
import { useEidDialog } from './useEidDialog'
import '../../styles/EidHome.css'

const SUNNAH_DAYS = 2

/** Dərsdən sünnələr bölməsi: { title, items } | null */
export function eidSunnahs(lesson) {
  const s = lesson?.sections?.find((x) => x.id === 'sunnahs')
  const list = s?.blocks?.find((b) => b.t === 'list')
  return list?.items?.length ? { title: s.title, items: list.items } : null
}

export default function EidHome({ eid }) {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(EID_T, lang)
  const t2 = pickUi(EID_T2, lang)
  const { btnRef, show, dialog } = useEidDialog(eid)
  const wantList = eid.day <= SUNNAH_DAYS
  const [sun, setSun] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!wantList) return undefined
    let alive = true
    Promise.resolve(loadLesson('eid-prayer')).then((l) => {
      const s = eidSunnahs(l)
      if (alive) { if (s) setSun(s); else setFailed(true) }
    }).catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [wantList])

  const href = pathFor('learn', lang, 'eid-prayer')
  const go = (e) => { if (!isPlainClick(e)) return; e.preventDefault(); navigate(href); window.scrollTo(0, 0) }

  return (
    <section className="ui-section ui-section--tight eid-home" aria-labelledby="eid-home-ttl" data-testid="eid-home">
      <div className="ui-container">
        <div className="ui-card eid-home__card">
          <header className="eid-home__head">
            <span className="ui-eyebrow">{t[eid.kind]}</span>
            <h2 id="eid-home-ttl" className="ui-title">{t.greet}</h2>
          </header>
          {wantList && !failed && (sun ? (
            <div className="eid-home__sun">
              <h3 className="eid-home__h">{pickUi(sun.title, lang, 'en')}</h3>
              <ul className="eid-home__list" data-testid="eid-sunnahs">
                {sun.items.map((it, i) => <li key={i}><Icon name="check" size={16} /><span>{pickUi(it, lang, 'en')}</span></li>)}
              </ul>
            </div>
          ) : (
            <div className="eid-home__sun eid-home__sun--skel" aria-busy="true">
              {[70, 92, 84, 88, 60].map((w) => <span key={w} className="ui-skeleton ui-skeleton--text" style={{ '--w': `${w}%` }} aria-hidden="true" />)}
            </div>
          ))}
          <div className="eid-home__acts">
            <a className="ui-btn ui-btn--primary" href={href} onClick={go} data-testid="eid-lesson"><Icon name="learn" className="ui-btn__icon" /> {pickUi(EID_LESSON, lang)}</a>
            <button type="button" className="ui-btn ui-btn--secondary" ref={btnRef} onClick={show} aria-haspopup="dialog" data-testid="eid-open"><Icon name="gift" className="ui-btn__icon" /> {t2.open}</button>
          </div>
        </div>
      </div>
      {dialog}
    </section>
  )
}
