// ═══════════════════════════════════════════════════════
// NightClock — son 10 gecə: gecə davam edəndə sübhə geri sayım, gündüz — gecənin məğriblə başlama vaxtı
//
// • Vaxtlar seçilmiş şəhərindir (usePrayerTimes; sabahkı sübh — loadDay, eyni keş). Sabahkı vaxt
//   alınmasa bugünkü sübh götürülür (fərq 1–2 dəqiqə).
// • ls.running === null (vaxt hələ yüklənməyib) — heç nə göstərilmir, təxmini vaxt yazılmır.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import Icon from '../Icon'
import { loadDay, addDaysKey } from '../../hooks/usePrayerTimes'
import { tzNow, toSecs, formatCountdown } from '../../utils/ramadan'
import { dstShiftMs } from '../../utils/tzShift'
import { locationSig } from '../../utils/prayerLocation'
import { secsToFajr } from '../../utils/ramadanPrep'

export default function NightClock({ ls, pt, t, lang }) {
  const { running } = ls
  const loc = pt.location
  const sig = locationSig(loc)
  const time = (k) => pt.prayers.find((p) => p.key === k)?.adhan || ''
  const fajr = time('fajr'), maghrib = time('maghrib')
  const [clock, setClock] = useState(() => tzNow(loc.tz))
  const [next, setNext] = useState(null)

  useEffect(() => {
    if (!running) return undefined
    const tick = () => setClock(tzNow(loc.tz))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [running, loc.tz])

  const tomorrow = pt.date ? addDaysKey(pt.date, 1) : ''
  useEffect(() => {
    if (!running || !tomorrow) return undefined
    let alive = true
    loadDay(tomorrow, loc).then((d) => { if (alive) setNext({ key: `${tomorrow}|${sig}`, fajr: d.timings.fajr }) }).catch(() => { /* bugünkü sübh qalır */ })
    return () => { alive = false }
    // loc obyektinin özü yox, imzası izlənir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, tomorrow, sig])

  if (running == null || !fajr) return null
  const city = loc.city?.[lang] || loc.city?.en || ''
  const where = city && <span className="rpp-nclock__city"><Icon name="pin" size={14} /> {city}</span>
  if (!running) return <p className="rpp-nclock__line" data-testid="rpp-night-starts">{t.fromMaghrib(maghrib)} {where}</p>

  const nextFajr = next?.key === `${tomorrow}|${sig}` ? next.fajr : ''
  const rolled = clock.dateKey !== pt.date
  const left = secsToFajr(clock.secs, toSecs(fajr), toSecs(nextFajr), rolled)
  const now = Date.now()
  const real = left + dstShiftMs(loc.tz, now, now + left * 1000) / 1000   // saat dəyişən gecə
  const target = !rolled && clock.secs < toSecs(fajr) ? fajr : nextFajr || fajr
  return (
    <div className="rpp-nclock" data-testid="rpp-night-clock">
      <span className="rpp-nclock__label" id="rpp-nclock-l">{t.untilFajr}</span>
      <b className="rpp-nclock__num ui-num" dir="ltr" role="timer" aria-labelledby="rpp-nclock-l">{formatCountdown(real)}</b>
      <span className="rpp-nclock__line">{t.fajrAt(target)} {where}</span>
    </div>
  )
}
