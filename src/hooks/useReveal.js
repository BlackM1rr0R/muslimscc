// ═══════════════════════════════════════════════════════
// Sürüşəndə görünmə (reveal) — TƏK qlobal IntersectionObserver
//
// İstifadə (səhifələrdə JS lazım deyil — yalnız atribut):
//   <section data-reveal>…</section>                 yumşaq görünmə + 12px qalxma
//   <div data-reveal="fade">…</div>                   yalnız görünmə
//   <div data-reveal="scale">…</div>                  görünmə + .97 → 1
//   <div data-reveal="down|left|right|zoom|blur">     istiqamət / böyümə / bulanıqdan aydınlaşma
//   <ul data-reveal="stagger">…</ul>                  UŞAQLAR növbə ilə (45ms, ən çox 10)
//   <ul data-reveal="stagger-zoom|-fade|-left|-right|-blur">  uşaqlar növbə ilə, uyğun hərəkətlə
//   <div data-reveal data-reveal-delay="120">         əlavə gecikmə (ms, ≤ 400)
//   <span data-count="6236">6 236</span>              RƏQƏM SAYĞACI: görünəndə 0-dan sayır
//       data-count-duration="1600" (ms) — sonda mətn ƏVVƏLKİ KİMİ qalır
// Stillər: motion.css §5 (variantlar), §16 (sayğac). Sənəd: DESIGN.md → "Hərəkət".
//
// Təhlükəsizlik: element ƏVVƏLCƏ görünür. Gizli başlanğıc vəziyyəti
// (motion.css → [data-reveal-ready]:not([data-revealed])) yalnız müşahidəçi
// elementi həqiqətən izləməyə başlayanda qoyulur — JS işləməsə, brauzer
// IntersectionObserver bilməsə və ya "hərəkəti azalt" seçilibsə məzmun
// heç vaxt gizli qalmır. Hər element bir dəfə açılır və izlənmədən çıxır.
// Vəziyyət SİNİFLƏ yox, atributla (data-revealed) yazılır: React className-i
// yeniləyəndə sinfi silərdi və element yenidən gizlənərdi.
//
// Müşahidəçi bütün sayt üçün TƏKDİR (utils/revealIO.js — wow.js-in girişləri ilə ortaq).
//   <ul data-draw>…<Icon draw />…</ul>                 İkon A: qızılı xətt ikonu görünəndə özünü çəkir
// Yeni əlavə olunan elementləri (tənbəl yüklənən səhifələr) MutationObserver
// tapır; yoxlama requestAnimationFrame ilə bir kadra yığılır.
//
// Komponent daxilində ref ilə:
//   const ref = useReveal('stagger');  <ul ref={ref}>…</ul>
// ═══════════════════════════════════════════════════════

import { useCallback } from 'react'
import { watch, unwatch } from '../utils/revealIO'

const SELECTOR = '[data-reveal]:not([data-reveal-ready])'
// İkon A: <ul data-draw> içindəki <Icon draw /> ikonları görünəndə bir dəfə özünü çəkir (ui.css → .ic-draw)
const DRAW_SELECTOR = '[data-draw]:not([data-draw-ready])'
const COUNT_SELECTOR = '[data-count]:not([data-count-ready])'
const MAX_DELAY = 400
const COUNT_MS = 1200

// Scroll A (2026-11-24): öz müşahidəçisi yoxdur — utils/revealIO.js-in ortaq müşahidəçisi
let active = false
let started = false

function prefersReducedMotion() {
  try {
    // v5.5: zəif cihazda da görünmə animasiyası var (yalnız transform/opacity)
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('a11y-motion-user')
  } catch {
    return false
  }
}

function reveal(el) {
  el.setAttribute('data-revealed', '')
  unwatch(el, REVEAL_OWNER)
}

