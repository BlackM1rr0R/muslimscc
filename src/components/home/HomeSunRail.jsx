// ═══════════════════════════════════════════════════════
// B «Günəş yolu relsi» (2026-11-29, sahibin seçimi) — ana səhifə Sübhdən İşaya bir gündür.
//
// • Dayanacaqlar: hero (id="hs-fajr") + hər fazanın ilk bölməsi (HomePage → slots, id="hs-<faza>").
//   Faza görünən slotun SIRASINA bağlıdır — şəxsi sıra ilə də səma həmişə irəliləyir.
// • ≥1024px: məzmunun başlanğıc kənarında (yan paneldən sonra, boşluqda) nazik şaquli rels.
//   Bu həm də «Bu səhifədə» naviqasiyasıdır — 6 link (aria-current="step"); adlar üstünə gələndə /
//   fokusda açılır. Rels qızılı dolur, kiçik günəş onun boyunca yüngül qövslə enir, İşada ay olur.
// • <1024px: başlığın altında 30px üfüq zolağı (cari vaxtın adı, 6 nöqtə, sürüşən günəş) — bəzək,
//   aria-hidden; başlıq gizlənəndə yuxarı qalxır (--header-offset). Görünəndə başlıqdakı üfüq günəşi
//   solur (html.qm-hs-strip — yalnız dəyişəndə yazılır).
// • Sürət: tək passive scroll dinləyicisi + rAF; yalnız oxunuş (getBoundingClientRect), yazılar
//   relsin öz elementinə (--p, --sx) — <html>-ə yox. Yalnız transform/opacity, sonsuz animasiya yoxdur.
// • Azaldılmış hərəkət: günəş sürüşmür — dayanacaqdan dayanacağa "atılır", keçid yoxdur.
// • Adlar: PRAYER_NAMES (Günəş = şuruq) və «Bu səhifədə» (PageHelp ilə eyni mətn) — 44 dil lüğətdədir.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { PRAYER_NAMES } from '../../hooks/usePrayerTimes'
import { pickUi } from '../../utils/uiText'
import { SUN_STOPS } from '../../utils/homeLayout'
import { sunProgress, fillStops } from '../../utils/sunRail'
import '../../styles/HomeSunRail.css'

const ON_PAGE = { az: 'Bu səhifədə', en: 'On this page', ru: 'На этой странице', ar: 'في هذه الصفحة', tr: 'Bu sayfada' }
// Aktiv xətt: ekranın yuxarısından 45 % — bölmənin başlanğıcı bu xətti keçəndə dayanacaq dəyişir
const LINE = 0.45

// .hp-slot "display: contents"-dir (HomePage.css) — öz qutusu yoxdur: içindəki ilk görünən element götürülür.
// Fazanın id-li İLK slotu boş ola bilər (məs. «Mənim virdim» vird yoxdursa heç nə çəkmir) — onda eyni
// fazanın növbəti slotlarına (id-siz qonşulara) baxılır. Əvvəl boş slot fazanı «itirirdi»: Əsr dayanacağı
// Məğribin yerini götürürdü, aktiv nöqtə Zöhrdə qalırdı və «Əsr» linki heç yerə aparmırdı.
function boxIn(el) {
  if (el.getBoundingClientRect().height > 0) return el
  for (const c of el.children) if (c.getBoundingClientRect().height > 0) return c
  return null
}
function boxOf(el) {
  for (let s = el, first = true; s && (first || (s.classList?.contains('hp-slot') && !s.id)); s = s.nextElementSibling, first = false) {
    const b = boxIn(s)
    if (b) return b
  }
  return null
}

