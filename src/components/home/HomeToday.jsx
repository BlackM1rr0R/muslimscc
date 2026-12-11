// ═══════════════════════════════════════════════════════
// Ana səhifə — "Bu gün" bento paneli (dizayn v3.2)
//
//   [ Davam et ] [ Bu gün: hicri + miladi tarix ]
//
// 2026-12-11: günün hədisi (Nəvəvinin 40 hədisi) və günün ayəsi ana səhifənin ən
// yuxarısındakı «Günün oxusu» blokuna köçdü (components/home/DailyRead.jsx) — səhifədə
// eyni hədisin / ayənin iki nüsxəsi olmasın. Seçim qaydası dəyişməyib (utils/dailyItems.js).
//
// QAYDALAR:
//   • "Davam et" — yalnız bu cihazın yaddaşı (localStorage, try/catch), siyahını
//     ContinueCard göstərir. Açarlar səhifələrin özlərindədir — burada yalnız OXUNUR.
// ═══════════════════════════════════════════════════════
import { lazy, Fragment, Suspense, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../../contexts/LangContext'
import Icon from '../Icon'
import { pathFor } from '../../seo/routes'
import { isPlainClick } from '../PageLink'
import { gregorianToHijri, fromLocalDate, formatHijri, formatGregorian, weekdayName, isApproximate } from '../../utils/hijri'
import '../../styles/HomeToday.css'
import MoonPhase from '../MoonPhase'
import { pickUi } from '../../utils/uiText'
import { buildContinueItems } from '../../utils/continueItems'
import { TODAY_CELLS } from '../../utils/homeLayout'

const ContinueCard = lazy(() => import('../ContinueCard'))

const LABELS = {
  az: {
    ey: 'Bu gün', title: 'Günün paneli', sub: 'Qaldığınız yer və bu günün hicri tarixi.',
    cont: 'Qaldığınız yerdən', contEmpty: 'Oxumağa başlayın — qaldığınız yer burada görünəcək.',
    startQuran: 'Fatihə surəsindən başla', startLearn: 'İlk dərsi aç',
    today: 'Bu gün', approx: 'təxmini', friday: 'Cümə — fəziləti və hökmləri', toCal: 'Təqvim',
  },
  en: {
    ey: 'Today', title: 'Your day', sub: 'Where you left off and today’s Hijri date.',
    cont: 'Continue where you left off', contEmpty: 'Start reading — your place will show up here.',
    startQuran: 'Start with Al-Fatiha', startLearn: 'Open the first lesson',
    today: 'Today', approx: 'approx.', friday: 'Friday — virtues and rulings', toCal: 'Calendar',
  },
  ru: {
    ey: 'Сегодня', title: 'Ваш день', sub: 'Где вы остановились и сегодняшняя дата по хиджре.',
    cont: 'Продолжить с того же места', contEmpty: 'Начните читать — ваше место появится здесь.',
    startQuran: 'Начать с суры аль-Фатиха', startLearn: 'Открыть первый урок',
    today: 'Сегодня', approx: 'прибл.', friday: 'Пятница — достоинства и нормы', toCal: 'Календарь',
  },
  ar: {
    ey: 'اليوم', title: 'يومك', sub: 'موضع توقفك وتاريخ اليوم الهجري.',
    cont: 'تابع من حيث توقفت', contEmpty: 'ابدأ القراءة — سيظهر موضع توقفك هنا.',
    startQuran: 'ابدأ بسورة الفاتحة', startLearn: 'افتح الدرس الأول',
    today: 'اليوم', approx: 'تقريبي', friday: 'الجمعة — الفضل والأحكام', toCal: 'التقويم',
  },
  tr: {
    ey: 'Bugün', title: 'Günün paneli', sub: 'Kaldığınız yer ve bugünün hicri tarihi.',
    cont: 'Kaldığınız yerden', contEmpty: 'Okumaya başlayın — kaldığınız yer burada görünecek.',
    startQuran: 'Fatiha suresiyle başla', startLearn: 'İlk dersi aç',
    today: 'Bugün', approx: 'yaklaşık', friday: 'Cuma — fazileti ve hükümleri', toCal: 'Takvim',
  },
}

export default function HomeToday({ cells = TODAY_CELLS }) {
  const order = cells
  const { lang } = useLang()
  const l = pickUi(LABELS, lang, 'en')
  const navigate = useNavigate()
  const [hasCont, setHasCont] = useState(null)   // null — hələ oxunmayıb (prerender)

  // Yaddaş yalnız brauzerdə (prerender HTML-i ilə uyğunsuzluq olmasın).
  // Siyahının özünü ContinueCard göstərir (hədis, hifz, kitablar… + hesab sinxronizasiyası).
  useEffect(() => {
    const read = () => { let st = null; try { st = globalThis.localStorage } catch { /* gizli rejim */ } setHasCont(buildContinueItems(st).length > 0) }
    read()
    window.addEventListener('mcc-acctsync', read)
    return () => window.removeEventListener('mcc-acctsync', read)
  }, [])

  const g = fromLocalDate(new Date())
  const hijri = gregorianToHijri(g)
  const isFriday = new Date().getDay() === 5

  const go = (href) => (e) => {
    if (!isPlainClick(e)) return
    e.preventDefault()
    navigate(href)
    window.scrollTo(0, 0)
  }

  const quranHref = pathFor('quran', lang, 1)

  // H1: kartların sırası / görünməsi — istifadəçinin seçimi (utils/homeLayout → TODAY_CELLS)
  const CELLS = {
    cont: (
      <>
          {/* ── Davam et ── */}
          <article className="ui-card ui-card--elevated hp-td-cont" aria-labelledby="hp-td-c-ttl">
            <h3 id="hp-td-c-ttl" className="hp-td-cell-ttl"><Icon name="books" size={16} /> {l.cont}</h3>
            {hasCont === null ? (
              <span className="ui-skeleton" style={{ height: 96 }} aria-hidden="true" />
            ) : hasCont ? (
              <Suspense fallback={<span className="ui-skeleton" style={{ height: 96 }} aria-hidden="true" />}>
                <ContinueCard bare max={3} />
              </Suspense>
            ) : (
              <div className="hp-td-empty">
                <p>{l.contEmpty}</p>
                <a className="ui-link" href={quranHref} onClick={go(quranHref)}>{l.startQuran} <Icon name="arrow" size={14} className="ui-link__arrow ui-flip-rtl" /></a>
                <a className="ui-link" href={pathFor('learn', lang)} onClick={go(pathFor('learn', lang))}>{l.startLearn} <Icon name="arrow" size={14} className="ui-link__arrow ui-flip-rtl" /></a>
              </div>
            )}
          </article>
      </>
    ),
    date: (
      <>
          {/* ── Bu gün: hicri + miladi tarix ── */}
          <article className="ui-card ui-card--elevated hp-td-date" aria-labelledby="hp-td-d-ttl">
            <h3 id="hp-td-d-ttl" className="hp-td-cell-ttl"><Icon name="calendar" size={16} /> {l.today} · {weekdayName(g, lang)}</h3>
            {/* Bu gecənin ayı (astronomik faza) */}
            <span className="hp-td-moon"><MoonPhase lang={lang} size={46} /></span>
            <p className="hp-td-hijri">
              <span className="hp-td-hday">{hijri.day}</span>
              <span className="hp-td-hrest">{formatHijri(hijri, lang).replace(/^\d+\s*/, '')}{isApproximate(hijri.year) ? ` (${l.approx})` : ''}</span>
            </p>
            <p className="hp-td-greg">{formatGregorian(g, lang)}</p>
            {isFriday && <a className="ui-badge ui-badge--accent hp-td-fri" href={pathFor('jamaat', lang)} onClick={go(pathFor('jamaat', lang))}><Icon name="star" /> {l.friday}</a>}
            <a className="ui-link hp-td-cal" href={pathFor('calendar', lang)} onClick={go(pathFor('calendar', lang))}>{l.toCal} <Icon name="arrow" size={14} className="ui-link__arrow ui-flip-rtl" /></a>
          </article>
      </>
    ),
  }

  return (
    <section className="ui-section ui-section--tight hp-td" aria-labelledby="hp-td-ttl">
      <div className="ui-container">
        <div className="ui-section-head" data-reveal>
          <span className="ui-eyebrow">{l.ey}</span>
          <h2 id="hp-td-ttl" className="ui-title">{l.title}</h2>
          <p className="ui-lead">{l.sub}</p>
        </div>

        <div className="ui-bento hp-td-grid hp-td-grid--pair">
          {order.map((id) => CELLS[id] ? <Fragment key={id}>{CELLS[id]}</Fragment> : null)}
        </div>
      </div>
    </section>
  )
}
