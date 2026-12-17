import { lazy, Suspense, useEffect, useState } from 'react'
import { getPrayerLocation } from '../utils/prayerLocation'
import { useLang } from '../contexts/LangContext'
import Icon from '../components/Icon'
import '../styles/NotFoundPage.css'
import PageLink from '../components/PageLink'
import { navLabel } from '../data/navigation'
import { POPULAR_PAGES } from '../data/nextSteps'
import { pickUi } from '../utils/uiText'
import TextEffect from '../motion/TextEffect'

// v6 (21st.dev "dotted globe" ideyası): kompasın arxasında nöqtəli Yer kürəsi yavaş fırlanır,
// Məkkə qızılı nöqtə ilə nəbz edir. Ağır kanvas — ayrıca chunk (lazy), yalnız mount-dan sonra;
// dekorativdir (aria-hidden), "hərəkəti azalt"-da statik kadr (Məkkə mərkəzdə).
const DottedGlobe = lazy(() => import('../motion/DottedGlobe'))

// ═══════════════════════════════════════════════════════
// 404 — tanınmayan ünvan (/nope, /ru/nope/deeper, /Quran).
// Əvvəl belə ünvanlar səssizcə ana səhifəni göstərirdi ("soft-404").
// Seo.jsx bu səhifəni noindex edir; routes.js-də PAGES-ə DÜŞMÜR,
// ona görə prerender və sitemap-a təsir etmir.
// Dizayn v3: kiçik kompas + 404 nişanı, bir cümlə izah, axtarış sahəsi
// (Header.jsx-in axtarış dialoqunu yazılan sözlə açır — "qm-open-search"
// hadisəsi, detail.q), 3 düymə və "Ən çox açılan bölmələr" kafelləri.
// Test qarmaqları: #nf-title, .nf-actions (1-ci link — ana səhifə,
// 2-ci link — camaat vaxtları). Stil: styles/NotFoundPage.css.
// ═══════════════════════════════════════════════════════

const T = {
  az: { h: 'Səhifə tapılmadı', p: 'Axtardığınız səhifə yoxdur və ya ünvanı dəyişib. Aşağıdan axtarın və ya məşhur bölmələrdən birini açın.', home: 'Ana səhifə', jamaat: 'Camaat vaxtları', search: 'Saytda axtar', ph: 'Məs.: dəstəmaz, zəkat', go: 'Axtar', popular: 'Ən çox açılan bölmələr', popularLead: 'Bəlkə bunlardan birini axtarırdınız?', lost: 'Yolu itirdinizmi? Qiblə həmişə yerindədir:', qdir: '{city} şəhərindən Qiblə — {d}°', open: 'Qiblə səhifəsi', did: 'Bəlkə bunu axtarırdınız:' },
  en: { h: 'Page not found', p: 'The page you are looking for does not exist or has moved. Search below or open one of the popular sections.', home: 'Home', jamaat: 'Congregation times', search: 'Search the site', ph: 'E.g. wudu, zakat', go: 'Search', popular: 'Popular sections', popularLead: 'Perhaps you were looking for one of these?', lost: 'Lost your way? The qibla is always where it is:', qdir: 'Qibla from {city} — {d}°', open: 'Qibla page', did: 'Did you mean:' },
  ru: { h: 'Страница не найдена', p: 'Такой страницы нет, или её адрес изменился. Воспользуйтесь поиском или откройте один из популярных разделов.', home: 'Главная', jamaat: 'Время джамаата', search: 'Поиск по сайту', ph: 'Напр.: омовение, закят', go: 'Найти', popular: 'Популярные разделы', popularLead: 'Возможно, вы искали один из них?', lost: 'Сбились с пути? Кибла всегда на месте:', qdir: 'Кибла из города {city} — {d}°', open: 'Страница киблы', did: 'Возможно, вы искали:' },
  ar: { h: 'الصفحة غير موجودة', p: 'الصفحة التي تبحث عنها غير موجودة أو تغيّر عنوانها. ابحث في الأسفل أو افتح أحد الأقسام الأكثر زيارة.', home: 'الرئيسية', jamaat: 'مواقيت الجماعة', search: 'ابحث في الموقع', ph: 'مثلًا: الوضوء، الزكاة', go: 'بحث', popular: 'الأقسام الأكثر زيارة', popularLead: 'لعلك كنت تبحث عن أحدها؟', lost: 'أضعت الطريق؟ القبلة في مكانها دائمًا:', qdir: 'القبلة من {city} — {d}°', open: 'صفحة القبلة', did: 'هل تقصد:' },
  tr: { h: 'Sayfa bulunamadı', p: 'Aradığınız sayfa yok ya da adresi değişti. Aşağıdan arayın veya popüler bölümlerden birini açın.', home: 'Ana sayfa', jamaat: 'Cemaat vakitleri', search: 'Sitede ara', ph: 'Örn.: abdest, zekât', go: 'Ara', popular: 'En çok açılan bölümler', popularLead: 'Belki bunlardan birini arıyordunuz?', lost: 'Yolunuzu mu kaybettiniz? Kıble hep yerinde:', qdir: '{city} şehrinden kıble — {d}°', open: 'Kıble sayfası', did: 'Bunu mu demek istediniz:' },
}

