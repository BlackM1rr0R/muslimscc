// ═══════════════════════════════════════════════════════
// /my-progress — «Mənim irəliləyişim»: saytdakı öz qeydlərinizin bir səhifədə xülasəsi
//
// • Məlumat: utils/myProgress (gatherProgress) — Quran oxu mozaikası və xətm planı, namaz izləyicisinin
//   seriyası, qəza, ümmətin xətmində oxuduğunuz səhifələr, hifz, zikr. Hesaba girilibsə — şifrəli
//   sinxronizasiyanın bu cihaza gətirdikləri də (eyni açarlar). Yeni heç nə saxlanmır.
// • ŞƏXSİDİR: sıralama, müqayisə, paylaşma, «başqaları» yoxdur (riya — sahibin qaydası). noindex.
// • Hər kartdan ətraflı səhifəyə keçid; «Mənim ilim — kitab» və hesabdakı «Mənim məlumatlarım»
//   (orada hər bölmənin irəliləyişini sıfırlamaq olar) — keçidlər.
// • Hamısı mount-dan sonra oxunur (prerender = yer tutucu; ilk klient render onunla eyni).
// • «Oxuduqca toxunan xalça» (#carpet, components/quran/QuranCarpet) — Quran oxu qeydindən (quran_life_v1),
//   tənbəl yüklənir və ekrana yaxınlaşanda qurulur; /quran-dakı mozaikadan keçid bura gəlir.
// tests/e2e/round44-c.spec.js · tests/e2e/quran-carpet.spec.js
// ═══════════════════════════════════════════════════════
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import DeferRender from '../components/DeferRender'
import { isPlainClick } from '../components/PageLink'
import { navGroupLabel, navGroupOf, navLabel } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { pickUi } from '../utils/uiText'
import { EVENT as PROFILE_EVENT } from '../utils/profileCore'
import { gatherProgress, anyProgress, MUSHAF_PAGES } from '../utils/myProgress'
import '../styles/MyProgress.css'

const QuranCarpet = lazy(() => import('../components/quran/QuranCarpet'))

