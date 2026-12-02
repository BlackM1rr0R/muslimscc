// ═══════════════════════════════════════════════════════
// /badgir — «Badgir: küləyi tutan qüllə» (Yəzd)
//
// • Kəsik: components/badgir/BadgirExplore.jsx + BadgirArt.jsx — külək (soldan / sağdan / küləksiz),
//   gündüz / gecə, kəhriz düyməsi; havanın yolu oxlarla, status cümləsi ilə (badgirData.flowFor).
// • Növlər (yuxarıdan plan): BadgirTypes.jsx; su anbarı (ab-anbar): BadgirCistern.jsx; nümunələr: BadgirExamples.jsx.
// • Kəhrizin özü /charbagh-da izah olunub — burada yalnız badgirlə əlaqəsi və keçid (təkrar yoxdur).
// • Temperatur rəqəmi yoxdur (mənbələr dəqiq rəqəm vermir). Canlı varlıq yoxdur.
// • Prerender = ilk render: külək soldan, gündüz, kəhriz bağlı, «dörd tərəfli», birinci nümunə.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import BadgirExplore from '../components/badgir/BadgirExplore'
import BadgirTypes from '../components/badgir/BadgirTypes'
import BadgirCistern from '../components/badgir/BadgirCistern'
import BadgirExamples from '../components/badgir/BadgirExamples'
import BgSources from '../components/badgir/BgSources'
import { BG_T } from '../components/badgir/badgirText'
import { BG_SRC, BG_FACTS, srcList } from '../components/badgir/badgirData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/BadgirPage.css'

const ALL_SRC = Object.values(BG_SRC)

const RELATED = [
  { page: 'nashtifan', title: { az: 'Nəştifan yel dəyirmanları', en: 'The windmills of Nashtifan', ru: 'Ветряные мельницы Наштифана', ar: 'طواحين نشتيفان الهوائية', tr: 'Neştîfân yel değirmenleri' },
    text: { az: 'Külək dəyirman daşını necə döndərirdi', en: 'How the wind turned a millstone', ru: 'Как ветер вращал жёрнов', ar: 'كيف كانت الريح تدير حجر الرحى', tr: 'Rüzgâr değirmen taşını nasıl döndürürdü' } },
  { page: 'charbagh', title: { az: 'Çahar bağ', en: 'Chahar bagh', ru: 'Чахар-баг', ar: 'الجهار باغ', tr: 'Çarbağ' },
    text: { az: 'Bağın planı, su axını və kəhriz', en: 'The garden plan, the water flow and the qanat', ru: 'План сада, ток воды и кяриз', ar: 'مخطط الحديقة وجريان الماء والقناة', tr: 'Bahçenin planı, su akışı ve kanat' } },
  { page: 'hammam', title: { az: 'Hamam', en: 'The hammam', ru: 'Хаммам', ar: 'الحمّام', tr: 'Hamam' },
    // lang-ok[Hamam]: «Hamam» azərbaycanca və türkcə eyni sözdür
    text: { az: 'Od, su və döşəmə altında isti hava', en: 'Fire, water and hot air under the floor', ru: 'Огонь, вода и горячий воздух под полом', ar: 'النار والماء والهواء الساخن تحت الأرضية', tr: 'Ateş, su ve zeminin altında sıcak hava' } },
  { page: 'caravanserai', title: { az: 'Karvansara', en: 'The caravanserai', ru: 'Караван-сарай', ar: 'الخان', tr: 'Kervansaray' },
    text: { az: 'Karvan yolunda dayanacaq-dayanacaq', en: 'Stop by stop along a caravan road', ru: 'От стоянки к стоянке по караванному пути', ar: 'محطةً بعد محطة على طريق القوافل', tr: 'Kervan yolunda durak durak' } },
  { page: 'earthenmosques', title: { az: 'Torpaqdan məscidlər', en: 'Mosques of earth', ru: 'Мечети из земли', ar: 'مساجد من الطين', tr: 'Topraktan camiler' },
    // lang-ok[Cenne]: şəhərin adı
    text: { az: 'Timbuktu və Cenne: divar qat-qat', en: 'Timbuktu and Djenné: a wall layer by layer', ru: 'Тимбукту и Дженне: стена слой за слоем', ar: 'تمبكتو وجنّي: جدار طبقة بعد طبقة', tr: 'Timbuktu ve Cenne: kat kat duvar' } },
]

export default function BadgirPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(BG_T, lang, 'en')
  return (
    <div className="bg-page">
      <header className="ui-page-hero bg-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('badgir') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="bolt" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="bg-explore-h">
        <div className="ui-container">
          <h2 id="bg-explore-h" className="ui-title ui-title--sm">{t.exploreTitle}</h2>
          <BadgirExplore t={t} setPage={setPage} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bg-types-h">
        <div className="ui-container">
          <h2 id="bg-types-h" className="ui-title ui-title--sm">{t.typesTitle}</h2>
          <p className="bg-lead">{t.typesLead}</p>
          <BadgirTypes t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bg-ab-h">
        <div className="ui-container">
          <h2 id="bg-ab-h" className="ui-title ui-title--sm">{t.abTitle}</h2>
          <p className="bg-lead">{t.abLead}</p>
          <BadgirCistern t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bg-ex-h">
        <div className="ui-container">
          <h2 id="bg-ex-h" className="ui-title ui-title--sm">{t.examplesTitle}</h2>
          <p className="bg-lead">{t.examplesLead}</p>
          <BadgirExamples t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bg-facts-h">
        <div className="ui-container">
          <h2 id="bg-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="bg-facts" data-testid="bg-facts">
            {BG_FACTS.map(f => (
              <li key={f.id} className="ui-card bg-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <BgSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bg-src-h">
        <div className="ui-container">
          <h2 id="bg-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="bg-srclist" data-testid="bg-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken bg-about" aria-labelledby="bg-about-h">
            <h2 id="bg-about-h" className="bg-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bg-rel-h">
        <div className="ui-container">
          <h2 id="bg-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
