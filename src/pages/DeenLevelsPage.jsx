// ═══════════════════════════════════════════════════════
// /islam-iman-ihsan — «İslam, İman, İhsan» (dinin üç mərtəbəsi)
//
// • Əsas: Cəbrayıl hədisi — yalnız istinad (Müslim 8 — Ömər; Buxari 50, Müslim 9 — Əbu Hureyrə),
//   tərcüməsi saytın «Üç əsas» dərsində.
// • Üç mərtəbə: components/deen/DeenRings.jsx — iç-içə dairələr + sekmələr (İslam ⊃ İman ⊃ İhsan).
// • İslamın 5, imanın 6 rüknü: components/deen/PillarCards.jsx — hər birinin dəlil ayəsi (Dürər, «Üç əsas»).
// • İhsanın iki dərəcəsi: components/deen/IhsanDegrees.jsx (IslamQA 49023).
// • İslam və iman — ayrı/birlikdə: components/deen/RelationToggle.jsx; alimlərin sözləri (İbn Rəcəb,
//   İbn Baz, İbn Useymin), ayrılmazlıq (İbn Teymiyyə), fərqli fikir neytral (əl-Mərvəzi).
// • Ayələr: generator (scripts/build-deen-ayah.mjs); tərcümə mount-dan sonra yüklənir.
// • Hökm yoxdur: şəxs barədə hökm alimlərin işidir (glossaryAqidah → Təkfir). Fiqh yoxdur.
// • Prerender = ilk render: 1-ci sekmə (İslam), «birlikdə» rejimi, bütün ayə düymələri bağlı.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import TwSources from '../components/tawheed/TwSources'
import DeenRings from '../components/deen/DeenRings'
import PillarCards from '../components/deen/PillarCards'
import IhsanDegrees from '../components/deen/IhsanDegrees'
import RelationToggle from '../components/deen/RelationToggle'
import { HadithLinks, useGo } from '../components/deen/DlLinks'
import { useDlTranslation } from '../components/deen/DlAyahs'
import { DL_T } from '../components/deen/deenText'
import {
  DL_SRC, DL_JIBRIL, DL_ISLAM, DL_ISLAM_HADITH, DL_IMAN, DL_LESSONS, DL_GLOSS, DL_TALAZUM_SRC, srcList,
} from '../components/deen/deenData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { pickUi } from '../utils/uiText'
import '../styles/DeenLevelsPage.css'

const ALL_SRC = Object.values(DL_SRC)
const TOC = ['levels', 'islam', 'iman', 'ihsan', 'relation', 'links', 'sources']
const SCHOLARS = [
  { id: 'ibnRajab', src: ['dorarSame'] },
  { id: 'ibnBaz', src: ['dorarSame'] },
  { id: 'ibnUthaymin', src: ['qa148793'] },
]

