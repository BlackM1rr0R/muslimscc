import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App, { preloadInitialPage } from './App.jsx'
// Öz-hostinqli şriftlər — globals.css-dən ƏVVƏL (bax: src/assets/fonts/fonts.css).
// Əvvəl index.html-də render-blocking Google Fonts <link>-i idi.
import './assets/fonts/fonts.css'
import './styles/globals.css'
// Rəng palitraları (İznik, Əndəlus, Səmərqənd, Gecə qızılı) + OLED qara — tokenləri globals.css-dən SONRA yenidən təyin edir
import './styles/palettes.css'
// Mehrab tağı: kartın tağlı başı (.ui-arch) və bölmə ayırıcısı (.ui-arch-div)
import './styles/arch.css'
import './styles/heroes.css'
// Hərəkət tokenləri, toxunuş rəyi, səhifə keçidi və mobil UI dəsti (.m-row, .m-check …)
import './styles/motion.css'
// "Vau" qatı: kursor işığı, kartların qalxması, hero aurora, oxu zolağı (utils/wow.js)
import './styles/wow.css'
// VAU 3 (dizayn v5): 3D ikonlar, sürüşmə animasiyaları, dil zolağı, CTA, footer v5
import './styles/vau3.css'
import './styles/perf-touch.css'
// Dizayn v6: src/motion komponentlərinin stilləri (.mo-*, DESIGN.md §7.3)
import './styles/motion-kit.css'
// Hicri ayın bəzəyi (html[data-hmonth]): haram aylar, Ramazan, Zülhiccənin on günü
import './styles/HijriMonth.css'
import { initReveal } from './hooks/useReveal'
import { initErrorReporting } from './utils/errorReport'
import { initWow } from './utils/wow'
import { initVau3 } from './utils/vau3'
import { whenIdle } from './utils/idle'
import { initInputModality } from './hooks/useInputModality'
import { readA11yPrefs, applyA11yPrefs, saveA11yPrefs } from './utils/a11yPrefs'
import { startUpdateWatcher } from './utils/appUpdate'
import { applyUiDictBoot } from './i18n/load'
import { installDateLocale } from './utils/uiText'
import { parsePath, uiLang } from './seo/routes'
import { currentAsrFactor } from './utils/madhab'
import { applyHijriMonth } from './utils/hijriMonth'

// Telegram mini tətbiqi (server/telegramBot.js → web_app) ünvana "#tgWebAppData=…" əlavə edir: orada istifadəçinin Telegram adı / id-si
// var. Sayt onu işlətmir — paylaşılan keçidlərə düşməsin deyə dərhal silinir
if (window.location.hash.startsWith('#tgWebApp')) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)

// Fokus halqası yalnız klaviatura ilə (toxunuşdan sonra narıncı halqa yox)
// və [data-reveal] elementləri üçün tək qlobal IntersectionObserver
initInputModality()
// Əlavə dildə tarixlər həmin dilin formatında (lüğət aktiv olanda — utils/uiText.js)
installDateLocale()
initReveal()
initErrorReporting()
initWow()
initVau3()
// Canlı səma (v5.6): hero işığı günəşin real mövqeyini izləyir — boş vaxtda,
// ayrıca kiçik chunk (ilk render-ə təsiri yoxdur). utils/livingSky.js
whenIdle({ delay: 600 }).then(() => import('./utils/livingSky').then(m => m.initLivingSky()).catch(() => {}))
// Sayt sürəti ölçümü (LCP/CLS/INP) — açılışların ~10%-i, yalnız cəmlər, kukisiz (utils/webVitals.js,
// server/webVitals.js). Nümunə burada seçilir — qalan 90%-də chunk heç yüklənmir
if (Math.random() < 0.1) {
  whenIdle({ delay: 1500 }).then(() => import('./utils/webVitals')).then((m) => { if (m.shouldMeasure()) m.initWebVitals() }).catch(() => {})
}