const T = {
  az: {
    title: 'Mənim irəliləyişim', lead: 'Saytdakı öz qeydləriniz bir yerdə: Quran, namaz, qəza, xətm, hifz və zikr.',
    private: 'Yalnız siz görürsünüz. Heç kimlə müqayisə və sıralama yoxdur — məlumat bu cihazdadır (sinxronizasiya açıqdırsa, şifrəli surəti də).',
    loading: 'Yüklənir…', empty: 'Hələ qeyd yoxdur', start: 'Başla', open: 'Ətraflı', none: 'Hələ heç bir bölmədə qeydiniz yoxdur — aşağıdakı bölmələrdən istənilənini açıb başlaya bilərsiniz.',
    m: {
      ayahs: 'Oxunan fərqli ayələr', khatms: 'Tamamlanan xətmlər', plan: 'Xətm planı (səhifə)', certs: 'Xətm şəhadətnamələri',
      streak: 'İndiki seriya (gün)', best: 'Ən uzun seriya (gün)', pct30: 'Son 30 gündə qılınan namazlar',
      qDone: 'Qılınan qəza namazları', qOwed: 'Qalan qəza namazları', fasts: 'Qəza orucları',
      pages: 'Oxuduğunuz səhifələr', rounds: 'İştirak etdiyiniz xətmlər',
      memorized: 'Əzbər surələr', learning: 'Davam edən surələr', cards: 'Təkrar kartları',
      total: 'Ümumi zikr sayı',
    },
    more: 'Daha çox', yearbook: 'İlin qeydlərindən çap üçün şəxsi kitab.', data: 'Mənim məlumatlarım', dataText: 'Nə harada saxlanır; istənilən bölmənin irəliləyişini sıfırlamaq.',
  },
  en: {
    title: 'My progress', lead: 'Your own records on the site in one place: Quran, prayer, qada, khatm, hifz and dhikr.',
    private: 'Only you can see this. There are no comparisons or rankings — the data is on this device (and its encrypted copy, if sync is on).',
    loading: 'Loading…', empty: 'Nothing recorded yet', start: 'Start', open: 'Details', none: 'You have no records in any section yet — open any of the sections below to begin.',
    m: {
      ayahs: 'Distinct ayahs read', khatms: 'Completed khatms', plan: 'Khatm plan (pages)', certs: 'Khatm certificates',
      streak: 'Current streak (days)', best: 'Longest streak (days)', pct30: 'Prayers offered in the last 30 days',
      qDone: 'Qada prayers made up', qOwed: 'Qada prayers remaining', fasts: 'Missed fasts',
      pages: 'Pages you read', rounds: 'Khatms you joined',
      memorized: 'Memorised surahs', learning: 'Surahs in progress', cards: 'Review cards',
      total: 'Total dhikr count',
    },
    more: 'More', yearbook: 'A printable personal book from the year’s records.', data: 'My data', dataText: 'What is stored where; reset the progress of any section.',
  },
  ru: {
    title: 'Мой прогресс', lead: 'Ваши записи на сайте в одном месте: Коран, намаз, каза, хатм, хифз и зикр.',
    private: 'Это видите только вы. Никаких сравнений и рейтингов — данные на этом устройстве (и их зашифрованная копия, если включена синхронизация).',
    loading: 'Загрузка…', empty: 'Пока нет записей', start: 'Начать', open: 'Подробнее', none: 'Пока ни в одном разделе нет записей — откройте любой раздел ниже, чтобы начать.',
    m: {
      ayahs: 'Прочитано разных аятов', khatms: 'Завершённые хатмы', plan: 'План хатма (страницы)', certs: 'Сертификаты хатма',
      streak: 'Текущая серия (дней)', best: 'Самая длинная серия (дней)', pct30: 'Совершённые намазы за 30 дней',
      qDone: 'Восполненные намазы', qOwed: 'Осталось восполнить', fasts: 'Пропущенные посты',
      pages: 'Прочитанные вами страницы', rounds: 'Хатмы, в которых вы участвовали',
      memorized: 'Выученные суры', learning: 'Суры в процессе', cards: 'Карточки повторения',
      total: 'Всего зикров',
    },
    more: 'Ещё', yearbook: 'Личная книга для печати из записей за год.', data: 'Мои данные', dataText: 'Что и где хранится; сброс прогресса любого раздела.',
  },
  ar: {
    title: 'تقدّمي', lead: 'سجلاتك في الموقع في مكان واحد: القرآن، والصلاة، والقضاء، والختمة، والحفظ، والذكر.',
    private: 'لا يراه غيرك. لا مقارنات ولا ترتيب — البيانات على هذا الجهاز (ونسختها المشفّرة إن كانت المزامنة مفعّلة).',
    loading: 'جارٍ التحميل…', empty: 'لا توجد سجلات بعد', start: 'ابدأ', open: 'التفاصيل', none: 'لا توجد لديك سجلات في أي قسم بعد — افتح أيّ قسم أدناه لتبدأ.',
    m: {
      ayahs: 'آيات مختلفة مقروءة', khatms: 'ختمات مكتملة', plan: 'خطة الختم (صفحات)', certs: 'شهادات الختم',
      streak: 'السلسلة الحالية (أيام)', best: 'أطول سلسلة (أيام)', pct30: 'الصلوات المؤدّاة في آخر 30 يومًا',
      qDone: 'صلوات قضيتها', qOwed: 'صلوات متبقية للقضاء', fasts: 'أيام صيام فائتة',
      pages: 'صفحات قرأتها', rounds: 'ختمات شاركت فيها',
      memorized: 'سور محفوظة', learning: 'سور قيد الحفظ', cards: 'بطاقات المراجعة',
      total: 'مجموع الذكر',
    },
    more: 'المزيد', yearbook: 'كتاب شخصي للطباعة من سجلات العام.', data: 'بياناتي', dataText: 'ما الذي يُحفظ وأين؛ وإعادة ضبط تقدّم أي قسم.',
  },
  tr: {
    title: 'İlerlemem', lead: 'Sitedeki kendi kayıtlarınız tek yerde: Kur’an, namaz, kaza, hatim, hıfz ve zikir.',
    private: 'Bunu yalnızca siz görürsünüz. Karşılaştırma ve sıralama yok — veriler bu cihazda (eşitleme açıksa şifreli kopyası da).',
    loading: 'Yükleniyor…', empty: 'Henüz kayıt yok', start: 'Başla', open: 'Ayrıntılar', none: 'Henüz hiçbir bölümde kaydınız yok — başlamak için aşağıdaki bölümlerden birini açın.',
    m: {
      ayahs: 'Okunan farklı ayetler', khatms: 'Tamamlanan hatimler', plan: 'Hatim planı (sayfa)', certs: 'Hatim belgeleri',
      streak: 'Mevcut seri (gün)', best: 'En uzun seri (gün)', pct30: 'Son 30 günde kılınan namazlar',
      qDone: 'Kılınan kaza namazları', qOwed: 'Kalan kaza namazları', fasts: 'Kaza oruçları',
      pages: 'Okuduğunuz sayfalar', rounds: 'Katıldığınız hatimler',
      memorized: 'Ezber sureler', learning: 'Devam eden sureler', cards: 'Tekrar kartları',
      total: 'Toplam zikir',
    },
    more: 'Daha fazla', yearbook: 'Yılın kayıtlarından basılabilir kişisel kitap.', data: 'Verilerim', dataText: 'Ne nerede saklanıyor; herhangi bir bölümün ilerlemesini sıfırlamak.',
  },
}

const ICON = { quran: 'quran', prayer: 'tracker', qada: 'qada', khatm: 'khatm', hifz: 'hifz', dhikr: 'dhikr' }

