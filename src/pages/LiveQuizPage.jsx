// ═══════════════════════════════════════════════════════
// /live-quiz — "Canlı kviz" (server/quizRoom.js, src/api/quizRoom.js, components/quiz/*)
//
//   /live-quiz            — koda görə qoşulma + müəllim üçün otaq açma (girişli)
//   /live-quiz#c=123456   — dəvət keçidi: kod sahəsi doldurulmuş gəlir (qoşulma yenə bir toxunuşdur)
// Ad, hesab, reytinq yoxdur. Fraqment, sessiya və giriş vəziyyəti yalnız mount-dan sonra oxunur. noindex.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import { pathFor } from '../seo/routes'
import Icon from '../components/Icon'
import HeroOrnament from '../components/HeroOrnament'
import { useAuthUser, refreshMe } from '../api/userSession'
import { cleanCode, createQuizRoom, joinQuizRoom, loadQuizSession, myQuizRooms, readQuizCode, reclaimQuizRoom, saveQuizSession } from '../api/quizRoom'
import { pickQuestions, questionId, QUIZ_CATEGORIES, QUIZ_CATEGORY_NAMES } from '../components/quiz/quizBank'
import { LQ, lqError } from '../components/quiz/quizText'
import QuizRoom from '../components/quiz/QuizRoom'
import '../styles/ReadTogether.css'
import '../styles/LiveQuiz.css'

const clearHash = () => { try { window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search) } catch { /* */ } }