// Saxlanmış əlçatanlıq tərcihləri (şrift ölçüsü, kontrast, tema …) İLK
// RENDER-DƏN ƏVVƏL <html>-ə tətbiq olunur. PERFORMANS: panelin UI-si artıq
// tənbəl chunk-dır (AccessibilityWidget.jsx); əvvəl tərcihlər panel
// komponentinin useEffect-ində — ilk commit-dən sonra — tətbiq olunurdu.
// Yaddaşa da yazılır — əvvəl bunu dokun AccessibilityWidget-i HƏR açılışda mount anında edirdi;
// dok indi tənbəl chunk-dır (App.jsx → DockHost). Açar sinxronlanan məlumatdadır: yazı avtomatik
// sinxronizasiyanın ilk dövründən (utils/autoSync) SONRA olsa, məlumat yenidən "dəyişmiş" sayılır və
// iki cihazın birləşməsi pozulurdu (tests/e2e/sync.spec.js — "avtomatik sinxronizasiya").
{
  const a11y = readA11yPrefs()
  applyA11yPrefs(a11y)
  saveA11yPrefs(a11y)
}
// Hicri ay (haram ay / Ramazan / Zülhiccənin on günü) — <html data-hmonth>, yalnız CSS dəyişənləri.
// Prerender tarixi bilmir; atribut ilk render-dən əvvəl qoyulur (layout dəyişmir)
try { applyHijriMonth() } catch { /* bəzəkdir */ }

// ── Service Worker qeydiyyatı (PWA) ──
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

// Yeni versiya çıxanda açıq sayt / ana ekrandakı tətbiq özü yenilənsin
startUpdateWatcher()

// /prayer/<şəhər>: prerender olunmuş statik aylıq cədvəldə əsr 1×-dir (SEO üçün düzgün). Hənəfi
// seçilibsə, React kökü əvəz edənə qədər görünən cədvəldə də əsr 2× olsun (src/seo/staticPrayerAsr.js)
{
  const pp = parsePath(window.location.pathname)
  if (pp.key === 'prayer' && pp.param && currentAsrFactor() === 2 && document.querySelector('table.seo-static__table[data-city]')) {
    import('./seo/staticPrayerAsr')
      .then((m) => m.patchStaticPrayerAsr(document, 2, uiLang(pp.lang)))
      .catch(() => { /* statik cədvəl — tətbiq onsuz da canlı vaxtı göstərəcək */ })
  }
}

function render() {
  const root = ReactDOM.createRoot(document.getElementById('root'))
  // PERFORMANS (TBT): ilk render startTransition ilə — React render fazasını
  // ~5 ms-lik hissələrə bölür və aralarda brauzerə nəfəs verir. Əvvəl ana
  // səhifənin ilk render-i tək uzun tapşırıq idi (Lighthouse mobil: ~490 ms).
  // Ana səhifənin statik ilk ekranı varsa ([data-home-static], scripts/seo-body.mjs) — məzmun artıq
  // ekrandadır: render transition-suz (hissələrə bölünmədən) gedir. Time-slicing burada React-in
  // qoşulmasını ~0.6 s gecikdirirdi (CPU ×4, ölçülüb 2026-11-25) — brauzer hər fasilədə görünən
  // səhifəni yenidən çəkirdi; TBT dəyişmədi.
  const run = document.querySelector('[data-home-static]') ? (fn) => fn() : React.startTransition
  run(() => {
    root.render(
      <React.StrictMode>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </React.StrictMode>
    )
  })
}

// Ana səhifənin chunk-ı (lazy, prerender HTML-də modulepreload) hazır olanda
// render — ilk kadrda spinner/CLS olmasın (bax: App.jsx → preloadInitialPage).
// Yükləmə uğursuz olsa belə render olunur (React.lazy özü yenidən cəhd edir).
// Əlavə dildə (/id/…) interfeys lüğəti də ilk render-dən əvvəl — ingiliscə
// yazılar bir anlıq görünüb dəyişməsin (src/utils/uiText.js). 2026-12-20: yalnız qabığın və açılan
// səhifənin hissələri (~50–90 KB gzip əvəzinə ~650 KB) — bütöv lüğət sonra gəlir (i18n/load.js → applyUiDictBoot)
Promise.all([
  preloadInitialPage(window.location.pathname).catch(() => {}),
  applyUiDictBoot(parsePath(window.location.pathname).lang).catch(() => {}),
]).then(render)
