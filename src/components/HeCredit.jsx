// HadeethEnc.com tərcüməsinin istinadı / "lisenziyalı tərcümə yoxdur" qeydi (utils/heCredit.js)
//   <HeCredit lang={uiLang} trLang={tərcümənin dili} id={heId} />
//   <HeNone lang={uiLang} />
import { pickUi } from '../utils/uiText'
import { HE_CREDIT } from '../utils/heCredit'
import { splitHadithAr, dropMatnMarkers, noteText } from '../utils/hadithMatn'
import { hadithTr, hasOwnTr, mtLabel, mtLabelLang } from '../utils/hadithMt'
import '../styles/HeCredit.css'

// 2026-12-26 (sahibin qərarı): hədisin altında «Tərcümə: HadeethEnc.com … · versiya» sətri göstərilmir — bütün
// mənbələr (nəşriyyat, mənbə, hər dilin versiyası) ayrıca /hadith-sources səhifəsindədir (HadeethEnc şərtləri
// istinadın yerini müəyyən etmir: nəşriyyat + mənbə + versiya aydın göstərilir). Komponent çağırışlar üçün qalır.
export function HeCredit() {
  return null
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
