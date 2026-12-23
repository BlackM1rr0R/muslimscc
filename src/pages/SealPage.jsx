// ═══════════════════════════════════════════════════════
// /seal — «Adının həndəsi möhürü»: addan deterministik səkkizguşəli İslam həndəsi xatəmi
//
// • Hesab — utils/seal.js (heş → PRNG → ulduz sırası, hörgü qatları, rozet, kiçik ulduzlar, haşiyə,
//   saytın palitrasından rəng cütü, dönmə). SVG — components/seal/SealArt.jsx.
// • PNG: kvadrat 1080 və telefon divar kağızı 1080×1920 (utils/sealImage.js), Web Share varsa — paylaş.
// • «Profil şəkli kimi» YOXDUR: saytın profil nişanı yalnız hazır həndəsi fiqur + rəngdir (ProfileAvatar),
//   şəkil yükləmə yoxdur.
// • Ad heç yerə göndərilmir və saxlanmır (nə localStorage, nə URL). İlk render boş adla — prerender ilə eyni.
// • «Sonsuz naxış» — tam ekran tənbəl chunk (components/seal/InfinitePattern.jsx), /dhikr-dən də açılır.
// ═══════════════════════════════════════════════════════
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import PageLink from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import SealArt from '../components/seal/SealArt'
import { SEAL_T, SEAL_EXAMPLES } from '../components/seal/sealText'
import { MAKE_T } from '../components/seal/makeText'

// Nümunə ad başqa əlifbadadırsa — onun dili işarələnir (ekran oxuyucu düzgün tələffüz etsin)
const sampleLang = (x, lang) => {
  const l = /[\u0400-\u04FF]/.test(x) ? 'ru' : /[\u0600-\u06FF]/.test(x) ? 'ar' : (lang === 'ru' || lang === 'ar' ? 'en' : lang)
  return l === lang ? undefined : l
}
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import { sealParams, SEAL_PALETTES } from '../utils/seal'
import { hasArabic, renderSealPng } from '../utils/sealImage'
import { toArabic } from '../utils/arabicName'
import { saveBlob, canShareFile, preopenWindow } from '../utils/quoteCard'
import '../styles/SealPage.css'

const InfinitePattern = lazy(() => import('../components/seal/InfinitePattern'))
// «Əl ilə düzəldin» — STL, lazer SVG, tikmə sxemi (hesab kitabxanasız, ayrıca chunk; yalnız mount-dan sonra)
const SealMake = lazy(() => import('../components/seal/SealMake'))

const RELATED = [
  { page: 'namecalligraphy', title: { az: 'Adın ərəb xəttilə', en: 'Your name in Arabic calligraphy', ru: 'Ваше имя арабской каллиграфией', ar: 'اسمك بالخط العربي', tr: 'Adın Arap hattıyla' },
    text: { az: 'Ərəbcə yazılış və qamış qələm', en: 'The Arabic spelling and the reed pen', ru: 'Арабское написание и тростниковое перо', ar: 'الرسم العربي وقلم القصب', tr: 'Arapça yazılış ve kamış kalem' } },
  { page: 'squarekufic', title: { az: 'Kvadrat kufi qurucusu', en: 'Square Kufic builder', ru: 'Конструктор квадратного куфи', ar: 'صانع الكوفي المربّع', tr: 'Kare kûfî atölyesi' },
    text: { az: 'Kərpic yazısını şəbəkədə qurun', en: 'Build brick script on a grid', ru: 'Соберите кирпичное письмо на сетке', ar: 'ابنِ خط الآجر على شبكة', tr: 'Tuğla yazısını ızgarada kurun' } },
  { page: 'dhikr', title: { az: 'Zikr', en: 'Dhikr', ru: 'Зикр', ar: 'الذكر', tr: 'Zikir' },
    text: { az: 'Təsbeh sayğacı və namazdan sonrakı zikrlər', en: 'Tasbih counter and the dhikr after prayer', ru: 'Счётчик тасбиха и зикры после намаза', ar: 'عدّاد التسبيح وأذكار ما بعد الصلاة', tr: 'Tesbih sayacı ve namaz sonrası zikirler' } },
]

