// ═══════════════════════════════════════════════════════
// Admin → Sayt statistikası → "Sayt sürəti" (2026-12-20)
// Mənbə: GET /api/admin/vitals?days=7|28|90 (server/webVitals.js) — açılışların ~10%-indən LCP/INP/CLS
// histogram cəmləri; burada marşrut qrupu × cihaz üzrə p75 və "yaxşı" payı göstərilir. ID, IP, URL yoxdur.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { apiFetch } from '../../api/http'
import { AdminEmpty, AdminAlert, SectionTitle } from './AdminUi'
import { pickUi } from '../../utils/uiText'

const LABELS = {
  az: {
    // lang-ok[Core,Web,Vitals]: Google metrik dəstinin adı
    title: 'Sayt sürəti (Core Web Vitals)',
    sub: 'Səhifə açılışlarının təxminən 10%-indən sahə ölçümü. Yalnız cəmlər saxlanılır — kuki, ID və ünvan yoxdur.',
    range: 'Dövr', d7: 'Son 7 gün', d28: 'Son 28 gün', d90: 'Son 90 gün',
    lcp: 'LCP (əsas məzmun)', inp: 'INP (cavab sürəti)', cls: 'CLS (sürüşmə)',
    // lang-ok[persentil]: statistika termini (az)
    p75: '75-ci persentil', goodShare: 'yaxşı', samples: 'Ölçüm', group: 'Səhifə', device: 'Cihaz',
    empty: 'Bu dövr üçün hələ ölçüm yoxdur.', error: 'Sürət ölçümləri yüklənmədi', loading: 'Yüklənir...',
    rating: { good: 'Yaxşı', ni: 'Yaxşılaşdırılmalı', poor: 'Zəif' },
    dev: { mobile: 'Mobil', tablet: 'Planşet', desktop: 'Kompüter' },
    detail: 'detal', other: 'Digər', table: 'Səhifələr üzrə',
  },
  en: {
    title: 'Site speed (Core Web Vitals)',
    sub: 'Field data from about 10% of page loads. Only totals are stored — no cookies, IDs or addresses.',
    range: 'Period', d7: 'Last 7 days', d28: 'Last 28 days', d90: 'Last 90 days',
    lcp: 'LCP (main content)', inp: 'INP (responsiveness)', cls: 'CLS (layout shift)',
    p75: '75th percentile', goodShare: 'good', samples: 'Samples', group: 'Page', device: 'Device',
    empty: 'No measurements for this period yet.', error: 'Could not load speed data', loading: 'Loading...',
    rating: { good: 'Good', ni: 'Needs improvement', poor: 'Poor' },
    dev: { mobile: 'Phone', tablet: 'Tablet', desktop: 'Desktop' },
    detail: 'detail', other: 'Other', table: 'By page',
  },
  ru: {
    // lang-ok[Core,Web,Vitals]: Google metrik dəstinin adı
    title: 'Скорость сайта (Core Web Vitals)',
    sub: 'Полевые данные примерно с 10% открытий страниц. Хранятся только итоги — без куки, ID и адресов.',
    range: 'Период', d7: 'Последние 7 дней', d28: 'Последние 28 дней', d90: 'Последние 90 дней',
    // lang-ok[LCP,INP,CLS]: metrik adları
    lcp: 'LCP (основной контент)', inp: 'INP (отзывчивость)', cls: 'CLS (сдвиг макета)',
    p75: '75-й процентиль', goodShare: 'хорошо', samples: 'Замеры', group: 'Страница', device: 'Устройство',
    empty: 'За этот период замеров пока нет.', error: 'Не удалось загрузить данные о скорости', loading: 'Загрузка...',
    rating: { good: 'Хорошо', ni: 'Требует улучшения', poor: 'Плохо' },
    dev: { mobile: 'Телефон', tablet: 'Планшет', desktop: 'Компьютер' },
    detail: 'детальная', other: 'Другое', table: 'По страницам',
  },
  ar: {
    // lang-ok[Core,Web,Vitals]: Google metrik dəstinin adı
    title: 'سرعة الموقع (Core Web Vitals)',
    sub: 'بيانات ميدانية من نحو ١٠٪ من فتحات الصفحات. تُحفظ المجاميع فقط — بلا ملفات تعريف ارتباط ولا معرّفات ولا عناوين.',
    range: 'المدة', d7: 'آخر ٧ أيام', d28: 'آخر ٢٨ يومًا', d90: 'آخر ٩٠ يومًا',
    // lang-ok[LCP,INP,CLS]: metrik adları
    lcp: 'LCP (المحتوى الرئيسي)', inp: 'INP (سرعة الاستجابة)', cls: 'CLS (إزاحة التخطيط)',
    p75: 'المئين الخامس والسبعون', goodShare: 'جيد', samples: 'القياسات', group: 'الصفحة', device: 'الجهاز',
    empty: 'لا توجد قياسات لهذه المدة بعد.', error: 'تعذّر تحميل بيانات السرعة', loading: 'جارٍ التحميل...',
    rating: { good: 'جيد', ni: 'يحتاج إلى تحسين', poor: 'ضعيف' },
    dev: { mobile: 'هاتف', tablet: 'جهاز لوحي', desktop: 'حاسوب' },
    detail: 'تفصيلية', other: 'أخرى', table: 'حسب الصفحة',
  },
  tr: {
    title: 'Site hızı (Core Web Vitals)',
    sub: 'Sayfa açılışlarının yaklaşık %10’undan saha ölçümü. Yalnızca toplamlar saklanır — çerez, kimlik ve adres yok.',
    range: 'Dönem', d7: 'Son 7 gün', d28: 'Son 28 gün', d90: 'Son 90 gün',
    lcp: 'LCP (ana içerik)', inp: 'INP (yanıt hızı)', cls: 'CLS (kayma)',
    p75: '75. yüzdelik', goodShare: 'iyi', samples: 'Ölçüm', group: 'Sayfa', device: 'Cihaz',
    empty: 'Bu dönem için henüz ölçüm yok.', error: 'Hız ölçümleri yüklenemedi', loading: 'Yükleniyor...',
    rating: { good: 'İyi', ni: 'İyileştirilmeli', poor: 'Zayıf' },
    dev: { mobile: 'Telefon', tablet: 'Tablet', desktop: 'Bilgisayar' },
    detail: 'detay', other: 'Diğer', table: 'Sayfalara göre',
  },
}
const LOCALES = { az: 'az-Latn-AZ', en: 'en-GB', ru: 'ru-RU', ar: 'ar-u-nu-latn', tr: 'tr-TR' }
const PRESETS = [7, 28, 90]
const METRICS = ['LCP', 'INP', 'CLS']

