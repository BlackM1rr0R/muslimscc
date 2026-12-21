// ═══════════════════════════════════════════════════════
// Admin → Sayt statistikası → "Səhifələrin istifadəsi" (2026-12-21)
// Mənbə: GET /api/admin/analytics/pages?days=90 (server/analytics.js → pagesUsage) + saytın bütün marşrutları.
// Az baxılan, heç açılmayan, azalan səhifələr; yeni səhifələr ayrıca (utils/pageUsage.js). Yalnız cəmlər.
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { apiFetch } from '../../api/http'
import { AdminEmpty, AdminAlert, SectionTitle } from './AdminUi'
import { pickUi } from '../../utils/uiText'
import { PAGES, pathFor } from '../../seo/routes'
import { navLabel } from '../../data/navigation'
import { PAGE_DATES } from '../../data/pageDates'
import { loadSeoMeta } from '../../seo/metaStore'
import { buildUsage, usageRows, USAGE_VIEWS, NEW_DAYS } from '../../utils/pageUsage'

const LABELS = {
  az: {
    title: 'Səhifələrin istifadəsi',
    sub: 'Son 90 gün, dünənə qədər. Saytın bütün səhifələri, o cümlədən heç açılmayanlar.',
    view: 'Siyahı', least: 'Az baxılan', never: 'Heç açılmayan', falling: 'Azalan', most: 'Çox baxılan', new: 'Yeni',
    page: 'Səhifə', views: 'Baxış', perDay: 'Gündə orta', change: 'Dəyişmə', entry: 'Giriş payı', last: 'Son baxış', since: 'Yaranıb',
    hidden: 'axtarışa bağlı', loading: 'Yüklənir...', error: 'Səhifələrin istifadəsi yüklənmədi', none: 'Bu siyahıda səhifə yoxdur.', all: 'Hamısını göstər',
    few: (n) => `Hələ cəmi ${n} günlük məlumat var. Ən azı 28 gün yığılana qədər nəticə çıxarmayın.`,
    how: 'Bu cədvəli necə oxumalı',
    tips: [
      'Dəyişmə: son 28 günün gündəlik ortası ondan əvvəlki 28 günlə müqayisə olunur. Baxış azdırsa, dəyişmə göstərilmir.',
      'Giriş payı: səhifəni açanların neçə faizi saytda gününə məhz bu səhifədən başlayıb. Pay yüksəkdirsə, insanlar oraya axtarışdan və ya linkdən gəlir; aşağıdırsa, saytın içindən keçir.',
      `Yaşı ${NEW_DAYS} gündən az olan səhifələr yalnız "Yeni" siyahısındadır: onları qiymətləndirmək hələ tezdir.`,
      'Az baxış o demək deyil ki, səhifə lazımsızdır. Ramazan, həcc və cənazə səhifələri mövsümi və ya nadir ehtiyac üçündür. Əvvəl menyuda və axtarışda asan tapılıb-tapılmadığını yoxlayın, sonra birləşdirmək barədə düşünün.',
      'Başqa saytlara yerləşdirilən bloklar və izləməni söndürən ziyarətçilər sayılmır, ona görə real istifadə göstəriləndən çoxdur.',
    ],
  },
  en: {
    title: 'Page usage',
    sub: 'Last 90 days, up to yesterday. Every page of the site, including those never opened.',
    view: 'List', least: 'Least visited', never: 'Never visited', falling: 'Falling', most: 'Most visited', new: 'New',
    page: 'Page', views: 'Views', perDay: 'Daily average', change: 'Change', entry: 'Entry share', last: 'Last view', since: 'Created',
    hidden: 'hidden from search', loading: 'Loading...', error: 'Could not load page usage', none: 'No pages in this list.', all: 'Show all',
    few: (n) => `Days of data so far: ${n}. Do not draw conclusions before at least 28 days have been collected.`,
    how: 'How to read this table',
    tips: [
      'Change: the daily average of the last 28 days compared with the 28 days before. A dash means there are too few views to compare.',
      'Entry share: of the people who opened this page, how many started their day on the site with it. A high share means they come from search or a link; a low share means they arrive from inside the site.',
      `Pages younger than ${NEW_DAYS} days appear only in the “New” list: it is too early to judge them.`,
      'Few views do not mean a page is not needed. Ramadan, Hajj and funeral pages serve a season or a rare need. First check whether the page is easy to find in the menu and in search, and only then think about merging it.',
      'Widgets embedded in other sites and visitors who turned tracking off are not counted, so real usage is higher than shown.',
    ],
  },
  ru: {
    title: 'Использование страниц',
    sub: 'Последние 90 дней, по вчерашний день. Все страницы сайта, включая те, что ни разу не открывали.',
    view: 'Список', least: 'Мало просмотров', never: 'Ни разу не открыты', falling: 'Снижаются', most: 'Много просмотров', new: 'Новые',
    page: 'Страница', views: 'Просмотры', perDay: 'В среднем за день', change: 'Изменение', entry: 'Доля входов', last: 'Последний просмотр', since: 'Создана',
    hidden: 'скрыта от поиска', loading: 'Загрузка...', error: 'Не удалось загрузить данные о страницах', none: 'В этом списке нет страниц.', all: 'Показать все',
    few: (n) => `Дней с данными пока: ${n}. Не делайте выводов, пока не наберётся хотя бы 28 дней.`,
    how: 'Как читать эту таблицу',
    tips: [
      'Изменение: среднее за день за последние 28 дней по сравнению с предыдущими 28 днями. Прочерк означает, что просмотров слишком мало для сравнения.',
      'Доля входов: какая часть открывших страницу начала с неё свой день на сайте. Высокая доля означает, что люди приходят из поиска или по ссылке, низкая — что они переходят с других страниц сайта.',
      `Страницы моложе ${NEW_DAYS} дней показаны только в списке «Новые»: оценивать их ещё рано.`,
      'Мало просмотров не значит, что страница не нужна. Страницы о Рамадане, хадже и похоронах нужны в сезон или в редких случаях. Сначала проверьте, легко ли найти страницу в меню и в поиске, и только потом думайте об объединении.',
      'Блоки на других сайтах и посетители, отключившие отслеживание, не учитываются, поэтому реальное использование выше.',
    ],
  },
  ar: {
    title: 'استخدام الصفحات',
    sub: 'آخر 90 يومًا حتى الأمس. جميع صفحات الموقع، بما فيها التي لم تُفتح قط.',
    view: 'القائمة', least: 'الأقل زيارة', never: 'لم تُفتح قط', falling: 'في تراجع', most: 'الأكثر زيارة', new: 'جديدة',
    page: 'الصفحة', views: 'المشاهدات', perDay: 'المتوسط اليومي', change: 'التغيّر', entry: 'نسبة الدخول', last: 'آخر مشاهدة', since: 'أُنشئت',
    hidden: 'مخفية عن البحث', loading: 'جارٍ التحميل...', error: 'تعذّر تحميل بيانات الصفحات', none: 'لا توجد صفحات في هذه القائمة.', all: 'عرض الكل',
    few: (n) => `عدد الأيام المسجّلة حتى الآن: ${n}. لا تستخلص نتائج قبل جمع بيانات 28 يومًا على الأقل.`,
    how: 'كيف تقرأ هذا الجدول',
    tips: [
      'التغيّر: مقارنة المتوسط اليومي لآخر 28 يومًا بالأيام الـ28 التي قبلها. الشرطة تعني أن المشاهدات أقل من أن تُقارن.',
      'نسبة الدخول: كم من الذين فتحوا الصفحة بدؤوا بها يومهم في الموقع. النسبة العالية تعني أنهم يأتون من البحث أو من رابط، والمنخفضة تعني أنهم ينتقلون إليها من داخل الموقع.',
      `الصفحات التي لم يمضِ عليها ${NEW_DAYS} يومًا تظهر في قائمة «جديدة» فقط، فالحكم عليها ما زال مبكرًا.`,
      'قلة المشاهدات لا تعني أن الصفحة غير لازمة. فصفحات رمضان والحج والجنائز تخدم موسمًا أو حاجة نادرة. تحقّق أولًا من سهولة العثور عليها في القائمة والبحث، ثم فكّر في الدمج.',
      'لا تُحتسب الأدوات المضمّنة في مواقع أخرى ولا الزوار الذين أوقفوا التتبع، لذا فالاستخدام الفعلي أعلى مما يظهر.',
    ],
  },
  tr: {
    title: 'Sayfaların kullanımı',
    sub: 'Düne kadar son 90 gün. Hiç açılmayanlar dahil sitenin bütün sayfaları.',
    view: 'Liste', least: 'Az görüntülenen', never: 'Hiç açılmayan', falling: 'Azalan', most: 'Çok görüntülenen', new: 'Yeni',
    page: 'Sayfa', views: 'Görüntüleme', perDay: 'Günlük ortalama', change: 'Değişim', entry: 'Giriş payı', last: 'Son görüntüleme', since: 'Oluşturulma',
    hidden: 'aramaya kapalı', loading: 'Yükleniyor...', error: 'Sayfa kullanımı yüklenemedi', none: 'Bu listede sayfa yok.', all: 'Tümünü göster',
    few: (n) => `Henüz yalnızca ${n} günlük veri var. En az 28 gün toplanmadan sonuç çıkarmayın.`,
    how: 'Bu tablo nasıl okunur',
    tips: [
      'Değişim: son 28 günün günlük ortalaması, önceki 28 günle karşılaştırılır. Çizgi, karşılaştırmak için görüntülemenin çok az olduğunu gösterir.',
      'Giriş payı: sayfayı açanların ne kadarı sitedeki gününe bu sayfayla başladı. Yüksek pay, insanların aramadan veya bir bağlantıdan geldiğini; düşük pay, site içinden geçtiğini gösterir.',
      `${NEW_DAYS} günden yeni sayfalar yalnızca “Yeni” listesindedir: onları değerlendirmek için henüz erken.`,
      'Az görüntüleme, sayfanın gereksiz olduğu anlamına gelmez. Ramazan, hac ve cenaze sayfaları bir mevsime veya ender bir ihtiyaca yöneliktir. Önce menüde ve aramada kolay bulunup bulunmadığına bakın, birleştirmeyi sonra düşünün.',
      'Başka sitelere yerleştirilen araçlar ve izlemeyi kapatan ziyaretçiler sayılmaz; gerçek kullanım görünenden fazladır.',
    ],
  },
}
const LOCALES = { az: 'az-Latn-AZ', en: 'en-GB', ru: 'ru-RU', ar: 'ar-u-nu-latn', tr: 'tr-TR' }
const FIRST = 25

