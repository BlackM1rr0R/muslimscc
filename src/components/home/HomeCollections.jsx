// ═══════════════════════════════════════════════════════
// Ana səhifə — «Mövzular üzrə» topluları (H1 bölməsi 'collections'; DeferRender ilə ekrana yaxınlaşanda).
// Hər toplu 3–5 MÖVCUD səhifəyə həqiqi <a href> keçid (pathFor — dilə uyğun ünvan); yeni məzmun yoxdur.
// Keçid adları sayt menyusundandır (data/navigation → navLabel) — menyuda olmayan 3 səhifə (birlikdə
// oxu, qrup çağırışları, dua divarı) və «Özünüzə uyğunlaşdırın» toplusunun yazıları buradadır.
// «Özünüzə uyğunlaşdırın» gizli qalan imkanları göstərir: xatırlatmalar (FloatingDock paneli),
// gündəlik vird, öyrənmə məqsədi, həftəlik e-poçt, oflayn namaz bələdçisi, tətbiqi quraşdır (yalnız
// brauzer təklif edəndə). Mövsüm: Şəban–Ramazan — Ramazan toplusu, Zülqədə–Zülhiccə — Həcc toplusu
// birinci (hicri tarix mount-dan sonra hesablanır; ilk render susmaya görə sıradır).
// Telefonda kartlar üfüqi sürüşür (scroll-snap), geniş ekranda şəbəkə. tests/e2e/home-retention.spec.js
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { pathFor } from '../../seo/routes'
import { navLabel } from '../../data/navigation'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import { gregorianToHijri } from '../../utils/hijri'
import { COLLECTIONS, seasonalOrder } from '../../utils/homeCollections'
import { INSTALLABLE_EVENT, getSavedPrompt, clearSavedPrompt, isInstalled, markInstalled } from '../../utils/installPrompt'
import '../../styles/HomeCollections.css'

const T = {
  az: {
    ey: 'Mövzular üzrə', title: 'Seçilmiş toplular', sub: 'Hər mövzuda bir neçə faydalı səhifə — bir toxunuşla.',
    c: { ramadan: 'Ramazan', seerah: 'Siyər', hajj: 'Həcc və ümrə', kids: 'Uşaqlar üçün', heritage: 'İslam irsi', newmuslim: 'İslamda yeni', together: 'Birlikdə', setup: 'Özünüzə uyğunlaşdırın' },
    l: { together: 'Qrup çağırışları', readtogether: 'Birlikdə Quran oxu', livequiz: 'Canlı kviz', duawall: 'Dua divarı', reminders: 'Namaz xatırlatmaları', wird: 'Gündəlik vird', learngoal: 'Öyrənmə məqsədi', weekly: 'Həftəlik e-poçt xülasəsi', offline: 'Namaz bələdçisi internetsiz', install: 'Tətbiqi quraşdır' },
  },
  en: {
    ey: 'By theme', title: 'Curated collections', sub: 'A few useful pages on each theme — one tap away.',
    c: { ramadan: 'Ramadan', seerah: 'Seerah', hajj: 'Hajj & Umrah', kids: 'For kids', heritage: 'Islamic heritage', newmuslim: 'New to Islam', together: 'Together', setup: 'Make it yours' },
    l: { together: 'Group challenges', readtogether: 'Read the Quran together', livequiz: 'Live quiz', duawall: 'Dua wall', reminders: 'Prayer reminders', wird: 'Daily wird', learngoal: 'Learning goal', weekly: 'Weekly email recap', offline: 'Prayer guide offline', install: 'Install the app' },
  },
  ru: {
    ey: 'По темам', title: 'Подборки', sub: 'Несколько полезных страниц по каждой теме — в одно касание.',
    c: { ramadan: 'Рамадан', seerah: 'Сира', hajj: 'Хадж и умра', kids: 'Для детей', heritage: 'Исламское наследие', newmuslim: 'Новичкам в исламе', together: 'Вместе', setup: 'Под себя' },
    l: { together: 'Групповые челленджи', readtogether: 'Читаем Коран вместе', livequiz: 'Живая викторина', duawall: 'Стена дуа', reminders: 'Напоминания о намазе', wird: 'Ежедневный вирд', learngoal: 'Цель обучения', weekly: 'Итоги недели по почте', offline: 'Руководство по намазу без интернета', install: 'Установить приложение' },
  },
  ar: {
    ey: 'حسب الموضوع', title: 'مجموعات مختارة', sub: 'صفحات مفيدة في كل موضوع — بلمسة واحدة.',
    c: { ramadan: 'رمضان', seerah: 'السيرة', hajj: 'الحج والعمرة', kids: 'للأطفال', heritage: 'التراث الإسلامي', newmuslim: 'جديد في الإسلام', together: 'معًا', setup: 'اجعله لك' },
    l: { together: 'تحديات جماعية', readtogether: 'لنقرأ القرآن معًا', livequiz: 'اختبار مباشر', duawall: 'جدار الدعاء', reminders: 'تذكيرات الصلاة', wird: 'الورد اليومي', learngoal: 'هدف التعلّم', weekly: 'ملخص أسبوعي بالبريد', offline: 'دليل الصلاة دون إنترنت', install: 'ثبّت التطبيق' },
  },
  tr: {
    ey: 'Konulara göre', title: 'Seçme derlemeler', sub: 'Her konuda birkaç faydalı sayfa — tek dokunuşla.',
    c: { ramadan: 'Ramazan', seerah: 'Siyer', hajj: 'Hac ve umre', kids: 'Çocuklar için', heritage: 'İslam mirası', newmuslim: 'İslam’da yeni', together: 'Birlikte', setup: 'Kendinize göre' },
    l: { together: 'Grup meydan okumaları', readtogether: 'Birlikte Kur’an oku', livequiz: 'Canlı bilgi yarışması', duawall: 'Dua duvarı', reminders: 'Namaz hatırlatmaları', wird: 'Günlük evrad', learngoal: 'Öğrenme hedefi', weekly: 'Haftalık e-posta özeti', offline: 'Çevrimdışı namaz rehberi', install: 'Uygulamayı yükle' },
  },
}

