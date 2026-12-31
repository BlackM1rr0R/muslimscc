// ═══════════════════════════════════════════════════════
// Admin paneli → Təhlükəsizlik → Fəaliyyət jurnalı (server/adminSecurity.js: admin_audit ∪ role_audit)
// Kim nəyi nə vaxt dəyişdi: ən yenisi yuxarıda; icraçı, növ, dövr süzgəcləri, mətn axtarışı, səhifələmə.
// Görünürlük serverdədir: superadmin — hamı; admin — özü + redaktorlar. Xülasədə sirr / məktub mətni yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useMemo, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import Icon from '../Icon'
import { AdminHeader, AdminEmpty, AdminAlert } from './AdminUi'
import { AUTH_TEXT } from '../account/authText'
import { getAuditLog } from '../../api/adminSecurity'
import '../../styles/AdminSecurity.css'
import { dateFormatter } from '../../utils/localeFormat'

const LABELS = {
  az: {
    title: 'Fəaliyyət jurnalı', subAll: 'Bütün panel istifadəçilərinin dəyişiklikləri — kim, nə, nə vaxt', subOwn: 'Sizin və redaktorların dəyişiklikləri — kim, nə, nə vaxt',
    search: 'Axtar: hərəkət, hədəf, e-poçt, başlıq', find: 'Axtar', actor: 'İcraçı', everyone: 'Hamısı', category: 'Növ', allKinds: 'Bütün növlər',
    period: 'Dövr', allTime: 'Bütün dövr', d1: 'Son 24 saat', d7: 'Son 7 gün', d30: 'Son 30 gün', d180: 'Son 180 gün', custom: 'Tarix aralığı',
    from: 'Başlanğıc', to: 'Son', total: 'Cəmi', none: 'Bu süzgəclərə uyğun qeyd yoxdur', loading: 'Yüklənir...', failed: 'Jurnalı yükləmək alınmadı. Yenidən cəhd edin.',
    retry: 'Yenidən', prev: 'Əvvəlki', next: 'Növbəti', page: 'Səhifə', script: 'Server skripti (CLI)', deleted: 'silinmiş hesab', target: 'Hədəf',
    keep: 'Qeydlər 180 gün saxlanır. Şifrə, kod, məktub mətni və şəxsi mesajlar yazılmır.', reset: 'Süzgəcləri sıfırla',
  },
  en: {
    title: 'Activity log', subAll: 'Changes by every panel user — who, what, when', subOwn: 'Changes by you and the editors — who, what, when',
    search: 'Search: action, target, email, title', find: 'Search', actor: 'Actor', everyone: 'Everyone', category: 'Type', allKinds: 'All types',
    period: 'Period', allTime: 'All time', d1: 'Last 24 hours', d7: 'Last 7 days', d30: 'Last 30 days', d180: 'Last 180 days', custom: 'Date range',
    from: 'From', to: 'To', total: 'Total', none: 'No entries match these filters', loading: 'Loading...', failed: 'Couldn’t load the log. Please try again.',
    retry: 'Retry', prev: 'Previous', next: 'Next', page: 'Page', script: 'Server script (CLI)', deleted: 'deleted account', target: 'Target',
    keep: 'Entries are kept for 180 days. Passwords, codes, email bodies and personal messages are never recorded.', reset: 'Reset filters',
  },
  ru: {
    title: 'Журнал действий', subAll: 'Изменения всех пользователей панели — кто, что, когда', subOwn: 'Изменения ваши и редакторов — кто, что, когда',
    search: 'Поиск: действие, цель, эл. почта, заголовок', find: 'Найти', actor: 'Исполнитель', everyone: 'Все', category: 'Тип', allKinds: 'Все типы',
    period: 'Период', allTime: 'За всё время', d1: 'За 24 часа', d7: 'За 7 дней', d30: 'За 30 дней', d180: 'За 180 дней', custom: 'Диапазон дат',
    from: 'С', to: 'По', total: 'Всего', none: 'Нет записей по этим фильтрам', loading: 'Загрузка...', failed: 'Не удалось загрузить журнал. Попробуйте ещё раз.',
    retry: 'Повторить', prev: 'Назад', next: 'Далее', page: 'Страница', script: 'Серверный скрипт (командная строка)', deleted: 'удалённый аккаунт', target: 'Цель',
    keep: 'Записи хранятся 180 дней. Пароли, коды, тексты писем и личные сообщения не записываются.', reset: 'Сбросить фильтры',
  },
  ar: {
    title: 'سجل النشاط', subAll: 'تغييرات جميع مستخدمي اللوحة — من، ماذا، متى', subOwn: 'تغييراتك وتغييرات المحررين — من، ماذا، متى',
    search: 'بحث: الإجراء، الهدف، البريد، العنوان', find: 'بحث', actor: 'المنفّذ', everyone: 'الجميع', category: 'النوع', allKinds: 'كل الأنواع',
    period: 'الفترة', allTime: 'كل الفترات', d1: 'آخر 24 ساعة', d7: 'آخر 7 أيام', d30: 'آخر 30 يومًا', d180: 'آخر 180 يومًا', custom: 'نطاق تاريخ',
    from: 'من', to: 'إلى', total: 'المجموع', none: 'لا توجد سجلات تطابق هذه المرشحات', loading: 'جارٍ التحميل...', failed: 'تعذّر تحميل السجل. حاول مرة أخرى.',
    retry: 'إعادة', prev: 'السابق', next: 'التالي', page: 'الصفحة', script: 'نص برمجي على الخادم (سطر الأوامر)', deleted: 'حساب محذوف', target: 'الهدف',
    keep: 'تُحفظ السجلات 180 يومًا. لا تُسجَّل كلمات المرور ولا الرموز ولا نصوص الرسائل ولا الرسائل الشخصية.', reset: 'إعادة ضبط المرشحات',
  },
  tr: {
    title: 'Etkinlik günlüğü', subAll: 'Tüm panel kullanıcılarının değişiklikleri — kim, ne, ne zaman', subOwn: 'Sizin ve editörlerin değişiklikleri — kim, ne, ne zaman',
    search: 'Ara: işlem, hedef, e-posta, başlık', find: 'Ara', actor: 'Yapan', everyone: 'Herkes', category: 'Tür', allKinds: 'Tüm türler',
    period: 'Dönem', allTime: 'Tüm zamanlar', d1: 'Son 24 saat', d7: 'Son 7 gün', d30: 'Son 30 gün', d180: 'Son 180 gün', custom: 'Tarih aralığı',
    from: 'Başlangıç', to: 'Bitiş', total: 'Toplam', none: 'Bu filtrelere uyan kayıt yok', loading: 'Yükleniyor...', failed: 'Günlük yüklenemedi. Lütfen tekrar deneyin.',
    retry: 'Tekrar', prev: 'Önceki', next: 'Sonraki', page: 'Sayfa', script: 'Sunucu betiği (CLI)', deleted: 'silinmiş hesap', target: 'Hedef',
    keep: 'Kayıtlar 180 gün saklanır. Şifreler, kodlar, e-posta metinleri ve kişisel mesajlar asla kaydedilmez.', reset: 'Filtreleri sıfırla',
  },
}