const RELATED = [
  { page: 'tawheed', title: { az: 'Tövhid', en: 'Tawheed', ru: 'Таухид', ar: 'التوحيد', tr: 'Tevhid' },
    text: { az: 'Allaha imanın əsası: üç növ və şərtlər', en: 'The basis of belief in Allah: categories and conditions', ru: 'Основа веры в Аллаха: виды и условия', ar: 'أصل الإيمان بالله: الأقسام والشروط', tr: 'Allah’a imanın temeli: kısımlar ve şartlar' } },
  { page: 'newmuslim', title: { az: 'Yeni müsəlmanın yolu', en: 'New Muslim path', ru: 'Путь нового мусульманина', ar: 'طريق المسلم الجديد', tr: 'Yeni Müslüman yolu' },
    text: { az: 'Şəhadətdən sonrakı ilk addımlar', en: 'The first steps after the shahadah', ru: 'Первые шаги после шахады', ar: 'الخطوات الأولى بعد الشهادة', tr: 'Şehadetten sonraki ilk adımlar' } },
  { page: 'prayerguide', title: { az: 'Namaz bələdçisi', en: 'Prayer guide', ru: 'Как совершать намаз', ar: 'دليل الصلاة', tr: 'Namaz rehberi' },
    text: { az: 'İslamın ikinci rüknü — addım-addım', en: 'The second pillar of Islam — step by step', ru: 'Второй столп ислама — шаг за шагом', ar: 'الركن الثاني من أركان الإسلام خطوة بخطوة', tr: 'İslam’ın ikinci rüknü — adım adım' } },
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

export default function DeenLevelsPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(DL_T, lang, 'en')
  const { tr, err } = useDlTranslation(lang)
  const go = useGo()
  const usulHref = pathFor('learn', lang, 'usul-ath-thalatha')
  const twHref = pathFor('tawheed', lang)

  return (
    <div className="dl-page">
      <header className="ui-page-hero dl-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('deenlevels') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="deenlevels" size={16} /> {t.how}</p>
          <nav className="dl-toc" aria-label={t.tocLabel} data-testid="dl-toc">
            {TOC.map(k => (
              <a key={k} href={`#dl-${k}-h`} className="ui-chip dl-toc__a" onClick={(e) => jump(e, `dl-${k}-h`)}>{t.toc[k]}</a>
            ))}
          </nav>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="dl-jibril-h">
        <div className="ui-container">
          <aside className="ui-card ui-card--sunken dl-jibril" data-testid="dl-jibril">
            <h2 id="dl-jibril-h" className="dl-jibril__h"><Icon name="hadithbooks" size={18} /> {t.jibrilTitle}</h2>
            <p>{t.jibrilLead}</p>
            <HadithLinks ids={DL_JIBRIL.umar} lang={lang} t={t} label={t.jibrilUmar} />
            <HadithLinks ids={DL_JIBRIL.abuHurayrah} lang={lang} t={t} label={t.jibrilAbu} />
            <p className="dl-more">
              <a href={usulHref} onClick={go(usulHref)} className="ui-link" data-testid="dl-usul-link">
                <Icon name="learn" size={16} /> {t.jibrilLesson}
                <Icon name="chevron" size={16} className="ui-link__arrow ui-flip-rtl" />
              </a>
            </p>
            <TwSources items={srcList(['dorarSame'])} title={t.sources} />
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dl-levels-h">
        <div className="ui-container">
          <h2 id="dl-levels-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.levelsTitle}</h2>
          <p className="dl-lead">{t.levelsLead}</p>
          <DeenRings t={t} lang={lang} tr={tr} err={err} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dl-islam-h">
        <div className="ui-container">
          <h2 id="dl-islam-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.islamTitle}</h2>
          <p className="dl-lead">{t.islamLead}</p>
          <HadithLinks ids={DL_ISLAM_HADITH} lang={lang} t={t} label={t.islamHadith} />
          <PillarCards items={DL_ISLAM} texts={t.pillars} kind="islam" t={t} lang={lang} tr={tr} err={err} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dl-iman-h">
        <div className="ui-container">
          <h2 id="dl-iman-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.imanTitle}</h2>
          <p className="dl-lead">{t.imanLead}</p>
          <aside className="ui-callout ui-callout--note dl-callout" data-testid="dl-iman-note">
            <Icon name="info" />
            <div><p>{t.imanNote}</p></div>
          </aside>
          <PillarCards items={DL_IMAN} texts={t.imanPillars} kind="iman" t={t} lang={lang} tr={tr} err={err} />
          <p className="dl-more">
            <a href={twHref} onClick={go(twHref)} className="ui-link" data-testid="dl-tawheed-link">
              <Icon name="tawheed" size={16} /> {t.tawheed.title} — {t.tawheed.text}
              <Icon name="chevron" size={16} className="ui-link__arrow ui-flip-rtl" />
            </a>
          </p>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dl-ihsan-h">
        <div className="ui-container">
          <h2 id="dl-ihsan-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.ihsanTitle}</h2>
          <p className="dl-lead">{t.ihsanLead}</p>
          <IhsanDegrees t={t} lang={lang} tr={tr} err={err} />
          <p className="dl-lead dl-lead--ev">{t.ihsanEv}</p>
          <p className="dl-note"><Icon name="info" size={16} /> {t.ihsanAlone}</p>
          <TwSources items={srcList(['qa49023', 'qa271206'])} title={t.sources} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dl-relation-h">
        <div className="ui-container">
          <h2 id="dl-relation-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.relTitle}</h2>
          <p className="dl-lead">{t.relLead}</p>
          <RelationToggle t={t} lang={lang} tr={tr} err={err} />
          {/* content-review: «hökm deyil» qeydi əlaqə bölməsinin yanında görünsün (49:14) */}
          <p className="dl-note dl-note--judge" data-testid="dl-rel-note"><Icon name="shield" size={16} /> {t.relNote}</p>
          <h3 className="dl-sub">{t.scholarsTitle}</h3>
          <ul className="dl-scholars" data-testid="dl-scholars">
            {SCHOLARS.map(s => (
              <li key={s.id} className="ui-card dl-scholar">
                <p className="dl-scholar__who"><Icon name="learn" size={16} /> {t.scholars[s.id].who}</p>
                <p className="dl-scholar__text">{t.scholars[s.id].text}</p>
              </li>
            ))}
          </ul>
          <aside className="ui-callout dl-callout" data-testid="dl-talazum">
            <Icon name="link" />
            <div><p><b>{t.talazumH}.</b> {t.talazum}</p></div>
          </aside>
          <p className="dl-note" data-testid="dl-differ"><Icon name="columns" size={16} /> {t.differ}</p>
          <TwSources items={srcList(['dorarSame', ...DL_TALAZUM_SRC, 'qa148793'])} title={t.sources} />
          <p className="dl-note" data-testid="dl-hadith-note"><Icon name="hadithbooks" size={16} /> {t.hadithNote}</p>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dl-links-h">
        <div className="ui-container">
          <h2 id="dl-links-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.linksTitle}</h2>
          <p className="dl-lead">{t.linksLead}</p>
          <ul className="ui-tiles dl-lessons" data-testid="dl-lessons">
            {DL_LESSONS.map(slug => {
              const href = pathFor('learn', lang, slug)
              return (
                <li key={slug}>
                  <a className="ui-tile" href={href} onClick={go(href)} data-testid="dl-lesson-link">
                    <span className="ui-icon-tile" aria-hidden="true"><Icon name="learn" /></span>
                    <span className="ui-tile__title">{t.lessons[slug].title}</span>
                    <span className="ui-tile__text">{t.lessons[slug].text}</span>
                  </a>
                </li>
              )
            })}
            <li>
              <a className="ui-tile" href={twHref} onClick={go(twHref)} data-testid="dl-lesson-link">
                <span className="ui-icon-tile" aria-hidden="true"><Icon name="tawheed" /></span>
                <span className="ui-tile__title">{t.tawheed.title}</span>
                <span className="ui-tile__text">{t.tawheed.text}</span>
              </a>
            </li>
          </ul>
          <h3 className="dl-sub">{t.glossTitle}</h3>
          <ul className="dl-glosslist" data-testid="dl-glosslist">
            {DL_GLOSS.map(g => {
              const href = pathFor('glossary', lang, g.id)
              return (
                <li key={g.id}>
                  <a href={href} onClick={go(href)} className="ui-chip dl-chip">
                    <span>{t.gloss[g.id]}</span>
                    {lang !== 'ar' && <span className="dl-chip__ar" lang="ar" dir="rtl">{g.ar}</span>}
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dl-sources-h">
        <div className="ui-container">
          <h2 id="dl-sources-h" className="ui-title ui-title--sm" tabIndex={-1}>{t.allSourcesTitle}</h2>
          <ul className="dl-srclist" data-testid="dl-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken dl-about" aria-labelledby="dl-about-h">
            <h2 id="dl-about-h" className="dl-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dl-rel-h">
        <div className="ui-container">
          <h2 id="dl-rel-h" className="ui-title ui-title--sm">{t.relatedTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
