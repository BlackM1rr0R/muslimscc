// ═══════════════════════════════════════════════════════
// /mosques → "Məscid xəritədə yoxdur?" (server/mosqueSuggest.js)
//
// • Bağlı başlayır: xəritə kafelləri, axtarış və hesab sorğusu yalnız düyməyə toxunandan sonra.
// • Yer: ortadakı sabit nişanın altında xəritə (LocationMap); şəhər — Open-Meteo (utils/prayerLocation), küçə — Overpass
//   (xəritənin mərkəzi ətrafında); "Olduğum yer" — brauzerin geolokasiyası. CSP-də yeni host yoxdur.
// • Göndərməzdən əvvəl nöqtənin 75 m-liyində OSM məscidi varsa, xəbərdarlıq edilir (göndərmək yenə olar).
// • Təklif redaktor təsdiq edənə qədər yalnız müəllifin öz siyahısındadır.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { pickUi } from '../../utils/uiText'
import { pathFor } from '../../seo/routes'
import { overpass } from '../../utils/osmQuery'
import { searchWorldPlaces } from '../../utils/prayerLocation'
import { MIN_ZOOM, streetQuery, streetResults, nearMosqueQuery } from '../../utils/mosqueSuggest'
import { useAuthUser, refreshMe } from '../../api/userSession'
import { getMyMosqueSuggestions, submitMosqueSuggestion, deleteMosqueSuggestion } from '../../api/communityBoards'
import { apiErrCode } from '../account/communityText'
import VerifyEmailNote from '../account/VerifyEmailNote'
import { Msg, Confirm } from '../community/CommunityUi'
import Icon from '../Icon'
import LocationMap from './LocationMap'
import { MS } from './suggestText'
import '../../styles/ReadTogether.css'
import '../../styles/Account.css'
import '../../styles/Community.css'
import '../../styles/CommunityBoards.css'

const round = (v) => Math.round(v * 1e5) / 1e5

