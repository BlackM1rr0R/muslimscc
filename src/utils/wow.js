// ═══════════════════════════════════════════════════════
// "VAU 2" qatı — JS hissəsi (stillər: src/styles/wow.css, sənəd: DESIGN.md §7)
//
// Səhifələrə toxunmadan bütün sayta işləyir (ortaq .ui-* siniflərinə):
//   1) Kursor işığı + 3D əyilmə + haşiyə parıltısı (kart), maqnit düymə:
//      TƏK delegə olunmuş pointermove dinləyicisi, rAF ilə kadra bir dəfə.
//      Yalnız siçan (hover: hover + pointer: fine).
//   2) Sürüşəndə giriş (Scroll A: yumşaq 18px qalxma + 70 ms növbə, bir dəfə): .ui-card, .ui-tile, .ui-stat,
//      .ui-step, .ui-section-head … TƏK ortaq IntersectionObserver (utils/revealIO.js); yeni gələnləri
//      MutationObserver tapır. [data-reveal] / [data-anim] altına toxunmur.
//   3) data-anim="rise|fade|zoom|blur|slide-start|slide-end|ink"
//      (+ data-anim-delay="ms"), data-anim-stagger (uşaqlar növbə ilə),
//      data-parallax="0.15" (scroll × əmsal, telefonda söndürülür).
//      (data-count — hooks/useReveal.js; hero rəqəmlərinə burada avtomatik qoyulur)
//   4) Hero (.ui-page-hero): aurora + fırlanan 8-guşəli ulduz + parallaks
//      qatlar; başlıq sözbəsöz; ərəbcə yazı "mürəkkəblə"; rəqəmlər sayılır.
//      Ekrandan çıxan hero-nun animasiyası dayanır.
//   5) Sekmə/seqment altında sürüşən indikator (.ui-tabs, .ui-segmented).
//   6) Oxu irəliləyişi zolağı; mövsüm (hicri) — html[data-season].
//
// TƏHLÜKƏSİZLİK: gizli başlanğıc vəziyyəti yalnız html.wow-ready altında və
// yalnız JS elementi həqiqətən izləyəndə qoyulur — JS gəlməsə (prerender
// HTML), "hərəkəti azalt" (sistem və ya html.a11y-reduce-motion) seçilibsə
// məzmun HEÇ VAXT gizli qalmır. Hər element bir dəfə açılır; sonda atributlar
// silinir və kartın öz stilləri (hover və s.) qayıdır.
// PERFORMANS: yalnız transform/opacity (blur — yalnız geniş ekranda);
// scroll dinləyiciləri passive + rAF; layout oxunuşu kadra bir dəfə.
// ═══════════════════════════════════════════════════════

import { isLiteDevice } from './liteDevice'
import { watch, unwatch } from './revealIO'

const CARD = '.ui-card, .ui-tile, .ui-stat, .surah-card'
// Əyilmə yalnız kiçik, kliklənən kartlarda (iri məzmun panelləri əyilməsin)
const TILT = '.ui-card--interactive, a.ui-card, button.ui-card, .ui-tile, .surah-card'
// Haşiyə parıltısı — kliklənən kartlar
const GLOW = '.ui-card--interactive, a.ui-card, button.ui-card, .ui-tile'
const MAGNET = '.ui-btn--primary, .ui-btn--accent, .ui-btn--lg, [data-magnetic]'
const TILT_MAX_W = 560
// Bu konteynerlərin içində giriş animasiyası yoxdur (studiya, dialoq, menyu,
// səhifə agentinin öz sistemi)
// + öz giriş animasiyası olan səhifə bölmələri (iki dəfə animasiya olmasın):
//   Quiz (.quiz-*), Kids (.kids-*), About qrafikləri, Qrup, Statistika
const NO_ENTER = '[data-reveal], [data-anim], [data-anim-stagger], [role="dialog"], dialog, .m-sheet, header:not(.ui-page-hero), nav, .qg-studio, [data-wow-off], .ui-page-hero, ' +
  '[class*="quiz-"], [class*="kids-"], .ab-charts, .gp-root, .analytics-page'
const ENTER = '.ui-card, .ui-tile, .ui-stat, .ui-step, .ui-section-head, .ui-callout, .ui-quote, .ui-table-wrap'
// Scroll A (2026-11-24): yumşaq 18px qalxma, uşaqlar 70 ms fərqlə, bir dəfə (wow.css §2)
const STAGGER_MS = 70
const STAGGER_MAX = 10
const ANIMS = ['rise', 'fade', 'zoom', 'blur', 'slide-start', 'slide-end', 'ink']

