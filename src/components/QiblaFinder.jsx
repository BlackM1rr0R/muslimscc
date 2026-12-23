// ═══════════════════════════════════════════════════════
// QiblaFinder (v7.4) — ekrana baxmadan qiblə: səs + titrəmə + ekran oxuyucu (/qibla, kompasın altında)
//
//   <QiblaFinder lang qibla headingRef hasOrient needsPermission checked onRequestPermission onAlt />
//
// • Kompas bucağı QiblaPage-in öz sensor kodundan gəlir (headingRef — hamarlanmış bucaq;
//   iOS requestPermission, Android deviceorientationabsolute — səhifədə).
// • Qibləyə yaxınlaşdıqca nəbzlər tezləşir (navigator.vibrate, olan yerdə) və yumşaq ton yüksəlir
//   (Web Audio, fayl yoxdur); qulaqlıqda ton dönüləcək tərəfdən gəlir. ±3° — yumşaq zəng + bir uzun nəbz.
// • aria-live: «40° sola dönün» … «Qibləyə üz tutmusunuz» — seyrəldilmiş (utils/qiblaPulse → shouldAnnounce).
// • Yalnız istifadəçi başladanda işləyir; vərəq gizlənəndə dayanır; işləyərkən ekran sönmür (useWakeLock).
// • Sensor yoxdursa (masaüstü) — telefon lazım olduğunu deyir, xəritə və ulduz üsullarını təklif edir.
// Saf məntiq: utils/qiblaPulse.js (tests/unit/qibla-pulse.test.js)
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { pickUi } from '../utils/uiText'
import useWakeLock from '../hooks/useWakeLock'
import { signedOff, nextAligned, guideGap, toneHz, tonePan, guideVibe, guideCue, shouldAnnounce, blip, chime } from '../utils/qiblaPulse'

