// ═══════════════════════════════════════════════════════
// /fajr-buddy — "Sübh yoldaşı" (server/fajrBuddy.js). noindex.
//
// • Cüt gizli keçidlə yaranır (#t=<token> — yalnız fraqmentdə; qəbul ediləndən sonra ünvandan silinir).
// • Sübhdə hər ikisinə bildiriş; "Oyağam" — ya bildirişin düyməsi (public/sw.js), ya bu səhifə.
// • Yoldaşın toxunub-toxunmadığı, adı, xal və tarixçə GÖSTƏRİLMİR (server də göndərmir).
// • Giriş vəziyyəti və fraqment yalnız mount-dan sonra oxunur — prerender ilə ilk render eynidir.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useState } from 'react'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import { pathFor } from '../seo/routes'
import { fmtDate as fmtDateL } from '../utils/localeFormat'
import Icon from '../components/Icon'
import VerifyEmailNote from '../components/account/VerifyEmailNote'
import { useAuthUser, refreshMe } from '../api/userSession'
import { thisDeviceEndpoint, setPushLink } from '../api/personal'
import {
  getFajrBuddy, inviteFajrBuddy, acceptFajrBuddy, upFajrBuddy, pauseFajrBuddy, leaveFajrBuddy, buddyLink, parseBuddyHash, AuthError,
} from '../api/fajrBuddy'
import { Confirm, Msg, Loading, SignInCard, fmtDate, LOC } from '../components/p3/p3Ui'
import { FB } from '../components/p3/fajrBuddyText'
import '../styles/Account.css'
import '../styles/ReadTogether.css'
import '../styles/P3.css'

const DELAY_MIN = 20     // server/fajrBuddy.js → NUDGE_DELAY_MS (tests/unit/fajr-buddy-client.test.js uyğunluğu yoxlayır)
const REFRESH_MS = 60e3
const clock = (ms, lang) => { try { return fmtDateL(ms, lang, { hour: '2-digit', minute: '2-digit' }, LOC(lang)) } catch { return '' } }

/** Bildirişləri aç (lazımdırsa) və bu cihazı hesaba bağla → '' | 'denied' | 'fail' */
async function connectPush() {
  let endpoint = thisDeviceEndpoint()
  const m = await import('../api/push')
  if (!endpoint || m.getPermissionStatus() !== 'granted') {
    const r = await m.requestNotificationPermission()
    if (!r.ok) return r.reason === 'denied' ? 'denied' : 'fail'
    endpoint = thisDeviceEndpoint() || r.token
  }
  await setPushLink(endpoint, true)
  return ''
}

