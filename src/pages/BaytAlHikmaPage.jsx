// ═══════════════════════════════════════════════════════
// /bayt-al-hikma — «Beytül-Hikmə və tərcümə hərəkatı»
//
// • Xəritə: components/baytalhikma/BhMap.jsx — sxematik SVG xəritədə kitabların yolu: yunanca, süryanicə, farsca,
//   sanskritcə → ərəbcə (Abbasilər, VIII–X əsr) və ərəbcə → latınca (Toledo, Palermo, XII əsr); hər yol mənbəli nümunədir.
// • Mübahisə: Beytül-Hikmə nə idi — ənənəvi baxış (TDV) və tənqidi baxış (D. Gutas; SEP) yan-yana, neytral; hökm yoxdur.
// • Faktlar mənbəli; alimlərin həyatı təkrarlanmır — /history (elm adamları) bölməsinə keçid.
// • Məlumat və mənbələr: bhData.js; mətnlər: bhText.js (5 əsas dil). Hədis/ayə yoxdur.
// • Prerender = ilk render: birinci kitab (Evklid) seçilib, hərəkət yoxdur.
// ═══════════════════════════════════════════════════════
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import BhMap from '../components/baytalhikma/BhMap'
import BhSources from '../components/baytalhikma/BhSources'
import { BH_T } from '../components/baytalhikma/bhText'
import { BH_SRC, BH_DEBATE, BH_FACTS, srcList } from '../components/baytalhikma/bhData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { pickUi } from '../utils/uiText'
import '../styles/BaytAlHikmaPage.css'

const ALL_SRC = Object.values(BH_SRC)

const RELATED = [
  { page: 'roundcity', title: { az: 'Bağdadın dairəvi şəhəri', en: 'The Round City of Baghdad', ru: 'Круглый город Багдада', ar: 'مدينة بغداد المدوّرة', tr: 'Bağdat’ın yuvarlak şehri' },
    text: { az: '762-ci ilin şəhəri 3D-də addım-addım', en: 'The city of 762, step by step in 3D', ru: 'Город 762 года, шаг за шагом', ar: 'مدينة سنة 762 خطوة خطوة بالأبعاد الثلاثة', tr: '762’nin şehri, 3D’de adım adım' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Elm adamları, o cümlədən Xarəzmi və Kindi', en: 'Scientists, including al-Khwarizmi and al-Kindi', ru: 'Учёные, в том числе аль-Хорезми и аль-Кинди', ar: 'العلماء ومنهم الخوارزمي والكندي', tr: 'Bilim insanları, Hârizmî ve Kindî dahil' } },
  { page: 'bimaristan', title: { az: 'Bimaristan: İslam xəstəxanaları', en: 'The bimaristan: hospitals of the Islamic world', ru: 'Бимаристан: больницы исламского мира', ar: 'البيمارستان: مستشفيات العالم الإسلامي', tr: 'Bîmâristan: İslâm dünyasının hastaneleri' },
    text: { az: 'Dəməşq və Qahirə xəstəxanalarının planı', en: 'Plans of the Damascus and Cairo hospitals', ru: 'Планы больниц Дамаска и Каира', ar: 'مخططا بيمارستاني دمشق والقاهرة', tr: 'Şam ve Kahire hastanelerinin planı' } },
  { page: 'manuscript', title: { az: 'Əlyazma Quran necə hazırlanırdı', en: 'How a manuscript Quran was made', ru: 'Как создавался рукописный Коран', ar: 'كيف كان يُصنع المصحف المخطوط', tr: 'Yazma Mushaf nasıl hazırlanırdı' },
    text: { az: 'Kağız, mürəkkəb, qələm və cild', en: 'Paper, ink, pen and binding', ru: 'Бумага, чернила, калам и переплёт', ar: 'الورق والحبر والقلم والتجليد', tr: 'Kâğıt, mürekkep, kalem ve cilt' } },
  { page: 'books', title: { az: 'Kitablar', en: 'Books', ru: 'Книги', ar: 'الكتب', tr: 'Kitaplar' },
    text: { az: 'Saytın kitabxanası', en: 'The site’s library', ru: 'Библиотека сайта', ar: 'مكتبة الموقع', tr: 'Sitenin kütüphanesi' } },
  { page: 'silkroad', title: { az: 'İpək yolu', en: 'The Silk Road', ru: 'Шёлковый путь', ar: 'طريق الحرير', tr: 'İpek Yolu' },
    text: { az: 'Şəhərlər, məscidlər və karvansaralar xəritədə', en: 'Cities, mosques and caravanserais on a map', ru: 'Города, мечети и караван-сараи на карте', ar: 'المدن والمساجد والخانات على الخريطة', tr: 'Haritada şehirler, camiler ve kervansaraylar' } },
]

export default function BaytAlHikmaPage({ setPage }) {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(BH_T, lang, 'en')
  const historyHref = pathFor('history', lang)
  return (
    <div className="bh-page">
      <header className="ui-page-hero bh-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('baytalhikma') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="touch" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="bh-map-h">
        <div className="ui-container">
          <h2 id="bh-map-h" className="ui-title ui-title--sm">{t.mapTitle}</h2>
          <BhMap t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bh-debate-h">
        <div className="ui-container">
          <h2 id="bh-debate-h" className="ui-title ui-title--sm">{t.debateTitle}</h2>
          <p className="bh-lead">{t.debateLead}</p>
          <ul className="bh-debate" data-testid="bh-debate">
            {BH_DEBATE.map(d => (
              <li key={d.id} className={`ui-card bh-view bh-view--${d.id}`} data-view={d.id}>
                <h3 className="bh-view__h">{t.debate[d.id].name}</h3>
                <p>{t.debate[d.id].text}</p>
                <p className="bh-panel__note">{t.debate[d.id].note}</p>
                <BhSources items={srcList(d.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bh-facts-h">
        <div className="ui-container">
          <h2 id="bh-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="bh-facts" data-testid="bh-facts">
            {BH_FACTS.map(f => (
              <li key={f.id} className="ui-card bh-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <BhSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
          <p>
            <a href={historyHref} className="bh-link" data-testid="bh-history-link"
              onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(historyHref) } }}>
              <Icon name="history" size={16} /> {t.scholarsLink}
            </a>
          </p>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bh-src-h">
        <div className="ui-container">
          <h2 id="bh-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="bh-srclist" data-testid="bh-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken bh-about" aria-labelledby="bh-about-h">
            <h2 id="bh-about-h" className="bh-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bh-rel-h">
        <div className="ui-container">
          <h2 id="bh-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
