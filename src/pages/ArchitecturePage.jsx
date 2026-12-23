// ═══════════════════════════════════════════════════════
// /architecture — «İslam memarlığı»: saytın memarlıq və irs səhifələri bir xəritədə və bir zaman xəttində
//
// • Məlumat: src/data/architecture.js (səhifə açarı, yer, səhifədə yazılan tarix — testlə yoxlanılır).
// • Xəritə: components/architecture/ArchMap (d3-geo + world-atlas qurusu, tənbəl); zaman xətti — ArchTimeline.
// • Süzgəc (Hamısı / Məscidlər / Məscidin hissələri / Şəhər) hər ikisinə təsir edir; seçim saxlanmır.
// • Prerender = ilk render: yaddaş oxunmur, quru mount-dan sonra gəlir. Mətnlər: architecture/archText.js.
// ═══════════════════════════════════════════════════════
import { useMemo, useState } from 'react'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import PageLink from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import ArchMap from '../components/architecture/ArchMap'
import ArchTimeline from '../components/architecture/ArchTimeline'
import { ARCH_T } from '../components/architecture/archText'
import { ARCH_ITEMS, ARCH_CATS, ARCH_PLACES, placesOf, timelineLayout, yearOf } from '../data/architecture'
import { navGroupLabel, navLabel } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/ArchitecturePage.css'

const RELATED = [
  { page: 'quranplaces', title: { az: 'Quranda adı keçən yerlər', en: 'Places named in the Quran', ru: 'Места, названные в Коране', ar: 'أماكن سمّاها القرآن', tr: 'Kur’an’da adı geçen yerler' },
    text: { az: 'Xəritədə — adının keçdiyi ayələrlə', en: 'On a map — with the ayahs that name them', ru: 'На карте — с аятами, где они названы', ar: 'على الخريطة مع الآيات التي ذكرتها', tr: 'Haritada — adlarının geçtiği âyetlerle' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Dövrlər, elm və ixtiralar', en: 'Eras, science and inventions', ru: 'Эпохи, наука и изобретения', ar: 'العصور والعلوم والاختراعات', tr: 'Dönemler, bilim ve icatlar' } },
  { page: 'holyplaces', title: { az: 'Müqəddəs yerlər', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal yerler' },
    text: { az: 'Məkkə, Mədinə və Qüds', en: 'Makkah, Madinah and al-Quds', ru: 'Мекка, Медина и аль-Кудс', ar: 'مكة والمدينة والقدس', tr: 'Mekke, Medine ve Kudüs' } },
  { page: 'mosques', title: { az: 'Yaxınlıqdakı məscidlər', en: 'Mosques near me', ru: 'Мечети рядом', ar: 'المساجد القريبة', tr: 'Yakındaki camiler' },
    text: { az: 'Xəritədə ən yaxın məscidlər', en: 'The nearest mosques on a map', ru: 'Ближайшие мечети на карте', ar: 'أقرب المساجد على الخريطة', tr: 'Haritada en yakın camiler' } },
]

export default function ArchitecturePage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(ARCH_T, lang, 'en')
  const [cat, setCat] = useState('all')
  const [sel, setSel] = useState(null)
  const [hi, setHi] = useState(null)
  const items = useMemo(() => (cat === 'all' ? ARCH_ITEMS : ARCH_ITEMS.filter(it => it.cat === cat)), [cat])
  const places = useMemo(() => placesOf(items), [items])
  const layout = useMemo(() => timelineLayout(items), [items])
  const undated = items.filter(it => yearOf(it) == null)
  const pickCat = (c) => {
    setCat(c)
    // Seçilmiş yer süzgəcdən sonra qalmırsa — paneli bağla
    if (sel && !(c === 'all' ? ARCH_ITEMS : ARCH_ITEMS.filter(it => it.cat === c)).some(it => it.place === sel)) setSel(null)
  }
  return (
    <div className="arc-page">
      <header className="ui-page-hero arc-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel('history', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight">
        <div className="ui-container">
          <div className="arc-filter" role="group" aria-label={t.filter}>
            {['all', ...ARCH_CATS].map(c => (
              <button key={c} type="button" className="ui-chip" aria-pressed={cat === c} onClick={() => pickCat(c)} data-testid={`arc-cat-${c}`}>{t.cats[c]}</button>
            ))}
          </div>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="arc-map-h">
        <div className="ui-container">
          <h2 id="arc-map-h" className="ui-title ui-title--sm"><Icon name="globe" size={20} /> {t.mapTitle}</h2>
          <p className="arc-sub">{t.mapLead}</p>
          <ArchMap t={t} lang={lang} places={places} sel={sel} onSel={setSel} hi={hi} setPage={setPage} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="arc-tl-h">
        <div className="ui-container">
          <h2 id="arc-tl-h" className="ui-title ui-title--sm"><Icon name="clock" size={20} /> {t.timelineTitle}</h2>
          <p className="arc-sub">{t.timelineLead}</p>
          <ArchTimeline t={t} lang={lang} layout={layout} setPage={setPage} onHi={setHi} />
          {undated.length > 0 && (
            <div className="arc-undated">
              <h3 className="arc-undated__h">{t.undatedTitle}</h3>
              <p className="arc-sub">{t.undatedLead}</p>
              <ul className="arc-undated__list">
                {undated.map(it => (
                  <li key={it.page}>
                    <PageLink to={it.page} setPage={setPage} className="ui-chip arc-undated__link">
                      <Icon name={it.page} size={16} /> {navLabel(it.page, lang)} · {pickUi(ARCH_PLACES[it.place].name, lang, 'en')}
                    </PageLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="arc-note"><Icon name="info" size={16} /> {t.note}</p>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="arc-rel-h">
        <div className="ui-container">
          <h2 id="arc-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
