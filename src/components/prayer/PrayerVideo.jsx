// ═══════════════════════════════════════════════════════
// PrayerVideo (2026-11-29) — namazın video təlimi (/prayer-guide)
//
// • Videolar sahibin seçimidir (2026-11-29): dilə görə bir video —
//   az: Ramin Mütəllim «Namaz necə qılınır? (Namazın təfsilatlı təlimi)»,
//   ar: مبدعون «كيف أصلي كما كان النبي ﷺ يصلي؟» (təsvirində İbn Baz və Albani istinadları),
//   qalan dillər: Majed Mahmoud «How to Pray Salah | Step by Step» (ərəbcə + ingiliscə altyazı).
//   Hamısının oEmbed-i 200 (yerləşdirmə açıqdır) — 2026-11-29 yoxlanılıb.
// • Səhifə açılanda YouTube-a heç bir sorğu getmir (şəkil də yox): sadə önizləmə,
//   «Videonu aç» basılanda youtube-nocookie iframe (MakkahLive ilə eyni yanaşma).
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'

// Videonun öz adı və müəllifi — videonun dilindədir (interfeys dilinə tərcümə olunmur)
const RAMIN = { id: 'HGW6YoiNwlg', author: 'Ramin Mütəllim', title: 'Namaz necə qılınır? (Namazın təfsilatlı təlimi)', lang: 'az' }
const MOBDEOON = { id: 'tjp7wiUaPZk', author: 'مبدعون', title: 'كيف أصلي كما كان النبي ﷺ يصلي؟', lang: 'ar' }
const MAJED = { id: '2ZEmsdEOpbk', author: 'Majed Mahmoud', title: 'How to Pray Salah | Step by Step', lang: 'en' }
export const videoFor = (lang) => (lang === 'az' ? RAMIN : lang === 'ar' ? MOBDEOON : MAJED)

const T = {
  az: { kicker: 'Video', title: 'Namazı videoda izləyin', lead: 'Bütün namaz əvvəldən sona qədər, real nümayişlə.', watch: 'Videonu aç', note: 'Video YouTube-dan açılır. İzahlar müəllifinindir; bələdçidəki hər addımın mənbəsi yuxarıda göstərilib.', by: 'Müəllif' },
  en: { kicker: 'Video', title: 'Watch the prayer on video', lead: 'The whole prayer from start to finish, demonstrated in real life.', watch: 'Play video', note: 'The video opens from YouTube. Explanations are the author’s own; the sources for each step of this guide are shown above.', by: 'By' },
  ru: { kicker: 'Видео', title: 'Намаз в видео', lead: 'Весь намаз от начала до конца — наглядный показ (на английском, с арабскими и английскими субтитрами).', watch: 'Открыть видео', note: 'Видео открывается с YouTube. Пояснения принадлежат автору; источники каждого шага руководства указаны выше.', by: 'Автор' },
  ar: { kicker: 'فيديو', title: 'شاهد الصلاة بالفيديو', lead: 'الصلاة كاملة من أولها إلى آخرها بشرح مصوّر.', watch: 'تشغيل الفيديو', note: 'يُفتح الفيديو من يوتيوب. الشرح لصاحبه، ومصادر كل خطوة في هذا الدليل مذكورة أعلاه.', by: 'إعداد' },
  tr: { kicker: 'Video', title: 'Namazı videoda izleyin', lead: 'Namazın baştan sona tamamı, uygulamalı gösterim (İngilizce, Arapça ve İngilizce altyazılı).', watch: 'Videoyu aç', note: 'Video YouTube’dan açılır. Açıklamalar yazarına aittir; bu rehberdeki her adımın kaynağı yukarıda gösterilmiştir.', by: 'Hazırlayan' },
}

export default function PrayerVideo({ lang = 'az' }) {
  const t = pickUi(T, lang)
  const v = videoFor(lang)
  const [on, setOn] = useState(false)
  const src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&playsinline=1&rel=0`
  return (
    <section className="ui-section ui-section--tight pg-video" aria-labelledby="pg-video-title" data-testid="prayer-video">
      <div className="ui-container pg-container">
        <div className="ui-section-head" data-reveal>
          <span className="ui-eyebrow">{t.kicker}</span>
          <h2 id="pg-video-title" className="ui-title">{t.title}</h2>
          <p className="ui-lead">{t.lead}</p>
        </div>
        <figure className="ui-card pg-video__card">
          <div className="pg-video__stage">
            {on ? (
              <iframe src={src} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" data-testid="pg-video-frame" />
            ) : (
              <button type="button" className="pg-video__poster" onClick={() => setOn(true)} data-testid="pg-video-play">
                <span className="pg-video__arch" aria-hidden="true" />
                <span className="pg-video__play" aria-hidden="true"><Icon name="play" size={28} /></span>
                <span className="pg-video__cta">{t.watch}</span>
                <span className="pg-video__name" lang={v.lang} dir={v.lang === 'ar' ? 'rtl' : undefined}>{v.title}</span>
              </button>
            )}
          </div>
          <figcaption className="pg-video__cap">
            <span><span className="pg-label">{t.by}</span> <bdi lang={v.lang}>{v.author}</bdi></span>
            <span className="pg-video__note">{t.note}</span>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
