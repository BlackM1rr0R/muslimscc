// ═══════════════════════════════════════════════════════
// /tawheed — «Tövhid» (ana səhifədəki qısa Tövhid bölməsinin tam variantı)
//
// • Üç növ: components/tawheed/KindTabs.jsx — rübubiyyət, uluhiyyət, əsma və sifat: tərif, əhatə,
//   dəlil ayələr, əksi (bu növdə şirk), qeyd, lüğət keçidləri; üçü bir ayədə (Məryəm 19:65).
// • Kəlmənin mənası: «lə məbudə bihaqqin illəllah»; niyə «tanrı yoxdur» deyil (əl-Qarafi, dorar.net).
// • Nəfy və isbat: components/tawheed/KalimaSplit.jsx — kəlmənin iki hissəsi düymədir; 2:256, 43:26–28, 16:36.
// • Şərtlər: components/tawheed/CondCards.jsx — 7 (Hafiz əl-Hakəmi) + 8-ci (İbn Baz), hər birinin əksi,
//   dəlil ayəsi, hədis istinadı (yalnız nömrə — saytın hədis kitabxanası).
// • Ayələr: generator (scripts/build-tawheed-ayah.mjs); tərcümə mount-dan sonra yüklənir.
// • Hökm yoxdur: şəxs barədə hökm alimlərin işidir (glossaryAqidah → Təkfir).
// • Prerender = ilk render: 1-ci sekmə, kəlmə «bütöv», şərtlərin ayələri bağlı.
// ═══════════════════════════════════════════════════════
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import KindTabs from '../components/tawheed/KindTabs'
import KalimaSplit from '../components/tawheed/KalimaSplit'
import CondCards from '../components/tawheed/CondCards'
import TwSources from '../components/tawheed/TwSources'
import { TwAyahRange, useTwTranslation } from '../components/tawheed/TwAyahs'
import { TW_T } from '../components/tawheed/tawheedText'
import { TW_SRC, TW_ALL_THREE, TW_MEANING, TW_NAFY, TW_LESSONS, TW_GLOSS, srcList } from '../components/tawheed/tawheedData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { pickUi } from '../utils/uiText'
import '../styles/TawheedPage.css'

const ALL_SRC = Object.values(TW_SRC)
const TOC = ['kinds', 'meaning', 'nafy', 'conds', 'links', 'sources']
// Alimlərin ifadəsi (ayə deyil); İbn Baz: «لا معبود حق إلا الله» (və «لا معبود بحق إلا الله») — binbaz.org.sa/fatwas/15667
const MEANING_AR = 'لَا مَعْبُودَ بِحَقٍّ إِلَّا ٱللَّهُ'

