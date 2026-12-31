// Canlı kviz otağı: müəllim (kod, keçid, QR, say və idarə) və şagird (sual, öz cavabı) görünüşləri.
// Şagirdin vəziyyətində başqalarının cavabı ümumiyyətlə yoxdur (server/quizRoom.js → studentState).
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import CopyLink from '../readroom/CopyLink'
import QrImage from '../account/QrImage'
import { pickUi } from '../../utils/uiText'
import { quizJoinLink, saveQuizSession } from '../../api/quizRoom'
import useQuizRoom from './useQuizRoom'
import { questionById } from './quizBank'
import { lqError, optText } from './quizText'

export default function QuizRoom({ session, t, lang, joinBase, onExit }) {
  const { state: s, conn, closed, act } = useQuizRoom(session)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [asking, setAsking] = useState(false)
  const qRef = useRef(null)
  const step = s ? `${s.phase === 'lobby' || s.phase === 'done' ? s.phase : 'q'}${s.i}` : ''
  const seen = useRef('')
  // Yeni sual / son: fokus başlığa keçir (ekran oxuyan sualı oxuyur). İlk açılışda fokus daşınmır.
  useEffect(() => {
    if (seen.current && step && seen.current !== step) { qRef.current?.focus({ preventScroll: true }); setErr('') }
    if (step) seen.current = step
  }, [step])
  useEffect(() => { if (closed) saveQuizSession(null) }, [closed])

  const run = async (body, after) => {
    setBusy(true); setErr('')
    try { await act(body); after?.() } catch (e) { setErr(lqError(e, t)) } finally { setBusy(false) }
  }

  if (closed && !(s?.role === 'student' && s.questions.length > 0)) {
    return (
      <section className="ui-card lq-card" role="status" data-testid="lq-closed">
        <h2 className="ui-title ui-title--sm">{t.closed}</h2>
        <p>{t.closedLead}</p>
        <div><button type="button" className="ui-btn ui-btn--primary" onClick={onExit}>{t.home}</button></div>
      </section>
    )
  }
  if (!s) return <p className="lq-note" role="status">{t.connecting}</p>

  const host = s.role === 'host'
  const over = closed || s.phase === 'done'
  const link = host ? quizJoinLink(window.location.origin, joinBase, s.code) : ''
  return (
    <div className="lq-stack" data-testid={host ? 'lq-host' : 'lq-student'}>
      <div className="lq-bar">
        {host ? <p className="lq-bar__code">{t.roomN('')}<bdi className="ui-num" dir="ltr" data-testid="lq-code">{s.code}</bdi></p> : <p className="lq-bar__code">{t.title}</p>}
        <p className="lq-note" role="status">{closed ? t.closed : [host && t.joined(s.joined), conn === 'retry' ? t.retry : conn === 'connecting' && t.connecting].filter(Boolean).join(' · ')}</p>
      </div>

      {s.phase === 'lobby' && (host ? (
        <section className="ui-card lq-card" aria-labelledby="lq-share-h">
          <h2 id="lq-share-h" className="ui-title ui-title--sm" ref={qRef} tabIndex={-1}>{t.shareTitle}</h2>
          <div className="lq-share">
            <div className="lq-share__main">
              <p className="lq-bigcode ui-num" dir="ltr" aria-hidden="true">{s.code}</p>
              <CopyLink link={link} label={t.link} copyText={t.copy} copiedText={t.copied} shareText={t.share} title={t.title} testId="lq-link" />
            </div>
            <QrImage text={link} alt={t.qr} className="lq-qr" testId="lq-qr" />
          </div>
          <div><button type="button" className="ui-btn ui-btn--primary ui-btn--lg" disabled={busy || !s.joined} onClick={() => run({ type: 'start' })}><Icon name="play" className="ui-btn__icon" /> {t.start}</button></div>
        </section>
      ) : (
        <section className="ui-card lq-card"><h2 className="lq-wait" ref={qRef} tabIndex={-1} role="status">{t.waitStart}</h2></section>
      ))}

      {!over && s.phase !== 'lobby' && (
        <Question key={s.i} s={s} t={t} lang={lang} qRef={qRef} busy={busy} onAnswer={(a) => run({ type: 'answer', i: s.i, a })} />
      )}

      {over && (
        <section className="lq-stack" aria-labelledby="lq-done-h" data-testid="lq-done">
          <h2 id="lq-done-h" className="lq-wait" ref={qRef} tabIndex={-1}>{host ? t.doneHost : closed ? t.closedStudent : t.doneStudent}</h2>
          <ol className="lq-review">
            {/* Bağlananda açıq qalan sual sayılmır: müəllim cavabını göstərməyib */}
            {s.questions.slice(0, s.phase === 'open' ? s.i : undefined).map((id, i) => <Review key={id} id={id} i={i} s={s} t={t} lang={lang} />)}
          </ol>
        </section>
      )}

      {err && <p className="lq-err" role="alert">{err}</p>}
      <div className="lq-row">
        {host && s.phase === 'open' && <button type="button" className="ui-btn ui-btn--primary" disabled={busy} onClick={() => run({ type: 'reveal' })}><Icon name="eye" className="ui-btn__icon" /> {t.reveal}</button>}
        {host && s.phase === 'shown' && <button type="button" className="ui-btn ui-btn--primary" disabled={busy} onClick={() => run({ type: 'next' })}>{s.i + 1 < s.total ? t.next : t.finish} <Icon name="arrow" className="ui-btn__icon ui-flip-rtl" /></button>}
        {host && (asking ? (
          <span className="lq-row" role="group" aria-label={t.closeAsk}>
            <span>{t.closeAsk}</span>
            <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={busy} onClick={() => run({ type: 'close' }, onExit)}>{t.yes}</button>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" autoFocus onClick={() => setAsking(false)}>{t.cancel}</button>
          </span>
        ) : <button type="button" className="ui-btn ui-btn--ghost" onClick={() => setAsking(true)}>{t.closeRoom}</button>)}
        {!host && (closed
          ? <button type="button" className="ui-btn ui-btn--secondary" onClick={onExit}>{t.home}</button>
          : <button type="button" className="ui-btn ui-btn--ghost" onClick={() => { act({ type: 'leave' }).catch(() => {}); onExit() }}><Icon name="logout" className="ui-btn__icon ui-flip-rtl" /> {t.leave}</button>)}
      </div>
    </div>
  )
}