function useInstallable() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    const upd = () => setOk(Boolean(getSavedPrompt()) && !isInstalled())
    upd()
    window.addEventListener(INSTALLABLE_EVENT, upd)
    return () => window.removeEventListener(INSTALLABLE_EVENT, upd)
  }, [])
  return ok
}

export default function HomeCollections() {
  const { lang, siteLang = lang } = useLang()
  const t = pickUi(T, lang, 'en')
  const navigate = useNavigate()
  const installable = useInstallable()
  const [month, setMonth] = useState(0)
  useEffect(() => {
    try { const d = new Date(); setMonth(gregorianToHijri({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() }).month) } catch { /* susmaya görə sıra */ }
  }, [])

  const install = async () => {
    const p = getSavedPrompt()
    if (!p) return
    try {
      p.prompt()
      const { outcome } = await p.userChoice
      clearSavedPrompt()
      if (outcome === 'accepted') markInstalled()
    } catch { /* brauzer rədd etdi */ }
    window.dispatchEvent(new Event(INSTALLABLE_EVENT))
  }
  const act = { reminders: () => window.dispatchEvent(new CustomEvent('open-notifications')), install }

  const item = (it) => {
    const arrow = <Icon name="arrow" size={14} className="hc__arrow ui-flip-rtl" />
    if (typeof it === 'string') {
      const href = pathFor(it, siteLang)
      return (
        <a className="hc__link" href={href} onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }}>
          <span className="hc__lt">{navLabel(it, lang)}</span>{arrow}
        </a>
      )
    }
    if (it.act) {
      if (it.act === 'install' && !installable) return null
      return (
        <button type="button" className="hc__link" onClick={act[it.act]} data-testid={`hc-act-${it.act}`}>
          <span className="hc__lt">{t.l[it.l]}</span><Icon name={it.icon} size={16} className="hc__arrow" />
        </button>
      )
    }
    const href = `${pathFor(it.page, siteLang)}${it.hash || ''}`
    return (
      <a className="hc__link" href={href} onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }}>
        <span className="hc__lt">{t.l[it.l]}</span>{arrow}
      </a>
    )
  }

  return (
    <section className="ui-section ui-section--tight hc" aria-labelledby="hc-ttl" data-testid="home-collections">
      <div className="ui-container">
        <div className="ui-section-head">
          <span className="ui-eyebrow">{t.ey}</span>
          <h2 id="hc-ttl" className="ui-title">{t.title}</h2>
          <p className="ui-lead">{t.sub}</p>
        </div>
        <ul className="hc__track">
          {seasonalOrder(COLLECTIONS, month).map((c) => (
            <li key={c.id} className="hc__item">
              <article className="ui-card hc__card" aria-labelledby={`hc-${c.id}`} data-testid={`hc-${c.id}`}>
                <h3 id={`hc-${c.id}`} className="hc__ttl">
                  <span className="ui-icon-tile ui-icon-tile--sm" aria-hidden="true"><Icon name={c.icon} size={18} /></span>
                  {t.c[c.id]}
                </h3>
                <ul className="hc__links">
                  {c.items.map((it) => {
                    const el = item(it)
                    return el ? <li key={typeof it === 'string' ? it : it.l}>{el}</li> : null
                  })}
                </ul>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