const CATEGORY = {
  az: { users: 'İstifadəçilər və rollar', content: 'Məzmun', settings: 'Parametrlər', mail: 'E-poçt', moderation: 'Nəzarət', i18n: 'Tərcümə təklifləri', social: 'Instagram / TikTok', push: 'Anlıq bildirişlər', security: 'Təhlükəsizlik', other: 'Digər' },
  en: { users: 'Users and roles', content: 'Content', settings: 'Settings', mail: 'Email', moderation: 'Moderation', i18n: 'Translation suggestions', social: 'Instagram / TikTok', push: 'Push notifications', security: 'Security', other: 'Other' },
  ru: { users: 'Пользователи и роли', content: 'Контент', settings: 'Настройки', mail: 'Почта', moderation: 'Модерация', i18n: 'Предложения перевода', social: 'Instagram / TikTok', push: 'Пуш-уведомления', security: 'Безопасность', other: 'Другое' },
  ar: { users: 'المستخدمون والأدوار', content: 'المحتوى', settings: 'الإعدادات', mail: 'البريد', moderation: 'الإشراف', i18n: 'اقتراحات الترجمة', social: 'Instagram / TikTok', push: 'الإشعارات الفورية', security: 'الأمان', other: 'أخرى' },
  tr: { users: 'Kullanıcılar ve roller', content: 'İçerik', settings: 'Ayarlar', mail: 'E-posta', moderation: 'Moderasyon', i18n: 'Çeviri önerileri', social: 'Instagram / TikTok', push: 'Anlık bildirimler', security: 'Güvenlik', other: 'Diğer' },
}

