// ═══════════════════════════════════════════════════════
// DawnClock — «Sübh çırağı»: yataq başı rejimi (/prayer, «Sübh çırağı» kartından)
//
//   <DawnClock fajr={{ at: 1766460000000, hm: '06:31' }} tz="Asia/Baku" lang="az" onClose={() => …} />
//
// • Tam ekran, gecə — qara fon və çox tutqun tünd qırmızı saat (göz qamaşmasın); altında növbəti sübh.
// • Sübhdən N dəqiqə əvvəl (10 / 20 / 30, susmaya görə 20) bütün ekran yavaş-yavaş işıqlanır:
//   tünd qırmızı → kəhrəba → yumşaq ağ (utils/dawn: smoothstep əyrisi). Hərəkət azaldılıbsa — 6 pillə.
// • Sübh vaxtı: yumşaq zəng (WebAudio ilə sintez, fayl yoxdur) — dəqiqədə bir, ən çox 5 dəfə,
//   «Oyandım» basılana qədər; «Yalnız işıq» seçilibsə səs yoxdur. Saytın əzan səsi (utils/azanAudio)
//   burada çalınmır: tam əzandır (qısa deyil), yuxudan oyadan siqnal kimi işlətmirik.
// • Ekran sönməsin — Screen Wake Lock (hooks/useWakeLock); səhifə açıq qalmalı, telefon şarjda olmalıdır.
// • Ekrana toxunuş — ayarlar (10 s sonra özü gizlənir); iri «Oyandım» düyməsi rejimi bitirir.
// • Brauzerin <dialog>-u: fokus tələsi, Esc, telefonda Geri (useBackToClose); bağlananda fokus açan düyməyə.
// • Ayarlar (dəqiqə, səs) cihazda saxlanır (muslim_cc_dawn_clock) — mount-dan sonra oxunur.
// • Dini mətn yoxdur.
// Stillər: src/styles/DawnClock.css
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import useWakeLock from '../../hooks/useWakeLock'
import { useReduced } from '../../motion/reduced'
import { useBackToClose } from '../../utils/useBackToClose'
import { pickUi } from '../../utils/uiText'
import { LEADS, DEFAULT_LEAD, dawnLevel, dawnStage, dawnColors } from '../../utils/dawn'
import '../../styles/DawnClock.css'

