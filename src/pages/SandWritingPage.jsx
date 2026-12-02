// ═══════════════════════════════════════════════════════
// /sand-writing — «Qumda yazı»: barmaqla qumda yazı, külək silir
//
// • Ayrı səhifədir: QalamPen (/name-calligraphy) xəttatlıq ölçüsünü öyrədir, EbruCanvas (/quotes) su boyasıdır;
//   burada yalnız sərbəst yazı və silinmə var. Göstərici məntiqi QalamPen ilə ortaqdır (utils/qalam.js).
// • Komponent: components/sandwriting/SandCanvas.jsx; mətnlər: sandText.js. Heç nə saxlanmır.
// ═══════════════════════════════════════════════════════
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import SandCanvas from '../components/sandwriting/SandCanvas'
import { SW_T } from '../components/sandwriting/sandText'
import { navGroupLabel } from '../data/navigation'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import '../styles/SandWriting.css'

const RELATED = [
  { page: 'namecalligraphy', title: { az: 'Adın ərəb xəttilə', en: 'Your name in Arabic calligraphy', ru: 'Ваше имя арабской каллиграфией', ar: 'اسمك بالخط العربي', tr: 'Adın Arap hattıyla' },
    text: { az: 'Ərəbcə yazılış və qamış qələm', en: 'The Arabic spelling and the reed pen', ru: 'Арабское написание и тростниковое перо', ar: 'الرسم العربي وقلم القصب', tr: 'Arapça yazılış ve kamış kalem' } },
  { page: 'quotes', title: { az: 'Ebru və kartlar', en: 'Ebru and cards', ru: 'Эбру и карточки', ar: 'الإبرو والبطاقات', tr: 'Ebru ve kartlar' },
    text: { az: 'Su üzərində naxış və sitat kartları', en: 'Patterns on water and quote cards', ru: 'Узоры на воде и карточки с цитатами', ar: 'نقوش على الماء وبطاقات اقتباس', tr: 'Su üstünde desen ve söz kartları' } },
  { page: 'squarekufic', title: { az: 'Kvadrat kufi qurucusu', en: 'Square Kufic builder', ru: 'Конструктор квадратного куфи', ar: 'صانع الكوفي المربّع', tr: 'Kare kûfî atölyesi' },
    text: { az: 'Kərpic yazısını şəbəkədə qurun', en: 'Build brick script on a grid', ru: 'Соберите кирпичное письмо на сетке', ar: 'ابنِ خط الآجر على شبكة', tr: 'Tuğla yazısını ızgarada kurun' } },
]

export default function SandWritingPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(SW_T, lang, 'en')
  return (
    <div className="sw-page">
      <header className="ui-page-hero sw-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel('knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="sandwriting" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="sw-stage-h">
        <div className="ui-container">
          <h2 id="sw-stage-h" className="ui-sr-only">{t.stageTitle}</h2>
          <SandCanvas t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="sw-rel-h">
        <div className="ui-container">
          <h2 id="sw-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