const REVEAL_OWNER = {
  entry(e) {
    if (e.isIntersecting) reveal(e.target)
    // Artıq ekranın YUXARISINDA (geri qayıdış, lövbər) — animasiyasız göstər
    else if (e.boundingClientRect.bottom < 0) { e.target.setAttribute('data-revealed', 'static'); unwatch(e.target, REVEAL_OWNER) }
  },
}
const DRAW_OWNER = {
  entry(e) {
    if (e.isIntersecting || e.boundingClientRect.bottom < 0) { e.target.setAttribute('data-drawn', ''); unwatch(e.target, DRAW_OWNER) }
  },
}

function trackDraw(el) {
  if (!active || !el || el.hasAttribute('data-draw-ready')) return
  el.setAttribute('data-draw-ready', '')
  watch(el, DRAW_OWNER)
}

/** Bir elementi izləməyə götür (artıq götürülübsə heç nə etmir) */
function track(el) {
  if (!active || !el || el.hasAttribute('data-reveal-ready')) return
  const d = parseInt(el.getAttribute('data-reveal-delay'), 10)
  if (d > 0) el.style.setProperty('--reveal-delay', `${Math.min(d, MAX_DELAY)}ms`)
  // v6.7 (perf): burada getBoundingClientRect YOXDUR — hər elementdə yazı → oxu növbəsi layout-u təkrar
  // hesablatdırırdı (ana səhifədə ~1 s CPU×4). "Ekranın yuxarısında qalıb" qərarı IO callback-indədir.
  el.setAttribute('data-reveal-ready', '')
  watch(el, REVEAL_OWNER)
}

// ── Rəqəm sayğacı ────────────────────────────────────
// React-in idarə etdiyi mətn düyününü ƏVƏZ ETMİRİK (textContent = … yeni
// düyün yaradardı və React sonrakı yeniləməni "itmiş" düyünə yazardı) —
// mövcud düyünün nodeValue-sunu dəyişirik və sonda ilkin mətni qaytarırıq.
let countIo = null

