// ═══════════════════════════════════════════════════════
// /charbagh — «Çahar bağ — İslam bağçası»
//
// • Plan: components/charbagh/GardenBuilder.jsx + GardenPlan.jsx — «Suyu aç»: su mənbədən arxlarla hovuza və
//   dörd tərəfə axır; ağaclar, fəvvarələr, köşk, lək düymələri; altı nümunə (klassik, Əlhəmranın iki həyəti,
//   Generalife, Tac Mahal, Fin bağı) — izah paneli mənbə ilə.
// • Kəhriz: components/charbagh/QanatProfile.jsx — statik kəsik və nömrəli siyahı.
// • Tarix, «bağ və cənnət təsviri» neytral qeydi (mənbələr fərqli deyir), faktlar, bütün mənbələr.
// • Məlumat və mənbələr: charbaghData.js; mətnlər: charbaghText.js (5 əsas dil); həndəsə: charbaghGeom.js.
// • Quran ayəsi və hədis YOXDUR (content-review qərarı ilə əlavə oluna bilər — bax hesabat).
// • Prerender = ilk render: klassik nümunə, su bağlı.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import GardenBuilder from '../components/charbagh/GardenBuilder'
import QanatProfile from '../components/charbagh/QanatProfile'
import CbSources from '../components/charbagh/CbSources'
import { CB_T } from '../components/charbagh/charbaghText'
import { CB_SRC, CB_HISTORY, CB_FACTS, CB_PARADISE, srcList } from '../components/charbagh/charbaghData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/CharbaghPage.css'

const ALL_SRC = Object.values(CB_SRC)

const RELATED = [
  { page: 'badgir', title: { az: 'Badgir', en: 'The badgir', ru: 'Бадгир', ar: 'البادكير', tr: 'Bâdgîr' },
    text: { az: 'Küləyi tutan qüllə və kəhrizdən sərin hava', en: 'The wind-catching tower and cool air from the qanat', ru: 'Башня-ловец ветра и прохлада из кяриза', ar: 'برج يصطاد الريح وهواء بارد من القناة', tr: 'Rüzgârı yakalayan kule ve kanattan serin hava' } },
  { page: 'sebil', title: { az: 'Səbil', en: 'The sebil', ru: 'Себиль', ar: 'السبيل', tr: 'Sebil' },
    text: { az: 'Osmanlı su çeşməsi: suyun yolu və vəqf', en: 'An Ottoman water fountain: the water’s path and the waqf', ru: 'Османский фонтан: путь воды и вакф', ar: 'سقاية الماء العثمانية: طريق الماء والوقف', tr: 'Osmanlı su yapısı: suyun yolu ve vakıf' } },
  { page: 'muqarnas', title: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' },
    text: { az: 'Əlhəmra və İsfahan üslubunda pilləli tağ', en: 'A stepped vault in the style of the Alhambra and Isfahan', ru: 'Ступенчатый свод в духе Альгамбры и Исфахана', ar: 'قبو متدرّج على طراز الحمراء وأصفهان', tr: 'Elhamra ve İsfahan tarzında kademeli kemer' } },
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' },
    text: { az: 'Eyni azan üç məkanda', en: 'The same adhan in three spaces', ru: 'Один азан в трёх пространствах', ar: 'الأذان نفسه في ثلاثة أماكن', tr: 'Aynı ezan üç mekânda' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Elm və ixtiralar, işləyən usturlab', en: 'Science and inventions, a working astrolabe', ru: 'Наука и изобретения, работающая астролябия', ar: 'العلوم والاختراعات وأسطرلاب يعمل', tr: 'Bilim ve icatlar, çalışan usturlap' } },
]

export default function CharbaghPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(CB_T, lang, 'en')
  return (
    <div className="cb-page">
      <header className="ui-page-hero cb-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('charbagh') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="leaf" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="cb-build-h">
        <div className="ui-container">
          <h2 id="cb-build-h" className="ui-title ui-title--sm">{t.buildTitle}</h2>
          <GardenBuilder t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="cb-qanat-h">
        <div className="ui-container">
          <h2 id="cb-qanat-h" className="ui-title ui-title--sm">{t.qanatTitle}</h2>
          <p className="cb-lead">{t.qanatLead}</p>
          <QanatProfile t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="cb-hist-h">
        <div className="ui-container">
          <h2 id="cb-hist-h" className="ui-title ui-title--sm">{t.histTitle}</h2>
          <p className="cb-lead">{t.histLead}</p>
          <ol className="cb-hist" data-testid="cb-history">
            {CB_HISTORY.map(h => (
              <li key={h.id} className="cb-hist__item" data-hist={h.id}>
                <span className="cb-hist__when">{t.hist[h.id].when}</span>
                <div className="ui-card cb-hist__card">
                  <h3 className="cb-hist__h">{t.hist[h.id].name}</h3>
                  <p>{t.hist[h.id].text}</p>
                  <CbSources items={srcList(h.src)} title={t.sources} />
                </div>
              </li>
            ))}
          </ol>
          <aside className="ui-card ui-card--sunken cb-about" aria-labelledby="cb-paradise-h" data-testid="cb-paradise">
            <h2 id="cb-paradise-h" className="cb-about__h"><Icon name="info" size={18} /> {t.paradiseTitle}</h2>
            <p>{t.paradiseText}</p>
            <CbSources items={srcList(CB_PARADISE.src)} title={t.sources} />
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="cb-facts-h">
        <div className="ui-container">
          <h2 id="cb-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="cb-facts" data-testid="cb-facts">
            {CB_FACTS.map(f => (
              <li key={f.id} className="ui-card cb-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <CbSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="cb-src-h">
        <div className="ui-container">
          <h2 id="cb-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="cb-srclist" data-testid="cb-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken cb-about" aria-labelledby="cb-about-h">
            <h2 id="cb-about-h" className="cb-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="cb-rel-h">
        <div className="ui-container">
          <h2 id="cb-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
