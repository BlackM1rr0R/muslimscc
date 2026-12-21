// ═══════════════════════════════════════════════════════
// Ana səhifənin sakit kartı (məzmunun içində, üzmür, fokus oğurlamır) — eyni anda YALNIZ biri:
//   • İlk gəliş qurulumu — bir dəfə, 3 qısa sual: dil → şəhər (CityPicker) → məqsəd. Hər sual ayrıca
//     keçilir, ✕ hamısını bağlayır (bir daha göstərilmir). Kimə göstərilir — utils/firstSetup.
//     Məqsəd bölmə sırasını (utils/homeNudge → applyGoal → homeLayout.saveLayout) və «İndi sizin üçün»ün
//     birinci təklifini dəyişir, sonra bir növbəti addım + bir əlavə keçid. Redaktorda dəyişdirilə bilər.
//   • «Ötən həftəniz» — yeni həftənin ilk gəlişində (keçən həftədə qeyd varsa): öz rəqəmləriniz və
//     bir yumşaq təklif. Heç kimlə müqayisə, danlaq yoxdur; bağlanır, həftədə bir dəfə.
// Yaddaş YALNIZ mount-dan sonra oxunur (ilk render — boş; prerender ilə eyni). Üzən promptlardan
// (promptCoordinator) deyil — səhifənin axınındadır, heç nəyi örtmür.
// tests/e2e/home-retention.spec.js
// ═══════════════════════════════════════════════════════
import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { pathFor, EXTRA_LANGS, EXTRA_CODES } from '../../seo/routes'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import CityPicker from '../CityPicker'
import { claimPrompt, releasePrompt } from '../../utils/promptCoordinator'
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

// Dil dəyişəndə ünvan (və əlavə dildə bütün ağac) dəyişir — kart yenidən qurulanda fokus başlığa qayıtsın
let refocus = false

const BASE_LANGS = [['az', 'Azərbaycanca'], ['en', 'English'], ['ru', 'Русский'], ['ar', 'العربية'], ['tr', 'Türkçe']]