let started = false
// İlk açılışda (prerender HTML artıq boyanıb) ekranda olanı gizlətmirik —
// "yanıb-sönmə" və LCP gecikməsi olmasın. Sonrakı naviqasiyalarda animasiya var.
let firstPaintWindow = true
/** İlk boyama pəncərəsi (~0.9 san) — src/motion Reveal da ekrandakını bu müddətdə gizlətmir */
export const inFirstPaint = () => firstPaintWindow
// Serverin verdiyi (prerender) ünvan. Hero başlığı sözbəsöz animasiyası YALNIZ SPA naviqasiyasından
// sonra: zəif telefonda (CPU ×4, yavaş 4G) React səhifəni 900 ms-lik pəncərədən çox sonra qoşur — əvvəl
// ilk açılışda artıq görünən başlıq yenə sözlərə bölünür, sözlər yox olub "uçub gəlirdi" (2026-12-17,
// /quran-da hər ölçüdə; e2e: hero-split-boot.spec.js). Bir dəfə ayrılandan sonra — həmişə.
const BOOT_PATH = typeof location === 'undefined' ? '' : location.pathname
let leftBoot = false
const navigatedAway = () => {
  if (!leftBoot && typeof location !== 'undefined' && location.pathname !== BOOT_PATH) leftBoot = true
  return leftBoot
}

const html = () => document.documentElement

/** İstifadəçi hərəkəti söndürüb (sistem ayarı və ya əlçatanlıq paneli) */
function reduced() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      html().classList.contains('a11y-motion-user')
  } catch { return false }
}
/** Ağır effektlər (parallax, tilt, maqnit, hero dövrələri) — zəif cihazda da yox.
 *  v5.5: girişlər, menyu və səhifə keçidi isə zəif cihazda da işləyir
 *  (yalnız transform/opacity — perf-touch.css). */
const heavyOff = () => reduced() || isLiteDevice()
const mq = (q) => { try { return window.matchMedia(q) } catch { return { matches: false } } }

/** rAF ilə bir kadra yığılan MutationObserver */
// PERFORMANS (v5.3): yalnız yeni ELEMENT gələndə yenidən skan — namaz geri
// sayımı kimi saniyəlik mətn dəyişiklikləri (mətn qovşağı) bütün sənədi
// querySelectorAll ilə gəzdirmirdi (telefonda menyu/keçid animasiyası donurdu)
export const addsElements = (records) => records.some(r => r.type !== 'childList' || [...r.addedNodes].some(n => n.nodeType === 1))
function onDomChange(fn) {
  let queued = false
  const mo = new MutationObserver((records) => {
    if (queued || !addsElements(records)) return
    queued = true
    requestAnimationFrame(() => { queued = false; fn() })
  })
  mo.observe(document.body, { childList: true, subtree: true })
  fn()
}

/* ── 1. Kursor işığı + əyilmə + haşiyə parıltısı + maqnit düymə ── */
function initPointer() {
  const fine = mq('(hover: hover) and (pointer: fine)')
  let hot = null
  let mag = null
  let pending = null
  let raf = 0

  const clear = () => {
    if (!hot) return
    hot.removeAttribute('data-wow-hot')
    hot.style.removeProperty('--wow-rx')
    hot.style.removeProperty('--wow-ry')
    hot = null
  }
  const clearMag = () => {
    if (!mag) return
    mag.style.removeProperty('--wow-mx')
    mag.style.removeProperty('--wow-my')
    mag.removeAttribute('data-wow-mag-on')
    mag = null
  }

  const apply = () => {
    raf = 0
    const e = pending
    if (!e) return
    const t = e.target instanceof Element ? e.target : null

    // Maqnit düymə: kursora doğru ən çox 4px (translate — transform-a toxunmur)
    // src/motion komponentləri (SpotlightCard, MagneticButton …) kursoru özü izləyir — iki sistem toqquşmasın
    const own = t ? t.closest('[data-motion-own]') : null
    const b = t && !own ? t.closest(MAGNET) : null
    if (b !== mag) clearMag()
    if (b && !b.disabled && !heavyOff()) {
      const r = b.getBoundingClientRect()
      if (r.width <= 360) {
        mag = b
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
        b.style.setProperty('--wow-mx', `${(dx * 4).toFixed(1)}px`)
        b.style.setProperty('--wow-my', `${(dy * 3).toFixed(1)}px`)
        b.style.setProperty('--wow-bx', `${(e.clientX - r.left).toFixed(0)}px`)
        b.setAttribute('data-wow-mag-on', '')
      }
    }

    const el = t && !own ? t.closest(CARD) : null
    if (el !== hot) clear()
    if (!el) return
    hot = el
    const r = el.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    el.style.setProperty('--wow-x', `${x.toFixed(0)}px`)
    el.style.setProperty('--wow-y', `${y.toFixed(0)}px`)
    if (!el.hasAttribute('data-wow-probed')) {
      el.setAttribute('data-wow-probed', '')
      // İşıq yalnız öz fon şəkli olmayan kartda (qradiyentli kartın fonunu əzməsin)
      const cs = getComputedStyle(el)
      if (cs.backgroundImage === 'none') el.setAttribute('data-wow-spot', '')
      if (el.matches(TILT) && r.width <= TILT_MAX_W && cs.position !== 'fixed') el.setAttribute('data-wow-tilt', '')
      // Haşiyə parıltısı ::after ilə — kartın öz ::after-i yoxdursa
      if (el.matches(GLOW) && (cs.position === 'relative' || cs.position === 'static') && getComputedStyle(el, '::after').content === 'none') el.setAttribute('data-wow-glow', '')
    }
    if (el.hasAttribute('data-wow-tilt') && !heavyOff()) {
      const px = x / r.width - 0.5
      const py = y / r.height - 0.5
      el.style.setProperty('--wow-rx', `${(-py * 6).toFixed(2)}deg`)
      el.style.setProperty('--wow-ry', `${(px * 7).toFixed(2)}deg`)
    }
    el.setAttribute('data-wow-hot', '')
  }

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !fine.matches) return
    pending = e
    if (!raf) raf = requestAnimationFrame(apply)
  }, { passive: true })
  // Pəncərədən çıxanda / sürüşəndə (kart kursorun altından qaçır)
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) { clear(); clearMag() } }, { passive: true })
  window.addEventListener('scroll', () => { if (hot) clear(); if (mag) clearMag() }, { passive: true })
}

