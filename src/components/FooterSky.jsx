// ═══════════════════════════════════════════════════════
// Footer «Gecə səması» (2026-11-29) — footer-in üstündə nazik gecə zolağı:
//   bu gecənin real ay fazası (utils/moonPhase, astronomik hesab) + ulduzlar (statik CSS) +
//   növbəti namaza qalan vaxt (usePrayerTimes — başlıq halqası ilə eyni keş, ikinci sorğu yoxdur).
// • Ayrı chunk, footer-ə yaxınlaşanda (Footer.jsx → DeferRender) — namaz hesabı əsas paketə düşmür,
//   prerender HTML-də yoxdur (vaxt və ay hər an fərqlidir; 45k səhifənin baytı artmır).
// • Zolaq hər iki temada gecə rəngindədir (bəzək), mətn açıq rəngdə — kontrast AA.
// • Hərəkət: yalnız bir neçə ulduz yavaş "yanıb-sönür" (opacity); azaldılmış hərəkətdə yoxdur.
// • Mətnlər saytda artıq var (MoonPhase «Bu gecənin ayı», «Növbəti namaz») — 44 dil lüğətdədir.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import usePrayerTimes, { PRAYER_NAMES } from '../hooks/usePrayerTimes'
import { useLang } from '../contexts/LangContext'
import { pathFor } from '../seo/routes'
import { pickUi } from '../utils/uiText'
import { moonPhase } from '../utils/moonPhase'
import { MOON_NAMES } from './moonNames'
import MoonPhase from './MoonPhase'
import '../styles/FooterSky.css'

const T = {
  // left — namaza qalan vaxt bütöv ifadə kimi ("−11:05" mənfi ədəd kimi oxunurdu)
  az: { moon: 'Bu gecənin ayı', next: 'Növbəti namaz', lit: 'işıqlı', left: (x) => `${x} sonra` },
  en: { moon: 'Tonight’s moon', next: 'Next prayer', lit: 'lit', left: (x) => `in ${x}` },
  ru: { moon: 'Луна этой ночью', next: 'Следующий намаз', lit: 'освещено', left: (x) => `через ${x}` },
  ar: { moon: 'قمر هذه الليلة', next: 'الصلاة القادمة', lit: 'مضاء', left: (x) => `بعد ${x}` },
  tr: { moon: 'Bu gecenin ayı', next: 'Sonraki namaz', lit: 'aydınlık', left: (x) => `${x} sonra` },
}

function fmt(ms) {
  const m = Math.max(0, Math.round(ms / 60000))
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
}

export default function FooterSky({ onOpenPrayer }) {
  const { lang } = useLang()
  const t = pickUi(T, lang)
  const { next } = usePrayerTimes()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])
  const m = moonPhase(new Date(now))
  const moonName = pickUi(MOON_NAMES, lang)?.[m.key] || ''
  const pct = Math.round(m.illumination * 100)
  const pname = next ? (pickUi(PRAYER_NAMES[next.key] || {}, lang, 'en') || next.key) : ''
  const href = pathFor('prayer', lang)
  return (
    <div className="ft-sky" data-testid="footer-sky">
      <span className="ft-sky__stars" aria-hidden="true" />
      <span className="ft-sky__stars ft-sky__stars--b" aria-hidden="true" />
      <div className="ft-sky__in">
        <p className="ft-sky__moon">
          <MoonPhase lang={lang} size={40} />
          <span><span className="ft-sky__k">{t.moon}</span> <b>{moonName}</b> <span className="ft-sky__pct">· {pct}% {t.lit}</span></span>
        </p>
        {next && (
          <a
            className="ft-sky__next"
            href={href}
            onClick={(e) => { if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && onOpenPrayer) { e.preventDefault(); onOpenPrayer() } }}
          >
            <span className="ft-sky__k">{t.next}</span> <b>{pname}</b> <span className="ui-num ft-sky__left">{t.left(fmt(next.at - now))}</span> <span className="ft-sky__at ui-num">· {next.adhan}</span>
          </a>
        )}
      </div>
    </div>
  )
}
