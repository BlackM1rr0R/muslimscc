// ═══════════════════════════════════════════════════════
// Admin → TikTok → "Əl ilə paylaş" (server/tiktok.js → /api/admin/tiktok/manual, docs/TIKTOK.md)
//
// TikTok istehsal tətbiqini rədd etdi (2026-12-21) — videoları sahib özü paylaşır. Burada TikTok qoşulması, açar və API
// LAZIM DEYİL: günün artıq hazır olan 3 videosu (önizləmə), endirmə, telefonda "Paylaş" (fayl birbaşa TikTok tətbiqinə),
// mətni kopyalamaq, tiktok.com/upload keçidi və hər video üçün "Paylaşdım" işarəsi.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { apiFetch } from '../../api/http'
import Icon from '../Icon'
import { AdminEmpty, AdminAlert, SectionTitle } from './AdminUi'

const T = {
  az: {
    title: 'Əl ilə paylaş', lead: 'Videonu endirin, mətni kopyalayın və TikTok-da paylaşın. TikTok qoşulması lazım deyil.',
    loading: 'Videolar yüklənir...', loadErr: 'Videoları yükləmək olmadı.', retry: 'Yenidən cəhd et',
    open: 'TikTok-un yükləmə səhifəsini aç', kinds: { hadith: 'Hədis', dua: 'Dua', name: 'Allahın adı', ayah: 'Quran ayələri (tilavətlə)', film: 'Ayə filmi' },
    missing: 'Bu video hələ hazır deyil. Videolar hər gün səhər, Bakı vaxtı ilə təxminən 06:30-da hazırlanır.',
    download: 'Videonu endir', share: 'Paylaş', preparing: 'Video hazırlanır...', shareAgain: 'Hazırdır — bir də basın', shareErr: 'Paylaşmaq alınmadı — videonu endirib TikTok-da seçin.',
    caption: 'Mətn', copy: 'Mətni kopyala', copied: 'Kopyalandı', copyErr: 'Kopyalamaq alınmadı — mətni əl ilə seçin.', noCaption: 'Mətni hazırlamaq olmadı — bir az sonra səhifəni yeniləyin.',
    posted: 'Paylaşdım', saveErr: 'İşarə yadda saxlanmadı.', viaApi: 'Bu video artıq TikTok-a göndərilib.', done: 'Bu günün videolarının hamısı paylaşılıb.',
  },
  en: {
    title: 'Post by hand', lead: 'Download the video, copy the caption and post it on TikTok. No TikTok connection is needed.',
    loading: 'Loading the videos...', loadErr: 'Could not load the videos.', retry: 'Try again',
    open: 'Open the TikTok upload page', kinds: { hadith: 'Hadith', dua: 'Dua', name: 'Name of Allah', ayah: 'Quran verses (with recitation)', film: 'Ayah film' },
    missing: 'This video is not ready yet. The videos are prepared every morning at about 06:30 Baku time.',
    download: 'Download video', share: 'Share', preparing: 'Preparing the video...', shareAgain: 'Ready — tap again', shareErr: 'Sharing did not work — download the video and choose it in TikTok.',
    caption: 'Caption', copy: 'Copy caption', copied: 'Copied', copyErr: 'Could not copy — select the text by hand.', noCaption: 'The caption could not be prepared — refresh the page a little later.',
    posted: 'Posted', saveErr: 'The tick was not saved.', viaApi: 'This video has already been sent to TikTok.', done: 'All of today’s videos are posted.',
  },
  ru: {
    title: 'Опубликовать вручную', lead: 'Скачайте видео, скопируйте текст и опубликуйте в TikTok. Подключение TikTok не нужно.',
    loading: 'Загружаем видео...', loadErr: 'Не удалось загрузить видео.', retry: 'Повторить',
    open: 'Открыть страницу загрузки TikTok', kinds: { hadith: 'Хадис', dua: 'Дуа', name: 'Имя Аллаха', ayah: 'Аяты Корана (с чтением)', film: 'Аят-фильм' },
    missing: 'Это видео ещё не готово. Видео готовятся каждое утро примерно в 06:30 по бакинскому времени.',
    download: 'Скачать видео', share: 'Поделиться', preparing: 'Готовим видео...', shareAgain: 'Готово — нажмите ещё раз', shareErr: 'Не удалось поделиться — скачайте видео и выберите его в TikTok.',
    caption: 'Текст', copy: 'Скопировать текст', copied: 'Скопировано', copyErr: 'Не удалось скопировать — выделите текст вручную.', noCaption: 'Не удалось подготовить текст — обновите страницу чуть позже.',
    posted: 'Опубликовано', saveErr: 'Отметка не сохранилась.', viaApi: 'Это видео уже отправлено в TikTok.', done: 'Все сегодняшние видео опубликованы.',
  },
  ar: {
    title: 'النشر يدويًا', lead: 'نزّل الفيديو وانسخ النص ثم انشره على تيك توك. لا حاجة إلى ربط تيك توك.',
    loading: 'جارٍ تحميل الفيديوهات...', loadErr: 'تعذّر تحميل الفيديوهات.', retry: 'حاول مرة أخرى',
    open: 'افتح صفحة الرفع في تيك توك', kinds: { hadith: 'حديث', dua: 'دعاء', name: 'اسم من أسماء الله', ayah: 'آيات من القرآن (مع التلاوة)', film: 'فيلم آية' },
    missing: 'هذا الفيديو غير جاهز بعد. تُجهَّز الفيديوهات كل صباح نحو الساعة 06:30 بتوقيت باكو.',
    download: 'تنزيل الفيديو', share: 'مشاركة', preparing: 'جارٍ تجهيز الفيديو...', shareAgain: 'جاهز — اضغط مرة أخرى', shareErr: 'تعذّرت المشاركة — نزّل الفيديو ثم اختره في تيك توك.',
    caption: 'النص', copy: 'نسخ النص', copied: 'تم النسخ', copyErr: 'تعذّر النسخ — حدّد النص يدويًا.', noCaption: 'تعذّر تجهيز النص — حدّث الصفحة بعد قليل.',
    posted: 'نُشر', saveErr: 'لم تُحفظ العلامة.', viaApi: 'أُرسل هذا الفيديو إلى تيك توك من قبل.', done: 'نُشرت كل فيديوهات اليوم.',
  },
  tr: {
    title: 'Elle paylaş', lead: 'Videoyu indirin, metni kopyalayın ve TikTok’ta paylaşın. TikTok bağlantısı gerekmez.',
    loading: 'Videolar yükleniyor...', loadErr: 'Videolar yüklenemedi.', retry: 'Tekrar dene',
    open: 'TikTok yükleme sayfasını aç', kinds: { hadith: 'Hadis', dua: 'Dua', name: 'Allah’ın ismi', ayah: 'Kur’an ayetleri (tilavetli)', film: 'Ayet filmi' },
    missing: 'Bu video henüz hazır değil. Videolar her sabah Bakü saatiyle yaklaşık 06:30’da hazırlanır.',
    download: 'Videoyu indir', share: 'Paylaş', preparing: 'Video hazırlanıyor...', shareAgain: 'Hazır — bir daha dokunun', shareErr: 'Paylaşılamadı — videoyu indirip TikTok’ta seçin.',
    caption: 'Metin', copy: 'Metni kopyala', copied: 'Kopyalandı', copyErr: 'Kopyalanamadı — metni elle seçin.', noCaption: 'Metin hazırlanamadı — biraz sonra sayfayı yenileyin.',
    posted: 'Paylaştım', saveErr: 'İşaret kaydedilmedi.', viaApi: 'Bu video TikTok’a zaten gönderildi.', done: 'Bugünün tüm videoları paylaşıldı.',
  },
}
const UPLOAD_URL = 'https://www.tiktok.com/upload'
const videoUrl = (file) => `/api/admin/tiktok/manual/video/${encodeURIComponent(file)}`

