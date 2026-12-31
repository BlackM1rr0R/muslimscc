// ═══════════════════════════════════════════════════════
// Admin → Instagram: iki əlavə bölmə
//   WhatsAppText — GET /api/admin/instagram/whatsapp?lang= — günün hazır mətni (ayə / hədis / dua və ya ad), köçürmək üçün.
//                  Heç yerə göndərilmir: mətni admin özü WhatsApp-a yapışdırır.
//   MirrorStatus — GET /api/admin/social-mirror — Telegram kanalı, Facebook səhifəsi, Threads (docs/SOCIAL-MIRROR.md).
// Token və hesab açarları heç vaxt brauzerə gəlmir.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { apiFetch } from '../../api/http'
import { AdminAlert, SectionTitle } from './AdminUi'

const LANGS = [['az', 'Azərbaycanca'], ['en', 'English'], ['ru', 'Русский'], ['tr', 'Türkçe'], ['ar', 'العربية']]
const NET_NAMES = { telegram: 'Telegram', facebook: 'Facebook', threads: 'Threads' }

const T = {
  az: {
    wa: 'WhatsApp üçün mətn', waLead: 'Günün hazır mətni. Köçürüb WhatsApp-a özünüz yapışdırın — sayt heç nə göndərmir.', lang: 'Mətnin dili', copy: 'Köçür', copied: 'Köçürüldü', copyErr: 'Köçürmək olmadı — mətni seçib özünüz köçürün.',
    loading: 'Yüklənir...', err: 'Mətni yükləmək olmadı.', kinds: { ayah: 'Ayə', hadith: 'Hədis', dua: 'Dua', name: 'Allahın adı' },
    mirror: 'Digər kanallar', mirrorLead: 'Instagram-a gedən hər post (kart, video, bir neçə şəkilli post) açıq olan kanallara da bir dəfə gedir. Story-lər getmir.', off: 'sönülüdür', on: 'açıqdır', bad: 'açarın formatı yararsızdır', paused: 'icazə xətası — bir saatdan sonra yenidən yoxlanacaq',
    noSource: 'Instagram-da avtomatik paylaşım sönülüdür — bu kanallara heç nə getmir.', st: { queued: 'Növbədə', waiting: 'Hazırlanır', claimed: 'Gedir', sending: 'Gedir', published: 'Dərc olunub', retry: 'Təkrar gözləyir', failed: 'Alınmadı', unknown: 'Nəticə bilinmir — kanala baxın' },
  },
  en: {
    wa: 'Text for WhatsApp', waLead: 'Today’s ready text. Copy it and paste it into WhatsApp yourself — the site sends nothing.', lang: 'Text language', copy: 'Copy', copied: 'Copied', copyErr: 'Could not copy — select the text and copy it yourself.',
    loading: 'Loading...', err: 'Could not load the text.', kinds: { ayah: 'Verse', hadith: 'Hadith', dua: 'Dua', name: 'Name of Allah' },
    mirror: 'Other channels', mirrorLead: 'Every Instagram post (card, video, carousel) also goes once to the channels that are on. Stories do not.', off: 'off', on: 'on', bad: 'the key format is not valid', paused: 'permission error — will be checked again in an hour',
    noSource: 'The Instagram autoposter is off, so nothing goes to these channels.', st: { queued: 'Queued', waiting: 'Being prepared', claimed: 'In progress', sending: 'In progress', published: 'Published', retry: 'Waiting to retry', failed: 'Failed', unknown: 'Result unknown — check the channel' },
  },
  ru: {
    wa: 'Текст для WhatsApp', waLead: 'Готовый текст на сегодня. Скопируйте и вставьте его в WhatsApp сами — сайт ничего не отправляет.', lang: 'Язык текста', copy: 'Копировать', copied: 'Скопировано', copyErr: 'Не удалось скопировать — выделите текст и скопируйте сами.',
    loading: 'Загрузка...', err: 'Не удалось загрузить текст.', kinds: { ayah: 'Аят', hadith: 'Хадис', dua: 'Дуа', name: 'Имя Аллаха' },
    mirror: 'Другие каналы', mirrorLead: 'Каждая публикация Instagram (карточка, видео, карусель) один раз уходит и во включённые каналы. Сторис не отправляются.', off: 'выключен', on: 'включён', bad: 'неверный формат ключа', paused: 'ошибка доступа — повторная проверка через час',
    noSource: 'Автопостинг Instagram выключен — в эти каналы ничего не уходит.', st: { queued: 'В очереди', waiting: 'Готовится', claimed: 'Выполняется', sending: 'Выполняется', published: 'Опубликовано', retry: 'Ждёт повтора', failed: 'Не удалось', unknown: 'Результат неизвестен — проверьте канал' },
  },
  tr: {
    wa: 'WhatsApp için metin', waLead: 'Günün hazır metni. Kopyalayıp WhatsApp’a kendiniz yapıştırın — site hiçbir şey göndermez.', lang: 'Metnin dili', copy: 'Kopyala', copied: 'Kopyalandı', copyErr: 'Kopyalanamadı — metni seçip kendiniz kopyalayın.',
    loading: 'Yükleniyor...', err: 'Metin yüklenemedi.', kinds: { ayah: 'Ayet', hadith: 'Hadis', dua: 'Dua', name: 'Allah’ın ismi' },
    mirror: 'Diğer kanallar', mirrorLead: 'Instagram’daki her gönderi (kart, video, karusel) açık olan kanallara da bir kez gider. Hikâyeler gitmez.', off: 'kapalı', on: 'açık', bad: 'anahtarın biçimi geçersiz', paused: 'izin hatası — bir saat sonra yeniden denenecek',
    noSource: 'Instagram otomatik paylaşımı kapalı — bu kanallara hiçbir şey gitmiyor.', st: { queued: 'Sırada', waiting: 'Hazırlanıyor', claimed: 'Sürüyor', sending: 'Sürüyor', published: 'Paylaşıldı', retry: 'Yeniden deneme bekliyor', failed: 'Olmadı', unknown: 'Sonuç bilinmiyor — kanala bakın' },
  },
  ar: {
    wa: 'نص لواتساب', waLead: 'نص اليوم الجاهز. انسخه والصقه في واتساب بنفسك — الموقع لا يرسل شيئًا.', lang: 'لغة النص', copy: 'نسخ', copied: 'تم النسخ', copyErr: 'تعذّر النسخ — حدّد النص وانسخه بنفسك.',
    loading: 'جارٍ التحميل...', err: 'تعذّر تحميل النص.', kinds: { ayah: 'آية', hadith: 'حديث', dua: 'دعاء', name: 'اسم من أسماء الله' },
    mirror: 'قنوات أخرى', mirrorLead: 'كل منشور في إنستغرام (بطاقة أو فيديو أو منشور دوّار) يُنشر مرة واحدة في القنوات المفعّلة أيضًا. القصص لا تُرسل.', off: 'متوقفة', on: 'مفعّلة', bad: 'صيغة المفتاح غير صالحة', paused: 'خطأ في الصلاحيات — ستُعاد المحاولة بعد ساعة',
    noSource: 'النشر التلقائي في إنستغرام متوقف — لا يُرسل شيء إلى هذه القنوات.', st: { queued: 'في الانتظار', waiting: 'قيد التجهيز', claimed: 'قيد التنفيذ', sending: 'قيد التنفيذ', published: 'نُشر', retry: 'بانتظار إعادة المحاولة', failed: 'تعذّر', unknown: 'النتيجة غير معروفة — تحقق من القناة' },
  },
}