/** p75 → 'good' | 'ni' | 'poor' (serverin hədləri); p75 null (n > 0) — ən yuxarı qutudan da böyük → 'poor' */
function ratingOf(metric, v, thresholds) {
  const t = thresholds && thresholds[metric]
  if (!t) return null
  if (v == null) return 'poor'
  return v <= t[0] ? 'good' : v <= t[1] ? 'ni' : 'poor'
}

export default function WebVitalsPanel() {
  const { lang } = useLang()
  const l = pickUi(LABELS, lang)
  const [days, setDays] = useState(28)
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const reqId = useRef(0)

  const nf = useMemo(() => new Intl.NumberFormat(LOCALES[lang] || 'en-GB'), [lang])
  const nfSec = useMemo(() => new Intl.NumberFormat(LOCALES[lang] || 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), [lang])
  const nfCls = useMemo(() => new Intl.NumberFormat(LOCALES[lang] || 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 3 }), [lang])
  const fmtMetric = useCallback((k, s) => {
    if (!s || !s.n) return '—'
    // p75 null + n > 0 → ən yüksək qutudan da böyük (məs. LCP > 20 s)
    const v = s.p75
    const over = v == null
    const x = over ? s.over : v
    const txt = k === 'LCP' ? `${nfSec.format(x / 1000)} s` : k === 'INP' ? `${nf.format(x)} ms` : nfCls.format(x)
    return over ? `> ${txt}` : txt
  }, [nf, nfSec, nfCls])

  const load = useCallback(async (n) => {
    const id = ++reqId.current
    setBusy(true)
    setError('')
    try {
      const res = await apiFetch(`/api/admin/vitals?days=${n}`, { admin: true })
      if (id === reqId.current) setData(res)
    } catch (e) {
      if (id === reqId.current) setError(`${l.error}${e && e.status ? ` (${e.status})` : ''}`)
    } finally {
      if (id === reqId.current) setBusy(false)
    }
  }, [l.error])
  useEffect(() => { load(days) }, [days, load])

  const groupLabel = (g) => {
    if (g === '(other)') return l.other
    const [key, d] = g.split(':')
    return d ? `${key} · ${l.detail}` : key
  }
  const total = data?.total
  const hasData = total && METRICS.some((k) => total[k]?.n)

  return (
    <section className="admin-section an-card wv-root" aria-labelledby="wv-title" aria-busy={busy || undefined} data-testid="web-vitals-panel">
      <SectionTitle icon="bolt"><span id="wv-title">{l.title}</span></SectionTitle>
      <p className="an-muted wv-sub">{l.sub}</p>
      <div className="an-filters" role="group" aria-label={l.range}>
        {PRESETS.map((n) => (
          <button key={n} type="button" className="ui-chip" aria-pressed={days === n} onClick={() => setDays(n)}>{l[`d${n}`]}</button>
        ))}
      </div>
      {error && <AdminAlert tone="bad">{error}</AdminAlert>}
      {!data && busy && <AdminEmpty icon="analytics" busy>{l.loading}</AdminEmpty>}
      {data && !hasData && <AdminEmpty icon="analytics">{l.empty}</AdminEmpty>}
      {hasData && (
        <>
          <dl className="an-kpis">
            {METRICS.map((k) => {
              const s = total[k]
              const r = s?.n ? ratingOf(k, s.p75, data.thresholds) : null
              return (
                <div className="an-kpi" key={k}>
                  <dt>{l[k.toLowerCase()]}</dt>
                  <dd className="an-kpi__value"><bdi>{fmtMetric(k, s)}</bdi></dd>
                  <dd className="an-kpi__hint">
                    {r && <span className={`wv-badge wv-badge--${r}`}>{l.rating[r]}</span>}{' '}
                    {s?.n ? `${l.p75} · ${Math.round((s.good / s.n) * 100)}% ${l.goodShare} · ${nf.format(s.n)}` : ''}
                  </dd>
                </div>
              )
            })}
          </dl>
          <div className="an-table-scroll" role="region" aria-label={l.table} tabIndex={0}>
            <table className="an-table">
              <caption className="ui-sr-only">{l.table} — {l.p75}</caption>
              <thead>
                <tr>
                  <th scope="col">{l.group}</th>
                  <th scope="col">{l.device}</th>
                  {METRICS.map((k) => <th scope="col" key={k}>{k}</th>)}
                  <th scope="col">{l.samples}</th>
                </tr>
              </thead>
              <tbody>
                {data.groups.map((g) => (
                  <tr key={`${g.grp}|${g.device}`}>
                    <th scope="row"><bdi>{groupLabel(g.grp)}</bdi></th>
                    <td>{l.dev[g.device] || g.device}</td>
                    {METRICS.map((k) => {
                      const r = g[k]?.n ? ratingOf(k, g[k].p75, data.thresholds) : null
                      return <td key={k} className={r ? `wv-cell wv-cell--${r}` : undefined}><bdi>{fmtMetric(k, g[k])}</bdi></td>
                    })}
                    <td>{nf.format(g.n)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}