/** Telefon / planşet + brauzer video faylını paylaşa bilir (Web Share Level 2). */
function canShareVideo() {
  try {
    return window.matchMedia('(pointer: coarse)').matches && typeof navigator.canShare === 'function'
      && navigator.canShare({ files: [new File(['x'], 'video.mp4', { type: 'video/mp4' })] })
  } catch { return false }
}

export default function TikTokManual() {
  const { lang } = useLang()
  const t = pickUi(T, lang, 'en')
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [shareable, setShareable] = useState(false)
  const load = useCallback(() => {
    setFailed(false)
    return apiFetch('/api/admin/tiktok/manual', { admin: true }).then(setData).catch(() => setFailed(true))
  }, [])
  useEffect(() => { load(); setShareable(canShareVideo()) }, [load])
  const setPosted = (slot, posted) => setData((d) => ({ ...d, items: d.items.map((x) => (x.slot === slot ? { ...x, posted } : x)) }))
  const ready = data ? data.items.filter((x) => x.file) : []
  const done = data && ready.length === data.items.length && ready.every((x) => x.posted || x.viaApi)

  return (
    <section className="admin-section" aria-label={t.title} data-testid="tt-manual">
      <SectionTitle icon="share">{t.title} {data && <span className="rt-note" dir="ltr">({data.day})</span>}</SectionTitle>
      <p className="admin-section-lead">{t.lead}</p>
      <div className="ig-row">
        <a className="ui-btn ui-btn--secondary tt-tap" href={UPLOAD_URL} target="_blank" rel="noopener noreferrer" data-testid="tt-manual-open">
          <Icon name="external" size={18} /> {t.open}
        </a>
      </div>
      {failed && (
        <>
          <AdminAlert>{t.loadErr}</AdminAlert>
          <button type="button" className="ui-btn ui-btn--ghost tt-tap" onClick={load}>{t.retry}</button>
        </>
      )}
      {!data && !failed && <AdminEmpty icon="tiktok" busy>{t.loading}</AdminEmpty>}
      {done && <p className="rt-note" role="status" data-testid="tt-manual-done">{t.done}</p>}
      {data && (
        <div className="tt-ap-items tt-manual-items">
          {data.items.map((it) => <Item key={it.slot} t={t} it={it} day={data.day} shareable={shareable} onPosted={setPosted} />)}
        </div>
      )}
    </section>
  )
}

