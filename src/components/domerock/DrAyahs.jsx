// ═══════════════════════════════════════════════════════
// /dome-of-the-rock — ayə bloku + tərcümə yükləyicisi (mihrab/MhAyahs.jsx ilə eyni quruluş, KhShared.css görünüşü).
// • Ərəbcə: data/domeRockAyahs.gen.js (saytın Osmani mətni, generator; prerender-də də var).
// • Tərcümə: public/data/domerock-ayah/<dil>.json — saytın Quran oxuyucusundakı nəşr; yalnız mount-dan
//   sonra yüklənir (prerender = ilk render). Ərəbcə interfeysdə tərcümə yoxdur.
// • Aralıq ("112:1-4") bir blokda: hər ayə ﴿n﴾ nömrəsi ilə.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import { DR_AR } from '../../data/domeRockAyahs.gen'
import { expandRef } from './drData'
import { arNum, rangeLabel } from '../kiswa/khRefs'
import { pathFor } from '../../seo/routes'
import { uiDictLang } from '../../utils/uiText'
import '../../styles/KhShared.css'

const cache = new Map()
function load(f) {
  if (!cache.has(f)) {
    cache.set(f, fetch(`/data/domerock-ayah/${f}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .catch(e => { cache.delete(f); throw e }))
  }
  return cache.get(f)
}

/** Tərcümə faylı: { by, tr: { '4:171': '…' } } | null; xəta — true */
export function useDrTranslation(lang) {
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

/** Ayə və ya aralıq: ərəbcə, tərcümə, nəşrin adı və Quran oxuyucusuna keçid */
export function DrAyahRange({ range, lang, tr, err, t }) {
  const navigate = useNavigate()
  const refs = expandRef(range)
  const [s, a] = refs[0].split(':').map(Number)
  const href = `${pathFor('quran', lang, s)}?a=${a}`
  const num = (r) => Number(r.split(':')[1])
  return (
    <figure className="kh-ayah" data-testid="dr-ayah" data-range={range}>
      <p className="ui-arabic kh-ayah__ar" lang="ar" dir="rtl">
        {refs.map((r, i) => (
          <span key={r}>{i > 0 && ' '}{DR_AR[r]} <span className="kh-ayah__n">﴿{arNum(num(r))}﴾</span></span>
        ))}
      </p>
      {lang !== 'ar' && (
        tr
          ? <div className="kh-ayah__tr">{refs.map(r => <p key={r}><b>{num(r)}.</b> {tr.tr?.[r]}</p>)}<small>{t.trOf(tr.by)}</small></div>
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
