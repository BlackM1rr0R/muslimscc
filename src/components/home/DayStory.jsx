// ═══════════════════════════════════════════════════════
// DayStory (v6) — ana səhifə: "Muslims.cc ilə bir gün" — tam ekran sürüşmə hekayəsi
//
//   <DayStory lang="az" onNavigate={goTo} />
//
// • Ekranı tutan yapışqan (sticky) "səma" səhnəsi: sürüşdükcə Sübhdən İşaya rəng dəyişir, günəş
//   qövs boyu keçir, axırda ay və ulduzlar çıxır (PrayerSky / livingSky rəng ailəsi). Səhnənin
//   üstündən 5 kart keçir — hər birində həmin namazın istifadəçinin şəhəri üçün bugünkü vaxtı
//   (usePrayerTimes — ana səhifənin namaz kartı ilə ortaq keş, ikinci sorğu yoxdur) və bölməyə keçid.
// • İki rejim:
//     1) animation-timeline dəstəklənirsə — səma qatları, günəş, ay, ulduzlar SÜRÜŞMƏYƏ bağlı CSS
//        animasiyasıdır (view-timeline, kompozitorda: yalnız opacity/rotate); JS hər kadrda işləmir.
//     2) Dəstək yoxdursa və ya azaldılmış hərəkətdə — IntersectionObserver aktiv addımı tapır
//        (data-step), qatlar sinif ilə keçir (azaldılmış hərəkətdə keçidsiz).
//   Aktiv addım (data-step, kartın vurğusu) hər iki rejimdə IO ilə tapılır.
// • LCP-yə təsiri yoxdur: bölmə ekranın altındadır, HomePage-də DeferRender + lazy chunk.
// • Vaxtlar və şəhər yalnız mount-dan sonra göstərilir (ilk render = prerender, yaddaş oxunmur).
// • Mətnlər — sadə UI cümlələri (dini hökm/sitat yoxdur).
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import usePrayerTimes from '../../hooks/usePrayerTimes'
import { pickUi } from '../../utils/uiText'
import { pathFor } from '../../seo/routes'
import '../../styles/DayStory.css'

