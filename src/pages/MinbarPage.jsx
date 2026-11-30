// ═══════════════════════════════════════════════════════
// /minbar — «Minbər»
//
// • Pillə-pillə çıxış: components/minbar/MinbarClimb.jsx + MinbarArt.jsx — üç forma (Peyğəmbərin ﷺ
//   minbəri TDV təsviri ilə, Kutubiyyə, Osmanlı mərmər minbəri), işıq nöqtəsi pillədən pilləyə.
// • Kündəkari: components/minbar/Kundekari.jsx — mismarsız/yapışqansız lövhə, rütubət müqayisəsi.
// • Tarix: tanınmış minbərlər (MB_HISTORY), hər biri mənbə ilə.
// • Hədis: mətn/dərəcə YAZILMIR — yalnız istinad (saytın hədis kitabxanası), content-review gözləyir.
// • Məlumat və mənbələr: components/minbar/minbarData.js; mətnlər: minbarText.js (5 əsas dil).
// • Prerender = ilk render: Osmanlı forması, pillə 0, lövhə yığılmış və quru.
// ═══════════════════════════════════════════════════════
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import MinbarClimb from '../components/minbar/MinbarClimb'
import Kundekari from '../components/minbar/Kundekari'
import MbSources from '../components/minbar/MbSources'
import { MB_T } from '../components/minbar/minbarText'
import { MB_SRC, MB_HISTORY, MB_FACTS, MB_SHOW_HADITH_REF, MB_HADITH, srcList } from '../components/minbar/minbarData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { localizeSource } from '../utils/sourceNames'
import { pickUi } from '../utils/uiText'
import '../styles/MinbarPage.css'

const ALL_SRC = Object.values(MB_SRC)

const RELATED = [
  { page: 'nabawiexpansion', title: { az: 'Məscidi-Nəbəvinin genişlənməsi', en: 'Expansions of the Prophet’s Mosque', ru: 'Расширения Мечети Пророка', ar: 'توسعات المسجد النبوي', tr: 'Mescid-i Nebevî’nin genişlemeleri' },
    text: { az: 'Minbər və Rövzə dövrbədövr böyüyən planda', en: 'The minbar and the Rawdah on a plan growing era by era', ru: 'Минбар и Рауда на плане, растущем от эпохи к эпохе', ar: 'المنبر والروضة على مسقط يكبر عصرًا بعد عصر', tr: 'Minber ve Ravza dönem dönem büyüyen planda' } },
  { page: 'mihrab', icon: 'qibla', title: { az: 'Mehrab və qiblə', en: 'The mihrab and the qibla', ru: 'Михраб и кибла', ar: 'المحراب والقبلة', tr: 'Mihrap ve kıble' },
    text: { az: 'Mehrabı qurun, qiblənin tarixi', en: 'Build a mihrab; how the qibla was found', ru: 'Постройте михраб; как находили киблу', ar: 'ابنِ محرابًا، وكيف عُرفت القبلة', tr: 'Mihrabı kurun; kıble nasıl bulunurdu' } },
  { page: 'hadithbooks', title: { az: 'Hədis kitabxanası', en: 'Hadith library', ru: 'Библиотека хадисов', ar: 'مكتبة الحديث', tr: 'Hadis kütüphanesi' },
    text: { az: 'Səhih əl-Buxari və digər kitablar', en: 'Sahih al-Bukhari and other collections', ru: '«Сахих» аль-Бухари и другие сборники', ar: 'صحيح البخاري وكتب أخرى', tr: 'Sahîh-i Buhârî ve diğer kitaplar' } },
  { page: 'muqarnas', title: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' },
    text: { az: 'Planı çəkin — tağa aşağıdan baxın', en: 'Draw the plan, look up into the vault', ru: 'Начертите план и посмотрите на свод снизу', ar: 'ارسم المسقط وانظر إلى القبو من الأسفل', tr: 'Planı çizin, tonoza aşağıdan bakın' } },
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' },
    text: { az: 'Eyni azan üç məkanda', en: 'The same adhan in three spaces', ru: 'Один азан в трёх пространствах', ar: 'الأذان نفسه في ثلاثة أماكن', tr: 'Aynı ezan üç mekânda' } },
]

export default function MinbarPage({ setPage }) {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(MB_T, lang, 'en')
  const libHref = pathFor('hadithbooks', lang)
  const go = (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
  const hadithLinks = (list) => list.map(h => {
    const href = `${libHref}#${h.book}/${h.sec}/${h.n}`
    return (
      <a key={h.n} href={href} onClick={go(href)} className="mb-hlink" data-testid="mb-hadith-link">
        <Icon name="hadithbooks" size={16} /> <span>{localizeSource(h.label, lang)}</span><span className="ui-sr-only"> — {t.readHadith}</span>
      </a>
    )
  })
  return (
    <div className="mb-page">
      <header className="ui-page-hero mb-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('minbar') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="arrowUp" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="mb-climb-h">
        <div className="ui-container">
          <MinbarClimb t={t} />
          {MB_SHOW_HADITH_REF && (
            <aside className="ui-card ui-card--sunken mb-about mb-hadith" aria-labelledby="mb-hadith-h" data-testid="mb-hadith">
              <h2 id="mb-hadith-h" className="mb-about__h"><Icon name="hadith" size={18} /> {t.hadithTitle}</h2>
              <p>{t.hadithText}</p>
              <p className="mb-hrow"><span className="mb-hrow__lbl">{t.sahlLabel}:</span> {hadithLinks(MB_HADITH.sahl)}</p>
              <p className="mb-hrow"><span className="mb-hrow__lbl">{t.jabirLabel}:</span> {hadithLinks(MB_HADITH.jabir)}</p>
            </aside>
          )}
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="mb-k-h">
        <div className="ui-container">
          <h2 id="mb-k-h" className="ui-title ui-title--sm">{t.kTitle}</h2>
          <p className="mb-lead">{t.kLead}</p>
          <Kundekari t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="mb-hist-h">
        <div className="ui-container">
          <h2 id="mb-hist-h" className="ui-title ui-title--sm">{t.histTitle}</h2>
          <p className="mb-lead">{t.histLead}</p>
          <ol className="mb-tl" data-testid="mb-history">
            {MB_HISTORY.map(hh => {
              const ht = t.hist[hh.id]
              return (
                <li key={hh.id} className="mb-tl__item" data-id={hh.id} data-testid="mb-hist">
                  <span className="mb-tl__dot" aria-hidden="true" />
                  <div className="ui-card mb-tl__card">
                    <p className="mb-tl__when">{ht.when}</p>
                    <h3 className="mb-tl__h">{ht.title}</h3>
                    <p>{ht.text}</p>
                    <MbSources items={srcList(hh.src)} title={t.sources} />
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="mb-facts-h">
        <div className="ui-container">
          <h2 id="mb-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="mb-facts" data-testid="mb-facts">
            {MB_FACTS.map(f => (
              <li key={f.id} className="ui-card mb-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <MbSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="mb-src-h">
        <div className="ui-container">
          <h2 id="mb-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="mb-srclist" data-testid="mb-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken mb-about" aria-labelledby="mb-about-h">
            <h2 id="mb-about-h" className="mb-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="mb-rel-h">
        <div className="ui-container">
          <h2 id="mb-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
