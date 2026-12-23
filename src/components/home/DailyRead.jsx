// ═══════════════════════════════════════════════════════
// Ana səhifə — «Günün oxusu»: günün ayəsi, hədisi, duası və zikri BİR baxışda
// (sahibin istəyi 2026-12-11: «hamı hər gün oxusun» — səhifənin ən yuxarısında).
//
//   [ Ayə ] [ Hədis ] [ Dua ] [ Zikr ]   — masaüstündə 4 sütun,
//   telefonda / planşetdə üfüqi sürüşən kartlar (scroll-snap, növbəti kart görünür).
//
// QAYDALAR:
//   • Heç bir yeni dini mətn YOXDUR. Ayə, dua — build zamanı qurulan hovuzlar
//     (utils/dailyPools.js: QUOTES, DUAS_DATA); zikr — data/dhikr.js; hədis — Nəvəvinin
//     40 hədisi ("virtual:nawawi-home/<dil>", data/nawawi40.js). Admin «Günün məzmunu»
//     (ayə, zikr) boş vaxtda yüklənir və varsa repo məlumatının yerini tutur.
//     Seçim: utils/dailyItems.js → buildDailyRead (təqvim günü — o gün hamı eyni dördlüyü görür).
//   • Mənbə sətri dilə çevrilir (localizeSource). Ərəb dilində tərcümə göstərilmir.
//   • «Bu gün 5 dəqiqə» (başlıqdakı düymə → home/DayStories): eyni ayə, hədis və zikr bütöv, ardıcıl; sonda bitir.
//   • Əvvəlki «Günün xatırlatmaları» zolağının (DailyReminderBar — eyni 4 element, növbə ilə)
//     və «Günün hekayələri»nin yerinə; «Bu gün» panelindəki hədis/ayə kartları da buraya köçüb.
//   • Hündürlük CSS-də sabitdir (HomePage.css → .hp-dr): prerender yer tutucusu
//     (scripts/seo-body.mjs → homeBody), React yer tutucusu (home/DailyReadSkeleton.jsx) və blok
//     eyni yeri tutur — mətn kartın içində kəsilir (line-clamp), «Tam oxu» tam səhifəyə aparır.
//   • Zikr sayğacı zikr səhifəsinin yaddaşını işlədir: 'dhikr_session' (seçilmiş zikr + say —
//     /dhikr eyni yerdən davam edir), 'dhikr_daily_v1' (utils/myDay), 'dhikr_count_total',
//     Tirmizi 3464 üçün xurma bağı (utils/palms). Yaddaş yalnız mount-dan sonra oxunur.
//   • «Bu günün kiçik addımı» (2026-12-17): dörd kartdan biri günə görə növbə ilə (dailyIndex) seçilir —
//     başlıqdakı düymə həmin karta aparır, kartda «edildi» işarəsi var ('daily_small_v1' = günün nömrəsi,
//     yalnız bu cihaz). «Tam oxu» keçidi və ya zikrin tamamlanması da işarələyir. Yeni mətn yoxdur.
// ═══════════════════════════════════════════════════════
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../../contexts/LangContext'
import Icon from '../Icon'
import AyahAudio, { parseRef } from '../AyahAudio'
import { pathFor } from '../../seo/routes'
import { isPlainClick } from '../PageLink'
import { readDailyPools } from '../../utils/dailyPoolsStore'
import { buildDailyRead, dayNumber, smallOfDay, DAILY_KINDS } from '../../utils/dailyItems'
import { localizeSource } from '../../utils/sourceNames'
import { whenIdle } from '../../utils/idle'
import { pickUi } from '../../utils/uiText'
import { bumpDhikrDay } from '../../utils/myDay'
import { bumpPalm, PALM_SOURCE } from '../../utils/palms'
import { DHIKRS } from '../../data/dhikr'
import { readSession, sessionCount, nextSession, writeSession } from '../../utils/dhikrSession'
import { haptic } from '../../hooks/useHaptic'
import { HeCredit } from '../HeCredit'
import '../../styles/DailyRead.css'

// «Bu gün 5 dəqiqə» — bir ayə, bir hədis, bir zikr ardıcıl, sonra «bu günlük bəsdir»; yalnız düyməyə basanda yüklənir
const DayStories = lazy(() => import('./DayStories'))