const T = {
  az: { ey: 'Bir gün', title: 'Muslims.cc ilə bir gün', lead: 'Sübhdən İşaya — gün boyu hər vaxtın öz bölməsi.', go: 'Aç',
    times: (c) => `${c} üçün bugünkü vaxtlar`, timesNoCity: 'Bugünkü vaxtlar', change: 'Şəhəri dəyiş', next: 'Növbəti namaz', adhan: 'Azan' },
  en: { ey: 'One day', title: 'A day with Muslims.cc', lead: 'From Fajr to Isha — a section for every part of the day.', go: 'Open',
    times: (c) => `Today’s times for ${c}`, timesNoCity: 'Today’s times', change: 'Change city', next: 'Next prayer', adhan: 'Adhan' },
  ru: { ey: 'Один день', title: 'Один день с Muslims.cc', lead: 'От Фаджра до Иши — свой раздел для каждой части дня.', go: 'Открыть',
    times: (c) => `Время на сегодня: ${c}`, timesNoCity: 'Время на сегодня', change: 'Сменить город', next: 'Следующий намаз', adhan: 'Азан' },
  ar: { ey: 'يوم واحد', title: 'يوم مع Muslims.cc', lead: 'من الفجر إلى العشاء — لكل وقت من اليوم قسمه.', go: 'افتح',
    times: (c) => `مواقيت اليوم في ${c}`, timesNoCity: 'مواقيت اليوم', change: 'غيّر المدينة', next: 'الصلاة التالية', adhan: 'الأذان' },
  tr: { ey: 'Bir gün', title: 'Muslims.cc ile bir gün', lead: 'Sabahtan yatsıya — günün her vakti için bir bölüm.', go: 'Aç',
    times: (c) => `${c} için bugünkü vakitler`, timesNoCity: 'Bugünkü vakitler', change: 'Şehri değiştir', next: 'Sıradaki namaz', adhan: 'Ezan' },
}
const STEPS = [
  { key: 'fajr', page: 'dhikr', icon: 'dhikr',
    name: { az: 'Sübh', en: 'Fajr', ru: 'Фаджр', ar: 'الفجر', tr: 'Sabah' },
    text: { az: 'Gün sübh namazı ilə açılır — ardınca səhər zikrləri, sayğacla.', en: 'The day opens with Fajr — then the morning adhkar, with a counter.', ru: 'День начинается с Фаджра — затем утренние азкары со счётчиком.', ar: 'يبدأ اليوم بصلاة الفجر — ثم أذكار الصباح مع العدّاد.', tr: 'Gün sabah namazıyla açılır — ardından sayaçla sabah zikirleri.' },
    cta: { az: 'Zikrlər', en: 'Dhikr', ru: 'Зикр', ar: 'الذكر', tr: 'Zikir' } },
  { key: 'dhuhr', page: 'hadith', icon: 'hadith',
    name: { az: 'Zöhr', en: 'Dhuhr', ru: 'Зухр', ar: 'الظهر', tr: 'Öğle' },
    text: { az: 'Günorta fasiləsində bir hədis — mənbəyi və dərəcəsi ilə.', en: 'A hadith in the midday break — with its source and grade.', ru: 'Хадис в обеденный перерыв — с источником и степенью достоверности.', ar: 'حديث في استراحة الظهيرة — مع مصدره ودرجته.', tr: 'Öğle arasında bir hadis — kaynağı ve derecesiyle.' },
    cta: { az: 'Hədislər', en: 'Hadith', ru: 'Хадисы', ar: 'الأحاديث', tr: 'Hadisler' } },
  { key: 'asr', page: 'quran', icon: 'quran',
    name: { az: 'Əsr', en: 'Asr', ru: 'Аср', ar: 'العصر', tr: 'İkindi' },
    text: { az: 'Axşamüstü bir neçə ayə — tərcümə, qiraət və xətm planı.', en: 'A few ayahs in the afternoon — translation, recitation and a khatm plan.', ru: 'Несколько аятов после полудня — перевод, чтение и план хатма.', ar: 'آيات في العصر — ترجمة وتلاوة وخطة ختم.', tr: 'İkindide birkaç ayet — meal, kıraat ve hatim planı.' },
    cta: { az: 'Quran', en: 'Quran', ru: 'Коран', ar: 'القرآن', tr: 'Kur’an' } },
  { key: 'maghrib', page: 'duas', icon: 'duas',
    name: { az: 'Məğrib', en: 'Maghrib', ru: 'Магриб', ar: 'المغرب', tr: 'Akşam' },
    text: { az: 'Gün batır — axşam zikrləri və gündəlik dualar.', en: 'The sun sets — evening adhkar and everyday duas.', ru: 'Солнце садится — вечерние азкары и дуа на каждый день.', ar: 'تغرب الشمس — أذكار المساء وأدعية اليوم.', tr: 'Güneş batar — akşam zikirleri ve günlük dualar.' },
    cta: { az: 'Dualar', en: 'Duas', ru: 'Дуа', ar: 'الأدعية', tr: 'Dualar' } },
  { key: 'isha', page: 'muhasabah', icon: 'muhasabah',
    name: { az: 'İşa', en: 'Isha', ru: 'Иша', ar: 'العشاء', tr: 'Yatsı' },
    text: { az: 'Gecə — günün qısa hesabı (mühasəbə) və yuxudan əvvəlki dualar.', en: 'Night — a short review of the day (muhasabah) and the duas before sleep.', ru: 'Ночь — короткий итог дня (мухасаба) и дуа перед сном.', ar: 'الليل — محاسبة قصيرة لليوم وأدعية النوم.', tr: 'Gece — günün kısa muhasebesi ve uyku öncesi dualar.' },
    cta: { az: 'Mühasəbə', en: 'Muhasabah', ru: 'Мухасаба', ar: 'المحاسبة', tr: 'Muhasebe' } },
]
export const DAY_STEPS = STEPS.map(s => s.key)

