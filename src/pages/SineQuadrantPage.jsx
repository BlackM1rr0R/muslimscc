// ═══════════════════════════════════════════════════════
// /sine-quadrant — "Müvəqqitin aləti: Sinus rübü" (rubʿ al-mujayyab)
//
// • Alət: components/sinequadrant/SineQuadrant.jsx (SVG + addım-addım əsr + sərbəst rejim).
// • Mətnlər: components/sinequadrant/sineQuadrantText.js (5 əsas dil; statik blok seo-body.mjs-də).
// • Şəhər və məzhəb yalnız mount-dan sonra oxunur (prerender = ilk render).
// ═══════════════════════════════════════════════════════
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import SineQuadrant from '../components/sinequadrant/SineQuadrant'
import { SQ_T } from '../components/sinequadrant/sineQuadrantText'
import { navGroupLabel } from '../data/navigation'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import '../styles/SineQuadrant.css'

const RELATED = [
  { page: 'prayer', title: { az: 'Namaz vaxtları', en: 'Prayer times', ru: 'Время намаза', ar: 'مواقيت الصلاة', tr: 'Namaz vakitleri' },
    text: { az: 'Şəhərinizin bugünkü cədvəli və əsrin kölgəsi', en: 'Today’s timetable for your city and the shadow of Asr', ru: 'Расписание вашего города и тень асра', ar: 'جدول مدينتك اليوم وظلّ العصر', tr: 'Şehrinizin bugünkü takvimi ve ikindinin gölgesi' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Elm tarixi və işləyən usturlab', en: 'History of science and a working astrolabe', ru: 'История науки и работающая астролябия', ar: 'تاريخ العلوم وأسطرلاب يعمل', tr: 'Bilim tarihi ve çalışan usturlap' } },
  { page: 'qibla', title: { az: 'Qiblə', en: 'Qibla', ru: 'Кибла', ar: 'القبلة', tr: 'Kıble' },
    text: { az: 'Qiblə istiqaməti və Günəşlə qiblə', en: 'The qibla direction and the qibla by the Sun', ru: 'Направление киблы и кибла по Солнцу', ar: 'اتجاه القبلة والقبلة بالشمس', tr: 'Kıble yönü ve Güneş’le kıble' } },
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' },
    text: { az: 'Azan həyətdə, kiçik məsciddə və böyük günbəz altında', en: 'The adhan in a courtyard, a small mosque and under a great dome', ru: 'Азан во дворе, в малой мечети и под большим куполом', ar: 'الأذان في الصحن والمسجد الصغير وتحت القبة الكبيرة', tr: 'Ezan avluda, küçük mescitte ve büyük kubbenin altında' } },
  { page: 'astrolabe', title: { az: 'Usturlab', en: 'The astrolabe', ru: 'Астролябия', ar: 'الأسطرلاب', tr: 'Usturlap' },
    text: { az: 'Ulduzun hündürlüyündən vaxtı tapın: lövhə, örümçək, alidada', en: 'Find the time from a star’s altitude: plate, rete, alidade', ru: 'Время по высоте звезды: тимпан, «паук», алидада', ar: 'اعرف الوقت من ارتفاع نجم: الصفيحة والعنكبوت والعضادة', tr: 'Yıldızın yüksekliğinden saati bulun: levha, örümcek, alidat' } },
  { page: 'ulughbeg', title: { az: 'Uluğbəy rəsədxanası', en: 'Ulugh Beg’s observatory', ru: 'Обсерватория Улугбека', ar: 'مرصد أولغ بك', tr: 'Uluğ Bey Rasathanesi' },
    text: { az: 'Günorta işığı ilin gününü göstərir', en: 'The noon light shows the day of the year', ru: 'Полуденный свет показывает день года', ar: 'ضوء الظهيرة يبيّن يوم السنة', tr: 'Öğle ışığı yılın gününü gösterir' } },
]

export default function SineQuadrantPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(SQ_T, lang, 'en')
  return (
    <div className="sq-page">
      <header className="ui-page-hero sq-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel('knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="sinequadrant" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight">
        <div className="ui-container">
          <SineQuadrant t={t} lang={lang} />
        </div>
      </section>

      <section className="ui-section ui-section--tight">
        <div className="ui-container">
          <aside className="ui-card ui-card--sunken sq-hist" aria-labelledby="sq-hist-h">
            <h2 id="sq-hist-h" className="sq-hist__h"><Icon name="history" size={18} /> {t.histTitle}</h2>
            {t.hist.map((p, i) => <p key={i}>{p}</p>)}
            <p className="sq-hist__note">{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="sq-rel-h">
        <div className="ui-container">
          <h2 id="sq-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