// Nəvəvi hədisləri — dil üzrə kiçik chunk (HomeToday-dakı kimi; ~8 KB gzip)
const NAWAWI_HOME = {
  az: () => import('virtual:nawawi-home/az'),
  en: () => import('virtual:nawawi-home/en'),
  ru: () => import('virtual:nawawi-home/ru'),
  tr: () => import('virtual:nawawi-home/tr'),
  ar: () => import('virtual:nawawi-home/ar'),
}
const nawawiReady = new Map()
const nawawiPending = new Map()
/** Yükləməni başlat (bir dəfə); hovuzlarla paralel getsin deyə render-in əvvəlində çağırılır */
function startNawawi(lang) {
  const k = NAWAWI_HOME[lang] ? lang : 'en'
  if (nawawiReady.has(k) || nawawiPending.has(k)) return k
  nawawiPending.set(k, NAWAWI_HOME[k]()
    .then((m) => { nawawiReady.set(k, Array.isArray(m.default) ? m.default : []) })
    .catch(() => { nawawiReady.set(k, []) })
    .finally(() => nawawiPending.delete(k)))
  return k
}

const LABELS = {
  az: {
    title: 'Günün oxusu',
    five: 'Bu gün 5 dəqiqə', fiveDone: 'bu gün bitib',
    kind: { ayah: 'Günün ayəsi', hadith: 'Günün hədisi', dua: 'Günün duası', dhikr: 'Günün zikri' },
    more: { ayah: 'Ayəni oxu', hadith: 'Tam oxu', dua: 'Daha çox dua', dhikr: 'Zikr sayğacına keç' },
    copy: 'Kopyala', copied: 'Kopyalandı', share: 'Paylaş', shared: 'Keçid kopyalandı',
    tap: 'Saymaq üçün toxunun', done: 'Tamamlandı! Allah qəbul etsin.',
    small: (k) => `Bu günün kiçik addımı: ${k}`, smallDone: 'Bu günün kiçik addımı atıldı', mark: 'Edildi kimi qeyd et', marked: 'Edildi', smallOk: 'Qeyd olundu. Allah qəbul etsin.',
  },
  en: {
    title: 'Today’s reading',
    five: '5 minutes today', fiveDone: 'done for today',
    kind: { ayah: 'Verse of the day', hadith: 'Hadith of the day', dua: 'Dua of the day', dhikr: 'Dhikr of the day' },
    more: { ayah: 'Read the verse', hadith: 'Read in full', dua: 'More duas', dhikr: 'Open dhikr counter' },
    copy: 'Copy', copied: 'Copied', share: 'Share', shared: 'Link copied',
    tap: 'Tap to count', done: 'Completed! May Allah accept it.',
    small: (k) => `Today’s one small thing: ${k}`, smallDone: 'Today’s small thing is done', mark: 'Mark as done', marked: 'Done', smallOk: 'Marked as done. May Allah accept it.',
  },
  ru: {
    title: 'Чтение дня',
    five: '5 минут сегодня', fiveDone: 'сегодня завершено',
    kind: { ayah: 'Аят дня', hadith: 'Хадис дня', dua: 'Дуа дня', dhikr: 'Зикр дня' },
    more: { ayah: 'Читать аят', hadith: 'Читать полностью', dua: 'Больше дуа', dhikr: 'Открыть счётчик зикра' },
    copy: 'Копировать', copied: 'Скопировано', share: 'Поделиться', shared: 'Ссылка скопирована',
    tap: 'Нажмите, чтобы считать', done: 'Завершено! Да примет Аллах.',
    small: (k) => `Маленькое дело на сегодня: ${k}`, smallDone: 'Маленькое дело на сегодня сделано', mark: 'Отметить как сделанное', marked: 'Сделано', smallOk: 'Отмечено. Да примет Аллах.',
  },
  ar: {
    title: 'قراءة اليوم',
    five: '5 دقائق اليوم', fiveDone: 'اكتملت اليوم',
    kind: { ayah: 'آية اليوم', hadith: 'حديث اليوم', dua: 'دعاء اليوم', dhikr: 'ذكر اليوم' },
    more: { ayah: 'اقرأ الآية', hadith: 'اقرأ كاملًا', dua: 'المزيد من الأدعية', dhikr: 'افتح عداد الذكر' },
    copy: 'نسخ', copied: 'تم النسخ', share: 'مشاركة', shared: 'تم نسخ الرابط',
    tap: 'اضغط للعدّ', done: 'تمّ! تقبّل الله منك.',
    small: (k) => `عمل صغير لهذا اليوم: ${k}`, smallDone: 'تمّ العمل الصغير لهذا اليوم', mark: 'علّم كمُنجَز', marked: 'مُنجَز', smallOk: 'تم التسجيل. تقبّل الله منك.',
  },
  tr: {
    title: 'Günün okuması',
    five: 'Bugün 5 dakika', fiveDone: 'bugün tamamlandı',
    kind: { ayah: 'Günün ayeti', hadith: 'Günün hadisi', dua: 'Günün duası', dhikr: 'Günün zikri' },
    more: { ayah: 'Ayeti oku', hadith: 'Tamamını oku', dua: 'Daha fazla dua', dhikr: 'Zikir sayacına git' },
    copy: 'Kopyala', copied: 'Kopyalandı', share: 'Paylaş', shared: 'Bağlantı kopyalandı',
    tap: 'Saymak için dokunun', done: 'Tamamlandı! Allah kabul etsin.',
    small: (k) => `Bugünün küçük adımı: ${k}`, smallDone: 'Bugünün küçük adımı atıldı', mark: 'Yapıldı olarak işaretle', marked: 'Yapıldı', smallOk: 'İşaretlendi. Allah kabul etsin.',
  },
}