export default function FajrBuddyPage() {
  const { lang, siteLang = lang } = useLang()
  const t = pickUi(FB, lang, 'en')
  const { status } = useAuthUser()
  const [s, setS] = useState(null)        // null — yüklənir, false — alınmadı
  const [token, setToken] = useState('')
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [now, setNow] = useState(0)

  useEffect(() => { if (status === 'unknown') refreshMe().catch(() => {}) }, [status])
  useEffect(() => {
    const on = () => setToken(parseBuddyHash(window.location.hash))
    on()
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const clearToken = useCallback(() => {
    setToken('')
    try { window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search) } catch { /* köhnə brauzer */ }
  }, [])

  const load = useCallback(async () => {
    try { setS(await getFajrBuddy()) } catch { setS((x) => x || false) }
    setNow(Date.now())
  }, [])
  // Açıq səhifə: sübh girəndə düymə özü açılsın, o biri çıxanda vəziyyət yenilənsin
  useEffect(() => {
    if (status !== 'user') return undefined
    load()
    const tick = () => { if (document.visibilityState === 'visible') load() }
    const id = setInterval(tick, REFRESH_MS)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [status, load])

  const run = async (fn, ok) => {
    setBusy(true); setMsg(null)
    try {
      const r = await fn()
      if (ok) setMsg({ tone: 'ok', text: ok })
      await load()
      return r
    } catch (e) {
      const code = e instanceof AuthError ? e.code : ''
      if (code === 'verify_email') setS((x) => (x ? { ...x, verified: false } : x))
      else setMsg({ tone: 'bad', text: t.err[code] || t.err.generic })
      if (code === 'invalid_token' || code === 'own_link') clearToken()
      if (code === 'not_paired' || code === 'already_paired') load()
      return null
    } finally { setBusy(false) }
  }
  const needConsent = () => {
    if (consent) return false
    setMsg({ tone: 'bad', text: t.consentNeed })
    return true
  }
  const onInvite = async (agreed) => {
    if (!agreed && needConsent()) return
    const r = await run(() => inviteFajrBuddy(siteLang))
    if (r?.token) { setLink(buddyLink(window.location.origin, pathFor('fajrbuddy', siteLang), r.token)); setCopied(false) }
  }
  const onAccept = async () => {
    if (needConsent()) return
    const r = await run(() => acceptFajrBuddy(token, siteLang), t.accepted)
    if (r) { clearToken(); setLink('') }
  }
  const onLeave = (text) => run(async () => { await leaveFajrBuddy(); setLink(''); setConsent(false) }, text)
  const onPush = async () => {
    setBusy(true); setMsg(null)
    try {
      const bad = await connectPush()
      if (bad) setMsg({ tone: 'bad', text: bad === 'denied' ? t.pushDenied : t.pushFail })
      else await load()
    } catch { setMsg({ tone: 'bad', text: t.pushFail }) } finally { setBusy(false) }
  }
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true) } catch { /* əl ilə seçmək olar */ } }
  const share = async () => { try { await navigator.share({ text: t.shareText, url: link }) } catch { /* istifadəçi bağladı */ } }

  const consentBox = (
    <label className="acc-check" htmlFor="fb-consent">
      <input id="fb-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} data-testid="fb-consent" />
      <span>{t.consent}</span>
    </label>
  )
  const store = (
    <>
      <h3 className="p3-dua__h"><Icon name="shield" size={18} /> {t.storeTitle}</h3>
      <ul className="p3-list" data-testid="fb-store">{t.store.map((x) => <li key={x}>{x}</li>)}</ul>
    </>
  )

  let body
  if (status === 'anon') body = <SignInCard text={t.signIn} btn={t.signInBtn} pageKey="fajrbuddy" siteLang={siteLang} testId="fb-signin" />
  else if (status !== 'user' || s === null) body = <Loading label={t.loading} />
  else if (s === false) body = <p className="rt-msg acc-msg--bad" role="alert">{t.err.generic}</p>
  else if (!s.verified && s.status === 'none') body = <VerifyEmailNote lang={lang} testId="fb-verify" />
  else {
    const paired = s.status === 'paired'
    const joining = Boolean(token) && !paired
    const open = paired && !s.onBreak && s.window && now >= s.window.startsAt && now < s.window.endsAt
    body = (
      <section className="ui-card acc-section" aria-labelledby="fb-main-h" data-testid="fb-main" data-state={joining ? 'join' : s.status}>
        <h2 className="acc-section__title" id="fb-main-h">{joining ? t.joinTitle : paired ? t.paired : t.title}</h2>
        {joining && (
          <>
            <p className="rt-note">{t.joinText}</p>
            {store}
            {consentBox}
            <div className="p3-row">
              <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" disabled={busy} onClick={onAccept} data-testid="fb-accept"><Icon name="check" className="ui-btn__icon" /> {t.accept}</button>
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" disabled={busy} onClick={clearToken}>{t.decline}</button>
            </div>
          </>
        )}
        {!joining && s.status === 'none' && (
          <>
            {store}
            {consentBox}
            <div><button type="button" className="ui-btn ui-btn--primary ui-btn--sm" disabled={busy} onClick={() => onInvite(false)} data-testid="fb-invite"><Icon name="link" className="ui-btn__icon" /> {t.invite}</button></div>
          </>
        )}
        {!joining && s.status === 'invited' && (
          <>
            {link && (
              <div className="p3-link">
                <div className="p3-link__row">
                  <input className="ui-input" readOnly value={link} aria-label={t.linkLabel} onFocus={(e) => e.target.select()} dir="ltr" data-testid="fb-link" />
                  <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={copy}><Icon name="copy" className="ui-btn__icon" /> {copied ? t.copied : t.copy}</button>
                  {typeof navigator !== 'undefined' && navigator.share && <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={share}><Icon name="share" className="ui-btn__icon" /> {t.share}</button>}
                </div>
                <p className="rt-note">{t.linkNote}</p>
              </div>
            )}
            <p className="rt-note" data-testid="fb-waiting">{t.waiting(fmtDate(s.inviteExpiresAt, lang))}</p>
            <div className="p3-row">
              {!link && <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={busy} onClick={() => onInvite(true)}><Icon name="link" className="ui-btn__icon" /> {t.newInvite}</button>}
              <Confirm label={t.cancelInvite} ask={t.cancelInviteAsk} yes={t.yes} cancel={t.cancel} onYes={() => onLeave(t.cancelled)} disabled={busy} testId="fb-cancel" icon="close" />
            </div>
          </>
        )}
        {paired && (
          <>
            {s.onBreak && <p className="p3-paused" data-testid="fb-paused"><Icon name="pause" size={18} /> {s.paused ? t.pausedMine : t.pausedAny}</p>}
            {!s.onBreak && s.window && <p className="rt-note ui-num">{t.window(clock(s.window.startsAt, lang), clock(s.window.endsAt, lang))}</p>}
            {!s.onBreak && s.upToday && <p className="p3-done" data-testid="fb-up-done"><Icon name="check" size={18} /> {t.upDone}</p>}
            {open && !s.upToday && (
              <div><button type="button" className="ui-btn ui-btn--primary p3-big" disabled={busy} onClick={() => run(upFajrBuddy)} data-testid="fb-up"><Icon name="check" className="ui-btn__icon" /> {t.up}</button></div>
            )}
            {!s.onBreak && !open && !s.upToday && <p className="rt-note">{t.notNow}</p>}
          </>
        )}
        <Msg msg={msg} />
        {!joining && s.status !== 'none' && (s.push ? (
          <p className="rt-note" data-testid="fb-push-on"><Icon name="bell" size={14} /> {t.pushOn}</p>
        ) : (
          <div className="ui-callout" data-testid="fb-push-off">
            <Icon name="bell" size={18} />
            <div className="p3-link">
              <p>{t.pushOff}</p>
              <p className="rt-note">{t.pushNote}</p>
              <div><button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={busy} onClick={onPush} data-testid="fb-push-btn">{t.pushBtn}</button></div>
            </div>
          </div>
        ))}
        {paired && (
          <>
            {store}
            <div className="p3-row">
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={busy} onClick={() => run(() => pauseFajrBuddy(!s.paused))} data-testid="fb-pause">
                <Icon name={s.paused ? 'play' : 'pause'} className="ui-btn__icon" /> {s.paused ? t.resume : t.pause}
              </button>
              <Confirm label={t.leave} ask={t.leaveAsk} yes={t.yes} cancel={t.cancel} onYes={() => onLeave(t.left)} disabled={busy} testId="fb-leave" icon="logout" />
            </div>
          </>
        )}
      </section>
    )
  }

  return (
    <div className="acc-account p3-page">
      <section className="ui-page-hero">
        <div className="ui-container ui-container--narrow">
          <p className="ui-eyebrow">{t.eyebrow}</p>
          <h1 className="ui-title">{t.title}</h1>
          <p className="ui-lead ui-lead--full">{t.lead}</p>
        </div>
      </section>
      <div className="ui-container ui-container--narrow acc-sections">
        {body}
        <section className="ui-card acc-section" aria-labelledby="fb-how-h">
          <h2 className="acc-section__title" id="fb-how-h">{t.howTitle}</h2>
          <ol className="p3-list">{t.how(DELAY_MIN).map((x) => <li key={x}>{x}</li>)}</ol>
        </section>
        <p><a className="ui-btn ui-btn--ghost ui-btn--sm" href={pathFor('account', siteLang)}><Icon name="arrow" className="ui-btn__icon ui-flip-rtl" /> {t.back}</a></p>
      </div>
    </div>
  )
}