/* ── 2. Sürüşəndə giriş (blur + qalxma + növbə) ── */
function initEnter() {
  if (typeof IntersectionObserver === 'undefined') return
  const cleanup = (el) => {
    el.removeAttribute('data-wow-ready')
    el.removeAttribute('data-wow-in')
    el.style.removeProperty('--wow-d')
  }
  // v6.7 (perf): getBoundingClientRect YOXDUR. Element əvvəlcə "probe" kimi müşahidə olunur — IO-nun ilk
  // cavabı ölçünü layout məcbur etmədən verir; qərar (gizlət / dərhal göstər) orada verilir. Əvvəl skan hər
  // elementin ölçüsünü oxuyurdu: ana səhifədə CPU×4-də 2–3.5 s bloklanma.
  // Scroll A: müşahidəçi saytın ORTAQ müşahidəçisidir (utils/revealIO.js — [data-reveal] ilə eyni).
  const phase = new WeakMap()   // el → 'probe' | 'armed'
  const show = (list) => {
    list.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    list.forEach((el, i) => {
      unwatch(el, owner)
      phase.delete(el)
      el.style.setProperty('--wow-d', `${Math.min(i, STAGGER_MAX) * STAGGER_MS}ms`)
      el.setAttribute('data-wow-in', '')
      let timer = 0
      const onEnd = (ev) => { if (ev.target === el && ev.propertyName === 'opacity') done() }
      const done = () => {
        clearTimeout(timer)
        el.removeEventListener('transitionend', onEnd)
        cleanup(el)
      }
      el.addEventListener('transitionend', onEnd)
      timer = setTimeout(done, 1400 + i * STAGGER_MS)
    })
  }
  let shown = [], late = []
  const owner = {
    entry(en) {
      const el = en.target
      const r = en.boundingClientRect
      if (phase.get(el) === 'probe') {
        // İç-içə kart: valideyn artıq girirsə, uşaq ayrıca girməsin
        if (r.height === 0 || r.bottom < 0 || (firstPaintWindow && en.isIntersecting) || el.parentElement?.closest('[data-wow-ready]')) {
          unwatch(el, owner); phase.delete(el); return
        }
        // Çox hündür blok (uzun cədvəl) — yalnız yüngül görünmə, qalxma yox
        if (r.height > window.innerHeight * 1.5) el.setAttribute('data-wow-tall', '')
        el.setAttribute('data-wow-ready', '')
        phase.set(el, 'armed')
        if (en.isIntersecting) late.push(el)   // sonradan, görünən yerdə yarandı — növbəti kadrda girsin
        return
      }
      if (en.isIntersecting || r.bottom < 0) shown.push(el)
    },
    flush() {
      const s = shown, l = late
      shown = []; late = []
      if (s.length) show(s)
      if (l.length) requestAnimationFrame(() => requestAnimationFrame(() => show(l)))
    },
  }

  const scan = () => {
    if (reduced()) return
    document.querySelectorAll(ENTER).forEach(el => {
      if (el.hasAttribute('data-wow-seen')) return
      el.setAttribute('data-wow-seen', '')
      if (el.closest(NO_ENTER)) return
      phase.set(el, 'probe')
      if (!watch(el, owner)) phase.delete(el)
    })
  }
  onDomChange(scan)
}

