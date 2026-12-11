// HadeethEnc.com tərcüməsinin istinadı / "lisenziyalı tərcümə yoxdur" qeydi (utils/heCredit.js)
//   <HeCredit lang={uiLang} trLang={tərcümənin dili} id={heId} />
//   <HeNone lang={uiLang} />
import { pickUi } from '../utils/uiText'
import { HE_CREDIT, heUrl, heVersion } from '../utils/heCredit'
import { splitHadithAr, dropMatnMarkers } from '../utils/hadithMatn'
import '../styles/HeCredit.css'

export function HeCredit({ lang, trLang, id, className = '' }) {
  const t = pickUi(HE_CREDIT, lang, 'en')
  const l = trLang || lang
  const v = heVersion(l)
  return (
    <p className={`he-credit ${className}`.trim()} data-testid="he-credit" data-he={id}>
      <a className="ui-link" href={heUrl(l, id)} target="_blank" rel="noopener noreferrer" title={t.open}>{t.by}</a>
      {v && <span className="he-credit__v">{` · ${t.ver} ${v}`}</span>}
    </p>
  )
}

export function HeNone({ lang, className = '' }) {
  const t = pickUi(HE_CREDIT, lang, 'en')
  return <p className={`he-none ${className}`.trim()} data-testid="he-none">{t.none}</p>
}

/**
 * Hədisin tərcüməsi (saytın hədis məlumatından və ya hadithSnippets-dən) + istinad; tərcümə yoxdursa qeyd.
 * h.text — sətir (cari dil) və ya { az, en, ru, tr }; h.he — HadeethEnc id. Ərəb dilində heç nə göstərilmir.
 */
export function HadithTr({ h, lang, trLang, className = '', noneClassName = '' }) {
  if (!h || lang === 'ar') return null
  const l = trLang || lang
  const raw = h.text && typeof h.text === 'object' ? h.text[l] : h.text
  const text = String(raw || '').trim()
  if (text && h.he && text !== String(h.ar || '').trim()) {
    return (
      <>
        <p className={className} lang={l} dir="auto">{text}</p>
        <HeCredit lang={lang} trLang={l} id={h.he} />
      </>
    )
  }
  return <HeNone lang={lang} className={noneClassName} />
}

/**
 * Hədisin ərəb mətni OLDUĞU KİMİ; m — matnın başlanğıcı: ondan əvvəlki isnad sönük göstərilir (kəsilmir).
 * split — saytın hədisi (tam səhifə / kart): mətn utils/hadithMatn → splitHadithAr ilə isnad + matn + qeyd bölünür;
 * hadith-api-nin dırnaq/nöqtə işarələri (‏"‏ ‏.‏) atılır, sondakı şərh / ikinci isnad (müəllifin qeydi) hədisin
 * özü kimi yox, ayrıca sönük qeyd kimi göstərilir. Heç bir söz atılmır.
 */
export function HadithAr({ ar, m = 0, split = false, className = 'ui-arabic', ...rest }) {
  const s = String(ar || '')
  if (split) {
    const p = splitHadithAr(s, m)
    const isnad = dropMatnMarkers(p.isnad)
    const note = dropMatnMarkers(p.note).replace(/^[\s.،,]+/, '')
    return (
      <>
        <p className={className} lang="ar" dir="rtl" {...rest}>
          {isnad && <><span className="hadith-isnad">{isnad}</span>{' '}</>}{dropMatnMarkers(p.matn)}
        </p>
        {note && <p className="hadith-ar-note ui-arabic" lang="ar" dir="rtl" data-testid="hadith-ar-note">{note}</p>}
      </>
    )
  }
  const k = m > 0 && m < s.length ? m : 0
  return (
    <p className={className} lang="ar" dir="rtl" {...rest}>
      {k ? <><span className="hadith-isnad">{s.slice(0, k)}</span>{s.slice(k)}</> : s}
    </p>
  )
}

export default HeCredit
