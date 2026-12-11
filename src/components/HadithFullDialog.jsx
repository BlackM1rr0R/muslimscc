// ═══════════════════════════════════════════════════════
// HadithFullDialog — hədisin TAM ərəb mətni (isnadla) + ravilər zənciri + HadeethEnc şərhi
//
// Mənbə: fawazahmed0/hadith-api (Unlicense) ərəb nəşri — scripts/build-hadith-sources.mjs
// /data/hadith-full/<id>.json yaradır; mətn OLDUĞU KİMİDİR. 2026-12-11 (sahibin qərarı): hadith-api-nin
// tərcümə nəşrləri (eng/tur/rus …) İŞLƏDİLMİR — tərcümə və şərh yalnız HadeethEnc.com-dandır (istinad + versiya).
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import ReaderDialog from './reader/ReaderDialog'
import IsnadChain from './IsnadChain'
export { FULL_T, narratorLine, hasFull } from '../utils/hadithFull'
import { FULL_T, narratorLine } from '../utils/hadithFull'
import { BOOK_AZ } from '../utils/hadithBooks'
import { HeCredit } from './HeCredit'
import { localizeSource } from '../utils/sourceNames'
import { pickUi } from '../utils/uiText'
import '../styles/HadithFull.css'

export default function HadithFullDialog({ id, lang, trLang, onClose, onPrev, onNext, position }) {
  const u = pickUi(FULL_T, lang, 'en')
  const [data, setData] = useState(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    if (id == null) return
    let live = true
    setData(null); setErr(false)
    fetch(`/data/hadith-full/${id}.json`)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json() })
      .then(d => { if (live) setData(d) })
      .catch(() => { if (live) setErr(true) })
    return () => { live = false }
  }, [id, lang])

  const narr = id != null ? narratorLine(id, lang) : null
  const ref = data?.ref ? localizeSource(`${BOOK_AZ[data.ref[0]]} ${data.ref[2]}`, lang) : ''
  // Şərh yalnız 4 əsas dildə (HadeethEnc — olduğu kimi)
  const xl = (trLang || lang) === lang ? lang : null
  const expl = xl && lang !== 'ar' ? data?.he?.x?.[xl] : null
  return (
    <ReaderDialog
      open={id != null}
      onClose={onClose}
      labelledBy="hfull-title"
      onPrev={onPrev}
      onNext={onNext}
      position={position}
      labels={{ close: u.close, prev: u.prev, next: u.next }}
      className="hfull"
      contentKey={id}
      head={<h2 id="hfull-title" className="hfull__title">{u.title}</h2>}
    >
      <div className="hfull__body" data-testid="hadith-full">
        {(narr || ref) && (
          <p className="hfull__meta">
            {narr && <span><b>{u.narr}:</b> {narr}</span>}
            {ref && <span className="hfull__ref">{ref}</span>}
          </p>
        )}
        {!data && !err && <p className="hfull__loading">{u.loading}</p>}
        {err && <p className="hfull__err" role="alert">{u.err}</p>}
        {data && (
          <>
            {/* v6.9: ravilər zənciri — ərəbcə mətndən (data.isnad) */}
            {data.isnad && data.ref && <IsnadChain book={data.ref[0]} chain={data.isnad} lang={lang} />}
            <h3 className="hfull__h">{u.arH}</h3>
            <p className="hfull__ar ui-arabic" lang="ar" dir="rtl">{data.ar}</p>
            {expl && (
              <>
                <h3 className="hfull__h">{u.expl}</h3>
                <p className="hfull__tr hfull__expl" lang={xl}>{expl}</p>
                <HeCredit lang={lang} trLang={xl} id={data.he.id} />
              </>
            )}
            <p className="hfull__note">{expl ? `${u.heNote} ` : ''}{u.note}</p>
          </>
        )}
      </div>
    </ReaderDialog>
  )
}