// Hərəkətlərin adları (server/adminSecurity.js RULES + role_audit); naməlum — kod kimi göstərilir
const ACTIONS = {
  az: {
    'content.create': 'Məzmun əlavə etdi', 'content.update': 'Məzmunu dəyişdi', 'content.delete': 'Məzmunu sildi', 'content.batch': 'Toplu yüklədi (ilkin məlumat / bərpa)',
    'settings.update': 'Parametri dəyişdi', 'mail.test': 'Sınaq məktubu göndərdi', 'mail.campaign': 'Məktub göndərişi başlatdı', 'mail.cancel': 'Göndərişi dayandırdı',
    'i18n.decide': 'Tərcümə təklifinə qərar verdi', 'i18n.applied': 'Təklifləri tətbiq edilmiş saydı', 'i18n.rejectLang': 'Dilin gözləyən təkliflərini rədd etdi',
    'social.instagram.publish': 'Instagram-da dərc etdi', 'social.tiktok.publish': 'TikTok-a göndərdi', 'social.tiktok.post': 'TikTok paylaşımı', 'social.tiktok.disconnect': 'TikTok-u ayırdı',
    'social.tiktok.manual': 'TikTok videosunu «paylaşdım» kimi işarələdi', 'social.youtube.upload': 'YouTube-a yüklədi', 'social.youtube.auto': 'YouTube avtomatik yükləməsini dəyişdi', 'social.youtube.disconnect': 'YouTube-u ayırdı', 'social.pinterest.publish': 'Pinterest-də paylaşdı', 'social.pinterest.disconnect': 'Pinterest-i ayırdı',
    'push.send': 'Anlıq bildiriş göndərdi', 'feedback.update': 'Səhv bildirişini yenilədi', 'feedback.delete': 'Səhv bildirişini sildi',
    'moderation.bannedAdd': 'Qadağan söz əlavə etdi', 'moderation.bannedRemove': 'Qadağan sözü sildi', 'moderation.duaWall': 'Dua divarında qərar', 'moderation.profile': 'Profil şikayətinə qərar',
    'moderation.janaza': 'Cənazə elanına qərar', 'moderation.prayerRoom': 'Namaz otağına qərar', 'moderation.mosqueSuggestion': 'Məscid təklifinə qərar', 'moderation.volunteer': 'Könüllü elanını sildi', 'moderation.mosque': 'Məscidi sildi', 'moderation.mosqueAnnouncement': 'Məscid elanını sildi',
    'security.unblock': 'Bloku açdı', 'security.revokeSession': 'Sessiyanı bağladı', 'security.revokeOtherSessions': 'Digər sessiyalardan çıxdı',
    'users.role': 'Rolu dəyişdi', 'users.disable': 'Hesabı blokladı', 'users.enable': 'Hesabın blokunu açdı',
  },
  en: {
    'content.create': 'Added content', 'content.update': 'Changed content', 'content.delete': 'Deleted content', 'content.batch': 'Bulk upload (seed / restore)',
    'settings.update': 'Changed a setting', 'mail.test': 'Sent a test email', 'mail.campaign': 'Started an email campaign', 'mail.cancel': 'Stopped a campaign',
    'i18n.decide': 'Decided on a translation suggestion', 'i18n.applied': 'Marked suggestions as applied', 'i18n.rejectLang': 'Rejected a language’s pending suggestions',
    'social.instagram.publish': 'Published on Instagram', 'social.tiktok.publish': 'Sent to TikTok', 'social.tiktok.post': 'TikTok post', 'social.tiktok.disconnect': 'Disconnected TikTok',
    'social.tiktok.manual': 'Marked a TikTok video as posted', 'social.youtube.upload': 'Uploaded to YouTube', 'social.youtube.auto': 'Changed automatic YouTube upload', 'social.youtube.disconnect': 'Disconnected YouTube', 'social.pinterest.publish': 'Shared on Pinterest', 'social.pinterest.disconnect': 'Disconnected Pinterest',
    'push.send': 'Sent a push notification', 'feedback.update': 'Updated a bug report', 'feedback.delete': 'Deleted a bug report',
    'moderation.bannedAdd': 'Added a banned word', 'moderation.bannedRemove': 'Removed a banned word', 'moderation.duaWall': 'Dua wall decision', 'moderation.profile': 'Profile report decision',
    'moderation.janaza': 'Janaza notice decision', 'moderation.prayerRoom': 'Prayer room decision', 'moderation.mosqueSuggestion': 'Mosque suggestion decision', 'moderation.volunteer': 'Deleted a volunteer post', 'moderation.mosque': 'Deleted a mosque', 'moderation.mosqueAnnouncement': 'Deleted a mosque announcement',
    'security.unblock': 'Lifted a block', 'security.revokeSession': 'Signed out a session', 'security.revokeOtherSessions': 'Signed out other sessions',
    'users.role': 'Changed a role', 'users.disable': 'Blocked an account', 'users.enable': 'Unblocked an account',
  },
  ru: {
    'content.create': 'Добавил контент', 'content.update': 'Изменил контент', 'content.delete': 'Удалил контент', 'content.batch': 'Массовая загрузка (исходные данные / восстановление)',
    'settings.update': 'Изменил настройку', 'mail.test': 'Отправил тестовое письмо', 'mail.campaign': 'Запустил рассылку', 'mail.cancel': 'Остановил рассылку',
    'i18n.decide': 'Решение по предложению перевода', 'i18n.applied': 'Отметил предложения применёнными', 'i18n.rejectLang': 'Отклонил ожидающие предложения языка',
    'social.instagram.publish': 'Опубликовал в Instagram', 'social.tiktok.publish': 'Отправил в TikTok', 'social.tiktok.post': 'Публикация TikTok', 'social.tiktok.disconnect': 'Отключил TikTok',
    'social.tiktok.manual': 'Отметил видео TikTok как опубликованное', 'social.youtube.upload': 'Загрузил на YouTube', 'social.youtube.auto': 'Изменил автоматическую загрузку на YouTube', 'social.youtube.disconnect': 'Отключил YouTube', 'social.pinterest.publish': 'Опубликовал в Pinterest', 'social.pinterest.disconnect': 'Отключил Pinterest',
    'push.send': 'Отправил пуш-уведомление', 'feedback.update': 'Обновил сообщение об ошибке', 'feedback.delete': 'Удалил сообщение об ошибке',
    'moderation.bannedAdd': 'Добавил запрещённое слово', 'moderation.bannedRemove': 'Удалил запрещённое слово', 'moderation.duaWall': 'Решение по стене дуа', 'moderation.profile': 'Решение по жалобе на профиль',
    'moderation.janaza': 'Решение по объявлению о джаназе', 'moderation.prayerRoom': 'Решение по молельной комнате', 'moderation.mosqueSuggestion': 'Решение по предложенной мечети', 'moderation.volunteer': 'Удалил объявление волонтёра', 'moderation.mosque': 'Удалил мечеть', 'moderation.mosqueAnnouncement': 'Удалил объявление мечети',
    'security.unblock': 'Снял блокировку', 'security.revokeSession': 'Завершил сеанс', 'security.revokeOtherSessions': 'Завершил другие сеансы',
    'users.role': 'Изменил роль', 'users.disable': 'Заблокировал аккаунт', 'users.enable': 'Разблокировал аккаунт',
  },
  ar: {
    'content.create': 'أضاف محتوى', 'content.update': 'عدّل محتوى', 'content.delete': 'حذف محتوى', 'content.batch': 'رفع جماعي (بيانات أولية / استعادة)',
    'settings.update': 'غيّر إعدادًا', 'mail.test': 'أرسل رسالة تجريبية', 'mail.campaign': 'بدأ حملة بريدية', 'mail.cancel': 'أوقف حملة',
    'i18n.decide': 'قرار بشأن اقتراح ترجمة', 'i18n.applied': 'علّم الاقتراحات كمطبّقة', 'i18n.rejectLang': 'رفض الاقتراحات المعلّقة للغة',
    'social.instagram.publish': 'نشر على Instagram', 'social.tiktok.publish': 'أرسل إلى TikTok', 'social.tiktok.post': 'منشور TikTok', 'social.tiktok.disconnect': 'فصل TikTok',
    'social.tiktok.manual': 'وضع علامة «نُشر» على فيديو تيك توك', 'social.youtube.upload': 'رفع إلى يوتيوب', 'social.youtube.auto': 'غيّر الرفع التلقائي إلى يوتيوب', 'social.youtube.disconnect': 'فصل يوتيوب', 'social.pinterest.publish': 'نشر على بنترست', 'social.pinterest.disconnect': 'فصل بنترست',
    'push.send': 'أرسل إشعارًا فوريًا', 'feedback.update': 'حدّث بلاغ خطأ', 'feedback.delete': 'حذف بلاغ خطأ',
    'moderation.bannedAdd': 'أضاف كلمة محظورة', 'moderation.bannedRemove': 'أزال كلمة محظورة', 'moderation.duaWall': 'قرار في جدار الدعاء', 'moderation.profile': 'قرار في بلاغ عن ملف',
    'moderation.janaza': 'قرار في إعلان جنازة', 'moderation.prayerRoom': 'قرار في مصلّى', 'moderation.mosqueSuggestion': 'قرار في مسجد مقترح', 'moderation.volunteer': 'حذف منشور متطوع', 'moderation.mosque': 'حذف مسجدًا', 'moderation.mosqueAnnouncement': 'حذف إعلان مسجد',
    'security.unblock': 'رفع حظرًا', 'security.revokeSession': 'أنهى جلسة', 'security.revokeOtherSessions': 'أنهى الجلسات الأخرى',
    'users.role': 'غيّر دورًا', 'users.disable': 'حظر حسابًا', 'users.enable': 'رفع الحظر عن حساب',
  },
  tr: {
    'content.create': 'İçerik ekledi', 'content.update': 'İçeriği değiştirdi', 'content.delete': 'İçeriği sildi', 'content.batch': 'Toplu yükleme (ilk veriler / geri yükleme)',
    'settings.update': 'Bir ayarı değiştirdi', 'mail.test': 'Deneme e-postası gönderdi', 'mail.campaign': 'E-posta gönderimi başlattı', 'mail.cancel': 'Gönderimi durdurdu',
    'i18n.decide': 'Çeviri önerisine karar verdi', 'i18n.applied': 'Önerileri uygulandı olarak işaretledi', 'i18n.rejectLang': 'Bir dilin bekleyen önerilerini reddetti',
    'social.instagram.publish': 'Instagram’da yayımladı', 'social.tiktok.publish': 'TikTok’a gönderdi', 'social.tiktok.post': 'TikTok paylaşımı', 'social.tiktok.disconnect': 'TikTok bağlantısını kesti',
    'social.tiktok.manual': 'TikTok videosunu paylaşıldı olarak işaretledi', 'social.youtube.upload': 'YouTube’a yükledi', 'social.youtube.auto': 'YouTube otomatik yüklemesini değiştirdi', 'social.youtube.disconnect': 'YouTube bağlantısını kesti', 'social.pinterest.publish': 'Pinterest’te paylaştı', 'social.pinterest.disconnect': 'Pinterest bağlantısını kesti',
    'push.send': 'Anlık bildirim gönderdi', 'feedback.update': 'Hata bildirimini güncelledi', 'feedback.delete': 'Hata bildirimini sildi',
    'moderation.bannedAdd': 'Yasaklı kelime ekledi', 'moderation.bannedRemove': 'Yasaklı kelimeyi kaldırdı', 'moderation.duaWall': 'Dua duvarı kararı', 'moderation.profile': 'Profil şikâyeti kararı',
    'moderation.janaza': 'Cenaze ilanı kararı', 'moderation.prayerRoom': 'Namaz odası kararı', 'moderation.mosqueSuggestion': 'Cami önerisi kararı', 'moderation.volunteer': 'Gönüllü ilanını sildi', 'moderation.mosque': 'Camiyi sildi', 'moderation.mosqueAnnouncement': 'Cami duyurusunu sildi',
    'security.unblock': 'Engeli kaldırdı', 'security.revokeSession': 'Bir oturumu kapattı', 'security.revokeOtherSessions': 'Diğer oturumları kapattı',
    'users.role': 'Rolü değiştirdi', 'users.disable': 'Hesabı engelledi', 'users.enable': 'Hesabın engelini kaldırdı',
  },
}

