// ═══════════════════════════════════════════════════════
// /kiswa — «Kəbənin örtüyü: Kisva yaxından»
//
// • Şəkil: components/kiswa/KiswaArt.jsx — qara ipək açılır, kəmər qızılı sapla «tikilir», adlı hissələr görünür.
//   Hissəyə toxunmaq (və ya aşağıdakı düymə) izah panelini açır: YALNIZ spec-dəki təhlükəsiz ifadə + mənbə.
// • Məlumat: data/kiswaHilye.js (hissələr, faktlar, muzey nümunələri, mənbələr); mətnlər: components/kiswa/kiswaText.js.
// • Ayələr: saytın Quran mətni (kiswaHilyeAyahs.gen.js), tərcümə mount-dan sonra (KhAyahs.jsx).
//   Ayələr yalnız künc panellərində (İxlas) və TARİXİ MUZEY nümunələrində — «bugünkü kisva» kimi yox.
// • Prerender = ilk render: seçilmiş hissə — birinci (hizam).
// ═══════════════════════════════════════════════════════
import { useRef, useState } from 'react'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import KiswaArt from '../components/kiswa/KiswaArt'
import { KhAyahRange, KhSources, useKhTranslation } from '../components/kiswa/KhAyahs'
import { useArtPlay, reducedMotion } from '../components/kiswa/useArtPlay'
import { KS_T } from '../components/kiswa/kiswaText'
import { KS_PARTS, KS_FACTS, KS_MUSEUM, KS_SRC } from '../data/kiswaHilye'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/KiswaPage.css'

const ORDER = KS_PARTS.map(p => p.id)
const srcList = (ids) => ids.map(id => KS_SRC[id]).filter(Boolean)

