// ═══════════════════════════════════════════════════════
// /volunteers — məscid könüllüləri lövhəsi (server/volunteers.js). noindex.
// • İctimai: açıq ehtiyaclar (tarixi keçənlər avtomatik arxivdə) və YALNIZ "M yerdən N-i dolub" —
//   ad, reytinq, lövhə yoxdur.
// • Girişli istifadəçi yazılır / ləğv edir; nümayəndəyə görünən ad + istəyə görə e-poçt (razılıqla).
//   E-poçtu təsdiqlənməmiş hesab (server 403/400 verify_email) — forma bağlanır, "e-poçtu təsdiqləyin" qeydi
//   (məktubu yenidən göndər + "Hesabıma keç"); fokus qeydə keçir ki, ekran oxuyucu onu oxusun.
// • Rolu mosque_rep (öz məscidi) və ya admin olan hesab: "Məscidimin ehtiyacları" — yerləşdir, yazılanları gör, sil.
// • Növbə xatırlatması (könüllü, razılıqla): "Yazılışlarım"da hər gələcək növbə üçün e-poçt və/və ya hesaba bağlı
//   bildiriş, 1 saat / 3 saat / 1 gün əvvəl (server/volunteers.js → PUT /api/volunteers/:id/reminder).
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import { pathFor } from '../seo/routes'
import Icon from '../components/Icon'
import ErrorState from '../components/ErrorState'
import { useAuthUser, refreshMe } from '../api/userSession'
import { apiErrCode } from '../components/account/communityText'
import VerifyEmailNote from '../components/account/VerifyEmailNote'
import { Msg, Confirm, fmtDay } from '../components/community/CommunityUi'
import { VO } from '../components/boards/boardsText'
import {
  getVolunteerNeeds, getMyVolunteering, getVolunteerManage, createVolunteerNeed, deleteVolunteerNeed, volunteerSignup, volunteerCancel,
  setVolunteerReminder, deleteVolunteerReminder,
} from '../api/communityBoards'
import '../styles/ReadTogether.css'
import '../styles/Account.css'
import '../styles/Community.css'
import '../styles/CommunityBoards.css'

const MANAGER_ROLES = ['mosque_rep', 'admin', 'superadmin']

