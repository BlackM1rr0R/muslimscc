// ═══════════════════════════════════════════════════════
// /bimaristan — «Bimaristan: İslam xəstəxanaları»
//
// • Plan: components/bimaristan/BmPlan.jsx — Dəməşqdəki Nur əd-Din (1154) və Qahirədəki Qalavun (1284–85)
//   xəstəxanalarının sxematik planı; hissə düymələri izah panelini açır (mənbə ilə), «Suyu aç» hovuz və kanalları canlandırır.
// • Vəqf: components/bimaristan/BmWaqf.jsx — banisindən xəstəyə qədər gəlirin yolu.
// • Faktlar: hər biri mənbəli; alimlərin həyatı təkrarlanmır — /history (elm adamları) bölməsinə keçid.
// • Məlumat və mənbələr: bimaristanData.js; mətnlər: bimaristanText.js (5 əsas dil). Hədis/ayə yoxdur.
// • Prerender = ilk render: Nur əd-Din, su bağlı, birinci hissə, birinci addım.
// ═══════════════════════════════════════════════════════
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import BmPlan from '../components/bimaristan/BmPlan'
import BmWaqf from '../components/bimaristan/BmWaqf'
import BmSources from '../components/bimaristan/BmSources'
import { BM_T } from '../components/bimaristan/bimaristanText'
import { BM_SRC, BM_FACTS, srcList } from '../components/bimaristan/bimaristanData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { pickUi } from '../utils/uiText'
import '../styles/BimaristanPage.css'

const ALL_SRC = Object.values(BM_SRC)

const RELATED = [
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Elm adamları, o cümlədən İbn ən-Nəfis', en: 'Scientists, including Ibn al-Nafis', ru: 'Учёные, в том числе Ибн ан-Нафис', ar: 'العلماء ومنهم ابن النفيس', tr: 'Bilim insanları, İbnü’n-Nefîs dahil' } },
  { page: 'baytalhikma', title: { az: 'Beytül-Hikmə və tərcümə hərəkatı', en: 'The House of Wisdom and the translation movement', ru: 'Дом мудрости и движение переводов', ar: 'بيت الحكمة وحركة الترجمة', tr: 'Beytülhikme ve tercüme hareketi' },
    // lang-ok[Qalen]: yunan həkimi Galenin azərbaycanca adı
    text: { az: 'Qalenin kitabları ərəbcəyə necə keçdi', en: 'How Galen’s books came into Arabic', ru: 'Как книги Галена пришли в арабский', ar: 'كيف انتقلت كتب جالينوس إلى العربية', tr: 'Câlînûs’un kitapları Arapça’ya nasıl geçti' } },
  { page: 'sebil', title: { az: 'Səbil', en: 'The sebil', ru: 'Себиль', ar: 'السبيل', tr: 'Sebil' },
    text: { az: 'Vəqfin saxladığı su çeşməsi', en: 'A water fountain kept by a waqf', ru: 'Фонтан, который содержал вакф', ar: 'سقاية يقوم عليها وقف', tr: 'Vakfın yaşattığı su yapısı' } },
  { page: 'jariyah', title: { az: 'Davamlı sədəqə', en: 'Ongoing charity', ru: 'Непрерывная милостыня', ar: 'الصدقة الجارية', tr: 'Sadaka-i câriye' },
    text: { az: 'Davamlı sədəqələrin şəxsi qeydi', en: 'A private record of your ongoing charity', ru: 'Личный учёт непрерывной милостыни', ar: 'سجل خاص لصدقاتك الجارية', tr: 'Sadaka-i câriyelerinizin kişisel kaydı' } },
]

export default function BimaristanPage({ setPage }) {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(BM_T, lang, 'en')
  const historyHref = pathFor('history', lang)
  return (
    <div className="bm-page">
      <header className="ui-page-hero bm-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('bimaristan') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="touch" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="bm-parts-h">
        <div className="ui-container">
          <BmPlan t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bm-waqf-h">
        <div className="ui-container">
          <h2 id="bm-waqf-h" className="ui-title ui-title--sm">{t.waqfTitle}</h2>
          <p className="bm-lead">{t.waqfLead}</p>
          <BmWaqf t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bm-facts-h">
        <div className="ui-container">
          <h2 id="bm-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="bm-facts" data-testid="bm-facts">
            {BM_FACTS.map(f => (
              <li key={f.id} className="ui-card bm-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <BmSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
          <p>
            <a href={historyHref} className="bm-link" data-testid="bm-history-link"
              onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(historyHref) } }}>
              <Icon name="history" size={16} /> {t.scholarsLink}
            </a>
          </p>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bm-src-h">
        <div className="ui-container">
          <h2 id="bm-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="bm-srclist" data-testid="bm-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken bm-about" aria-labelledby="bm-about-h">
            <h2 id="bm-about-h" className="bm-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="bm-rel-h">
        <div className="ui-container">
          <h2 id="bm-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
