// ═══════════════════════════════════════════════════════
// /spatial-adhan — «Azan qulaqlıqda: 3D səs»: sxematik məscid planı, gəzən dinləyici (WebAudio HRTF)
// (/adhan-reach — şəhərdə məsafə, /dome-acoustics — məkanda əks-səda; burada istiqamət)
//
// • Plan və pleyer: components/spatialadhan/SpatialAdhan.jsx (yalnız düymə ilə səslənir).
// • Mətnlər: components/spatialadhan/spatialText.js (5 əsas dil; statik blok seo-body.mjs-də).
// ═══════════════════════════════════════════════════════
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import SpatialAdhan from '../components/spatialadhan/SpatialAdhan'
import { SA_T } from '../components/spatialadhan/spatialText'
import { navGroupLabel } from '../data/navigation'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import '../styles/SpatialAdhan.css'

const RELATED = [
  { page: 'adhanreach', title: { az: 'Azanın səsi şəhərdə', en: 'The adhan across the city', ru: 'Азан над городом', ar: 'صوت الأذان في المدينة', tr: 'Ezanın sesi şehirde' },
    text: { az: 'Səsgücləndiricidən əvvəl azan nə qədər uzağa çatırdı', en: 'How far the adhan carried before loudspeakers', ru: 'Как далеко был слышен азан до громкоговорителей', ar: 'إلى أيّ مدى كان يصل الأذان قبل مكبّرات الصوت', tr: 'Hoparlörden önce ezan ne kadar uzağa ulaşırdı' } },
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' },
    text: { az: 'Eyni azan məscidin içində: həyət, kiçik məscid, böyük günbəz', en: 'The same adhan inside: a courtyard, a small mosque, a great dome', ru: 'Тот же азан внутри: двор, малая мечеть, большой купол', ar: 'الأذان نفسه في الداخل: صحن ومسجد صغير وقبة كبيرة', tr: 'Aynı ezan içeride: avlu, küçük mescit, büyük kubbe' } },
  { page: 'prayer', title: { az: 'Namaz vaxtları', en: 'Prayer times', ru: 'Время намаза', ar: 'مواقيت الصلاة', tr: 'Namaz vakitleri' },
    text: { az: 'Azan vaxtları və azan səsi', en: 'Adhan times and the adhan sound', ru: 'Время азана и звук азана', ar: 'أوقات الأذان وصوته', tr: 'Ezan vakitleri ve ezan sesi' } },
]

export default function SpatialAdhanPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(SA_T, lang, 'en')
  return (
    <div className="sad-page">
      <header className="ui-page-hero sad-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel('knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="spatialadhan" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="sad-plan-h">
        <div className="ui-container">
          <h2 id="sad-plan-h" className="ui-title ui-title--sm">{t.planTitle}</h2>
          <SpatialAdhan t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight">
        <div className="ui-container">
          <aside className="ui-card ui-card--sunken sad-explain" aria-labelledby="sad-model-h" data-testid="sad-model">
            <h2 id="sad-model-h" className="sad-explain__h"><Icon name="info" size={18} /> {t.modelTitle}</h2>
            {t.model.map((p, i) => <p key={i}>{p}</p>)}
            <p className="sad-explain__src">{t.source}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="sad-rel-h">
        <div className="ui-container">
          <h2 id="sad-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