const T = {
  az: {
    title: 'Sübh çırağı', clock: 'İndiki vaxt', fajr: (t) => `Sübh: ${t}`,
    lightAt: (t) => `İşıqlanma başlayır: ${t}`, brightening: 'Ekran sübhə doğru işıqlanır', fajrNow: 'Sübh vaxtı girdi',
    tap: 'Ayarlar üçün ekrana toxunun', settings: 'Ayarlar', lead: 'İşıqlanma sübhdən nə qədər əvvəl başlasın',
    min: (n) => `${n} dəq`, sound: 'Sübh vaxtında', chime: 'Yumşaq zəng səsi', lightOnly: 'Yalnız işıq',
    test: 'Səsi yoxla', awake: 'Oyandım', close: 'Bağla', hide: 'Ayarları gizlət',
    keep: 'Səhifəni açıq saxlayın və telefonu şarja qoyun. Ekran sönmür, amma çox tutqun qalır.',
    noWake: 'Bu brauzer ekranı açıq saxlaya bilmir — telefonun avtomatik kilidini söndürün.',
    reduced: 'Hərəkət azaldılıb — işıq pillə-pillə artır.',
  },
  en: {
    title: 'Dawn light clock', clock: 'Current time', fajr: (t) => `Fajr: ${t}`,
    lightAt: (t) => `The light starts rising at ${t}`, brightening: 'The screen is brightening towards Fajr', fajrNow: 'It is Fajr time',
    tap: 'Tap anywhere for settings', settings: 'Settings', lead: 'Start brightening before Fajr',
    min: (n) => `${n} min`, sound: 'At Fajr time', chime: 'Soft chime', lightOnly: 'Light only',
    test: 'Test the chime', awake: 'I’m awake', close: 'Close', hide: 'Hide settings',
    keep: 'Keep this page open and the phone on its charger. The screen stays on, very dim.',
    noWake: 'This browser cannot keep the screen on — turn off auto-lock in the phone settings.',
    reduced: 'Motion is reduced — the light rises in steps.',
  },
  ru: {
    title: 'Рассветный ночник', clock: 'Текущее время', fajr: (t) => `Фаджр: ${t}`,
    lightAt: (t) => `Свет начнёт разгораться в ${t}`, brightening: 'Экран светлеет к Фаджру', fajrNow: 'Наступило время Фаджра',
    tap: 'Коснитесь экрана, чтобы открыть настройки', settings: 'Настройки', lead: 'За сколько до Фаджра начинать светлеть',
    min: (n) => `${n} мин`, sound: 'Во время Фаджра', chime: 'Мягкий звон', lightOnly: 'Только свет',
    test: 'Проверить звук', awake: 'Я проснулся', close: 'Закрыть', hide: 'Скрыть настройки',
    keep: 'Не закрывайте страницу и поставьте телефон на зарядку. Экран не гаснет, но остаётся очень тусклым.',
    noWake: 'Этот браузер не может удерживать экран включённым — отключите автоблокировку в настройках телефона.',
    reduced: 'Движение уменьшено — свет усиливается ступенями.',
  },
  tr: {
    title: 'Sabah ışığı', clock: 'Şu anki saat', fajr: (t) => `Sabah: ${t}`,
    lightAt: (t) => `Aydınlanma başlıyor: ${t}`, brightening: 'Ekran sabaha doğru aydınlanıyor', fajrNow: 'Sabah vakti girdi',
    tap: 'Ayarlar için ekrana dokunun', settings: 'Ayarlar', lead: 'Aydınlanma sabahtan ne kadar önce başlasın',
    min: (n) => `${n} dk`, sound: 'Sabah vaktinde', chime: 'Yumuşak çan sesi', lightOnly: 'Sadece ışık',
    test: 'Sesi dene', awake: 'Uyandım', close: 'Kapat', hide: 'Ayarları gizle',
    keep: 'Bu sayfayı açık tutun ve telefonu şarja takın. Ekran kapanmaz, çok loş kalır.',
    noWake: 'Bu tarayıcı ekranı açık tutamıyor — telefonun otomatik kilidini kapatın.',
    reduced: 'Hareket azaltıldı — ışık adım adım artar.',
  },
  ar: {
    title: 'سراج الفجر', clock: 'الوقت الحالي', fajr: (t) => `الفجر: ${t}`,
    lightAt: (t) => `يبدأ الضوء في الازدياد: ${t}`, brightening: 'تتنوّر الشاشة شيئًا فشيئًا حتى الفجر', fajrNow: 'دخل وقت الفجر',
    tap: 'المس الشاشة لإظهار الإعدادات', settings: 'الإعدادات', lead: 'متى تبدأ الإضاءة قبل الفجر',
    min: (n) => (n === 10 ? '10 دقائق' : `${n} دقيقة`), sound: 'عند دخول الفجر', chime: 'رنين لطيف', lightOnly: 'الضوء فقط',
    test: 'جرّب الصوت', awake: 'استيقظت', close: 'إغلاق', hide: 'إخفاء الإعدادات',
    keep: 'أبقِ هذه الصفحة مفتوحة والهاتف على الشاحن. تبقى الشاشة مضاءة بإضاءة خافتة جدًا.',
    noWake: 'لا يستطيع هذا المتصفح إبقاء الشاشة مضاءة — أوقف القفل التلقائي من إعدادات الهاتف.',
    reduced: 'الحركة مخفّفة — يزداد الضوء على مراحل.',
  },
}

const PREFS = 'muslim_cc_dawn_clock'
const CHIME_EVERY = 60000, CHIME_MAX = 5, CHIME_WINDOW = 30 * 60000
const HIDE_AFTER = 10000
const RELATCH = 6 * 3600000, STALE = 90 * 60000

function readPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS) || '{}') || {}
    return { lead: LEADS.includes(p.lead) ? p.lead : DEFAULT_LEAD, sound: p.sound === 'light' ? 'light' : 'chime' }
  } catch { return { lead: DEFAULT_LEAD, sound: 'chime' } }
}
function savePrefs(p) {
  try { localStorage.setItem(PREFS, JSON.stringify(p)) } catch { /* yaddaş bağlıdır */ }
}

