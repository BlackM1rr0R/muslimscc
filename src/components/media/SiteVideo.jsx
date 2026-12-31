// ═══════════════════════════════════════════════════════
// SiteVideo (2026-12-30) — saytın öz YouTube videoları uyğun səhifədə (/seerah hadisəsi, Quran surəsi)
//
// • Ən yeni qısa (9:16) + ən çox bir uzun (16:9). Video yoxdursa heç nə göstərilmir.
// • Əvvəl yalnız önizləmə şəkli (lazy); youtube-nocookie pleyeri düyməyə basanda, EYNİ ölçülü qutuda açılır.
// • Səhifə tullanmır: siyahı şəbəkədən gələndə blok yalnız EKRANDAN AŞAĞIDADIRSA əlavə olunur, yoxsa ekrandan
//   aşağı çıxana qədər gözləyir (utils/siteVideos — ikinci açılışda siyahı artıq yaddaşdadır, dərhal görünür).
// • Başlıq YouTube-dakı ingiliscə başlıqdır (lang="en") — tərcümə olunmur.
// Siyahı komponent qurulan kimi istənir (kiçik, keşlənən cavab): istifadəçi bloka çatana qədər hazır olsun.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'
import { getEmbedUrl, getThumbnail, thumbFallback } from '../../data/videos'
import { loadSiteVideos, pickVideos, siteVideosNow, videoJsonLd } from '../../utils/siteVideos'
import '../../styles/SiteVideo.css'

// PrayerVideo.jsx ilə eyni yazılar (44 əlavə dildə tərcüməsi hazırdır)
export const T = {
  az: { kicker: 'Video', watch: 'Videonu aç' },
  en: { kicker: 'Video', watch: 'Play video' },
  ru: { kicker: 'Видео', watch: 'Открыть видео' },
  ar: { kicker: 'فيديو', watch: 'تشغيل الفيديو' },
  tr: { kicker: 'Video', watch: 'Videoyu aç' },
}

export function Item({ v, watch }) {
  const [on, setOn] = useState(false)
  const frame = useRef(null)
  // Düymə pleyerlə əvəz olunur — klaviatura fokusu itməsin
  useEffect(() => { if (on) frame.current?.focus() }, [on])
  const ld = videoJsonLd(v, { thumbnail: getThumbnail(v.id), embed: `https://www.youtube-nocookie.com/embed/${v.id}` })
  return (
    <figure className={`sv__item sv__item--${v.kind}`} data-testid={`site-video-${v.kind}`}>
      <div className="sv__stage">
        {on ? (
          <iframe ref={frame} src={getEmbedUrl(v.id)} title={v.title} lang="en" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin" data-testid="site-video-frame" />
        ) : (
          <button type="button" className="sv__play" onClick={() => setOn(true)} data-testid="site-video-play">
            <img src={getThumbnail(v.id)} alt="" width="480" height="360" loading="lazy" decoding="async" onError={(e) => thumbFallback(e.currentTarget, v.id)} />
            <span className="sv__icon" aria-hidden="true"><Icon name="play" size={24} strokeWidth={1.5} /></span>
            <span className="ui-sr-only">{watch}: <span lang="en">{v.title}</span></span>
          </button>
        )}
      </div>
      <figcaption className="sv__title"><bdi lang="en">{v.title}</bdi></figcaption>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />}
    </figure>
  )
}

export default function SiteVideo({ lang = 'az', eventId = null, surah = null, heading = false }) {
  const t = pickUi(T, lang)
  const [items, setItems] = useState(() => { const now = siteVideosNow(); return now && pickVideos(now, { eventId, surah }) })
  const mark = useRef(null)
  const waiting = items === null

  useEffect(() => {
    const el = mark.current
    if (!waiting || !el || typeof IntersectionObserver !== 'function') return undefined
    let alive = true, io = null
    const isBelow = (top) => top >= window.innerHeight
    loadSiteVideos().then((list) => {
      if (!alive) return
      const found = pickVideos(list, { eventId, surah })
      if (!found.length || isBelow(el.getBoundingClientRect().top)) { setItems(found); return }
      io = new IntersectionObserver((es) => { if (isBelow(es[es.length - 1].boundingClientRect.top)) { io.disconnect(); setItems(found) } })
      io.observe(el)
    })
    return () => { alive = false; io?.disconnect() }
  }, [waiting, eventId, surah])

  if (waiting) return <div ref={mark} aria-hidden="true" />
  if (!items.length) return null
  return (
    <div className={`sv${heading ? ' sv--section' : ''}`} role="group" aria-label={t.kicker} data-testid="site-video">
      {heading && <span className="ui-eyebrow sv__kicker" aria-hidden="true">{t.kicker}</span>}
      <div className="sv__list">{items.map((v) => <Item key={v.id} v={v} watch={t.watch} />)}</div>
    </div>
  )
}