function Question({ s, t, lang, qRef, busy, onAnswer }) {
  const host = s.role === 'host'
  const q = questionById(s.questions[s.i])
  const [sent, setSent] = useState(null)   // toxunuş dərhal görünsün; təsdiqi server vəziyyəti verir
  const shown = s.phase === 'shown'
  const counts = host && shown ? s.counts[s.i] : null
  const mine = host ? null : (busy && sent != null ? sent : s.mine[s.i])
  const answered = host ? s.counts[s.i].reduce((a, b) => a + b, 0) : 0
  const status = !q ? '' : host ? t.answered(answered, s.joined)
    : !shown ? (s.mine[s.i] == null ? t.choose : t.chosen)
      : `${s.mine[s.i] == null ? t.none : s.mine[s.i] === q.correct ? t.right : t.wrong} ${t.waitNext}`
  return (
    <section className="ui-card lq-card" aria-labelledby="lq-q">
      <p className="lq-note ui-num">{t.qOf(s.i + 1, s.total)}</p>
      <h2 id="lq-q" className="lq-q" ref={qRef} tabIndex={-1} data-testid="lq-question">{q ? pickUi(q.q, lang, 'en') : t.missing}</h2>
      {q && (
        <ul className="lq-opts">
          {q.options.map((o, i) => {
            const right = shown && i === q.correct
            const cls = `lq-opt${right ? ' is-right' : ''}${mine === i ? ' is-mine' : ''}${shown && mine === i && !right ? ' is-wrong' : ''}`
            const inner = (
              <>
                <span className="lq-opt__n ui-num" aria-hidden="true">{right ? <Icon name="check" size={16} strokeWidth={2.6} /> : i + 1}</span>
                <span className="lq-opt__text"><bdi>{optText(o, lang)}</bdi>
                  {right && <small> {t.correct}</small>}
                  {shown && mine === i && <small> {t.yours}</small>}
                </span>
                {counts && <span className="lq-opt__c ui-num" data-testid="lq-count">{t.people(counts[i])}</span>}
                {counts && <span className="lq-opt__bar" aria-hidden="true" style={{ inlineSize: `${answered ? (counts[i] / answered) * 100 : 0}%` }} />}
              </>
            )
            return (
              <li key={i}>
                {host || shown
                  ? <div className={cls}>{inner}</div>
                  : <button type="button" className={cls} aria-pressed={mine === i} disabled={busy} onClick={() => { setSent(i); onAnswer(i) }}>{inner}</button>}
              </li>
            )
          })}
        </ul>
      )}
      <p className="lq-status" role="status">{status}</p>
      {q?.src && shown && <p className="lq-note">{t.source}: <bdi>{q.src}</bdi></p>}
    </section>
  )
}

function Review({ id, i, s, t, lang }) {
  const q = questionById(id)
  if (!q) return <li className="ui-card lq-review__item">{t.missing}</li>
  const host = s.role === 'host'
  const mine = host ? null : s.mine[i]
  return (
    <li className="ui-card lq-review__item">
      <h3 className="lq-review__q">{pickUi(q.q, lang, 'en')}</h3>
      {host ? (
        <ul className="lq-counts">
          {q.options.map((o, k) => <li key={k} className={k === q.correct ? 'is-right' : ''}><span>{k === q.correct && <><Icon name="check" size={14} strokeWidth={2.6} /><span className="ui-sr-only">{t.correct}: </span></>}<bdi>{optText(o, lang)}</bdi></span><span className="ui-num">{t.people(s.counts[i][k])}</span></li>)}
        </ul>
      ) : (
        <>
          <p>{t.yours}: <bdi>{mine == null ? t.noAnswer : optText(q.options[mine], lang)}</bdi></p>
          <p><Icon name="check" size={14} strokeWidth={2.6} /> {t.correct}: <bdi>{optText(q.options[q.correct], lang)}</bdi></p>
        </>
      )}
      {q.src && <p className="lq-note">{t.source}: <bdi>{q.src}</bdi></p>}
    </li>
  )
}