function formatLike(sample, value, decimals) {
  // İlkin mətndəki minlik ayırıcısını və onluq işarəsini saxla ("6 236", "6,236", "4,8")
  const g = sample.match(/\d([\s\u00a0\u202f.,'])\d{3}(?!\d)/)
  const group = g ? g[1] : ''
  const mark = group === ',' ? '.' : group === '.' ? ',' : (sample.includes(',') ? ',' : '.')
  const [int, frac] = value.toFixed(decimals).split('.')
  const grouped = group ? int.replace(/\B(?=(\d{3})+(?!\d))/g, group) : int
  return frac ? grouped + mark + frac : grouped
}

function runCount(el) {
  countIo?.unobserve(el)
  // Saytın əlçatanlıq panelində "hərəkəti azalt" — rəqəm dərhal son halında qalır
  if (document.documentElement.classList.contains('a11y-motion-user')) return
  const node = el.firstChild
  const target = parseFloat(el.getAttribute('data-count'))
  if (!node || node.nodeType !== 3 || el.childNodes.length !== 1 || !Number.isFinite(target)) return
  const original = node.nodeValue
  const m = original.match(/^(\D*)([\d\s\u00a0\u202f.,']*\d)(.*)$/s)
  if (!m) return
  const [, pre, numText, post] = m
  const decimals = (String(target).split('.')[1] || '').length
  const dur = Math.min(4000, parseInt(el.getAttribute('data-count-duration'), 10) || COUNT_MS)
  const t0 = performance.now()
  const ease = (t) => 1 - Math.pow(1 - t, 3)
  // PERFORMANS (2026-11-05 ölçüsü): əvvəl mətn HƏR KADRDA yazılırdı — hər yazı
  // stil + layout + rəngləmə (rəqəmin eni dəyişir, ətrafı yenidən yerləşir);
  // sürüşmədə əsas axının işinin böyük hissəsi bu idi. İndi:
  //   • eni son mətnə görə sabitlənir + bərabər enli rəqəmlər → layout yerində qalır
  //   • ən çox ~20 yazı/san və yalnız mətn dəyişəndə
  //   • sonda bütün müvəqqəti stillər qaldırılır
  const prevStyle = el.getAttribute('style')
  try {
    const w = el.getBoundingClientRect().width
    if (getComputedStyle(el).display === 'inline') el.style.display = 'inline-block'
    el.style.fontVariantNumeric = 'tabular-nums'
    if (w > 0) el.style.minWidth = `${Math.ceil(w)}px`
  } catch { /* stil ölçülmədi — sadəcə say */ }
  const restore = () => { if (prevStyle == null) el.removeAttribute('style'); else el.setAttribute('style', prevStyle) }
  let lastWrite = 0
  let lastText = ''
  const write = (text) => { if (text !== lastText) { node.nodeValue = text; lastText = text } }
  const step = (now) => {
    if (!el.isConnected || node.parentNode !== el) { restore(); return }
    // rAF vaxtı kadrın BAŞLANĞICIDIR — yüklü CPU-da t0-dan (performance.now) əvvəl ola bilər.
    // Mənfi t → ease mənfi → "-3300" kimi mətn (mənfi işarə + əlavə rəqəm): rəqəm enlənir,
    // hero-dakı rəqəmlər sətri ikiyə bölünürdü (/quran: 302→335 px, CLS 0.31). 0…1 arası sıxılır.
    const t = Math.max(0, Math.min(1, (now - t0) / dur))
    if (t >= 1) { node.nodeValue = original; restore(); return }
    if (now - lastWrite >= 48) {
      lastWrite = now
      write(pre + formatLike(numText, target * ease(t), decimals) + post)
    }
    requestAnimationFrame(step)
  }
  write(pre + formatLike(numText, 0, decimals) + post)
  requestAnimationFrame(step)
}

function trackCount(el) {
  if (!countIo || el.hasAttribute('data-count-ready')) return
  el.setAttribute('data-count-ready', '')
  countIo.observe(el)
}

function scan(root = document) {
  if (!active) return
  root.querySelectorAll?.(SELECTOR).forEach(track)
  root.querySelectorAll?.(DRAW_SELECTOR).forEach(trackDraw)
  root.querySelectorAll?.(COUNT_SELECTOR).forEach(trackCount)
}

/**
 * Qlobal müşahidəçini bir dəfə işə sal (main.jsx çağırır).
 * Hərəkət azaldılıbsa və ya brauzer dəstəkləmirsə heç nə etmir — məzmun görünür qalır.
 */
export function initReveal() {
  if (started || typeof window === 'undefined') return
  started = true
  if (!('IntersectionObserver' in window) || prefersReducedMotion()) return

  // Ortaq müşahidəçi (utils/revealIO.js): threshold 0 — elementin İSTƏNİLƏN hissəsi görünən kimi
  // açılır (ekrandan ~12 dəfə hündür blok da); rootMargin 0 — səhifənin ən sonundakı kart da
  // açılır. Hər iki halı tests/e2e/reveal.spec.js tutur.
  active = true

  countIo = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) runCount(e.target)
  }, { threshold: 0.6 })

  document.documentElement.classList.add('qm-reveal-on')

  let raf = 0
  const schedule = () => {
    if (raf) return
    raf = requestAnimationFrame(() => { raf = 0; scan() })
  }
  // Yalnız yeni element və ya data-reveal/data-count atributu — mətn dəyişikliyi (geri sayım) skan etdirmir
  const mo = new MutationObserver((records) => {
    if (records.some(r => r.type !== 'childList' || [...r.addedNodes].some(n => n.nodeType === 1))) schedule()
  })
  const attach = () => {
    scan()
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-reveal', 'data-count', 'data-draw'] })
  }
  if (document.body) attach()
  else window.addEventListener('DOMContentLoaded', attach, { once: true })
}

/**
 * Ref hook: elementə data-reveal qoyur və dərhal izləməyə götürür.
 *   const ref = useReveal()            // 'up'
 *   const ref = useReveal('stagger')
 */
export function useReveal(variant = 'up', delayMs = 0) {
  return useCallback((el) => {
    if (!el) return
    if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', variant)
    if (delayMs > 0 && !el.hasAttribute('data-reveal-delay')) el.setAttribute('data-reveal-delay', String(delayMs))
    track(el)
  }, [variant, delayMs])
}

export default useReveal
