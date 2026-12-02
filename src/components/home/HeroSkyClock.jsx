// ═══════════════════════════════════════════════════════
// Ana səhifə hero-su «Səma saatı» (2026-11-29, sahibin seçimi — Nur xatəminin yerinə):
// hero-nun arxasında BU GÜNÜN real günəş qövsü — namaz vaxtları qövs üzərində nöqtələrdir,
// günəş indiki yerindədir (gecə — ay və ulduzlar; günəşi sürüşdürmək olar — SunDrag, önizləmə). Mövcud PrayerSky komponenti (namaz səhifəsi ilə
// eyni dil; açıq rejimdə pastel — mətn oxunaqlı qalır). Bəzəkdir (aria-hidden).
// • Ayrı chunk, boş vaxtda (HomePage → lazyWhenIdle): LCP-yə və prerender HTML-ə təsiri yoxdur —
//   vaxtlar yalnız brauzerdə bilinir (şəhər, saat qurşağı).
// • usePrayerTimes keşi namaz kartı ilə ortaqdır — ikinci sorğu yoxdur. PrayerSky memo-dur:
//   dəqiqədə bir dəfə yenidən çəkilir (nowMin dəyişəndə).
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import usePrayerTimes from '../../hooks/usePrayerTimes'
import PrayerSky from '../prayer/PrayerSky'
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
  if (!prayers?.length || nowMin == null) return null
  return (
    <>
      <PrayerSky times={times} nowMin={preview ?? nowMin} className={preview == null ? 'hp-sky' : 'hp-sky is-preview'} />
      {host && range && <SunDrag host={host} times={times} range={range} nowMin={nowMin} preview={preview} onPreview={setPreview} lang={lang} />}
    </>
  )
}
