// ═══════════════════════════════════════════════════════
// «Günəşi sürüşdür» — hero səmasındakı günəş tutulub günün qövsü boyunca sürüşdürülür (ÖNİZLƏMƏ).
//
// • Yalnız səmanın görünüşü dəyişir: PrayerSky-yə verilən dəqiqə + utils/livingSky → previewSky.
//   Namaz vaxtları, saxlanmış heç nə və işıqlı/qaranlıq rejim dəyişmir; buraxanda real vaxta qayıdır.
// • Qat toxunuşu TUTMUR (pointer-events: none): jest hero-nun özündə dinlənilir və yalnız günəşin
//   ətrafında başlayır — düymələr, linklər və namaz kartı həmişə öz klikini alır.
// • touch-action: pan-y pinch-zoom — şaquli sürüşmə brauzerindir (sürüşmə başlasa pointercancel → qayıdır).
// • Klaviatura / ekran oxuyucu: gizli <input type="range"> (oxlar, Home/End, PageUp/Down); Esc, «İndi»
//   və ya fokusun çıxması real vaxta qaytarır.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { pickUi } from '../../utils/uiText'
import { isReduced } from '../../motion/reduced'
import { previewSky, endSkyPreview } from '../../utils/livingSky'
import { xToMin, minToX, clampStep, windowAt, hm, SUN_STEP } from '../../utils/sunDrag'
import { arcPos, skyState } from '../prayer/PrayerSky'
import '../../styles/SunDrag.css'

const T = {
  az: { label: 'Günün səması: günəşi sürüşdürün (önizləmə)', preview: 'Önizləmə', now: 'İndi', night: 'Gecə, sübhdən əvvəl', fajr: 'Sübh vaxtı', sunrise: 'Günəş çıxıb, zöhrə qədər', dhuhr: 'Zöhr vaxtı', asr: 'Əsr vaxtı', maghrib: 'Məğrib vaxtı', isha: 'İşa vaxtı' },
  en: { label: 'Sky of the day: drag the sun (preview)', preview: 'Preview', now: 'Now', night: 'Night, before Fajr', fajr: 'Fajr time', sunrise: 'After sunrise, before Dhuhr', dhuhr: 'Dhuhr time', asr: 'Asr time', maghrib: 'Maghrib time', isha: 'Isha time' },
  ru: { label: 'Небо дня: передвиньте солнце (предпросмотр)', preview: 'Предпросмотр', now: 'Сейчас', night: 'Ночь, до Фаджра', fajr: 'Время Фаджра', sunrise: 'После восхода, до Зухра', dhuhr: 'Время Зухра', asr: 'Время Асра', maghrib: 'Время Магриба', isha: 'Время Иши' },
  tr: { label: 'Günün göğü: güneşi sürükleyin (önizleme)', preview: 'Önizleme', now: 'Şimdi', night: 'Gece, sabah vaktinden önce', fajr: 'Sabah vakti', sunrise: 'Güneş doğdu, öğleye kadar', dhuhr: 'Öğle vakti', asr: 'İkindi vakti', maghrib: 'Akşam vakti', isha: 'Yatsı vakti' },
  ar: { label: 'سماء اليوم: حرّك الشمس (معاينة)', preview: 'معاينة', now: 'الآن', night: 'الليل، قبل الفجر', fajr: 'وقت الفجر', sunrise: 'بعد الشروق وقبل الظهر', dhuhr: 'وقت الظهر', asr: 'وقت العصر', maghrib: 'وقت المغرب', isha: 'وقت العشاء' },
}
const GRAB = 34          // günəşin mərkəzindən tutma radiusu, px
const BACK_MS = 800
const CONTROLS = 'a, button, input, select, textarea, label, summary, [role="button"], .hp-pc'