export function WhatsAppText() {
  const { lang } = useLang()
  const l = pickUi(T, lang, 'en')
  const [textLang, setTextLang] = useState(LANGS.some(([c]) => c === lang) ? lang : 'en')
  const [state, setState] = useState({ lang: null, items: null })      // items: null — yüklənir, false — alınmadı
  const [pick, setPick] = useState(0)
  const [copy, setCopy] = useState('')
  const box = useRef(null)
  useEffect(() => {
    let live = true
    apiFetch(`/api/admin/instagram/whatsapp?lang=${textLang}`, { admin: true })
      .then((d) => { if (live) setState({ lang: textLang, items: Array.isArray(d && d.items) && d.items.length ? d.items : false }) })
      .catch(() => { if (live) setState({ lang: textLang, items: false }) })
    return () => { live = false }
  }, [textLang])
  const items = state.lang === textLang ? state.items : null
  const it = items ? items[pick] || items[0] : null
  const onCopy = () => {
    const fail = () => { setCopy('err'); if (box.current) box.current.select() }
    try { navigator.clipboard.writeText(it.text).then(() => setCopy('ok'), fail) } catch { fail() }
  }
  return (
    <section className="admin-section" aria-label={l.wa} data-testid="wa-text">
      <SectionTitle icon="copy">{l.wa}</SectionTitle>
      <p className="admin-section-lead">{l.waLead}</p>
      <div className="ig-row">
        <label className="ig-field" htmlFor="wa-lang">
          <span>{l.lang}</span>
          <select id="wa-lang" className="ui-input" value={textLang} onChange={(e) => { setTextLang(e.target.value); setCopy('') }}>
            {LANGS.map(([c, name]) => <option key={c} value={c}>{name}</option>)}
          </select>
        </label>
        {items && items.map((x, i) => (
          <button key={x.item} type="button" className={`ui-btn${x === it ? ' ui-btn--primary' : ''}`} aria-pressed={x === it} onClick={() => { setPick(i); setCopy('') }}>{l.kinds[x.kind] || x.kind}</button>
        ))}
      </div>
      {items === null && <p className="rt-note" role="status">{l.loading}</p>}
      {items === false && <AdminAlert>{l.err}</AdminAlert>}
      {it && (
        <>
          <textarea ref={box} className="ui-input wa-text" readOnly dir="auto" lang={textLang} rows={10} value={it.text} aria-label={l.wa} data-testid="wa-text-box" />
          <p><button type="button" className="ui-btn ui-btn--primary" onClick={onCopy} data-testid="wa-copy">{l.copy}</button></p>
          <p className="rt-note" role="status">{copy === 'ok' ? l.copied : copy === 'err' ? l.copyErr : ''}</p>
        </>
      )}
    </section>
  )
}