function PathCard({ onClose }) {
  const { lang, siteLang = lang, setLang } = useLang()
  const t = pickUi(PATH_TXT, lang, 'en')
  const link = useLink()
  const [step, setStep] = useState(() => readNudge().s)
  const [goal, setGoal] = useState(null)
  const [msg, setMsg] = useState('')
  const headRef = useRef(null)
  const cityId = useId()

  useEffect(() => {
    // İlk göstərilişin vaxtı — kart 24 saatdan sonra (seçilməsə də) bir daha çıxmır
    if (!readNudge().pAt) writeNudge({ pAt: Date.now() })
    // Bu sessiyada başqa "xahiş" (quraşdırma, bildiriş icazəsi, tur) çıxmasın: sorğu yeri tutulur və dərhal
    // buraxılır — təcili elanlar isə bağlanmır (utils/promptCoordinator)
    if (claimPrompt('setup', { ask: true })) releasePrompt('setup')
  }, [])
  // Dil dəyişəndə: əsas dillərdə kart yerində qalır (siteLang dəyişir), əlavə dildə yenidən qurulur (mount)
  useEffect(() => {
    if (!refocus) return undefined
    const id = setTimeout(() => { refocus = false; headRef.current?.focus() }, 60)
    return () => clearTimeout(id)
  }, [siteLang])

  // Düymələr dəyişir — fokus yeni başlığa (klaviatura və ekran oxuyucu itməsin)
  const focusHead = () => requestAnimationFrame(() => headRef.current?.focus())
  const goStep = (n) => { writeNudge({ s: n }); setStep(n); focusHead() }
  const chooseLang = (code) => {
    if (!code) return
    if (code !== siteLang) refocus = true
    writeNudge({ s: 1 })
    setStep(1)
    if (code !== siteLang) setLang(code)
    else {
      try { localStorage.setItem('muslim_cc_lang', code) } catch { /* yaddaş bağlıdır */ }
      focusHead()
    }
  }
  const choose = (g) => {
    saveLayout(applyGoal(readLayout(), g))
    writeNudge({ g, pd: true })
    setGoal(g)
    setMsg(t.chosen(t.goals[g]))
    focusHead()
  }
  const skip = () => { writeNudge({ pd: true }); onClose() }

  const nextLink = (s, primary) => {
    const label = t.steps[s.id]
    const cls = primary ? 'ui-btn ui-btn--primary ui-btn--sm hn-step' : 'ui-link hn-also'
    const arrow = <Icon name="arrow" size={14} className="ui-link__arrow ui-flip-rtl" />
    if (s.kind === 'notif') {
      return <button type="button" className={cls} onClick={openReminders} data-testid={`hn-step-${s.id}`}><Icon name="bell" className="ui-btn__icon" /> {label}</button>
    }
    return <a className={cls} {...link(s.page, s.hash)} data-testid={`hn-step-${s.id}`}>{label} {arrow}</a>
  }

  const title = goal ? t.doneTitle : [t.langTitle, t.cityTitle, t.title][step]
  const langs = EXTRA_LANGS[siteLang] ? [[siteLang, EXTRA_LANGS[siteLang].name], ...BASE_LANGS] : BASE_LANGS
  return (
    <section className="ui-card hn hn--path" aria-labelledby="hn-path-ttl" data-testid="home-path" data-step={goal ? 'done' : step}>
      <div className="hn__head">
        <div className="hn__head-tx">
          <span className="ui-eyebrow">{t.ey}{!goal && <> · {t.step(step + 1)}</>}</span>
          <h2 id="hn-path-ttl" ref={headRef} tabIndex={-1} className="hn__title">{title}</h2>
        </div>
        <button type="button" className="ui-icon-btn hn__x" onClick={goal ? onClose : skip} aria-label={goal ? t.close : t.dismiss} title={goal ? t.close : t.dismiss} data-testid="hn-close">
          <Icon name="close" size={18} />
        </button>
      </div>
      {!goal && step === 0 && (
        <>
          <p className="hn__lead">{t.langLead}</p>
          <ul className="hn__langs">
            {langs.map(([code, name]) => (
              <li key={code}>
                <button type="button" className={`hn__lang${code === siteLang ? ' is-current' : ''}`} aria-pressed={code === siteLang}
                  lang={code} onClick={() => chooseLang(code)} data-testid={`hn-lang-${code}`}>
                  {name}{code === siteLang && <Icon name="check" size={16} strokeWidth={2.2} />}
                </button>
              </li>
            ))}
            <li>
              <label className="hn__more">
                <span className="ui-sr-only">{t.moreLangs}</span>
                <select value="" onChange={(e) => chooseLang(e.target.value)} data-testid="hn-lang-more">
                  <option value="" disabled>{t.moreLangs}…</option>
                  {EXTRA_CODES.map((c) => <option key={c} value={c} lang={c}>{EXTRA_LANGS[c].name}</option>)}
                </select>
              </label>
            </li>
          </ul>
        </>
      )}
      {!goal && step === 1 && (
        <>
          <p className="hn__lead">{t.cityLead}</p>
          <div className="hn__city" role="group" aria-labelledby={cityId}>
            <span id={cityId} className="hn__next-cap">{t.cityNow}:</span>
            <CityPicker className="hn__city-btn" />
          </div>
        </>
      )}
      {!goal && step === 2 && (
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
        </>
      )}
      {!goal && (
        <div className="hn__foot">
          {step > 0 && <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm hn__back" onClick={() => goStep(step - 1)} data-testid="hn-back">{t.back}</button>}
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => (step < 2 ? goStep(step + 1) : skip())} data-testid="hn-skip">{t.skipStep}</button>
          {step === 1 && <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => goStep(2)} data-testid="hn-next-step">{t.cont}</button>}
        </div>
      )}
      {goal && (
        <div className="hn__next" data-testid="hn-next">
          <p className="hn__next-l"><Icon name={GOAL_ICON[goal]} size={16} /> {t.goals[goal]}</p>
          <div className="hn__next-row">
            <span className="hn__next-cap">{t.next}:</span>
            {nextLink(GOAL_STEPS[goal][0], true)}
          </div>
          {GOAL_STEPS[goal][1] && <p className="hn__next-also">{t.also}: {nextLink(GOAL_STEPS[goal][1], false)}</p>}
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

// onEmpty — göstərəcək kart yoxdur / bağlandı: HomePage saxladığı yeri (.hn-slot) buraxır
export default function HomeNudge({ onEmpty }) {
  // İlk render — heç nə (prerender / yer tutucu ilə eyni); seçim mount-dan sonra
  const [nudge, setNudge] = useState(null)
  useEffect(() => {
    let n = null
    try { n = pickNudge() } catch { n = null }
    setNudge(n)
    if (n?.kind !== 'path') onEmpty?.()
  }, [onEmpty])
  if (!nudge || !nudge.kind) return null
  // Kart yox olur — fokus kartın içində idisə, qonşu «fərdiləşdir» düyməsinə keçir (itmir)
  const close = () => {
    const inside = document.activeElement?.closest?.('.hn-wrap')
    setNudge(null)
    onEmpty?.()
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
