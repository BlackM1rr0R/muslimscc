import { createContext, useContext, useState, useEffect, useRef, Fragment } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ALL_LANGS, DEFAULT_LANG, parsePath, exactPathFor, setLinkLang, uiLang, dirOf, hasPageInLang } from '../seo/routes'
import { browserLang, canAutoRedirect } from '../utils/browserLang'
import { applyUiDict } from '../i18n/load'
import { uiDictLang } from '../utils/uiText'
import { cachedPrayerDark, THEME_SYNC_EVENT } from '../utils/prayerThemeCore'
import { themeColorFor } from '../utils/palette'

const LangCtx = createContext(null)

// ── Tema ──────────────────────────────────────────────
// Qayda (sahibin qərarı): istifadəçi ay/günəş düyməsi ilə özü seçməyibsə,
// sayt telefonun/sistemin rejimini izləyir (ilk gələn, telefonu qaranlıq
// rejimdə olan ziyarətçi qaranlıq saytı görür) və sistem dəyişəndə canlı
// dəyişir. Düyməyə basılan andan saxlanmış seçim ('dark' | 'light') qalib gəlir.
// index.html-in <head>-indəki kiçik skript EYNİ qaydanı React yüklənməmiş
// tətbiq edir (açıq temanın bir anlıq yanıb-sönməsi olmasın) — biri dəyişsə,
// o biri də dəyişməlidir.
const THEME_KEY = 'muslim_cc_theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Saxlanmış seçim: 'dark' | 'light' | null (seçilməyib və ya yaddaş bağlıdır). */
function readStoredTheme() {
  try {
    const v = localStorage.getItem(THEME_KEY)
    return v === 'dark' || v === 'light' ? v : null
  } catch { /* yaddaş bağlıdır */ return null }
}

/** Sistemin qaranlıq rejim sorğusu (dəstəklənmirsə null). */
function darkQuery() {
  try { return window.matchMedia ? window.matchMedia(DARK_QUERY) : null } catch { return null }
}

/**
 * Saytın effektiv teması: "Namaz vaxtına görə" rejimi açıqdırsa — keşdəki
 * sübh/məğrib (şəhər yoxdursa sistem; utils/prayerThemeCore), yoxsa saxlanmış
 * seçim, o da yoxdursa sistemin rejimi.
 */
export function resolveSiteDark() {
  const p = cachedPrayerDark()
  if (p === true || p === false) return p
  if (p === 'system') return Boolean(darkQuery()?.matches)
  const stored = readStoredTheme()
  if (stored) return stored === 'dark'
  return Boolean(darkQuery()?.matches)
}

