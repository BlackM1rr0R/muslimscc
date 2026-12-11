// /hadith-library oxu pəncərəsində «HadeethEnc tərcüməsi» paneli (sahibin qərarı, 2026-12-11).
// Kitabxanada mətn yalnız ərəbcədir; tərcümə yalnız o hədislər üçün göstərilir ki, kitab + nömrə
// saytın yoxlanmış indeksindədir (public/data/hadith-he/index.json, scripts/build-hadith-sources.mjs:
// mətn oxşarlığı + HadeethEnc-in təxricində həmin kitab). Mətn HadeethEnc API-dən OLDUĞU KİMİ gəlir.
import { useEffect, useState } from 'react'
import { fetchHadeeth, HE_ALL_LANGS } from '../api/hadeethenc'
import { pickUi } from '../utils/uiText'
import { HeCredit } from './HeCredit'

const T = {
  az: { title: 'HadeethEnc tərcüməsi', loading: 'Tərcümə yüklənir...', fail: 'Tərcümə yüklənmədi.' }, // lang-ok[HadeethEnc]: xüsusi ad
  en: { title: 'HadeethEnc translation', loading: 'Loading the translation...', fail: 'The translation did not load.' }, // lang-ok[HadeethEnc]: xüsusi ad
  ru: { title: 'Перевод HadeethEnc', loading: 'Загрузка перевода...', fail: 'Перевод не загрузился.' }, // lang-ok[HadeethEnc]: xüsusi ad
  tr: { title: 'HadeethEnc tercümesi', loading: 'Tercüme yükleniyor...', fail: 'Tercüme yüklenemedi.' }, // lang-ok[HadeethEnc]: xüsusi ad
  ar: { title: 'ترجمة HadeethEnc', loading: 'جارٍ تحميل الترجمة...', fail: 'تعذّر تحميل الترجمة.' }, // lang-ok[HadeethEnc]: xüsusi ad
}

let indexPromise = null
/** "kitab:hadithnumber" → HadeethEnc id (bir dəfə yüklənir) */
export function loadHeIndex() {
  if (!indexPromise) {
    indexPromise = fetch('/data/hadith-he/index.json')
      .then(r => (r.ok ? r.json() : {}))
      .catch(() => { indexPromise = null; return {} })
  }
  return indexPromise
}

export default function HeTranslationPanel({ book, n, lang, siteLang }) {
  const t = pickUi(T, lang, 'en')
  const heLang = HE_ALL_LANGS.includes(siteLang) ? siteLang : (HE_ALL_LANGS.includes(lang) ? lang : 'en')
  const [state, setState] = useState({ key: '', heId: null, text: '', status: 'idle' })
  const key = `${book}:${n}:${heLang}`

  useEffect(() => {
    if (!book || n == null || heLang === 'ar') return undefined
    const ac = new AbortController()
    let alive = true
    loadHeIndex().then((idx) => {
      if (!alive) return
      const heId = idx?.[`${book}:${n}`]
      if (!heId) { setState({ key, heId: null, text: '', status: 'none' }); return }
      setState({ key, heId, text: '', status: 'loading' })
      fetchHadeeth(heLang, heId, { signal: ac.signal })
        .then(d => { if (alive) setState({ key, heId, text: d.text, status: d.text ? 'ok' : 'none' }) })
        .catch(e => { if (alive && e?.name !== 'AbortError') setState({ key, heId, text: '', status: e?.status === 404 ? 'none' : 'fail' }) })
    })
    return () => { alive = false; ac.abort() }
  }, [book, n, heLang, key])

  if (state.key !== key || !state.heId || state.status === 'none' || state.status === 'idle') return null
  return (
    <section className="hl-he" aria-label={t.title} data-testid="hl-he">
      <h3 className="hl-he__title">{t.title}</h3>
      {state.status === 'loading' && <p className="hl-he__muted" role="status">{t.loading}</p>}
      {state.status === 'fail' && <p className="hl-he__muted" role="status">{t.fail}</p>}
      {state.status === 'ok' && (
        <>
          <p className="hl-read__tr" lang={heLang} dir="auto">{state.text}</p>
          <HeCredit lang={lang} trLang={heLang} id={state.heId} />
        </>
      )}
    </section>
  )
}