export default function SuggestMosque({ lang, siteLang, start }) {
  const t = pickUi(MS, lang, 'en')
  const uid = useId()
  const { status } = useAuthUser()
  const [open, setOpen] = useState(false)
  const [mine, setMine] = useState([])
  useEffect(() => { if (open && status === 'unknown') refreshMe().catch(() => {}) }, [open, status])
  const loadMine = useCallback(() => getMyMosqueSuggestions().then((r) => setMine(r.items || [])).catch(() => {}), [])
  useEffect(() => { if (open && status === 'user') loadMine() }, [open, status, loadMine])

  return (
    <div className="ui-card acc-section" data-testid="ms-card">
      <h2 className="acc-section__title" id={`${uid}-h`}>{t.title}</h2>
      <p className="rt-note">{t.lead}</p>
      <div>
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" aria-expanded={open} aria-controls={`${uid}-b`} onClick={() => setOpen((o) => !o)} data-testid="ms-open">
          <Icon name={open ? 'close' : 'plus'} className="ui-btn__icon" /> {open ? t.close : t.open}
        </button>
      </div>
      <div id={`${uid}-b`} hidden={!open}>
        {open && status === 'anon' && (
          <div className="rt-row">
            <p className="rt-note">{t.login}</p>
            <a className="ui-btn ui-btn--primary ui-btn--sm" href={`${pathFor('login', siteLang)}?next=${encodeURIComponent(pathFor('mosques', siteLang))}`}><Icon name="enter" className="ui-btn__icon ui-flip-rtl" /> {t.loginBtn}</a>
          </div>
        )}
        {open && status === 'unknown' && <p className="rt-note" role="status">{t.loading}</p>}
        {open && status === 'user' && <Form t={t} lang={lang} start={start} onSent={loadMine} />}
        {open && status === 'user' && mine.length > 0 && (
          <section className="ms-mine" aria-labelledby={`${uid}-m`} data-testid="ms-mine">
            <h3 className="cb-strong" id={`${uid}-m`}>{t.list}</h3>
            <ul className="rt-list">
              {mine.map((m) => (
                <li key={m.id} className="rt-list__item">
                  <span>
                    <bdi className="cb-strong">{m.name}</bdi>{' '}
                    <span className="rt-badge" data-testid="ms-status">{t.status[m.status] || m.status}</span>
                    {m.status === 'rejected' && m.reason && <span className="rt-note"> {t.reasons[m.reason] || m.reason}</span>}
                  </span>
                  <Confirm t={{ confirm: t.delConfirm, yes: t.yes, cancel: t.cancel }} label={t.del} icon="trash" testId="ms-del" onYes={() => deleteMosqueSuggestion(m.id).then(loadMine).catch(() => {})} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

function Form({ t, lang, start, onSent }) {
  const uid = useId()
  const empty = { name: '', address: '', notes: '' }
  const [f, setF] = useState(empty)
  const [at, setAt] = useState(() => ({ lat: Number(start?.lat) || 21.4225, lng: Number(start?.lng) || 39.8262, z: 13 }))
  const [q, setQ] = useState('')
  const [found, setFound] = useState(null)       // null — axtarış olmayıb, [] — tapılmadı
  const [searching, setSearching] = useState(false)
  const [locErr, setLocErr] = useState(false)
  const [busy, setBusy] = useState(false)
  const [near, setNear] = useState(null)         // yaxındakı OSM məscidinin adı ('' — adsız) | null
  const [msg, setMsg] = useState(null)
  const [needVerify, setNeedVerify] = useState(false)
  const abort = useRef(null)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false; abort.current?.abort() } }, [])
  const set = (k) => (e) => { const v = e.target.value; setF((x) => ({ ...x, [k]: v })) }
  const move = (v) => { setAt(v); setNear(null) }
  const precise = at.z >= MIN_ZOOM
  const ready = f.name.trim().length >= 2 && precise

  const search = async () => {
    if (q.trim().length < 2) return
    abort.current?.abort()
    const ctrl = new AbortController()
    abort.current = ctrl
    setSearching(true); setFound(null)
    const street = streetQuery(q, at.lat, at.lng)
    const [places, streets] = await Promise.all([
      searchWorldPlaces(q, lang, ctrl.signal).catch(() => []),
      street ? overpass(street, { signal: ctrl.signal }).then((d) => streetResults(d)).catch(() => []) : [],
    ])
    if (ctrl.signal.aborted || !alive.current) return
    setSearching(false)
    setFound([
      ...streets.map((s) => ({ key: s.id, label: s.name, lat: s.lat, lng: s.lng, z: 17 })),
      ...places.slice(0, 5).map((p) => ({ key: `g${p.gid}`, label: [p.name, p.region, p.countryName].filter(Boolean).join(', '), lat: p.lat, lng: p.lng, z: 14 })),
    ])
  }
  const locate = () => {
    setLocErr(false)
    if (!navigator.geolocation) { setLocErr(true); return }
    navigator.geolocation.getCurrentPosition((p) => { if (alive.current) move({ lat: p.coords.latitude, lng: p.coords.longitude, z: 17 }) },
      () => { if (alive.current) setLocErr(true) }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 })
  }
  const submit = async (force) => {
    if (!ready || busy) return
    setBusy(true); setMsg(null); setNeedVerify(false)
    try {
      if (!force) {
        // OSM-də artıq varmı? Xidmət cavab verməsə, yoxlama redaktora qalır
        const el = await overpass(nearMosqueQuery(at.lat, at.lng)).then((d) => d.elements?.[0]).catch(() => null)
        if (el) { setNear(el.tags?.[`name:${lang}`] || el.tags?.name || ''); return }
      }
      await submitMosqueSuggestion({ name: f.name.trim(), address: f.address.trim(), notes: f.notes.trim(), lat: round(at.lat), lng: round(at.lng) })
      setF(empty); setNear(null)
      setMsg({ tone: 'ok', text: t.sent })
      onSent()
    } catch (err) {
      const c = apiErrCode(err)
      if (c === 'verify_email') setNeedVerify(true)
      else setMsg({ tone: 'bad', text: t.err[c] || t.err.generic })
    } finally { if (alive.current) setBusy(false) }
  }

  return (
    <form className="prf-form" onSubmit={(e) => { e.preventDefault(); submit(false) }} noValidate data-testid="ms-form">
      <p className="rt-note">{t.rules}</p>
      <label className="ui-field" htmlFor={`${uid}-n`}>
        <span className="ui-field__label">{t.name}</span>
        <input id={`${uid}-n`} className="ui-input" value={f.name} maxLength={80} onChange={set('name')} dir="auto" data-testid="ms-name" />
      </label>
      <fieldset className="cb-coords">
        <legend className="ui-field__label">{t.place}</legend>
        <div className="ui-field">
          <label className="ui-field__label" htmlFor={`${uid}-q`}>{t.find}</label>
          <div className="ms-find">
            <input id={`${uid}-q`} className="ui-input" type="search" value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} aria-describedby={`${uid}-qh`} dir="auto"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search() } }} data-testid="ms-q" />
            <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={search} disabled={searching || q.trim().length < 2} data-testid="ms-search"><Icon name="search" className="ui-btn__icon" /> {searching ? t.searching : t.search}</button>
          </div>
          <span className="ui-field__hint" id={`${uid}-qh`}>{t.findHint}</span>
        </div>
        <div role="status">{found && found.length === 0 && <p className="rt-note">{t.none}</p>}</div>
        {found && found.length > 0 && (
          <ul className="ms-found" aria-label={t.results} data-testid="ms-found">
            {found.map((r) => <li key={r.key}><button type="button" onClick={() => { move({ lat: r.lat, lng: r.lng, z: r.z }); setFound(null) }}><Icon name="pin" size={16} /> <bdi>{r.label}</bdi></button></li>)}
          </ul>
        )}
        <div><button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={locate} data-testid="ms-loc"><Icon name="target" className="ui-btn__icon" /> {t.mine}</button></div>
        {locErr && <p className="rt-note" role="status">{t.locErr}</p>}
        <p className="cb-hint">{t.map.hint}</p>
        <LocationMap value={at} onChange={move} t={t.map} />
        <p className="cb-hint" aria-live="polite" data-testid="ms-zoom-hint">{precise ? t.zoomOk : t.zoomNeed}</p>
        <p className="cb-hint">{t.mapNote}</p>
      </fieldset>
      <label className="ui-field" htmlFor={`${uid}-a`}>
        <span className="ui-field__label">{t.address}</span>
        <input id={`${uid}-a`} className="ui-input" value={f.address} maxLength={160} onChange={set('address')} dir="auto" />
      </label>
      <label className="ui-field" htmlFor={`${uid}-t`}>
        <span className="ui-field__label">{t.notes}</span>
        <textarea id={`${uid}-t`} className="ui-input" rows={3} maxLength={300} value={f.notes} onChange={set('notes')} aria-describedby={`${uid}-th`} dir="auto" />
        <span className="ui-field__hint" id={`${uid}-th`}>{t.notesHint}</span>
      </label>
      {near == null ? (
        <div><button type="submit" className="ui-btn ui-btn--primary ui-btn--sm" disabled={busy || !ready} data-testid="ms-submit"><Icon name="send" className="ui-btn__icon ui-flip-rtl" /> {busy ? t.sending : t.submit}</button></div>
      ) : (
        <div className="ui-callout ui-callout--warn" role="alert" data-testid="ms-near">
          <Icon name="alert" size={18} />
          <div>
            <p>{t.already(near || t.noName)}</p>
            <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={busy} onClick={() => submit(true)} data-testid="ms-anyway">{t.anyway}</button>
          </div>
        </div>
      )}
      {needVerify && <VerifyEmailNote lang={lang} testId="ms-verify" />}
      <Msg msg={msg} testId="ms-msg" />
    </form>
  )
}
