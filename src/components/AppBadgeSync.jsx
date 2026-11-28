// ═══════════════════════════════════════════════════════
// AppBadgeSync — tətbiq ikonunda "qeyd olunmamış namaz" nişanı (bütün sayt, App.jsx, boş vaxtda)
//
// • Yalnız istifadəçi namaz izləyicisində açıbsa (utils/appBadge → BADGE_PREF_KEY)
//   və brauzer navigator.setAppBadge-i dəstəkləyirsə işləyir; yoxsa heç nə render
//   etmir və namaz vaxtlarını da yükləmir.
// • Sayı utils/appBadge.pendingFardCount hesablayır — vaxtlar usePrayerTimes-dən
//   (saytın öz hesabı), qeydlər prayerTracker-dən. Serverə heç nə getmir.
// • Yenilənmə: qeyd dəyişəndə (PRAYER_SYNC_EVENT, storage), tab görünəndə,
//   usePrayerTimes saatı ilə (30 s + azan anında dəqiq) və gecə yarısı.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import usePrayerTimes from '../hooks/usePrayerTimes'
import { loadSnapshot, loadHayd, toKey, PRAYER_SYNC_EVENT, STATS_KEY, TRACKER_KEY, STATUS_KEY, HAYD_KEY } from '../utils/prayerTracker'
import { applyBadge, badgeSupported, isBadgeEnabled, pendingFardCount, BADGE_PREF_EVENT, BADGE_PREF_KEY } from '../utils/appBadge'

const WATCHED = [STATS_KEY, TRACKER_KEY, STATUS_KEY, HAYD_KEY]

function readMarks() {
  return { snap: loadSnapshot(), periods: loadHayd().periods }
}

function BadgeRunner() {
  const pt = usePrayerTimes()
  const [marks, setMarks] = useState(readMarks)

  useEffect(() => {
    const reload = () => setMarks(readMarks())
    const onStorage = (e) => { if (!e.key || WATCHED.includes(e.key)) reload() }
    const onVis = () => { if (document.visibilityState === 'visible') reload() }
    window.addEventListener(PRAYER_SYNC_EVENT, reload)
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.removeEventListener(PRAYER_SYNC_EVENT, reload)
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  // usePrayerTimes hər 30 s (və azan anında) yenidən render edir — sayı hər dəfə yoxla;
  // applyBadge eyni rəqəmi təkrar göndərmir
  const count = pt.prayers.length
    ? pendingFardCount({ snap: marks.snap, periods: marks.periods, date: toKey(), prayers: pt.prayers, nowSecs: pt.nowSecs })
    : null
  useEffect(() => { if (count != null) applyBadge(count) }, [count])

  return null
}

export default function AppBadgeSync() {
  const [on, setOn] = useState(false)

  useEffect(() => {
    if (!badgeSupported()) return undefined
    const read = () => setOn(isBadgeEnabled())
    read()
    const onStorage = (e) => { if (!e.key || e.key === BADGE_PREF_KEY) read() }
    window.addEventListener(BADGE_PREF_EVENT, read)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(BADGE_PREF_EVENT, read)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return on ? <BadgeRunner /> : null
}
