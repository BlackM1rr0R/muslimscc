// ═══════════════════════════════════════════════════════
// Ana səhifənin sakit kartı (məzmunun içində, üzmür, fokus oğurlamır) — eyni anda YALNIZ biri:
//   • «Nədən başlamaq istəyirsiniz?» — ilk gəlişdə bir dəfə: 4 məqsəd (namaz / Quran / əsaslar /
//     İslamda yeniyəm). Seçim ana səhifənin bölmə sırasını dəyişir (utils/homeNudge → applyGoal →
//     homeLayout.saveLayout — H1 redaktorunun yaddaşı) və bir növbəti addım + bir əlavə keçid təklif edir.
//     «İndi yox» — bir daha göstərilmir. Redaktorda («Ana səhifəni fərdiləşdir») dəyişdirilə bilər.
//   • «Ötən həftəniz» — yeni həftənin ilk gəlişində (keçən həftədə qeyd varsa): öz rəqəmləriniz və
//     bir yumşaq təklif. Heç kimlə müqayisə, danlaq yoxdur; bağlanır, həftədə bir dəfə.
// Yaddaş YALNIZ mount-dan sonra oxunur (ilk render — boş; prerender ilə eyni). Üzən promptlardan
// (promptCoordinator) deyil — səhifənin axınındadır, heç nəyi örtmür.
// tests/e2e/home-retention.spec.js
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { pathFor } from '../../seo/routes'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import { readLayout, saveLayout } from '../../utils/homeLayout'
import { GOALS, GOAL_STEPS, applyGoal, pickNudge, writeNudge, readNudge, weekStart, recapSuggestion } from '../../utils/homeNudge'
import { fmtNum, fmtDate } from '../../utils/localeFormat'
import { PATH_TXT, GOAL_ICON } from './pathText'
import '../../styles/HomeNudge.css'

const RECAP_TXT = {
  az: {
    ey: 'Həftənin xülasəsi', title: 'Ötən həftəniz', note: 'Yalnız sizin üçün — bu cihazdakı qeydlərdən.',
    rows: { prayers: 'Qeyd olunan namaz', quranPages: 'Quran səhifəsi (təxmini)', dhikr: 'Zikr', fasts: 'Oruc günü', wird: 'Virdin tamamlanması' },
    idea: 'Bu həftə üçün bir fikir',
    sug: { wird: 'Kiçik gündəlik vird qurun', tracker: 'Namazlarınızı izləyicidə qeyd edin', dhikr: 'Gününüzə qısa zikr əlavə edin', weekly: 'Bu xülasəni hər həftə e-poçtla alın', analytics: 'Tam statistikaya baxın' },
    accept: 'Allah qəbul etsin.', close: 'Bağla', pct: (n) => `${n}%`,
  },
  en: {
    ey: 'Weekly recap', title: 'Your past week', note: 'Just for you — from the records on this device.',
    rows: { prayers: 'Prayers marked', quranPages: 'Quran pages (approx.)', dhikr: 'Dhikr', fasts: 'Fasting days', wird: 'Wird completed' },
    idea: 'One idea for this week',
    sug: { wird: 'Set up a small daily wird', tracker: 'Mark your prayers in the tracker', dhikr: 'Add a short dhikr to your day', weekly: 'Get this recap by email every week', analytics: 'See your full statistics' },
    accept: 'May Allah accept it.', close: 'Close', pct: (n) => `${n}%`,
  },
  ru: {
    ey: 'Итоги недели', title: 'Ваша прошлая неделя', note: 'Только для вас — по записям на этом устройстве.',
    rows: { prayers: 'Отмечено намазов', quranPages: 'Страниц Корана (примерно)', dhikr: 'Зикр', fasts: 'Дней поста', wird: 'Вирд выполнен' },
    idea: 'Идея на эту неделю',
    sug: { wird: 'Составьте небольшой ежедневный вирд', tracker: 'Отмечайте намазы в трекере', dhikr: 'Добавьте в день короткий зикр', weekly: 'Получайте эти итоги по почте каждую неделю', analytics: 'Посмотреть полную статистику' },
    accept: 'Да примет Аллах.', close: 'Закрыть', pct: (n) => `${n}%`,
  },
  ar: {
    ey: 'ملخص الأسبوع', title: 'أسبوعك الماضي', note: 'لك وحدك — من السجلات على هذا الجهاز.',
    rows: { prayers: 'الصلوات المسجّلة', quranPages: 'صفحات القرآن (تقريبًا)', dhikr: 'الذكر', fasts: 'أيام الصيام', wird: 'إتمام الورد' },
    idea: 'فكرة لهذا الأسبوع',
    sug: { wird: 'اضبط وردًا يوميًا صغيرًا', tracker: 'سجّل صلواتك في المتابعة', dhikr: 'أضف ذكرًا قصيرًا إلى يومك', weekly: 'استلم هذا الملخص بالبريد كل أسبوع', analytics: 'اطّلع على الإحصائيات الكاملة' },
    accept: 'تقبّل الله منك.', close: 'إغلاق', pct: (n) => `${n}%`,
  },
  tr: {
    ey: 'Haftalık özet', title: 'Geçen haftanız', note: 'Yalnızca sizin için — bu cihazdaki kayıtlardan.',
    rows: { prayers: 'İşaretlenen namaz', quranPages: 'Kur’an sayfası (yaklaşık)', dhikr: 'Zikir', fasts: 'Oruç günü', wird: 'Evrad tamamlama' },
    idea: 'Bu hafta için bir fikir',
    sug: { wird: 'Küçük bir günlük evrad kurun', tracker: 'Namazlarınızı takipte işaretleyin', dhikr: 'Gününüze kısa bir zikir ekleyin', weekly: 'Bu özeti her hafta e-postayla alın', analytics: 'Tüm istatistiklere bakın' },
    accept: 'Allah kabul etsin.', close: 'Kapat', pct: (n) => `%${n}`,
  },
}