export default function SealPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(SEAL_T, lang, 'en')
  const [input, setInput] = useState('')
  const [format, setFormat] = useState('square')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [canShare, setCanShare] = useState(false)
  const [inf, setInf] = useState(false)
  const [mounted, setMounted] = useState(false)
  const mt = pickUi(MAKE_T, lang, 'en')

  // Web Share yalnız mount-dan sonra yoxlanır (prerender ilə ilk render eyni olsun)
  useEffect(() => { try { setCanShare(typeof navigator.share === 'function') } catch { /* */ } setMounted(true) }, [])

  const name = input.trim().slice(0, 40)
  const params = useMemo(() => sealParams(name), [name])
  const pal = SEAL_PALETTES[params.pal]
  const [palId, palTone] = pal.id.split('-')
  const arabic = useMemo(() => {
    if (!name || hasArabic(name)) return ''
    try { const r = toArabic(name); return r.ar && !r.approximate ? r.ar : '' } catch { return '' }
  }, [name])
  const isAr = hasArabic(name)

  const make = async (mode) => {
    if (busy) return
    setBusy(true); setStatus('')
    const win = mode === 'download' ? preopenWindow() : null
    try {
      const blob = await renderSealPng(params, { format, name, arabic })
      const file = new File([blob], `muslims-cc-seal-${format}.png`, { type: 'image/png' })
      if (mode === 'share' && canShareFile(file)) {
        try { await navigator.share({ files: [file], title: t.title }); return } catch (e) { if (e?.name === 'AbortError') return }
      }
      saveBlob(blob, file.name, win)
      setStatus(t.saved)
    } catch {
      win?.close()
      setStatus(t.failed)
    } finally { setBusy(false) }
  }

  const traits = [
    { k: t.star, v: <>{t[`s${params.n}`]} <bdi dir="ltr" className="seal-traits__code">{`{${params.n}/${params.k}}`}</bdi></> },
    { k: t.depth, v: <span className="ui-num">{params.depth}</span> },
    { k: t.petals, v: <span className="ui-num">{params.petals}</span> },
    { k: t.ring, v: params.ring ? <span className="ui-num">{params.n * params.ring}</span> : t.none },
    { k: t.rim, v: t.rims[params.rim] },
    { k: t.colors, v: <><i className="seal-traits__sw" style={{ background: pal.ink }} aria-hidden="true" /><i className="seal-traits__sw" style={{ background: pal.accent }} aria-hidden="true" /> {t.pals[palId]} · {palTone === 'dark' ? t.dark : t.light}</> },
  ]

  return (
    <div className="seal-page">
      <header className="ui-page-hero seal-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('seal'), lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="seal" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-label={t.sealLabel}>
        <div className="ui-container seal">
          <div className="seal__form">
            <label htmlFor="seal-input" className="seal__label">{t.label}</label>
            <input id="seal-input" className="ui-input seal__input" type="text" value={input} maxLength={40}
              autoComplete="off" spellCheck={false} dir="auto" placeholder={t.ph}
              onChange={(e) => { setInput(e.target.value); setStatus('') }} data-testid="seal-input" />
            <div className="seal__examples">
              <span>{t.examples}</span>
              {(SEAL_EXAMPLES[lang] || SEAL_EXAMPLES.en).map(x => (
                <button key={x} type="button" className="ui-chip" onClick={() => { setInput(x); setStatus('') }} dir="auto" lang={sampleLang(x, lang)}>{x}</button>
              ))}
            </div>
          </div>

          <figure className={`seal__stage${pal.dark ? ' seal__stage--dark' : ''}`} style={{ '--seal-bg': pal.bg, '--seal-ink': pal.ink, '--seal-accent': pal.accent }}
            data-testid="seal-stage" data-palette={pal.id}>
            <SealArt params={params} label={name ? `${t.sealLabel}: ${name}` : t.sealLabel} />
            <figcaption className="seal__caption">
              {name
                ? <span className="seal__name" dir="auto" lang={isAr ? 'ar' : undefined} data-testid="seal-name">{name}</span>
                : <span className="seal__empty">{t.empty}</span>}
              {arabic && <span className="seal__ar"><span className="ui-sr-only">{t.arSpelling} </span><span lang="ar" dir="rtl">{arabic}</span></span>}
            </figcaption>
          </figure>

          <div className="ui-card seal__panel">
            <h2 className="ui-title ui-title--sm seal__h">{t.traitsTitle}</h2>
            <dl className="seal-traits" data-testid="seal-traits">
              {traits.map(x => <div key={x.k}><dt>{x.k}</dt><dd>{x.v}</dd></div>)}
            </dl>

            <fieldset className="seal__field">
              <legend>{t.format}</legend>
              <div className="ui-segmented seal__seg" role="radiogroup" aria-label={t.format}>
                {['square', 'wall'].map(f => (
                  <button key={f} type="button" role="radio" aria-checked={format === f} className={format === f ? 'is-on' : ''}
                    onClick={() => setFormat(f)} data-testid={`seal-format-${f}`}>{t[f]}</button>
                ))}
              </div>
            </fieldset>
            <div className="seal__btns">
              <button type="button" className="ui-btn ui-btn--primary" onClick={() => make('download')} disabled={busy} data-testid="seal-download">
                <Icon name="download" className="ui-btn__icon" /> {t.download}
              </button>
              {canShare && (
                <button type="button" className="ui-btn ui-btn--secondary" onClick={() => make('share')} disabled={busy} data-testid="seal-share">
                  <Icon name="share" className="ui-btn__icon" /> {t.share}
                </button>
              )}
            </div>
            <p className="seal__status" role="status" data-testid="seal-status">{status}</p>
            <p className="seal__note"><Icon name="lock" size={16} /> <span>{t.privacy}</span></p>
            <p className="seal__note" data-testid="seal-respect"><Icon name="info" size={16} /> <span>{t.note}</span></p>
            <PageLink to="namecalligraphy" setPage={setPage} className="ui-link seal__link">
              <Icon name="namecalligraphy" size={16} /> {t.calligraphy}
            </PageLink>
          </div>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="seal-make-h">
        <div className="ui-container">
          <h2 id="seal-make-h" className="ui-title ui-title--sm">{mt.title}</h2>
          <p className="seal-make__lead">{mt.lead}</p>
          {mounted && <Suspense fallback={null}><SealMake params={params} lang={lang} /></Suspense>}
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="seal-inf-h">
        <div className="ui-container">
          <div className="ui-card seal-inf">
            <div className="seal-inf__art" aria-hidden="true"><Icon name="infinitepattern" size={56} /></div>
            <div className="seal-inf__text">
              <h2 id="seal-inf-h" className="ui-title ui-title--sm">{t.infTitle}</h2>
              <p>{t.infLead}</p>
              <button type="button" className="ui-btn ui-btn--primary" onClick={() => setInf(true)} data-testid="seal-inf-open">
                <Icon name="infinitepattern" className="ui-btn__icon" /> {t.infOpen}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="seal-rel-h">
        <div className="ui-container">
          <h2 id="seal-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>

      {inf && <Suspense fallback={null}><InfinitePattern lang={lang} onClose={() => setInf(false)} /></Suspense>}
    </div>
  )
}
