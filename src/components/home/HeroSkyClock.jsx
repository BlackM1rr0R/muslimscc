// ═══════════════════════════════════════════════════════
// Ana səhifə hero-su «Səma saatı» (2026-11-29, sahibin seçimi — Nur xatəminin yerinə):
// hero-nun arxasında BU GÜNÜN real günəş qövsü — namaz vaxtları qövs üzərində nöqtələrdir,
// günəş indiki yerindədir (gecə — ay və ulduzlar; günəşi sürüşdürmək olar — SunDrag, önizləmə). Mövcud PrayerSky komponenti (namaz səhifəsi ilə
// eyni dil; açıq rejimdə pastel — mətn oxunaqlı qalır). Bəzəkdir (aria-hidden).
// • Ayrı chunk, boş vaxtda (HomePage → lazyWhenIdle): LCP-yə və prerender HTML-ə təsiri yoxdur —
//   vaxtlar yalnız brauzerdə bilinir (şəhər, saat qurşağı).
// • Buludlar, sübh-məğrib işığı, göy qurşağı: SkyCanvas (skyFx.js) — şəhərin indiki bulud örtüyü və küləyi ilə.
// • usePrayerTimes keşi namaz kartı ilə ortaqdır — ikinci sorğu yoxdur. PrayerSky memo-dur:
//   dəqiqədə bir dəfə yenidən çəkilir (nowMin dəyişəndə).
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import usePrayerTimes from '../../hooks/usePrayerTimes'
import PrayerSky, { arcPos, skyState } from '../prayer/PrayerSky'
import SkyCanvas from './SkyCanvas'
import { cloudAmount, showRainbow, sunAltitude } from './skyFx'
import { hmToMin } from '../PrayerDayline'
import { getPrayerLocation } from '../../utils/prayerLocation'
import { loadWeather } from '../../utils/weather'
import SunDrag from './SunDrag'
import { sunRange } from '../../utils/sunDrag'

export default function HeroSkyClock({ heroRef }) {
  const { lang } = useLang()
  const { prayers, nowSecs } = usePrayerTimes()
  const times = useMemo(() => Object.fromEntries((prayers || []).map(p => [p.key, p.adhan])), [prayers])
  const nowMin = Number.isFinite(nowSecs) ? Math.floor(nowSecs / 60) : null
  const range = useMemo(() => sunRange(times), [times])
  const [preview, setPreview] = useState(null)
  const [host, setHost] = useState(null)
  useEffect(() => { setHost(heroRef?.current || null) }, [heroRef])
  const [wx, setWx] = useState(null)
  const loc = typeof window === 'undefined' ? null : getPrayerLocation()
  const lat = loc?.lat, lng = loc?.lng
  useEffect(() => {
    let alive = true
    loadWeather(lat, lng).then(w => { if (alive) setWx(w) })
    return () => { alive = false }
  }, [lat, lng])
  if (!prayers?.length || nowMin == null) return null
  const min = preview ?? nowMin
  const st = skyState(times, min)
  // Batandan sonra işıq qərbdə, sübhdən əvvəl şərqdə qalır; səma RTL-də güzgülüdür (PrayerSky kimi)
  const pos = st ? arcPos(st.sunP).x / 100 : 0.5
  const sunX = st?.period === 'dawn' ? 0.08 : st?.period === 'dusk' ? 0.92 : pos
  const amount = cloudAmount({ cover: wx?.cloud, kind: wx?.kind })
  const rainbow = preview == null && showRainbow({ kind: wx?.kind, rained: wx?.rained, cover: wx?.cloud, alt: sunAltitude({ lat, min: nowMin, noon: hmToMin(times.dhuhr) }) })
  const cls = `hp-sky${preview == null ? '' : ' is-preview'}${amount > 0.8 ? ' is-overcast' : ''}`
  return (
    <>
      <PrayerSky times={times} nowMin={min} className={cls} />
      {st && <SkyCanvas amount={amount} wind={wx?.wind || 0} wet={['rain', 'thunder', 'snow'].includes(wx?.kind)} period={st.period} sunX={lang === 'ar' || document.documentElement.dir === 'rtl' ? 1 - sunX : sunX} rainbow={rainbow} />}
      {host && range && <SunDrag host={host} times={times} range={range} nowMin={nowMin} preview={preview} onPreview={setPreview} lang={lang} />}
    </>
  )
}
