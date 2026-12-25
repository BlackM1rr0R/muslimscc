// ═══════════════════════════════════════════════════════
// /hadith-sources — «Hədislərin mənbələri» (sahibin qərarı, 2026-12-26)
//
// Hədis kartlarında mənbə sətri yoxdur — bütün hədis mənbələri bu bir səhifədədir:
//   1) tərcümə — HadeethEnc.com (naşir və mənbə), şərtləri, dillər və versiyalar (data/hadithFull.js → HADITH_HE_VERSION);
//   2) süni intellekt tərcüməsi — dillər (utils/hadithMt.js → MT_LANGS + MT2_LANGS);
//   3) ərəbcə mətn — fawazahmed0/hadith-api nəşrləri, 40 hədisin mənbələri (data/nawawi40Base.js → NAWAWI_SOURCES);
//   4) dərəcə qaydası (utils/hadithGrade.js); 5) bölmələr; 6) tərcüməsiz hədis göstərilmir.
// Mətnlər: components/hadithsources/hadithSourcesText.js (statik blok seo-body.mjs-də eyni mətnlə).
// Hamısı statikdir — prerender ilə ilk render eynidir (yalnız URL-in dili işlədilir).
// ═══════════════════════════════════════════════════════
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import PageLink from '../components/PageLink'
import { HSRC_T, HSRC_LINKS, HSRC_EDITIONS, HSRC_CORE_NATIVE } from '../components/hadithsources/hadithSourcesText'
import { HADITH_HE_VERSION } from '../data/hadithFull'
import { NAWAWI_SOURCES } from '../data/nawawi40Base'
import { MT_LANGS, MT2_LANGS } from '../utils/hadithMt'
import { EXTRA_LANGS } from '../seo/langs'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import '../styles/HadithSources.css'

// Dilin öz adı və istiqaməti (dil seçicisindəki kimi)
const langInfo = (c) => ({
  code: c,
  name: HSRC_CORE_NATIVE[c] || EXTRA_LANGS[c]?.name || c,
  dir: c === 'ar' ? 'rtl' : (EXTRA_LANGS[c]?.dir || 'ltr'),
})
// Modul səviyyəsində bir dəfə (render-də dövr yoxdur)
const HE_ROWS = Object.entries(HADITH_HE_VERSION).map(([c, v]) => ({ ...langInfo(c), v }))
const AI_ROWS = [...MT_LANGS, ...MT2_LANGS].map(langInfo)

function ExtLink({ href, children, className = 'ui-link' }) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

