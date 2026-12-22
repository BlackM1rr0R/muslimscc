// ═══════════════════════════════════════════════════════
// AdhanGlobe — «Azan dalğası» tam ekranda: fırlanan 3D qlobus (/prayer → AdhanWave → «Tam ekran»)
//
//   <AdhanGlobe lang="az" onClose={…} />   (tənbəl chunk — yalnız düyməyə basanda yüklənir)
//
// • Canvas 2D + d3-geo ortoqrafik proyeksiya (AdhanWave-in qlobusu ilə eyni üsul, WebGL yoxdur).
// • Beş rəngli xətt — HAZIRDA hansı azanın harada oxunduğu (utils/adhanGlobe: günəşin hündürlüyü
//   sübh −18°, işa −17°, məğrib −0.833°, əsr kölgə qaydası, zöhr meridian). Xətlər günəşlə birlikdə
//   real vaxtda hərəkət edir; «Sürətli» rejimdə 1 saniyə = 1 saat. Şəhərlər vaxtı çatanda yanır.
// • Şəbəkə sorğusu yoxdur (quru — saytın öz statik faylı, AdhanWave ilə ortaq keş).
// • Brauzerin <dialog>-u: fokus tələsi, Esc, telefonda Geri bağlayır (useBackToClose); bağlananda
//   fokus açan düyməyə qayıdır. Səhifə gizlənəndə dövr dayanır; azaldılmış hərəkətdə qlobus özü
//   fırlanmır və hər 30 saniyədə bir dəfə çəkilir. Məzhəb (əsr) — açılandan sonra oxunur.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { geoOrthographic, geoPath, geoCircle, geoGraticule10, geoDistance } from 'd3-geo'
import Icon from '../Icon'
import { loadLand } from './landShape'
import { worldPoints } from '../../data/worldCities'
import { antisolar, subsolar } from '../../utils/solar'
import { adhanLines, callingAt, GLOBE_PRAYERS } from '../../utils/adhanGlobe'
import { currentAsrFactor } from '../../utils/madhab'
import { useBackToClose } from '../../utils/useBackToClose'
import { pickUi } from '../../utils/uiText'
import { useLang } from '../../contexts/LangContext'
import '../../styles/AdhanGlobe.css'