export function LangProvider({ children }) {
  const location = useLocation()
  const navigate = useNavigate()

  // Dil artıq URL-dən gəlir (/ru/quran → 'ru'), localStorage-dan yox.
  // Səbəb: Google hər dil variantını ayrıca URL kimi indeksləməlidir —
  // localStorage-a bağlı dil bütün dilləri eyni URL-də gizlədirdi.
  // Əlavə dildə (/id/quran — src/seo/langs.js) interfeys ingiliscədir:
  //   lang     — interfeys mətnlərinin dili (5 əsas dildən biri; LABELS[lang])
  //   siteLang — URL-in dili (Quran tərcüməsi, pathFor, <html lang>)
  const { lang: siteLang, key, param } = parsePath(location.pathname)
  const lang = uiLang(siteLang)
  // Render zamanı (effektdə yox): uşaq komponentlərin exactPathFor() çağırışları artıq bu dili görsün
  setLinkLang(siteLang)
  // Əlavə dilin interfeys lüğəti (src/i18n/<dil>.json; main.jsx ilk render-dən
  // əvvəl yükləyir). Dil dəyişəndə yenisi yüklənir — dictLang dəyişir, kontekst
  // istifadəçiləri yenidən çəkilir və pickUi() tərcüməni qaytarır
  const [dictLang, setDictLang] = useState(uiDictLang)
  // İnterfeysin istiqaməti: ərəbcə və interfeysi tərcümə olunmuş urdu/fars/puştu — rtl
  const uiDir = dictLang && dictLang === siteLang ? dirOf(siteLang) : dirOf(lang)
  useEffect(() => {
    let alive = true
    applyUiDict(siteLang).then(() => { if (alive) setDictLang(uiDictLang()) })
    return () => { alive = false }
  }, [siteLang])

  // Yaddaş bağlı ola bilər (brauzer sayt məlumatını bloklayır) — o halda
  // localStorage xəta atır; kök provayder çökməsin deyə hər müraciət qorunur.
  const [dark, setDark] = useState(resolveSiteDark)
  // Bu sessiyada düyməyə basılıbmı — yaddaş bağlı olsa belə seçim sistemə uduzmasın
  const userChoseRef = useRef(false)
  // MutationObserver-in görməsi üçün cari tema (bax aşağıda)
  const darkRef = useRef(dark)

  /** Dili dəyiş = eyni səhifənin (detal səhifəsində — eyni surənin/adın/səhabənin) başqa dildəki URL-inə keç. */
  const setLang = (l) => {
    if (!ALL_LANGS.includes(l)) return
    try { localStorage.setItem('muslim_cc_lang', l) } catch { /* yaddaş bağlıdır */ } // növbəti gəlişdə tərcih kimi
    // Əlavə dildə bu səhifə yoxdursa — həmin dildə Quran (dil seçicisi bunu yazır)
    const to = hasPageInLang(key, l) ? exactPathFor(key, l, param) : exactPathFor('quran', l)
    // Lüğət ƏVVƏL yüklənir, keçid və dictLang eyni render-də dəyişir: əks halda
    // səhifə əvvəl ingiliscə çəkilir, sonra lüğət gələndə ağac ikinci dəfə qurulur
    // (yanıb-sönmə; açıq menyu bağlanırdı)
    applyUiDict(l).catch(() => {}).then(() => {
      setDictLang(uiDictLang())
      navigate(to)
    })
    // Push açıqdırsa, serverdəki abunəlik də yeni dilə keçsin — azan
    // bildirişi istifadəçinin indiki dilində gəlsin. Abunəlik yoxdursa
    // push modulu ümumiyyətlə yüklənmir (açarlar: src/api/push.js)
    let hasToken = false
    try { hasToken = Boolean(localStorage.getItem('muslim_cc_push_endpoint')) } catch { /* yaddaş bağlıdır */ }
    if (hasToken) {
      import('../api/push')
        .then(m => m.updateTokenLocation?.())
        .catch(() => { /* şəbəkə yoxdur — növbəti yazılışda yenilənəcək */ })
    }
  }

  // v5.6: tema düymədən dairəvi dalğa kimi yayılır (View Transition, vau3.css
  // §15). Atribut keçidin İÇİNDƏ sinxron dəyişir — yeni kadr dərhal hazırdır
  // (React-in yenidən render-ini gözləmir, telefonda donma yoxdur). Dəstək
  // yoxdursa və ya hərəkət azaldılıbsa — adi ani keçid.
  const toggleDark = (e) => {
    userChoseRef.current = true
    const next = !darkRef.current
    const root = document.documentElement
    const apply = () => {
      darkRef.current = next
      try { localStorage.setItem(THEME_KEY, next ? 'dark' : 'light') } catch { /* yaddaş bağlıdır */ }
      if (next) root.setAttribute('data-theme', 'dark')
      else root.removeAttribute('data-theme')
    }
    let reduce = true
    try {
      reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('a11y-motion-user')
    } catch { /* */ }
    // «Fanar» (2026-11-29): toxunuşlu ekranda View Transition YOX — köhnə kadr 0,6–1,1 s donurdu
    // (CPU ×4, mobile-perf). Tema dərhal dəyişir, düymədən yüngül işıq halqası yayılır (yalnız
    // transform/opacity, kiçik fixed element — vau3.css §15c).
    let coarse = false
    try { coarse = window.matchMedia('(pointer: coarse)').matches } catch { /* */ }
    if (!reduce && coarse) {
      const r = e?.currentTarget?.getBoundingClientRect?.()
      const x = r ? r.left + r.width / 2 : window.innerWidth - 40
      const y = r ? r.top + r.height / 2 : 32
      apply()
      try {
        const g = document.createElement('span')
        g.className = `qm-fanar${next ? ' is-night' : ''}`
        g.setAttribute('aria-hidden', 'true')
        g.style.left = `${Math.round(x)}px`
        g.style.top = `${Math.round(y)}px`
        g.addEventListener('animationend', () => g.remove(), { once: true })
        document.body.appendChild(g)
        setTimeout(() => g.remove(), 1200)
      } catch { /* bəzəkdir */ }
    } else if (!reduce && typeof document.startViewTransition === 'function' && document.visibilityState === 'visible') {
      let x = e?.clientX, y = e?.clientY
      // Klaviatura ilə basılıb (koordinat yoxdur) — düymənin mərkəzindən
      if (!x && !y && e?.currentTarget?.getBoundingClientRect) {
        const r = e.currentTarget.getBoundingClientRect()
        x = r.left + r.width / 2; y = r.top + r.height / 2
      }
      if (!Number.isFinite(x) || !Number.isFinite(y)) { x = window.innerWidth - 40; y = 32 }
      const rad = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
      root.style.setProperty('--theme-x', `${Math.round(x)}px`)
      root.style.setProperty('--theme-y', `${Math.round(y)}px`)
      root.style.setProperty('--theme-r', `${Math.ceil(rad)}px`)
      root.classList.add('qm-theme-vt')
      try {
        const vt = document.startViewTransition(apply)
        vt.finished.catch(() => {}).finally(() => root.classList.remove('qm-theme-vt'))
        vt.ready?.catch?.(() => {})
      } catch { root.classList.remove('qm-theme-vt'); apply() }
    } else apply()
    setDark(next)
  }

  // <html lang> — URL-in dili (axtarış sistemi və ekran oxuyucusu üçün);
  // dir — interfeysin dili ilə: ingiliscə interfeys urdu səhifəsində də ltr
  // (tərcümə mətninin öz dir-i var — QuranPage.jsx); interfeys lüğəti yüklənibsə
  // (ui: true) interfeys həmin dildədir — urdu/fars/puştu rtl
  useEffect(() => {
    document.documentElement.lang = siteLang
    document.documentElement.dir = uiDir
  }, [siteLang, uiDir])

  useEffect(() => {
    darkRef.current = dark
    if (dark) {
      document.documentElement.setAttribute('data-theme', 'dark')
    } else {
      document.documentElement.removeAttribute('data-theme')
    }
    // Brauzer zolağının rəngi başlıqla eyni olsun — səhifə fonu (--surface-0):
    // işıqlı #f7f5ef (fil sümüyü), qaranlıq #0a1016. index.html skripti ilə EYNİ;
    // palitra / OLED seçilibsə — onun fonu (utils/palette.js)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColorFor(dark))
  }, [dark])

  // Sistem rejimi canlı dəyişəndə (telefon axşam avtomatik qaranlığa keçir)
  // izlə — amma yalnız istifadəçi hələ özü seçməyibsə. Seçimi hər dəfə
  // yaddaşdan oxuyuruq: başqa vərəqdə edilən seçim də nəzərə alınır.
  useEffect(() => {
    const mq = darkQuery()
    if (!mq) return undefined
    const onChange = (e) => {
      // Namaz rejimi: vaxtlar məlumdursa sistem dəyişikliyi nəzərə alınmır, şəhər yoxdursa — izlənir
      const p = cachedPrayerDark()
      if (p === true || p === false) return
      if (p !== 'system' && (userChoseRef.current || readStoredTheme())) return
      setDark(e.matches)
    }
    if (mq.addEventListener) mq.addEventListener('change', onChange)
    else mq.addListener?.(onChange) // köhnə Safari (<14)
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange)
      else mq.removeListener?.(onChange)
    }
  }, [])

  // Tema kənardan tətbiq olunanda (namaz vaxtı keçidi, əlçatanlıq panelində
  // rejim dəyişəndə — utils/prayerTheme.js, a11yPrefs.js) vəziyyət eyniləşsin:
  // düymənin ikonu düz olsun və aşağıdakı müşahidəçi köhnə temanı qaytarmasın
  useEffect(() => {
    const onSync = (e) => {
      const d = Boolean(e?.detail?.dark)
      darkRef.current = d
      setDark(d)
    }
    window.addEventListener(THEME_SYNC_EVENT, onSync)
    return () => window.removeEventListener(THEME_SYNC_EVENT, onSync)
  }, [])

  // Əlçatanlıq panelinin "Avto" teması data-theme-i yalnız saxlanmış seçimə
  // baxaraq qoyur/silir — sistemdən gələn qaranlığı bilmir və hər hansı ayar
  // dəyişəndə atributu silirdi (sayt açığa keçir, düymə isə "qaranlıq" qalırdı).
  // Atributun silinməsi "saytın öz seçimi qalsın" deməkdir: sayt qaranlıqdırsa,
  // geri qoyuruq. Panelin açıq "light"/"sepia" seçimlərinə toxunulmur.
  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return undefined
    const root = document.documentElement
    const mo = new MutationObserver(() => {
      if (darkRef.current && !root.hasAttribute('data-theme')) root.setAttribute('data-theme', 'dark')
    })
    mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])

  return (
    <LangCtx.Provider value={{ lang, siteLang, dictLang, dir: uiDir, setLang, dark, toggleDark }}>
      {/* Lüğət dəyişəndə (id ↔ en) ağac yenidən qurulur — useMemo-da saxlanmış
          köhnə yazılar qalmasın (src/utils/uiText.js) */}
      <Fragment key={dictLang || '-'}>{children}</Fragment>
    </LangCtx.Provider>
  )
}

