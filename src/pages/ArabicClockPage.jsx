// ═══════════════════════════════════════════════════════
// /arabic-clock — «Ərəbcə söz-saat»: vaxtı deyən ərəb sözləri şəbəkədə işıqlanır
//
// • Saat: components/wordclock/ArabicWordClock.jsx (usePrayerTimes — şəhər və növbəti namaz);
//   sxem və 144 pillə: wordclock/arabicTime.js; mətnlər: wordclock/wordClockText.js.
// • Ekran rejimi məscid ekranı üçündür (tam ekran + ekran sönmür).
// • Aşağıdakı cədvəl (saat dörd nümunəsi) statikdir — prerender ilə ilk render eynidir.
// ═══════════════════════════════════════════════════════
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import PageLink from '../components/PageLink'
import ArabicWordClock from '../components/wordclock/ArabicWordClock'
import { AWC_T } from '../components/wordclock/wordClockText'
import { arabicTime } from '../components/wordclock/arabicTime'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import '../styles/ArabicWordClock.css'

// Nümunə cədvəli: 4:00 … 4:55
const EXAMPLE = Array.from({ length: 12 }, (_, i) => ({ m: i * 5, at: arabicTime(4, i * 5) }))

export default function ArabicClockPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(AWC_T, lang, 'en')
  return (
    <div className="awc-page">
      <header className="ui-page-hero awc-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('arabicclock'), lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="arabicclock" size={16} /> <span>{t.how}</span></p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="awc-clock-h">
        <div className="ui-container">
          <h2 id="awc-clock-h" className="ui-sr-only">{t.gridLabel}</h2>
          <ArabicWordClock t={t} lang={lang} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="awc-scheme-h">
        <div className="ui-container">
          <div className="ui-card ui-card--sunken awc-scheme">
            <h2 id="awc-scheme-h" className="awc-scheme__h"><Icon name="info" size={18} /> {t.schemeTitle}</h2>
            <p>{t.schemeLead}</p>
            <div className="awc-scheme__wrap">
              <table className="awc-scheme__table" data-testid="awc-scheme">
                <thead><tr><th scope="col">{t.colTime}</th><th scope="col">{t.colAr}</th><th scope="col">{t.colTr}</th></tr></thead>
                <tbody>
                  {EXAMPLE.map(r => (
                    <tr key={r.m}>
                      <td className="ui-num" dir="ltr">4:{String(r.m).padStart(2, '0')}</td>
                      <td lang="ar" dir="rtl" className="awc-scheme__ar">{r.at.ar}</td>
                      <td dir="ltr" lang="ar-Latn">{r.at.lat}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="awc-scheme__note">{t.note}</p>
            <p><PageLink to="arabic" setPage={setPage} className="ui-link"><Icon name="arabic" size={16} /> {t.course}</PageLink></p>
          </div>
        </div>
      </section>
    </div>
  )
}