const ORDER = DAILY_KINDS
const NO_HADITH = DAILY_KINDS.filter((k) => k !== 'hadith')
const NONE = []
// «Bu günün kiçik addımı»: hansı kart (günə görə növbə ilə) və bu gün edildimi (yalnız bu cihaz)
const SMALL_KEY = 'daily_small_v1'
const readSmall = (day) => { try { return localStorage.getItem(SMALL_KEY) === String(day) } catch { return false } }
const writeSmall = (day) => { try { if (day == null) localStorage.removeItem(SMALL_KEY); else localStorage.setItem(SMALL_KEY, String(day)) } catch { /* yaddaş bağlıdır */ } }
// «Bu gün 5 dəqiqə» bu gün sona çatıbmı (günün nömrəsi; yalnız bu cihaz)
const FIVE_KEY = 'five_min_v1'
const readFive = (day) => { try { return localStorage.getItem(FIVE_KEY) === String(day) } catch { return false } }
const reducedMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return true } }
const ICON = { ayah: 'quran', hadith: 'hadith', dua: 'duas', dhikr: 'dhikr' }

// ── Zikr sayğacı: zikr səhifəsinin yaddaşı (pages/DhikrPage.jsx ilə eyni açarlar və forma) ──
const TOTAL_KEY = 'dhikr_count_total'
const bumpTotal = () => {
  try {
    const n = parseInt(localStorage.getItem(TOTAL_KEY), 10)
    localStorage.setItem(TOTAL_KEY, String((Number.isFinite(n) && n > 0 ? n : 0) + 1))
  } catch { /* yaddaş bağlıdır */ }
}

function useFlash() {
  const [done, setDone] = useState('')
  useEffect(() => {
    if (!done) return undefined
    const id = setTimeout(() => setDone(''), 2000)
    return () => clearTimeout(id)
  }, [done])
  return [done, setDone]
}

