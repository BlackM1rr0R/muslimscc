// ═══════════════════════════════════════════════════════
// /dome-acoustics — "Günbəzin akustikası": saytın azanı üç məkanda (WebAudio, sintetik IR)
//
// • Pleyer və şəkil: components/domeacoustics/DomeAcoustics.jsx (yalnız düymə ilə səslənir).
// • Mətnlər: components/domeacoustics/domeAcousticsText.js (5 əsas dil; statik blok seo-body.mjs-də).
// ═══════════════════════════════════════════════════════
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import DomeAcoustics from '../components/domeacoustics/DomeAcoustics'
import { DA_T } from '../components/domeacoustics/domeAcousticsText'
import { navGroupLabel } from '../data/navigation'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import '../styles/DomeAcoustics.css'

const RELATED = [
  { page: 'underdome', title: { az: 'Günbəzin altında', en: 'Under the dome', ru: 'Под куполом', ar: 'تحت القبّة', tr: 'Kubbenin altında' },
    text: { az: 'Səlimiyyə və Süleymaniyyə günbəzlərinə aşağıdan baxış', en: 'Looking up into the Selimiye and Süleymaniye domes', ru: 'Взгляд снизу на купола Селимие и Сулеймание', ar: 'نظرة من الأسفل إلى قبّتي السليمية والسليمانية', tr: 'Selimiye ve Süleymaniye kubbelerine alttan bakış' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Elm və ixtiralar, işləyən usturlab', en: 'Science and inventions, a working astrolabe', ru: 'Наука и изобретения, работающая астролябия', ar: 'العلوم والاختراعات وأسطرلاب يعمل', tr: 'Bilim ve icatlar, çalışan usturlap' } },
  { page: 'sinequadrant', title: { az: 'Sinus rübü', en: 'The sine quadrant', ru: 'Синус-квадрант', ar: 'الربع المجيّب', tr: 'Rubu tahtası' },
    text: { az: 'Müvəqqitin aləti ilə bugünkü əsr vaxtı', en: 'Today’s Asr with the muwaqqit’s instrument', ru: 'Сегодняшний аср инструментом муваккита', ar: 'عصر اليوم بآلة الموقّت', tr: 'Muvakkitin aletiyle bugünkü ikindi' } },
  { page: 'adhanreach', title: { az: 'Azanın səsi şəhərdə', en: 'The adhan across the city', ru: 'Азан над городом', ar: 'صوت الأذان في المدينة', tr: 'Ezanın sesi şehirde' },
    text: { az: 'Səsgücləndiricidən əvvəl azan nə qədər uzağa çatırdı', en: 'How far the adhan carried before loudspeakers', ru: 'Как далеко был слышен азан до громкоговорителей', ar: 'إلى أيّ مدى كان يصل الأذان قبل مكبّرات الصوت', tr: 'Hoparlörden önce ezan ne kadar uzağa ulaşırdı' } },
  { page: 'spatialadhan', title: { az: 'Azan qulaqlıqda: 3D səs', en: 'The adhan in headphones: 3D sound', ru: 'Азан в наушниках: объёмный звук', ar: 'الأذان في السمّاعات: صوت ثلاثي الأبعاد', tr: 'Ezan kulaklıkta: 3D ses' },
    text: { az: 'Məscid planında gəzin — azan minarənin olduğu tərəfdən gəlir', en: 'Walk a mosque plan — the adhan comes from the minaret’s side', ru: 'Пройдите по плану мечети — азан звучит со стороны минарета', ar: 'تنقّل على مخطّط مسجد فيأتي الأذان من جهة المئذنة', tr: 'Cami planında gezin, ezan minarenin tarafından gelir' } },
  { page: 'mosques', title: { az: 'Yaxınlıqdakı məscidlər', en: 'Mosques near me', ru: 'Мечети рядом', ar: 'المساجد القريبة', tr: 'Yakındaki camiler' },
    text: { az: 'Xəritədə ən yaxın məscidlər', en: 'The nearest mosques on a map', ru: 'Ближайшие мечети на карте', ar: 'أقرب المساجد على الخريطة', tr: 'Haritada en yakın camiler' } },
  { page: 'prayer', title: { az: 'Namaz vaxtları', en: 'Prayer times', ru: 'Время намаза', ar: 'مواقيت الصلاة', tr: 'Namaz vakitleri' },
    text: { az: 'Azan vaxtları və azan səsi', en: 'Adhan times and the adhan sound', ru: 'Время азана и звук азана', ar: 'أوقات الأذان وصوته', tr: 'Ezan vakitleri ve ezan sesi' } },
]

export default function DomeAcousticsPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(DA_T, lang, 'en')
  return (
    <div className="da-page">
      <header className="ui-page-hero da-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel('knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="domeacoustics" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight">
        <div className="ui-container">
          <DomeAcoustics t={t} lang={lang} />
        </div>
      </section>

      <section className="ui-section ui-section--tight">
        <div className="ui-container">
          <aside className="ui-card ui-card--sunken da-explain" aria-labelledby="da-ex-h">
            <h2 id="da-ex-h" className="da-explain__h"><Icon name="info" size={18} /> {t.explainTitle}</h2>
            {t.explain.map((p, i) => <p key={i}>{p}</p>)}
            <h3 className="da-explain__h3">{t.madeTitle}</h3>
            <p>{t.made}</p>
            <p className="da-explain__src">{t.source}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="da-rel-h">
        <div className="ui-container">
          <h2 id="da-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
