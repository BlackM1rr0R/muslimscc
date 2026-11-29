// ═══════════════════════════════════════════════════════
// /hilye — «Hilyə-i Şərif»: Osmanlı hilyə lövhəsi hissə-hissə
//
// • Şəkil: components/hilye/HilyeArt.jsx — lövhə bir-bir yığılır (CSS, bir dəfə; azaldılmış hərəkətdə statik).
// • Addımlar: 8 hissə (TDV sırası). Toxunma (şəkil), düymələr, ox düymələri (RTL-də tərsinə), Home/End.
//   Hər addımda TDV-yə əsaslanan izah + mənbə linki; bəsmələ və 21:107 saytın Quran mətnindən, nəşri ilə.
// • Göbək: boz xətlər. Altındakı qeyd: Tirmizi 3638 — zəif (Albani, Şakir, Zübeyr Əli Zəi); Tirmizi: həsən qərib,
//   sənədi muttəsil deyil; dəlil kimi yox. Hədisin mətni göstərilmir. «Hilyəmi görən…» sözü yoxdur.
// • Prerender = ilk render: seçilmiş hissə — birinci (başmaqam).
// ═══════════════════════════════════════════════════════
import { useRef, useState } from 'react'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import HilyeArt from '../components/hilye/HilyeArt'
import { KhAyahRange, KhSources, useKhTranslation } from '../components/kiswa/KhAyahs'
import { rangeLabel } from '../components/kiswa/khRefs'
import { useArtPlay } from '../components/kiswa/useArtPlay'
import { HL_T } from '../components/hilye/hilyeText'
import { HL_PARTS, HL_CALIPHS, HL_TDV, HL_HADITH } from '../data/kiswaHilye'

// Türkcə mənbə adı (TDV İslâm Ansiklopedisi) mətndə lang="tr" ilə işarələnir — ekran oxuyucu düz tələffüz etsin, dil yoxlaması səhv saymasın
const TR_NAME = 'TDV İslâm Ansiklopedisi'
function withTrName(text) {
  const i = text.indexOf(TR_NAME)
  if (i < 0) return text
  return <>{text.slice(0, i)}<span lang="tr">{TR_NAME}</span>{text.slice(i + TR_NAME.length)}</>
}
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/HilyePage.css'

const N = HL_PARTS.length

const RELATED = [
  { page: 'seerah', title: { az: 'Siyər — Peyğəmbərin ﷺ həyatı', en: 'Seerah — the life of the Prophet ﷺ', ru: 'Сира — жизнь Пророка ﷺ', ar: 'السيرة النبوية', tr: 'Siyer — Peygamber’in ﷺ hayatı' },
    text: { az: 'İlk vəhydən vəfata qədər — xəritədə', en: 'From the first revelation to his passing — on a map', ru: 'От первого откровения до кончины — на карте', ar: 'من بدء الوحي إلى الوفاة على الخريطة', tr: 'İlk vahiyden vefata — haritada' } },
  { page: 'sahaba', title: { az: 'Səhabələr', en: 'Companions', ru: 'Сахабы', ar: 'الصحابة', tr: 'Sahabeler' },
    text: { az: 'Dörd xəlifə və digər səhabələr', en: 'The four caliphs and the other Companions', ru: 'Четыре халифа и другие сподвижники', ar: 'الخلفاء الأربعة وسائر الصحابة', tr: 'Dört halife ve diğer sahabeler' } },
  { page: 'namecalligraphy', title: { az: 'Adın xəttatlığı', en: 'Name calligraphy', ru: 'Каллиграфия имени', ar: 'خط الاسم', tr: 'İsim hattı' },
    text: { az: 'Adınızı ərəb xətti ilə yazın', en: 'Write your name in Arabic calligraphy', ru: 'Напишите своё имя арабской каллиграфией', ar: 'اكتب اسمك بالخط العربي', tr: 'Adınızı Arap hattıyla yazın' } },
  { page: 'kiswa', title: { az: 'Kisva yaxından', en: 'The kiswa up close', ru: 'Кисва вблизи', ar: 'الكسوة عن قرب', tr: 'Yakından kisve' },
    text: { az: 'Kəbənin örtüyündəki adlı hissələr', en: 'The named parts of the Kaaba’s covering', ru: 'Части покрывала Каабы', ar: 'أجزاء كسوة الكعبة', tr: 'Kâbe örtüsünün bölümleri' } },
  { page: 'manuscript', title: { az: 'Əlyazma Quran necə hazırlanırdı', en: 'How a manuscript Quran was made', ru: 'Как создавался рукописный Коран', ar: 'كيف كان يُصنع المصحف المخطوط', tr: 'Yazma Mushaf nasıl hazırlanırdı' },
    // lang-ok[perqament,Perqament]: Azərbaycan sözüdür (perqament — dəridən yazı vərəqi)
    text: { az: 'Perqament, mürəkkəb, qələm, təzhib, cild', en: 'Parchment, ink, reed pen, illumination, binding', ru: 'Пергамент, чернила, калам, тезхип, переплёт', ar: 'الرَّقّ والحبر والقلم والتذهيب والتجليد', tr: 'Parşömen, mürekkep, kalem, tezhip, cilt' } },
]