const ruCities = (n) => (n % 10 === 1 && n % 100 !== 11 ? `Азан сейчас в ${n} городе` : `Азан сейчас в ${n} городах`)
const arCities = (n) => (n === 1 ? 'الأذان الآن في مدينة واحدة' : n === 2 ? 'الأذان الآن في مدينتين' : n >= 3 && n <= 10 ? `الأذان الآن في ${n} مدن` : `الأذان الآن في ${n} مدينة`)
const T = {
  az: { title: 'Azan yer kürəsi boyunca', lead: 'Hər rəngli xətt — həmin azanın indi oxunduğu yerlərdir. Xətlər günəşlə birlikdə hərəkət edir, vaxtı çatan şəhərlər yanır.',
    close: 'Bağla', pause: 'Dayandır', resume: 'Davam et', speed: 'Sürət', live: 'Real vaxt', fast: 'Sürətli: 1 saniyə = 1 saat',
    now: (n) => (n ? `İndi ${n} şəhərdə azan` : 'Bu dəqiqə siyahıdakı şəhərlərdə azan yoxdur'), calling: 'İndi azan oxunur',
    hint: 'Qlobusu barmaqla və ya siçanla çevirin; ox düymələri də işləyir.', canvas: 'Fırlanan qlobus: hər azanın indi oxunduğu xətlər və vaxtı çatan şəhərlər',
    note: 'Günəşin mövqeyinə görə hesablanıb: sübh −18°, işa −17°, əsr — məzhəb seçiminizin kölgə qaydası. Məscid təqvimləri bir neçə dəqiqə fərqlənə bilər.',
    names: { fajr: 'Sübh', dhuhr: 'Zöhr', asr: 'Əsr', maghrib: 'Məğrib', isha: 'İşa' }, utc: 'UTC', paused: 'Dayandırılıb', running: 'Hərəkətdədir' },
  en: { title: 'The adhan around the globe', lead: 'Each coloured line is where that adhan is being called right now. The lines move with the sun, and cities light up when their time comes.',
    close: 'Close', pause: 'Pause', resume: 'Resume', speed: 'Speed', live: 'Real time', fast: 'Fast: 1 second = 1 hour',
    now: (n) => (n === 1 ? 'Adhan in 1 city now' : n ? `Adhan in ${n} cities now` : 'No adhan in the listed cities this minute'), calling: 'Being called now',
    hint: 'Turn the globe with your finger or mouse; the arrow keys work too.', canvas: 'Rotating globe: the lines where each adhan is being called now and the cities whose time has come',
    note: 'Computed from the sun’s position: Fajr at −18°, Isha at −17°, Asr by the shadow rule of your madhab setting. Mosque timetables may differ by a few minutes.',
    names: { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' }, utc: 'UTC', paused: 'Paused', running: 'Running' },
  ru: { title: 'Азан вокруг земного шара', lead: 'Каждая цветная линия — места, где этот азан звучит прямо сейчас. Линии движутся вместе с солнцем, а города загораются, когда наступает их время.',
    close: 'Закрыть', pause: 'Пауза', resume: 'Продолжить', speed: 'Скорость', live: 'Реальное время', fast: 'Быстро: 1 секунда = 1 час',
    now: (n) => (n ? ruCities(n) : 'В эту минуту азана в городах списка нет'), calling: 'Азан звучит сейчас',
    hint: 'Поворачивайте глобус пальцем или мышью; работают и клавиши со стрелками.', canvas: 'Вращающийся глобус: линии, где сейчас звучит каждый азан, и города, где наступило время',
    note: 'Рассчитано по положению солнца: Фаджр при −18°, Иша при −17°, Аср — по правилу тени вашего мазхаба в настройках. Расписания мечетей могут отличаться на несколько минут.',
    names: { fajr: 'Фаджр', dhuhr: 'Зухр', asr: 'Аср', maghrib: 'Магриб', isha: 'Иша' }, utc: 'UTC', paused: 'На паузе', running: 'Идёт' },
  tr: { title: 'Ezan dünyanın etrafında', lead: 'Her renkli çizgi, o ezanın şu anda okunduğu yerlerdir. Çizgiler güneşle birlikte ilerler, vakti gelen şehirler yanar.',
    close: 'Kapat', pause: 'Durdur', resume: 'Devam et', speed: 'Hız', live: 'Gerçek zaman', fast: 'Hızlı: 1 saniye = 1 saat',
    now: (n) => (n ? `Şu an ${n} şehirde ezan` : 'Bu dakika listedeki şehirlerde ezan yok'), calling: 'Şu an ezan okunuyor',
    hint: 'Küreyi parmağınızla veya fareyle çevirin; ok tuşları da çalışır.', canvas: 'Dönen küre: her ezanın şu anda okunduğu çizgiler ve vakti gelen şehirler',
    note: 'Güneşin konumuna göre hesaplandı: sabah −18°, yatsı −17°, ikindi — mezhep ayarınızın gölge kuralı. Cami takvimleri birkaç dakika farklı olabilir.',
    names: { fajr: 'Sabah', dhuhr: 'Öğle', asr: 'İkindi', maghrib: 'Akşam', isha: 'Yatsı' }, utc: 'UTC', paused: 'Durduruldu', running: 'Devam ediyor' },
  ar: { title: 'الأذان حول الكرة الأرضية', lead: 'كل خط ملوّن هو المواضع التي يُرفع فيها ذلك الأذان الآن. تتحرك الخطوط مع الشمس، وتضيء المدن حين يحين وقتها.',
    close: 'إغلاق', pause: 'إيقاف مؤقت', resume: 'متابعة', speed: 'السرعة', live: 'الوقت الحقيقي', fast: 'سريع: ثانية واحدة = ساعة',
    now: (n) => (n ? arCities(n) : 'لا أذان في مدن القائمة في هذه الدقيقة'), calling: 'يُرفع الأذان الآن',
    hint: 'أدر الكرة بإصبعك أو بالفأرة؛ وتعمل مفاتيح الأسهم أيضًا.', canvas: 'كرة أرضية دوّارة: الخطوط التي يُرفع فيها كل أذان الآن والمدن التي حان وقتها',
    note: 'محسوب من موقع الشمس: الفجر عند −18°، والعشاء عند −17°، والعصر بقاعدة الظل حسب مذهبك في الإعدادات. قد تختلف تقاويم المساجد بضع دقائق.',
    names: { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' }, utc: 'UTC', paused: 'متوقف', running: 'يعمل' },
}

// Xətlərin rəngləri (AdhanWave-in nöqtə rəngləri ilə eyni ailə; əsr — yeni)
export const LINE_COLORS = { fajr: '#9fd1ff', dhuhr: '#ffd76a', asr: '#7fe0b0', maghrib: '#ff9d5c', isha: '#c8a6ff' }
const SPIN_DEG_S = 5          // özü fırlanma sürəti (dərəcə/saniyə)
const FAST = 3600             // sürətli rejim: 1 s = 1 saat
const CITY_MS = 400           // şəhərlərin yenidən hesabı (ms)

const isReduced = () => typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-reduce-motion'))

function drawGlobe(ctx, { size, dpr, land, center, now, lines, calling, points, reduced, t }) {
  const r = size / 2 - 6
  const proj = geoOrthographic().translate([size / 2, size / 2]).scale(r).rotate([-center[0], -center[1]]).clipAngle(90)
  const path = geoPath(proj, ctx)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, size, size)
  // Atmosfer halqası
  const halo = ctx.createRadialGradient(size / 2, size / 2, r * 0.96, size / 2, size / 2, r * 1.06)
  halo.addColorStop(0, 'rgba(120,190,255,.35)'); halo.addColorStop(1, 'rgba(120,190,255,0)')
  ctx.fillStyle = halo
  ctx.beginPath(); ctx.arc(size / 2, size / 2, r * 1.06, 0, Math.PI * 2); ctx.fill()
  // Okean
  ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = '#1f5f8b'; ctx.fill()
  ctx.beginPath(); path(geoGraticule10()); ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 0.6; ctx.stroke()
  if (land) { ctx.beginPath(); path(land); ctx.fillStyle = '#4f9a6f'; ctx.fill(); ctx.strokeStyle = 'rgba(30,70,50,.6)'; ctx.lineWidth = 0.5; ctx.stroke() }
  // Gecə və dərin gecə
  const anti = antisolar(now)
  ctx.beginPath(); path(geoCircle().center(anti).radius(90)()); ctx.fillStyle = 'rgba(4,12,30,.55)'; ctx.fill()
  ctx.beginPath(); path(geoCircle().center(anti).radius(72)()); ctx.fillStyle = 'rgba(2,6,18,.45)'; ctx.fill()
  // Azan xətləri: geniş yarımşəffaf «işıq» + nazik xətt
  for (const p of GLOBE_PRAYERS) {
    ctx.beginPath(); path(lines[p])
    ctx.strokeStyle = LINE_COLORS[p]; ctx.globalAlpha = 0.28; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke()
    ctx.globalAlpha = 1; ctx.lineWidth = 2.2; ctx.stroke()
  }
  // Kölgə (həcm)
  const shade = ctx.createRadialGradient(size * 0.38, size * 0.32, r * 0.1, size / 2, size / 2, r)
  shade.addColorStop(0, 'rgba(255,255,255,.14)'); shade.addColorStop(0.6, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(0,0,0,.35)')
  ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = shade; ctx.fill()
  // Günəş (görünürsə)
  const [sl, sd] = subsolar(now)
  if (geoDistance([sl, sd], center) < Math.PI / 2 - 0.02) {
    const [x, y] = proj([sl, sd])
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fillStyle = '#ffe08a'; ctx.fill()
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,224,138,.4)'; ctx.lineWidth = 5; ctx.stroke()
  }
  // Şəhərlər
  const vis = (lng, lat) => geoDistance([lng, lat], center) < Math.PI / 2 - 0.03
  ctx.fillStyle = 'rgba(255,255,255,.6)'
  for (const c of points) {
    if (!vis(c.lng, c.lat)) continue
    const [x, y] = proj([c.lng, c.lat])
    ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4)
  }
  const k = reduced ? 0.6 : (t % 1800) / 1800
  for (const c of calling) {
    if (!vis(c.lng, c.lat)) continue
    const [x, y] = proj([c.lng, c.lat])
    ctx.beginPath(); ctx.arc(x, y, 5 + k * 16, 0, Math.PI * 2)
    ctx.strokeStyle = LINE_COLORS[c.a]; ctx.globalAlpha = 1 - k; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fillStyle = LINE_COLORS[c.a]; ctx.fill()
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke()
  }
}

export default function AdhanGlobe({ lang: langProp, onClose }) {
  const ctxLang = useLang()
  const lang = langProp || ctxLang.lang
  const t = pickUi(T, lang, 'en')
  const dlg = useRef(null)
  const wrap = useRef(null)
  const canvas = useRef(null)
  const points = useMemo(() => worldPoints(), [])
  const [land, setLand] = useState(null)
  const [paused, setPaused] = useState(false)
  const [fast, setFast] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [calling, setCalling] = useState([])
  const [clock, setClock] = useState('')
  const [size, setSize] = useState(0)
  const st = useRef({ spin: 0, tilt: 18, simNow: Date.now(), last: 0, cityAt: 0, asr: 1, drag: null })

  const close = useCallback(() => onClose?.(), [onClose])
  useBackToClose(true, close)

  // Dialoq: modal aç, Esc → bağla; bağlananda fokus açan düyməyə qayıtsın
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

  useEffect(() => {
    setReduced(isReduced())
    try { st.current.asr = currentAsrFactor() } catch { /* */ }
    let alive = true
    loadLand().then(l => { if (alive) setLand(l) }).catch(() => {})
    return () => { alive = false }
  }, [])

  // Ölçü: kvadrat canvas, valideynə sığır
  useEffect(() => {
    const el = wrap.current
    if (!el) return undefined
    const fit = () => { const r = el.getBoundingClientRect(); setSize(Math.max(200, Math.floor(Math.min(r.width, r.height)))) }
    fit()
    if (typeof ResizeObserver !== 'function') return undefined
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Çəkiliş dövrü
  useEffect(() => {
    const cv = canvas.current
    const ctx = cv?.getContext?.('2d')
    if (!ctx || !size) return undefined
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    cv.width = Math.round(size * dpr); cv.height = Math.round(size * dpr)
    const s = st.current
    let raf = 0, timer = 0, lastClock = ''
    const frame = (ts) => {
      const dt = s.last ? Math.min(100, ts - s.last) : 0
      s.last = ts
      if (!paused) {
        s.simNow = fast ? s.simNow + dt * FAST : Date.now()
        if (!reduced && !s.drag) s.spin = (s.spin + dt / 1000 * SPIN_DEG_S) % 360
      }
      const now = s.simNow
      let list = s.calling || []
      if (!s.cityAt || Math.abs(now - s.cityAt) >= (fast ? CITY_MS * FAST : CITY_MS) || ts - (s.cityTs || 0) > 2000) {
        list = points.map(p => ({ ...p, a: callingAt(now, p.lat, p.lng, { asrFactor: s.asr }) })).filter(p => p.a)
        s.calling = list; s.cityAt = now; s.cityTs = ts
        setCalling(prev => (prev.length === list.length && prev.every((p, i) => p.name === list[i].name && p.a === list[i].a) ? prev : list))
      }
      const c = new Date(now).toISOString().slice(11, 16)
      if (c !== lastClock) { lastClock = c; setClock(c) }
      const [sl] = subsolar(now)
      drawGlobe(ctx, { size, dpr, land, center: [sl + 90 + s.spin, s.tilt], now, lines: adhanLines(now, { step: 3, asrFactor: s.asr }), calling: list, points, reduced, t: ts })
    }
    const loop = (ts) => { frame(ts); raf = requestAnimationFrame(loop) }
    const start = () => {
      stop()
      s.last = 0
      if (reduced || paused) {
        // Azaldılmış hərəkət / dayandırılıb: bir kadr, sonra 30 saniyədə bir (canlı vaxt)
        frame(performance.now())
        if (!paused) timer = setInterval(() => frame(performance.now()), 30000)
      } else raf = requestAnimationFrame(loop)
    }
    const stop = () => { cancelAnimationFrame(raf); clearInterval(timer); raf = 0; timer = 0 }
    const onVis = () => { if (document.visibilityState === 'hidden') stop(); else start() }
    s.redraw = () => frame(performance.now())
    start()
    document.addEventListener('visibilitychange', onVis)
    return () => { stop(); document.removeEventListener('visibilitychange', onVis); s.redraw = null }
  }, [size, land, paused, fast, reduced, points])

  // Çevirmə: barmaq/siçan və ox düymələri
  const onDown = (e) => { st.current.drag = { x: e.clientX, y: e.clientY, spin: st.current.spin, tilt: st.current.tilt }; e.currentTarget.setPointerCapture?.(e.pointerId) }
  const onMove = (e) => {
    const d = st.current.drag
    if (!d) return
    const k = 180 / (size || 400)
    st.current.spin = d.spin - (e.clientX - d.x) * k
    st.current.tilt = Math.max(-60, Math.min(60, d.tilt + (e.clientY - d.y) * k))
    st.current.redraw?.()
  }
  const onUp = () => { st.current.drag = null }
  const onKey = (e) => {
    const dir = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key]
    if (!dir) return
    e.preventDefault()
    const rtl = lang === 'ar' ? -1 : 1
    st.current.spin += dir[0] * rtl
    st.current.tilt = Math.max(-60, Math.min(60, st.current.tilt + dir[1]))
    st.current.redraw?.()
  }

  return (
    <dialog ref={dlg} className="agl" aria-labelledby="agl-ttl" aria-describedby="agl-lead" data-testid="adhan-globe" dir={lang === 'ar' ? 'rtl' : undefined}>
      <div className="agl__inner">
        <header className="agl__head">
          <div>
            <h2 id="agl-ttl" className="agl__title">{t.title}</h2>
            <p id="agl-lead" className="agl__lead">{t.lead}</p>
          </div>
          <button type="button" className="agl__close" onClick={close} aria-label={t.close} data-testid="adhan-globe-close"><Icon name="close" size={22} /></button>
        </header>
        <div className="agl__stage" ref={wrap}>
          <canvas ref={canvas} className="agl__canvas" style={{ width: size || undefined, height: size || undefined }} tabIndex={0} role="img" aria-label={t.canvas}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey} data-testid="adhan-globe-canvas" />
        </div>
        <aside className="agl__side">
          <div className="agl__ctrl">
            <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" aria-pressed={paused} onClick={() => setPaused(p => !p)} data-testid="adhan-globe-pause">
              <Icon name={paused ? 'play' : 'pause'} className="ui-btn__icon" /> {paused ? t.resume : t.pause}
            </button>
            {!reduced && (
              <div className="agl__speed" role="group" aria-label={t.speed}>
                <button type="button" className={`agl__seg${!fast ? ' is-on' : ''}`} aria-pressed={!fast} onClick={() => { setFast(false); st.current.simNow = Date.now() }}>{t.live}</button>
                <button type="button" className={`agl__seg${fast ? ' is-on' : ''}`} aria-pressed={fast} onClick={() => setFast(true)} data-testid="adhan-globe-fast">{t.fast}</button>
              </div>
            )}
            <span className="ui-sr-only" aria-live="polite">{paused ? t.paused : ''}</span>
          </div>
          <p className="agl__clock" dir="ltr">{clock} {t.utc}</p>
          <ul className="agl__legend">
            {GLOBE_PRAYERS.map(p => <li key={p}><i style={{ background: LINE_COLORS[p] }} aria-hidden="true" /> {t.names[p]}</li>)}
          </ul>
          <h3 className="agl__sub">{t.calling}</h3>
          <p className="agl__now" data-testid="adhan-globe-now">{t.now(calling.length)}</p>
          {calling.length > 0 && (
            <ul className="agl__list">
              {calling.slice(0, 12).map(c => <li key={c.name}><i style={{ background: LINE_COLORS[c.a] }} aria-hidden="true" /> <bdi>{c.label?.[lang] || c.name}</bdi> — {t.names[c.a]}</li>)}
            </ul>
          )}
          <p className="agl__hint">{t.hint}</p>
          <p className="agl__note">{t.note}</p>
        </aside>
      </div>
    </dialog>
  )
}
