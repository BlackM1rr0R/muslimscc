// ═══════════════════════════════════════════════════════
// Admin → Sayt statistikası → "Axtarışda tapılmayanlar" (2026-12-21)
// Mənbə: GET /api/admin/search-misses?days=7|28|90[&lang=] (server/searchMisses.js) — yalnız gün × dil × sorğu cəmləri.
// Sorğu ziyarətçinin yazdığı ETİBARSIZ mətndir: yalnız mətn kimi göstərilir (React qaçırır), keçidə çevrilmir.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { apiFetch } from '../../api/http'
import { AdminEmpty, AdminAlert, SectionTitle } from './AdminUi'
import { pickUi } from '../../utils/uiText'
import { EXTRA_LANGS } from '../../seo/routes'

const LABELS = {
  az: {
    title: 'Axtarışda tapılmayanlar',
    sub: (n) => `Ziyarətçilərin axtarıb heç nə tapmadığı sözlər. Kimin axtardığı saxlanılmır; söz yalnız ən azı ${n} dəfə axtarılandan sonra görünür.`,
    range: 'Dövr', d7: 'Son 7 gün', d28: 'Son 28 gün', d90: 'Son 90 gün',
    lang: 'Dil', all: 'Bütün dillər', q: 'Axtarılan söz', count: 'Dəfə', days: 'Neçə gün', last: 'Son dəfə', loading: 'Yüklənir...',
    error: 'Siyahı yüklənmədi', empty: 'Bu dövrdə həddi keçən söz yoxdur.', hidden: 'Həddə çatmadığı üçün gizli qalan sözlər:',
    note: 'Eyni şəbəkədən eyni söz gündə bir dəfə sayılır. E-poçt, telefon və sənəd nömrəsinə oxşayan sorğular heç qəbul edilmir.',
  },
  en: {
    title: 'Searches with no result',
    sub: (n) => `Words visitors searched for and found nothing. Who searched is not stored; a word appears only after it has been searched at least ${n} times.`,
    range: 'Period', d7: 'Last 7 days', d28: 'Last 28 days', d90: 'Last 90 days',
    lang: 'Language', all: 'All languages', q: 'Search term', count: 'Times', days: 'Days', last: 'Last seen', loading: 'Loading...',
    error: 'Could not load the list', empty: 'No term has passed the threshold in this period.', hidden: 'Terms hidden because they are below the threshold:',
    note: 'The same term from the same network is counted once a day. Queries that look like an email address, a phone number or an ID number are never accepted.',
  },
  ru: {
    title: 'Поиск без результата',
    sub: (n) => `Слова, по которым посетители ничего не нашли. Кто искал, не сохраняется; слово видно, только если его искали не менее ${n} раз.`,
    range: 'Период', d7: 'Последние 7 дней', d28: 'Последние 28 дней', d90: 'Последние 90 дней',
    lang: 'Язык', all: 'Все языки', q: 'Запрос', count: 'Раз', days: 'Дней', last: 'Последний раз', loading: 'Загрузка...',
    error: 'Не удалось загрузить список', empty: 'За этот период ни одно слово не достигло порога.', hidden: 'Скрыто слов ниже порога:',
    note: 'Одно и то же слово из одной сети считается раз в день. Запросы, похожие на адрес почты, телефон или номер документа, не принимаются.',
  },
  ar: {
    title: 'عمليات بحث بلا نتائج',
    sub: (n) => `كلمات بحث عنها الزوار ولم يجدوا شيئًا. لا يُحفظ من الذي بحث، ولا تظهر الكلمة إلا إذا بلغ عدد مرات البحث عنها ${n} على الأقل.`,
    range: 'المدة', d7: 'آخر 7 أيام', d28: 'آخر 28 يومًا', d90: 'آخر 90 يومًا',
    lang: 'اللغة', all: 'كل اللغات', q: 'كلمة البحث', count: 'المرات', days: 'الأيام', last: 'آخر مرة', loading: 'جارٍ التحميل...',
    error: 'تعذّر تحميل القائمة', empty: 'لم تبلغ أي كلمة الحد المطلوب في هذه المدة.', hidden: 'كلمات مخفية لأنها دون الحد:',
    note: 'تُحتسب الكلمة نفسها من الشبكة نفسها مرة واحدة في اليوم. ولا تُقبل أبدًا عمليات البحث التي تشبه بريدًا إلكترونيًا أو رقم هاتف أو رقم وثيقة.',
  },
  tr: {
    title: 'Sonuç bulunamayan aramalar',
    sub: (n) => `Ziyaretçilerin arayıp hiçbir şey bulamadığı kelimeler. Kimin aradığı saklanmaz; kelime ancak en az ${n} kez aranınca görünür.`,
    range: 'Dönem', d7: 'Son 7 gün', d28: 'Son 28 gün', d90: 'Son 90 gün',
    lang: 'Dil', all: 'Bütün diller', q: 'Aranan kelime', count: 'Kez', days: 'Gün', last: 'Son arama', loading: 'Yükleniyor...',
    error: 'Liste yüklenemedi', empty: 'Bu dönemde eşiği geçen kelime yok.', hidden: 'Eşiğin altında kaldığı için gizlenen kelimeler:',
    note: 'Aynı ağdan aynı kelime günde bir kez sayılır. E-posta, telefon veya belge numarasına benzeyen aramalar hiç kabul edilmez.',
  },
}
const LOCALES = { az: 'az-Latn-AZ', en: 'en-GB', ru: 'ru-RU', ar: 'ar-u-nu-latn', tr: 'tr-TR' }
const PRESETS = [7, 28, 90]
// Dillər öz adı ilə (bütün panellərdə eyni oxunur)
const BASE_NAMES = [['az', 'Azərbaycan'], ['en', 'English'], ['ru', 'Русский'], ['ar', 'العربية'], ['tr', 'Türkçe']]
const langName = (c) => BASE_NAMES.find(([k]) => k === c)?.[1] || EXTRA_LANGS[c]?.name || c

