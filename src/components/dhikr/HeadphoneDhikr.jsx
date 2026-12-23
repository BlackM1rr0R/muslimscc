// ═══════════════════════════════════════════════════════
// HeadphoneDhikr — «Qulaqlıq düyməsi ilə say» (/dhikr, «Zikr seçimi» rejimi)
//
// • Telefon cibdə, ekran sönülü ola bilər: qulaqlığın play/pause, növbəti, əvvəlki düyməsinin hər basışı
//   cari zikrə bir əlavə edir (onPress — DhikrPage-in handleTap-i; say, jurnal, hədəf məntiqi eynidir).
// • Media Session düymələri yalnız oxunan səs varkən verir: «Başla»-da (istifadəçi jesti) demək olar ki,
//   səssiz dövri WAV oxunur (./headphoneSession.js). Hər 33-də və hədəfdə yumşaq zəng (WebAudio), mümkünsə titrəmə.
// • Başqa pleyer (Quran qiraəti, radio, azan) oxuyursa — utils/mediaBusy — başlamırıq, düymələr üçün dalaşmırıq.
//   İşləyərkən başqa pleyer sessiyanı götürsə (metadata artıq bizim deyil) — dayanırıq, onun düymələrinə toxunmuruq.
// • «Dayandır», rejim dəyişəndə və səhifədən çıxanda hər şey buraxılır (düymələr, səs, Blob URL, AudioContext).
//   Rejim açıq deyilsə heç nə sayılmır (düymələr yalnız işləyərkən qoşulur, köhnə düymə heç nə etmir).
// • Media Session yoxdursa — izah göstərilir, «Başla» gizlənir. Dəstək yalnız mount-dan sonra yoxlanır (prerender = ilk render).
// • Dini mətn yoxdur: zikrin adı və sayı səhifədəkindən gəlir.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import { isMediaBusy, trackMedia } from '../../utils/mediaBusy'
import { pickUi } from '../../utils/uiText'
import { ACTIONS, chimeFor, makeQuietWav, mediaSessionSupported, playChime } from './headphoneSession'

