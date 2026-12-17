// ═══════════════════════════════════════════════════════
// "Surənin sonu" — oxuyucuda surənin altında (variant="inline") və dinləmə oxuyucudan kənarda
// bitəndə mini-pleyerin yerində (variant="float", components/quran/QuranAudioHost) sakit kart.
//
// Hərəkətlər — hamısı MÖVCUD məlumata bağlıdır, yeni dini mətn yoxdur:
//   • Növbəti surə — oxuyucuda açılır.
//   • Oxunmuş kimi qeyd et — Ömürlük Quran mozaikası (utils/quranLife → recordAyahs + flushLife):
//     surənin bütün ayələri; mozaika xətm sayğacını da özü aparır. Hamısı artıq oxunubsa — "Oxunub".
//   • Virdimə əlavə et — utils/wird: Mülk (67) və Səcdə (32) üçün virdin öz "yatmazdan əvvəl" elementi,
//     digər surələr üçün gündəlik Quran oxunuşu (səhifə). Artıq virddədirsə — virdə link.
//   • Xatırlatma qur — bildiriş ayarları paneli ("open-notifications", App.jsx → DockHost).
// Yaddaş yalnız mount-dan sonra oxunur (prerender ilə ilk render eyni: kart sakit, vəziyyətsiz).
// tests/e2e/retention-b.spec.js
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'
import { pathFor } from '../../seo/routes'
import { isPlainClick } from '../PageLink'
import { readLife, recordAyahs, flushLife, hasBit, LIFE_EVENT, LIFE_KEY } from '../../utils/quranLife'
import { SURAH_START, AYAH_COUNTS } from '../../utils/quranMap'
import { readWird, saveWird, addItem, WIRD_TYPES, WIRD_EVENT, WIRD_KEY, MAX_ITEMS } from '../../utils/wird'
import { WIRD_TXT } from '../my/wirdText'
import '../../styles/SurahFinishCard.css'

const T = {
  az: {
    end: 'Surənin sonuna çatdınız', listened: 'Dinləmə bitdi', next: (n) => `Növbəti: ${n}`, last: 'Bu, Quranın son surəsidir.',
    mark: 'Oxunmuş kimi qeyd et', marked: 'Oxunub', markedMsg: 'Surə Quran mozaikanızda oxunmuş kimi qeyd edildi.',
    wird: 'Virdimə əlavə et', inWird: 'Virdimdədir', wirdAdded: (x) => `Virdinizə əlavə edildi: ${x}`,
    wirdFull: 'Virddə yer qalmayıb — 12 elementdən birini silin.', remind: 'Xatırlatma qur', close: 'Bağla',
  },
  en: {
    end: 'You reached the end of the surah', listened: 'Listening finished', next: (n) => `Next: ${n}`, last: 'This is the last surah of the Quran.',
    mark: 'Mark as read', marked: 'Read', markedMsg: 'The surah is marked as read in your Quran mosaic.',
    wird: 'Add to my wird', inWird: 'In my wird', wirdAdded: (x) => `Added to your wird: ${x}`,
    wirdFull: 'Your wird is full — remove one of the 12 items first.', remind: 'Set a reminder', close: 'Close',
  },
  ru: {
    end: 'Вы дошли до конца суры', listened: 'Прослушивание завершено', next: (n) => `Далее: ${n}`, last: 'Это последняя сура Корана.',
    mark: 'Отметить как прочитанную', marked: 'Прочитана', markedMsg: 'Сура отмечена как прочитанная в вашей мозаике Корана.',
    wird: 'Добавить в мой вирд', inWird: 'В моём вирде', wirdAdded: (x) => `Добавлено в ваш вирд: ${x}`,
    wirdFull: 'Вирд заполнен — сначала удалите один из 12 пунктов.', remind: 'Настроить напоминание', close: 'Закрыть',
  },
  tr: {
    end: 'Surenin sonuna geldiniz', listened: 'Dinleme bitti', next: (n) => `Sonraki: ${n}`, last: 'Bu, Kur’an’ın son suresidir.',
    mark: 'Okundu olarak işaretle', marked: 'Okundu', markedMsg: 'Sure, Kur’an mozaiğinizde okundu olarak işaretlendi.',
    wird: 'Virdime ekle', inWird: 'Virdimde', wirdAdded: (x) => `Virdinize eklendi: ${x}`,
    wirdFull: 'Virdiniz dolu — önce 12 öğeden birini silin.', remind: 'Hatırlatıcı kur', close: 'Kapat',
  },
  ar: {
    end: 'وصلتَ إلى نهاية السورة', listened: 'انتهى الاستماع', next: (n) => `التالية: ${n}`, last: 'هذه آخر سورة في القرآن.',
    mark: 'تعليم كمقروءة', marked: 'مقروءة', markedMsg: 'عُلِّمت السورة كمقروءة في فسيفساء القرآن الخاصة بك.',
    wird: 'أضِف إلى وِردي', inWird: 'في وِردي', wirdAdded: (x) => `أُضيف إلى وِردك: ${x}`,
    wirdFull: 'وِردك ممتلئ — احذف أحد العناصر الاثني عشر أولًا.', remind: 'اضبط تذكيرًا', close: 'إغلاق',
  },
}

