// ═══════════════════════════════════════════════════════
// /square-kufic — «Kvadrat kufi qurucusu: bənnai kərpic yazısı»
//
// • Qurucu: components/squarekufic/KufiEditor.jsx — 15…25 şəbəkə, kaşı/kərpic, 4 qat dönmə simmetriyası,
//   «الله», «محمد», «لا إله إلا الله» sxematik nümunələri (kufiGrid.js), SVG/PNG ixracı (yalnız brauzerdə).
// • /name-in-arabic (adın xətti, şriftlə) və /quotes (PatternStudio — girih ulduzları) başqa işdir; burada
//   yalnız kvadrat kufi şəbəkəsi — həmin səhifələrə keçid var, təkrar yoxdur.
// • Məlumat və mənbələr: kufiData.js; mətnlər: kufiText.js (5 əsas dil). Canlı varlıq təsviri yoxdur.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import KufiEditor from '../components/squarekufic/KufiEditor'
import AsSources from '../components/astrolabe/AsSources'
import { KF_T } from '../components/squarekufic/kufiText'
import { KF_SRC, KF_ABOUT, KF_PLACES, srcList } from '../components/squarekufic/kufiData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/SquareKuficPage.css'

const ALL_SRC = Object.values(KF_SRC)

const RELATED = [
  { page: 'namecalligraphy', title: { az: 'Adım ərəb xəttilə', en: 'My name in Arabic', ru: 'Моё имя по-арабски', ar: 'اسمي بالخط العربي', tr: 'Adım Arap hattıyla' },
    text: { az: 'Adınızı nəsx, rüq‘ə və kufi ilə yazın', en: 'Write your name in Naskh, Ruqʿah and Kufi', ru: 'Напишите имя насхом, рук‘а и куфи', ar: 'اكتب اسمك بالنسخ والرقعة والكوفي', tr: 'Adınızı nesih, rika ve kûfî ile yazın' } },
  { page: 'quotes', title: { az: 'İslam həndəsi naxışı', en: 'Islamic geometric pattern', ru: 'Исламский геометрический орнамент', ar: 'زخرفة هندسية إسلامية', tr: 'İslami geometrik desen' },
    text: { az: 'Səkkiz və onikiguşəli ulduzlar pərgarla', en: 'Eight- and twelve-pointed stars with a compass', ru: 'Восьми- и двенадцатиконечные звёзды циркулем', ar: 'نجوم ثمانية واثنا عشرية بالفرجار', tr: 'Sekiz ve on iki köşeli yıldızlar pergelle' } },
  { page: 'sandwriting', title: { az: 'Qumda yazı', en: 'Writing in sand', ru: 'Письмо на песке', ar: 'الكتابة على الرمل', tr: 'Kuma yazı' },
    text: { az: 'Barmaqla yazın, külək silsin', en: 'Write with a finger, let the wind erase it', ru: 'Пишите пальцем, ветер сотрёт', ar: 'اكتب بإصبعك ودع الريح تمحو', tr: 'Parmakla yazın, rüzgâr silsin' } },
  { page: 'muqarnas', title: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' },
    text: { az: 'Baş qapıların pilləli tağları', en: 'The stepped vaults of the great portals', ru: 'Ступенчатые своды порталов', ar: 'العقود المتدرّجة في البوابات', tr: 'Taçkapıların kademeli kavsaraları' } },
  { page: 'mihrab', title: { az: 'Mehrab və qiblə', en: 'The mihrab and the qibla', ru: 'Михраб и кибла', ar: 'المحراب والقبلة', tr: 'Mihrap ve kıble' },
    text: { az: 'İran kaşısı üslubunda mehrab', en: 'A mihrab in the Iranian tile style', ru: 'Михраб в иранском изразцовом стиле', ar: 'محراب على طراز البلاط الإيراني', tr: 'İran çinisi üslubunda mihrap' } },
]

export default function SquareKuficPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(KF_T, lang, 'en')
  return (
    <div className="kf-page">
      <header className="ui-page-hero kf-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('squarekufic') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="squarekufic" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="kf-ed-h">
        <div className="ui-container">
          <h2 id="kf-ed-h" className="ui-title ui-title--sm">{t.editorTitle}</h2>
          <KufiEditor t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="kf-about-h">
        <div className="ui-container">
          <h2 id="kf-about-h" className="ui-title ui-title--sm">{t.aboutTitle}</h2>
          <ul className="kf-about" data-testid="kf-about">
            {KF_ABOUT.map(a => (
              <li key={a.id} className="kf-about__item" data-about={a.id}>
                <p>{t.about[a.id]}</p>
                <AsSources items={srcList(a.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="kf-places-h">
        <div className="ui-container">
          <h2 id="kf-places-h" className="ui-title ui-title--sm">{t.placesTitle}</h2>
          <ol className="kf-places" data-testid="kf-places">
            {KF_PLACES.map(p => (
              <li key={p.id} className="ui-card kf-place" data-place={p.id}>
                <p className="kf-place__years ui-num">{p.years}</p>
                <h3>{t.places[p.id].name}</h3>
                <p>{t.places[p.id].text}</p>
                <AsSources items={srcList(p.src)} title={t.sources} />
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="kf-src-h">
        <div className="ui-container">
          <h2 id="kf-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="as-srclist" data-testid="kf-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken kf-note-card" aria-labelledby="kf-note-h">
            <h2 id="kf-note-h" className="kf-note-card__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="kf-rel-h">
        <div className="ui-container">
          <h2 id="kf-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