const PERIODS = [['', 'allTime'], ['1', 'd1'], ['7', 'd7'], ['30', 'd30'], ['180', 'd180'], ['custom', 'custom']]
const SUMMARY_ORDER = ['subject', 'title', 'action', 'status', 'role', 'lang', 'mode', 'recipients', 'recipientsCount', 'items', 'ids', 'n', 'sent', 'revoked', 'fields', 'source', 'current', 'disabled', 'enabled']

/** Xülasə → qısa "açar: dəyər" sətirləri (dəyərlər bdi içində — RTL qarışıq mətn) */
function SummaryChips({ entry, roles }) {
  const s = entry.summary || {}
  const chips = []
  if (entry.source === 'role' && (s.from || s.to)) chips.push(['', `${roles[s.from] || s.from || '—'} → ${roles[s.to] || s.to || '—'}`])
  for (const k of SUMMARY_ORDER) {
    if (entry.source === 'role') break
    const v = s[k]
    if (v == null || v === '') continue
    chips.push([k, Array.isArray(v) ? v.join(', ') : String(v)])
  }
  if (!chips.length) return null
  return (
    <span className="asec-chips">
      {chips.map(([k, v]) => (
        <span key={k || 'role'} className="ui-badge ui-badge--outline asec-chip">{k && <span className="asec-chip__k">{k}:</span>} <bdi>{v}</bdi></span>
      ))}
    </span>
  )
}

