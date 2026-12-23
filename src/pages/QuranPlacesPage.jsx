// ═══════════════════════════════════════════════════════
// /quran-places — «Quranda adı keçən yerlər»: xəritə + hər yerin adının keçdiyi ayələr
//
// • Məlumat: src/data/quranPlaces.js (formalar, ayələr, yer növü və qeyd — testlə Quran mətnində yoxlanılır).
// • Xəritə: components/quranplaces/QpMap (d3-geo + world-atlas qurusu, mount-dan sonra); panel — QpPanel.
// • Seçim: susmaya görə Məkkə; ünvanda #<id> varsa mount-dan sonra həmin yer (paylaşmaq üçün hash yenilənir).
// • Prerender = ilk render: yaddaş oxunmur, tərcümə və quru mount-dan sonra gəlir. Mətnlər: quranplaces/qpText.js.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import QpMap from '../components/quranplaces/QpMap'
import QpPanel, { useQpTranslation } from '../components/quranplaces/QpPanel'
import { QPL_T } from '../components/quranplaces/qpText'
import { QP_PLACES, placeRefs } from '../data/quranPlaces'
import { navGroupLabel } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/QuranPlacesPage.css'

const RELATED = [
  { page: 'quranprophets', title: { az: 'Quranda peyğəmbərlər', en: 'Prophets in the Quran', ru: 'Пророки в Коране', ar: 'الأنبياء في القرآن', tr: 'Kur’an’da peygamberler' },
    text: { az: '25 ad — neçə dəfə və harada keçir', en: '25 names — how often and where they occur', ru: '25 имён — сколько раз и где', ar: '٢٥ اسمًا — كم مرة وأين وردت', tr: '25 ad — kaç kez ve nerede geçer' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Peyğəmbərlər, dövrlər və xəritələr', en: 'Prophets, eras and maps', ru: 'Пророки, эпохи и карты', ar: 'الأنبياء والعصور والخرائط', tr: 'Peygamberler, dönemler ve haritalar' } },
  { page: 'architecture', title: { az: 'İslam memarlığı', en: 'Islamic architecture', ru: 'Исламская архитектура', ar: 'العمارة الإسلامية', tr: 'İslam mimarisi' },
    text: { az: 'Memarlıq səhifələri xəritədə və zaman xəttində', en: 'The architecture pages on a map and a timeline', ru: 'Страницы об архитектуре на карте и ленте времени', ar: 'صفحات العمارة على خريطة وخط زمني', tr: 'Mimari sayfaları haritada ve zaman çizelgesinde' } },
  { page: 'holyplaces', title: { az: 'Müqəddəs yerlər', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal yerler' },
    text: { az: 'Məkkə, Mədinə və Qüds', en: 'Makkah, Madinah and al-Quds', ru: 'Мекка, Медина и аль-Кудс', ar: 'مكة والمدينة والقدس', tr: 'Mekke, Medine ve Kudüs' } },
]
const byId = (id) => QP_PLACES.find(p => p.id === id)

export default function QuranPlacesPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(QPL_T, lang, 'en')
  const [sel, setSel] = useState('makkah')
  const { tr, err } = useQpTranslation(lang)
  const panelRef = useRef(null)
  // Ünvandakı #<id> — mount-dan sonra
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id && byId(id)) setSel(id)
  }, [])
  const pick = (id, scroll) => {
    setSel(id)
    try { window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#${id}`) } catch { /* köhnə brauzer */ }
    if (scroll) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }))
    }
  }
  const cur = sel ? byId(sel) : null
  const N = (o) => pickUi(o, lang, 'en')

  return (
    <div className="qp-page">
      <header className="ui-page-hero qp-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel('quran', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="qp-list-h">
        <div className="ui-container">
          <h2 id="qp-list-h" className="ui-title ui-title--sm">{t.listTitle}</h2>
          <ul className="qp-chips">
            {QP_PLACES.map(p => (
              <li key={p.id}>
                <button type="button" className={`ui-chip qp-chip qp-chip--${p.loc}`} aria-pressed={sel === p.id} onClick={() => pick(p.id, true)} data-testid={`qp-chip-${p.id}`}>
                  <span className="qp-chip__mark" aria-hidden="true" />
                  {N(p.name)}
                  <small>{t.ayahs(placeRefs(p).length)}{p.loc === 'none' ? ` · ${t.noPin}` : ''}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="qp-map-h">
        <div className="ui-container">
          <h2 id="qp-map-h" className="ui-title ui-title--sm"><Icon name="globe" size={20} /> {t.mapTitle}</h2>
          <p className="qp-sub">{t.mapLead}</p>
          <QpMap t={t} lang={lang} places={QP_PLACES} sel={sel} onSel={(id) => pick(id, true)} />
          <ul className="qp-legend" aria-label={t.mapTitle}>
            <li><span className="qp-legend__k qp-legend__k--exact" aria-hidden="true" /> {t.legendExact}</li>
            <li><span className="qp-legend__k qp-legend__k--area" aria-hidden="true" /> {t.legendArea}</li>
            <li><span className="qp-legend__k qp-legend__k--disputed" aria-hidden="true" /> {t.legendDisputed}</li>
          </ul>
          <p className="qp-note"><Icon name="info" size={16} /> {t.mapNote}</p>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-label={cur ? N(cur.name) : t.mapTitle}>
        {/* Seçim dəyişəndə ekran oxuyucusu yalnız qısa xəbəri oxuyur (bütün paneli yox) */}
        <p className="ui-sr-only" aria-live="polite" data-testid="qp-status">{cur ? `${N(cur.name)} — ${t.ayahs(placeRefs(cur).length)}` : ''}</p>
        <div className="ui-container qp-panel-wrap" ref={panelRef}>
          {cur
            ? <QpPanel place={cur} t={t} lang={lang} tr={tr} err={err} onClose={() => setSel(null)} />
            : <p className="qp-sub">{t.choose}</p>}
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="qp-rel-h">
        <div className="ui-container">
          <p className="qp-note"><Icon name="info" size={16} /> {t.method}</p>
          <h2 id="qp-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
