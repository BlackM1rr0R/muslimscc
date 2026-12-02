// ═══════════════════════════════════════════════════════
// /astrolabe — «Usturlab: ulduzla vaxtı tapmaq»
//
// • Alət: components/astrolabe/AstrolabeLab.jsx (+ AstrolabeFront / AstrolabeBack SVG) — lövhə 4 enlik üçün
//   (Bakı, Məkkə, İstanbul, Qahirə) real stereoqrafik proyeksiya ilə (astroMath.js), fırlanan örümçək, xətkeş,
//   arxada alidada. Rejimlər: ulduzla vaxt (addım-addım), zöhr və əsr (yalnız tarixi nümayiş), sərbəst.
// • /history-dəki «İşləyən usturlab» (components/Astrolabe.jsx) istifadəçinin öz enliyi və «indi» üçündür;
//   bu səhifə tapşırıq axını, hissələr, ulduz adları, tarix və muzey usturlablarıdır — /sine-quadrant ilə qarşılıqlı keçid.
// • Məlumat və mənbələr: astroData.js; mətnlər: astroText.js (5 əsas dil). Canlı varlıq təsviri yoxdur.
// • Prerender = ilk render: Bakı, «ulduzla vaxt», 1-ci addım, sabit tarix (15 yanvar).
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import AstrolabeLab from '../components/astrolabe/AstrolabeLab'
import AsSources from '../components/astrolabe/AsSources'
import { AS_T } from '../components/astrolabe/astroText'
import { AS_SRC, AS_STARS, AS_PARTS, AS_HISTORY, AS_MUSEUM, AS_MUSEUM_SRC, srcList } from '../components/astrolabe/astroData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/AstrolabePage.css'

const ALL_SRC = Object.values(AS_SRC)
const PART_ICONS = { mater: 'clock', plate: 'compass', rete: 'star', rule: 'arrow', alidade: 'search' }

