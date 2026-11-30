// ═══════════════════════════════════════════════════════
// /nabawi-expansions — «Məscidi-Nəbəvinin genişlənməsi»
//
// • Zaman sürgüsü ilə böyüyən sxematik plan: components/nabawiexp/NxPlan.jsx (12 dövr, sahə mənbə ilə,
//   «mənbələr fərqlidir» qeydləri; Hücrə, minbər və Rövzə — yalnız mövqe işarəsi, foto və günbəz rəsmi yoxdur).
// • Rövzə: TDV təsviri; hədis yalnız istinad (Buxari 1195, 1196; 1189, 1190 — bölmə 20).
// • Məlumat və mənbələr: components/nabawiexp/nxData.js; mətnlər: nxText.js (5 əsas dil).
// • Prerender = ilk render: 1-ci dövr, oynatma dayanıb.
// ═══════════════════════════════════════════════════════
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import NxPlan from '../components/nabawiexp/NxPlan'
import NxSources from '../components/nabawiexp/NxSources'
import { NX_T } from '../components/nabawiexp/nxText'
import { NX_SRC, NX_FACTS, NX_HADITH, srcList } from '../components/nabawiexp/nxData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { localizeSource } from '../utils/sourceNames'
import { pickUi } from '../utils/uiText'
import '../styles/NabawiExpansionPage.css'

const ALL_SRC = Object.values(NX_SRC)

const RELATED = [
  { page: 'holyplaces', title: { az: 'Müqəddəs məkanlar', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal mekânlar' },
    text: { az: 'Məkkə, Mədinə və Qüds', en: 'Makkah, Madinah and Jerusalem', ru: 'Мекка, Медина и Иерусалим', ar: 'مكة والمدينة والقدس', tr: 'Mekke, Medine ve Kudüs' } },
  { page: 'minbar', title: { az: 'Minbər', en: 'The minbar', ru: 'Минбар', ar: 'المنبر', tr: 'Minber' },
    text: { az: 'Peyğəmbərin ﷺ minbərinə pillə-pillə', en: 'Climb the Prophet’s ﷺ minbar step by step', ru: 'Ступень за ступенью на минбар Пророка ﷺ', ar: 'درجةً درجة على منبر النبي ﷺ', tr: 'Hz. Peygamber’in ﷺ minberine basamak basamak' } },
  { page: 'mihrab', icon: 'qibla', title: { az: 'Mehrab və qiblə', en: 'The mihrab and the qibla', ru: 'Михраб и кибла', ar: 'المحراب والقبلة', tr: 'Mihrap ve kıble' },
    text: { az: 'Mehrabı qurun, qiblənin tarixi', en: 'Build a mihrab; how the qibla was found', ru: 'Постройте михраб; как находили киблу', ar: 'ابنِ محرابًا، وكيف عُرفت القبلة', tr: 'Mihrabı kurun; kıble nasıl bulunurdu' } },
  { page: 'domeoftherock', title: { az: 'Qübbətüs-Səxra', en: 'The Dome of the Rock', ru: 'Купол Скалы', ar: 'قبة الصخرة', tr: 'Kubbetüssahre' },
    text: { az: 'Səkkizbucaqlı planı qurun', en: 'Build the octagonal plan', ru: 'Постройте восьмиугольный план', ar: 'ابنِ المسقط المثمن', tr: 'Sekizgen planı kurun' } },
  { page: 'seerah', title: { az: 'Siyər — Peyğəmbərin ﷺ həyatı', en: 'Seerah — the life of the Prophet ﷺ', ru: 'Сира — жизнь Пророка ﷺ', ar: 'السيرة النبوية', tr: 'Siyer — Peygamber’in ﷺ hayatı' },
    text: { az: 'Mədinədəki hadisələr xəritədə', en: 'The events in Madinah on a map', ru: 'События в Медине на карте', ar: 'أحداث المدينة على الخريطة', tr: 'Medine’deki olaylar haritada' } },
]

export default function NabawiExpansionPage({ setPage }) {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(NX_T, lang, 'en')
  const libHref = pathFor('hadithbooks', lang)
  const go = (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
  const links = (list) => list.map(h => {
    const href = `${libHref}#${h.book}/${h.sec}/${h.n}`
    return (
      <a key={h.n} href={href} onClick={go(href)} className="nx-hlink" data-testid="nx-hadith-link">
        <Icon name="hadithbooks" size={16} /> <span>{localizeSource(h.label, lang)}</span><span className="ui-sr-only"> — {t.readHadith}</span>
      </a>
    )
  })
  return (
    <div className="nx-page">
      <header className="ui-page-hero nx-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('nabawiexpansion') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="play" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="nx-plan-h">
        <div className="ui-container">
          <NxPlan t={t} lang={lang} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="nx-rawdah-h">
        <div className="ui-container">
          <aside className="ui-card ui-card--sunken nx-about nx-rawdah-card" aria-labelledby="nx-rawdah-h" data-testid="nx-rawdah-card">
            <h2 id="nx-rawdah-h" className="nx-about__h"><Icon name="info" size={18} /> {t.rawdahTitle}</h2>
            <p>{t.rawdahText}</p>
            <p className="nx-hrow"><span className="nx-hrow__lbl">{t.rawdahLabel}:</span> {links(NX_HADITH.rawdah)}</p>
            <p className="nx-hrow"><span className="nx-hrow__lbl">{t.virtueLabel}:</span> {links(NX_HADITH.virtue)}</p>
            <NxSources items={srcList(['tdvRawdah'])} title={t.sources} />
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="nx-facts-h">
        <div className="ui-container">
          <h2 id="nx-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="nx-facts" data-testid="nx-facts">
            {NX_FACTS.map(f => (
              <li key={f.id} className="ui-card nx-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <NxSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="nx-src-h">
        <div className="ui-container">
          <h2 id="nx-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="nx-srclist" data-testid="nx-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken nx-about" aria-labelledby="nx-about-h">
            <h2 id="nx-about-h" className="nx-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="nx-rel-h">
        <div className="ui-container">
          <h2 id="nx-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
