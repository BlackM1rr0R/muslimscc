// ═══════════════════════════════════════════════════════
// /mihrab — ayə bloku + tərcümə yükləyicisi (kaabadoor/KdAyahs.jsx ilə eyni quruluş və KhShared.css görünüşü).
// • Ərəbcə: data/mihrabAyahs.gen.js (saytın Osmani mətni, generator; prerender-də də var).
// • Tərcümə: public/data/mihrab-ayah/<dil>.json — saytın Quran oxuyucusundakı nəşr; yalnız mount-dan
//   sonra yüklənir (prerender = ilk render). Ərəbcə interfeysdə tərcümə yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import { MH_AR } from '../../data/mihrabAyahs.gen'
import { arNum, rangeLabel } from '../kiswa/khRefs'
import { pathFor } from '../../seo/routes'
import { uiDictLang } from '../../utils/uiText'
import '../../styles/KhShared.css'

const cache = new Map()
function load(f) {
  if (!cache.has(f)) {
    cache.set(f, fetch(`/data/mihrab-ayah/${f}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .catch(e => { cache.delete(f); throw e }))
  }
  return cache.get(f)
}

/** Tərcümə faylı: { by, tr: { '2:144': '…' } } | null; xəta — true */
export function useMhTranslation(lang) {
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

/** Bir ayə: ərəbcə (﴿n﴾ nömrəli), tərcümə, nəşrin adı və Quran oxuyucusuna keçid */
export function MhAyahRange({ range, lang, tr, err, t }) {
  const navigate = useNavigate()
  const [s, a] = range.split(':').map(Number)
  const href = `${pathFor('quran', lang, s)}?a=${a}`
  return (
    <figure className="kh-ayah" data-testid="mh-ayah" data-range={range}>
      <p className="ui-arabic kh-ayah__ar" lang="ar" dir="rtl">
        {MH_AR[range]} <span className="kh-ayah__n">﴿{arNum(a)}﴾</span>
      </p>
      {lang !== 'ar' && (
        tr
          ? <div className="kh-ayah__tr"><p><b>{a}.</b> {tr.tr?.[range]}</p><small>{t.trOf(tr.by)}</small></div>
          : (err ? <p className="kh-ayah__wait" role="status">{t.loadErr}</p> : <p className="kh-ayah__wait" aria-hidden="true">{t.loading}</p>)
      )}
      <figcaption>
        <a href={href} className="kh-ayah__ref" onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }}>
          <Icon name="quran" size={16} /> <bdi>{rangeLabel(range, lang)}</bdi><span className="ui-sr-only"> — {t.openQuran}</span>
        </a>
      </figcaption>
    </figure>
  )
}