export default function SunDrag({ host, times, range, nowMin, preview, onPreview, lang }) {
  const t = pickUi(T, lang, 'en')
  const layer = useRef(null)
  const knob = useRef(null)
  const input = useRef(null)
  const cur = useRef(null)          // önizlənən dəqiqə (render gözləmədən)
  const anim = useRef(0)
  const dragging = useRef(false)
  const latest = useRef({ times, range, nowMin })
  useEffect(() => { latest.current = { times, range, nowMin } })

  const stop = useCallback(() => {
    cancelAnimationFrame(anim.current)
    cur.current = null
    onPreview(null)
    endSkyPreview()
  }, [onPreview])
  const show = useCallback((min) => {
    cur.current = min
    onPreview(min)
    previewSky(min, latest.current.times, [host, document.querySelector('.hdr-hz')])
  }, [host, onPreview])
  // Real vaxta yumşaq qayıdış; hərəkət azaldılıbsa — dərhal
  const back = useCallback(() => {
    cancelAnimationFrame(anim.current)
    const from = cur.current
    if (from == null) return
    if (isReduced('decor')) { stop(); return }
    const t0 = performance.now()
    const step = (ts) => {
      const k = Math.min(1, Math.max(0, (ts - t0) / BACK_MS))
      if (k >= 1) { stop(); return }
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      show(Math.round(from + (latest.current.nowMin - from) * e))
      anim.current = requestAnimationFrame(step)
    }
    anim.current = requestAnimationFrame(step)
  }, [show, stop])

  useEffect(() => {
    let drag = null, raf = 0, nextX = 0
    const near = (e) => {
      if (e.target.closest?.(CONTROLS)) return null
      const r = knob.current?.getBoundingClientRect()
      if (!r) return null
      const cx = r.left + r.width / 2
      return Math.hypot(e.clientX - cx, e.clientY - (r.top + r.height / 2)) <= GRAB ? cx : null
    }
    const apply = () => {
      raf = 0
      if (!drag) return
      let fx = ((nextX - drag.off - drag.left) / drag.width) * 100
      if (drag.rtl) fx = 100 - fx
      show(xToMin(fx, latest.current.range))
    }
    const move = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      if (!drag.moved) {
        if (Math.abs(e.clientX - drag.x0) < 4) return
        drag.moved = true
        cancelAnimationFrame(anim.current)
        host.classList.add('is-sun-drag')
        input.current?.focus({ preventScroll: true })
      }
      nextX = e.clientX
      if (!raf) raf = requestAnimationFrame(apply)
    }
    const end = (e) => {
      if (drag && e.pointerId !== drag.id) return
      const was = drag
      off()
      if (was?.moved) back()
      else if (was && e.type === 'pointerup') input.current?.focus({ preventScroll: true })
    }
    const off = () => {
      drag = null
      dragging.current = false
      cancelAnimationFrame(raf); raf = 0
      host.classList.remove('is-sun-drag')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
    const down = (e) => {
      if (drag || e.button !== 0 || !e.isPrimary) return
      const cx = near(e)
      if (cx == null) return
      const r = layer.current.getBoundingClientRect()
      if (!r.width) return
      drag = { id: e.pointerId, x0: e.clientX, off: e.clientX - cx, left: r.left, width: r.width, rtl: getComputedStyle(layer.current).direction === 'rtl', moved: false }
      dragging.current = true
      if (e.pointerType === 'mouse') e.preventDefault()   // mətn seçilməsin
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', end)
      window.addEventListener('pointercancel', end)
    }
    const hover = (e) => {
      if (drag || e.pointerType !== 'mouse') return
      host.classList.toggle('is-sun-near', near(e) != null)
    }
    const leave = () => host.classList.remove('is-sun-near')
    host.classList.add('has-sun-drag')
    host.addEventListener('pointerdown', down)
    host.addEventListener('pointermove', hover)
    host.addEventListener('pointerleave', leave)
    return () => {
      off()
      host.removeEventListener('pointerdown', down)
      host.removeEventListener('pointermove', hover)
      host.removeEventListener('pointerleave', leave)
      host.classList.remove('has-sun-drag', 'is-sun-near')
    }
  }, [host, show, back])

  // Komponent gedəndə (başqa səhifə, vaxtlar yenidən yüklənir) səma mütləq real vaxta qayıdır
  useEffect(() => stop, [stop])

  const at = preview ?? nowMin
  const st = skyState(times, at)
  const p = st?.moonUp && preview == null ? arcPos(st.moonP) : (() => {
    const x = minToX(at, range)
    return { x, y: arcPos((x - 8) / 84).y }
  })()
  const text = `${hm(at)}, ${t[windowAt(at, range)]}`
  const onBlur = (e) => {
    if (dragging.current || layer.current?.contains(e.relatedTarget)) return
    back()
  }

  return createPortal(
    <div ref={layer} className="hp-sunctl" data-testid="sun-drag">
      <div ref={knob} className={`hp-sunctl__knob${p.y <= 60 ? ' is-clear' : ''}`} style={{ insetInlineStart: `${p.x}%`, top: `${p.y}%` }}>
        <input ref={input} type="range" min={range.start} max={range.end} step={SUN_STEP} value={clampStep(at, range)}
          aria-label={t.label} aria-valuetext={preview == null ? `${t.now}: ${text}` : `${t.preview}: ${text}`}
          onChange={(e) => { cancelAnimationFrame(anim.current); show(Number(e.target.value)) }}
          onKeyDown={(e) => { if (e.key === 'Escape' && cur.current != null) { e.preventDefault(); back() } }}
          onBlur={onBlur} />
        <span className="hp-sunctl__ring" aria-hidden="true" />
      </div>
      {preview != null && (
        <div className="hp-sunctl__pill" data-testid="sun-preview">
          <span aria-hidden="true"><b>{t.preview}</b> · <bdi className="ui-num">{hm(at)}</bdi> · {t[windowAt(at, range)]}</span>
          <button type="button" className="hp-sunctl__now" onClick={() => { input.current?.focus({ preventScroll: true }); back() }} onBlur={onBlur}>{t.now}</button>
        </div>
      )}
    </div>,
    host,
  )
}