const T = {
  az: {
    title: 'Ekrana baxmadan qiblə', lead: 'Səs və titrəmə yol göstərir: qibləyə döndükcə nəbzlər tezləşir, ton yüksəlir. Qibləyə üz tutanda yumşaq zəng çalınır. Ekran oxuyucu ilə və qaranlıqda da işləyir.',
    start: 'Səsli bələdçini başlat', stop: 'Səsli bələdçini dayandır', hold: 'Telefonu qarşınızda üfüqi tutun və yerinizdə yavaş-yavaş dönün.',
    phones: 'Qulaqlıqla ton dönməli olduğunuz tərəfdən gəlir.', sound: 'Səs', noVibe: 'Bu brauzer titrəyə bilmir — yalnız səs.',
    left: (n) => `${n}° sola dönün`, right: (n) => `${n}° sağa dönün`, behind: 'Qiblə arxanızdadır — geri dönün', aligned: 'Qibləyə üz tutmusunuz',
    waiting: 'Kompas gözlənilir…', noReading: 'Kompasdan məlumat gəlmir — bu cihazda kompas sensoru olmaya bilər. Bələdçi dayandı.', stopped: 'Səsli bələdçi dayandı.',
    denied: 'Kompasa icazə verilmədi. Brauzerin ayarlarında icazə verib yenidən cəhd edin.',
    noSensorTitle: 'Bunun üçün telefon lazımdır', noSensor: 'Səsli bələdçi telefonun və ya planşetin kompas sensoru ilə işləyir. Bu cihazda qibləni xəritə və ya ulduzlarla tapın.',
    map: 'Xəritədə göstər', stars: 'Ulduzlarla tap',
  },
  en: {
    title: 'Qibla without looking', lead: 'Sound and vibration guide you: the pulses quicken and the tone rises as you turn towards the qibla. A soft chime sounds when you face it. Works with a screen reader and in the dark.',
    start: 'Start the sound guide', stop: 'Stop the sound guide', hold: 'Hold the phone flat in front of you and turn slowly on the spot.',
    phones: 'With headphones, the tone comes from the side you should turn to.', sound: 'Sound', noVibe: 'This browser cannot vibrate — sound only.',
    left: (n) => `Turn left ${n}°`, right: (n) => `Turn right ${n}°`, behind: 'The qibla is behind you — turn around', aligned: 'You are facing the qibla',
    waiting: 'Waiting for the compass…', noReading: 'No reading from the compass — this device may have no compass sensor. The guide has stopped.', stopped: 'The sound guide has stopped.',
    denied: 'Access to the compass was not allowed. Allow it in the browser settings and try again.',
    noSensorTitle: 'This needs a phone', noSensor: 'The sound guide uses the compass sensor of a phone or tablet. On this device, find the qibla with the map or the stars.',
    map: 'Show on the map', stars: 'Find it by the stars',
  },
  ru: {
    title: 'Кибла не глядя на экран', lead: 'Звук и вибрация ведут вас: чем ближе к кибле, тем чаще импульсы и выше тон. Когда вы обращены к кибле, звучит мягкий звон. Работает с экранным диктором и в темноте.',
    start: 'Включить звуковой гид', stop: 'Выключить звуковой гид', hold: 'Держите телефон горизонтально перед собой и медленно поворачивайтесь на месте.',
    phones: 'В наушниках тон звучит с той стороны, куда нужно повернуться.', sound: 'Звук', noVibe: 'Этот браузер не умеет вибрировать — только звук.',
    left: (n) => `Поверните налево на ${n}°`, right: (n) => `Поверните направо на ${n}°`, behind: 'Кибла позади вас — развернитесь', aligned: 'Вы обращены к кибле',
    waiting: 'Ожидание компаса…', noReading: 'Компас не передаёт данные — возможно, в этом устройстве нет датчика компаса. Гид остановлен.', stopped: 'Звуковой гид остановлен.',
    denied: 'Доступ к компасу не разрешён. Разрешите его в настройках браузера и попробуйте снова.',
    noSensorTitle: 'Для этого нужен телефон', noSensor: 'Звуковой гид работает с датчиком компаса телефона или планшета. На этом устройстве найдите киблу по карте или по звёздам.',
    map: 'Показать на карте', stars: 'Найти по звёздам',
  },
  tr: {
    title: 'Ekrana bakmadan kıble', lead: 'Ses ve titreşim size yol gösterir: kıbleye döndükçe vuruşlar sıklaşır, ton yükselir. Kıbleye yöneldiğinizde yumuşak bir zil çalar. Ekran okuyucuyla ve karanlıkta da çalışır.',
    start: 'Sesli rehberi başlat', stop: 'Sesli rehberi durdur', hold: 'Telefonu önünüzde yatay tutun ve olduğunuz yerde yavaşça dönün.',
    phones: 'Kulaklıkla ton, dönmeniz gereken taraftan gelir.', sound: 'Ses', noVibe: 'Bu tarayıcı titreşemiyor — yalnızca ses.',
    left: (n) => `${n}° sola dönün`, right: (n) => `${n}° sağa dönün`, behind: 'Kıble arkanızda — geri dönün', aligned: 'Kıbleye yöneldiniz',
    waiting: 'Pusula bekleniyor…', noReading: 'Pusuladan veri gelmiyor — bu cihazda pusula sensörü olmayabilir. Rehber durdu.', stopped: 'Sesli rehber durdu.',
    denied: 'Pusulaya izin verilmedi. Tarayıcı ayarlarından izin verip tekrar deneyin.',
    noSensorTitle: 'Bunun için telefon gerekir', noSensor: 'Sesli rehber telefonun veya tabletin pusula sensörüyle çalışır. Bu cihazda kıbleyi harita ya da yıldızlarla bulun.',
    map: 'Haritada göster', stars: 'Yıldızlarla bul',
  },
  ar: {
    title: 'القبلة دون النظر إلى الشاشة', lead: 'يرشدك الصوت والاهتزاز: كلما اتجهت نحو القبلة تسارعت النبضات وارتفعت النغمة، وحين تستقبلها يُسمع رنين لطيف. يعمل مع قارئ الشاشة وفي الظلام.',
    start: 'ابدأ الدليل الصوتي', stop: 'أوقف الدليل الصوتي', hold: 'أمسك الهاتف أفقيًا أمامك ودُر في مكانك ببطء.',
    phones: 'مع السماعات تأتي النغمة من الجهة التي ينبغي أن تستدير إليها.', sound: 'الصوت', noVibe: 'هذا المتصفح لا يستطيع الاهتزاز — الصوت فقط.',
    left: (n) => `استدر يسارًا ${n}°`, right: (n) => `استدر يمينًا ${n}°`, behind: 'القبلة خلفك — استدر إلى الخلف', aligned: 'أنت مستقبل القبلة',
    waiting: 'في انتظار البوصلة…', noReading: 'لا تصل قراءات من البوصلة — قد لا يحتوي هذا الجهاز على مستشعر بوصلة. توقف الدليل.', stopped: 'توقف الدليل الصوتي.',
    denied: 'لم يُسمح بالوصول إلى البوصلة. اسمح به من إعدادات المتصفح ثم حاول مجددًا.',
    noSensorTitle: 'يحتاج هذا إلى هاتف', noSensor: 'يعمل الدليل الصوتي بمستشعر البوصلة في الهاتف أو الجهاز اللوحي. على هذا الجهاز اعرف القبلة بالخريطة أو بالنجوم.',
    map: 'اعرضها على الخريطة', stars: 'اعرفها بالنجوم',
  },
}