export default function SearchMissesPanel() {
  const { lang } = useLang()
  const l = pickUi(LABELS, lang)
  const [days, setDays] = useState(28)
  const [only, setOnly] = useState('')
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const reqId = useRef(0)
  const nf = useMemo(() => new Intl.NumberFormat(LOCALES[lang] || 'en-GB'), [lang])

  const load = useCallback(async (n, code) => {
    const id = ++reqId.current
    setBusy(true)
    setError('')
    try {
      const res = await apiFetch(`/api/admin/search-misses?days=${n}${code ? `&lang=${code}` : ''}`, { admin: true })
      if (id === reqId.current) setData(res)
    } catch (e) {
      if (id === reqId.current) setError(`${l.error}${e && e.status ? ` (${e.status})` : ''}`)
    } finally {
      if (id === reqId.current) setBusy(false)
    }
  }, [l.error])
  useEffect(() => { load(days, only) }, [days, only, load])

  // Seçilmiş dil bu dövrdə boş olsa da siyahıda qalsın
  const langs = data ? [...new Set([...data.languages.map((x) => x.lang), ...(only ? [only] : [])])] : []

  return (
    <section className="admin-section an-card wv-root" aria-labelledby="sm-title" aria-busy={busy || undefined} data-testid="search-misses-panel">
      <SectionTitle icon="search"><span id="sm-title">{l.title}</span></SectionTitle>
      <p className="an-muted wv-sub">{l.sub(nf.format(data?.minShow ?? 5))}</p>
      <div className="an-filters" role="group" aria-label={l.range}>
        {PRESETS.map((n) => (
          <button key={n} type="button" className="ui-chip" aria-pressed={days === n} onClick={() => setDays(n)}>{l[`d${n}`]}</button>
        ))}
        {data && (
          <select className="ui-select sm-lang" aria-label={l.lang} value={only} onChange={(e) => setOnly(e.target.value)}>
            <option value="">{l.all}</option>
            {langs.map((c) => <option key={c} value={c}>{langName(c)}</option>)}
          </select>
        )}
      </div>
      {error && <AdminAlert tone="bad">{error}</AdminAlert>}
      {!data && busy && <AdminEmpty icon="search" busy>{l.loading}</AdminEmpty>}
      {data && !data.items.length && <AdminEmpty icon="search">{l.empty}</AdminEmpty>}
      {data && data.items.length > 0 && (
        <div className="an-table-scroll" role="region" aria-label={l.title} tabIndex={0}>
          <table className="an-table sm-table">
            <caption className="ui-sr-only">{l.title}</caption>
            <thead><tr><th scope="col">{l.q}</th><th scope="col">{l.lang}</th><th scope="col">{l.count}</th><th scope="col">{l.days}</th><th scope="col">{l.last}</th></tr></thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={`${r.lang} ${r.q}`}>
                  <th scope="row"><bdi>{r.q}</bdi></th>
                  <td><bdi>{langName(r.lang)}</bdi></td>
                  <td>{nf.format(r.count)}</td>
                  <td>{nf.format(r.days)}</td>
                  <td><bdi dir="ltr">{r.last}</bdi></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <p className="an-muted sm-note">{data.hidden > 0 && <>{l.hidden} <strong>{nf.format(data.hidden)}</strong>. </>}{l.note}</p>}
    </section>
  )
}