export default function VolunteersPage() {
  const { lang, siteLang = lang } = useLang()
  const t = pickUi(VO, lang, 'en')
  const { status, user } = useAuthUser()
  useEffect(() => { if (status === 'unknown') refreshMe().catch(() => {}) }, [status])
  const signedIn = status === 'user'
  const isManager = signedIn && MANAGER_ROLES.includes(user?.role)

  const [mosque, setMosque] = useState('')
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [mine, setMine] = useState(null)
  const load = useCallback(() => {
    setFailed(false)
    return getVolunteerNeeds(mosque).then(setData).catch(() => { setFailed(true); setData((d) => d || { items: [], mosques: [] }) })
  }, [mosque])
  // signedIn dəyişəndə də yenilə (server "signedUp" işarəsini girişli istifadəçiyə qaytarır)
  useEffect(() => { load() }, [load, signedIn])
  const loadMine = useCallback(() => getMyVolunteering().then(setMine).catch(() => setMine(null)), [])
  useEffect(() => { if (signedIn) loadMine() }, [signedIn, loadMine])
  const refresh = () => { load(); if (signedIn) loadMine() }

  const loginHref = `${pathFor('login', siteLang)}?next=${encodeURIComponent(pathFor('volunteers', siteLang))}`
  const accountHref = pathFor('account', siteLang)
  return (
    <div className="acc-account cb-page" data-testid="volunteers-page">
      <section className="ui-page-hero">
        <div className="ui-container">
          <p className="ui-eyebrow">{t.eyebrow}</p>
          <h1 className="ui-title">{t.title}</h1>
          <p className="ui-lead ui-lead--full">{t.lead}</p>
        </div>
      </section>
      <div className="ui-container cb-layout">
        <section className="cb-main" aria-labelledby="vo-list-title">
          <div className="rt-row cb-listhead">
            <h2 className="acc-section__title" id="vo-list-title">{t.title}</h2>
            {(data?.mosques || []).length > 1 && (
              <label className="ui-field cb-filters__city">
                <span className="ui-sr-only">{t.mosque}</span>
                <select className="ui-select" value={mosque} onChange={(e) => setMosque(e.target.value)} data-testid="vo-mosque">
                  <option value="">{t.allMosques}</option>
                  {data.mosques.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>
            )}
          </div>
          <p className="cb-hint">{t.privacy}</p>
          {!data && !failed && <p className="rt-note">{t.loading}</p>}
          {failed && <ErrorState text={t.loadErr} retryLabel={t.retry} onRetry={load} testId="vo-error" />}
          {data && !failed && data.items.length === 0 && (
            <div className="ui-card dw-empty" data-testid="vo-empty">
              <span className="dw-empty__icon" aria-hidden="true"><Icon name="volunteers" size={28} /></span>
              <p className="dw-empty__text">{t.empty}</p>
            </div>
          )}
          {data && data.items.length > 0 && (
            <ul className="cb-grid" data-testid="vo-list">
              {data.items.map((n) => <NeedCard key={n.id} n={n} t={t} lang={lang} signedIn={signedIn} loginHref={loginHref} accountHref={accountHref} defaultName={user?.displayName || ''} onChange={refresh} />)}
            </ul>
          )}
        </section>
        <aside className="acc-sections cb-side">
          {!signedIn && (
            <section className="ui-card acc-section">
              <div className="rt-row">
                <p className="rt-note">{t.login}</p>
                <a className="ui-btn ui-btn--primary ui-btn--sm" href={loginHref}><Icon name="enter" className="ui-btn__icon ui-flip-rtl" /> {t.loginBtn}</a>
              </div>
            </section>
          )}
          {signedIn && mine && mine.items.length > 0 && (
            <section className="ui-card acc-section" aria-labelledby="vo-mine-title" data-testid="vo-mine">
              <h2 className="acc-section__title" id="vo-mine-title">{t.mine}</h2>
              <ul className="rt-list">
                {mine.items.map((m) => (
                  <li key={m.id} className="rt-list__item">
                    <span>
                      <bdi className="cb-strong">{m.title}</bdi><br />
                      <span className="rt-note"><bdi>{m.mosqueName}</bdi> · <span className="ui-num">{fmtDay(m.date, lang)}</span>{m.time && <> · <span className="ui-num" dir="ltr">{m.time}</span></>}</span>
                      {m.archived && <> <span className="rt-badge">{t.archived}</span></>}
                    </span>
                    {!m.archived && <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => volunteerCancel(m.id).then(refresh).catch(() => {})}>{t.cancelSignup}</button>}
                    {!m.archived && <ShiftReminder m={m} t={t} lang={lang} caps={mine.reminders} onChange={loadMine} />}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {isManager && <ManageSection t={t} lang={lang} onChange={refresh} />}
        </aside>
      </div>
    </div>
  )
}

const browserTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { return 'UTC' } }
const REMIND_LANGS = ['az', 'en', 'ru', 'tr', 'ar']

/** Növbə xatırlatması — yazılışlarım siyahısında, hər gələcək növbə üçün (razılıq qeydi ilə) */
function ShiftReminder({ m, t, lang, caps, onChange }) {
  const uid = useId()
  const r = m.reminder
  const canEmail = Boolean(caps?.mail && caps?.emailVerified)
  const canPush = Boolean(caps?.push && caps?.pushLinked)
  const leads = caps?.leads || [60, 180, 1440]
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState(r ? r.email : canEmail)
  const [push, setPush] = useState(r ? r.push : (!canEmail && canPush))
  const [lead, setLead] = useState(r ? r.lead : 1440)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  if (!canEmail && !canPush && !r) return null
  const save = async () => {
    setBusy(true); setMsg(null)
    try {
      await setVolunteerReminder(m.id, { email, push, lead, tz: browserTz(), lang: REMIND_LANGS.includes(lang) ? lang : 'en', ...(!r ? { consent: true } : {}) })
      setOpen(false); setMsg({ tone: 'ok', text: t.remindSaved }); onChange()
    } catch (er) { setMsg({ tone: 'bad', text: t.err[apiErrCode(er)] || t.err.generic }) } finally { setBusy(false) }
  }
  const off = async () => {
    setBusy(true); setMsg(null)
    try { await deleteVolunteerReminder(m.id); setOpen(false); onChange() } catch (er) { setMsg({ tone: 'bad', text: t.err[apiErrCode(er)] || t.err.generic }) } finally { setBusy(false) }
  }
  const ch = r ? [r.email && t.chEmail, r.push && t.chPush].filter(Boolean).join(', ') : ''
  return (
    <div className="vo-remind" data-testid="vo-remind">
      {r && !open && (
        <div className="rt-row">
          <span className="rt-note" data-testid="vo-remind-on"><Icon name="bell" size={14} /> {r.status === 'sent' ? t.remindSent : t.remindOn(t.leads[r.lead] || '', ch)}</span>
          {r.status !== 'sent' && <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setOpen(true)}>{t.remindChange}</button>}
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" disabled={busy} onClick={off} data-testid="vo-remind-off">{t.remindOff}</button>
        </div>
      )}
      {!r && !open && (
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setOpen(true)} data-testid="vo-remind-open"><Icon name="bell" size={14} className="ui-btn__icon" /> {t.remind}</button>
      )}
      {open && (
        <fieldset className="vo-remind__form">
          <legend className="cb-strong">{t.remindTitle}</legend>
          <label className="cb-check"><input type="checkbox" checked={email} disabled={!canEmail} onChange={(e) => setEmail(e.target.checked)} data-testid="vo-remind-email" /> <span>{t.remindEmail}{!canEmail && <><br /><span className="rt-note">{t.remindNoEmail}</span></>}</span></label>
          <label className="cb-check"><input type="checkbox" checked={push} disabled={!canPush} onChange={(e) => setPush(e.target.checked)} data-testid="vo-remind-push" /> <span>{t.remindPush}{!canPush && <><br /><span className="rt-note">{t.remindNoPush}</span></>}</span></label>
          <label className="ui-field cm-narrow" htmlFor={`${uid}-lead`}>
            <span className="ui-field__label">{t.remindLead}</span>
            <select id={`${uid}-lead`} className="ui-select" value={lead} onChange={(e) => setLead(Number(e.target.value))} data-testid="vo-remind-lead">
              {leads.map((l) => <option key={l} value={l}>{t.leads[l] || l}</option>)}
            </select>
          </label>
          {!r && (
            <>
              <p className="rt-note" id={`${uid}-cn`}>{t.remindConsentNote}</p>
              <label className="cb-check cb-consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-describedby={`${uid}-cn`} data-testid="vo-remind-consent" /> <span>{t.remindConsent}</span></label>
            </>
          )}
          <div className="rt-row">
            <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" disabled={busy || (!email && !push) || (!r && !consent)} onClick={save} data-testid="vo-remind-save">{t.remindSave}</button>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setOpen(false)}>{t.cancel}</button>
          </div>
        </fieldset>
      )}
      <Msg msg={msg} testId="vo-remind-msg" />
    </div>
  )
}

function Slots({ n, t }) {
  const pct = n.slots ? Math.round((n.filled / n.slots) * 100) : 0
  return (
    <div className="vo-slots">
      <span className="vo-slots__bar" aria-hidden="true"><span style={{ inlineSize: `${pct}%` }} /></span>
      <span className="rt-note ui-num" data-testid="vo-slots">{t.slots(n.filled, n.slots)}</span>
    </div>
  )
}

function NeedCard({ n, t, lang, signedIn, loginHref, accountHref, defaultName, onChange }) {
  const uid = useId()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(defaultName)
  const [share, setShare] = useState(false)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [needVerify, setNeedVerify] = useState(false)   // server verify_email — e-poçt təsdiqlənməyib
  const verifyRef = useRef(null)
  // Forma bağlananda fokus itməsin: qeydin özünə keçir (ekran oxuyucu mətni oxuyur)
  useEffect(() => { if (needVerify) verifyRef.current?.focus() }, [needVerify])
  const full = n.filled >= n.slots
  const act = async (fn) => {
    setBusy(true); setMsg(null)
    try { await fn(); setOpen(false); onChange() } catch (err) {
      const c = apiErrCode(err)
      if (c === 'verify_email') { setOpen(false); setNeedVerify(true) }
      else setMsg({ tone: 'bad', text: t.err[c] || t.err.generic })
    } finally { setBusy(false) }
  }
  return (
    <li className="ui-card cb-card" data-testid="vo-card">
      <div className="cb-card__head">
        <span className="ui-icon-tile" aria-hidden="true"><Icon name="volunteers" size={20} /></span>
        <div>
          <h3 className="cb-card__title" dir="auto">{n.title}</h3>
          <p className="cb-card__meta"><bdi>{n.mosqueName}</bdi> · <span className="ui-num">{fmtDay(n.date, lang)}</span>{n.time && <> · <span className="ui-num" dir="ltr">{n.time}</span></>}</p>
        </div>
      </div>
      {n.description && <p className="cb-card__line cm-pre" dir="auto">{n.description}</p>}
      <Slots n={n} t={t} />
      {n.signedUp ? (
        <div className="rt-row">
          <span className="rt-badge" data-testid="vo-signed">{t.signedUp}</span>
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" disabled={busy} onClick={() => act(() => volunteerCancel(n.id))} data-testid="vo-cancel">{t.cancelSignup}</button>
        </div>
      ) : full ? (
        <p className="rt-note">{t.full}</p>
      ) : !signedIn ? (
        <a className="ui-btn ui-btn--primary ui-btn--sm" href={loginHref}><Icon name="enter" className="ui-btn__icon ui-flip-rtl" /> {t.signup}</a>
      ) : needVerify ? (
        <div ref={verifyRef} tabIndex={-1} className="vo-verify">
          <VerifyEmailNote lang={lang} testId="vo-verify" accountHref={accountHref} />
        </div>
      ) : open ? (
        <div className="cb-report">
          <label className="ui-field" htmlFor={`${uid}-n`}>
            <span className="ui-field__label">{t.yourName}</span>
            <input id={`${uid}-n`} className="ui-input" value={name} maxLength={40} autoComplete="name" onChange={(e) => setName(e.target.value)} data-testid="vo-name" />
          </label>
          <label className="cb-check"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} data-testid="vo-share" /> <span>{t.shareEmail}</span></label>
          {share && <label className="cb-check cb-consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} data-testid="vo-consent" /> <span>{t.shareConsent}</span></label>}
          <div className="rt-row">
            <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" disabled={busy || (share && !consent)} data-testid="vo-confirm"
              onClick={() => act(() => volunteerSignup(n.id, { name: name.trim(), shareEmail: share, ...(share ? { consent: true } : {}) }))}>{t.confirm}</button>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setOpen(false)}>{t.cancel}</button>
          </div>
        </div>
      ) : (
        <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => setOpen(true)} data-testid="vo-signup"><Icon name="plus" className="ui-btn__icon" /> {t.signup}</button>
      )}
      <Msg msg={msg} testId="vo-msg" />
    </li>
  )
}