/* ── 3. data-anim / data-anim-stagger / data-parallax ── */
function initAnim() {
  if (typeof IntersectionObserver === 'undefined') return
  // v6.7 (perf): ölçü oxunmur — IO-nun ilk cavabı ("probe", layout məcbur etmədən) qərar verir:
  // ekranın yuxarısında / ilk kadrda görünən → animasiyasız; qalanı → gizlənir və görünəndə açılır.
  // Scroll A: ortaq müşahidəçi (utils/revealIO.js); element "armed" olandan sonra izlənməkdə qalır.
  const armed = new WeakSet()
  const owner = {
    entry(en) {
      const el = en.target
      const r = en.boundingClientRect
      if (!armed.has(el)) {
        if (r.bottom < 0 || (firstPaintWindow && en.isIntersecting)) { unwatch(el, owner); return }
        armed.add(el)
        el.setAttribute('data-anim-ready', '')
        if (en.isIntersecting) { unwatch(el, owner); requestAnimationFrame(() => requestAnimationFrame(() => el.setAttribute('data-anim-in', ''))) }
        return
      }
      if (!en.isIntersecting && r.bottom >= 0) return
      unwatch(el, owner)
      el.setAttribute('data-anim-in', '')
    },
  }

  const SEL = '[data-anim]:not([data-anim-seen]), [data-anim-stagger]:not([data-anim-seen])'
  const scan = () => {
    const red = reduced()
    document.querySelectorAll(SEL).forEach(el => {
      el.setAttribute('data-anim-seen', '')
      if (red) return
      const v = el.getAttribute('data-anim')
      if (v && !ANIMS.includes(v)) el.setAttribute('data-anim', 'rise')
      const d = parseInt(el.getAttribute('data-anim-delay'), 10)
      if (d > 0) el.style.setProperty('--anim-delay', `${Math.min(d, 1200)}ms`)
      const st = parseInt(el.getAttribute('data-anim-stagger'), 10)
      if (st > 0) el.style.setProperty('--anim-step', `${Math.min(st, 200)}ms`)
      watch(el, owner)
    })
  }
  onDomChange(scan)
}

function initParallax() {
  const off = mq('(max-width: 767.98px), (pointer: coarse)')
  const items = new Set()
  const visible = new Set()
  const io = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (en.isIntersecting) visible.add(en.target)
        else visible.delete(en.target)
      }
      schedule()
    }, { rootMargin: '20% 0px' })
    : null
  let raf = 0
  // PERFORMANS: söndürülübsə (telefon / hərəkəti azalt) yalnız BİR DƏFƏ təmizlə.
  // Əvvəl hər sürüşmə kadrında görünən hər elementin style/dataset-i yazılırdı —
  // təsir olmasa da hər kadr stil yenidən hesablanırdı (2026-11-05 ölçüsü:
  // sürüşmədə ~110 recalc, söndürüləndə ~5).
  let cleared = false
  const clearAll = () => {
    if (cleared) return
    cleared = true
    for (const el of items) {
      if (el.dataset.wowPy !== undefined) { el.style.removeProperty('translate'); delete el.dataset.wowPy }
    }
  }
  const update = () => {
    raf = 0
    if (off.matches || heavyOff()) { clearAll(); return }
    cleared = false
    const vh = window.innerHeight
    // Əvvəl hamısını oxu, sonra yaz (layout thrash yoxdur)
    const writes = []
    for (const el of visible) {
      if (!el.isConnected) { visible.delete(el); items.delete(el); continue }
      const f = Math.max(-0.6, Math.min(0.6, parseFloat(el.getAttribute('data-parallax')) || 0.15))
      const cur = parseFloat(el.dataset.wowPy || '0')
      const r = el.getBoundingClientRect()
      const center = r.top - cur + r.height / 2
      const ty = (vh / 2 - center) * f
      writes.push([el, ty])
    }
    for (const [el, ty] of writes) {
      const v = ty.toFixed(1)
      if (el.dataset.wowPy === v) continue          // dəyişməyibsə yazma (boş yerə stil hesabı olmasın)
      el.dataset.wowPy = v
      el.style.translate = `0 ${v}px`
    }
  }
  function schedule() {
    if (cleared && (off.matches || heavyOff())) return   // söndürülüb — sürüşmədə iş yoxdur
    if (!raf) raf = requestAnimationFrame(update)
  }
  const scan = () => {
    document.querySelectorAll('[data-parallax]').forEach(el => {
      if (items.has(el)) return
      items.add(el)
      if (io) io.observe(el)
    })
  }
  onDomChange(scan)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule, { passive: true })
}

