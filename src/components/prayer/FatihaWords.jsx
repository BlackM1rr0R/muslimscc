// ═══════════════════════════════════════════════════════
// Sözbəsöz Fatihə — namaz bələdçisinin Fatihə blokunda hər söz düymədir
//
//   <FatihaWords lang="az" />   (PrayerGuidePage → ZikrBlock, tənbəl chunk)
//
// • Ərəb mətni — ZIKR.fatiha.ar (bələdçinin göstərdiyi eyni mətn, «۝» ayə
//   ayırıcıdır). Sözün sırası Quran.com-un söz nömrəsi ilə eynidir
//   (utils/ayahWords — Quran oxuyucusunun söz menyusu ilə eyni mənbə).
// • Toxunanda: sözün mənası (Quran.com söz-söz tərcüməsi: en, tr; digər dillərdə
//   ingiliscə — qeyd göstərilir), transliterasiyası və səsi (Mişari əl-Əfasinin
//   ayə faylından sözün vaxt aralığı — WordMenu ListenPanel ilə eyni yol).
// • Panel dialoq deyil — mətnin altında açılan bölmədir; fokus sözdə qalır.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import { ZIKR } from '../../data/prayerGuide'
import { fetchWordAudio, fetchWordInfo, wordLang, wordSegment } from '../../utils/ayahWords'
import { memoTokens } from '../../utils/prayerMemo'
import { pickUi } from '../../utils/uiText'

const TXT = {
  az: {
    hint: 'Sözə toxunun — mənası, oxunuşu və səsi', region: 'Seçilmiş söz', word: (a, p) => `${a}-ci ayə, ${p}-ci söz`,
    loading: 'Yüklənir…', playing: 'Səslənir…', err: 'Məlumat yüklənmədi', audioErr: 'Sözün səsi yüklənmədi', tapPlay: 'Səs üçün «Dinlə» düyməsinə basın',
    listen: 'Dinlə', close: 'Bağla', retry: 'Yenidən',
    fallback: 'Söz-söz tərcümə hələ azərbaycanca yoxdur — ingiliscə göstərilir.',
    src: 'Söz-söz tərcümə: Quran.com · Qari: Mişari əl-Əfasi',
  },
  en: {
    hint: 'Tap a word — its meaning, reading and sound', region: 'Selected word', word: (a, p) => `Verse ${a}, word ${p}`,
    loading: 'Loading…', playing: 'Playing…', err: 'Could not load the word', audioErr: 'The word audio did not load', tapPlay: 'Press “Listen” to hear it',
    listen: 'Listen', close: 'Close', retry: 'Retry',
    fallback: '',
    src: 'Word-by-word translation: Quran.com · Reciter: Mishary Alafasy',
  },
  ru: {
    hint: 'Коснитесь слова — его значение, чтение и звучание', region: 'Выбранное слово', word: (a, p) => `Аят ${a}, слово ${p}`,
    loading: 'Загрузка…', playing: 'Звучит…', err: 'Не удалось загрузить слово', audioErr: 'Звук слова не загрузился', tapPlay: 'Нажмите «Слушать»',
    listen: 'Слушать', close: 'Закрыть', retry: 'Повторить',
    fallback: 'Пословного перевода на русский пока нет — показан английский.',
    // lang-ok[Quran]: saytın adı (Quran.com)
    src: 'Пословный перевод: Quran.com · Чтец: Мишари аль-Афаси',
  },
  ar: {
    hint: 'المس كلمة — معناها ونطقها وصوتها', region: 'الكلمة المختارة', word: (a, p) => `الآية ${a}، الكلمة ${p}`,
    loading: 'جارٍ التحميل…', playing: 'يُتلى…', err: 'تعذّر تحميل الكلمة', audioErr: 'تعذّر تحميل صوت الكلمة', tapPlay: 'اضغط «استمع»',
    listen: 'استمع', close: 'إغلاق', retry: 'أعد المحاولة',
    fallback: 'الترجمة كلمة بكلمة معروضة بالإنجليزية.',
    // lang-ok[Quran]: saytın adı (Quran.com)
    src: 'الترجمة كلمة بكلمة: Quran.com · القارئ: مشاري العفاسي',
  },
  tr: {
    hint: 'Bir kelimeye dokunun — anlamı, okunuşu ve sesi', region: 'Seçilen kelime', word: (a, p) => `${a}. ayet, ${p}. kelime`,
    loading: 'Yükleniyor…', playing: 'Okunuyor…', err: 'Kelime yüklenemedi', audioErr: 'Kelimenin sesi yüklenemedi', tapPlay: 'Ses için «Dinle» düğmesine basın',
    listen: 'Dinle', close: 'Kapat', retry: 'Tekrar',
    fallback: '',
    // lang-ok[Quran]: saytın adı (Quran.com)
    src: 'Kelime kelime meal: Quran.com · Kâri: Mişari el-Afasi',
  },
}

/** ZIKR.fatiha.ar → [[{ text, pos }]] — 7 ayə, hər birində sözlər (Quran.com söz nömrəsi) */
export function fatihaWords(ar = ZIKR.fatiha.ar) {
  return String(ar).split('۝').map(s => s.trim()).filter(Boolean)
    .map(ayah => memoTokens(ayah).filter(x => x.word).map((x, i) => ({ text: x.text, pos: i + 1 })))
}