const NO_READING_MS = 4000

function cueText(t, cue) {
  if (!cue) return ''
  if (cue.kind === 'aligned') return t.aligned
  if (cue.kind === 'behind') return t.behind
  return cue.kind === 'left' ? t.left(cue.deg) : t.right(cue.deg)
}

function vibrate(p) { try { navigator.vibrate?.(p) } catch { /* dəstəklənmir */ } }

export default function QiblaFinder({ lang = 'az', qibla, headingRef, hasOrient, needsPermission, checked, onRequestPermission, onAlt }) {
  const t = pickUi(T, lang, 'en')
  const [on, setOn] = useState(false)
  const [say, setSay] = useState('')
  const [cue, setCue] = useState(null)        // görünən vəziyyət (elanla eyni anda yenilənir)
  const [sound, setSound] = useState(true)
  const [err, setErr] = useState('')
  const [canVibe, setCanVibe] = useState(true)
  const ctxRef = useRef(null)
  const qRef = useRef(qibla)
  const soundRef = useRef(sound)
  useEffect(() => { qRef.current = qibla }, [qibla])
  useEffect(() => { soundRef.current = sound }, [sound])
  useEffect(() => { setCanVibe(typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') }, [])
  useWakeLock(on)

  const stop = useCallback((msg) => {
    setOn(false)
    setCue(null)
    if (msg) setSay(msg)
    try { ctxRef.current?.suspend?.() } catch { /* */ }
  }, [])

  // Əsas dövr — yalnız istifadəçi başladanda
  useEffect(() => {
    if (!on) return undefined
    let timer = 0, live = true, aligned = false, last = null
    const t0 = Date.now()
    const step = () => {
      if (!live) return
      const h = headingRef?.current
      const s = signedOff(qRef.current, h)
      if (s == null) {
        if (Date.now() - t0 > NO_READING_MS) { stop(t.noReading); return }
        timer = setTimeout(step, 300)
        return
      }
      const was = aligned
      aligned = nextAligned(was, s)
      const ctx = soundRef.current ? ctxRef.current : null
      if (aligned && !was) {
        vibrate(guideVibe(0))
        try { chime(ctx) } catch { /* səs yoxdur */ }
      }
      const c = guideCue(s, aligned)
      const now = Date.now()
      if (shouldAnnounce(last, c, now)) {
        last = { ...c, at: now }
        setSay(cueText(t, c))
        setCue(c)
      }
      if (aligned) { timer = setTimeout(step, 250); return }
      try { blip(ctx, toneHz(s), tonePan(s)) } catch { /* səs yoxdur */ }
      vibrate(guideVibe(s))
      timer = setTimeout(step, guideGap(s))
    }
    setSay(t.waiting)
    step()
    const onVis = () => { if (document.visibilityState === 'hidden') stop() }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pagehide', onVis)
    return () => {
      live = false
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pagehide', onVis)
      vibrate(0)
    }
  }, [on, headingRef, stop, t])

  useEffect(() => () => { try { ctxRef.current?.close?.() } catch { /* */ } }, [])

  const start = async () => {
    setErr('')
    // Səs konteksti toxunuşun İÇİNDƏ yaradılır (iOS / Chrome avtomatik səs qaydası)
    if (!ctxRef.current) {
      try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctxRef.current = new AC() } catch { /* səs yoxdur */ }
    }
    try { ctxRef.current?.resume?.() } catch { /* */ }
    if (needsPermission && onRequestPermission) {
      const ok = await onRequestPermission()
      if (!ok) { setErr(t.denied); return }
    }
    setOn(true)
  }
  const toggle = () => { if (on) stop(t.stopped); else start() }

  const noSensor = checked && !hasOrient && !needsPermission
  if (noSensor) {
    return (
      <section className="qfind qfind--none ui-card ui-card--sunken" aria-labelledby="qfind-title" data-testid="qibla-finder">
        <h2 id="qfind-title" className="qfind__title"><Icon name="volume" size={18} /> {t.title}</h2>
        <p className="qfind__none-title"><b>{t.noSensorTitle}</b></p>
        <p className="qfind__lead" data-testid="qfind-nosensor">{t.noSensor}</p>
        <div className="qfind__alts">
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => onAlt?.('map')} data-testid="qfind-alt-map">
            <Icon name="globe" className="ui-btn__icon" /> {t.map}
          </button>
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => onAlt?.('stars')} data-testid="qfind-alt-stars">
            <Icon name="star" className="ui-btn__icon" /> {t.stars}
          </button>
        </div>
      </section>
    )
  }

  const near = cue ? (cue.kind === 'aligned' ? 1 : 1 - cue.deg / 180) : 0
  return (
    <section className={`qfind ui-card ui-card--sunken${on ? ' is-on' : ''}${cue?.kind === 'aligned' ? ' is-aligned' : ''}`} aria-labelledby="qfind-title" data-testid="qibla-finder">
      <h2 id="qfind-title" className="qfind__title"><Icon name="volume" size={18} /> {t.title}</h2>
      <p className="qfind__lead">{t.lead}</p>
      <button type="button" className={`ui-btn ui-btn--lg ui-btn--block qfind__btn ${on ? 'ui-btn--secondary' : 'ui-btn--primary'}`} onClick={toggle} data-testid="qfind-toggle">
        <Icon name={on ? 'stop' : 'play'} className="ui-btn__icon" /> {on ? t.stop : t.start}
      </button>
      <div className="qfind__meter" aria-hidden="true"><span style={{ '--k': near }} /></div>
      <p className="qfind__say" role="status" aria-live="polite" aria-atomic="true" data-testid="qfind-say" data-kind={cue?.kind || ''}>{say}</p>
      {err && <p className="qfind__err" data-testid="qfind-err">{err}</p>}
      <div className="qfind__opts">
        <label className="qfind__check"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> {t.sound}</label>
      </div>
      <ul className="qfind__tips">
        <li>{t.hold}</li>
        <li>{t.phones}</li>
        {!canVibe && <li>{t.noVibe}</li>}
      </ul>
    </section>
  )
}