/** Bölmənin göstəriciləri: [[etiket, dəyər]] — yalnız mənalı olanlar */
function rows(x, m) {
  switch (x.id) {
    case 'quran': return [
      [m.ayahs, `${x.ayahs} / ${x.ayahsTotal}`],
      x.khatms > 0 && [m.khatms, String(x.khatms)],
      x.plan && [m.plan, `${x.planPages} / ${MUSHAF_PAGES}`],
      x.certs > 0 && [m.certs, String(x.certs)],
    ]
    case 'prayer': return [[m.streak, String(x.streak)], [m.best, String(x.best)], [m.pct30, `${x.pct30}%`]]
    case 'qada': return [
      [m.qDone, String(x.done)], [m.qOwed, String(x.owed)],
      x.fastsOwed + x.fastsDone > 0 && [m.fasts, `${x.fastsDone} / ${x.fastsOwed + x.fastsDone}`],
    ]
    case 'khatm': return [[m.pages, String(x.pages)], [m.rounds, String(x.rounds)]]
    case 'hifz': return [[m.memorized, `${x.memorized} / 114`], x.learning > 0 && [m.learning, String(x.learning)], x.cards > 0 && [m.cards, String(x.cards)]]
    case 'dhikr': return [[m.total, String(x.total)]]
    default: return []
  }
}

export default function MyProgressPage({ setPage }) {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(T, lang, 'en')
  const [list, setList] = useState(null)   // null — hələ oxunmayıb (prerender və ilk render)
  const carpetRef = useRef(null)
  const loaded = list !== null

  useEffect(() => {
    const load = () => { try { setList(gatherProgress()) } catch { setList([]) } }
    load()
    const onStorage = () => load()
    window.addEventListener(PROFILE_EVENT, load)
    window.addEventListener('storage', onStorage)
    window.addEventListener('mcc-acctsync', load)
    return () => { window.removeEventListener(PROFILE_EVENT, load); window.removeEventListener('storage', onStorage); window.removeEventListener('mcc-acctsync', load) }
  }, [])

  // /my-progress#carpet (Quran səhifəsindən keçid): bölmə mount-dan sonra yaranır — ona özümüz sürüşürük
  useEffect(() => {
    if (!loaded || typeof window === 'undefined' || window.location.hash !== '#carpet') return undefined
    const id = requestAnimationFrame(() => carpetRef.current?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(id)
  }, [loaded])

  const go = (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
  const link = (key, label, extra = '') => {
    const href = `${pathFor(key, lang)}${extra}`
    return <a className="ui-link mp-link" href={href} onClick={go(href)}>{label} <Icon name="arrow" size={13} className="ui-flip-rtl" /></a>
  }

  return (
    <div className="mp-page">
      <header className="ui-page-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('myprogress'), lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight">
        <div className="ui-container mp-wrap">
          <p className="ui-card mp-private" data-testid="mp-private"><Icon name="lock" size={18} /> <span>{t.private}</span></p>

          {!list ? (
            <p className="mp-loading" role="status">{t.loading}</p>
          ) : (
            <>
              {!anyProgress(list) && <p className="mp-none" data-testid="mp-none">{t.none}</p>}
              <ul className="mp-grid" data-testid="mp-grid">
                {list.map((x) => (
                  <li key={x.id} className={`ui-card mp-card${x.has ? '' : ' is-empty'}`} data-testid={`mp-${x.id}`} data-has={x.has ? '1' : '0'}>
                    <h2 className="mp-card__h"><Icon name={ICON[x.id]} size={20} /> {navLabel(x.page, lang)}</h2>
                    {x.has ? (
                      <dl className="mp-kv">
                        {rows(x, t.m).filter(Boolean).map(([k, v]) => (
                          <div key={k}><dt>{k}</dt><dd className="ui-num" dir="ltr">{v}</dd></div>
                        ))}
                      </dl>
                    ) : <p className="mp-empty">{t.empty}</p>}
                    {link(x.page, x.has ? t.open : t.start)}
                  </li>
                ))}
              </ul>
              <div id="carpet" ref={carpetRef} className="mp-carpet" data-testid="mp-carpet">
                <DeferRender height="1100px" idle={false} rootMargin="400px 0px">
                  <Suspense fallback={<div className="ui-card" style={{ minHeight: 1100 }} />}>
                    <QuranCarpet lang={lang} quranHref={pathFor('quran', lang)} onOpenQuran={() => navigate(pathFor('quran', lang))} />
                  </Suspense>
                </DeferRender>
              </div>
            </>
          )}

          <h2 className="ui-title ui-title--sm mp-more-h">{t.more}</h2>
          <ul className="mp-more">
            <li className="ui-card mp-card">
              <h3 className="mp-card__h"><Icon name="yearbook" size={20} /> {navLabel('yearbook', lang)}</h3>
              <p className="mp-empty">{t.yearbook}</p>
              {link('yearbook', t.open)}
            </li>
            <li className="ui-card mp-card">
              <h3 className="mp-card__h"><Icon name="download" size={20} /> {t.data}</h3>
              <p className="mp-empty">{t.dataText}</p>
              {link('account', t.open, '#acc-mydata')}
            </li>
          </ul>
        </div>
      </section>
    </div>
  )
}
