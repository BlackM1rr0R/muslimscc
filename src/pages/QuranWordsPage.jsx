// ═══════════════════════════════════════════════════════
// /quran-words — Quranın ən çox işlənən 500 sözü: gündə 5 yeni söz + aralıqlı təkrar
// Say və sıra: data/quranFreqWords.js (generator, korpus). Məna: Quran.com söz-söz tərcüməsi (WordCard) — saytda yazılmır.
// İrəliləyiş (utils/quranWordsSrs.js) yalnız mount-dan sonra oxunur: prerender = ilk klient renderi.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import Icon from '../components/Icon'
import HeroOrnament from '../components/HeroOrnament'
import { ProgressBar } from '../components/viz'
import WordCard from '../components/quranwords/WordCard'
import { QWT } from '../components/quranwords/quranWordsText'
import { todayKey } from '../utils/hadithSrs'
import { answerWord, queueOf, readWords, wordById, wordStats, WORDS, writeWords } from '../utils/quranWordsSrs'
import '../styles/QuranWords.css'

const PAGE = 50

export default function QuranWordsPage() {
  const { lang, siteLang = lang } = useLang()
  const t = pickUi(QWT, lang, 'en')
  const [st, setSt] = useState(null)          // null — hələ oxunmayıb (prerender və ilk render)
  const [today, setToday] = useState('')
  const [turn, setTurn] = useState(0)         // hər cavabdan sonra kart yenidən qurulur (tək söz təkrar gələndə də)
  const [queue, setQueue] = useState(null)    // null — seans başlamayıb; [{ id, fresh }]
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState(null)      // siyahıda açılmış söz
  useEffect(() => { setSt(readWords()); setToday(todayKey()) }, [])

  const begin = () => {
    const d = todayKey(), s = readWords()   // başqa vərəqdə / sinxronda dəyişə bilər
    setToday(d); setSt(s); setQueue(queueOf(s, d))
  }
  const save = (next) => { setSt(next); writeWords(next) }
  // Yeni söz əvvəl mənası ilə görünür, sonra eyni seansda gizli təkrar olunur
  const onGot = () => { setTurn((n) => n + 1); setQueue(([q, ...rest]) => [...rest, { id: q.id, fresh: false }]) }
  const onAnswer = (ok) => {
    const [q, ...rest] = queue
    setTurn((n) => n + 1)
    save(answerWord(st, q.id, ok, today))
    setQueue(ok ? rest : [...rest, { id: q.id, fresh: false }])
  }

  const plan = st ? queueOf(st, today) : []
  const fresh = plan.filter((q) => q.fresh).length
  const stats = st ? wordStats(st, today) : null

  return (
    <div className="qw-page">
      <header className="ui-page-hero">
        <HeroOrnament />
        <div className="ui-container">
          <span className="ui-eyebrow">{t.eyebrow}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="qw-today-h">
        <div className="ui-container ui-container--narrow">
          <div className="ui-card qw-card" data-testid="qw-today">
            <h2 id="qw-today-h" className="ui-title ui-title--sm">{t.today}</h2>
            {queue?.length ? (
              <Session key={turn} q={queue[0]} left={queue.length} t={t} lang={lang} siteLang={siteLang} onGot={onGot} onAnswer={onAnswer} />
            ) : !st ? <p className="qw-note">{t.gap}</p> : plan.length > 0 ? (
              <>
                <p className="qw-plan ui-num" data-testid="qw-plan">{t.plan(fresh, plan.length - fresh)}</p>
                <div><button type="button" className="ui-btn ui-btn--primary" onClick={begin} data-testid="qw-start"><Icon name="play" className="ui-btn__icon" /> {stats.started ? t.cont : t.start}</button></div>
                <p className="qw-note">{t.gap}</p>
              </>
            ) : (
              <div role="status" data-testid="qw-done">
                <p className="qw-plan">{stats.started === WORDS.length ? t.allDone : t.done}</p>
                {stats.next && <p className="qw-note">{t.next(stats.next.split('-').reverse().join('.'))}</p>}
              </div>
            )}
            {stats?.started > 0 && (
              <div className="qw-stats">
                <p className="ui-num">{t.stats(stats.started)}</p>
                <ProgressBar value={stats.started} max={WORDS.length} label={t.stats(stats.started)} />
                <p className="qw-note">{t.share(stats.pct)}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="qw-list-h">
        <div className="ui-container ui-container--narrow">
          <h2 id="qw-list-h" className="ui-title ui-title--sm">{t.list}</h2>
          <p className="qw-note">{t.listLead}</p>
          <ol className="qw-list">
            {WORDS.slice(0, shown).map((w) => (
              <li key={w.id} className="qw-list__li">
                <button type="button" className="qw-row" aria-expanded={open === w.id} onClick={() => setOpen(open === w.id ? null : w.id)}>
                  <span className="qw-row__n ui-num">{w.rank}</span>
                  <span className="qw-row__ar ui-arabic" lang="ar" dir="rtl">{w.ar}</span>
                  <span className="qw-row__m">{t[w.tag]} · {t.times(w.n)}</span>
                  <Icon name="chevron" size={16} className="qw-row__c" />
                </button>
                {open === w.id && <WordCard word={w} t={t} lang={lang} siteLang={siteLang} />}
              </li>
            ))}
          </ol>
          {shown < WORDS.length && <button type="button" className="ui-btn ui-btn--secondary qw-more" onClick={() => setShown((n) => n + PAGE)}>{t.more}</button>}
          <p className="qw-note">{t.rule}</p>
          <p className="qw-note">{t.source}</p>
        </div>
      </section>
    </div>
  )
}

function Session({ q, left, t, lang, siteLang, onGot, onAnswer }) {
  const w = wordById(q.id)
  const [reveal, setReveal] = useState(q.fresh)
  const h = useRef(null)
  useEffect(() => { h.current?.focus({ preventScroll: true }) }, [])
  return (
    <div className="qw-session" data-testid="qw-session">
      <p className="qw-note ui-num">{q.fresh ? t.fresh : t.review} · {t.left(left)}</p>
      <h3 className="qw-word ui-arabic" lang="ar" dir="rtl" ref={h} tabIndex={-1}>{w.ar}</h3>
      <p className="qw-note">{t[w.tag]} · {t.times(w.n)}</p>
      {reveal ? <WordCard word={w} t={t} lang={lang} siteLang={siteLang} /> : <p>{t.recall}</p>}
      <div className="qw-actions">
        {q.fresh ? <button type="button" className="ui-btn ui-btn--primary" onClick={onGot}>{t.got}</button>
          : !reveal ? <button type="button" className="ui-btn ui-btn--primary" onClick={() => setReveal(true)}><Icon name="eye" className="ui-btn__icon" /> {t.show}</button>
            : (
              <>
                <button type="button" className="ui-btn ui-btn--secondary" onClick={() => onAnswer(false)}><Icon name="refresh" className="ui-btn__icon" /> {t.again}</button>
                <button type="button" className="ui-btn ui-btn--primary" onClick={() => onAnswer(true)}><Icon name="check" className="ui-btn__icon" /> {t.know}</button>
              </>
            )}
      </div>
    </div>
  )
}