// Yumşaq zəng: üç sakit ton (qeyri-harmonik obertonlarla), uzun sönmə
let actx = null
function audioCtx() {
  try {
    if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C() }
    if (actx && actx.state === 'suspended') actx.resume().catch?.(() => {})
  } catch { actx = null }
  return actx
}
function chime() {
  const ac = audioCtx()
  if (!ac) return false
  try {
    const out = ac.createGain()
    out.gain.value = 0.12
    out.connect(ac.destination)
    const notes = [[659.25, 0], [523.25, 0.9], [783.99, 1.8]]
    for (const [f0, dt] of notes) {
      const t0 = ac.currentTime + 0.05 + dt
      for (const [mul, amp, dur] of [[1, 1, 3.2], [2.76, 0.28, 1.6], [5.4, 0.1, 0.8]]) {
        const o = ac.createOscillator(), g = ac.createGain()
        o.type = 'sine'
        o.frequency.value = f0 * mul
        g.gain.setValueAtTime(0.0001, t0)
        g.gain.exponentialRampToValueAtTime(amp, t0 + 0.04)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
        o.connect(g); g.connect(out)
        o.start(t0); o.stop(t0 + dur + 0.05)
      }
    }
    return true
  } catch { return false }
}

export default function DawnClock({ fajr, tz, lang = 'az', onClose }) {
  const t = pickUi(T, lang)
  const reduced = useReduced()
  const wake = useWakeLock(true)
  const dlg = useRef(null)
  const panel = useRef(null)
  const [now, setNow] = useState(() => Date.now())
  const [target, setTarget] = useState(fajr || null)
  const [prefs, setPrefs] = useState({ lead: DEFAULT_LEAD, sound: 'chime' })
  const [ui, setUi] = useState(true)
  const chimes = useRef({ n: 0, next: 0 })

  // onClose hər renderdə yeni ola bilər — effektlər (fokusun qaytarılması) yenidən qurulmasın deyə ref ilə
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])
  const close = useCallback(() => onCloseRef.current?.(), [])
  useBackToClose(true, close)

  // Dialoq: modal, Esc → bağla; bağlananda fokus açan düyməyə
  useEffect(() => {
    const d = dlg.current
    const opener = document.activeElement
    if (d && !d.open) { try { d.showModal() } catch { d.setAttribute('open', '') } }
    const onCancel = (e) => { e.preventDefault(); close() }
    d?.addEventListener('cancel', onCancel)
    return () => {
      d?.removeEventListener('cancel', onCancel)
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus()
    }
  }, [close])

  // Ayarlar və səs konteksti (istifadəçi düyməni basıb açıb — səs icazəsi var)
  useEffect(() => { setPrefs(readPrefs()); audioCtx() }, [])

  // Saat — hər saniyə
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  // Sübh vaxtı dəqiqləşəndə (sabahın vaxtı yükləndi) yenilə; sübh keçəndə «sabaha» atlama —
  // «Oyandım» basılana qədər sübh ekranı qalır (90 dəqiqədən çox keçibsə — yeni sübh)
  useEffect(() => {
    if (!fajr?.at) return
    setTarget(cur => {
      if (!cur?.at) return fajr
      if (Math.abs(fajr.at - cur.at) < RELATCH) return fajr.at === cur.at && fajr.hm === cur.hm ? cur : fajr
      return Date.now() > cur.at + STALE ? fajr : cur
    })
  }, [fajr])

  // Ayarlar 10 s toxunulmayanda gizlənir (istənilən düymə və ya toxunuş yenidən göstərir)
  useEffect(() => {
    if (!ui) return undefined
    let timer = 0
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => setUi(false), HIDE_AFTER) }
    const d = dlg.current
    arm()
    d?.addEventListener('pointerdown', arm)
    d?.addEventListener('keydown', arm)
    return () => { clearTimeout(timer); d?.removeEventListener('pointerdown', arm); d?.removeEventListener('keydown', arm) }
  }, [ui])

  // Ayarlar gizlənəndə fokus dialoqun özündə qalsın (gizlənən düymədə itməsin)
  useEffect(() => { if (!ui) dlg.current?.focus?.() }, [ui])

  const at = target?.at
  const level = at ? dawnLevel(now, at, prefs.lead, { stepped: reduced }) : 0
  const stage = at ? dawnStage(now, at, prefs.lead) : 'night'
  const col = useMemo(() => dawnColors(level), [level])

  // Sübh vaxtında zəng: dəqiqədə bir, ən çox 5 dəfə
  useEffect(() => {
    if (stage !== 'fajr' || prefs.sound !== 'chime' || !at || now - at > CHIME_WINDOW) return
    const c = chimes.current
    if (c.n >= CHIME_MAX || now < c.next) return
    c.n++
    c.next = now + CHIME_EVERY
    chime()
  }, [stage, prefs.sound, at, now])

  const fmt = useMemo(() => {
    try { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz || undefined }) } catch { return null }
  }, [tz])
  const hm = (ms) => {
    try { return fmt ? fmt.format(new Date(ms)) : new Date(ms).toTimeString().slice(0, 5) } catch { return '--:--' }
  }
  const time = hm(now)
  const status = !at ? '' : stage === 'fajr' ? t.fajrNow : stage === 'dawn' ? t.brightening : t.lightAt(hm(at - prefs.lead * 60000))

  const setPref = (p) => { const n = { ...prefs, ...p }; setPrefs(n); savePrefs(n) }
  const show = () => { audioCtx(); setUi(true) }
  useEffect(() => { if (ui) panel.current?.querySelector('button')?.focus?.() }, [ui])

  const onKey = (e) => {
    if (!ui && e.key !== 'Escape' && e.key !== 'Tab') { e.preventDefault(); show() }
  }

  return (
    <dialog ref={dlg} className={`dwn dwn--${stage}${reduced ? ' dwn--steps' : ''}`} aria-labelledby="dwn-ttl" tabIndex={-1}
      onKeyDown={onKey} dir={lang === 'ar' ? 'rtl' : undefined} data-testid="dawn-clock" data-stage={stage} data-level={level.toFixed(2)}
      style={{ '--dw-bg': col.bg, '--dw-glow': col.glow, '--dw-fg': col.fg, '--dw-sub': col.sub, '--dw-sub-bg': col.subBg }}>
      <h2 id="dwn-ttl" className="ui-sr-only">{t.title}</h2>
      {!ui && <button type="button" className="dwn__tap" onClick={show} aria-label={t.tap} data-testid="dawn-tap" />}

      <div className="dwn__face">
        <p className="dwn__time ui-num" dir="ltr" data-testid="dawn-time"><span className="ui-sr-only">{t.clock}: </span>{time}</p>
        {target?.hm && <p className="dwn__sub ui-num" data-testid="dawn-fajr">{t.fajr(target.hm)}</p>}
        <p className="dwn__sub" role="status" data-testid="dawn-status">{status}</p>
      </div>

      {stage !== 'night' && !ui && (
        <button type="button" className="dwn__awake" onClick={close} data-testid="dawn-awake">
          <Icon name="sun" size={26} /> {t.awake}
        </button>
      )}

      {ui && (
        <div className="dwn__panel" ref={panel} role="group" aria-label={t.settings} data-testid="dawn-panel">
          <fieldset className="dwn__field">
            <legend>{t.lead}</legend>
            <div className="dwn__seg" role="radiogroup" aria-label={t.lead}>
              {LEADS.map(n => (
                <button key={n} type="button" role="radio" aria-checked={prefs.lead === n} className={prefs.lead === n ? 'is-on' : ''}
                  onClick={() => setPref({ lead: n })} data-testid={`dawn-lead-${n}`}><span className="ui-num">{t.min(n)}</span></button>
              ))}
            </div>
          </fieldset>
          <fieldset className="dwn__field">
            <legend>{t.sound}</legend>
            <div className="dwn__seg" role="radiogroup" aria-label={t.sound}>
              {[['chime', t.chime, 'bell'], ['light', t.lightOnly, 'bellOff']].map(([k, label, ic]) => (
                <button key={k} type="button" role="radio" aria-checked={prefs.sound === k} className={prefs.sound === k ? 'is-on' : ''}
                  onClick={() => { setPref({ sound: k }); if (k === 'chime') audioCtx() }} data-testid={`dawn-sound-${k}`}>
                  <Icon name={ic} size={16} /> {label}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="dwn__note"><Icon name="info" size={14} /> <span>{wake === 'unsupported' ? t.noWake : t.keep}</span></p>
          {reduced && <p className="dwn__note">{t.reduced}</p>}
          <div className="dwn__btns">
            {prefs.sound === 'chime' && (
              <button type="button" className="dwn__btn" onClick={() => chime()} data-testid="dawn-test"><Icon name="volume" size={16} /> {t.test}</button>
            )}
            <button type="button" className="dwn__btn" onClick={() => setUi(false)} data-testid="dawn-hide"><Icon name="eye" size={16} /> {t.hide}</button>
            <button type="button" className="dwn__btn" onClick={close} data-testid="dawn-close"><Icon name="close" size={16} /> {t.close}</button>
          </div>
          {stage !== 'night' && (
            <button type="button" className="dwn__awake dwn__awake--panel" onClick={close} data-testid="dawn-awake">
              <Icon name="sun" size={26} /> {t.awake}
            </button>
          )}
        </div>
      )}
    </dialog>
  )
}
