// ═══════════════════════════════════════════════════════
// IftarScreen — "telefon süfrənin üstündə": məğribə qədər iri geri sayım (İmsakiyyə səhifəsi)
//
//   <IftarScreen maghrib="18:12" tz="Asia/Baku" city="Bakı" dua={…} lang="az" onClose={…} />
//
// • Məğrib girəndə (utils/iftarScreen) — saytın Ramazan bələdçisindəki iftar duası mənbəsi ilə
//   (src/data/ramadanGuide.js, "suhoor-iftar" bölməsinin dua bloku); burada dini mətn yazılmır.
// • Vaxt seçilmiş şəhərin saat qurşağındadır. Ramazandan kənar oruc günlərində də işləyir.
// • Ekran kilidi: hooks/useWakeLock — brauzer rədd edərsə səhifə adi qaydada işləyir, aşağıda qeyd çıxır.
// • Tam ekran (Fullscreen API) alınmasa sabit örtük qalır. Sənədin özü tam ekran edilir ki, azan anı
//   (AzanMoment) və onun "Dayandır" düyməsi də görünsün.
// • role=dialog, Tab dövrü, Esc və telefonda "Geri" bağlayır; fokusu açan düyməyə səhifə qaytarır.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../Icon'
import useWakeLock from '../../hooks/useWakeLock'
import { PRAYER_NAMES } from '../../hooks/usePrayerTimes'
import { useBackToClose } from '../../utils/useBackToClose'
import { trapTab } from '../../utils/trapTab'
import { tzNow, formatCountdown } from '../../utils/ramadan'
import { dstShiftMs } from '../../utils/tzShift'
import { iftarScreenState } from '../../utils/iftarScreen'
import { pickUi } from '../../utils/uiText'
import '../../styles/IftarScreen.css'

const T = {
  az: { title: 'İftar ekranı', left: 'İftara qalıb', now: 'İftar vaxtıdır', passed: 'Bu günün məğribi girib', dua: 'İftar duası', close: 'Bağla', awake: 'Ekran açıq qalır.', sleep: 'Ekran özü sönə bilər — telefonun ekran vaxtını uzadın.', wait: 'Namaz vaxtı yüklənir…' },
  en: { title: 'Iftar screen', left: 'Until iftar', now: 'It is time for iftar', passed: 'Today’s Maghrib has come in', dua: 'The iftar dua', close: 'Close', awake: 'The screen stays on.', sleep: 'The screen may turn off by itself — extend the screen timeout on your phone.', wait: 'Loading the prayer time…' },
  ru: { title: 'Экран ифтара', left: 'До ифтара', now: 'Время ифтара', passed: 'Время магриба сегодня уже наступило', dua: 'Дуа при ифтаре', close: 'Закрыть', awake: 'Экран не гаснет.', sleep: 'Экран может погаснуть сам — увеличьте время до отключения экрана на телефоне.', wait: 'Загружается время намаза…' },
  ar: { title: 'شاشة الإفطار', left: 'المتبقي على الإفطار', now: 'حان وقت الإفطار', passed: 'دخل وقت المغرب اليوم', dua: 'دعاء الإفطار', close: 'إغلاق', awake: 'تبقى الشاشة مضاءة.', sleep: 'قد تنطفئ الشاشة تلقائيًا — أطِل مدة إضاءة الشاشة في هاتفك.', wait: 'جارٍ تحميل وقت الصلاة…' },
  tr: { title: 'İftar ekranı', left: 'İftara kalan süre', now: 'İftar vakti', passed: 'Bugünün akşam vakti girdi', dua: 'İftar duası', close: 'Kapat', awake: 'Ekran açık kalır.', sleep: 'Ekran kendiliğinden kapanabilir — telefonun ekran süresini uzatın.', wait: 'Namaz vakti yükleniyor…' }, // lang-ok: "İftar ekranı" və "İftar duası" iki dildə eyni yazılır
}
export const iftarScreenTitle = (lang) => pickUi(T, lang, 'en').title