export default function HadithSourcesPage({ setPage }) {
  const { lang, siteLang } = useLang()
  const t = pickUi(HSRC_T, lang, 'en')
  const cur = siteLang || lang
  return (
    <div className="hs-page">
      <header className="ui-page-hero hs-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('hadithsources'), lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="hadithsources" size={16} /> <span>{t.how}</span></p>
        </div>
      </header>

      {/* 1. Tərcümə — HadeethEnc.com */}
      <section className="ui-section ui-section--tight" aria-labelledby="hs-tr-h">
        <div className="ui-container ui-container--narrow hs-stack">
          <h2 id="hs-tr-h" className="ui-title ui-title--sm">{t.trH}</h2>
          <div className="ui-card hs-card" data-testid="hs-he">
            <p className="hs-card__name"><Icon name="hadeethenc" size={20} /> <span>{t.heName}</span></p>
            {t.trP.map(p => <p key={p}>{p}</p>)}
            <h3 className="hs-h3">{t.termsH}</h3>
            <ul className="hs-checks">
              {t.terms.map(x => <li key={x}><Icon name="check" size={16} /> <span>{x}</span></li>)}
            </ul>
            <div className="hs-actions">
              <ExtLink href={HSRC_LINKS.he} className="ui-btn ui-btn--secondary ui-btn--sm">
                <Icon name="external" size={16} /> {t.open}
              </ExtLink>
              <ExtLink href={HSRC_LINKS.he} className="ui-btn ui-btn--ghost ui-btn--sm">
                <Icon name="alert" size={16} /> {t.report}
              </ExtLink>
            </div>
          </div>

          <div className="ui-card ui-card--sunken hs-card">
            <h3 className="hs-h3">{t.verH}</h3>
            <p>{t.verLead}</p>
            <ul className="hs-langs" data-testid="hs-versions">
              {HE_ROWS.map(r => (
                <li key={r.code} className={r.code === cur ? 'is-current' : undefined}>
                  <span lang={r.code} dir={r.dir} className="hs-langs__name">{r.name}</span>
                  <span className="hs-langs__ver ui-mono" dir="ltr"><span className="ui-sr-only">{t.ver} </span>{r.v}</span>
                </li>
              ))}
            </ul>
            <p className="hs-note">{t.arNote}</p>
          </div>
        </div>
      </section>

      {/* 2. Süni intellekt tərcüməsi */}
      <section className="ui-section ui-section--tight" aria-labelledby="hs-ai-h">
        <div className="ui-container ui-container--narrow hs-stack">
          <h2 id="hs-ai-h" className="ui-title ui-title--sm">{t.aiH}</h2>
          <div className="ui-card hs-card">
            {t.aiP.map(p => <p key={p}>{p}</p>)}
            <h3 className="hs-h3">{t.aiLangs}</h3>
            <ul className="ui-chips hs-chips" data-testid="hs-ai-langs">
              {AI_ROWS.map(r => (
                <li key={r.code} className="hs-chip" lang={r.code} dir={r.dir}>{r.name}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 3. Ərəbcə mətn — fawazahmed0/hadith-api */}
      <section className="ui-section ui-section--tight" aria-labelledby="hs-ar-h">
        <div className="ui-container ui-container--narrow hs-stack">
          <h2 id="hs-ar-h" className="ui-title ui-title--sm">{t.arH}</h2>
          <div className="ui-card hs-card" data-testid="hs-arabic">
            {t.arP.map(p => <p key={p}>{p}</p>)}
            <p><ExtLink href={HSRC_LINKS.fawaz}>fawazahmed0/hadith-api</ExtLink> · <ExtLink href={HSRC_LINKS.unlicense}>Unlicense</ExtLink></p>
            <h3 className="hs-h3">{t.editions}</h3>
            <ul className="ui-chips hs-chips" dir="ltr">
              {HSRC_EDITIONS.map(e => <li key={e} className="hs-chip ui-mono">{e}</li>)}
            </ul>
            <h3 className="hs-h3">{t.nawawiH}</h3>
            <p>{t.nawawiP}</p>
            <p className="hs-sub">{t.nawawiSrc}</p>
            <ul className="hs-links">
              {NAWAWI_SOURCES.map(s => (
                <li key={s.url}><ExtLink href={s.url}><span dir="ltr" lang="en">{s.label}</span></ExtLink></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 4. Dərəcə */}
      <section className="ui-section ui-section--tight" aria-labelledby="hs-gr-h">
        <div className="ui-container ui-container--narrow hs-stack">
          <h2 id="hs-gr-h" className="ui-title ui-title--sm">{t.grH}</h2>
          <div className="ui-card hs-card">
            <p>{t.grLead}</p>
            <ol className="hs-rules">
              {t.grRules.map(x => <li key={x}>{x}</li>)}
            </ol>
            <p className="hs-note">{t.grOther}</p>
          </div>
        </div>
      </section>

      {/* 5. Bölmələr */}
      <section className="ui-section ui-section--tight" aria-labelledby="hs-sec-h">
        <div className="ui-container ui-container--narrow hs-stack">
          <h2 id="hs-sec-h" className="ui-title ui-title--sm">{t.secH}</h2>
          <ul className="hs-sections">
            {[['hadith', 'hadith'], ['library', 'hadithbooks'], ['enc', 'hadeethenc'], ['nawawi', 'nawawi40']].map(([k, page]) => (
              <li key={k} className="ui-card hs-card">
                <h3 className="hs-h3">
                  <PageLink to={page} setPage={setPage} className="ui-link"><Icon name={page} size={18} /> {t.sections[k].h}</PageLink>
                </h3>
                <p>{t.sections[k].p}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 6. Tərcüməsiz hədis göstərilmir + səhv bildirmək */}
      <section className="ui-section ui-section--tight" aria-labelledby="hs-rule-h">
        <div className="ui-container ui-container--narrow hs-stack">
          <h2 id="hs-rule-h" className="ui-title ui-title--sm">{t.ruleH}</h2>
          <div className="ui-card hs-card">
            {t.ruleP.map(p => <p key={p}>{p}</p>)}
          </div>
          <div className="ui-callout ui-callout--note">
            <Icon name="alert" size={20} />
            <div>
              <strong className="ui-callout__title">{t.reportH}</strong>
              <p>{t.reportP}</p>
              <p className="hs-actions">
                <ExtLink href={HSRC_LINKS.he}>{t.report}</ExtLink>
                <PageLink to="licenses" setPage={setPage} className="ui-link">{t.licenses}</PageLink>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
