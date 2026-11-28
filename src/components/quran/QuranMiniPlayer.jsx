// ═══════════════════════════════════════════════════════
// QuranMiniPlayer — Quran oxuyucusundan çıxanda da davam edən qiraətin üzən "həbi"
// (QuranAudioHost tənbəl yükləyir; vəziyyət utils/quranAudioStore-dan gəlir).
//
// • Surənin adı + cari ayə, surə üzrə irəliləyiş halqası, oynat/dayandır, bağla (dinləmə bitir).
//   Həbin mətn hissəsi həqiqi linkdir: /quran/<surə>?a=<ayə> — oxuyucuya cari ayədə qayıdır.
// • Yeri: ekranın altında, iPhone boşluğunun və aşağı zolaqların (quraşdırma, bildiriş, elan —
//   promptCoordinator → --bottom-clear) ÜSTÜNDƏ; onları örtmür. Geniş ekranda üzən dok sağ
//   küncdədir, həb mərkəzdədir.
// • Hərəkəti azalt: halqa canlı dolmur — ayə dəyişəndə sabit dəyər; giriş animasiyası yoxdur.
// • Ərəbcə (RTL): sıra güzgülənir, halqa saat əqrəbinin əksinə dolur.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { useLang } from '../../contexts/LangContext'
import { pathFor } from '../../seo/routes'
import { pickUi } from '../../utils/uiText'
import { useReduced } from '../../motion/reduced'
import { haptic } from '../../hooks/useHaptic'
import { isPlainClick } from '../PageLink'
import { surahProgress } from '../../utils/quranAudioStore'
import '../../styles/QuranMiniPlayer.css'

const T = {
  az: {
    region: 'Quran dinləmə', play: 'Davam et', pause: 'Dayandır', close: 'Dinləməni bitir', loading: 'Yüklənir…',
    verse: (n, total) => `Ayə ${n} / ${total}`,
    open: (name, n) => `${name}, ayə ${n} — Quran oxuyucusunda aç`,
    error: 'Səs yüklənmədi. Davam et düyməsi ilə yenidən cəhd edin.',
    errShort: 'Səs yüklənmədi',
  },
  en: {
    region: 'Quran listening', play: 'Resume', pause: 'Pause', close: 'Stop listening', loading: 'Loading…',
    verse: (n, total) => `Verse ${n} of ${total}`,
    open: (name, n) => `${name}, verse ${n} — open in the Quran reader`,
    error: 'The audio could not be loaded. Press Resume to try again.',
    errShort: 'Audio not loaded',
  },
  ru: {
    region: 'Слушание Корана', play: 'Продолжить', pause: 'Пауза', close: 'Остановить прослушивание', loading: 'Загрузка…',
    verse: (n, total) => `Аят ${n} из ${total}`,
    open: (name, n) => `${name}, аят ${n} — открыть в читалке Корана`,
    error: 'Не удалось загрузить аудио. Нажмите «Продолжить», чтобы повторить.',
    errShort: 'Аудио не загрузилось',
  },
  tr: {
    region: 'Kur’an dinleme', play: 'Devam et', pause: 'Duraklat', close: 'Dinlemeyi bitir', loading: 'Yükleniyor…',
    verse: (n, total) => `Ayet ${n} / ${total}`,
    open: (name, n) => `${name}, ${n}. ayet — Kur’an okuyucusunda aç`,
    error: 'Ses yüklenemedi. Tekrar denemek için Devam et’e basın.',
    errShort: 'Ses yüklenemedi',
  },
  ar: {
    region: 'الاستماع إلى القرآن', play: 'استئناف', pause: 'إيقاف مؤقت', close: 'إنهاء الاستماع', loading: 'جارٍ التحميل…',
    verse: (n, total) => `الآية ${n} من ${total}`,
    open: (name, n) => `${name}، الآية ${n} — افتح في قارئ القرآن`,
    error: 'تعذّر تحميل الصوت. اضغط «استئناف» للمحاولة مرة أخرى.',
    errShort: 'تعذّر تحميل الصوت',
  },
}

// Halqa: r = 20 (44 px düymənin içində); çevrə uzunluğu
const R = 20
const C = 2 * Math.PI * R

function PlayGlyph() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.6v12.8c0 .8.9 1.3 1.6.9l10-6.4c.6-.4.6-1.3 0-1.7l-10-6.4C8.9 4.3 8 4.8 8 5.6z" fill="currentColor" /></svg>
}
function PauseGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
    </svg>
  )
}

export default function QuranMiniPlayer({ player }) {
  const { lang, siteLang } = useLang()
  const t = pickUi(T, lang, 'en')
  const navigate = useNavigate()
  const reduced = useReduced('decor')
  const ringRef = useRef(null)
  const { surah, current, status, total, surahName } = player
  const busy = status === 'playing' || status === 'loading'
  const href = `${pathFor('quran', siteLang || lang, surah)}?a=${current}`

  // Halqa: oxuyarkən yarım saniyədə bir yenilənir (CSS keçidi hamarlayır); hərəkət azaldılıbsa — yalnız ayə dəyişəndə
  const frac = player.frac
  useEffect(() => {
    const el = ringRef.current
    if (!el) return undefined
    const paint = (f) => { el.style.strokeDashoffset = String(C * (1 - surahProgress(current, total, f))) }
    paint(reduced ? 0 : frac())
    if (reduced || status !== 'playing') return undefined
    const id = setInterval(() => paint(frac()), 500)
    return () => clearInterval(id)
  }, [current, total, status, reduced, frac])

  const onToggle = () => {
    haptic()
    if (busy) player.pause()
    else if (status === 'error') player.retry()
    else player.resume()
  }
  const onClose = () => {
    haptic()
    player.stop()
    // Həb yox olur — fokus səhifənin əsas hissəsinə keçsin (<body>-yə düşməsin)
    try { document.getElementById('qm-main')?.focus({ preventScroll: true }) } catch { /* */ }
  }
  const onOpen = (e) => {
    if (!isPlainClick(e)) return
    e.preventDefault()
    haptic()
    navigate(href)
  }

  const sub = status === 'error' ? t.errShort : status === 'loading' ? t.loading : t.verse(current, total)
  return (
    <section className={`qmini${reduced ? ' is-still' : ''}${status === 'error' ? ' is-error' : ''}`} aria-label={t.region} data-testid="quran-miniplayer">
      <button type="button" className="qmini__play" onClick={onToggle} aria-label={busy ? t.pause : t.play}
        title={busy ? t.pause : t.play}>
        <svg className="qmini__ring" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <circle className="qmini__track" cx="24" cy="24" r={R} />
          <circle className="qmini__prog" ref={ringRef} cx="24" cy="24" r={R}
            strokeDasharray={C.toFixed(2)} strokeDashoffset={C.toFixed(2)} />
        </svg>
        <span className="qmini__glyph">{busy ? <PauseGlyph /> : <PlayGlyph />}</span>
        {status === 'loading' && <span className="qmini__spin" aria-hidden="true" />}
      </button>
      <a className="qmini__link" href={href} onClick={onOpen} aria-label={t.open(surahName, current)}>
        <span className="qmini__title" lang={lang === 'ar' ? 'ar' : undefined}>{surahName}</span>
        <span className="qmini__sub ui-num">{sub}</span>
      </a>
      <button type="button" className="qmini__close" onClick={onClose} aria-label={t.close} title={t.close}>
        <Icon name="close" size={18} />
      </button>
      <span className="ui-sr-only" role="status" aria-live="polite">{status === 'error' ? t.error : ''}</span>
    </section>
  )
}