function Item({ t, it, day, shareable, onPosted }) {
  const [copy, setCopy] = useState(null)            // 'ok' | 'bad'
  const [share, setShare] = useState('idle')        // idle | loading | ready | bad
  const [saveErr, setSaveErr] = useState(false)
  const fileRef = useRef(null)
  const name = t.kinds[it.kind] || it.kind

  const copyText = () => {
    const fail = () => setCopy('bad')
    try { navigator.clipboard.writeText(it.caption).then(() => setCopy('ok'), fail) } catch { fail() }
  }
  // Fayl yüklənənə qədər brauzer "istifadəçi toxunuşu" vaxtını bitirə bilər (NotAllowedError) — onda fayl saxlanır və
  // düymə "Hazırdır — bir də basın" olur: ikinci toxunuşda paylaşma dərhal açılır.
  const onShare = async () => {
    try {
      if (!fileRef.current) {
        setShare('loading')
        const r = await fetch(videoUrl(it.file), { credentials: 'include', cache: 'no-store' })
        if (!r.ok) throw new Error('fetch')
        fileRef.current = new File([await r.blob()], `muslimscc-${it.file}`, { type: 'video/mp4' })
      }
      await navigator.share({ files: [fileRef.current] })
      setShare('ready')
    } catch (e) {
      if (e && e.name === 'AbortError') setShare('ready')                                     // sahib pəncərəni bağladı
      else setShare(e && e.name === 'NotAllowedError' && fileRef.current ? 'again' : 'bad')
    }
  }
  const tick = (posted) => {
    setSaveErr(false)
    onPosted(it.slot, posted)
    apiFetch('/api/admin/tiktok/manual', { method: 'POST', admin: true, body: { day, slot: it.slot, posted } })
      .catch(() => { onPosted(it.slot, !posted); setSaveErr(true) })
  }

  return (
    <article className="tt-ap-item" data-testid={`tt-manual-${it.slot}`}>
      <h3 className="ig-caption-title">{name}{it.ref ? ` · ${it.ref}` : ''}</h3>
      {!it.file && <p className="admin-section-lead">{t.missing}</p>}
      {it.file && (
        <>
          <video className="tt-ap-video" controls preload="metadata" playsInline src={videoUrl(it.file)} aria-label={name} />
          {it.viaApi && <p className="rt-note">{t.viaApi}</p>}
          <div className="tt-manual-acts">
            <a className="ui-btn ui-btn--primary tt-tap" href={`${videoUrl(it.file)}?dl=1`} download={`muslimscc-${it.file}`} data-testid={`tt-manual-dl-${it.slot}`}>
              <Icon name="download" size={18} /> {t.download}
            </a>
            {shareable && (
              <button type="button" className="ui-btn ui-btn--secondary tt-tap" onClick={onShare} disabled={share === 'loading'} aria-live="polite" data-testid={`tt-manual-share-${it.slot}`}>
                <Icon name="share" size={18} /> {share === 'loading' ? t.preparing : share === 'again' ? t.shareAgain : t.share}
              </button>
            )}
          </div>
          {share === 'bad' && <AdminAlert>{t.shareErr}</AdminAlert>}
          {it.caption ? (
            <>
              <h4 className="ig-caption-title">{t.caption}</h4>
              <pre className="ig-caption tt-manual-cap" dir="auto" tabIndex={0} aria-label={t.caption} data-testid={`tt-manual-cap-${it.slot}`}>{it.caption}</pre>
              <button type="button" className="ui-btn ui-btn--secondary tt-tap" onClick={copyText} data-testid={`tt-manual-copy-${it.slot}`}>
                <Icon name={copy === 'ok' ? 'check' : 'copy'} size={18} /> <span aria-live="polite">{copy === 'ok' ? t.copied : t.copy}</span>
              </button>
              {copy === 'bad' && <AdminAlert>{t.copyErr}</AdminAlert>}
            </>
          ) : <p className="admin-section-lead">{t.noCaption}</p>}
          <label className="tt-manual-tick">
            <input type="checkbox" checked={it.posted} onChange={(e) => tick(e.target.checked)} data-testid={`tt-manual-posted-${it.slot}`} />
            <span>{t.posted}</span>
          </label>
          {saveErr && <AdminAlert>{t.saveErr}</AdminAlert>}
        </>
      )}
    </article>
  )
}
