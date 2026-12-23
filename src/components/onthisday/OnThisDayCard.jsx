// ═══════════════════════════════════════════════════════
// Ana səhifə — «Tarixdə bu gün» (H1 bölməsi 'onthisday'; DeferRender ilə ekrana yaxınlaşanda)
//
// • Hadisələr: data/onThisDay.js (yalnız saytda günü və ayı yazılanlar, testlə yoxlanılır).
// • Bugünkü hicri tarix cihazın yerli günü ilə mount-dan SONRA hesablanır (utils/onThisDay) —
//   prerender və ilk render eyni yer tutucudur; gün build-dən sonra dəyişsə də uyğunsuzluq olmur.
// • Bu gün hadisə yoxdursa — ən yaxın gələcək hadisə («3 gün sonra: …»).
// • Ana səhifənin ilk ekranına və kritik CSS-ə heç nə əlavə etmir (öz chunk-ı, öz CSS-i).
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { pathFor } from '../../seo/routes'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import OtdItem, { otdDayMonth } from './OtdItem'
import { OTD_T } from './otdText'
import { OTD_EVENTS } from '../../data/onThisDay'
import { onThisDay } from '../../utils/onThisDay'
import { formatHijri, fromLocalDate } from '../../utils/hijri'
import '../../styles/OnThisDay.css'

export default function OnThisDayCard() {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(OTD_T, lang, 'en')
  // null — mount-dan əvvəl (prerender ilə eyni yer tutucu)
  const [s, setS] = useState(null)
  useEffect(() => { setS(onThisDay(OTD_EVENTS, fromLocalDate(new Date()))) }, [])
  const allHref = `${pathFor('hijri', lang)}#on-this-day`
  const list = s ? (s.today.length ? s.today : s.next?.events || []) : []

  return (
    <section className="ui-section ui-section--tight otd" aria-labelledby="otd-ttl" data-testid="home-on-this-day">
      <div className="ui-container">
        <div className="ui-section-head">
          <span className="ui-eyebrow">{t.ey}</span>
          <h2 id="otd-ttl" className="ui-title">{t.title}</h2>
          <p className="ui-lead">{t.sub}</p>
        </div>
        {!s ? (
          <div className="ui-card otd-card otd-card--sk" aria-hidden="true"><span className="ui-skeleton otd-card__sk" /></div>
        ) : (
          <article className="ui-card otd-card" data-testid="otd-card" data-state={s.today.length ? 'today' : 'next'}>
            <p className="otd-card__date">
              <Icon name="hijri" size={18} /> <span>{t.todayIs(formatHijri(s.h, lang))}</span>
            </p>
            {!s.today.length && (
              <p className="otd-card__next" data-testid="otd-next">
                {t.none} {s.next && <strong>{t.nearest}: {t.inDays(s.next.days)} — {otdDayMonth(s.next.h, lang)}</strong>}
              </p>
            )}
            <ul className="otd-list">
              {list.map(e => <OtdItem key={e.id} e={e} t={t} lang={lang} h={s.h} />)}
            </ul>
            <p className="otd-card__foot">
              <a className="ui-link" href={allHref} onClick={(ev) => { if (isPlainClick(ev)) { ev.preventDefault(); navigate(allHref) } }} data-testid="otd-all">
                <Icon name="calendar" size={16} /> {t.all} <Icon name="arrow" size={13} className="ui-flip-rtl" />
              </a>
              <small>{t.calNote}</small>
            </p>
          </article>
        )}
      </div>
    </section>
  )
}
