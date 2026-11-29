// ═══════════════════════════════════════════════════════
// /manuscript — «Əlyazma Quran necə hazırlanırdı» (sənət: materiallar və iş qaydası)
//
// • Yeddi addım (səth → mürəkkəb → qələm → mıstar → yazı → təzhib → cild); səhifə şəkildə addım-addım «hazırlanır»
//   (components/manuscript/ManuscriptArt.jsx). Düymələr, «əvvəlki/növbəti», ox düymələri (RTL-də tərsinə), Home/End.
// • Hər addımda bir alət: səthin seçimi, mürəkkəb qarışdırma (InkLab), qələm kəsiyi (QalamCut), yazının qatları,
//   təzhibin qatları (TDV-nin klassik sırası), cildin qapağı (sərtab/miqləb). Seçimlər sonrakı addımlara keçir
//   (məs. mürəkkəbin rəngi yazıda görünür).
// • Bütün iddialar mənbəli (manuscriptData.js → MS_SRC); muzey tarixləri muzeyin yazdığı kimi.
// • Quran mətni yalnız saytın datasından: bəsmələ (KH_AR['1:1']) və surə adı (surahName). Qalanı mücərrəd xətdir.
// • Toplanma tarixi və yazının (nöqtə/hərəkə) tarixi burada təkrarlanmır — /quran-history və Quran oxuyucusuna keçid.
// • Prerender = ilk render: addım 1, kağız, is mürəkkəbi (düz nisbət), orta kəsik, bütün qatlar. localStorage yoxdur.
// ═══════════════════════════════════════════════════════
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isPlainClick } from '../components/PageLink'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import { KhSources } from '../components/kiswa/KhAyahs'
import ManuscriptArt from '../components/manuscript/ManuscriptArt'
import { Choice, InkLab, QalamCut } from '../components/manuscript/ManuscriptTools'
import { MS_T } from '../components/manuscript/manuscriptText'
import {
  ILLUM_LAYERS, MS_MUSEUM, MS_SRC, MS_STEPS, SURFACES, WRITE_PASSES, gallInk, sootInk, srcList, writingInk,
} from '../components/manuscript/manuscriptData'
import { KH_AR } from '../data/kiswaHilyeAyahs.gen'
import { surahName } from '../components/rabbana/rabbanaJar'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { pickUi } from '../utils/uiText'
import '../styles/ManuscriptPage.css'

const N = MS_STEPS.length
const MUSEUM_BY_ID = Object.fromEntries(MS_MUSEUM.map(m => [m.id, m]))
// Başlıq lövhəsi: «سورة» + saytın surə siyahısındakı ərəbcə ad (Quran mətni deyil, surə başlığıdır)
const HEADING = `سورة ${surahName(1, 'ar')}`
const BASMALA = KH_AR['1:1']

const RELATED = [
  { page: 'quranhistory', title: { az: 'Quran necə toplandı', en: 'How the Quran was compiled', ru: 'Как был собран Коран', ar: 'كيف جُمع القرآن', tr: 'Kur’an nasıl toplandı' },
    text: { az: 'Hiradan Osmanın nüsxələrinə qədər', en: 'From Hira to the copies of Uthman', ru: 'От Хиры до списков Усмана', ar: 'من حراء إلى مصاحف عثمان', tr: 'Hira’dan Hz. Osman’ın nüshalarına' } },
  { page: 'quran', title: { az: 'Quran oxuyucusu', en: 'Quran reader', ru: 'Чтение Корана', ar: 'قارئ المصحف', tr: 'Kur’an okuyucu' },
    text: { az: 'Yazının qatları: nöqtələr və hərəkələr', en: 'Layers of the script: dots and vowel marks', ru: 'Слои письма: точки и огласовки', ar: 'طبقات الكتابة: النقط والشكل', tr: 'Yazının katmanları: noktalar ve harekeler' } },
  { page: 'namecalligraphy', title: { az: 'Adın xəttatlığı', en: 'Name calligraphy', ru: 'Каллиграфия имени', ar: 'خط الاسم', tr: 'İsim hattı' },
    text: { az: 'Qamış qələmlə yazın: uc bucağı və romb nöqtə', en: 'Write with a reed pen: nib angle and the rhombic dot', ru: 'Пишите тростниковым пером: угол кончика и ромбовидная точка', ar: 'اكتب بقلم القصب: زاوية السنّ والنقطة المعيّنة', tr: 'Kamış kalemle yazın: uç açısı ve nokta' } },
  { page: 'hilye', title: { az: 'Hilyə-i Şərif', en: 'Hilye-i Sherif', ru: 'Хилье-и шериф', ar: 'الحلية الشريفة', tr: 'Hilye-i Şerîf' },
    text: { az: 'Osmanlı xəttatlıq lövhəsi hissə-hissə', en: 'An Ottoman calligraphic panel, part by part', ru: 'Османская каллиграфическая панель по частям', ar: 'لوحة خطية عثمانية جزءًا جزءًا', tr: 'Osmanlı hat levhası, bölüm bölüm' } },
  { page: 'baytalhikma', title: { az: 'Beytül-Hikmə və tərcümə hərəkatı', en: 'The House of Wisdom and the translation movement', ru: 'Дом мудрости и движение переводов', ar: 'بيت الحكمة وحركة الترجمة', tr: 'Beytülhikme ve tercüme hareketi' },
    text: { az: 'Kitabların yolu: yunancadan ərəbcəyə, ərəbcədən latıncaya', en: 'Book paths: Greek into Arabic, Arabic into Latin', ru: 'Пути книг: с греческого на арабский, с арабского на латынь', ar: 'طرق الكتب: من اليونانية إلى العربية ومن العربية إلى اللاتينية', tr: 'Kitapların yolu: Grekçe’den Arapça’ya, Arapça’dan Latince’ye' } },
]

