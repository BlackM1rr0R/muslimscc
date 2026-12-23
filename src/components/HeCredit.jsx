// HadeethEnc.com tərcüməsinin istinadı / "lisenziyalı tərcümə yoxdur" qeydi (utils/heCredit.js)
//   <HeCredit lang={uiLang} trLang={tərcümənin dili} id={heId} />
//   <HeNone lang={uiLang} />
import { pickUi } from '../utils/uiText'
import { HE_CREDIT, heUrl, heVersion } from '../utils/heCredit'
import { splitHadithAr, dropMatnMarkers, noteText } from '../utils/hadithMatn'
import { hadithTr, hasOwnTr, mtLabel, mtLabelLang } from '../utils/hadithMt'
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

/** AI tərcüməsinin etiketi (HE istinadı kimi kiçik, sönük sətir) — l: tərcümənin dili (əlavə dildə 'en') */
export function MtLabel({ l, className = '' }) {
  const t = mtLabel(l)
  if (!t) return null
  return <p className={`he-credit he-mt ${className}`.trim()} data-testid="hadith-mt" lang={mtLabelLang(l)}>{t}</p>
}

/**
 * Hədisin tərcüməsi (saytın hədis məlumatından və ya hadithSnippets-dən) + istinad; HE yoxdursa AI tərcüməsi etiketlə
 * (utils/hadithMt.js). h.text / h.mt — sətir (cari dil) və ya { az, en, ru, tr }; h.he — HadeethEnc id.
 * Ərəb dilində heç nə göstərilmir. trLang — saytın real dili (əlavə dildə siteLang; susmaya görə lang).
 * 2026-12-24 (sahibin qərarı): həmin dildə ÖZ tərcüməsi yoxdursa (hasOwnTr) heç nə göstərilmir — nə "tərcümə yoxdur"
 * qeydi, nə başqa dilin tərcüməsi. Çağıran tərəf bütöv hədis blokunu da gizlətməlidir (ərəbcə mətn tək qalmasın).
 */
export function HadithTr({ h, lang, trLang, className = '' }) {
  if (!h || lang === 'ar' || !hasOwnTr(h, lang, trLang)) return null
  const tr = hadithTr(h, lang, trLang)
  if (!tr) return null
  return (
    <>
      <p className={className} lang={tr.lang} dir="auto">{tr.text}</p>
      {tr.kind === 'he' ? <HeCredit lang={lang} trLang={tr.lang} id={tr.he} /> : <MtLabel l={tr.lang} />}
    </>
  )
}

/**
 * Hədisin ərəb mətni OLDUĞU KİMİ; m — matnın başlanğıcı: ondan əvvəlki isnad sönük göstərilir (kəsilmir).
 * split — saytın hədisi (tam səhifə / kart): mətn utils/hadithMatn → splitHadithAr ilə isnad + matn + qeyd bölünür;
 * hadith-api-nin dırnaq/nöqtə işarələri (‏"‏ ‏.‏) atılır, sondakı şərh / ikinci isnad (müəllifin qeydi) hədisin
 * özü kimi yox, ayrıca sönük qeyd kimi göstərilir. Heç bir söz atılmır.
 */
export function HadithAr({ ar, m = 0, id = null, split = false, className = 'ui-arabic', ...rest }) {
  const s = String(ar || '')
  if (split) {
    // id — matnın sonu əl ilə (data/hadithMatnEnd.js); <br> və yalnız «[رواه …]» olan qeyd göstərilmir (noteText)
    const p = splitHadithAr(s, m, id)
    const isnad = dropMatnMarkers(p.isnad)
    const note = noteText(p.note)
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
