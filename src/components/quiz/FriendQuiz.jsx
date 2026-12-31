// "Dostuna göndər" — /quiz-in nəticə ekranındakı keçid, dostdan gələn sualların girişi və iki cavabın yan-yana
// görünüşü (utils/quizLink.js). Hər şey keçiddədir: serverə heç nə getmir. Xal müqayisəsi və qalib göstərilmir.
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import CopyLink from '../readroom/CopyLink'
import { pickUi } from '../../utils/uiText'
import { pathFor } from '../../seo/routes'
import { askHash, loadMine, replyHash } from '../../utils/quizLink'
import { FQ, optText } from './quizText'
import '../../styles/LiveQuiz.css'

export function FriendShare({ lang, siteLang, ids, answers, reply }) {
  const t = pickUi(FQ, lang, 'en')
  const [open, setOpen] = useState(false)
  const link = `${window.location.origin}${pathFor('quiz', siteLang)}${reply ? replyHash(ids, answers) : askHash(ids)}`
  return (
    <section className="ui-card lq-friend" data-testid="quiz-friend">
      <button type="button" className="ui-btn ui-btn--secondary lq-friend__btn" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name="share" className="ui-btn__icon" /> {reply ? t.reply : t.share}
      </button>
      <p className="lq-note">{reply ? t.replyNote : t.shareNote}</p>
      {open && <CopyLink link={link} label={reply ? t.replyLink : t.link} copyText={t.copy} copiedText={t.copied} shareText={t.send} title={t.name} testId="quiz-friend-link" />}
    </section>
  )
}

export function FriendIntro({ lang, qs = [], bad, onStart, onExit }) {
  const t = pickUi(FQ, lang, 'en')
  return (
    <section className="ui-card lq-card" data-testid="quiz-friend-intro">
      <h2 className="ui-title ui-title--sm">{bad ? t.name : t.introTitle(qs.length)}</h2>
      <p>{bad ? t.broken : t.intro}</p>
      <div className="lq-row">
        {!bad && <button type="button" className="ui-btn ui-btn--primary" onClick={onStart}><Icon name="play" className="ui-btn__icon" /> {t.start}</button>}
        <button type="button" className={`ui-btn ${bad ? 'ui-btn--primary' : 'ui-btn--ghost'}`} onClick={onExit}>{t.all}</button>
      </div>
    </section>
  )
}

export function FriendCompare({ lang, ids, qs, answers, onExit }) {
  const t = pickUi(FQ, lang, 'en')
  const [mine] = useState(() => loadMine(ids))   // komponent yalnız mount-dan sonra (fraqment oxunanda) yaranır
  const h = useRef(null)
  useEffect(() => { h.current?.focus({ preventScroll: true }) }, [])
  const who = [mine && [t.you, mine], [t.friend, answers]].filter(Boolean)
  return (
    <section className="lq-cmp" data-testid="quiz-friend-compare" aria-labelledby="lq-cmp-h">
      <h2 id="lq-cmp-h" ref={h} tabIndex={-1} className="ui-title ui-title--sm">{mine ? t.cmpTitle : t.name}</h2>
      <p className="lq-note">{mine ? t.cmpLead : t.cmpAlone}</p>
      <ol className="lq-review">
        {qs.map((q, i) => (
          <li key={ids[i]} className="ui-card lq-review__item">
            <h3 className="lq-review__q">{pickUi(q.q, lang, 'en')}</h3>
            <dl className="lq-pair">
              {who.map(([name, a]) => {
                const v = a[i]
                const ok = v === q.correct
                return (
                  <div key={name} className={`lq-pair__cell ${v == null ? '' : ok ? 'is-ok' : 'is-bad'}`}>
                    <dt>{name}</dt>
                    <dd>
                      {v == null ? '—' : <><Icon name={ok ? 'check' : 'close'} size={14} strokeWidth={2.6} /> <span className="ui-sr-only">{ok ? t.right : t.wrong}: </span><bdi>{optText(q.options[v], lang)}</bdi></>}
                    </dd>
                  </div>
                )
              })}
            </dl>
            <p className="lq-note">{t.answer}: <bdi>{optText(q.options[q.correct], lang)}</bdi>{q.src && <> · <bdi>{q.src}</bdi></>}</p>
          </li>
        ))}
      </ol>
      <button type="button" className="ui-btn ui-btn--secondary" onClick={onExit}>{t.all}</button>
    </section>
  )
}