const RELATED = [
  { page: 'holyplaces', title: { az: 'Müqəddəs yerlər', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal mekânlar' },
    text: { az: 'Kəbənin 3D modeli və tarixi', en: 'A 3D model of the Kaaba and its history', ru: 'Трёхмерная модель Каабы и её история', ar: 'نموذج ثلاثي الأبعاد للكعبة وتاريخها', tr: 'Kâbe’nin 3D modeli ve tarihi' } },
  { page: 'hajjguide', title: { az: 'Həcc və ümrə bələdçisi', en: 'Hajj & Umrah guide', ru: 'Хадж и умра', ar: 'دليل الحج والعمرة', tr: 'Hac ve umre rehberi' },
    text: { az: 'Təvaf və digər əməllər addım-addım', en: 'Tawaf and the other rites step by step', ru: 'Таваф и другие обряды шаг за шагом', ar: 'الطواف وسائر المناسك خطوة بخطوة', tr: 'Tavaf ve diğer menasik adım adım' } },
  { page: 'qibla', title: { az: 'Qiblə', en: 'Qibla', ru: 'Кибла', ar: 'القبلة', tr: 'Kıble' },
    text: { az: 'Kəbənin istiqaməti və məsafəsi', en: 'Direction and distance to the Kaaba', ru: 'Направление и расстояние до Каабы', ar: 'اتجاه الكعبة والمسافة إليها', tr: 'Kâbe’nin yönü ve uzaklığı' } },
  { page: 'hilye', title: { az: 'Hilyə-i Şərif', en: 'Hilye-i Sherif', ru: 'Хилье-и шериф', ar: 'الحلية الشريفة', tr: 'Hilye-i Şerîf' },
    text: { az: 'Osmanlı xəttatlıq lövhəsi hissə-hissə', en: 'An Ottoman calligraphic panel, part by part', ru: 'Османская каллиграфическая панель по частям', ar: 'لوحة خطية عثمانية جزءًا جزءًا', tr: 'Osmanlı hat levhası, bölüm bölüm' } },
  { page: 'kaabadoor', title: { az: 'Kəbənin qapısı və açarı', en: 'The Kaaba door and key', ru: 'Дверь и ключ Каабы', ar: 'باب الكعبة ومفتاحها', tr: 'Kâbe’nin kapısı ve anahtarı' },
    text: { az: 'Qızıl qapı, onun tarixi və açarı saxlayan Bəni Şeybə', en: 'The gold door, its history and Banu Shaybah who keep the key', ru: 'Золотая дверь, её история и Бану Шайба — хранители ключа', ar: 'الباب الذهبي وتاريخه وبنو شيبة حفظة المفتاح', tr: 'Altın kapı, tarihi ve anahtarı saklayan Benî Şeybe' } },
]

export default function KiswaPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(KS_T, lang, 'en')
  const [sel, setSel] = useState(ORDER[0])
  const [openM, setOpenM] = useState(() => new Set())
  const { tr, err } = useKhTranslation(lang)
  const art = useArtPlay()
  const panelRef = useRef(null)
  const part = KS_PARTS.find(p => p.id === sel)
  const pt = t.parts[sel]

  // Şəkildə toxunma: hissəni seç; telefonda panel şəklin altındadır — görünmürsə ona sürüşdür
  const pickFromArt = (id) => {
    setSel(id)
    const el = panelRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }
  // Muzey nümunəsinə keçid: kartı aç, ona sürüşdür, fokusla
  const goMuseum = (e, id) => {
    e.preventDefault()
    setOpenM(s => new Set(s).add(id))
    const el = document.getElementById(`m-${id}`)
    if (!el) return
    el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
    el.querySelector('h3')?.focus({ preventScroll: true })
  }
  const toggleM = (id, open) => setOpenM(s => { const n = new Set(s); if (open) n.add(id); else n.delete(id); return n })

  return (
    <div className="ks-page">
      <header className="ui-page-hero ks-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('kiswa'), lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="kiswa" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="ks-parts-h">
        <div className="ui-container ks-explore">
          <figure className={`ui-card ks-stage${art.wait ? ' is-wait' : ''}`} ref={art.ref} data-testid="ks-art">
            <div className="ks-stage__art" key={art.key}>
              <KiswaArt sel={sel} onPick={pickFromArt} order={ORDER} />
            </div>
            <figcaption className="ks-stage__cap">
              <span className="ui-sr-only">{t.artLabel}. </span>
              <small>{t.schematic}</small>
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm kh-replay" onClick={art.replay} data-testid="ks-replay">
                <Icon name="refresh" size={16} /> {t.replay}
              </button>
            </figcaption>
          </figure>

          <div className="ks-side">
            <h2 id="ks-parts-h" className="ui-title ui-title--sm">{t.partsTitle}</h2>
            <div className="ks-chips" role="group" aria-labelledby="ks-parts-h">
              {KS_PARTS.map((p, i) => (
                <button key={p.id} type="button" className="ks-chip" aria-pressed={sel === p.id} aria-controls="ks-panel"
                  onClick={() => setSel(p.id)} data-testid="ks-chip" data-part={p.id}>
                  <span className="ks-chip__n" aria-hidden="true">{i + 1}</span> {t.parts[p.id].name}
                </button>
              ))}
            </div>
            <p className="ui-sr-only" role="status" data-testid="ks-status">{pt.name}</p>
            <div id="ks-panel" ref={panelRef} className="ui-card ks-panel" data-testid="ks-panel" data-part={sel}>
              <p className="ks-panel__step">{t.partOf(ORDER.indexOf(sel) + 1, ORDER.length)}</p>
              <h3 className="ks-panel__h">{pt.name}</h3>
              <p>{pt.text}</p>
              {pt.note && <p className="ks-panel__note">{pt.note}</p>}
              {part.refs?.map(r => <KhAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} testId="ks-panel-ayah" />)}
              {part.museum && (
                <p><a href={`#m-${part.museum}`} className="ks-mlink" onClick={(e) => goMuseum(e, part.museum)} data-testid="ks-museum-link">
                  <Icon name="arrowDown" size={16} /> {t.museumLink}
                </a></p>
              )}
              <KhSources items={srcList(part.src)} title={t.sources} />
            </div>
          </div>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="ks-facts-h">
        <div className="ui-container">
          <h2 id="ks-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="ks-facts" data-testid="ks-facts">
            {KS_FACTS.map(f => (
              <li key={f.id} className="ui-card ks-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <KhSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="ks-museum-h">
        <div className="ui-container">
          <h2 id="ks-museum-h" className="ui-title ui-title--sm">{t.museumTitle}</h2>
          <p className="ks-museum__lead">{t.museumLead}</p>
          <ul className="ks-museum" data-testid="ks-museum">
            {KS_MUSEUM.map(m => {
              const mt = t.museum[m.id]
              return (
                <li key={m.id} id={`m-${m.id}`} className="ui-card ks-mcard" data-testid="ks-mcard" data-id={m.id}>
                  <span className="ui-badge ui-badge--accent ks-badge"><Icon name="info" size={14} /> {t.notCurrent}</span>
                  <h3 className="ks-mcard__h" tabIndex={-1}>{mt.title}</h3>
                  <p className="ks-mcard__when">{mt.when}</p>
                  <p>{mt.text}</p>
                  <details open={openM.has(m.id)} onToggle={(e) => toggleM(m.id, e.currentTarget.open)} className="ks-mcard__ayahs">
                    <summary>{t.showAyahs}</summary>
                    {openM.has(m.id) && m.refs.map(r => <KhAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} />)}
                  </details>
                  <KhSources items={[{ label: m.src, url: m.url }]} title={t.sources} />
                </li>
              )
            })}
          </ul>
          <aside className="ui-card ui-card--sunken ks-about" aria-labelledby="ks-about-h">
            <h2 id="ks-about-h" className="ks-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="ks-rel-h">
        <div className="ui-container">
          <h2 id="ks-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