/** Surə üçün virdin elementi: Mülk / Səcdə — öz növü, qalanları — gündəlik Quran (səhifə) */
export const wirdTypeFor = (surah) => (surah === 67 ? 'mulk' : surah === 32 ? 'sajdah' : 'quran')

/** Surənin bütün ayələri mozaikada "nə vaxtsa oxunub"mu */
export function surahFullyRead(life, surah) {
  const start = SURAH_START[surah - 1], n = AYAH_COUNTS[surah - 1]
  if (start == null || !n) return false
  for (let i = start; i < start + n; i++) if (!hasBit(life.e, i)) return false
  return true
}

function wirdLabel(item, w) {
  const name = item.t === 'quran' ? w.tq(item.n) : (w[`t${item.t}`] || item.t)
  const at = item.at === 'sleep' ? w.sleep : item.at === 'sunrise' ? w.sunriseAfter : w.after(w.p[item.at] || item.at)
  return `${name} · ${at}`
}

export default function SurahFinishCard({ surah, lang, siteLang = lang, title = '', nextTitle = '', onNext, variant = 'inline', onClose, onNavigate, cardRef }) {
  const t = pickUi(T, lang, 'en')
  const w = pickUi(WIRD_TXT, lang, 'en')
  const navigate = useNavigate()
  const float = variant === 'float'
  // null — hələ oxunmayıb (prerender / ilk render)
  const [read, setRead] = useState(null)
  const [inWird, setInWird] = useState(null)
  const [msg, setMsg] = useState('')
  // Düymə nişana / linkə çevriləndə fokus itməsin: kartın özünə və ya "Virdimdədir" linkinə keçir
  const rootRef = useRef(null)
  const wirdLinkRef = useRef(null)
  const [refocus, setRefocus] = useState(null)
  const setRoot = useCallback((el) => {
    rootRef.current = el
    if (typeof cardRef === 'function') cardRef(el)
    else if (cardRef) cardRef.current = el
  }, [cardRef])
  useEffect(() => {
    if (!refocus) return
    const el = refocus === 'wird' ? wirdLinkRef.current : rootRef.current
    try { el?.focus({ preventScroll: true }) } catch { /* */ }
    setRefocus(null)
  }, [refocus])

  const type = wirdTypeFor(surah)
  useEffect(() => {
    const sync = () => {
      setRead(surahFullyRead(readLife(), surah))
      setInWird(readWird().items.some((x) => x.t === type))
    }
    sync()
    const onStorage = (e) => { if (!e.key || e.key === LIFE_KEY || e.key === WIRD_KEY) sync() }
    window.addEventListener(LIFE_EVENT, sync)
    window.addEventListener(WIRD_EVENT, sync)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(LIFE_EVENT, sync)
      window.removeEventListener(WIRD_EVENT, sync)
      window.removeEventListener('storage', onStorage)
    }
  }, [surah, type])
  // Başqa surəyə keçəndə köhnə bildiriş qalmasın
  useEffect(() => { setMsg('') }, [surah])

  const markRead = useCallback(() => {
    const start = SURAH_START[surah - 1], n = AYAH_COUNTS[surah - 1]
    if (start == null || !n) return
    recordAyahs(Array.from({ length: n }, (_, i) => start + i))
    flushLife()
    setRead(true)
    setMsg(t.markedMsg)
    setRefocus('root')
  }, [surah, t])

  const addWird = useCallback(() => {
    const cur = readWird()
    if (cur.items.some((x) => x.t === type)) { setInWird(true); return }
    if (cur.items.length >= MAX_ITEMS) { setMsg(t.wirdFull); return }
    const next = saveWird(addItem(cur, { t: type, at: WIRD_TYPES[type].at }))
    const added = next.items.find((x) => x.t === type)
    setInWird(Boolean(added))
    if (added) { setMsg(t.wirdAdded(wirdLabel(added, w))); setRefocus('wird') }
  }, [type, t, w])

  const remind = () => { window.dispatchEvent(new CustomEvent('open-notifications')) }

  const nextHref = surah < 114 ? pathFor('quran', siteLang, surah + 1) : null
  const go = (href, fn) => (e) => {
    if (!isPlainClick(e)) return
    if (fn) { fn(e); return }
    e.preventDefault()
    navigate(href)
    if (!href.includes('#')) window.scrollTo(0, 0)
    onNavigate?.()
  }
  const wirdHref = `${pathFor('dailytracker', siteLang)}#wird`

  const Heading = float ? 'p' : 'h2'
  return (
    <section ref={setRoot} className={`sfin ${float ? 'sfin--float' : 'ui-card'}`} data-testid={float ? 'surah-finish-float' : 'surah-finish'}
      aria-label={float ? `${t.listened} — ${title}` : undefined} aria-labelledby={float ? undefined : 'sfin-ttl'} tabIndex={-1}>
      <div className="sfin__head">
        <span className="ui-icon-tile ui-icon-tile--sm ui-icon-tile--accent sfin__ic" aria-hidden="true"><Icon name={float ? 'volume' : 'quran'} /></span>
        <div className="sfin__hb">
          {title && <span className="sfin__ey">{float ? `${t.listened} · ${title}` : title}</span>}
          <Heading className="sfin__t" id={float ? undefined : 'sfin-ttl'}>{t.end}</Heading>
        </div>
        {float && onClose && (
          <button type="button" className="sfin__close" onClick={onClose} aria-label={t.close} title={t.close}>
            <Icon name="close" size={18} />
          </button>
        )}
      </div>

      {nextHref ? (
        <a className="ui-btn ui-btn--primary sfin__next" href={nextHref} onClick={go(nextHref, onNext)} data-testid="surah-finish-next">
          <span>{t.next(nextTitle || String(surah + 1))}</span>
          <Icon name="arrow" size={16} className="ui-btn__icon ui-btn__icon--end ui-flip-rtl" />
        </a>
      ) : <p className="sfin__last">{t.last}</p>}

      <div className="sfin__acts">
        {read ? (
          <span className="sfin__done" data-testid="surah-finish-read"><Icon name="check" size={16} /> {t.marked}</span>
        ) : (
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={markRead} disabled={read === null} data-testid="surah-finish-mark">
            <Icon name="check" size={16} className="ui-btn__icon" /> {t.mark}
          </button>
        )}
        {inWird ? (
          <a ref={wirdLinkRef} className="ui-btn ui-btn--ghost ui-btn--sm" href={wirdHref} onClick={go(wirdHref)} data-testid="surah-finish-inwird">
            <Icon name="dhikr" size={16} className="ui-btn__icon" /> {t.inWird}
          </a>
        ) : (
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={addWird} disabled={inWird === null} data-testid="surah-finish-wird">
            <Icon name="plus" size={16} className="ui-btn__icon" /> {t.wird}
          </button>
        )}
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={remind} aria-haspopup="dialog" data-testid="surah-finish-remind">
          <Icon name="bell" size={16} className="ui-btn__icon" /> {t.remind}
        </button>
      </div>
      <p className="sfin__msg" role="status" aria-live="polite">{msg}</p>
    </section>
  )
}
