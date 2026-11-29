// ═══════════════════════════════════════════════════════
// /tawheed — ayə bloku + tərcümə yükləyicisi (kaabadoor/KdAyahs.jsx ilə eyni quruluş və KhShared.css görünüşü).
// • Ərəbcə: data/tawheedAyahs.gen.js (saytın Osmani mətni, generator; prerender-də də var).
// • Tərcümə: public/data/tawheed-ayah/<dil>.json — saytın Quran oxuyucusundakı nəşr; yalnız mount-dan
//   sonra yüklənir (prerender = ilk render). Ərəbcə interfeysdə tərcümə yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import { TW_AR } from '../../data/tawheedAyahs.gen'
import { expandRange, TW_ASAD_TAGHUT } from './tawheedData'
import { arNum, rangeLabel } from '../kiswa/khRefs'
import { pathFor } from '../../seo/routes'
import { uiDictLang } from '../../utils/uiText'
import '../../styles/KhShared.css'

// Yalnız ingiliscə (Asad): ayədə «tağut» sözünün tərcüməsi — oxucu üçün qısa izah (dini mətn deyil)
export const ASAD_TAGHUT_NOTE = '(Asad: “powers of evil” = taghut)'

const cache = new Map()
function load(f) {
  if (!cache.has(f)) {
    cache.set(f, fetch(`/data/tawheed-ayah/${f}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .catch(e => { cache.delete(f); throw e }))
  }
  return cache.get(f)
}

/** Tərcümə faylı: { by, tr: { '2:256': '…' } } | null; xəta — true */
export function useTwTranslation(lang) {
  const [tr, setTr] = useState(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    if (lang === 'ar') { setTr(null); return undefined }
    let alive = true
    const f = (lang === 'en' && uiDictLang()) || lang
    setErr(false)
    load(f).catch(() => load('en')).then(d => { if (alive) setTr(d) }).catch(() => { if (alive) setErr(true) })
    return () => { alive = false }
  }, [lang])
  return { tr, err }
}

/** Ayə aralığı: ərəbcə (﴿n﴾ nömrəli), tərcümə, nəşrin adı və Quran oxuyucusuna keçid */
export function TwAyahRange({ range, lang, tr, err, t, children }) {
  const navigate = useNavigate()
  const refs = expandRange(range)
  const [s, a0] = refs[0].split(':').map(Number)
  const href = `${pathFor('quran', lang, s)}?a=${a0}`
  return (
    <figure className="kh-ayah tw-ayah" data-testid="tw-ayah" data-range={range}>
      <p className="ui-arabic kh-ayah__ar" lang="ar" dir="rtl">
        {refs.map(r => <span key={r}>{TW_AR[r]} <span className="kh-ayah__n">﴿{arNum(r.split(':')[1])}﴾</span>{' '}</span>)}
      </p>
      {lang !== 'ar' && (
        tr
          ? <div className="kh-ayah__tr">
              {refs.map(r => <p key={r}><b>{r.split(':')[1]}.</b> {tr.tr?.[r]}</p>)}
              <small>{t.trOf(tr.by)}</small>
              {lang === 'en' && !uiDictLang() && TW_ASAD_TAGHUT.includes(range) && <small className="tw-asad" data-testid="tw-asad-note">{ASAD_TAGHUT_NOTE}</small>}
            </div>
          : (err ? <p className="kh-ayah__wait" role="status">{t.loadErr}</p> : <p className="kh-ayah__wait" aria-hidden="true">{t.loading}</p>)
      )}
      {children}
      <figcaption>
        <a href={href} className="kh-ayah__ref" onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }}>
          <Icon name="quran" size={16} /> <bdi>{rangeLabel(range, lang)}</bdi><span className="ui-sr-only"> — {t.openQuran}</span>
        </a>
      </figcaption>
    </figure>
  )
}
