// ═══════════════════════════════════════════════════════
// /adhan-reach — «Azanın səsi şəhərdə»: səsgücləndiricidən əvvəl azan şəhərə necə yayılırdı
// (/dome-acoustics səhifəsinin davamı: orada məkanın içi, burada şəhər)
//
// • Model, şəkil və pleyer: components/adhanreach/AdhanReach.jsx (yalnız düymə ilə səslənir).
// • Mətnlər və mənbələr: components/adhanreach/adhanReachText.js (5 əsas dil).
// • Tarixi qeydlərin hər birinin altında mənbə linkləri var.
// ═══════════════════════════════════════════════════════
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import AdhanReach from '../components/adhanreach/AdhanReach'
import { AR_T, AR_SOURCES, AR_NOTE_SOURCES, AR_MODEL_SOURCES } from '../components/adhanreach/adhanReachText'
import { navGroupLabel } from '../data/navigation'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import '../styles/AdhanReach.css'

const RELATED = [
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' },
    text: { az: 'Eyni azan məscidin içində: həyət, kiçik məscid, böyük günbəz', en: 'The same adhan inside: a courtyard, a small mosque, a great dome', ru: 'Тот же азан внутри: двор, малая мечеть, большой купол', ar: 'الأذان نفسه في الداخل: صحن ومسجد صغير وقبة كبيرة', tr: 'Aynı ezan içeride: avlu, küçük mescit, büyük kubbe' } },
  { page: 'spatialadhan', title: { az: 'Azan qulaqlıqda: 3D səs', en: 'The adhan in headphones: 3D sound', ru: 'Азан в наушниках: объёмный звук', ar: 'الأذان في السمّاعات: صوت ثلاثي الأبعاد', tr: 'Ezan kulaklıkta: 3D ses' },
    text: { az: 'Məscid planında gəzin — azan minarənin olduğu tərəfdən gəlir', en: 'Walk a mosque plan — the adhan comes from the minaret’s side', ru: 'Пройдите по плану мечети — азан звучит со стороны минарета', ar: 'تنقّل على مخطّط مسجد فيأتي الأذان من جهة المئذنة', tr: 'Cami planında gezin, ezan minarenin tarafından gelir' } },
  { page: 'prayer', title: { az: 'Namaz vaxtları', en: 'Prayer times', ru: 'Время намаза', ar: 'مواقيت الصلاة', tr: 'Namaz vakitleri' },
    text: { az: 'Azan vaxtları və azan səsi', en: 'Adhan times and the adhan sound', ru: 'Время азана и звук азана', ar: 'أوقات الأذان وصوته', tr: 'Ezan vakitleri ve ezan sesi' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Elm və ixtiralar, memarlıq', en: 'Science, inventions and architecture', ru: 'Наука, изобретения и архитектура', ar: 'العلوم والاختراعات والعمارة', tr: 'Bilim, icatlar ve mimari' } },
  { page: 'mosques', title: { az: 'Yaxınlıqdakı məscidlər', en: 'Mosques near me', ru: 'Мечети рядом', ar: 'المساجد القريبة', tr: 'Yakındaki camiler' },
    text: { az: 'Xəritədə ən yaxın məscidlər', en: 'The nearest mosques on a map', ru: 'Ближайшие мечети на карте', ar: 'أقرب المساجد على الخريطة', tr: 'Haritada en yakın camiler' } },
]

function Sources({ ids, label }) {
  return (
    <p className="ar-notes__src">
      <span>{label}: </span>
      {ids.map((id, i) => {
        const s = AR_SOURCES[id]
        return (
          <span key={id}>
            {i > 0 && ' · '}
            {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" lang={s.lang || 'en'} dir="ltr">{s.label}</a> : <cite lang={s.lang || 'en'} dir="ltr">{s.label}</cite>}
          </span>
        )
      })}
    </p>
  )
}

export default function AdhanReachPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(AR_T, lang, 'en')
  return (
    <div className="ar-page">
      <header className="ui-page-hero ar-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel('knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="adhanreach" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight">
        <div className="ui-container">
          <AdhanReach t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight">
        <div className="ui-container">
          <aside className="ui-card ui-card--sunken ar-explain" aria-labelledby="ar-model-h">
            <h2 id="ar-model-h" className="ar-explain__h"><Icon name="info" size={18} /> {t.modelTitle}</h2>
            {t.model.map((p, i) => <p key={i}>{p}</p>)}
            <p className="ar-explain__muted">{t.assumptions}</p>
            <Sources ids={AR_MODEL_SOURCES} label={t.modelSources} />
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="ar-hist-h">
        <div className="ui-container">
          <h2 id="ar-hist-h" className="ui-title ui-title--sm">{t.histTitle}</h2>
          <ol className="ar-notes" data-testid="ar-notes">
            {t.notes.map((n, i) => (
              <li key={i} className="ui-card ar-notes__item">
                <h3 className="ar-notes__h">{n.h}</h3>
                <p>{n.p}</p>
                <Sources ids={AR_NOTE_SOURCES[i]} label={t.sourcesLabel} />
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="ar-rel-h">
        <div className="ui-container">
          <h2 id="ar-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
