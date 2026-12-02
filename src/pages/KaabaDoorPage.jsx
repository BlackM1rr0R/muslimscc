// ═══════════════════════════════════════════════════════
// /kaaba-door — «Kəbənin qapısı və açarı»
//
// • Qapı: components/kaabadoor/DoorArt.jsx — bugünkü (h. 1399) qapının sxemi, iki tay CSS 3D ilə açılır
//   (yalnız transform). Hissəyə toxunmaq (və ya düymə) izah panelini açır: yalnız mənbənin dediyi + mənbə.
// • Qapılar xronologiyası, açar və Bəni Şeybə, muzeydəki açar kisələri — data/kaabaDoor.js; mətnlər —
//   components/kaabadoor/kaabaDoorText.js.
// • Açarın qaytarılması: yalnız «siyər və təfsir mənbələrində rəvayət olunur» + mənbə keçidləri; Nisa 4:58 —
//   saytın Quran mətni və tərcüməsi (KdAyahs.jsx), Quran oxuyucusuna keçid.
// • Qapı pərdəsi (sitarə) burada təkrarlanmır — /kiswa səhifəsinə keçid.
// • Prerender = ilk render: qapı bağlı, açar kisədən kənarda, seçilmiş hissə — birinci (iki tay).
// ═══════════════════════════════════════════════════════
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import DoorArt from '../components/kaabadoor/DoorArt'
import KeyArt from '../components/kaabadoor/KeyArt'
import { KdAyahRange, useKdTranslation } from '../components/kaabadoor/KdAyahs'
import { KhSources } from '../components/kiswa/KhAyahs'
import { reducedMotion } from '../components/kiswa/useArtPlay'
import { KD_T } from '../components/kaabadoor/kaabaDoorText'
import { KD_PARTS, KD_FACTS, KD_DOORS, KD_KEEPERS, KD_KEY_FACTS, KD_BAGS, KD_SRC, KD_HADITH, KD_SIZE } from '../data/kaabaDoor'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { localizeSource } from '../utils/sourceNames'
import { pickUi } from '../utils/uiText'
import '../styles/KaabaDoorPage.css'

const ORDER = KD_PARTS.map(p => p.id)
const srcList = (ids) => ids.map(id => KD_SRC[id]).filter(Boolean)

