// ═══════════════════════════════════════════════════════
// /hijri-converter#on-this-day — «Tarixdə bu gün»: saytdakı bütün hicri tarixli hadisələr, ay-ay
//
// • Siyahı statikdir (data/onThisDay.js); bugünkü və ən yaxın gün yalnız mount-dan SONRA işarələnir
//   (prerender = ilk render). Ünvanda #on-this-day varsa — mount-dan sonra bölməyə sürüşür.
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import Icon from '../Icon'
import OtdItem from './OtdItem'
import { OTD_T } from './otdText'
import { OTD_EVENTS } from '../../data/onThisDay'
import { onThisDay, sortByHijriDay } from '../../utils/onThisDay'
import { HIJRI_MONTHS, fromLocalDate } from '../../utils/hijri'
import '../../styles/OnThisDay.css'

export default function OnThisDayList() {
  const { lang } = useLang()
  const t = pickUi(OTD_T, lang, 'en')
  const months = HIJRI_MONTHS[lang] || HIJRI_MONTHS.en
  const ref = useRef(null)
  const [s, setS] = useState(null)
  useEffect(() => {
    setS(onThisDay(OTD_EVENTS, fromLocalDate(new Date())))
    if (window.location.hash === '#on-this-day' && ref.current) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }))
    }
  }, [])
  // Ay → gün → hadisələr
  const groups = useMemo(() => {
    const out = []
    for (const e of sortByHijriDay(OTD_EVENTS)) {
      let g = out[out.length - 1]
      if (!g || g.m !== e.m) { g = { m: e.m, days: [] }; out.push(g) }
      let d = g.days[g.days.length - 1]
      if (!d || d.d !== e.d) { d = { d: e.d, events: [] }; g.days.push(d) }
      d.events.push(e)
    }
    return out
  }, [])
  const isToday = (m, d) => !!s && s.h.month === m && s.h.day === d
  const isNext = (m, d) => !!s?.next && s.next.h.month === m && s.next.h.day === d

  return (
    <section ref={ref} className="ui-section ui-section--tight otd otd--full" aria-labelledby="otd-list-ttl" data-testid="otd-full">
      <div className="ui-container">
        <div className="ui-section-head">
          <span className="ui-eyebrow"><Icon name="history" size={16} /> {t.ey}</span>
          <h2 id="otd-list-ttl" className="ui-title">{t.listTitle}</h2>
          <p className="ui-lead">{t.listLead}</p>
        </div>
        <div className="otd-months">
          {groups.map(g => (
            <section key={g.m} className="ui-card otd-month" aria-labelledby={`otd-m-${g.m}`}>
              <h3 id={`otd-m-${g.m}`} className="otd-month__h">{months[g.m - 1]}</h3>
              <ol className="otd-days">
                {g.days.map(d => {
                  const today = isToday(g.m, d.d), next = isNext(g.m, d.d)
                  return (
                    <li key={d.d} className={`otd-day${today ? ' is-today' : ''}${next ? ' is-next' : ''}`} data-testid={`otd-day-${g.m}-${d.d}`}>
                      <span className="otd-day__d" aria-label={`${d.d} ${months[g.m - 1]}`}>{d.d}</span>
                      <div className="otd-day__body">
                        {today && <span className="ui-chip otd-day__mark">{t.todayMark}</span>}
                        {next && <span className="ui-chip otd-day__mark">{t.inDays(s.next.days)}</span>}
                        <ul className="otd-list">
                          {d.events.map(e => <OtdItem key={e.id} e={e} t={t} lang={lang} h={s?.h} />)}
                        </ul>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}
        </div>
        <p className="otd-note"><Icon name="info" size={16} /> {t.srcNote} {t.calNote}</p>
      </div>
    </section>
  )
}