const RELATED = [
  { page: 'sinequadrant', title: { az: 'Sinus rübü', en: 'The sine quadrant', ru: 'Синус-квадрант', ar: 'الربع المجيّب', tr: 'Rubu tahtası' },
    text: { az: 'Müvəqqitin digər aləti: əsr addım-addım', en: 'The timekeeper’s other instrument: Asr step by step', ru: 'Другой инструмент муваккита: аср шаг за шагом', ar: 'أداة الموقّت الأخرى: العصر خطوة خطوة', tr: 'Muvakkitin öbür aleti: ikindi adım adım' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Öz enliyiniz üçün «indi»ni göstərən usturlab', en: 'An astrolabe showing “now” for your own latitude', ru: 'Астролябия, показывающая «сейчас» для вашей широты', ar: 'أسطرلاب يُظهر «الآن» لخط عرضك', tr: 'Kendi enleminiz için «şimdi»yi gösteren usturlap' } },
  { page: 'qibla', title: { az: 'Qiblə', en: 'Qibla', ru: 'Кибла', ar: 'القبلة', tr: 'Kıble' },
    text: { az: 'Qiblə istiqaməti və ulduzlarla qiblə', en: 'The qibla direction and the qibla by the stars', ru: 'Направление киблы и кибла по звёздам', ar: 'اتجاه القبلة والقبلة بالنجوم', tr: 'Kıble yönü ve yıldızlarla kıble' } },
  { page: 'mihrab', title: { az: 'Mehrab və qiblə', en: 'The mihrab and the qibla', ru: 'Михраб и кибла', ar: 'المحراب والقبلة', tr: 'Mihrap ve kıble' },
    text: { az: 'Qiblə tarixdə necə tapılırdı', en: 'How the qibla was found in history', ru: 'Как определяли киблу в истории', ar: 'كيف عُرفت القبلة في التاريخ', tr: 'Kıble tarihte nasıl bulunurdu' } },
  { page: 'ulughbeg', title: { az: 'Uluğbəy rəsədxanası', en: 'Ulugh Beg’s observatory', ru: 'Обсерватория Улугбека', ar: 'مرصد أولغ بك', tr: 'Uluğ Bey Rasathanesi' },
    text: { az: 'Günorta işığı ilin gününü göstərir', en: 'The noon light shows the day of the year', ru: 'Полуденный свет показывает день года', ar: 'ضوء الظهيرة يبيّن يوم السنة', tr: 'Öğle ışığı yılın gününü gösterir' } },
]

export default function AstrolabePage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(AS_T, lang, 'en')
  return (
    <div className="as-page">
      <header className="ui-page-hero as-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('astrolabe') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="astrolabe" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="as-lab-h">
        <div className="ui-container">
          <h2 id="as-lab-h" className="ui-title ui-title--sm">{t.labTitle}</h2>
          <AstrolabeLab t={t} lang={lang} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="as-parts-h">
        <div className="ui-container">
          <h2 id="as-parts-h" className="ui-title ui-title--sm">{t.partsTitle}</h2>
          <ul className="as-parts" data-testid="as-parts">
            {AS_PARTS.map(id => (
              <li key={id} className="ui-card as-part" data-part={id}>
                <h3><Icon name={PART_ICONS[id]} size={18} /> {t.parts[id].name}</h3>
                <p>{t.parts[id].text}</p>
              </li>
            ))}
          </ul>
          <AsSources items={srcList(['tdvUsturlap'])} title={t.sources} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="as-stars-h">
        <div className="ui-container">
          <h2 id="as-stars-h" className="ui-title ui-title--sm">{t.starsTitle}</h2>
          <p className="as-lead">{t.starsLead}</p>
          <ul className="as-stars" data-testid="as-stars">
            {AS_STARS.map(s => (
              <li key={s.id} className="as-starrow" data-star={s.id}>
                <span className="as-starrow__ar ui-arabic" lang="ar" dir="rtl">{s.ar}</span>
                {lang !== 'ar' && <span className="as-starrow__tr">{t.starTr[s.id]}</span>}
                <span className="as-starrow__intl"><bdi lang="en">{s.intl}</bdi></span>
              </li>
            ))}
          </ul>
          <AsSources items={srcList(['wStarNames'])} title={t.sources} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="as-hist-h">
        <div className="ui-container">
          <h2 id="as-hist-h" className="ui-title ui-title--sm">{t.histTitle}</h2>
          <ul className="as-cards" data-testid="as-hist">
            {AS_HISTORY.map(h => (
              <li key={h.id} className="ui-card as-card" data-hist={h.id}>
                <h3>{t.hist[h.id].name}</h3>
                {/\d/.test(h.years) && <p className="as-card__meta ui-num" data-testid="as-hist-years">{h.years}</p>}
                <p>{t.hist[h.id].text}</p>
                <AsSources items={srcList(h.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="as-mus-h">
        <div className="ui-container">
          <h2 id="as-mus-h" className="ui-title ui-title--sm">{t.museumTitle}</h2>
          <p className="as-lead">{t.museumLead}</p>
          <AsSources items={srcList(AS_MUSEUM_SRC)} title={t.sources} />
          <ul className="as-cards" data-testid="as-museum">
            {AS_MUSEUM.map(x => (
              <li key={x.id} className="ui-card as-card" data-obj={x.id}>
                <h3>{t.museum[x.id].name}</h3>
                <p className="as-card__meta">{t.museum[x.id].place} · {t.museums[x.museum]} · <bdi lang="en" className="ui-num">{x.inv}</bdi></p>
                <p>{t.museum[x.id].text}</p>
                <AsSources items={srcList(x.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="as-src-h">
        <div className="ui-container">
          <h2 id="as-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="as-srclist" data-testid="as-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken as-about" aria-labelledby="as-about-h">
            <h2 id="as-about-h" className="as-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="as-rel-h">
        <div className="ui-container">
          <h2 id="as-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