const RELATED = [
  { page: 'kiswa', title: { az: 'Kisva yaxından', en: 'The kiswa up close', ru: 'Кисва вблизи', ar: 'الكسوة عن قرب', tr: 'Yakından kisve' },
    text: { az: 'Kəbənin örtüyü və qapı pərdəsi — sitarə', en: 'The Kaaba’s covering and the door curtain — the sitara', ru: 'Покрывало Каабы и занавес двери — ситара', ar: 'كسوة الكعبة وستارة الباب', tr: 'Kâbe’nin örtüsü ve kapı perdesi: sitâre' } },
  { page: 'holyplaces', title: { az: 'Müqəddəs yerlər', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal mekânlar' },
    text: { az: 'Kəbənin 3D modeli və tarixi', en: 'A 3D model of the Kaaba and its history', ru: 'Трёхмерная модель Каабы и её история', ar: 'نموذج ثلاثي الأبعاد للكعبة وتاريخها', tr: 'Kâbe’nin 3D modeli ve tarihi' } },
  { page: 'seerah', title: { az: 'Siyər', en: 'Seerah', ru: 'Сира', ar: 'السيرة النبوية', tr: 'Siyer' },
    text: { az: 'Peyğəmbərin ﷺ həyatı, Məkkənin fəthi də daxil', en: 'The life of the Prophet ﷺ, including the conquest of Makkah', ru: 'Жизнь Пророка ﷺ, включая взятие Мекки', ar: 'حياة النبي ﷺ ومنها فتح مكة', tr: 'Peygamber’in ﷺ hayatı, Mekke’nin fethi dahil' } },
  { page: 'hajjguide', title: { az: 'Həcc və ümrə bələdçisi', en: 'Hajj & Umrah guide', ru: 'Хадж и умра', ar: 'دليل الحج والعمرة', tr: 'Hac ve umre rehberi' },
    text: { az: 'Təvaf və digər əməllər addım-addım', en: 'Tawaf and the other rites step by step', ru: 'Таваф и другие обряды шаг за шагом', ar: 'الطواف وسائر المناسك خطوة بخطوة', tr: 'Tavaf ve diğer menasik adım adım' } },
  { page: 'zamzam', title: { az: 'Zəmzəm quyusu', en: 'The Zamzam well', ru: 'Колодец Замзам', ar: 'بئر زمزم', tr: 'Zemzem kuyusu' },
    text: { az: 'Quyu kəsikdə və suyun yolu', en: 'The well in cross-section and the water’s journey', ru: 'Колодец в разрезе и путь воды', ar: 'البئر في مقطع ورحلة الماء', tr: 'Kesitte kuyu ve suyun yolu' } },
  { page: 'makkahthennow', title: { az: 'Məkkə: o zaman və indi', en: 'Makkah then and now', ru: 'Мекка тогда и сейчас', ar: 'مكة بين الأمس واليوم', tr: 'Mekke: dün ve bugün' },
    text: { az: '1889-cu il fotosu ilə müqayisə', en: 'Compared with a photograph of 1889', ru: 'Сравнение с фотографией 1889 года', ar: 'مقارنة مع صورة من سنة 1889', tr: '1889 fotoğrafıyla karşılaştırma' } },
]

export default function KaabaDoorPage({ setPage }) {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(KD_T, lang, 'en')
  const [sel, setSel] = useState(ORDER[0])
  const [open, setOpen] = useState(false)
  const [inBag, setInBag] = useState(false)
  const { tr, err } = useKdTranslation(lang)
  const panelRef = useRef(null)
  const part = KD_PARTS.find(p => p.id === sel)
  const pt = t.parts[sel]
  const go = (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
  const kiswaHref = pathFor('kiswa', lang)
  const historyHref = pathFor('holyplaces', lang)

  // Şəkildə toxunma: hissəni seç; telefonda panel şəklin altındadır — görünmürsə ona sürüşdür
  const pickFromArt = (id) => {
    setSel(id)
    const el = panelRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }
  const ayahs = (refs, testId) => (refs || []).map(r => <KdAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} testId={testId} />)

  return (
    <div className="kd-page">
      <header className="ui-page-hero kd-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('kaabadoor') || navGroupOf('kiswa'), lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="key" size={16} /> {t.how}</p>
        </div>
      </header>

      {/* ── Qapı: şəkil + hissələr ── */}
      <section className="ui-section ui-section--tight" aria-labelledby="kd-parts-h">
        <div className="ui-container kd-explore">
          <figure className="ui-card kd-stage" data-testid="kd-art">
            <div className="kd-stage__art">
              <DoorArt sel={sel} onPick={pickFromArt} order={ORDER} open={open} t={t} />
            </div>
            <figcaption className="kd-stage__cap">
              <span className="ui-sr-only">{t.artLabel}. </span>
              <button type="button" className="ui-btn ui-btn--primary ui-btn--sm kd-toggle" onClick={() => setOpen(o => !o)} data-testid="kd-door-toggle">
                <Icon name={open ? 'lock' : 'key'} size={16} /> {open ? t.close : t.open}
              </button>
              <span className="ui-sr-only" role="status" data-testid="kd-door-status">{open ? t.stOpen : t.stClosed}</span>
              <small>{t.schematic} {t.above(KD_SIZE.above)}.</small>
            </figcaption>
            <p className="kd-sitara">
              <Icon name="info" size={16} /> <span>{t.sitara}</span>{' '}
              <a href={kiswaHref} onClick={go(kiswaHref)} data-testid="kd-kiswa-link">{t.sitaraLink}</a>
            </p>
          </figure>

          <div className="kd-side">
            <h2 id="kd-parts-h" className="ui-title ui-title--sm">{t.partsTitle}</h2>
            <div className="kd-chips" role="group" aria-labelledby="kd-parts-h">
              {KD_PARTS.map((p, i) => (
                <button key={p.id} type="button" className="kd-chip" aria-pressed={sel === p.id} aria-controls="kd-panel"
                  onClick={() => setSel(p.id)} data-testid="kd-chip" data-part={p.id}>
                  <span className="kd-chip__n" aria-hidden="true">{i + 1}</span> {t.parts[p.id].name}
                </button>
              ))}
            </div>
            <p className="ui-sr-only" role="status" data-testid="kd-status">{pt.name}</p>
            <div id="kd-panel" ref={panelRef} className="ui-card kd-panel" data-testid="kd-panel" data-part={sel}>
              <p className="kd-panel__step">{t.partOf(ORDER.indexOf(sel) + 1, ORDER.length)}</p>
              <h3 className="kd-panel__h">{pt.name}</h3>
              <p>{pt.text}</p>
              {pt.note && <p className="kd-note">{pt.note}</p>}
              {ayahs(part.refs, 'kd-panel-ayah')}
              <KhSources items={srcList(part.src)} title={t.sources} />
            </div>
          </div>
        </div>
      </section>

      {/* ── Qapı haqqında faktlar ── */}
      <section className="ui-section ui-section--tight" aria-labelledby="kd-facts-h">
        <div className="ui-container">
          <h2 id="kd-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="kd-facts" data-testid="kd-facts">
            {KD_FACTS.map(f => (
              <li key={f.id} className="ui-card kd-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <KhSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Qapılar tarix boyu ── */}
      <section className="ui-section ui-section--tight" aria-labelledby="kd-doors-h">
        <div className="ui-container">
          <h2 id="kd-doors-h" className="ui-title ui-title--sm">{t.doorsTitle}</h2>
          <p className="kd-lead">{t.doorsLead}</p>
          <ol className="kd-tl" data-testid="kd-doors">
            {KD_DOORS.map(d => {
              const dt = t.doors[d.id]
              return (
                <li key={d.id} className={`kd-tl__item${d.current ? ' is-current' : ''}`} data-id={d.id} data-testid="kd-door">
                  <span className="kd-tl__dot" aria-hidden="true" />
                  <div className="ui-card kd-tl__card">
                    <p className="kd-tl__when">{dt.when}</p>
                    <h3 className="kd-tl__h">{dt.title}{d.current && <span className="ui-badge ui-badge--accent kd-badge">{t.current}</span>}</h3>
                    <p>{dt.text}</p>
                    {dt.note && <p className="kd-note" data-testid="kd-door-note">{dt.note}</p>}
                    {d.refs && (
                      <details className="kd-details">
                        <summary>{t.showAyahs}</summary>
                        {ayahs(d.refs)}
                      </details>
                    )}
                    {d.history && <p><a href={historyHref} className="kd-more" onClick={go(historyHref)}><Icon name="holyplaces" size={16} /> {t.historyLink}</a></p>}
                    <KhSources items={srcList(d.src)} title={t.sources} />
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      {/* ── Açar və onu saxlayanlar ── */}
      <section className="ui-section ui-section--tight" aria-labelledby="kd-key-h">
        <div className="ui-container">
          <h2 id="kd-key-h" className="ui-title ui-title--sm">{t.keyTitle}</h2>
          <p className="kd-lead">{t.keyLead}</p>
          <div className="kd-keygrid">
            <figure className="ui-card kd-keystage" data-testid="kd-key-art">
              <div className="kd-keystage__art"><KeyArt inBag={inBag} /></div>
              <figcaption className="kd-stage__cap">
                <span className="ui-sr-only">{t.keyArtLabel}. </span>
                <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm kd-toggle" onClick={() => setInBag(v => !v)} data-testid="kd-key-toggle">
                  <Icon name="key" size={16} /> {inBag ? t.keyOut : t.keyIn}
                </button>
                <span className="ui-sr-only" role="status" data-testid="kd-key-status">{inBag ? t.stKeyIn : t.stKeyOut}</span>
                <small>{t.keySchematic}</small>
              </figcaption>
            </figure>
            <div className="kd-keyside">
              <h3 className="kd-sub">{t.keepersTitle}</h3>
              <ol className="kd-tl kd-tl--key" data-testid="kd-keepers">
                {KD_KEEPERS.map(k => {
                  const kt = t.keepers[k.id]
                  return (
                    <li key={k.id} className="kd-tl__item" data-id={k.id} data-testid="kd-keeper">
                      <span className="kd-tl__dot" aria-hidden="true" />
                      <div className="ui-card kd-tl__card">
                        <p className="kd-tl__when">{kt.when}</p>
                        <h4 className="kd-tl__h">{kt.title}</h4>
                        {k.reported && <p className="kd-reported" data-testid="kd-reported"><Icon name="books" size={14} /> {t.reported}</p>}
                        <p>{kt.text}</p>
                        {kt.note && <p className="kd-note">{kt.note}</p>}
                        {k.hadith && (
                          <p className="kd-hadith">
                            {k.hadith.map(id => {
                              const h = KD_HADITH[id]
                              const href = `${pathFor('hadithbooks', lang)}#${h.book}/${h.sec}/${h.n}`
                              return (
                                <a key={id} href={href} onClick={go(href)} className="kd-more" data-testid="kd-hadith-link">
                                  <Icon name="hadithbooks" size={16} /> <span>{localizeSource(h.label, lang)}</span><span className="ui-sr-only"> — {t.readHadith}</span>
                                </a>
                              )
                            })}
                          </p>
                        )}
                        {ayahs(k.refs, k.id === 'returned' ? 'kd-key-ayah' : undefined)}
                        {k.src.length > 0 && <KhSources items={srcList(k.src)} title={t.sources} />}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </div>
          </div>

          <h3 className="kd-sub">{t.keyFactsTitle}</h3>
          <ul className="kd-facts" data-testid="kd-key-facts">
            {KD_KEY_FACTS.map(f => (
              <li key={f.id} className="ui-card kd-fact" data-fact={f.id}>
                <p>{t.keyFacts[f.id]}</p>
                <KhSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Muzeydə açar kisələri ── */}
      <section className="ui-section ui-section--tight" aria-labelledby="kd-bags-h">
        <div className="ui-container">
          <h2 id="kd-bags-h" className="ui-title ui-title--sm">{t.bagsTitle}</h2>
          <p className="kd-lead">{t.bagsLead}</p>
          <ul className="kd-bags" data-testid="kd-bags">
            {KD_BAGS.map(b => {
              const bt = t.bags[b.id]
              return (
                <li key={b.id} className="ui-card kd-bagcard" data-id={b.id} data-testid="kd-bag">
                  <span className="ui-badge ui-badge--accent kd-badge"><Icon name="info" size={14} /> {t.notCurrent}</span>
                  <h3 className="kd-bagcard__h">{bt.title}</h3>
                  <p className="kd-tl__when">{bt.when}</p>
                  <p>{bt.text}</p>
                  {b.refs.length > 0 && (
                    <details className="kd-details">
                      <summary>{t.showAyahs}</summary>
                      {ayahs(b.refs)}
                    </details>
                  )}
                  <KhSources items={srcList(b.src)} title={t.sources} />
                </li>
              )
            })}
          </ul>
          <aside className="ui-card ui-card--sunken kd-about" aria-labelledby="kd-about-h">
            <h2 id="kd-about-h" className="kd-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="kd-rel-h">
        <div className="ui-container">
          <h2 id="kd-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