export default function HomeSunRail({ lang }) {
  const railRef = useRef(null)
  const stripRef = useRef(null)
  const [idx, setIdx] = useState(0)
  const [show, setShow] = useState(false)
  const names = SUN_STOPS.map((k) => pickUi(PRAYER_NAMES[k], lang, 'en') || k)
  const label = pickUi(ON_PAGE, lang, 'en')

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const rmq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const narrow = window.matchMedia?.('(max-width: 1023.98px)')
    const root = document.documentElement
    let raf = 0, lastIdx = -1, lastShow = null, lastStrip = false
    const update = () => {
      raf = 0
      const vh = window.innerHeight || 1
      // Gizlədilmiş faza (az bölmə) — elementi yoxdur: növbəti dayanacağın yerini götürür
      const els = SUN_STOPS.map((k) => document.getElementById(`hs-${k}`))
      if (!els[0]) return
      const tops = fillStops(els.map((e) => { const x = boxOf(e); return x ? x.getBoundingClientRect().top : NaN }))
      const { idx: i, p } = sunProgress(tops, vh * LINE)
      const heroBottom = els[0].getBoundingClientRect().bottom
      const vis = heroBottom < vh * 0.55
      const pf = rmq?.matches ? i / (SUN_STOPS.length - 1) : p
      for (const el of [railRef.current, stripRef.current]) {
        if (!el) continue
        el.style.setProperty('--p', pf.toFixed(4))
        el.style.setProperty('--sx', `${(Math.sin(pf * Math.PI) * 12).toFixed(1)}px`)
      }
      if (i !== lastIdx) { lastIdx = i; setIdx(i) }
      if (vis !== lastShow) { lastShow = vis; setShow(vis) }
      const strip = vis && Boolean(narrow?.matches)
      if (strip !== lastStrip) { lastStrip = strip; root.classList.toggle('qm-hs-strip', strip) }
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    // İlk ölçü də rAF-da (PERFORMANS 2026-12-17): useEffect-də sinxron oxu ana səhifə hələ
    // qurularkən bütöv layout-u məcbur edirdi (CPU ×4-də ~1.2 s öz vaxtı, prof.cjs); rAF-da
    // oxu kadrın öz layout-u ilə birləşir. Rels onsuz da ilk vəziyyətdə gizlidir (show=false).
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
      root.classList.remove('qm-hs-strip')
    }
  }, [])

  const go = (e, k) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const el = boxOf(document.getElementById(`hs-${k}`))
    if (!el) return
    e.preventDefault()
    const rm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - hh - 16), behavior: rm ? 'auto' : 'smooth' })
    // Fokus da bölməyə keçsin (klaviatura / ekran oxuyucu) — sürüşməni pozmadan. Bölmə hələ yer
    // tutucudursa (DeferRender / Suspense → .defer-ph), yüklənəndə əvəzlənir — real məzmunu gözlə (≤3 san)
    const slot = document.getElementById(`hs-${k}`)
    let tries = 0
    const focusIt = () => {
      const box = boxOf(slot)
      if ((!box || box.matches('.defer-ph, [aria-hidden="true"]')) && tries++ < 20) { setTimeout(focusIt, 150); return }
      if (!box || box.matches('.defer-ph, [aria-hidden="true"]')) return
      if (!box.hasAttribute('tabindex')) box.setAttribute('tabindex', '-1')
      try { box.focus({ preventScroll: true }) } catch { /* */ }
    }
    focusIt()
  }

  const night = idx === SUN_STOPS.length - 1
  return (
    <>
      <nav ref={railRef} className={`hs-rail${show ? ' is-on' : ''}`} aria-label={label} data-testid="hs-rail">
        <span className="hs-rail__line" aria-hidden="true"><span className="hs-rail__fill" /></span>
        <span className="hs-rail__sunway" aria-hidden="true"><span className={`hs-sun${night ? ' is-moon' : ''}`} /></span>
        <ol>
          {SUN_STOPS.map((k, i) => (
            <li key={k} className={i === idx ? 'is-on' : i < idx ? 'is-done' : undefined}>
              <a href={`#hs-${k}`} onClick={(e) => go(e, k)} aria-current={i === idx ? 'step' : undefined} data-stop={k}>
                <span className="hs-rail__lbl">{names[i]}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div ref={stripRef} className={`hs-strip${show ? ' is-on' : ''}`} aria-hidden="true" data-testid="hs-strip">
        <span className="hs-strip__lbl">{names[idx]}</span>
        <span className="hs-strip__track">
          <span className="hs-strip__fill" />
          <span className="hs-strip__dots">{SUN_STOPS.map((k, i) => <i key={k} className={i <= idx ? 'is-done' : undefined} />)}</span>
          <span className="hs-strip__sunway"><span className={`hs-sun${night ? ' is-moon' : ''}`} /></span>
        </span>
      </div>
    </>
  )
}