export default function HilyePage({ setPage }) {
  const { lang, dir } = useLang()
  const t = pickUi(HL_T, lang, 'en')
  const [step, setStep] = useState(0)
  const { tr, err } = useKhTranslation(lang)
  const art = useArtPlay()
  const chipsRef = useRef(null)
  const part = HL_PARTS[step]
  const pt = t.parts[part.id]
  const rtl = dir === 'rtl' || lang === 'ar'

  const go = (i, focus) => {
    const n = (i + N) % N
    setStep(n)
    if (focus) chipsRef.current?.querySelectorAll('button')[n]?.focus()
  }
  // Ox düymələri: hissədən hissəyə (ərəbcədə istiqamət tərsinə), Home/End — ilk/son
  const onKey = (e) => {
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight', back = rtl ? 'ArrowRight' : 'ArrowLeft'
    let n = null
    if (e.key === fwd || e.key === 'ArrowDown') n = step + 1
    else if (e.key === back || e.key === 'ArrowUp') n = step - 1
    else if (e.key === 'Home') n = 0
    else if (e.key === 'End') n = N - 1
    if (n == null) return
    e.preventDefault()
    go(n, true)
  }
  const pickFromArt = (id) => { const i = HL_PARTS.findIndex(p => p.id === id); if (i >= 0) setStep(i) }
  const caliphNames = Object.fromEntries(HL_CALIPHS.map(c => [c.id, t.caliphs[c.id]]))

  return (
    <div className="hl-page">
      <header className="ui-page-hero hl-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('hilye'), lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="hilye" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="hl-parts-h">
        <div className="ui-container hl-explore">
          <figure className={`ui-card hl-stage${art.wait ? ' is-wait' : ''}`} ref={art.ref} data-testid="hl-art" data-part={part.id}>
            <div className="hl-stage__art" key={art.key}>
              <HilyeArt sel={part.id} onPick={pickFromArt} caliphNames={caliphNames} />
            </div>
            <figcaption className="hl-stage__cap">
              <span className="ui-sr-only">{t.artLabel}. </span>
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm kh-replay" onClick={art.replay} data-testid="hl-replay">
                <Icon name="refresh" size={16} /> {t.replay}
              </button>
              <div className="hl-gobek-note" data-testid="hl-gobek-note">
                <p className="hl-gobek-note__h"><strong>{t.gobekNoteTitle}</strong></p>
                <p>{t.gobekNote}</p>
                <p className="hl-grade" data-testid="hl-grade"><Icon name="alert" size={16} /> <span>{t.grade}</span></p>
                <p>{t.gobekWhy}</p>
                <p><a href={HL_HADITH.url} target="_blank" rel="noopener noreferrer" className="hl-hlink">
                  {t.openHadith} <Icon name="external" size={14} />
                </a></p>
              </div>
            </figcaption>
          </figure>

          <div className="hl-side">
            <h2 id="hl-parts-h" className="ui-title ui-title--sm">{t.partsNav}</h2>
            <div className="hl-nav" onKeyDown={onKey}>
              <div className="hl-nav__row">
                <button type="button" className="ui-btn ui-btn--secondary hl-navbtn" onClick={() => go(step - 1)} data-testid="hl-prev">
                  <Icon name="chevronLeft" size={18} className="ui-flip-rtl" /> <span className="ui-sr-only">{t.prev}</span>
                </button>
                <p className="hl-count" data-testid="hl-count">{t.stepOf(step + 1, N)}</p>
                <button type="button" className="ui-btn ui-btn--secondary hl-navbtn" onClick={() => go(step + 1)} data-testid="hl-next">
                  <span className="ui-sr-only">{t.next}</span> <Icon name="chevron" size={18} className="ui-flip-rtl" />
                </button>
              </div>
              <ol className="hl-chips" ref={chipsRef} aria-label={t.partsNav}>
                {HL_PARTS.map((p, i) => (
                  <li key={p.id}>
                    <button type="button" className="hl-chip" aria-pressed={i === step} aria-controls="hl-panel"
                      onClick={() => setStep(i)} data-testid="hl-chip" data-part={p.id}>
                      <span className="hl-chip__n" aria-hidden="true">{i + 1}</span> {t.parts[p.id].name}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            <p className="ui-sr-only" role="status" data-testid="hl-status">{`${t.stepOf(step + 1, N)}: ${pt.name}`}</p>
            <div id="hl-panel" className="ui-card hl-panel" data-testid="hl-panel" data-part={part.id}>
              <h3 className="hl-panel__h">{pt.name}</h3>
              <p>{pt.text}</p>
              {part.id === 'halife' && (
                <ul className="hl-names" data-testid="hl-names">
                  {HL_CALIPHS.map(c => (
                    <li key={c.id}><span lang="ar" dir="rtl" className="ui-arabic">{c.ar}</span> — {t.caliphs[c.id]}</li>
                  ))}
                  <li className="hl-names__ra">{t.caliphs.ra}</li>
                </ul>
              )}
              {part.refs && (
                <>
                  <p className="hl-shown">{t.shownHere}:</p>
                  {part.refs.map(r => <KhAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} testId="hl-ayah" />)}
                </>
              )}
              {part.also && <p className="hl-also">{t.alsoListed}: {part.also.map(r => rangeLabel(r, lang)).join(', ')}</p>}
              <KhSources items={[HL_TDV]} title={t.source} />
            </div>
          </div>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hl-origin-h">
        <div className="ui-container">
          <div className="ui-card hl-origin" data-testid="hl-origin">
            <h2 id="hl-origin-h" className="ui-title ui-title--sm">{t.originTitle}</h2>
            <p>{t.origin}</p>
            <KhSources items={[HL_TDV]} title={t.source} />
          </div>
          <aside className="ui-card ui-card--sunken hl-about" aria-labelledby="hl-about-h">
            <h2 id="hl-about-h" className="hl-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{withTrName(t.note)}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="hl-rel-h">
        <div className="ui-container">
          <h2 id="hl-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
