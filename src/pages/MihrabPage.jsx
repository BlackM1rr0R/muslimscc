// ═══════════════════════════════════════════════════════
// /mihrab — «Mehrab və qiblə»
//
// • Qurucu: components/mihrab/MihrabBuilder.jsx + MihrabArt.jsx — 4 üslub (erkən mərmər, Məmlük, Osmanlı
//   müqərnəsli, İran kaşı), 8 addım (divar → niş → sütun → tağ → yarımgünbəz → çərçivə → yazı → təpəlik),
//   yuxarıdan plan; yazı addımında mehrablarda tez-tez yazılan iki ayə (saytın Quran mətni, generator).
// • Qiblə: components/mihrab/QiblaRegions.jsx — ənənəvi istiqamət (Günəş, Qütb ulduzu, Süheyl) və
//   bugünkü böyük dairə hesabı (utils/rasdQibla.js — /qibla ilə eyni düstur; ayrıca kalkulyator yoxdur,
//   /qibla və /sine-quadrant keçidləri var). QiblaCases.jsx — mənbədə qeyd olunan fərqli istiqamətlər.
// • Məlumat və mənbələr: components/mihrab/mihrabData.js; mətnlər: mihrabText.js (5 əsas dil).
// • Prerender = ilk render: erkən üslub, 1-ci addım, birinci bölgə, Qahirə; tərcümə mount-dan sonra yüklənir.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import MihrabBuilder from '../components/mihrab/MihrabBuilder'
import QiblaRegions from '../components/mihrab/QiblaRegions'
import QiblaCases from '../components/mihrab/QiblaCases'
import MhSources from '../components/mihrab/MhSources'
import { useMhTranslation } from '../components/mihrab/MhAyahs'
import { MH_T } from '../components/mihrab/mihrabText'
import { MH_SRC, MH_METHODS, MH_FACTS, srcList } from '../components/mihrab/mihrabData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/MihrabPage.css'

const ALL_SRC = Object.values(MH_SRC)

const RELATED = [
  { page: 'domeoftherock', title: { az: 'Qübbətüs-Səxra', en: 'The Dome of the Rock', ru: 'Купол Скалы', ar: 'قبة الصخرة', tr: 'Kubbetüssahre' },
    text: { az: 'Mağaradakı mehrab və səkkizbucaqlı plan', en: 'A cave mihrab and the octagonal plan', ru: 'Михраб в пещере и восьмиугольный план', ar: 'محراب المغارة والمسقط المثمن', tr: 'Mağaradaki mihrap ve sekizgen plan' } },
  { page: 'qibla', title: { az: 'Qiblə', en: 'Qibla', ru: 'Кибла', ar: 'القبلة', tr: 'Kıble' },
    text: { az: 'Öz qibləniz: kompas, xəritə, rəsdül-qiblə', en: 'Your own qibla: compass, map, sun over the Kaaba', ru: 'Ваша кибла: компас, карта, солнце над Каабой', ar: 'قبلتك: بوصلة وخريطة ورصد القبلة', tr: 'Kendi kıbleniz: pusula, harita, kıble saati' } },
  { page: 'sinequadrant', title: { az: 'Sinus rübü', en: 'The sine quadrant', ru: 'Синус-квадрант', ar: 'الربع المجيّب', tr: 'Rubu tahtası' },
    text: { az: 'Müvəqqitin aləti — işləyən model', en: 'The timekeeper’s instrument — a working model', ru: 'Инструмент муваккита — рабочая модель', ar: 'أداة الموقّت — نموذج يعمل', tr: 'Muvakkitin aleti — çalışan model' } },
  { page: 'minbar', icon: 'mosques', title: { az: 'Minbər', en: 'The minbar', ru: 'Минбар', ar: 'المنبر', tr: 'Minber' },
    text: { az: 'Pillə-pillə yuxarı: qapı, pillələr, köşk', en: 'Step by step: door, stairs, canopy', ru: 'Ступень за ступенью: дверь, лестница, павильон', ar: 'درجةً درجة: الباب والدرج والجوسق', tr: 'Basamak basamak: kapı, merdiven, köşk' } },
  { page: 'muqarnas', title: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' },
    text: { az: 'Planı çəkin — tağa aşağıdan baxın', en: 'Draw the plan, look up into the vault', ru: 'Начертите план и посмотрите на свод снизу', ar: 'ارسم المسقط وانظر إلى القبو من الأسفل', tr: 'Planı çizin, tonoza aşağıdan bakın' } },
]

export default function MihrabPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(MH_T, lang, 'en')
  const { tr, err } = useMhTranslation(lang)
  return (
    <div className="mh-page">
      <header className="ui-page-hero mh-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('mihrab') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="qibla" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="mh-build-h">
        <div className="ui-container">
          <MihrabBuilder t={t} lang={lang} tr={tr} err={err} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="mh-methods-h">
        <div className="ui-container">
          <h2 id="mh-methods-h" className="ui-title ui-title--sm">{t.methodsTitle}</h2>
          <p className="mh-lead">{t.methodsLead}</p>
          <ul className="mh-cards" data-testid="mh-methods">
            {MH_METHODS.map((m, i) => (
              <li key={m.id} className="ui-card mh-card" data-method={m.id}>
                <h3 className="mh-card__h"><span className="mh-step__n" aria-hidden="true">{i + 1}</span> {t.methods[m.id].name}</h3>
                <p>{t.methods[m.id].text}</p>
                <MhSources items={srcList(m.src)} title={t.sources} />
              </li>
            ))}
          </ul>

          <h3 className="mh-sub" id="mh-regions-h">{t.regionsTitle}</h3>
          <p className="mh-lead">{t.regionsLead}</p>
          <QiblaRegions t={t} lang={lang} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="mh-cases-h">
        <div className="ui-container">
          <h2 id="mh-cases-h" className="ui-title ui-title--sm">{t.casesTitle}</h2>
          <p className="mh-lead">{t.casesLead}</p>
          <QiblaCases t={t} />
          <p className="mh-note mh-note--box" data-testid="mh-cases-note"><Icon name="info" size={16} /> {t.casesNote}</p>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="mh-facts-h">
        <div className="ui-container">
          <h2 id="mh-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="mh-facts" data-testid="mh-facts">
            {MH_FACTS.map(f => (
              <li key={f.id} className="ui-card mh-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <MhSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="mh-src-h">
        <div className="ui-container">
          <h2 id="mh-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="mh-srclist" data-testid="mh-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken mh-about" aria-labelledby="mh-about-h">
            <h2 id="mh-about-h" className="mh-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="mh-rel-h">
        <div className="ui-container">
          <h2 id="mh-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