export default function DailyRead() {
  const { lang, siteLang } = useLang()
  // 2026-12-24: hədis yalnız saytın dilində öz tərcüməsi ilə göstərilir. Nəvəvi tərcümələri 4 əsas dildədir —
  // əlavə dildə (ingiliscə mətnə düşmək olmaz) hədis kartı ümumiyyətlə yoxdur (chunk da yüklənmir)
  const nwOwn = lang === 'ar' || Boolean(NAWAWI_HOME[siteLang || lang])
  const nk = nwOwn ? startNawawi(lang) : null
  // Cari dilin hovuzları; hələ yoxdursa Suspense yer tutucusu (HomePage → DailyReadSkeleton)
  const pools = readDailyPools(lang)
  const l = pickUi(LABELS, lang, 'en')
  const isAr = lang === 'ar'
  const navigate = useNavigate()
  const [day, setDay] = useState(dayNumber)
  const [admin, setAdmin] = useState(null)
  const [nawawi, setNawawi] = useState(() => (nk && nawawiReady.get(nk)) || null)
  const [flash, setFlash] = useFlash()
  const [status, setStatus] = useState('')
  // Zikr sayı — yaddaş yalnız mount-dan sonra (prerender / ilk render ilə uyğunsuzluq olmasın)
  const [count, setCount] = useState(0)
  // «Kiçik addım» edildimi — yaddaş yalnız mount-dan sonra
  const [smallDone, setSmallDone] = useState(false)
  useEffect(() => { setSmallDone(readSmall(day)) }, [day])
  // «Bu gün 5 dəqiqə»
  const [five, setFive] = useState(false)
  const [fiveDone, setFiveDone] = useState(false)
  const fiveBtn = useRef(null)
  useEffect(() => { setFiveDone(readFive(day)) }, [day])
  const closeFive = useCallback(() => { setFive(false); requestAnimationFrame(() => fiveBtn.current?.focus({ preventScroll: true })) }, [])
  const finishFive = () => { try { localStorage.setItem(FIVE_KEY, String(day)) } catch { /* yaddaş bağlıdır */ } setFiveDone(true) }

  // Nəvəvi hədisləri (yükləmə render-in əvvəlində başlayıb)
  useEffect(() => {
    if (!nk) return undefined
    let alive = true
    const p = nawawiPending.get(nk)
    if (nawawiReady.has(nk)) setNawawi(nawawiReady.get(nk))
    else if (p) p.then(() => { if (alive) setNawawi(nawawiReady.get(nk) || []) })
    return () => { alive = false }
  }, [nk])

  // Admin «Günün məzmunu» — boş vaxtda (ilk ekranı ləngitməsin); server yoxdursa repo məlumatı
  useEffect(() => {
    let unsub = () => {}
    let alive = true
    whenIdle()
      .then(() => import('../../data/adminContent'))
      .then(({ subscribeToDailyContent }) => {
        if (!alive) return
        try {
          const u = subscribeToDailyContent((data) => setAdmin(data || null))
          if (typeof u === 'function') unsub = u
        } catch { /* server əlçatan deyil */ }
      })
      .catch(() => { /* chunk yüklənmədi */ })
    return () => { alive = false; try { unsub() } catch { /* */ } }
  }, [])

  // Səhifə gecə yarısından sonra yenidən açılarsa — yeni günün dördlüyü
  useEffect(() => {
    const onVis = () => { if (!document.hidden) setDay(dayNumber()) }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const nwList = nk ? nawawi : NONE
  const items = useMemo(() => buildDailyRead(lang, day, admin, pools, nwList), [lang, day, admin, pools, nwList])
  // Nəvəvi yüklənib, amma bu dildə tərcüməsi olan hədis yoxdur — hədis kartı (və «kiçik addım»da hədis) yoxdur
  const kinds = nwList !== null && !items.hadith ? NO_HADITH : ORDER
  const small = smallOfDay(day, kinds)
  const dhikr = items.dhikr
  const dIdx = Number.isInteger(dhikr?.idx) ? dhikr.idx : null
  const target = dIdx !== null ? dhikr.target : 0

  useEffect(() => {
    setCount(dIdx !== null ? sessionCount(readSession(), dIdx, target) : 0)
  }, [dIdx, target])

  const hrefOf = (type, it) => {
    if (type === 'ayah') {
      const r = it ? parseRef(it.source) : null
      return r ? `${pathFor('quran', lang, r.s)}?a=${r.a}` : pathFor('quran', lang)
    }
    if (type === 'hadith') return it?.n ? `${pathFor('nawawi40', lang)}#h-${it.n}` : pathFor('nawawi40', lang)
    if (type === 'dua') return pathFor('duas', lang)
    return pathFor('dhikr', lang)
  }
  const go = (href) => (e) => {
    if (!isPlainClick(e)) return
    e.preventDefault()
    navigate(href)
    window.scrollTo(0, 0)
  }

  const plain = (type, it) => {
    const src = it.source ? `— ${localizeSource(it.source, lang)}` : ''
    return [l.kind[type], it.name, it.ar, it.text, src, `${window.location.origin}${hrefOf(type, it)}`].filter(Boolean).join('\n\n')
  }
  const announce = (msg) => { setStatus(''); requestAnimationFrame(() => setStatus(msg)) }
  const markSmall = (quiet = false) => {
    if (smallDone) return
    writeSmall(day)
    setSmallDone(true)
    if (!quiet) announce(l.smallOk)
  }
  // Düymə — açar (aria-pressed): təkrar basanda işarə götürülür
  const toggleSmall = () => {
    if (!smallDone) { markSmall(); return }
    writeSmall(null)
    setSmallDone(false)
  }
  // Başlıqdakı düymə: zolağı həmin karta sürüşdür və fokusu kartın keçidinə ver
  const goSmall = () => {
    const card = document.querySelector(`[data-testid="dr-${small}"]`)
    if (!card) return
    try { card.scrollIntoView({ block: 'nearest', inline: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' }) } catch { /* köhnə brauzer */ }
    card.querySelector('a.hp-dr__more')?.focus({ preventScroll: true })
  }
  const copyItem = async (type, it) => {
    try {
      await navigator.clipboard.writeText(plain(type, it))
      setFlash(`copy-${type}`); announce(l.copied)
    } catch { /* bufer bağlıdır */ }
  }
  const shareItem = async (type, it) => {
    const url = `${window.location.origin}${hrefOf(type, it)}`
    try {
      if (navigator.share) { await navigator.share({ title: l.kind[type], text: plain(type, it), url }); return }
    } catch (e) { if (e?.name === 'AbortError') return }
    try {
      await navigator.clipboard.writeText(url)
      setFlash(`share-${type}`); announce(l.shared)
    } catch { /* bufer bağlıdır */ }
  }

  const tap = () => {
    if (!dhikr) return
    haptic(10)
    bumpDhikrDay()
    bumpTotal()
    if (dIdx === null) { setCount((c) => c + 1); return }
    const z = DHIKRS[dIdx]
    if (z?.source === PALM_SOURCE) bumpPalm()
    const entry = { id: Date.now(), name: pickUi(z, lang, 'en'), time: new Date().toLocaleTimeString(lang === 'en' ? 'en-GB' : lang, { hour: '2-digit', minute: '2-digit' }) }
    const next = nextSession(readSession(), dIdx, target, entry)
    writeSession(next)
    setCount(next.count)
    if (next.count === target) { haptic(40); announce(l.done); if (small === 'dhikr') markSmall(true) }
  }

  const card = (type) => {
    const it = items[type]
    const ttlId = `hp-dr-${type}`
    const href = hrefOf(type, it)
    const isSmall = type === small
    return (
      <article className={`ui-card hp-dr__card hp-dr__card--${type}${isSmall ? ' hp-dr__card--small' : ''}`} aria-labelledby={ttlId} data-testid={`dr-${type}`}>
        <div className="hp-dr__top">
          <h3 id={ttlId} className="hp-dr__kind"><Icon name={ICON[type]} size={16} /> {l.kind[type]}</h3>
          {type === 'ayah' && it && <AyahAudio refText={it.source} className="hp-dr__listen" />}
        </div>
        {it ? (
          <>
            <div className={`hp-dr__body${type === 'dhikr' ? ' hp-dr__body--dhikr' : ''}`}>
              {it.ar && <p className="ui-arabic hp-dr__ar" lang="ar" dir="rtl">{it.ar}</p>}
              {(it.name || it.text) && (
                <p className="hp-dr__tx">
                  {it.name && <strong className="hp-dr__name">{it.name}</strong>}
                  {it.name && it.text && <span aria-hidden="true"> · </span>}
                  {it.text}
                </p>
              )}
            </div>
            {it.source && <p className="hp-dr__src">— {localizeSource(it.source, lang)}</p>}
            {/* Nəvəvi hədisinin tərcüməsi HadeethEnc.com-dandır — istinad (tərcüməsiz hədis kartda olmur) */}
            {type === 'hadith' && lang !== 'ar' && it.he && it.text && (
              <HeCredit lang={lang} trLang={lang} id={it.he} className="hp-dr__credit" />)}
            {type === 'dhikr' && (
              // Görünən mətn = əlçatan ad ("Saymaq üçün toxunun 3 / 33"); aria-label yoxdur (axe: label-content-name-mismatch)
              <button type="button" className="hp-dr__tap" onClick={tap} data-testid="dr-tap">
                <span className="hp-dr__tap-bar" aria-hidden="true" style={{ '--p': target ? Math.min(count / target, 1) : 0 }} />
                <Icon name="dhikr" size={18} /> <span className="hp-dr__tap-tx">{l.tap}</span>{' '}
                <b className="hp-dr__tap-n">{target ? `${count} / ${target}` : count}</b>
              </button>
            )}
            <div className="hp-dr__foot">
              <a className="ui-link hp-dr__more" href={href} onClick={(e) => { if (isSmall) markSmall(true); go(href)(e) }}>
                {l.more[type]} <Icon name="arrow" size={14} className="ui-link__arrow ui-flip-rtl" />
              </a>
              <span className="hp-dr__acts">
                {isSmall && (
                  <button type="button" className={`hp-dr__ib hp-dr__mark${smallDone ? ' is-on' : ''}`} onClick={toggleSmall} aria-pressed={smallDone}
                    aria-label={`${l.mark}: ${l.kind[type]}`} title={smallDone ? l.marked : l.mark} data-testid="dr-small-done">
                    <Icon name="check" size={18} strokeWidth={smallDone ? 2.4 : 1.75} />
                  </button>
                )}
                <button type="button" className="hp-dr__ib" onClick={() => copyItem(type, it)} aria-label={`${l.copy}: ${l.kind[type]}`} title={l.copy}>
                  <Icon name={flash === `copy-${type}` ? 'check' : 'copy'} size={18} />
                </button>
                <button type="button" className="hp-dr__ib" onClick={() => shareItem(type, it)} aria-label={`${l.share}: ${l.kind[type]}`} title={l.share}>
                  <Icon name={flash === `share-${type}` ? 'check' : 'share'} size={18} />
                </button>
              </span>
            </div>
          </>
        ) : (
          <div className="hp-dr__body" aria-busy="true">
            <span className="ui-skeleton hp-dr__sk-ar" />
            <span className="ui-skeleton ui-skeleton--text" style={{ '--w': '90%' }} />
            <span className="ui-skeleton ui-skeleton--text" style={{ '--w': '70%' }} />
          </div>
        )}
      </article>
    )
  }

  return (
    <section className={`hp-dr${isAr ? ' hp-dr--ar' : ''}`} aria-labelledby="hp-dr-ttl" data-testid="home-daily-read">
      <div className="ui-container">
        <div className="hp-dr__head">
          <h2 id="hp-dr-ttl" className="hp-dr__ttl"><Icon name="sparkle" size={18} /> {l.title}</h2>
          <button ref={fiveBtn} type="button" className="hp-dr__five" onClick={() => setFive(true)} aria-haspopup="dialog" data-testid="dr-five">
            <Icon name={fiveDone ? 'check' : 'clock'} size={16} /> {l.five}{fiveDone && <span className="ui-sr-only"> — {l.fiveDone}</span>}
          </button>
          <button type="button" className={`hp-dr__small${smallDone ? ' is-done' : ''}`} onClick={goSmall} data-testid="dr-small">
            <Icon name={smallDone ? 'check' : 'target'} size={14} />
            <span className="hp-dr__small-tx">{smallDone ? l.smallDone : l.small(l.kind[small])}</span>
          </button>
        </div>
        <ul className={`hp-dr__track${kinds.length === 3 ? ' hp-dr__track--3' : ''}`}>
          {kinds.map((type) => <li key={type} className="hp-dr__item">{card(type)}</li>)}
        </ul>
        {five && (
          <Suspense fallback={null}>
            <DayStories items={items} lang={lang} trLang={lang} count={count} target={target} onTap={tap} onDone={finishFive} onClose={closeFive} />
          </Suspense>
        )}
        {/* Kopyala / paylaş / zikr tamamlandı — ekran oxuyucuya (role=status yox: səhifədəki status-larla toqquşmasın) */}
        <span className="ui-sr-only" aria-live="polite" aria-atomic="true">{status}</span>
      </div>
    </section>
  )
}