export default function FatihaWords({ lang = 'az' }) {
  const t = pickUi(TXT, lang, 'en')
  const ayahs = useMemo(() => fatihaWords(), [])
  const wl = wordLang(lang)
  const [sel, setSel] = useState(null)          // { a, pos, text }
  const [info, setInfo] = useState({ key: '', words: null, err: false })
  const [st, setSt] = useState('idle')          // idle | loading | playing | done | blocked | err
  const [attempt, setAttempt] = useState(0)
  const audioRef = useRef(null)
  const rafRef = useRef(0)
  const runRef = useRef(0)

  const k = sel ? `1:${sel.a}` : ''
  // Sözün mənası və transliterasiyası (ayə üzrə bir sorğu, keşlənir)
  useEffect(() => {
    if (!k) return undefined
    let alive = true
    fetchWordInfo(k, wl)
      .then(words => { if (alive) setInfo({ key: `${k}|${wl}`, words, err: false }) })
      .catch(() => { if (alive) setInfo({ key: `${k}|${wl}`, words: null, err: true }) })
    return () => { alive = false }
  }, [k, wl, attempt])

  const stopAudio = useCallback(() => {
    runRef.current++
    cancelAnimationFrame(rafRef.current)
    try { audioRef.current?.pause() } catch { /* yox */ }
  }, [])

  const play = useCallback(async (a, pos) => {
    const run = ++runRef.current
    cancelAnimationFrame(rafRef.current)
    setSt('loading')
    let data
    try { data = await fetchWordAudio(`1:${a}`) } catch { data = null }
    if (run !== runRef.current) return
    const seg = data && wordSegment(data, pos)
    if (!seg) { setSt('err'); return }
    let el = audioRef.current
    if (!el || el.dataset.src !== data.url) {
      try { el?.pause() } catch { /* yox */ }
      el = new Audio(data.url)
      el.preload = 'auto'
      el.dataset.src = data.url
      audioRef.current = el
    }
    try {
      if (el.readyState < 1) await new Promise((res, rej) => { el.addEventListener('loadedmetadata', res, { once: true }); el.addEventListener('error', rej, { once: true }); el.load() })
      if (run !== runRef.current) return
      el.currentTime = seg.from / 1000
      await el.play()
    } catch (e) {
      if (run !== runRef.current) return
      setSt(e?.name === 'NotAllowedError' ? 'blocked' : 'err')
      return
    }
    setSt('playing')
    const end = seg.to / 1000
    const tick = () => {
      if (run !== runRef.current) return
      if (el.paused || el.currentTime >= end) { el.pause(); setSt('done'); return }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  useEffect(() => stopAudio, [stopAudio])

  const pick = (a, w) => {
    if (sel && sel.a === a && sel.pos === w.pos) { play(a, w.pos); return }
    setSel({ a, pos: w.pos, text: w.text })
    play(a, w.pos)
  }
  const close = () => { stopAudio(); setSel(null); setSt('idle') }

  const ready = info.key === `${k}|${wl}`
  const w = ready && info.words ? info.words.find(x => x.p === sel?.pos) : null
  const status = st === 'loading' ? t.loading : st === 'playing' ? t.playing : st === 'err' ? t.audioErr : st === 'blocked' ? t.tapPlay : ''

  return (
    <div className="pg-fw" data-testid="fatiha-words">
      <p className="pg-zikr-ar ui-arabic pg-fw-text" lang="ar" dir="rtl">
        {ayahs.map((words, ai) => (
          <span key={ai} className="pg-fw-ayah">
            {words.map(x => {
              const on = !!sel && sel.a === ai + 1 && sel.pos === x.pos
              return (
                <span key={x.pos}>
                  <button type="button" className={`pg-fw-w ${on ? 'is-on' : ''}`} aria-pressed={on}
                    data-key={`1:${ai + 1}:${x.pos}`}
                    onClick={() => pick(ai + 1, x)}>{x.text}</button>{' '}
                </span>
              )
            })}
            {ai < ayahs.length - 1 && <span className="pg-fw-sep" aria-hidden="true">۝ </span>}
          </span>
        ))}
      </p>
      <p className="pg-fw-hint"><Icon name="touch" size={14} /> <span>{t.hint}</span></p>
      {sel && (
        <div id="pg-fw-panel" className="pg-fw-panel" role="region" aria-label={t.region} data-testid="fatiha-word-panel">
          <div className="pg-fw-head">
            <span className="pg-fw-ar ui-arabic" lang="ar" dir="rtl">{sel.text}</span>
            <span className="pg-fw-pos ui-num">{t.word(sel.a, sel.pos)}</span>
            <button type="button" className="pg-fw-close" onClick={close} aria-label={t.close}><Icon name="close" size={16} /></button>
          </div>
          {!ready && !info.err && <p className="pg-fw-muted">{t.loading}</p>}
          {ready && info.err && (
            <p className="pg-fw-muted">{t.err} <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setAttempt(x => x + 1)}>{t.retry}</button></p>
          )}
          {ready && !info.err && (
            <>
              {w?.tl && <p className="pg-fw-tl" dir="ltr" lang="ar-Latn">{w.tl}</p>}
              <p className="pg-fw-tr" lang={wl} data-testid="fatiha-word-meaning">{w?.tr || '—'}</p>
              {wl !== lang && t.fallback && <p className="pg-fw-note"><Icon name="info" size={14} /> <span>{t.fallback}</span></p>}
            </>
          )}
          <div className="pg-fw-row">
            <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => play(sel.a, sel.pos)} disabled={st === 'loading'} aria-pressed={st === 'playing'}>
              <Icon name="volume" size={16} className="ui-btn__icon" /> {t.listen}
            </button>
            <span className="pg-fw-status" role="status">{status}</span>
          </div>
          <p className="pg-fw-src">{t.src}</p>
        </div>
      )}
    </div>
  )
}
