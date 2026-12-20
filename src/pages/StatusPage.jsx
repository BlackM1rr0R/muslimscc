// ═══════════════════════════════════════════════════════
// /status — saytın ictimai vəziyyəti (noindex). Məlumat: GET /api/status (server/siteHealth.js)
// • Xidmətlər: sayt (bu səhifə açılıbsa — işləyir), API (sorğu cavab verdimi), baza (API-nin yoxlaması).
// • Son 30 gün: kənar monitor (.github/workflows/uptime.yml, 10 dəqiqədə bir) — hadisələrin yalnız başlama /
//   bitmə vaxtı və təxmini işləmə faizi. Versiya, server, baza ölçüsü və s. daxili məlumat GÖSTƏRİLMİR.
// • Prerender = ilk render: "yoxlanılır" vəziyyəti; sorğu yalnız mount-dan sonra (useEffect).
// • Hərəkət yoxdur; vəziyyət həm rənglə, həm mətn + ikonla (rəng korluğu).
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import Icon from '../components/Icon'
import '../styles/StatusPage.css'

const T = {
  az: {
    eyebrow: 'Muslims.cc', title: 'Saytın vəziyyəti', lead: 'Saytın və onun xidmətlərinin hazırda işləyib-işləmədiyi və son 30 gündəki fasilələr.',
    checking: 'Yoxlanılır…', allOk: 'Hər şey işləyir', someDown: 'Bəzi xidmətlərdə problem var', refresh: 'Yenidən yoxla',
    services: 'Xidmətlər', web: 'Sayt', api: 'Server (API)', db: 'Verilənlər bazası',
    state: { ok: 'İşləyir', down: 'İşləmir', checking: 'Yoxlanılır', unknown: 'Məlum deyil' },
    history: 'Son 30 gün', uptime: (p) => `Təxmini işləmə vaxtı: ${p}%`, noHistory: 'Fasilə tarixçəsi hazırda əlçatan deyil.',
    none: 'Son 30 gündə fasilə qeydə alınmayıb.', incidents: 'Fasilələr', ongoing: 'davam edir', dayOk: 'fasiləsiz', dayBad: 'fasilə olub',
    barLabel: (n) => (n === 0 ? 'Son 30 gündə fasilə olmayıb' : `Son 30 gündə fasiləli günlər: ${n}`),
    how: 'Kənar monitor saytı və serveri hər 10 dəqiqədən bir yoxlayır, ona görə qısa fasilələr görünməyə bilər. Vaxtlar sizin saat qurşağınızdadır.',
    checkedAt: (s) => `Son yoxlama: ${s}`,
  },
  en: {
    eyebrow: 'Muslims.cc', title: 'Site status', lead: 'Whether the site and its services are working right now, and any outages in the last 30 days.',
    checking: 'Checking…', allOk: 'All systems working', someDown: 'Some services have a problem', refresh: 'Check again',
    services: 'Services', web: 'Website', api: 'Server (API)', db: 'Database',
    state: { ok: 'Working', down: 'Down', checking: 'Checking', unknown: 'Unknown' },
    history: 'Last 30 days', uptime: (p) => `Approximate uptime: ${p}%`, noHistory: 'Outage history is not available right now.',
    none: 'No outages recorded in the last 30 days.', incidents: 'Outages', ongoing: 'ongoing', dayOk: 'no outage', dayBad: 'outage',
    barLabel: (n) => (n === 0 ? 'No outage days in the last 30 days' : n === 1 ? '1 day with an outage in the last 30 days' : `${n} days with an outage in the last 30 days`),
    how: 'An external monitor checks the site and the server every 10 minutes, so very short outages may not appear. Times are in your time zone.',
    checkedAt: (s) => `Last checked: ${s}`,
  },
  ru: {
    eyebrow: 'Muslims.cc', title: 'Состояние сайта', lead: 'Работают ли сейчас сайт и его службы, и перерывы за последние 30 дней.',
    checking: 'Проверяем…', allOk: 'Всё работает', someDown: 'Есть проблемы с некоторыми службами', refresh: 'Проверить снова',
    services: 'Службы', web: 'Сайт', api: 'Сервер (API)', db: 'База данных',
    state: { ok: 'Работает', down: 'Не работает', checking: 'Проверка', unknown: 'Неизвестно' },
    history: 'Последние 30 дней', uptime: (p) => `Примерное время работы: ${p}%`, noHistory: 'История перерывов сейчас недоступна.',
    none: 'За последние 30 дней перерывов не было.', incidents: 'Перерывы', ongoing: 'продолжается', dayOk: 'без перерывов', dayBad: 'был перерыв',
    barLabel: (n) => `Дней с перерывами за последние 30 дней: ${n}`,
    how: 'Внешний монитор проверяет сайт и сервер каждые 10 минут, поэтому очень короткие перерывы могут не попасть сюда. Время — в вашем часовом поясе.',
    checkedAt: (s) => `Последняя проверка: ${s}`,
  },
  tr: {
    eyebrow: 'Muslims.cc', title: 'Site durumu', lead: 'Sitenin ve hizmetlerinin şu anda çalışıp çalışmadığı ve son 30 gündeki kesintiler.',
    checking: 'Kontrol ediliyor…', allOk: 'Her şey çalışıyor', someDown: 'Bazı hizmetlerde sorun var', refresh: 'Yeniden kontrol et',
    services: 'Hizmetler', web: 'Site', api: 'Sunucu (API)', db: 'Veritabanı',
    state: { ok: 'Çalışıyor', down: 'Çalışmıyor', checking: 'Kontrol ediliyor', unknown: 'Bilinmiyor' },
    history: 'Son 30 gün', uptime: (p) => `Yaklaşık çalışma süresi: %${p}`, noHistory: 'Kesinti geçmişi şu anda kullanılamıyor.',
    none: 'Son 30 günde kesinti kaydedilmedi.', incidents: 'Kesintiler', ongoing: 'sürüyor', dayOk: 'kesintisiz', dayBad: 'kesinti oldu',
    barLabel: (n) => `Son 30 günde kesinti olan gün sayısı: ${n}`,
    how: 'Harici bir izleyici siteyi ve sunucuyu 10 dakikada bir kontrol eder; çok kısa kesintiler burada görünmeyebilir. Saatler sizin saat diliminizdedir.',
    checkedAt: (s) => `Son kontrol: ${s}`,
  },
  ar: {
    eyebrow: 'Muslims.cc', title: 'حالة الموقع', lead: 'هل يعمل الموقع وخدماته الآن، وما الانقطاعات التي حدثت في آخر 30 يومًا.',
    checking: 'جارٍ الفحص…', allOk: 'كل شيء يعمل', someDown: 'توجد مشكلة في بعض الخدمات', refresh: 'افحص مجددًا',
    services: 'الخدمات', web: 'الموقع', api: 'الخادم (API)', db: 'قاعدة البيانات',
    state: { ok: 'يعمل', down: 'متوقف', checking: 'جارٍ الفحص', unknown: 'غير معروف' },
    history: 'آخر 30 يومًا', uptime: (p) => `مدة التشغيل التقريبية: ${p}%`, noHistory: 'سجل الانقطاعات غير متاح الآن.',
    none: 'لم يُسجَّل أي انقطاع في آخر 30 يومًا.', incidents: 'الانقطاعات', ongoing: 'مستمر', dayOk: 'بلا انقطاع', dayBad: 'حدث انقطاع',
    barLabel: (n) => `أيام فيها انقطاع خلال آخر 30 يومًا: ${n}`,
    how: 'يفحص مراقب خارجي الموقع والخادم كل 10 دقائق، لذا قد لا تظهر هنا الانقطاعات القصيرة جدًا. الأوقات بمنطقتك الزمنية.',
    checkedAt: (s) => `آخر فحص: ${s}`,
  },
}