const RELATED = [
  // lang-ok: terminlər azərbaycanca və türkcə eyni yazılır (İslam, İman, İhsan)
  { page: 'deenlevels', title: { az: 'İslam, İman, İhsan', en: 'Islam, Iman, Ihsan', ru: 'Ислам, иман, ихсан', ar: 'الإسلام والإيمان والإحسان', tr: 'İslam, İman, İhsan' },
    text: { az: 'Dinin üç mərtəbəsi və rüknləri', en: 'The three levels of the religion and their pillars', ru: 'Три ступени религии и их столпы', ar: 'مراتب الدين الثلاث وأركانها', tr: 'Dinin üç mertebesi ve rükünleri' } },
  { page: 'names', title: { az: 'Allahın 99 adı', en: 'The 99 Names of Allah', ru: '99 имён Аллаха', ar: 'أسماء الله الحسنى', tr: 'Allah’ın 99 ismi' },
    text: { az: 'Hər adın mənası və dəlili', en: 'The meaning and evidence of each name', ru: 'Смысл и довод каждого имени', ar: 'معنى كل اسم ودليله', tr: 'Her ismin anlamı ve delili' } },
  { page: 'quranprophets', title: { az: 'Quranda peyğəmbərlər', en: 'Prophets in the Quran', ru: 'Пророки в Коране', ar: 'الأنبياء في القرآن', tr: 'Kur’an’da peygamberler' },
    text: { az: 'Hamısı eyni dəvətlə gəlib', en: 'All of them came with the same call', ru: 'Все они пришли с одним призывом', ar: 'جاؤوا جميعًا بدعوة واحدة', tr: 'Hepsi aynı davetle geldi' } },
  { page: 'newmuslim', title: { az: 'Yeni müsəlmanın yolu', en: 'New Muslim path', ru: 'Путь нового мусульманина', ar: 'طريق المسلم الجديد', tr: 'Yeni Müslüman yolu' },
    text: { az: 'Şəhadətdən sonrakı ilk addımlar', en: 'The first steps after the shahadah', ru: 'Первые шаги после шахады', ar: 'الخطوات الأولى بعد الشهادة', tr: 'Şehadetten sonraki ilk adımlar' } },
  { page: 'glossary', title: { az: 'İslami terminlər lüğəti', en: 'Glossary of Islamic terms', ru: 'Словарь исламских терминов', ar: 'معجم المصطلحات', tr: 'İslami terimler sözlüğü' },
    text: { az: 'Əqidə, ibadət və fiqh terminləri', en: 'Terms of aqidah, worship and fiqh', ru: 'Термины вероучения, поклонения и фикха', ar: 'مصطلحات العقيدة والعبادة والفقه', tr: 'Akide, ibadet ve fıkıh terimleri' } },
]

function jump(e, id) {
  if (!isPlainClick(e)) return
  const el = document.getElementById(id)
  if (!el) return
  e.preventDefault()
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  el.focus({ preventScroll: true })
}