// Günəşin qövsdəki bucağı (IO rejimi): Sübh üfüqdə solda, Zöhr zenitdə, Məğrib üfüqdə sağda; İşada ay çıxır
export const ORB_DEG = [-78, 0, 42, 80, 110]

/** usePrayerTimes-in prayers siyahısından addımların vaxtı: { fajr: '05:41', … } (saf — test olunur) */
export function stepTimes(prayers) {
  const out = {}
  for (const p of prayers || []) if (DAY_STEPS.includes(p.key) && /^\d{1,2}:\d{2}$/.test(p.adhan || '')) out[p.key] = p.adhan
  return out
}

export default function DayStory({ lang = 'az', onNavigate }) {
  const t = pickUi(T, lang)
  const [act, setAct] = useState(0)
  const [ready, setReady] = useState(false)
  const listRef = useRef(null)
  const { prayers, next, location } = usePrayerTimes()
  useEffect(() => { setReady(true) }, [])
  useEffect(() => {
    const items = listRef.current?.querySelectorAll('[data-ds]')
    if (!items?.length || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver((ens) => {
      for (const en of ens) if (en.isIntersecting) setAct(Number(en.target.dataset.ds))
    }, { rootMargin: '-45% 0px -45% 0px' })
    items.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])
  const L = (o) => pickUi(o, lang)
  const times = ready ? stepTimes(prayers) : {}
  const city = ready ? (location?.city?.[lang] || location?.city?.en || '') : ''
  const nextKey = ready ? next?.key : null
  const go = (page) => (e) => {
    if (onNavigate && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); onNavigate(page) }
  }
  return (
    <section className="ui-section ds" aria-labelledby="ds-ttl" data-step={act}>
      <div className="ui-container">
        <div className="ui-section-head">
          <span className="ui-eyebrow">{t.ey}</span>
          <h2 id="ds-ttl" className="ui-title">{t.title}</h2>
          <p className="ui-lead">{t.lead}</p>
          <p className="ds__city">
            <Icon name="pin" size={16} />
            <span data-testid="ds-city">{city ? t.times(city) : t.timesNoCity}</span>
            <a className="ds__change" href={pathFor('prayer', lang)} onClick={go('prayer')}>{t.change}</a>
          </p>
        </div>
      </div>
      <div className="ds__track">
        <div className="ds__stage" aria-hidden="true">
          <div className="ds__sky">
            {STEPS.map((_, i) => <i key={i} className={`ds__layer ds__layer--${i}${i <= act ? ' is-on' : ''}`} />)}
            <span className="ds__stars" />
            <span className="ds__arm" style={{ '--deg': `${ORB_DEG[act]}deg` }}><span className="ds__sun" /></span>
            <span className="ds__moon" />
            <span className="ds__ground" />
          </div>
          <ol className="ds__ticks">
            {STEPS.map((s, i) => (
              <li key={s.key} className={i === act ? 'is-on' : i < act ? 'is-done' : ''}>
                <span>{L(s.name)}</span>
                {times[s.key] && <time dir="ltr">{times[s.key]}</time>}
              </li>
            ))}
          </ol>
        </div>
        <ol className="ds__steps" ref={listRef}>
          {STEPS.map((s, i) => (
            <li key={s.page} data-ds={i} className={`ds__step${i === act ? ' is-on' : ''}`}>
              <div className="ds__card">
                <div className="ds__row">
                  <h3 className="ds__time">{L(s.name)}</h3>
                  {nextKey === s.key && <span className="ds__badge">{t.next}</span>}
                </div>
                <p className="ds__clock" data-testid={`ds-time-${s.key}`}>
                  <span className="ds__clock-l">{t.adhan}</span>
                  {times[s.key] ? <time dir="ltr">{times[s.key]}</time> : <span className="ds__clock-ph" aria-hidden="true">––:––</span>}
                </p>
                <p className="ds__text">{L(s.text)}</p>
                <a className="ui-btn ui-btn--secondary ui-btn--sm" href={pathFor(s.page, lang)} onClick={go(s.page)}>
                  <Icon name={s.icon} className="ui-btn__icon" />{L(s.cta)}
                </a>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