const ALL_SRC = Object.values(MS_SRC)

export default function ManuscriptPage({ setPage }) {
  const { lang, dir } = useLang()
  const t = pickUi(MS_T, lang, 'en')
  const rtl = dir === 'rtl' || lang === 'ar'
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [surface, setSurface] = useState('paper')
  const [ink, setInk] = useState({ type: 'soot', gum: 4, water: 'right', gall: 0 })
  const [cut, setCut] = useState('middle')
  const [pass, setPass] = useState(WRITE_PASSES.length)
  const [illum, setIllum] = useState(ILLUM_LAYERS.length)
  const [folded, setFolded] = useState(false)
  const chipsRef = useRef(null)
  const s = MS_STEPS[step]
  const st = t.steps[s.id]
  const museum = s.museum && MUSEUM_BY_ID[s.museum]

  const trialColor = ink.type === 'gall' ? gallInk(ink.gall).color : sootInk(ink.gum, ink.water).color
  const write = writingInk(ink)

  const go = (i, focus) => {
    const n = (i + N) % N
    setStep(n)
    if (focus) chipsRef.current?.querySelectorAll('button')[n]?.focus()
  }
  // Ox düymələri: addımdan addıma (ərəbcədə istiqamət tərsinə), Home/End — ilk/son
  const onKey = (e) => {
    if (e.target.closest?.('fieldset')) return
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
  const goMuseum = (e, id) => {
    e.preventDefault()
    const el = document.getElementById(`m-${id}`)
    if (!el) return
    const reduce = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return true } })()
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    el.querySelector('h3')?.focus({ preventScroll: true })
  }

  const eyebrow = navGroupLabel(navGroupOf('manuscript'), lang)
  const artNow = s.id === 'surface' ? (surface === 'paper' ? t.surface.paperNow : t.surface.parchmentNow)
    : s.id === 'ruling' ? t.ruling.now
      : s.id === 'binding' ? (folded ? t.binding.foldedNow : t.binding.unfoldedNow) : st.name

  return (
    <div className="ms-page" data-testid="ms-page">
      <header className="ui-page-hero ms-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          {eyebrow && <span className="ui-eyebrow">{eyebrow}</span>}
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="mushaf" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="ms-steps-h">
        <div className="ui-container ms-explore">
          <figure className="ui-card ms-stage" data-testid="ms-art" data-step={s.id}>
            <div className="ms-stage__art">
              <ManuscriptArt step={step} surface={surface} trialColor={trialColor} write={write} cut={cut}
                pass={pass} illum={illum} folded={folded} basmala={BASMALA} heading={HEADING} labels={t.binding.parts} />
            </div>
            <figcaption className="ms-stage__cap">
              <span className="ui-sr-only">{t.artLabel}: {artNow}. </span>
              <small>{t.schematic}</small>
            </figcaption>
          </figure>

          <div className="ms-side">
            <h2 id="ms-steps-h" className="ui-title ui-title--sm">{t.stepsNav}</h2>
            <div className="ms-nav" onKeyDown={onKey}>
              <div className="ms-nav__row">
                <button type="button" className="ui-btn ui-btn--secondary ms-navbtn" onClick={() => go(step - 1)} data-testid="ms-prev">
                  <Icon name="chevronLeft" size={18} className="ui-flip-rtl" /> <span className="ui-sr-only">{t.prev}</span>
                </button>
                <p className="ms-count" data-testid="ms-count">{t.stepOf(step + 1, N)}</p>
                <button type="button" className="ui-btn ui-btn--secondary ms-navbtn" onClick={() => go(step + 1)} data-testid="ms-next">
                  <span className="ui-sr-only">{t.next}</span> <Icon name="chevron" size={18} className="ui-flip-rtl" />
                </button>
              </div>
              <ol className="ms-chips" ref={chipsRef} aria-label={t.stepsNav}>
                {MS_STEPS.map((p, i) => (
                  <li key={p.id}>
                    <button type="button" className="ms-chip" aria-pressed={i === step} aria-controls="ms-panel"
                      onClick={() => setStep(i)} data-testid="ms-chip" data-step={p.id}>
                      <span className="ms-chip__n" aria-hidden="true">{i + 1}</span> {t.steps[p.id].name}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            <p className="ui-sr-only" role="status" data-testid="ms-status">{`${t.stepOf(step + 1, N)}: ${st.name}`}</p>

            <div id="ms-panel" className="ui-card ms-panel" data-testid="ms-panel" data-step={s.id}>
              <h3 className="ms-panel__h">{st.name}</h3>
              <p>{st.text}</p>
              {st.more && <p>{st.more}</p>}

              {s.id === 'surface' && (
                <Choice legend={t.surface.legend} name="surface" value={surface} onChange={setSurface} testId="ms-surface"
                  options={SURFACES.map(v => ({ value: v, label: t.surface[v] }))} />
              )}
              {s.id === 'ink' && <InkLab t={t} ink={ink} setInk={setInk} />}
              {s.id === 'qalam' && (
                <>
                  <QalamCut t={t} cut={cut} setCut={setCut} />
                  <p><a href={pathFor('namecalligraphy', lang)} className="ms-link" onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(pathFor('namecalligraphy', lang)) } }}>
                    <Icon name="namecalligraphy" size={16} /> {t.qalam.tryIt}
                  </a></p>
                </>
              )}
              {s.id === 'writing' && (
                <>
                  {write.fallback && <p className="ms-warn" data-testid="ms-ink-fallback"><Icon name="info" size={16} /> <span>{t.writing.fallback}</span></p>}
                  {!write.fallback && ink.type === 'gall' && <p className="ms-note">{t.writing.gallNote}</p>}
                  <Choice legend={t.writing.passLegend} name="pass" value={String(pass)} onChange={(v) => setPass(Number(v))} testId="ms-pass"
                    options={WRITE_PASSES.map((p, i) => ({ value: String(i + 1), label: `${i + 1}. ${t.writing.passes[p]}` }))} />
                </>
              )}
              {s.id === 'illumination' && (
                <Choice legend={t.illum.layerLegend} name="illum" value={String(illum)} onChange={(v) => setIllum(Number(v))} testId="ms-illum"
                  options={ILLUM_LAYERS.map((l, i) => ({ value: String(i + 1), label: `${i + 1}. ${t.illum.layers[l]}` }))} />
              )}
              {s.id === 'binding' && (
                <>
                  <p><button type="button" className="ui-btn ui-btn--secondary ms-fold" aria-pressed={folded} onClick={() => setFolded(f => !f)} data-testid="ms-fold">
                    {folded ? t.binding.unfold : t.binding.fold}
                  </button></p>
                  <p className="ui-sr-only" role="status" data-testid="ms-fold-status">{folded ? t.binding.foldedNow : t.binding.unfoldedNow}</p>
                  <p className="ms-note">{t.binding.met}</p>
                </>
              )}

              {museum && (
                <p><a href={`#m-${museum.id}`} className="ms-link" onClick={(e) => goMuseum(e, museum.id)} data-testid="ms-museum-link">
                  <Icon name="arrowDown" size={16} /> {t.museumLink}
                </a></p>
              )}
              <KhSources items={srcList(s.src)} title={t.sources} />
            </div>
          </div>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="ms-museum-h">
        <div className="ui-container">
          <h2 id="ms-museum-h" className="ui-title ui-title--sm">{t.museumTitle}</h2>
          <p className="ms-museum__lead">{t.museumLead}</p>
          <ul className="ms-museum" data-testid="ms-museum">
            {MS_MUSEUM.map(m => {
              const mt = t.museum[m.id]
              const src = MS_SRC[m.src]
              return (
                <li key={m.id} id={`m-${m.id}`} className="ui-card ms-mcard" data-testid="ms-mcard" data-id={m.id}>
                  <h3 className="ms-mcard__h" tabIndex={-1}>{mt.title}</h3>
                  <p className="ms-mcard__when">{mt.when}</p>
                  <p>{mt.text}</p>
                  <p className="ms-mcard__rec"><span>{t.museumRecord}:</span> <span lang="en">{m.when}. {m.medium}.</span></p>
                  <KhSources items={[src]} title={t.sources} />
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="ms-rel-h">
        <div className="ui-container">
          <p className="ms-scope">{t.scope}</p>
          <h2 id="ms-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="ms-src-h">
        <div className="ui-container">
          <h2 id="ms-src-h" className="ui-title ui-title--sm">{t.srcTitle}</h2>
          <ul className="ms-srclist" data-testid="ms-srclist">
            {ALL_SRC.map(x => (
              <li key={x.url}><a href={x.url} target="_blank" rel="noopener noreferrer"><bdi lang={x.lang}>{x.label}</bdi></a></li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken ms-about" aria-labelledby="ms-about-h">
            <h2 id="ms-about-h" className="ms-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>
    </div>
  )
}
