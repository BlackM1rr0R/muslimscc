// ═══════════════════════════════════════════════════════
// /hejaz-railway — «Hicaz dəmir yolu: Dəməşqdən Mədinəyə» (1900–1908)
//
// • Xəritə: components/hejaz/HejazExplore.jsx + HejazMap.jsx — tikinti ili düymələri (1900 → 1908, TDV),
//   «Qatarı yola sal» (xətt boyunca qatar işarəsi; azaldılmış hərəkətdə dərhal son stansiya), stansiya paneli.
// • Karvan və qatar: HejazCompare.jsx — eyni miqyaslı zolaqlar, yalnız mənbədəki rəqəmlər (fərqlər açıq yazılır).
// • Faktlar və «Bu gün nə qalıb»: hejazData.js; mətnlər: hejazText.js (5 əsas dil).
// • Neytral tarix: siyasi qiymət yoxdur. Xəritədə canlı varlıq yoxdur (yalnız xətt və qatar).
// • Prerender = ilk render: 1908, qatar Dəməşqdə, zolaqlar tam, birinci stansiya/yer seçilib.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import HejazExplore from '../components/hejaz/HejazExplore'
import HejazCompare from '../components/hejaz/HejazCompare'
import HejazToday from '../components/hejaz/HejazToday'
import HjSources from '../components/hejaz/HjSources'
import { HJ_T } from '../components/hejaz/hejazText'
import { HJ_SRC, HJ_FACTS, srcList } from '../components/hejaz/hejazData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/HejazRailwayPage.css'

const ALL_SRC = Object.values(HJ_SRC)

const RELATED = [
  { page: 'caravanserai', title: { az: 'Karvansara', en: 'The caravanserai', ru: 'Караван-сарай', ar: 'الخان', tr: 'Kervansaray' },
    text: { az: 'Karvan yolunda dayanacaq-dayanacaq', en: 'Stop by stop along a caravan road', ru: 'От стоянки к стоянке по караванному пути', ar: 'محطةً بعد محطة على طريق القوافل', tr: 'Kervan yolunda durak durak' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslâm tarihi' },
    text: { az: 'Zaman xətti və əsas hadisələr', en: 'Timeline and key events', ru: 'Хронология и главные события', ar: 'الخط الزمني وأهم الأحداث', tr: 'Zaman çizelgesi ve önemli olaylar' } },
  { page: 'holyplaces', title: { az: 'Müqəddəs yerlər', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal mekânlar' },
    text: { az: 'Məkkə, Mədinə və Qüds', en: 'Makkah, Medina and Jerusalem', ru: 'Мекка, Медина и Иерусалим', ar: 'مكة والمدينة والقدس', tr: 'Mekke, Medine ve Kudüs' } },
]

export default function HejazRailwayPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(HJ_T, lang, 'en')
  return (
    <div className="hj-page">
      <header className="ui-page-hero hj-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('hejazrailway') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="bolt" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="hj-map-h">
        <div className="ui-container">
          <h2 id="hj-map-h" className="ui-title ui-title--sm">{t.mapTitle}</h2>
          <HejazExplore t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hj-cmp-h">
        <div className="ui-container">
          <h2 id="hj-cmp-h" className="ui-title ui-title--sm">{t.compareTitle}</h2>
          <p className="hj-lead">{t.compareLead}</p>
          <HejazCompare t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hj-facts-h">
        <div className="ui-container">
          <h2 id="hj-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="hj-facts" data-testid="hj-facts">
            {HJ_FACTS.map(f => (
              <li key={f.id} className="ui-card hj-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <HjSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hj-today-h">
        <div className="ui-container">
          <h2 id="hj-today-h" className="ui-title ui-title--sm">{t.todayTitle}</h2>
          <p className="hj-lead">{t.todayLead}</p>
          <HejazToday t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hj-src-h">
        <div className="ui-container">
          <h2 id="hj-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="hj-srclist" data-testid="hj-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken hj-about" aria-labelledby="hj-about-h">
            <h2 id="hj-about-h" className="hj-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hj-rel-h">
        <div className="ui-container">
          <h2 id="hj-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