const DAYS = 30
const localKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const locale = (lang) => (lang === 'az' ? 'az-Latn-AZ' : lang)
function fmt(ms, lang, opts) {
  try { return new Intl.DateTimeFormat(locale(lang), opts).format(new Date(ms)) } catch { return new Date(ms).toISOString() }
}
function fmtNum(n, lang) {
  try { return new Intl.NumberFormat(locale(lang), { maximumFractionDigits: 2 }).format(n) } catch { return String(n) }
}

/** Son 30 yerli gün: hər gün üçün fasilə olubmu (hadisə ilə kəsişmə) */
function dayBars(incidents, nowMs) {
  const out = []
  const today = new Date(nowMs); today.setHours(0, 0, 0, 0)
  for (let i = DAYS - 1; i >= 0; i--) {
    const start = new Date(today); start.setDate(today.getDate() - i)
    const end = new Date(start); end.setDate(start.getDate() + 1)
    const bad = incidents.some((x) => {
      const s = Date.parse(x.start), e = x.end ? Date.parse(x.end) : nowMs
      return Number.isFinite(s) && s < end.getTime() && e >= start.getTime()
    })
    out.push({ key: localKey(start.getTime()), ms: start.getTime(), bad })
  }
  return out
}

function StateBadge({ state, t }) {
  const tone = state === 'ok' ? 'ok' : state === 'down' ? 'bad' : 'note'
  const icon = state === 'ok' ? 'check' : state === 'down' ? 'alert' : 'info'
  return <span className={`ui-badge ui-badge--${tone} st-badge`}><Icon name={icon} size={14} /> {t.state[state] || t.state.unknown}</span>
}

