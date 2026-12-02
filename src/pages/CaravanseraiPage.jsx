// ═══════════════════════════════════════════════════════
// /caravanserai — «Karvansara: yol boyu bir gecəlik sığınacaq»
//
// • Yol: components/caravanserai/CaravanRoute.jsx — Konya → Aksaray Selcuqlu yolu, sxematik SVG xəritə,
//   addım-addım «səyahət» (gün sayğacı modeldir), mücərrəd fənər nişanı (yalnız transform).
// • Plan: components/caravanserai/CaravanPlan.jsx + PlanArt.jsx — iki sxem, hissə düymələri, mənbəli izah.
// • Vəqf: pulsuz qonaqlıq və xidmətlər (TDV); faktlar; bütün mənbələr.
// • Məlumat və saf həndəsə: caravanData.js; mətnlər: caravanText.js (5 əsas dil). Dini mətn yoxdur.
// • Prerender = ilk render: 0-cı addım (Konya), Selcuqlu planı, baş qapı.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import CaravanRoute from '../components/caravanserai/CaravanRoute'
import CaravanPlan from '../components/caravanserai/CaravanPlan'
import CvSources from '../components/caravanserai/CvSources'
import { CV_T } from '../components/caravanserai/caravanText'
import { CV_SRC, CV_FACTS, CV_WAQF_SRC, srcList } from '../components/caravanserai/caravanData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/CaravanseraiPage.css'

const ALL_SRC = Object.values(CV_SRC)
const WAQF_ICONS = { lodging: 'moon', bath: 'drop', mosque: 'prayer', pharmacy: 'flask', shoes: 'gift', fodder: 'leaf', farrier: 'shield', cart: 'refresh' }

const RELATED = [
  { page: 'mostarbridge', title: { az: 'Mostar körpüsü', en: 'The Mostar bridge', ru: 'Мостарский мост', ar: 'جسر موستار', tr: 'Mostar Köprüsü' },
    text: { az: 'Tağı daş-daş qurun', en: 'Build the arch stone by stone', ru: 'Постройте арку камень за камнем', ar: 'ابنِ القوس حجرًا حجرًا', tr: 'Kemeri taş taş kurun' } },
  { page: 'hejazrailway', title: { az: 'Hicaz dəmir yolu', en: 'The Hejaz Railway', ru: 'Хиджазская железная дорога', ar: 'سكة حديد الحجاز', tr: 'Hicaz Demiryolu' },
    text: { az: 'Karvanın 40 günlük yolu qatarla üç günə', en: 'A 40-day caravan route done by train in three days', ru: 'Сорокадневный караванный путь — за три дня поездом', ar: 'طريق القافلة ذو الأربعين يومًا بالقطار في ثلاثة أيام', tr: 'Kervanın 40 günlük yolu trenle üç günde' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'İbn Bəttutənin səyahəti qlobusda', en: 'Ibn Battuta’s journey on a globe', ru: 'Путешествие Ибн Баттуты на глобусе', ar: 'رحلة ابن بطوطة على الكرة الأرضية', tr: 'İbn Battûta’nın yolculuğu küre üzerinde' } },
  { page: 'hammam', title: { az: 'Hamam', en: 'The hammam', ru: 'Хаммам', ar: 'الحمّام', tr: 'Hamam' },
    text: { az: 'Külhanı yandırın: isti hava döşəmənin altından axır', en: 'Light the furnace: hot air flows under the floor', ru: 'Разожгите топку: горячий воздух идёт под полом', ar: 'أشعل الموقد: يجري الهواء الساخن تحت الأرضية', tr: 'Külhanı yakın: sıcak hava zeminin altından akar' } },
  { page: 'sebil', title: { az: 'Səbil', en: 'The sebil', ru: 'Себиль', ar: 'السبيل', tr: 'Sebil' },
    text: { az: 'Yoldan keçənə pulsuz su və vəqf', en: 'Free water for passers-by, and the waqf', ru: 'Бесплатная вода прохожим и вакф', ar: 'ماء مجاني للمارّة والوقف', tr: 'Yoldan geçene bedava su ve vakıf' } },
  { page: 'muqarnas', title: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' },
    text: { az: 'Baş qapıların pilləli tağları', en: 'The stepped vaults of the great portals', ru: 'Ступенчатые своды порталов', ar: 'العقود المتدرّجة في البوابات', tr: 'Taçkapıların kademeli kavsaraları' } },
  { page: 'silkroad', title: { az: 'İpək yolu', en: 'The Silk Road', ru: 'Шёлковый путь', ar: 'طريق الحرير', tr: 'İpek Yolu' },
    text: { az: 'Şəhərlər, məscidlər və karvansaralar xəritədə', en: 'Cities, mosques and caravanserais on a map', ru: 'Города, мечети и караван-сараи на карте', ar: 'المدن والمساجد والخانات على الخريطة', tr: 'Haritada şehirler, camiler ve kervansaraylar' } },
]

export default function CaravanseraiPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(CV_T, lang, 'en')
  return (
    <div className="cv-page">
      <header className="ui-page-hero cv-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('caravanserai') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="compass" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="cv-route-h">
        <div className="ui-container">
          <h2 id="cv-route-h" className="ui-title ui-title--sm">{t.routeTitle}</h2>
          <p className="cv-lead">{t.routeLead}</p>
          <CaravanRoute t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="cv-plan-h">
        <div className="ui-container">
          <h2 id="cv-plan-h" className="ui-title ui-title--sm">{t.planTitle}</h2>
          <CaravanPlan t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="cv-waqf-h">
        <div className="ui-container">
          <h2 id="cv-waqf-h" className="ui-title ui-title--sm">{t.waqfTitle}</h2>
          <p className="cv-lead">{t.waqfLead}</p>
          <ul className="cv-waqf" data-testid="cv-waqf">
            {Object.keys(t.waqf).map(k => (
              <li key={k} className="ui-card cv-waqf__item" data-service={k}>
                <Icon name={WAQF_ICONS[k] || 'check'} size={20} /> <span>{t.waqf[k]}</span>
              </li>
            ))}
          </ul>
          <CvSources items={srcList(CV_WAQF_SRC)} title={t.sources} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="cv-facts-h">
        <div className="ui-container">
          <h2 id="cv-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="cv-facts" data-testid="cv-facts">
            {CV_FACTS.map(f => (
              <li key={f.id} className="ui-card cv-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <CvSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="cv-src-h">
        <div className="ui-container">
          <h2 id="cv-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="cv-srclist" data-testid="cv-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken cv-about" aria-labelledby="cv-about-h">
            <h2 id="cv-about-h" className="cv-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="cv-rel-h">
        <div className="ui-container">
          <h2 id="cv-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
