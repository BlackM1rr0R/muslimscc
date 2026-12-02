// ═══════════════════════════════════════════════════════
// /hourglass — «Qum saatı»: növbəti namaza qədər qum axır
//
// • Ayrı səhifədir (PrayerPage-də bölmə deyil): namaz səhifəsi onsuz da ağırdır, sensor düyməsi və tam boylu şəkil
//   orada vaxt cədvəlini aşağı itələyərdi. /prayer ilə qarşılıqlı keçid var (RelatedLinks).
// • Komponent: components/hourglass/Hourglass.jsx (usePrayerTimes); mətnlər: hourglassText.js.
// ═══════════════════════════════════════════════════════
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import Hourglass from '../components/hourglass/Hourglass'
import { HG_T } from '../components/hourglass/hourglassText'
import { navGroupLabel } from '../data/navigation'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import '../styles/Hourglass.css'

const RELATED = [
  { page: 'prayer', title: { az: 'Namaz vaxtları', en: 'Prayer times', ru: 'Время намаза', ar: 'مواقيت الصلاة', tr: 'Namaz vakitleri' },
    text: { az: 'Bugünkü vaxtlar və şəhər seçimi', en: 'Today’s times and choosing a city', ru: 'Время на сегодня и выбор города', ar: 'مواقيت اليوم واختيار المدينة', tr: 'Bugünün vakitleri ve şehir seçimi' } },
  { page: 'sinequadrant', title: { az: 'Sinus rübü', en: 'The sine quadrant', ru: 'Синус-квадрант', ar: 'الربع المجيّب', tr: 'Rubu tahtası' },
    text: { az: 'Müvəqqitin aləti ilə bugünkü əsr vaxtı', en: 'Today’s Asr with the muwaqqit’s instrument', ru: 'Сегодняшний аср инструментом муваккита', ar: 'عصر اليوم بآلة الموقّت', tr: 'Muvakkitin aletiyle bugünkü ikindi' } },
]

export default function HourglassPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(HG_T, lang, 'en')
  return (
    <div className="hgl-page">
      <header className="ui-page-hero hgl-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel('worship', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="hourglass" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="hgl-glass-h">
        <div className="ui-container">
          <h2 id="hgl-glass-h" className="ui-sr-only">{t.glassTitle}</h2>
          <Hourglass t={t} lang={lang} />
        </div>
      </section>

      <section className="ui-section ui-section--tight">
        <div className="ui-container">
          <aside className="ui-card ui-card--sunken hgl-about" aria-labelledby="hgl-about-h">
            <h2 id="hgl-about-h" className="hgl-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            {t.note.map((p, i) => <p key={i}>{p}</p>)}
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hgl-rel-h">
        <div className="ui-container">
          <h2 id="hgl-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