export default function LiveQuizPage() {
  const { lang, siteLang = lang } = useLang()
  const t = pickUi(LQ, lang, 'en')
  const { status } = useAuthUser()
  const { hash } = useLocation()
  const [session, setSession] = useState(null)
  const [code, setCode] = useState('')

  useEffect(() => { if (status === 'unknown') refreshMe().catch(() => {}) }, [status])
  useEffect(() => {
    const c = readQuizCode(hash)
    if (c) setCode(c)
    const s = loadQuizSession()
    if (s && (!c || c === s.code)) setSession(s)   // başqa otağın keçidi açılıbsa — qoşulma forması
  }, [hash])

  const enter = useCallback((r, c) => {
    const s = { room: r.room, pid: r.pid, secret: r.secret, code: r.code || c }
    saveQuizSession(s)
    clearHash()
    setSession({ ...s, state: r.state })
    window.scrollTo(0, 0)
  }, [])
  const exit = useCallback(() => { saveQuizSession(null); setSession(null); setCode('') }, [])

  if (session) {
    return (
      <div className="lq-page">
        <h1 className="ui-sr-only">{t.title}</h1>
        <div className="ui-section ui-section--tight">
          <div className="ui-container ui-container--narrow">
            <QuizRoom key={session.room + session.secret} session={session} t={t} lang={lang} joinBase={pathFor('livequiz', siteLang)} onExit={exit} />
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="lq-page">
      <header className="ui-page-hero">
        <HeroOrnament />
        <div className="ui-container">
          <span className="ui-eyebrow">{t.eyebrow}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
        </div>
      </header>
      <div className="ui-section ui-section--tight">
        <div className="ui-container ui-container--narrow lq-stack">
          <JoinForm t={t} code={code} setCode={setCode} onJoined={enter} />
          <Teacher t={t} lang={lang} siteLang={siteLang} status={status} onOpened={enter} />
          <p className="lq-note lq-privacy"><Icon name="shield" size={16} /> <span>{t.privacy}</span></p>
        </div>
      </div>
    </div>
  )
}

function JoinForm({ t, code, setCode, onJoined }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const input = useRef(null)
  const submit = async (e) => {
    e.preventDefault()
    if (code.length !== 6) { setErr(t.err.short); input.current?.focus(); return }
    setBusy(true); setErr('')
    try { onJoined(await joinQuizRoom(code), code) } catch (x) { setErr(lqError(x, t)); setBusy(false); input.current?.focus() }
  }
  return (
    <form className="ui-card lq-card" onSubmit={submit} noValidate data-testid="lq-join">
      <h2 className="ui-title ui-title--sm">{t.joinTitle}</h2>
      <label className="ui-field" htmlFor="lq-code">
        <span className="ui-field__label">{t.code}</span>
        <input ref={input} id="lq-code" className="ui-input ui-num lq-code-input" dir="ltr" inputMode="numeric" autoComplete="off" value={code}
          onChange={(e) => setCode(cleanCode(e.target.value))} aria-invalid={!!err || undefined} aria-describedby={err ? 'lq-join-err lq-join-note' : 'lq-join-note'} />
      </label>
      {err && <p className="lq-err" role="alert" id="lq-join-err">{err}</p>}
      <p className="lq-note" id="lq-join-note">{t.joinNote}</p>
      <div><button type="submit" className="ui-btn ui-btn--primary" disabled={busy}><Icon name="enter" className="ui-btn__icon ui-flip-rtl" /> {busy ? t.joining : t.join}</button></div>
    </form>
  )
}

const SIZES = [5, 10, 15, 20]
function Teacher({ t, lang, siteLang, status, onOpened }) {
  const [topic, setTopic] = useState('mixed')
  const [size, setSize] = useState(10)
  const [rooms, setRooms] = useState([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const names = pickUi(QUIZ_CATEGORY_NAMES, lang, 'en')
  useEffect(() => {
    if (status !== 'user') return undefined
    let on = true
    myQuizRooms().then((r) => { if (on) setRooms(r.rooms || []) }).catch(() => {})
    return () => { on = false }
  }, [status])
  const run = async (fn) => {
    setBusy(true); setErr('')
    try { onOpened(await fn()) } catch (x) { setErr(lqError(x, t)); setBusy(false) }
  }
  const submit = (e) => { e.preventDefault(); run(() => createQuizRoom(pickQuestions(topic, size).map(questionId))) }
  return (
    <section className="ui-card lq-card" aria-labelledby="lq-teach-h" data-testid="lq-teacher">
      <h2 id="lq-teach-h" className="ui-title ui-title--sm">{t.teachTitle}</h2>
      {status !== 'user' ? (
        <>
          <p>{t.signIn}</p>
          <div>
            <a className="ui-btn ui-btn--secondary" href={`${pathFor('login', siteLang)}?next=${encodeURIComponent(pathFor('livequiz', siteLang))}`}>
              <Icon name="enter" className="ui-btn__icon ui-flip-rtl" /> {t.signInBtn}
            </a>
          </div>
        </>
      ) : (
        <>
          {rooms.map((r) => (
            <div key={r.id} className="lq-open">
              <span><b>{t.openRooms}</b> · <bdi className="ui-num">{t.roomN(r.code)}</bdi></span>
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={busy} onClick={() => run(() => reclaimQuizRoom(r.id))}>{t.back}</button>
            </div>
          ))}
          <form className="lq-form" onSubmit={submit}>
            <label className="ui-field" htmlFor="lq-topic">
              <span className="ui-field__label">{t.topic}</span>
              <select id="lq-topic" className="ui-select" value={topic} onChange={(e) => setTopic(e.target.value)}>
                <option value="mixed">{t.mixed}</option>
                {QUIZ_CATEGORIES.map((k) => <option key={k} value={k}>{names[k]}</option>)}
              </select>
            </label>
            <label className="ui-field" htmlFor="lq-size">
              <span className="ui-field__label">{t.count}</span>
              <select id="lq-size" className="ui-select" value={size} onChange={(e) => setSize(Number(e.target.value))}>
                {SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            {err && <p className="lq-err" role="alert">{err}</p>}
            <div><button type="submit" className="ui-btn ui-btn--primary" disabled={busy}><Icon name="group" className="ui-btn__icon" /> {busy ? t.creating : t.create}</button></div>
          </form>
        </>
      )}
    </section>
  )
}