const openReminders = () => { try { window.dispatchEvent(new CustomEvent('open-notifications')) } catch { /* */ } }

function useLink() {
  const { lang, siteLang = lang } = useLang()
  const navigate = useNavigate()
  return (page, hash = '') => {
    const href = `${pathFor(page, siteLang)}${hash}`
    return { href, onClick: (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } } }
  }
}

function PathCard({ onClose }) {
  const { lang } = useLang()
  const t = pickUi(PATH_TXT, lang, 'en')
  const link = useLink()
  const [goal, setGoal] = useState(null)
  const [msg, setMsg] = useState('')
  const headRef = useRef(null)

  // İlk göstərilişin vaxtı — kart 24 saatdan sonra (seçilməsə də) bir daha çıxmır
  useEffect(() => { if (!readNudge().pAt) writeNudge({ pAt: Date.now() }) }, [])

  const choose = (g) => {
    saveLayout(applyGoal(readLayout(), g))
    writeNudge({ g, pd: true })
    setGoal(g)
    setMsg(t.chosen(t.goals[g]))
    // Düymələr yox olur — fokus yeni başlığa (klaviatura itməsin)
    requestAnimationFrame(() => headRef.current?.focus())
  }
  const skip = () => { writeNudge({ pd: true }); onClose() }

  const step = (s, primary) => {
    const label = t.steps[s.id]
    const cls = primary ? 'ui-btn ui-btn--primary ui-btn--sm hn-step' : 'ui-link hn-also'
    const arrow = <Icon name="arrow" size={14} className="ui-link__arrow ui-flip-rtl" />
    if (s.kind === 'notif') {
      return <button type="button" className={cls} onClick={openReminders} data-testid={`hn-step-${s.id}`}><Icon name="bell" className="ui-btn__icon" /> {label}</button>
    }
    return <a className={cls} {...link(s.page, s.hash)} data-testid={`hn-step-${s.id}`}>{label} {arrow}</a>
  }

  return (
    <section className="ui-card hn hn--path" aria-labelledby="hn-path-ttl" data-testid="home-path">
      <div className="hn__head">
        <div className="hn__head-tx">
          <span className="ui-eyebrow">{t.ey}</span>
          <h2 id="hn-path-ttl" ref={headRef} tabIndex={-1} className="hn__title">{goal ? t.doneTitle : t.title}</h2>
        </div>
        <button type="button" className="ui-icon-btn hn__x" onClick={goal ? onClose : skip} aria-label={t.close} title={t.close} data-testid="hn-close">
          <Icon name="close" size={18} />
        </button>
      </div>
      {!goal ? (
        <>
          <p className="hn__lead">{t.lead}</p>
          <ul className="hn__goals">
            {GOALS.map((g) => (
              <li key={g}>
                <button type="button" className="hn__goal" onClick={() => choose(g)} data-testid={`hn-goal-${g}`}>
                  <span className="ui-icon-tile ui-icon-tile--sm hn__goal-ic" aria-hidden="true"><Icon name={GOAL_ICON[g]} size={18} /></span>
                  <span className="hn__goal-tx">
                    <span className="hn__goal-name">{t.goals[g]}</span>
                    <span className="hn__goal-hint">{t.hints[g]}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="hn__foot">
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={skip} data-testid="hn-skip">{t.skip}</button>
          </div>
        </>
      ) : (
        <div className="hn__next" data-testid="hn-next">
          <p className="hn__next-l"><Icon name={GOAL_ICON[goal]} size={16} /> {t.goals[goal]}</p>
          <div className="hn__next-row">
            <span className="hn__next-cap">{t.next}:</span>
            {step(GOAL_STEPS[goal][0], true)}
          </div>
          {GOAL_STEPS[goal][1] && <p className="hn__next-also">{t.also}: {step(GOAL_STEPS[goal][1], false)}</p>}
          <p className="hn__note"><Icon name="info" size={14} /> {t.later}</p>
        </div>
      )}
      <p className="ui-sr-only" aria-live="polite">{msg}</p>
    </section>
  )
}

function RecapCard({ stats, weeklyOn, onClose }) {
  const { lang } = useLang()
  const t = pickUi(RECAP_TXT, lang, 'en')
  const link = useLink()

  // Bu həftə görüldü — həftədə bir dəfə
  useEffect(() => { writeNudge({ w: weekStart() }) }, [])

  const n = (v) => fmtNum(v, lang)
  const day = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12) }
  const range = `${fmtDate(day(stats.from), lang, { day: 'numeric', month: 'short' })} – ${fmtDate(day(stats.to), lang, { day: 'numeric', month: 'short' })}`
  const rows = [
    stats.prayers > 0 && { k: 'prayers', icon: 'prayer', v: `${n(stats.prayers)} / ${n(35)}` },
    stats.quranPages > 0 && { k: 'quranPages', icon: 'quran', v: `≈ ${n(stats.quranPages)}` },
    stats.dhikr > 0 && { k: 'dhikr', icon: 'dhikr', v: n(stats.dhikr) },
    stats.fasts > 0 && { k: 'fasts', icon: 'moonStar', v: `${n(stats.fasts)} / ${n(7)}` },
    stats.wirdPct > 0 && { k: 'wird', icon: 'dailytracker', v: t.pct(n(stats.wirdPct)) },
  ].filter(Boolean)
  const sug = recapSuggestion(stats, { weeklyOn })

  return (
    <section className="ui-card hn hn--recap" aria-labelledby="hn-recap-ttl" data-testid="home-recap">
      <div className="hn__head">
        <div className="hn__head-tx">
          <span className="ui-eyebrow">{t.ey}</span>
          <h2 id="hn-recap-ttl" className="hn__title">{t.title} <span className="hn__range"><bdi>{range}</bdi></span></h2>
        </div>
        <button type="button" className="ui-icon-btn hn__x" onClick={onClose} aria-label={t.close} title={t.close} data-testid="hn-close">
          <Icon name="close" size={18} />
        </button>
      </div>
      <dl className="hn__stats">
        {rows.map((r) => (
          <div key={r.k} className="hn__stat" data-testid={`hn-stat-${r.k}`}>
            <dt><Icon name={r.icon} size={16} /> {t.rows[r.k]}</dt>
            <dd className="ui-num" dir="ltr">{r.v}</dd>
          </div>
        ))}
      </dl>
      <p className="hn__accept">{t.accept}</p>
      <p className="hn__idea">
        <span className="hn__next-cap">{t.idea}:</span>{' '}
        <a className="ui-link" {...link(sug.page, sug.hash)} data-testid={`hn-idea-${sug.id}`}>
          {t.sug[sug.id]} <Icon name="arrow" size={14} className="ui-link__arrow ui-flip-rtl" />
        </a>
      </p>
      <p className="hn__note"><Icon name="lock" size={14} /> {t.note}</p>
    </section>
  )
}

export default function HomeNudge() {
  // İlk render — heç nə (prerender / yer tutucu ilə eyni); seçim mount-dan sonra
  const [nudge, setNudge] = useState(null)
  useEffect(() => {
    try { setNudge(pickNudge()) } catch { setNudge(null) }
  }, [])
  if (!nudge || !nudge.kind) return null
  // Kart yox olur — fokus kartın içində idisə, qonşu «fərdiləşdir» düyməsinə keçir (itmir)
  const close = () => {
    const inside = document.activeElement?.closest?.('.hn-wrap')
    setNudge(null)
    if (inside) requestAnimationFrame(() => document.querySelector('[data-testid="home-customize"]')?.focus())
  }
  return (
    <div className="ui-container hn-wrap">
      {nudge.kind === 'path'
        ? <PathCard onClose={close} />
        : <RecapCard stats={nudge.stats} weeklyOn={nudge.weeklyOn} onClose={close} />}
    </div>
  )
}