const TXT = {
  title: { az: 'Qulaqlıq düyməsi ilə say', en: 'Count with headphone button', ru: 'Считать кнопкой наушников', ar: 'العدّ بزر السمّاعة', tr: 'Kulaklık düğmesiyle say' },
  lead: {
    az: 'Telefon cibinizdə qala bilər, ekran sönə bilər: qulaqlığın oxut/dayandır düyməsinin hər basışı cari zikrə bir əlavə edir. Hər 33-də və hədəfdə yumşaq zəng çalınır.',
    en: 'Your phone can stay in your pocket with the screen off: each press of the play/pause button on your headphones adds one to the current dhikr. A soft chime sounds every 33 and at the target.',
    ru: 'Телефон может лежать в кармане с выключенным экраном: каждое нажатие кнопки воспроизведения/паузы на наушниках добавляет единицу к текущему зикру. Каждые 33 и на цели звучит мягкий сигнал.',
    ar: 'يمكن أن يبقى الهاتف في جيبك والشاشة مطفأة: كل ضغطة على زر التشغيل/الإيقاف في السمّاعة تضيف واحدًا إلى الذكر الحالي. ويُسمع رنين خفيف كل 33 وعند بلوغ الهدف.',
    tr: 'Telefon cebinizde, ekran kapalı kalabilir: kulaklığın oynat/duraklat düğmesine her basış geçerli zikre bir ekler. Her 33’te ve hedefte yumuşak bir zil çalar.',
  },
  start: { az: 'Başla', en: 'Start', ru: 'Начать', ar: 'ابدأ', tr: 'Başla' },
  stop: { az: 'Dayandır', en: 'Stop', ru: 'Остановить', ar: 'إيقاف', tr: 'Durdur' },
  resume: { az: 'Davam et', en: 'Resume', ru: 'Продолжить', ar: 'متابعة', tr: 'Devam et' },
  on: { az: 'Qulaqlıq düyməsi gözlənilir', en: 'Listening for the headphone button', ru: 'Ожидается кнопка наушников', ar: 'في انتظار زر السمّاعة', tr: 'Kulaklık düğmesi bekleniyor' },
  paused: { az: 'Səs sistem tərəfindən dayandırıldı (məsələn, zəng). Davam etmək üçün qulaqlıq düyməsini və ya «Davam et»-i basın.', en: 'The sound was paused by the system (for example, a call). Press the headphone button or Resume to continue.', ru: 'Звук приостановлен системой (например, звонком). Нажмите кнопку наушников или «Продолжить».', ar: 'أوقف النظام الصوت مؤقتًا (مثل مكالمة). اضغط زر السمّاعة أو «متابعة» للاستمرار.', tr: 'Ses sistem tarafından duraklatıldı (örneğin bir arama). Devam etmek için kulaklık düğmesine veya «Devam et»e basın.' },
  busy: { az: 'Saytda başqa səs oxunur (məsələn, Quran qiraəti). Əvvəlcə onu dayandırın, sonra başlayın.', en: 'Another sound is playing on the site (for example, a Quran recitation). Stop it first, then start.', ru: 'На сайте играет другой звук (например, чтение Корана). Сначала остановите его, затем начните.', ar: 'يُشغَّل صوت آخر في الموقع (مثل تلاوة القرآن). أوقفه أولًا ثم ابدأ.', tr: 'Sitede başka bir ses çalıyor (örneğin Kur’an tilaveti). Önce onu durdurun, sonra başlayın.' },
  taken: { az: 'Başqa pleyer qulaqlıq düymələrini götürdü — sayma dayandı.', en: 'Another player took over the headphone buttons — counting has stopped.', ru: 'Другой проигрыватель перехватил кнопки наушников — счёт остановлен.', ar: 'تولّى مشغّل آخر أزرار السمّاعة — توقّف العدّ.', tr: 'Başka bir oynatıcı kulaklık düğmelerini aldı — sayma durdu.' },
  failed: { az: 'Brauzer səsi başlatmağa icazə vermədi. «Başla»-ya yenidən basın.', en: 'The browser did not allow the sound to start. Tap Start again.', ru: 'Браузер не разрешил запустить звук. Нажмите «Начать» ещё раз.', ar: 'لم يسمح المتصفح ببدء الصوت. اضغط «ابدأ» مرة أخرى.', tr: 'Tarayıcı sesin başlamasına izin vermedi. «Başla»ya yeniden basın.' },
  stopped: { az: 'Dayandırıldı.', en: 'Stopped.', ru: 'Остановлено.', ar: 'تم الإيقاف.', tr: 'Durduruldu.' },
  // lang-ok[Chrome]: brauzerin adı tərcümə olunmur
  unsupported: { az: 'Bu brauzer saytlara qulaqlıq düymələrindən istifadə etməyə imkan vermir, ona görə bu rejim gizlədilib. Android-də Chrome ilə yoxlayın.', en: 'This browser does not let websites use the headphone buttons, so this mode is hidden. Try Chrome on Android.', ru: 'Этот браузер не позволяет сайтам использовать кнопки наушников, поэтому режим скрыт. Попробуйте Chrome на Android.', ar: 'لا يتيح هذا المتصفح للمواقع استخدام أزرار السمّاعة، لذا أُخفي هذا الوضع. جرّب Chrome على أندرويد.', tr: 'Bu tarayıcı sitelerin kulaklık düğmelerini kullanmasına izin vermiyor, bu yüzden bu mod gizlendi. Android’de Chrome ile deneyin.' },
  note: {
    az: 'Ən yaxşı Android-də Chrome ilə işləyir. iPhone-da bəzi qulaqlıqlar düymə basışını brauzerə ötürməyə bilər. Brauzer bağlananda sayma dayanır. İşləyərkən qulaqlıq düymələri bağlı qalsın deyə demək olar ki, eşidilməyən səs oxunur.', // lang-ok[Chrome,iPhone]: brauzer və cihaz adları
    en: 'Works best with Chrome on Android. On iPhone some headphones may not send the button press to the browser. Counting stops if the browser is closed. While it runs, a near-silent sound plays to keep the headphone buttons connected.',
    ru: 'Лучше всего работает в Chrome на Android. На iPhone некоторые наушники могут не передавать нажатие браузеру. Если закрыть браузер, счёт остановится. Пока режим работает, играет почти неслышный звук, чтобы кнопки наушников оставались подключены.', // lang-ok[Chrome,iPhone]: brauzer və cihaz adları
    ar: 'يعمل بأفضل شكل مع Chrome على أندرويد. على iPhone قد لا ترسل بعض السمّاعات ضغطة الزر إلى المتصفح. يتوقف العدّ إذا أُغلق المتصفح. أثناء التشغيل يُشغَّل صوت شبه صامت لإبقاء أزرار السمّاعة متصلة.', // lang-ok[Chrome,iPhone]: brauzer və cihaz adları
    tr: 'En iyi Android’de Chrome ile çalışır. iPhone’da bazı kulaklıklar düğmeye basışı tarayıcıya iletmeyebilir. Tarayıcı kapanırsa sayma durur. Çalışırken kulaklık düğmeleri bağlı kalsın diye neredeyse duyulmayan bir ses çalar.',
  },
}
const tx = (o, lang) => pickUi(o, lang, 'en')