export default function PageUsagePanel() {
  const { lang } = useLang()
  const l = pickUi(LABELS, lang)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [view, setView] = useState('least')
  const [all, setAll] = useState(false)
  const [meta, setMeta] = useState(null)

  useEffect(() => {
    let alive = true
    apiFetch('/api/admin/analytics/pages?days=90', { admin: true }).then(
      (r) => { if (alive) { setData(r); setError('') } },
      (e) => { if (alive) setError(`${l.error}${e && e.status ? ` (${e.status})` : ''}`) },
    )
    return () => { alive = false }
  }, [l.error])
  // Menyuda olmayan səhifələrin (hesab, hüquqi sənədlər …) adı SEO cədvəlindəndir
  useEffect(() => {
    let alive = true
    loadSeoMeta(lang).then((m) => { if (alive) setMeta(m) }, () => {})
    return () => { alive = false }
  }, [lang])

  const loc = LOCALES[lang] || 'en-GB'
  const nf = useMemo(() => new Intl.NumberFormat(loc), [loc])
  const nf1 = useMemo(() => new Intl.NumberFormat(loc, { maximumFractionDigits: 1 }), [loc])
  const pf = useMemo(() => new Intl.NumberFormat(loc, { style: 'percent', maximumFractionDigits: 0 }), [loc])
  const pfSign = useMemo(() => new Intl.NumberFormat(loc, { style: 'percent', maximumFractionDigits: 0, signDisplay: 'exceptZero' }), [loc])

  const usage = useMemo(() => (data ? buildUsage(data, PAGES, PAGE_DATES) : null), [data])
  const lists = useMemo(() => (usage ? Object.fromEntries(USAGE_VIEWS.map((v) => [v, usageRows(usage.rows, v)])) : null), [usage])
  const rows = lists ? lists[view] : []
  const shown = all ? rows : rows.slice(0, FIRST)
  const nameOf = (k) => navLabel(k, lang) || (meta && meta.META[k] ? meta.shortName(k, lang) : '') || k
  const avg = (v) => (v > 0 && v < 0.05 ? `< ${nf1.format(0.1)}` : nf1.format(v))

  return (
    <section className="admin-section an-card wv-root" aria-labelledby="pu-title" aria-busy={(!data && !error) || undefined} data-testid="page-usage-panel">
      <SectionTitle icon="list"><span id="pu-title">{l.title}</span></SectionTitle>
      <p className="an-muted wv-sub">{l.sub}</p>
      {error && <AdminAlert tone="bad">{error}</AdminAlert>}
      {!data && !error && <AdminEmpty icon="list" busy>{l.loading}</AdminEmpty>}
      {usage && !usage.enough && <AdminAlert tone="warn">{l.few(usage.days)}</AdminAlert>}
      {usage && (
        <>
          <div className="an-filters" role="group" aria-label={l.view}>
            {USAGE_VIEWS.map((v) => (
              <button key={v} type="button" className="ui-chip" aria-pressed={view === v} data-view={v} onClick={() => { setView(v); setAll(false) }}>
                {l[v]} <span className="pu-n">{nf.format(lists[v].length)}</span>
              </button>
            ))}
          </div>
          {!rows.length ? <p className="an-muted">{l.none}</p> : (
            <div className="an-table-scroll pu-scroll" role="region" aria-label={`${l.title} — ${l[view]}`} tabIndex={0}>
              <table className="an-table pu-table">
                <caption className="ui-sr-only">{l.title} — {l[view]}</caption>
                <thead>
                  <tr>
                    <th scope="col">{l.page}</th><th scope="col">{l.views}</th><th scope="col">{l.perDay}</th>
                    <th scope="col">{l.change}</th><th scope="col">{l.entry}</th><th scope="col">{l.last}</th><th scope="col">{l.since}</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.key} data-key={r.key}>
                      <th scope="row">
                        <a className="pu-name" href={pathFor(r.key, lang)} target="_blank" rel="noopener noreferrer">{nameOf(r.key)}</a>
                        <span className="pu-path"><bdi dir="ltr">{r.path}</bdi>{r.noindex && <> · {l.hidden}</>}</span>
                      </th>
                      <td>{nf.format(r.views)}</td>
                      <td>{avg(r.perDay)}</td>
                      <td className={r.status === 'falling' ? 'wv-cell wv-cell--poor' : undefined}><bdi>{r.change === null ? '—' : pfSign.format(r.change)}</bdi></td>
                      <td><bdi>{r.entryShare === null ? '—' : pf.format(r.entryShare)}</bdi></td>
                      <td><bdi dir="ltr">{r.last || '—'}</bdi></td>
                      <td><bdi dir="ltr">{r.since || '—'}</bdi></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {rows.length > shown.length && (
            <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm pu-all" onClick={() => setAll(true)}>{l.all} ({nf.format(rows.length)})</button>
          )}
          <details className="an-table-wrap">
            <summary>{l.how}</summary>
            <ul className="pu-tips">{l.tips.map((s) => <li key={s}>{s}</li>)}</ul>
          </details>
        </>
      )}
    </section>
  )
}
