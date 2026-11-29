// ═══════════════════════════════════════════════════════
// /hammam — «Hamam: od, su və döşəmə altında isti hava»
//
// • Kəsik: components/hammam/HammamExplore.jsx + HammamArt.jsx — «Külhanı yandır»: od suyu qızdırır, isti hava
//   döşəmə altından (cehennemlik) əvvəl isti, sonra ılıq otağa keçir, divardan bacaya qalxır; soyunma zalı sərin qalır.
//   Hissə düymələri izah panelini açır (türkcə termin lang="tr", mənbə ilə). Temperatur rəqəmi yoxdur.
// • Nümunələr: components/hammam/HammamExamples.jsx — Çemberlitaş, Haseki Hürrem, Gəncəli xan, Sultan Han.
// • Məlumat və istilik modeli: hammamData.js; mətnlər: hammamText.js (5 əsas dil).
// • Yalnız memarlıq və tarix: fiqh, dini mətn, insan təsviri yoxdur.
// • Prerender = ilk render: külhan sönük, birinci hissə, birinci nümunə.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import HammamExplore from '../components/hammam/HammamExplore'
import HammamExamples from '../components/hammam/HammamExamples'
import HmSources from '../components/hammam/HmSources'
import { HM_T } from '../components/hammam/hammamText'
import { HM_SRC, HM_FACTS, srcList } from '../components/hammam/hammamData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/HammamPage.css'

const ALL_SRC = Object.values(HM_SRC)

const RELATED = [
  { page: 'caravanserai', title: { az: 'Karvansara', en: 'The caravanserai', ru: 'Караван-сарай', ar: 'الخان', tr: 'Kervansaray' },
    text: { az: 'Konyadan Aksaraya dayanacaq-dayanacaq və plan', en: 'From Konya to Aksaray stop by stop, and the plan', ru: 'Из Коньи в Аксарай от стоянки к стоянке и план', ar: 'من قونية إلى آق سراي محطةً بعد محطة، والمخطط', tr: 'Konya’dan Aksaray’a durak durak ve plan' } },
  { page: 'sebil', title: { az: 'Səbil', en: 'The sebil', ru: 'Себиль', ar: 'السبيل', tr: 'Sebil' },
    text: { az: 'Suyu açın: bölgü binasından səbilçinin pəncərəsinə', en: 'Turn on the water: from the distribution house to the window', ru: 'Откройте воду: от распределительной башни к окну', ar: 'افتح الماء: من بيت التقسيم إلى النافذة', tr: 'Suyu açın: maksemden sebilcinin penceresine' } },
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' },
    text: { az: 'Eyni azan üç məkanda', en: 'The same adhan in three spaces', ru: 'Один азан в трёх пространствах', ar: 'الأذان نفسه في ثلاثة أماكن', tr: 'Aynı ezan üç mekânda' } },
  { page: 'muqarnas', title: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' },
    text: { az: 'Planı çəkin, pilləli tağa aşağıdan baxın', en: 'Draw the plan, look up into the stepped vault', ru: 'Начертите план и посмотрите на свод снизу', ar: 'ارسم المسقط وانظر إلى القبو من الأسفل', tr: 'Planı çizin, tonoza aşağıdan bakın' } },
]

export default function HammamPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(HM_T, lang, 'en')
  return (
    <div className="hm-page">
      <header className="ui-page-hero hm-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('hammam') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="bolt" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="hm-parts-h">
        <div className="ui-container">
          <HammamExplore t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hm-ex-h">
        <div className="ui-container">
          <h2 id="hm-ex-h" className="ui-title ui-title--sm">{t.examplesTitle}</h2>
          <p className="hm-lead">{t.examplesLead}</p>
          <HammamExamples t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hm-facts-h">
        <div className="ui-container">
          <h2 id="hm-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="hm-facts" data-testid="hm-facts">
            {HM_FACTS.map(f => (
              <li key={f.id} className="ui-card hm-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <HmSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hm-src-h">
        <div className="ui-container">
          <h2 id="hm-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="hm-srclist" data-testid="hm-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken hm-about" aria-labelledby="hm-about-h">
            <h2 id="hm-about-h" className="hm-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hm-rel-h">
        <div className="ui-container">
          <h2 id="hm-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
