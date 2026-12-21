// "Ramazana 30 gün" bildirişinin açarı (/road-to-ramadan) — SUSMAYA GÖRƏ SÖNÜLÜ, gündə ən çoxu bir (server/ramadanRoad.js)
//
// • Seçim bildiriş panelindəki ilə eyni yerdədir (muslim_cc_notif_prefs → road); panel açıqdırsa ROAD_PREF_EVENT ilə xəbər tutur.
// • Brauzer icazəsi yalnız düyməyə toxunanda istənilir. Bildirişlər əvvəl heç açılmayıbsa, YALNIZ bu xatırlatma açılır:
//   azan bildirişi (abunəlikdə susmaya görə açıqdır) istifadəçi istəmədən gəlməsin.
// • Vəziyyət mount-dan sonra oxunur — prerender = ilk render.
import { useEffect, useState } from 'react'
import Icon from '../Icon'
import { getPermissionStatus, getStoredToken, isPushSupported, requestNotificationPermission, updateTokenPrefs } from '../../api/push'
import { ROAD_PREF_EVENT } from '../../utils/ramadanPrep'

const PREFS_KEY = 'muslim_cc_notif_prefs'
function readPrefs() {
  try { const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); return p && typeof p === 'object' && !Array.isArray(p) ? p : {} } catch { return {} }
}
function savePrefs(patch) {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify({ ...readPrefs(), ...patch })) } catch { /* yaddaş bağlıdır */ }
  try { window.dispatchEvent(new CustomEvent(ROAD_PREF_EVENT, { detail: patch })) } catch { /* köhnə brauzer */ }
}

export default function RoadPush({ t }) {
  const [st, setSt] = useState({ ready: false, on: false, supported: true })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    let alive = true
    const read = () => setSt((s) => ({ ...s, on: readPrefs().road === true && !!getStoredToken() }))
    isPushSupported().then((supported) => { if (alive) { setSt((s) => ({ ...s, supported, ready: true })); read() } })
    window.addEventListener(ROAD_PREF_EVENT, read)
    window.addEventListener('focus', read)   // bildiriş paneli bağlananda / başqa vərəqdən qayıdanda
    return () => { alive = false; window.removeEventListener(ROAD_PREF_EVENT, read); window.removeEventListener('focus', read) }
  }, [])

  const toggle = async () => {
    if (busy) return
    const next = !st.on
    setBusy(true); setMsg('')
    const before = readPrefs()
    let ok, denied = false
    try {
      if (next && getPermissionStatus() === 'denied') { ok = false; denied = true }
      else if (getStoredToken()) {
        savePrefs({ road: next })
        ok = await updateTokenPrefs({ road: next })
      } else {
        savePrefs({ road: true, prayer: false })
        const r = await requestNotificationPermission()
        ok = r.ok; denied = r.reason === 'denied'
      }
    } catch { ok = false }
    if (!ok) savePrefs({ road: before.road === true, ...('prayer' in before ? { prayer: before.prayer } : { prayer: true }) })
    setSt((s) => ({ ...s, on: ok ? next : readPrefs().road === true && !!getStoredToken() }))
    setMsg(ok ? (next ? t.pushOn : t.pushOff) : denied ? t.pushDenied : t.pushFail)
    setBusy(false)
  }

  return (
    <section className="rpp-push" aria-labelledby="rpp-push-h" data-testid="rpp-push">
      <Icon name="bell" size={20} className="rpp-push__icon" />
      <div className="rpp-push__text">
        <h3 id="rpp-push-h" className="rpp-push__h">{t.pushTitle}</h3>
        <p>{st.supported ? t.pushText : t.pushNo}</p>
        <p className="rpp-push__msg" role="status" aria-live="polite">{msg}</p>
      </div>
      {st.supported && (
        <button type="button" className={`ui-btn ui-btn--sm ${st.on ? 'ui-btn--ghost' : 'ui-btn--secondary'}`} onClick={toggle}
          disabled={!st.ready || busy} aria-describedby="rpp-push-h" data-testid="rpp-push-btn">
          {st.on ? t.pushTurnOff : t.pushTurnOn}
        </button>
      )}
    </section>
  )
}