export default function TawheedPage({ setPage }) {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(TW_T, lang, 'en')
  const { tr, err } = useTwTranslation(lang)
  const go = (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
  const ayah = (r) => <TwAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} />

  return (
    <div className="tw-page">
      <header className="ui-page-hero tw-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('tawheed') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="tawheed" size={16} /> {t.how}</p>
          <nav className="tw-toc" aria-label={t.tocLabel} data-testid="tw-toc">
            {TOC.map(k => (
              <a key={k} href={`#tw-${k}-h`} className="ui-chip tw-toc__a" onClick={(e) => jump(e, `tw-${k}-h`)}>{t.toc[k]}</a>
            ))}
          </nav>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="tw-kinds-h">
        <div className="ui-container">
          <h2 id="tw-kinds-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.kindsTitle}</h2>
          <p className="tw-lead">{t.kindsLead}</p>
          <KindTabs t={t} lang={lang} tr={tr} err={err} />
          <aside className="ui-card ui-card--sunken tw-three" aria-labelledby="tw-three-h" data-testid="tw-three">
            <h3 id="tw-three-h" className="tw-three__h"><Icon name="names" size={18} /> {t.allThreeTitle}</h3>
            <p>{t.allThree}</p>
            {ayah(TW_ALL_THREE)}
            <TwSources items={srcList(['dorarKinds'])} title={t.sources} />
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="tw-meaning-h">
        <div className="ui-container">
          <h2 id="tw-meaning-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.meaningTitle}</h2>
          <p className="tw-lead">{t.meaningLead}</p>
          <div className="tw-meaning" data-testid="tw-meaning">
            <div className="ui-card tw-mcard tw-mcard--ok" data-testid="tw-meaning-right">
              <h3 className="tw-mcard__h"><Icon name="check" size={18} /> {t.rightH}</h3>
              <p className="tw-mcard__ar ui-arabic" lang="ar" dir="rtl">{MEANING_AR}</p>
              {lang !== 'ar' && <p className="tw-mcard__big">{t.right}</p>}
            </div>
            <div className="ui-card tw-mcard tw-mcard--no" data-testid="tw-meaning-wrong">
              <h3 className="tw-mcard__h"><Icon name="close" size={18} /> {t.wrongH}</h3>
              <p>{t.wrong}</p>
            </div>
          </div>
          <p className="tw-lead tw-lead--ev">{t.meaningEv}</p>
          <div className="tw-ayahs tw-ayahs--grid">{TW_MEANING.refs.map(ayah)}</div>
          <TwSources items={srcList(TW_MEANING.src)} title={t.sources} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="tw-nafy-h">
        <div className="ui-container">
          <h2 id="tw-nafy-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.nafyTitle}</h2>
          <p className="tw-lead">{t.nafyLead}</p>
          <KalimaSplit t={t} />
          <h3 className="tw-sub">{t.nafyEvTitle}</h3>
          <ul className="tw-nafy-ev" data-testid="tw-nafy-ev">
            {TW_NAFY.refs.map(r => (
              <li key={r} className="tw-nafy-ev__item" data-range={r}>
                <p>{t.nafyEv[r]}</p>
                {ayah(r)}
              </li>
            ))}
          </ul>
          <p className="tw-more">
            <a href={pathFor('learn', lang, TW_NAFY.lesson)} onClick={go(pathFor('learn', lang, TW_NAFY.lesson))} className="ui-link" data-testid="tw-usul-link">
              <Icon name="learn" size={16} /> {t.lessons[TW_NAFY.lesson].title}
              <Icon name="chevron" size={16} className="ui-link__arrow ui-flip-rtl" />
            </a>
          </p>
          <TwSources items={srcList(TW_NAFY.src)} title={t.sources} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="tw-conds-h">
        <div className="ui-container">
          <h2 id="tw-conds-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.condsTitle}</h2>
          <p className="tw-lead">{t.condsLead}</p>
          <aside className="ui-callout ui-callout--note tw-callout" data-testid="tw-count-note">
            <Icon name="info" />
            <div><p>{t.countNote}</p></div>
          </aside>
          <CondCards t={t} lang={lang} tr={tr} err={err} />
          <aside className="ui-callout tw-callout" data-testid="tw-ibnbaz-note">
            <Icon name="learn" />
            <div><p>{t.ibnBazNote}</p></div>
          </aside>
          <p className="tw-note" data-testid="tw-hadith-note"><Icon name="hadithbooks" size={16} /> {t.hadithNote}</p>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="tw-links-h">
        <div className="ui-container">
          <h2 id="tw-links-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.linksTitle}</h2>
          <p className="tw-lead">{t.linksLead}</p>
          <ul className="ui-tiles tw-lessons" data-testid="tw-lessons">
            {TW_LESSONS.map(slug => {
              const href = pathFor('learn', lang, slug)
              return (
                <li key={slug}>
                  <a className="ui-tile" href={href} onClick={go(href)} data-testid="tw-lesson-link">
                    <span className="ui-icon-tile" aria-hidden="true"><Icon name="learn" /></span>
                    <span className="ui-tile__title">{t.lessons[slug].title}</span>
                    <span className="ui-tile__text">{t.lessons[slug].text}</span>
                  </a>
                </li>
              )
            })}
          </ul>
          <h3 className="tw-sub">{t.glossTitle}</h3>
          <ul className="tw-glosslist" data-testid="tw-glosslist">
            {TW_GLOSS.map(g => {
              const href = pathFor('glossary', lang, g.id)
              return (
                <li key={g.id}>
                  <a href={href} onClick={go(href)} className="ui-chip tw-chip">
                    <span>{t.gloss[g.id]}</span>
                    {lang !== 'ar' && <span className="tw-chip__ar" lang="ar" dir="rtl">{g.ar}</span>}
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="tw-sources-h">
        <div className="ui-container">
          <h2 id="tw-sources-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.allSourcesTitle}</h2>
          <ul className="tw-srclist" data-testid="tw-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken tw-about" aria-labelledby="tw-about-h">
            <h2 id="tw-about-h" className="tw-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="tw-rel-h">
        <div className="ui-container">
          <h2 id="tw-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