export const useLang = () => useContext(LangCtx)

/**
 * İlk gəlişdə dil: saxlanmış tərcih, o yoxdursa — brauzerin dili
 * (src/utils/browserLang.js; ölkəyə/IP-yə görə yox). Brauzer seçimi bir dəfə
 * edilir və tərcih kimi yazılır — sonra istifadəçinin öz seçimi hakimdir.
 * Yalnız prefiksiz (az) URL-də işləyir ki, paylaşılan /en/quran kimi
 * linklər oğurlanmasın. Robotlar yönləndirilmir (canAutoRedirect).
 */
export function useStoredLangRedirect() {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    let saved = null
    try { saved = localStorage.getItem('muslim_cc_lang') } catch { /* yaddaş bağlıdır */ }
    if (!saved && canAutoRedirect()) {
      saved = browserLang(ALL_LANGS)
      try { if (saved) localStorage.setItem('muslim_cc_lang', saved) } catch { /* yaddaş bağlıdır */ }
    }
    if (!saved || saved === DEFAULT_LANG || !ALL_LANGS.includes(saved)) return
    const { lang, key, param } = parsePath(location.pathname)
    if (lang !== DEFAULT_LANG) return
    if (location.pathname !== exactPathFor(key, DEFAULT_LANG, param)) return
    // Əlavə dildə olmayan səhifə (ana səhifə, namaz…) — pathFor ingiliscəni verir
    // Sorğu və fraqment saxlanır: e-poçt keçidinin tokeni (/account/verify#token=…) itməsin
    navigate(`${exactPathFor(key, saved, param)}${location.search}${location.hash}`, { replace: true })
    // Yalnız bir dəfə — sonrakı naviqasiyalarda URL hakimdir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