// Axtarış pəncərəsini Header.jsx açır — bu hadisəni dinləyir (detail.q — ilkin söz)
const OPEN_SEARCH_EVENT = 'qm-open-search'

// Məşhur bölmələr — data/nextSteps.js (GlobalSearch-in boş nəticəsi ilə eyni siyahı); ad və ikon navigation.js-dən
const POPULAR = POPULAR_PAGES

// v5.8: kompasın əqrəbi həqiqi Qibləni göstərir (seçilmiş şəhərdən Kəbəyə böyük dairə bucağı)
const KAABA = [21.4225, 39.8262]
export function qiblaBearing(lat, lng) {
  const r = Math.PI / 180, f1 = lat * r, f2 = KAABA[0] * r, dl = (KAABA[1] - lng) * r
  const y = Math.sin(dl), x = Math.cos(f1) * Math.tan(f2) - Math.sin(f1) * Math.cos(dl)
  return (Math.atan2(y, x) / r + 360) % 360
}

export default function NotFoundPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(T, lang)
  const [q, setQ] = useState('')
  const [qb, setQb] = useState(null)        // { bearing, city }
  const [head, setHead] = useState(null)    // cihazın istiqaməti (kompas varsa)
  useEffect(() => {
    const loc = getPrayerLocation()
    if (loc && Number.isFinite(loc.lat)) setQb({ bearing: qiblaBearing(loc.lat, loc.lng), city: loc.city?.[lang] || loc.city?.en || '' })
    let raf = 0, last = null
    const on = (e) => {
      const h = typeof e.webkitCompassHeading === 'number' ? e.webkitCompassHeading : (e.absolute || e.type === 'deviceorientationabsolute') && Number.isFinite(e.alpha) ? (360 - e.alpha) % 360 : null
      if (h == null) return
      last = h
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; setHead(last) })
    }
    window.addEventListener('deviceorientationabsolute', on, true)
    window.addEventListener('deviceorientation', on, true)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('deviceorientationabsolute', on, true); window.removeEventListener('deviceorientation', on, true) }
  }, [lang])
  const needle = qb ? ((qb.bearing - (head || 0)) + 360) % 360 : null
  // Qlobus ilk boyamadan sonra gəlir (LCP — başlıq; kanvas chunk-u gözləmir)
  const [globe, setGlobe] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setGlobe(true))
    return () => cancelAnimationFrame(id)
  }, [])

  // "Bəlkə bunu axtarırdınız?" — ünvanın sözləri GlobalSearch-in səhifə axtarışı + hərf səhvinə
  // dözümlü uyğunluqla (utils/didYouMean). Axtarış chunk-ı mount-dan sonra yüklənir (dialoq da
  // sonra dərhal açılır); prerender-də 404 yoxdur, ilk render həmişə boş siyahıdır.
  const [did, setDid] = useState([])
  useEffect(() => {
    let alive = true
    import('../components/GlobalSearch')
      .then(m => m.suggestForPath(window.location.pathname, lang, 3))
      .then(keys => { if (alive) setDid(keys) })
      .catch(() => { /* təklif vacib deyil */ })
    return () => { alive = false }
  }, [lang])

  const openSearch = (query = '') => window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT, { detail: { q: query } }))
  const onSubmit = (e) => { e.preventDefault(); openSearch(q.trim()) }

  return (
    <div className="nf-root">
      <section className="nf-hero" aria-labelledby="nf-title">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true"></div>
        <div className="nf-inner ui-container ui-container--narrow">
          {/* Kompas: halqa + 8 guşəli ulduz + yellənib dayanan əqrəb; arxada nöqtəli qlobus (v6) */}
          <div className="nf-art" aria-hidden="true">
            {globe && (
              <Suspense fallback={null}>
                <DottedGlobe size={300} points={700} speed={5} tilt={14} label={null} className="nf-globe" />
              </Suspense>
            )}
            <svg viewBox="0 0 160 160" width="160" height="160" fill="none">
              <circle className="nf-ring" cx="80" cy="80" r="70" />
              {/* Yavaş fırlanan qatlar: nöqtəli halqa + böyük xatəm ulduzu + orbitdə nöqtə */}
              <g className="nf-spin">
                <circle className="nf-ring nf-ring--in" cx="80" cy="80" r="56" />
                <circle className="nf-orbit" cx="80" cy="24" r="3" />
              </g>
              <g className="nf-star-wrap">
                <path className="nf-star nf-star--big" pathLength="1" d="M41 41h78v78H41zM80 24.8 135.2 80 80 135.2 24.8 80z" />
              </g>
              <path className="nf-star" pathLength="1" d="M50 50h60v60H50zM80 37.6 122.4 80 80 122.4 37.6 80z" />
              <g className="nf-ticks">
                <path d="M80 6v10M80 144v10M6 80h10M144 80h10" />
              </g>
              <g className="nf-qibla" style={needle == null ? undefined : { transform: `rotate(${needle.toFixed(1)}deg)` }}>
              <g className="nf-needle">
                <path className="nf-needle-n" d="M80 34 89 80H71z" />
                <path className="nf-needle-s" d="M80 126 71 80h18z" />
                <circle className="nf-hub" cx="80" cy="80" r="5" />
              </g>
              </g>
            </svg>
            <span className="nf-code ui-num">404</span>
          </div>
          <TextEffect as="h1" id="nf-title" className="ui-display nf-title" per="word" delay={0.2}>{t.h}</TextEffect>
          <p className="ui-lead nf-lead">{t.p}</p>
          {qb && (
            <p className="nf-qline" data-testid="nf-qibla">
              <span>{t.lost}</span> <b className="ui-num">{t.qdir.replace('{city}', qb.city).replace('{d}', Math.round(qb.bearing))}</b>{' '}
              <PageLink to="qibla" setPage={setPage} className="nf-qlink">{t.open} →</PageLink>
            </p>
          )}

          <div className="nf-did" aria-live="polite" data-testid="nf-did">
            {did.length > 0 && (
              <>
                <span className="nf-did__label">{t.did}</span>
                <ul className="nf-did__list">
                  {did.map(k => (
                    <li key={k}>
                      <PageLink className="ui-btn ui-btn--secondary nf-did__link" to={k} setPage={setPage}>
                        <Icon name={k} size={18} className="ui-btn__icon" fallback={<Icon name="compass" size={18} className="ui-btn__icon" />} /> {navLabel(k, lang)}
                      </PageLink>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <form className="nf-search" role="search" onSubmit={onSubmit}>
            <label className="ui-sr-only" htmlFor="nf-q">{t.search}</label>
            <Icon name="search" size={18} className="nf-search__icon" />
            <input
              id="nf-q"
              type="search"
              className="ui-input nf-search__input"
              placeholder={t.ph}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoComplete="off"
              enterKeyHint="search"
            />
            <button type="submit" className="ui-btn ui-btn--primary nf-search__btn">{t.go}</button>
          </form>

          <div className="nf-actions">
            <PageLink className="ui-btn ui-btn--secondary ui-btn--sm" to="home" setPage={setPage}>
              <Icon name="home" className="ui-btn__icon" /> {t.home}
            </PageLink>
            <PageLink className="ui-btn ui-btn--ghost ui-btn--sm" to="jamaat" setPage={setPage}>
              <Icon name="jamaat" className="ui-btn__icon" /> {t.jamaat}
            </PageLink>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => openSearch('')}>
              <Icon name="search" className="ui-btn__icon" /> {t.search}
            </button>
          </div>
        </div>
      </section>

      <section className="ui-section ui-section--tight nf-popular" aria-labelledby="nf-pop-title">
        <div className="ui-container ui-container--narrow">
          <div className="ui-section-head ui-section-head--center">
            <h2 id="nf-pop-title" className="ui-title ui-title--sm">{t.popular}</h2>
            <p className="ui-lead">{t.popularLead}</p>
          </div>
          <ul className="ui-tiles nf-tiles" data-reveal="stagger" style={{ '--ui-tiles-min': '150px' }}>
            {POPULAR.map(k => (
              <li key={k}>
                <PageLink className="ui-tile ui-tile--row" to={k} setPage={setPage}>
                  <span className="ui-icon-tile ui-icon-tile--sm" aria-hidden="true"><Icon name={k} size={18} /></span>
                  <span className="ui-tile__title">{navLabel(k, lang)}</span>
                </PageLink>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