/* ── 4. Hero: aurora + ulduz + parallaks, başlıq sözbəsöz, rəqəmlər ── */
// "6 236", "1250+", "114", "100%" → 6236 / 1250 / 114 / 100. Kəsr və tarixə bənzəyən ("12:30", "1/2") — yox
export function parseCount(text) {
  const s = String(text || '').trim()
  if (!s || s.length > 16) return null
  const m = s.match(/^([^\d]{0,3})(\d{1,3}(?:[\s  .,']\d{3})+|\d+)([^\d]{0,4})$/)
  if (!m || /[:/]/.test(m[1] + m[3])) return null
  const n = parseInt(m[2].replace(/[^\d]/g, ''), 10)
  return Number.isFinite(n) && n > 0 ? n : null
}

function splitWords(h) {
  // Yalnız TƏK mətn düyünlü başlıq. React həmin düyünü tutur — onu yaddaşda
  // saxlayırıq və animasiyadan sonra QAYTARIRIQ (React yeniləməsi itməsin).
  if (h.hasAttribute('data-wow-split') || h.childNodes.length !== 1) return
  const node = h.firstChild
  if (!node || node.nodeType !== 3) return
  const text = node.nodeValue
  const words = text.split(/(\s+)/)
  const real = words.filter(w => w.trim())
  if (real.length < 1 || real.length > 14) return
  h.setAttribute('data-wow-split', '')
  const frag = document.createDocumentFragment()
  let i = 0
  for (const w of words) {
    if (!w.trim()) { frag.appendChild(document.createTextNode(w)); continue }
    const s = document.createElement('span')
    s.className = 'wow-w'
    s.setAttribute('aria-hidden', 'true')
    s.style.setProperty('--wi', String(i++))
    s.textContent = w
    frag.appendChild(s)
  }
  // Ekran oxuyucusu üçün tam mətn bir dəfə
  const sr = document.createElement('span')
  sr.className = 'ui-sr-only'
  sr.textContent = text
  frag.appendChild(sr)
  h.replaceChildren(frag)
  const restore = () => {
    if (!h.isConnected) return
    // React bu arada başlığı özü yeniləyibsə (textContent) — dəyməyirik
    if (h.querySelector(':scope > .wow-w')) h.replaceChildren(node)
    h.removeAttribute('data-wow-split')
    h.setAttribute('data-wow-split-done', '')
  }
  setTimeout(restore, 600 + i * 70 + 700)
}

function initHero() {
  const fineWide = mq('(min-width: 768px)')
  const io = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((entries) => {
      for (const en of entries) en.target.toggleAttribute('data-wow-paused', !en.isIntersecting)
    })
    : null
  const add = () => {
    const red = heavyOff()
    // Öz hero-su olan səhifələr (ana səhifə): data-wow-pause — ekrandan çıxanda pauza
    document.querySelectorAll('[data-wow-pause]:not([data-wow-pause-on])').forEach(el => {
      el.setAttribute('data-wow-pause-on', '')
      io?.observe(el)
    })
    document.querySelectorAll('.ui-page-hero:not([data-wow-aurora])').forEach(h => {
      h.setAttribute('data-wow-aurora', '')
      const a = document.createElement('div')
      a.className = 'wow-aurora'
      a.setAttribute('aria-hidden', 'true')
      // 1–3: aurora ləkələri; ulduz; 4-cü və 5-ci: mövsüm bəzəkləri (data-season)
      a.innerHTML = '<i></i><i></i><i></i><b class="wow-star"></b><b class="wow-star wow-star--sm"></b><b class="wow-crescent"></b><b class="wow-sparkles"></b>'
      if (fineWide.matches) {
        a.children[0].setAttribute('data-parallax', '0.12')
        a.children[1].setAttribute('data-parallax', '0.22')
        a.children[3].setAttribute('data-parallax', '0.3')
      }
      h.appendChild(a)
      io?.observe(h)
      if (red) return
      const h1 = h.querySelector('h1')
      if (h1 && !firstPaintWindow && navigatedAway() && h.closest('.page-enter')) splitWords(h1)
      // Hero rəqəmləri: görünəndə 0-dan sayır (useReveal.js → data-count)
      h.querySelectorAll('.ui-page-hero__stats b, .ui-page-hero__stats strong, .ui-num').forEach(n => {
        if (n.hasAttribute('data-count') || n.childNodes.length !== 1 || n.firstChild.nodeType !== 3) return
        const v = parseCount(n.textContent)
        if (v != null && v >= 3) n.setAttribute('data-count', String(v))
      })
    })
  }
  onDomChange(add)
}

/* ── 5. Sekmə / seqment indikatoru ── */
const IND_WRAP = '.ui-tabs, .ui-segmented'
const IND_ACTIVE = ':scope > [aria-selected="true"], :scope > [aria-checked="true"], :scope > [aria-pressed="true"], :scope > .is-active'
function initIndicator() {
  const wraps = new Set()
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => schedule()) : null
  let raf = 0
  const measure = () => {
    raf = 0
    const reads = []
    for (const w of wraps) {
      if (!w.isConnected) { wraps.delete(w); ro?.unobserve(w); continue }
      const act = w.querySelector(IND_ACTIVE)
      reads.push([w, act ? { x: act.offsetLeft, y: act.offsetTop, w: act.offsetWidth, h: act.offsetHeight } : null])
    }
    for (const [w, m] of reads) {
      if (!m || !m.w) { w.removeAttribute('data-wow-ind'); continue }
      w.style.setProperty('--ind-x', `${m.x}px`)
      w.style.setProperty('--ind-y', `${m.y}px`)
      w.style.setProperty('--ind-w', `${m.w}px`)
      w.style.setProperty('--ind-h', `${m.h}px`)
      // İlk ölçüdə keçid yoxdur (indikator yerində doğulur)
      if (!w.hasAttribute('data-wow-ind')) {
        w.setAttribute('data-wow-ind', 'init')
        requestAnimationFrame(() => requestAnimationFrame(() => { if (w.isConnected) w.setAttribute('data-wow-ind', '') }))
      }
    }
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(measure) }
  const scan = () => {
    document.querySelectorAll(IND_WRAP).forEach(w => {
      if (wraps.has(w)) return
      wraps.add(w)
      ro?.observe(w)
    })
    schedule()
  }
  onDomChange(scan)
  // React seçimi yeniləyəndən sonra (bir kadr sonra) ölç
  const later = (e) => {
    if (e.target instanceof Element && e.target.closest(IND_WRAP)) requestAnimationFrame(schedule)
  }
  document.addEventListener('click', later, { passive: true })
  document.addEventListener('keyup', later, { passive: true })
  window.addEventListener('resize', schedule, { passive: true })
}

/* ── 6. Mövsüm (hicri təqvim) ── */
/** Hicri tarixdən mövsüm (saf funksiya — test olunur) */
export function seasonOf(h) {
  if (!h) return ''
  if (h.month === 9) return 'ramadan'
  if (h.month === 10 && h.day <= 3) return 'eid'
  if (h.month === 12 && h.day >= 10 && h.day <= 13) return 'eid'
  if (h.month === 12 && h.day <= 9) return 'hajj'
  return ''
}
const SEASONS = ['ramadan', 'eid', 'hajj']
function initSeason() {
  const root = html()
  let forced = ''
  try { forced = new URLSearchParams(window.location.search).get('season') || '' } catch { /* */ }
  if (SEASONS.includes(forced)) root.setAttribute('data-season', forced)
  // Hicri tarixdən mövsüm artıq burada hesablanmır: main.jsx ilk render-dən əvvəl
  // utils/hijriMonth.js → applyHijriMonth() ilə data-hmonth və data-season-u birlikdə qoyur
  // (tək hicri hesab; fənərlər və vurğu ilk kadrdan görünür)
}

/* ── 7. Oxu irəliləyişi ── */
function initProgress() {
  if (document.querySelector('.wow-progress')) return
  const bar = document.createElement('div')
  bar.className = 'wow-progress'
  bar.setAttribute('aria-hidden', 'true')
  document.body.appendChild(bar)
}

/* ── 8. Səhifə yüklənmə zolağı (App.jsx → markRouteLoading) ── */
let loading = 0
let loadTimer = 0
export function markRouteLoading(promise) {
  if (typeof document === 'undefined' || !promise?.finally) return promise
  loading++
  clearTimeout(loadTimer)
  html().classList.add('qm-route-loading')
  html().classList.remove('qm-route-done')
  const end = () => {
    loading = Math.max(0, loading - 1)
    if (loading) return
    html().classList.remove('qm-route-loading')
    html().classList.add('qm-route-done')
    loadTimer = setTimeout(() => html().classList.remove('qm-route-done'), 500)
  }
  promise.then(end, end)
  return promise
}

/* ── 9. Səhifə keçidi: View Transitions API (App.jsx → navigate) ── */
let vtResolve = null
/** Yeni səhifə commit olunanda App çağırır — keçid yeni kadrı çəkir */
export function routeCommitted() {
  const r = vtResolve
  vtResolve = null
  r?.()
  phoneMorphLand()
}
/**
 * go() — naviqasiya. Dəstək varsa View Transition içində — Keçid A "fade-through"
 * (vau3.css §11: köhnə kadr 160 ms-də solur, yeni 340 ms-də yerinə oturur; əvvəlki
 * xatəm "iris"-i 2026-11-24-də götürüldü); yoxsa adi (.page-enter solması işləyir).
 */
export function withViewTransition(go) {
  if (cardMorphing) { go(); return }   // kart keçidi (§9b) artıq gedir — iç-içə keçid onu kəsərdi
  if (typeof document === 'undefined' || typeof document.startViewTransition !== 'function' ||
    reduced() || document.visibilityState !== 'visible' || mq('(max-width: 767.98px)').matches) { go(); return }
  try {
    const root = html()
    root.classList.add('qm-vt')
    const vt = document.startViewTransition(() => new Promise((resolve) => {
      vtResolve = resolve
      go()
      // Səhifə ilişsə belə keçid gözləməsin
      setTimeout(() => { if (vtResolve === resolve) routeCommitted() }, 900)
    }))
    vt.finished.catch(() => {}).finally(() => root.classList.remove('qm-vt'))
    vt.ready?.catch?.(() => {})
    vt.updateCallbackDone?.catch?.(() => {})
  } catch {
    go()
  }
}

/**
 * Telefon (v5.5): toxunan anda köhnə <main> sola sürüşüb sönükləşir
 * (motion.css → .page-leave, yalnız transform/opacity — kompozitorda gedir,
 * React yeni səhifəni qurarkən də donmur). Yeni <main> (key={page}) gələndə
 * sinif öz-özünə itir; naviqasiya baş tutmasa 4 s sonra geri alınır.
 * NİYƏ View Transition yox: telefonda köhnə kadrın şəkli yeni səhifə
 * hazır olana qədər (CPU ×4: 0.6–1.1 s) donmuş qalırdı — ölçülüb.
 */
export function leavePage(mainId) {
  if (typeof document === 'undefined' || reduced() || !mq('(max-width: 767.98px)').matches) return
  const el = document.getElementById(mainId)
  if (!el || el.classList.contains('page-leave')) return
  el.classList.add('page-leave')
  setTimeout(() => el.classList.remove('page-leave'), 4000)
}

/* ── 9b. Kart → səhifə (v5.8, yalnız ≥768px, View Transitions API) ──
   Kartdakı linkə (surə, ad, dərs, səhabə…) adi klikdə kartın başlığı yeni səhifənin
   başlığına (main h1 və ya açılan pəncərənin h1/h2) "uçur", qalanı adi çarpaz keçiddir.
   Necə: klik capture fazasında saxlanır → startViewTransition köhnə kadrı çəkir →
   callback içində eyni klik təkrar göndərilir (React öz naviqasiyasını edir) → yeni
   başlıq görünəndə (ən çox 700 ms) keçid başlayır. Ünvan dəyişməsə — sadəcə bitir.
   Səhabə kartlarının öz medalyon keçidi var (SahabePage) — onlara toxunulmur. */
let cardMorphing = false
let cardBypass = false
const CARD_SEL = '.surah-card, [class*="-card"], [class*="__card"], .ui-card'
// Başlıq — prioritet sırası ilə (ilk tapılan seçici qalib gəlir, sənəd sırası yox)
const TITLE_SEL = ['[data-vt-title]', '.surah-name-ar', 'h2', 'h3', 'h4', '[class*="__title"]', '[class*="-title"]', '[class*="__ttl"]', '[class*="-translit"]', '[class*="-name"]']
// Səhifə kartları: ana səhifənin kafelləri və «Əlaqəli bölmələr» (RelatedLinks, RELATED)
const PAGE_CARD_SEL = '.ui-tile, .ui-list--tiles .ui-list__item, [class*="related"] .ui-list__item'
const cardOf = (a) => (a.matches(CARD_SEL) || a.matches(PAGE_CARD_SEL) ? a : a.closest(CARD_SEL))
// Səhifə kartında yalnız başlığın özü ad alır (alt yazı yox)
const titleOf = (card) => (card.matches(PAGE_CARD_SEL)
  ? card.querySelector('[data-vt-title], .ui-tile__title') || card.querySelector('.ui-list__item > span')
  : card.querySelector(TITLE_SEL))
const saveData = () => { try { return Boolean(navigator.connection?.saveData) } catch { return false } }
function morphTarget() {
  const dlg = document.querySelector('[role="dialog"][aria-modal="true"]')
  return (dlg && dlg.querySelector('h1, h2')) || document.querySelector('main h1')
}
function initCardMorph() {
  if (typeof document.startViewTransition !== 'function') return
  document.addEventListener('click', (e) => {
    if (cardBypass || cardMorphing || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (reduced() || saveData() || document.visibilityState !== 'visible' || mq('(max-width: 767.98px)').matches) return
    const a = e.target.closest?.('a[href^="/"]')
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.closest('header, nav, footer, [data-sp-id], [data-no-morph]')) return
    try { if (new URL(a.href).pathname === location.pathname) return } catch { return }
    const card = cardOf(a)
    if (!card) return
    // Planşet / yatıq telefon: View Transition toxunuş cihazlarında ləngdir (LangContext) — adi keçid
    if (card.matches(PAGE_CARD_SEL) && mq('(hover: none) and (pointer: coarse)').matches) return
    const title = titleOf(card)
    if (!title || !title.textContent.trim()) return
    const r = title.getBoundingClientRect()
    if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return
    e.preventDefault(); e.stopImmediatePropagation()
    const oldPath = location.pathname, oldTarget = morphTarget()
    let target = null
    const root = html()
    cardMorphing = true
    title.style.viewTransitionName = 'qm-card'
    // Surə kartının rozeti (data-vt-glyph) yeni səhifənin rozetinə "uçur" (QuranPage)
    const glyph = card.querySelector('[data-vt-glyph]')
    let glyphTarget = null
    if (glyph) glyph.style.viewTransitionName = 'qm-card-glyph'
    root.classList.add('qm-vt', 'qm-vt-card')
    const done = () => {
      cardMorphing = false
      title.style.viewTransitionName = ''
      if (glyph) glyph.style.viewTransitionName = ''
      if (target) target.style.viewTransitionName = ''
      if (glyphTarget) glyphTarget.style.viewTransitionName = ''
      root.classList.remove('qm-vt', 'qm-vt-card')
    }
    try {
      const vt = document.startViewTransition(() => new Promise((resolve) => {
        title.style.viewTransitionName = ''
        if (glyph) glyph.style.viewTransitionName = ''
        cardBypass = true
        try { a.click() } finally { cardBypass = false }
        const t0 = performance.now()
        const tick = () => {
          const t = morphTarget()
          if (location.pathname !== oldPath && t && t !== oldTarget) {
            target = t; t.style.viewTransitionName = 'qm-card'
            if (glyph) { glyphTarget = document.querySelector('main [data-vt-glyph]:not(.surah-card *)'); if (glyphTarget) glyphTarget.style.viewTransitionName = 'qm-card-glyph' }
            resolve(); return
          }
          if (performance.now() - t0 > 700) { resolve(); return }
          setTimeout(tick, 16)
        }
        tick()
      }))
      vt.finished.then(done, done)
      vt.ready?.catch?.(() => {})
      vt.updateCallbackDone?.catch?.(() => {})
    } catch {
      done()
      cardBypass = true
      try { a.click() } finally { cardBypass = false }
    }
  }, true)
}

/* ── 9c. Telefon: kart → səhifə (Keçid B, 2026-11-24) — View Transition YOX ──
   Telefonda View Transition köhnə kadrı 0.6–1.1 s dondururdu (ölçülüb, CPU ×4) — orada yalnız
   güclü cihazda (navigator.deviceMemory ≥ 4, Save-Data yox) kartın başlığı yeni səhifənin
   başlığına FLIP ilə "uçur": klikdə başlığın yeri yadda saxlanır (oxu — yazı yoxdur), yeni h1
   görünəndə ona tərs transform verilib Web Animations ilə yerinə gətirilir (yalnız transform,
   kompozitorda). Zəif cihazda — adi solma keçidi (Keçid A: .page-leave → .page-enter). */
let phoneMorph = null
const phoneCapable = () => {
  try { return (navigator.deviceMemory || 8) >= 4 && !navigator.connection?.saveData } catch { return false }
}
function initPhoneMorph() {
  document.addEventListener('click', (e) => {
    phoneMorph = null
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (!mq('(max-width: 767.98px)').matches || reduced() || !phoneCapable()) return
    const a = e.target.closest?.('a[href^="/"]')
    if (!a || a.target === '_blank' || a.closest('header, nav, footer, [data-sp-id], [data-no-morph]')) return
    const card = cardOf(a)
    const title = card && titleOf(card)
    if (!title || !title.textContent.trim()) return
    const r = title.getBoundingClientRect()
    if (!r.width || !r.height || r.bottom < 0 || r.top > window.innerHeight) return
    phoneMorph = { r, at: performance.now(), path: location.pathname, old: document.querySelector('main h1') }
  }, true)
}
function phoneMorphLand() {
  const pm = phoneMorph
  if (!pm || typeof document === 'undefined') return
  const t0 = performance.now()
  const step = () => {
    if (phoneMorph !== pm) return
    if (performance.now() - t0 > 700 || performance.now() - pm.at > 2500) { phoneMorph = null; return }
    const h = document.querySelector('main:not([data-motion-pop-id]) h1')
    if (location.pathname === pm.path || !h || h === pm.old) { requestAnimationFrame(step); return }
    phoneMorph = null
    const n = h.getBoundingClientRect()
    if (!n.width || !n.height || typeof h.animate !== 'function') return
    const rtl = getComputedStyle(h).direction === 'rtl'
    const dx = rtl ? pm.r.right - n.right : pm.r.left - n.left
    const dy = pm.r.top - n.top
    const s = Math.max(0.3, Math.min(1.5, pm.r.height / n.height))
    try {
      // data-vt-flip — keçid gedərkən (e2e: tests/e2e/ui-polish-a.spec.js)
      h.setAttribute('data-vt-flip', '')
      const anim = h.animate([
        { transformOrigin: rtl ? 'top right' : 'top left', transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${s.toFixed(3)})` },
        { transformOrigin: rtl ? 'top right' : 'top left', transform: 'none' },
      ], { duration: 460, easing: 'cubic-bezier(.22, 1, .36, 1)' })
      const off = () => h.removeAttribute('data-vt-flip')
      anim.finished.then(off, off)
    } catch { h.removeAttribute('data-vt-flip') }
  }
  requestAnimationFrame(step)
}

export function initWow() {
  if (started || typeof window === 'undefined' || typeof document === 'undefined') return
  started = true
  const go = () => {
    // Gizli başlanğıc vəziyyətləri yalnız bu sinif altında (wow.css)
    if (!reduced()) html().classList.add('wow-ready')
    // content-visibility (ui.css → .ui-cv) avtomatlaşdırılmış brauzerdə
    // (tam səhifə ekran şəkli) bölmələri boş göstərirdi — orada söndürülür
    try { if (navigator.webdriver) html().classList.add('no-cv') } catch { /* */ }
    initPointer()
    initEnter()
    initAnim()
    initParallax()
    initHero()
    initIndicator()
    initProgress()
    initSeason()
    initCardMorph()
    initPhoneMorph()
    // İlk boyamadan ~0.9 san sonra ekrandakı elementlər də animasiya ilə girir
    setTimeout(() => { firstPaintWindow = false }, 900)
    // "Hərəkəti azalt" sonradan açılsa — sinif götürülür, heç nə gizli qalmır
    const sync = () => html().classList.toggle('wow-ready', !reduced())
    try { window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', sync) } catch { /* */ }
    new MutationObserver(sync).observe(html(), { attributes: true, attributeFilter: ['class'] })
  }
  if (document.body) go()
  else document.addEventListener('DOMContentLoaded', go, { once: true })
}