export default function IftarScreen({ maghrib, tz, city, dua, lang, onClose }) {
  const t = pickUi(T, lang, 'en')
  const rootRef = useRef(null)
  const headRef = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const [secs, setSecs] = useState(() => tzNow(tz).secs)
  const awake = useWakeLock(true)
  useBackToClose(true, onClose)

  useEffect(() => {
    const tick = () => setSecs(tzNow(tz).secs)
    tick()
    const id = setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [tz])

  useEffect(() => {
    const html = document.documentElement
    let mine = false, alive = true
    headRef.current?.focus()
    html.classList.add('ifs-open')
    try {
      if (html.requestFullscreen && !document.fullscreenElement) {
        html.requestFullscreen().then(() => {
          if (alive) mine = true
          else document.exitFullscreen?.().catch?.(() => {})
        }).catch(() => { /* örtük qalır */ })
      }
    } catch { /* dəstəklənmir */ }
    // Tam ekrandan sistem düyməsi / Esc ilə çıxılıb — pəncərə də bağlanır
    const onFs = () => { if (mine && !document.fullscreenElement) { mine = false; closeRef.current?.() } }
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      alive = false
      document.removeEventListener('fullscreenchange', onFs)
      html.classList.remove('ifs-open')
      if (mine && document.fullscreenElement) { try { document.exitFullscreen?.().catch?.(() => {}) } catch { /* */ } }
    }
  }, [])

  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
    trapTab(e, rootRef.current)
  }

  const st = iftarScreenState(secs, maghrib)
  let left = 0
  if (st.phase === 'wait') {   // saat dəyişən gecə (yay/qış vaxtı) — real qalan müddət
    const now = Date.now()
    left = st.secsLeft + dstShiftMs(tz, now, now + st.secsLeft * 1000) / 1000
  }
  const status = st.phase === 'iftar' ? t.now : st.phase === 'passed' ? t.passed : ''

  return createPortal(
    <div className={`ifs is-${st.phase}`} role="dialog" aria-modal="true" aria-labelledby="ifs-h" ref={rootRef} onKeyDown={onKey} data-testid="iftar-screen" data-phase={st.phase}>
      <header className="ifs__top">
        <div>
          <h2 id="ifs-h" className="ifs__title" tabIndex={-1} ref={headRef}>{t.title}</h2>
          {city && <p className="ifs__city">{city}</p>}
        </div>
        <button type="button" className="ifs__x" onClick={onClose} aria-label={t.close} title={t.close} data-testid="iftar-close"><Icon name="close" size={22} /></button>
      </header>

      <div className="ifs__body">
        <p className="ui-sr-only" role="status">{status}</p>
        {st.phase === 'unknown' && <p className="ifs__label">{t.wait}</p>}
        {st.phase === 'wait' && (
          <>
            <p className="ifs__label" id="ifs-left">{t.left}</p>
            <p className="ifs__count ui-num" dir="ltr" role="timer" aria-labelledby="ifs-left" data-testid="iftar-count">{formatCountdown(left)}</p>
          </>
        )}
        {status && <p className="ifs__now" aria-hidden="true">{status}</p>}
        {st.phase !== 'unknown' && <p className="ifs__at">{pickUi(PRAYER_NAMES.maghrib, lang, 'en')} <b className="ui-num" dir="ltr">{maghrib}</b></p>}
        {status && dua && (
          <figure className="ifs__dua" data-testid="iftar-dua">
            <h3 className="ifs__dua-h">{t.dua}</h3>
            <p className="ifs__ar" lang="ar" dir="rtl">{dua.ar}</p>
            {lang !== 'ar' && dua.translit && <p className="ifs__tl">{pickUi(dua.translit, lang, 'en')}</p>}
            {lang !== 'ar' && dua.text && <p className="ifs__tr">{pickUi(dua.text, lang, 'en')}</p>}
            <figcaption className="ifs__src">{pickUi(dua.src, lang, 'en')}</figcaption>
          </figure>
        )}
      </div>
      <p className="ifs__wake">{awake === 'on' ? t.awake : t.sleep}</p>
    </div>,
    document.body,
  )
}