export default function HeadphoneDhikr({ lang = 'az', name = '', count = 0, target = 33, onPress }) {
  const [support, setSupport] = useState(null)   // null — hələ yoxlanmayıb (prerender)
  const [state, setState] = useState('idle')     // idle | on | paused | busy | taken | failed | stopped
  const pressRef = useRef(onPress)
  pressRef.current = onPress
  const sess = useRef(null)                      // { el, url, ac, meta, timer }
  const pressed = useRef(false)                  // son say dəyişikliyi qulaqlıqdan gəlib
  const queued = useRef(0)                       // say yenilənməmiş gələn basışlar (bir kadrda iki basış itməsin)
  const info = useRef({ name, count, target, lang })
  info.current = { name, count, target, lang }
  // Düymə dəyişəndə (Başla ↔ Dayandır) fokus itməsin: istifadəçi basdığı yerin əvəzinə keçir
  const startRef = useRef(null)
  const stopRef = useRef(null)
  const moveFocus = useRef(false)

  useEffect(() => { setSupport(mediaSessionSupported()) }, [])

  // Kilid ekranındakı başlıq: zikrin adı və say
  const setMeta = useCallback(() => {
    const s = sess.current
    const ms = navigator.mediaSession
    if (!s || !ms) return
    const { name: n, count: c, target: tg } = info.current
    try {
      const meta = typeof window.MediaMetadata === 'function'
        ? new window.MediaMetadata({ title: n, artist: `${c} / ${tg}`, album: 'muslims.cc' })
        : null
      if (meta) { ms.metadata = meta; s.meta = meta }
    } catch { /* köhnə brauzer */ }
  }, [])

  // Hər şeyi burax. taken — sessiyanı başqası götürüb: onun düymələrinə və başlığına toxunma
  const release = useCallback((taken = false) => {
    const s = sess.current
    if (!s) return
    sess.current = null
    clearInterval(s.timer)
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : null
    if (ms && !taken) {
      for (const a of [...ACTIONS, 'stop']) { try { ms.setActionHandler(a, null) } catch { /* dəstəklənmir */ } }
      try { if (!s.meta || ms.metadata === s.meta) ms.metadata = null } catch { /* */ }
      try { ms.playbackState = 'none' } catch { /* */ }
    }
    try { s.el.pause(); s.el.removeAttribute('src'); s.el.load?.() } catch { /* */ }
    try { URL.revokeObjectURL(s.url) } catch { /* */ }
    try { s.ac?.close?.() } catch { /* */ }
    pressed.current = false
    queued.current = 0
  }, [])
  useEffect(() => () => release(), [release])

  const onAction = useCallback((action) => {
    const s = sess.current
    if (!s) return                                  // rejim bağlıdır — heç nə sayılmır
    if (action === 'stop') { release(); setState('stopped'); return }
    // Sistem səsi dayandırıbsa, ilk basış yalnız davam etdirir (saymır)
    if (s.el.paused) {
      s.el.play().then(() => setState('on')).catch(() => {})
      return
    }
    // Əvvəlki basışın sayı hələ render olunmayıb — növbəyə (handleTap köhnə sayı görərdi)
    if (pressed.current) { if (queued.current < 50) queued.current++; return }
    pressed.current = true
    pressRef.current?.()
  }, [release])

  const start = () => {
    if (sess.current) return
    moveFocus.current = true
    if (isMediaBusy()) { setState('busy'); return }
    let url = ''
    try { url = URL.createObjectURL(new Blob([makeQuietWav()], { type: 'audio/wav' })) } catch { setState('failed'); return }
    const el = new Audio()
    el.loop = true
    el.preload = 'auto'
    el.src = url
    // AudioContext jestin içində yaradılır (ekran sönəndə də zəng çala bilsin)
    let ac = null
    try { const AC = window.AudioContext || window.webkitAudioContext; ac = AC ? new AC() : null } catch { ac = null }
    const s = { el, url, ac, meta: null, timer: 0 }
    sess.current = s
    el.play().then(() => {
      if (sess.current !== s) return
      trackMedia(el)
      const ms = navigator.mediaSession
      for (const a of [...ACTIONS, 'stop']) { try { ms.setActionHandler(a, () => onAction(a)) } catch { /* bu əməl dəstəklənmir */ } }
      try { ms.playbackState = 'playing' } catch { /* */ }
      setMeta()
      // Sistem dayandırdı (zəng, başqa tətbiq) → «dayandırılıb»; yenidən oxuyanda → «işləyir»
      el.addEventListener('pause', () => { if (sess.current === s) setState('paused') })
      el.addEventListener('playing', () => { if (sess.current === s) { setState('on'); try { ms.playbackState = 'playing' } catch { /* */ } } })
      // Başqa pleyer sessiyanı götürdümü? (2 saniyədən bir, ucuz yoxlama)
      s.timer = setInterval(() => {
        if (sess.current !== s) return
        if (s.meta && ms.metadata !== s.meta) { release(true); setState('taken') }
      }, 2000)
      setState('on')
    }).catch(() => {
      if (sess.current === s) release()
      setState('failed')
    })
  }

  const stop = () => { moveFocus.current = true; release(); setState('stopped') }
  const resume = () => { const s = sess.current; s?.el.play().then(() => setState('on')).catch(() => setState('failed')) }

  // Say dəyişdi: kilid ekranını yenilə; qulaqlıq basışı idisə — 33-də və hədəfdə zəng (+ titrəmə)
  useEffect(() => {
    if (!sess.current) return
    setMeta()
    if (!pressed.current) return
    pressed.current = false
    const kind = chimeFor(count, target)
    if (kind) {
      playChime(sess.current.ac, kind)
      try { navigator.vibrate?.(kind === 'done' ? [80, 60, 80] : 60) } catch { /* dəstəklənmir */ }
    }
    // Növbədəki basış — indi təzə sayla (pressRef bu renderin handleTap-idir)
    if (queued.current > 0) { queued.current--; pressed.current = true; pressRef.current?.() }
  }, [count, target, name, setMeta])

  const running = state === 'on' || state === 'paused'
  useEffect(() => {
    if (!moveFocus.current) return
    const el = running ? stopRef.current : startRef.current
    // Basılan düymə artıq yoxdursa (DOM-dan çıxıb) — fokus yeni düyməyə
    if (el && (!document.activeElement || document.activeElement === document.body)) el.focus()
    if (el) moveFocus.current = false
  }, [running])
  const msg = state === 'on' ? tx(TXT.on, lang)
    : state === 'paused' ? tx(TXT.paused, lang)
      : state === 'busy' ? tx(TXT.busy, lang)
        : state === 'taken' ? tx(TXT.taken, lang)
          : state === 'failed' ? tx(TXT.failed, lang)
            : state === 'stopped' ? tx(TXT.stopped, lang) : ''

  return (
    <section className={`hpd${running ? ' is-on' : ''}`} aria-labelledby="hpd-h" data-testid="hp-dhikr" data-state={support === false ? 'unsupported' : state}>
      <h3 id="hpd-h" className="hpd__h"><Icon name="headphones" size={18} /> {tx(TXT.title, lang)}</h3>
      {support === false ? (
        <p className="hpd__note" data-testid="hp-unsupported">{tx(TXT.unsupported, lang)}</p>
      ) : (
        <>
          <p className="hpd__lead">{tx(TXT.lead, lang)}</p>
          <div className="hpd__row">
            {running ? (
              <>
                <button ref={stopRef} type="button" className="ui-btn ui-btn--primary ui-btn--sm hpd__btn" onClick={stop} data-testid="hp-stop">
                  <Icon name="stop" className="ui-btn__icon" /> {tx(TXT.stop, lang)}
                </button>
                {state === 'paused' && (
                  <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm hpd__btn" onClick={resume} data-testid="hp-resume">
                    <Icon name="play" className="ui-btn__icon" /> {tx(TXT.resume, lang)}
                  </button>
                )}
                <span className="hpd__count ui-num" dir="ltr" data-testid="hp-count">{count} / {target}</span>
              </>
            ) : (
              <button ref={startRef} type="button" className="ui-btn ui-btn--secondary ui-btn--sm hpd__btn" onClick={start} disabled={support !== true} data-testid="hp-start">
                <Icon name="play" className="ui-btn__icon" /> {tx(TXT.start, lang)}
              </button>
            )}
          </div>
          {/* Vəziyyət həmişə render olunur (boş role="alert" yox — role="status", mətn yoxdursa gizli) */}
          <p className={`hpd__status${msg ? '' : ' ui-sr-only'}`} role="status" aria-live="polite" data-testid="hp-status">{msg}</p>
          <p className="hpd__note">{tx(TXT.note, lang)}</p>
        </>
      )}
    </section>
  )
}