export default function AuditLog({ actorRole }) {
  const { lang } = useLang()
  const l = pickUi(LABELS, lang)
  const cat = pickUi(CATEGORY, lang)
  const act = pickUi(ACTIONS, lang)
  const roles = pickUi(AUTH_TEXT, lang).roles
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState({ q: '', actor: '', category: '', period: '', from: '', to: '' })
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)

  const fmt = useMemo(() => {
    let f = null
    try { f = dateFormatter(lang, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) } catch { /* köhnə brauzer */ }
    return (ms) => (ms ? (f ? f.format(new Date(ms)) : new Date(ms).toLocaleString()) : '')
  }, [lang])

  useEffect(() => {
    const ctl = new AbortController()
    const { period, from, to, ...rest } = filters
    const query = { ...rest, page }
    if (period === 'custom') { query.from = from; query.to = to } else if (period) query.days = period
    setError(false)
    getAuditLog(query, ctl.signal).then((d) => { setData(d); setError(false) }, (e) => { if (e && e.name === 'AbortError') return; setError(true) })
    return () => ctl.abort()
  }, [filters, page, tick])

  const setF = (k) => (e) => { const v = e.target.value; setPage(1); setFilters((f) => ({ ...f, [k]: v })) }
  const pages = data ? Math.max(1, Math.ceil((data.total || 0) / (data.pageSize || 50))) : 1
  const filtered = filters.q || filters.actor || filters.category || filters.period
  const actorName = (x) => (x.kind === 'script' ? l.script : (x.email || `#${x.id}`))

  return (
    <div className="admin-manager asec" data-testid="admin-audit-log">
      <AdminHeader icon="history" title={l.title} sub={actorRole === 'superadmin' ? l.subAll : l.subOwn} />
      <p className="asec-note"><Icon name="lock" size={16} /> {l.keep}</p>

      <form className="admin-users-search" role="search" onSubmit={(e) => { e.preventDefault(); setPage(1); setFilters((f) => ({ ...f, q: q.trim() })) }}>
        <label className="ui-sr-only" htmlFor="asec-audit-q">{l.search}</label>
        <input id="asec-audit-q" type="search" className="ui-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={l.search} maxLength={80} />
        <button type="submit" className="ui-btn ui-btn--secondary"><Icon name="search" className="ui-btn__icon" /> {l.find}</button>
      </form>
      <div className="asec-filters">
        <label className="ui-field">
          <span className="ui-field__label">{l.actor}</span>
          <select className="ui-select ui-select--sm" value={filters.actor} onChange={setF('actor')} data-testid="audit-actor">
            <option value="">{l.everyone}</option>
            {(data?.actors || []).map((x) => <option key={x.id} value={x.id}>{actorName(x)}{x.role && x.kind !== 'script' ? ` · ${roles[x.role] || x.role}` : ''}</option>)}
          </select>
        </label>
        <label className="ui-field">
          <span className="ui-field__label">{l.category}</span>
          <select className="ui-select ui-select--sm" value={filters.category} onChange={setF('category')} data-testid="audit-category">
            <option value="">{l.allKinds}</option>
            {(data?.categories || Object.keys(cat)).map((c) => <option key={c} value={c}>{cat[c] || c}</option>)}
          </select>
        </label>
        <label className="ui-field">
          <span className="ui-field__label">{l.period}</span>
          <select className="ui-select ui-select--sm" value={filters.period} onChange={setF('period')} data-testid="audit-period">
            {PERIODS.map(([v, k]) => <option key={k} value={v}>{l[k]}</option>)}
          </select>
        </label>
        {filters.period === 'custom' && (
          <>
            <label className="ui-field">
              <span className="ui-field__label">{l.from}</span>
              <input type="date" className="ui-input ui-input--sm" value={filters.from} onChange={setF('from')} max={filters.to || undefined} />
            </label>
            <label className="ui-field">
              <span className="ui-field__label">{l.to}</span>
              <input type="date" className="ui-input ui-input--sm" value={filters.to} onChange={setF('to')} min={filters.from || undefined} />
            </label>
          </>
        )}
      </div>

      {error && (
        <AdminAlert>{l.failed} <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setTick((t) => t + 1)}>{l.retry}</button></AdminAlert>
      )}
      {!data && !error && <AdminEmpty icon="history" busy>{l.loading}</AdminEmpty>}
      {data && (
        <>
          <p className="admin-users-total" aria-live="polite">{l.total}: <span className="ui-num">{data.total || 0}</span>
            {filtered && <> · <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => { setQ(''); setPage(1); setFilters({ q: '', actor: '', category: '', period: '', from: '', to: '' }) }}>{l.reset}</button></>}
          </p>
          {data.entries.length === 0 ? <AdminEmpty icon="history">{l.none}</AdminEmpty> : (
            <ol className="admin-audit asec-log" data-testid="audit-entries">
              {data.entries.map((x) => (
                <li key={x.id} data-testid="audit-entry" data-action={x.action}>
                  <span className="admin-audit__when"><time dateTime={new Date(x.at).toISOString()}>{fmt(x.at)}</time></span>
                  <span className="admin-audit__what">
                    <span className="asec-what">
                      <span className="ui-badge asec-cat">{cat[x.category] || x.category}</span>
                      <strong>{act[x.action] || <code dir="ltr">{x.action}</code>}</strong>
                    </span>
                    {(x.targetId || x.targetEmail) && (
                      <span className="asec-target">{l.target}: <bdi>{x.targetEmail || [x.targetType, x.targetId].filter(Boolean).join(' · ')}</bdi></span>
                    )}
                    <SummaryChips entry={x} roles={roles} />
                  </span>
                  <span className="admin-audit__who">
                    {x.actorKind === 'script' ? l.script : <bdi>{x.actorEmail || `#${x.actorId}${x.actorDeleted ? ` (${l.deleted})` : ''}`}</bdi>}
                    {x.actorRole && x.actorKind !== 'script' && <span className="asec-role"> · {roles[x.actorRole] || x.actorRole}</span>}
                  </span>
                </li>
              ))}
            </ol>
          )}
          {pages > 1 && (
            <nav className="admin-users-pager" aria-label={l.page}>
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{l.prev}</button>
              <span className="ui-num">{l.page} {page} / {pages}</span>
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>{l.next}</button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