function ManageSection({ t, lang, onChange }) {
  const uid = useId()
  const [data, setData] = useState(null)
  const [err, setErr] = useState(null)
  const load = useCallback(() => getVolunteerManage().then((d) => { setData(d); setErr(null) }).catch((e) => setErr(apiErrCode(e) || 'generic')), [])
  useEffect(() => { load() }, [load])
  const today = new Intl.DateTimeFormat('en-CA').format(new Date())  // brauzerin yerli tarixi
  const empty = { title: '', description: '', date: today, time: '', slots: '3', mosqueName: '', mosqueId: '' }
  const [f, setF] = useState(empty)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const slots = Number(f.slots)
  const ready = f.title.trim().length >= 3 && f.mosqueName.trim() && f.date && Number.isInteger(slots) && slots >= 1 && slots <= 50 && (!data?.canPickMosque || f.mosqueId.trim())
  const onSubmit = async (e) => {
    e.preventDefault()
    if (!ready) return
    setBusy(true); setMsg(null)
    try {
      await createVolunteerNeed({
        title: f.title.trim(), description: f.description.trim(), date: f.date, time: f.time, slots, mosqueName: f.mosqueName.trim(),
        ...(data?.canPickMosque ? { mosqueId: f.mosqueId.trim() } : {}),
      })
      setF((x) => ({ ...empty, mosqueName: x.mosqueName, mosqueId: x.mosqueId }))
      setMsg({ tone: 'ok', text: t.posted })
      load(); onChange()
    } catch (er) { setMsg({ tone: 'bad', text: t.err[apiErrCode(er)] || t.err.generic }) } finally { setBusy(false) }
  }
  return (
    <section className="ui-card acc-section" aria-labelledby="vo-manage-title" data-testid="vo-manage">
      <h2 className="acc-section__title" id="vo-manage-title"><Icon name="volunteers" size={18} /> {t.manage}</h2>
      {err === 'no_mosque' ? <p className="rt-note" data-testid="vo-no-mosque">{t.noMosque}</p> : (
        <>
          <p className="rt-note">{t.manageLead}</p>
          <form className="prf-form" onSubmit={onSubmit} noValidate data-testid="vo-form">
            {data?.canPickMosque && (
              <label className="ui-field" htmlFor={`${uid}-mid`}>
                <span className="ui-field__label">{t.nMosqueId}</span>
                <input id={`${uid}-mid`} className="ui-input" dir="ltr" value={f.mosqueId} maxLength={64} onChange={set('mosqueId')} aria-describedby={`${uid}-midh`} />
                <span className="ui-field__hint" id={`${uid}-midh`}>{t.nMosqueIdHint}</span>
              </label>
            )}
            <label className="ui-field" htmlFor={`${uid}-mn`}>
              <span className="ui-field__label">{t.nMosque}</span>
              <input id={`${uid}-mn`} className="ui-input" value={f.mosqueName} maxLength={80} onChange={set('mosqueName')} data-testid="vo-f-mosque" />
            </label>
            <label className="ui-field" htmlFor={`${uid}-t`}>
              <span className="ui-field__label">{t.nTitle}</span>
              <input id={`${uid}-t`} className="ui-input" value={f.title} maxLength={100} onChange={set('title')} data-testid="vo-f-title" />
            </label>
            <div className="cb-coords__row">
              <label className="ui-field" htmlFor={`${uid}-d`}>
                <span className="ui-field__label">{t.nDate}</span>
                <input id={`${uid}-d`} type="date" className="ui-input" min={today} value={f.date} onChange={set('date')} data-testid="vo-f-date" />
              </label>
              <label className="ui-field" htmlFor={`${uid}-tm`}>
                <span className="ui-field__label">{t.nTime}</span>
                <input id={`${uid}-tm`} type="time" className="ui-input" value={f.time} onChange={set('time')} />
              </label>
            </div>
            <label className="ui-field cm-narrow" htmlFor={`${uid}-s`}>
              <span className="ui-field__label">{t.nSlots}</span>
              <input id={`${uid}-s`} type="number" min={1} max={50} inputMode="numeric" className="ui-input ui-num" value={f.slots} onChange={set('slots')} data-testid="vo-f-slots" />
            </label>
            <label className="ui-field" htmlFor={`${uid}-ds`}>
              <span className="ui-field__label">{t.nDesc}</span>
              <textarea id={`${uid}-ds`} className="ui-input" rows={3} maxLength={600} value={f.description} onChange={set('description')} />
            </label>
            <div className="rt-row">
              <button type="submit" className="ui-btn ui-btn--primary ui-btn--sm" disabled={busy || !ready} data-testid="vo-post"><Icon name="send" className="ui-btn__icon ui-flip-rtl" /> {t.post}</button>
            </div>
            <Msg msg={msg} testId="vo-form-msg" />
          </form>
          {data && data.items.length > 0 && (
            <ul className="rt-list vo-manage__list">
              {data.items.map((n) => (
                <li key={n.id} className="vo-manage__item" data-testid="vo-manage-item">
                  <p className="cb-strong" dir="auto">{n.title} {n.archived && <span className="rt-badge">{t.archived}</span>}</p>
                  <p className="rt-note"><bdi>{n.mosqueName}</bdi> · <span className="ui-num">{fmtDay(n.date, lang)}</span>{n.time && <> · <span className="ui-num" dir="ltr">{n.time}</span></>}</p>
                  <Slots n={n} t={t} />
                  <details className="vo-signups">
                    <summary>{t.signups}</summary>
                    {n.signups.length === 0 ? <p className="rt-note">{t.noSignups}</p> : (
                      <ul data-testid="vo-signups">
                        {n.signups.map((s, i) => <li key={i}><bdi>{s.name}</bdi>{s.email && <> · <a className="ui-link" href={`mailto:${s.email}`} dir="ltr">{s.email}</a></>}</li>)}
                      </ul>
                    )}
                  </details>
                  <Confirm t={{ confirm: t.delConfirm, yes: t.yes, cancel: t.cancel }} label={t.del} icon="trash" testId="vo-del"
                    onYes={() => deleteVolunteerNeed(n.id).then(() => { load(); onChange() }).catch(() => {})} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
