// ═══════════════════════════════════════════════════════
// /dome-of-the-rock — «Qübbətüs-Səxra»
//
// • Planın qurulması: components/domerock/DrBuilder.jsx + DrArt.jsx — Creswell-in (Mauss) konstruksiyası:
//   dairə → iki çarpaz kvadrat → orta səkkizbucaq → xarici divarlar, arkada, daxili halqa, kasnaq və günbəz;
//   plan və kəsik yan-yana, ölçü cədvəli (hesablanmış / ölçülmüş).
// • Məscidül-Əqsa ilə fərq — neytral, mənbə ilə; hədis yalnız istinad (Buxari 1189).
// • Ayələr (4:171–172, İxlas) — saytın Quran mətni, generatorla (scripts/build-domerock-ayah.mjs).
// • Məlumat və mənbələr: components/domerock/drData.js; mətnlər: drText.js (5 əsas dil).
// • Prerender = ilk render: 1-ci addım (qaya), xətlər açıq; tərcümə mount-dan sonra yüklənir.
// ═══════════════════════════════════════════════════════
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import DrBuilder from '../components/domerock/DrBuilder'
import DrSources from '../components/domerock/DrSources'
import { useDrTranslation } from '../components/domerock/DrAyahs'
import { DR_T } from '../components/domerock/drText'
import { DR_SRC, DR_HISTORY, DR_FACTS, DR_HADITH, srcList } from '../components/domerock/drData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { localizeSource } from '../utils/sourceNames'
import { pickUi } from '../utils/uiText'
import '../styles/DomeOfTheRockPage.css'

const ALL_SRC = Object.values(DR_SRC)

const RELATED = [
  { page: 'holyplaces', title: { az: 'Müqəddəs məkanlar', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal mekânlar' },
    text: { az: 'Məkkə, Mədinə və Qüds', en: 'Makkah, Madinah and Jerusalem', ru: 'Мекка, Медина и Иерусалим', ar: 'مكة والمدينة والقدس', tr: 'Mekke, Medine ve Kudüs' } },
  { page: 'nabawiexpansion', title: { az: 'Məscidi-Nəbəvinin genişlənməsi', en: 'Expansions of the Prophet’s Mosque', ru: 'Расширения Мечети Пророка', ar: 'توسعات المسجد النبوي', tr: 'Mescid-i Nebevî’nin genişlemeleri' },
    text: { az: 'Dövrbədövr böyüyən plan', en: 'The plan growing era by era', ru: 'План, растущий от эпохи к эпохе', ar: 'المسقط يكبر عصرًا بعد عصر', tr: 'Dönem dönem büyüyen plan' } },
  { page: 'mihrab', icon: 'qibla', title: { az: 'Mehrab və qiblə', en: 'The mihrab and the qibla', ru: 'Михраб и кибла', ar: 'المحراب والقبلة', tr: 'Mihrap ve kıble' },
    text: { az: 'Mehrabı qurun, qiblənin tarixi', en: 'Build a mihrab; how the qibla was found', ru: 'Постройте михраб; как находили киблу', ar: 'ابنِ محرابًا، وكيف عُرفت القبلة', tr: 'Mihrabı kurun; kıble nasıl bulunurdu' } },
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' },
    text: { az: 'Eyni azan üç məkanda', en: 'The same adhan in three spaces', ru: 'Один азан в трёх пространствах', ar: 'الأذان نفسه في ثلاثة أماكن', tr: 'Aynı ezan üç mekânda' } },
]

export default function DomeOfTheRockPage({ setPage }) {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(DR_T, lang, 'en')
  const { tr, err } = useDrTranslation(lang)
  const libHref = pathFor('hadithbooks', lang)
  const go = (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
  return (
    <div className="dr-page">
      <header className="ui-page-hero dr-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('domeoftherock') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="chevron" size={16} className="ui-flip-rtl" /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="dr-build-h">
        <div className="ui-container">
          <DrBuilder t={t} lang={lang} tr={tr} err={err} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dr-aqsa-h">
        <div className="ui-container">
          <aside className="ui-card ui-card--sunken dr-about dr-aqsa" aria-labelledby="dr-aqsa-h" data-testid="dr-aqsa">
            <h2 id="dr-aqsa-h" className="dr-about__h"><Icon name="info" size={18} /> {t.aqsaTitle}</h2>
            <p>{t.aqsaText}</p>
            <p className="dr-hrow">
              <span className="dr-hrow__lbl">{t.hadithLabel}:</span>{' '}
              {DR_HADITH.map(h => {
                const href = `${libHref}#${h.book}/${h.sec}/${h.n}`
                return (
                  <a key={h.n} href={href} onClick={go(href)} className="dr-hlink" data-testid="dr-hadith-link">
                    <Icon name="hadithbooks" size={16} /> <span>{localizeSource(h.label, lang)}</span><span className="ui-sr-only"> — {t.readHadith}</span>
                  </a>
                )
              })}
            </p>
            <DrSources items={srcList(['britannica', 'tdvAqsa'])} title={t.sources} />
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dr-hist-h">
        <div className="ui-container">
          <h2 id="dr-hist-h" className="ui-title ui-title--sm">{t.histTitle}</h2>
          <p className="dr-lead">{t.histLead}</p>
          <ol className="dr-tl" data-testid="dr-history">
            {DR_HISTORY.map(hh => {
              const ht = t.hist[hh.id]
              return (
                <li key={hh.id} className="dr-tl__item" data-id={hh.id} data-testid="dr-hist">
                  <span className="dr-tl__dot" aria-hidden="true" />
                  <div className="ui-card dr-tl__card">
                    <p className="dr-tl__when">{ht.when}</p>
                    <h3 className="dr-tl__h">{ht.title}</h3>
                    <p>{ht.text}</p>
                    <DrSources items={srcList(hh.src)} title={t.sources} />
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dr-facts-h">
        <div className="ui-container">
          <h2 id="dr-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="dr-facts" data-testid="dr-facts">
            {DR_FACTS.map(f => (
              <li key={f.id} className="ui-card dr-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <DrSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dr-src-h">
        <div className="ui-container">
          <h2 id="dr-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="dr-srclist" data-testid="dr-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken dr-about" aria-labelledby="dr-about-h">
            <h2 id="dr-about-h" className="dr-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="dr-rel-h">
        <div className="ui-container">
          <h2 id="dr-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