export default function StatusPage() {
  const { lang } = useLang()
  const t = pickUi(T, lang, 'en')
  const [data, setData] = useState(null)       // null — yoxlanılır
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setBusy(true)
    try {
      const r = await fetch('/api/status', { headers: { Accept: 'application/json' }, cache: 'no-store' })
      const j = r.ok ? await r.json() : null
      if (!j || !j.services) throw new Error('bad')
      setData({ ...j, at: Date.now(), apiOk: true })
    } catch {
      setData({ apiOk: false, at: Date.now(), services: { web: 'ok', api: 'down', db: 'unknown' }, monitor: null })
    } finally { setBusy(false) }
  }, [])
  useEffect(() => { load() }, [load])

  const services = data ? [['web', data.services.web], ['api', data.services.api], ['db', data.services.db]] : [['web', 'checking'], ['api', 'checking'], ['db', 'checking']]
  const overall = !data ? 'checking' : services.every(([, s]) => s === 'ok') ? 'ok' : 'down'
  const mon = data && data.monitor && data.monitor.state !== 'unknown' ? data.monitor : null
  const bars = useMemo(() => (mon && data ? dayBars(mon.incidents || [], data.at) : []), [mon, data])
  const badDays = bars.filter((b) => b.bad).length

  return (
    <div className="st-page" data-testid="status-page">
      <section className="ui-page-hero">
        <div className="ui-container">
          <p className="ui-eyebrow">{t.eyebrow}</p>
          <h1 className="ui-title">{t.title}</h1>
          <p className="ui-lead ui-lead--full">{t.lead}</p>
        </div>
      </section>
      <div className="ui-container st-layout">
        <section className={`ui-card st-overall st-overall--${overall}`} aria-labelledby="st-overall-title">
          <span className="st-overall__icon" aria-hidden="true"><Icon name={overall === 'ok' ? 'check' : overall === 'down' ? 'alert' : 'info'} size={24} /></span>
          <div className="st-overall__text">
            <h2 className="st-overall__title" id="st-overall-title" role="status" data-testid="st-overall">
              {overall === 'checking' ? t.checking : overall === 'ok' ? t.allOk : t.someDown}
            </h2>
            {data && <p className="st-note">{t.checkedAt(fmt(data.at, lang, { timeStyle: 'short' }))}</p>}
          </div>
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm st-refresh" onClick={load} disabled={busy} data-testid="st-refresh">
            <Icon name="refresh" size={16} className="ui-btn__icon" /> {t.refresh}
          </button>
        </section>

        <section className="ui-card st-card" aria-labelledby="st-services-title">
          <h2 className="st-card__title" id="st-services-title">{t.services}</h2>
          <ul className="st-services">
            {services.map(([id, s]) => (
              <li key={id} className="st-service" data-testid={`st-svc-${id}`}>
                <span>{t[id]}</span>
                <StateBadge state={s} t={t} />
              </li>
            ))}
          </ul>
        </section>

        <section className="ui-card st-card" aria-labelledby="st-history-title" data-testid="st-history">
          <h2 className="st-card__title" id="st-history-title">{t.history}</h2>
          {!data ? <p className="st-note">{t.checking}</p> : !mon ? <p className="st-note" data-testid="st-no-history">{t.noHistory}</p> : (
            <>
              {mon.uptimePct != null && <p className="st-uptime ui-num" data-testid="st-uptime">{t.uptime(fmtNum(mon.uptimePct, lang))}</p>}
              <div className="st-bars" role="img" aria-label={t.barLabel(badDays)} data-testid="st-bars">
                {bars.map((b) => (
                  <span key={b.key} className={`st-bar${b.bad ? ' is-bad' : ''}`} title={`${fmt(b.ms, lang, { day: 'numeric', month: 'short' })} — ${b.bad ? t.dayBad : t.dayOk}`} />
                ))}
              </div>
              <div className="st-bars__axis st-note" aria-hidden="true">
                <span>{bars[0] && fmt(bars[0].ms, lang, { day: 'numeric', month: 'short' })}</span>
                <span>{bars.length > 0 && fmt(bars[bars.length - 1].ms, lang, { day: 'numeric', month: 'short' })}</span>
              </div>
              {(mon.incidents || []).length === 0 ? <p className="st-note" data-testid="st-none">{t.none}</p> : (
                <>
                  <h3 className="st-sub">{t.incidents}</h3>
                  <ul className="st-incidents" data-testid="st-incidents">
                    {mon.incidents.map((x, i) => (
                      <li key={i} className="ui-num">
                        <Icon name="alert" size={14} /> {fmt(Date.parse(x.start), lang, { dateStyle: 'medium', timeStyle: 'short' })} — {x.end ? fmt(Date.parse(x.end), lang, { timeStyle: 'short' }) : t.ongoing}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
          <p className="st-note st-how"><Icon name="info" size={14} /> {t.how}</p>
        </section>
      </div>
    </div>
  )
}