export function MirrorStatus() {
  const { lang } = useLang()
  const l = pickUi(T, lang, 'en')
  const [data, setData] = useState(null)
  useEffect(() => {
    let live = true
    apiFetch('/api/admin/social-mirror', { admin: true }).then((d) => { if (live) setData(d) }).catch(() => {})
    return () => { live = false }
  }, [])
  if (!data || !Array.isArray(data.networks)) return null
  const any = data.networks.some((n) => n.enabled)
  const posts = Array.isArray(data.posts) ? data.posts : []
  const stateOf = (n) => (n.paused ? l.paused : n.enabled ? l.on : n.reason === 'bad_format' ? l.bad : l.off)
  return (
    <section className="admin-section" aria-label={l.mirror} data-testid="social-mirror">
      <SectionTitle icon="send" tone={any ? undefined : 'neutral'}>{l.mirror}</SectionTitle>
      <p className="admin-section-lead">{l.mirrorLead}</p>
      {any && !data.source && <AdminAlert>{l.noSource}</AdminAlert>}
      <dl className="ig-facts">
        {data.networks.map((n) => <div key={n.id}><dt>{NET_NAMES[n.id] || n.id}</dt><dd>{stateOf(n)}</dd></div>)}
      </dl>
      {posts.length > 0 && (
        <div className="ig-table-wrap">
          <table className="ig-table">
            <tbody>
              {posts.map((p) => (
                <tr key={`${p.network}-${p.day}-${p.item}`}>
                  <td>{p.day}</td>
                  <td>{NET_NAMES[p.network] || p.network}</td>
                  <td><span className="rt-note">{p.item}</span></td>
                  <td>{l.st[p.status] || p.status}{p.error && p.status !== 'published' ? <span className="rt-note"> · {p.error}</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
