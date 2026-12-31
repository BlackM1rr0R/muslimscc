// Quran sözü: məna (Quran.com söz-söz tərcüməsi) + işləndiyi ayə, söz vurğulu. Məna yoxdursa uydurulmur — xəta göstərilir.
import { useEffect, useState } from 'react'
import Icon from '../Icon'
import { fetchWordInfo, wordLang } from '../../utils/ayahWords'
import { BASE_EDITIONS, BASE_TRANSLATORS } from '../../utils/quranParallel'
import { pathFor } from '../../seo/routes'

const LONG = 30   // bundan uzun ayə bükülü gəlir
const trCache = new Map()
async function ayahTranslation(key, ed) {
  const k = `${ed}|${key}`
  if (!trCache.has(k)) {
    const r = await fetch(`https://api.alquran.cloud/v1/ayah/${key}/${ed}`)
    if (!r.ok) throw new Error('network')
    trCache.set(k, String((await r.json())?.data?.text || ''))
  }
  return trCache.get(k)
}

/** word — quranWordsSrs.WORDS elementi; t — QWT; hidden — məna və ayə gizli (təkrar) */
export default function WordCard({ word, t, lang, siteLang = lang }) {
  const wl = wordLang(siteLang)
  const [st, setSt] = useState({ words: null, err: false })
  const [tr, setTr] = useState('')
  const [n, setN] = useState(0)
  useEffect(() => {
    let on = true
    setSt({ words: null, err: false })
    fetchWordInfo(word.key, wl).then((words) => { if (on) setSt({ words, err: false }) }).catch(() => { if (on) setSt({ words: null, err: true }) })
    return () => { on = false }
  }, [word.key, wl, n])
  useEffect(() => {
    let on = true
    setTr('')
    ayahTranslation(word.key, BASE_EDITIONS[lang] || BASE_EDITIONS.en).then((x) => { if (on) setTr(x) }).catch(() => {})
    return () => { on = false }
  }, [word.key, lang])

  if (st.err) {
    return (
      <p className="qw-err" role="alert">{t.error} <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setN((x) => x + 1)}><Icon name="refresh" className="ui-btn__icon" /> {t.retry}</button></p>
    )
  }
  if (!st.words) return <p className="qw-note" role="status">{t.loading}</p>
  const hit = st.words.find((w) => w.p === word.w)
  const ayah = (
    <p className="qw-ayah ui-arabic" lang="ar" dir="rtl">
      {st.words.map((w, i) => <span key={w.p}>{w.p === word.w ? <mark className="qw-hit">{w.ar}</mark> : w.ar}{i < st.words.length - 1 ? ' ' : ''}</span>)}
    </p>
  )
  const trans = tr && <p className="qw-trans">{tr} <small>— {t.trBy}: {BASE_TRANSLATORS[lang] || BASE_TRANSLATORS.en}</small></p>
  return (
    <div className="qw-card__body" data-testid="qw-meaning">
      <p className="qw-gloss"><span className="qw-note">{t.meaning}</span> <span className="ui-arabic qw-gloss__ar" lang="ar" dir="rtl">{hit?.ar}</span> <b lang={wl} dir="ltr">{hit?.tr}</b></p>
      {wl !== siteLang && t.fallback && <p className="qw-note">{t.fallback}</p>}
      {st.words.length > LONG ? <details className="qw-long"><summary>{t.longAyah}</summary>{ayah}{trans}</details> : <>{ayah}{trans}</>}
      <p className="qw-links">
        <a className="ui-link" href={`${pathFor('quran', siteLang, word.s)}?a=${word.a}`}>{t.open}: <bdi className="ui-num">{word.key}</bdi></a>
        {word.root && <a className="ui-link" href={`${pathFor('quranroots', siteLang)}?root=${encodeURIComponent(word.root)}`}>{t.root}: <span className="ui-arabic" lang="ar" dir="rtl">{[...word.root].join(' ')}</span></a>}
      </p>
    </div>
  )
}
