// ═══════════════════════════════════════════════════════
// 2026-12-21: TikTok tətbiqi rədd etdi → əsas görünüş "Əl ilə paylaş" (TikTokManual.jsx); aşağıdakı API hissəsi "API bağlantısı"nda yığılıb.
// Admin: TikTok yükləyicisi (server/tiktok.js, docs/TIKTOK.md) — gündə 3 video (hədis, dua / ad, Quran passajı)
//   GET  /api/admin/tiktok             — vəziyyət, hesab, bu günün videosu, son yükləmələr (admin / superadmin)
//   GET  /api/tiktok/connect           — bir dəfəlik qoşulma: TikTok-un razılıq səhifəsinə yönləndirmə (yalnız superadmin)
//   POST /api/admin/tiktok/post        — yuvanın bu günkü videosunu indi göndər ({ confirm, slot }), təsdiqlə (yalnız superadmin)
//   POST /api/admin/tiktok/disconnect  — hesabı ayır (token silinir), təsdiqlə (yalnız superadmin)
//   Təsdiq axını (direct + TIKTOK_APPROVAL, susmaya görə açıq) — "Bu günün TikTok videoları" (yalnız superadmin):
//   GET  /api/admin/tiktok/approval    — TƏZƏ creator_info (ad, avatar, görünmə seçimləri, bağlı açarlar, max müddət) + videolar
//   GET  /api/admin/tiktok/video/:ad   — MP4 önizləməsi (admin sessiyası)
//   POST /api/admin/tiktok/publish     — { confirm, slots, captions, choice } → server təzə creator_info ilə yoxlayır → Direct Post
// Qoşulmadan sonra server panelə ?tiktok=<nəticə> ilə qaytarır. Token və açarlar heç vaxt brauzerə gəlmir.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { apiFetch } from '../../api/http'
import { AdminHeader, AdminEmpty, AdminAlert, AdminSwitch, SectionTitle } from './AdminUi'
import { Confirm } from '../community/CommunityUi'
import TikTokManual from './TikTokManual'
import '../../styles/ReadTogether.css'
import { fmtDate as fmtDateL } from '../../utils/localeFormat'

const T = {
  az: {
    // lang-ok[reel]: Instagram-ın video formatının adı (Reels)
    title: 'TikTok', lead: 'Gündə üç video (hədis, dua və ya Allahın adı, Quran ayələri — Instagram-dakı ilə eyni) TikTok üçün hazırlanır — yalnız saytın açıq məzmunu, mənbəsi ilə.',
    loading: 'Yüklənir...', loadErr: 'Məlumatı yükləmək olmadı.', status: 'Vəziyyət', on: 'Açıqdır', off: 'Sönülüdür',
    reasons: { disabled: 'TIKTOK_ENABLED=1 təyin edilməyib', missing_credentials: 'TIKTOK_CLIENT_KEY və ya TIKTOK_CLIENT_SECRET yoxdur', bad_format: 'Tətbiq açarı yararsızdır' },
    mode: 'Rejim', modes: { inbox: 'Qaralama — video TikTok-un Gələnlər qutusuna düşür, dərci tətbiqdə özünüz edirsiniz', direct: 'Birbaşa dərc' },
    modeShort: { inbox: 'Qaralama', direct: 'Birbaşa dərc' },
    privacy: 'Görünmə', privacies: { SELF_ONLY: 'Yalnız mən', MUTUAL_FOLLOW_FRIENDS: 'Dostlar', FOLLOWER_OF_CREATOR: 'İzləyicilər', PUBLIC_TO_EVERYONE: 'Hamı' },
    time: 'Vaxt', account: 'Hesab', notConnected: 'Qoşulmayıb', connectedAs: 'Qoşulub', refreshUntil: 'Yenidən qoşulmadan işləyir', refreshSoon: 'Tezliklə yenidən qoşmaq lazımdır.',
    authError: 'TikTok girişi qəbul etmədi — hesabı yenidən qoşun.', scopeMissing: 'Lazımi icazə verilməyib — yenidən qoşun və bütün icazələri təsdiqləyin.',
    connect: 'TikTok-u qoş', reconnect: 'Yenidən qoş', connectLead: 'TikTok-un səhifəsi açılır: @muslimscc hesabı ilə daxil olun və icazə verin. Bir dəfə lazımdır.',
    disconnect: 'Hesabı ayır', disconnectAsk: 'TikTok hesabı ayrılsın?', yes: 'Bəli', cancel: 'Ləğv et', disconnected: 'Hesab ayrıldı.',
    results: { connected: 'TikTok hesabı qoşuldu.', denied: 'TikTok-da icazə verilmədi.', bad_state: 'Qoşulma vaxtı keçib və ya başqa brauzerdə açılıb — yenidən cəhd edin.', exchange_failed: 'TikTok qoşulmanı təsdiqləmədi — bir az sonra yenidən cəhd edin.', scope_missing: 'Qoşuldu, amma video icazəsi verilmədi — yenidən qoşun.', bad_request: 'Qoşulma alınmadı.', error: 'Qoşulma alınmadı.' },
    slotsTitle: 'Bu günün videoları', slotOff: 'söndürülüb', pending: 'Gələnlər qutusunda gözləyən qaralamalar', pendingFull: 'TikTok limiti doludur — qaralamaları tətbiqdə dərc edin, sonra növbəti video gedəcək.',
    kinds: { hadith: 'Hədis', dua: 'Dua', name: 'Allahın adı', ayah: 'Quran ayələri (tilavətlə)' }, postAskSlot: 'Bu video indi TikTok-a göndərilsin?',
    today: 'Bu günün videosu', file: 'Fayl', ready: 'hazırdır', missing: 'hələ yüklənməyib', upload: 'Göndəriş', notYet: 'hələ göndərilməyib',
    st: { ready: 'Təsdiq gözləyir', claimed: 'Gedir', retry: 'Təkrar gözləyir', processing: 'TikTok emal edir', sent: 'TikTok-un Gələnlər qutusundadır', published: 'Dərc olunub', failed: 'Alınmadı' },
    caption: 'Mətn (caption)', captionInbox: 'TikTok-da dərc etməzdən əvvəl bu mətni yapışdırın (qaralama rejimində mətn avtomatik qoyulmur).', copy: 'Kopyala', copied: 'Kopyalandı',
    postNow: 'İndi göndər', postAsk: 'Bu günün videosu indi TikTok-a göndərilsin?', postSent: 'Göndərildi — nəticə bir neçə dəqiqəyə burada görünəcək.', postErr: 'Göndəriş başlamadı.',
    recent: 'Son göndərişlər', none: 'Hələ göndəriş yoxdur.',
    api: 'API bağlantısı', audit: '21 dekabr 2026: TikTok tətbiqimizi rədd etdi, çünki tətbiq yalnız saytın öz hesabı üçündür, TikTok isə şəxsi istifadə üçün tətbiqləri qəbul etmir. Ona görə videoları əl ilə paylaşırıq. Bu bölmə yalnız TikTok qaydanı dəyişsə lazım olacaq.',
  },
  en: {
    title: 'TikTok', lead: 'Three videos a day (a hadith, a dua or a Name of Allah, and Quran verses — the same as on Instagram) are prepared for TikTok — only the site’s public content, with its source.',
    loading: 'Loading...', loadErr: 'Could not load the data.', status: 'Status', on: 'On', off: 'Off',
    reasons: { disabled: 'TIKTOK_ENABLED=1 is not set', missing_credentials: 'TIKTOK_CLIENT_KEY or TIKTOK_CLIENT_SECRET is missing', bad_format: 'The app key is invalid' },
    mode: 'Mode', modes: { inbox: 'Draft — the video lands in your TikTok inbox and you post it in the app', direct: 'Direct post' },
    modeShort: { inbox: 'Draft', direct: 'Direct post' },
    privacy: 'Visibility', privacies: { SELF_ONLY: 'Only me', MUTUAL_FOLLOW_FRIENDS: 'Friends', FOLLOWER_OF_CREATOR: 'Followers', PUBLIC_TO_EVERYONE: 'Everyone' },
    time: 'Time', account: 'Account', notConnected: 'Not connected', connectedAs: 'Connected', refreshUntil: 'Works without reconnecting until', refreshSoon: 'You will need to reconnect soon.',
    authError: 'TikTok rejected the sign-in — connect the account again.', scopeMissing: 'A required permission was not granted — reconnect and approve all permissions.',
    connect: 'Connect TikTok', reconnect: 'Reconnect', connectLead: 'The TikTok page opens: sign in with the @muslimscc account and allow access. Needed only once.',
    disconnect: 'Disconnect account', disconnectAsk: 'Disconnect the TikTok account?', yes: 'Yes', cancel: 'Cancel', disconnected: 'The account was disconnected.',
    results: { connected: 'The TikTok account is connected.', denied: 'Access was not granted on TikTok.', bad_state: 'The connection expired or was opened in another browser — please try again.', exchange_failed: 'TikTok did not confirm the connection — try again a little later.', scope_missing: 'Connected, but the video permission was not granted — reconnect.', bad_request: 'The connection failed.', error: 'The connection failed.' },
    slotsTitle: 'Today’s videos', slotOff: 'turned off', pending: 'Drafts waiting in the TikTok inbox', pendingFull: 'The TikTok limit is reached — post the drafts in the app, then the next video will be sent.',
    kinds: { hadith: 'Hadith', dua: 'Dua', name: 'Name of Allah', ayah: 'Quran verses (with recitation)' }, postAskSlot: 'Send this video to TikTok now?',
    today: 'Today’s video', file: 'File', ready: 'ready', missing: 'not uploaded yet', upload: 'Upload', notYet: 'not sent yet',
    st: { ready: 'Awaiting approval', claimed: 'In progress', retry: 'Waiting to retry', processing: 'TikTok is processing', sent: 'In your TikTok inbox', published: 'Published', failed: 'Failed' },
    caption: 'Caption', captionInbox: 'Paste this text in TikTok before posting (in draft mode the caption is not filled in automatically).', copy: 'Copy', copied: 'Copied',
    postNow: 'Send now', postAsk: 'Send today’s video to TikTok now?', postSent: 'Sent — the result will appear here in a few minutes.', postErr: 'Sending did not start.',
    recent: 'Recent uploads', none: 'Nothing has been sent yet.',
    api: 'API connection', audit: '21 December 2026: TikTok rejected our app because it is only for the site’s own account, and TikTok does not accept apps for personal use. That is why we post the videos by hand. This section is only needed if TikTok changes that rule.',
  },
  ru: {
    title: 'TikTok', lead: 'Три видео в день (хадис, дуа или имя Аллаха и аяты Корана — те же, что в Instagram) готовятся для TikTok — только открытое содержимое сайта, с источником.',
    loading: 'Загрузка...', loadErr: 'Не удалось загрузить данные.', status: 'Состояние', on: 'Включено', off: 'Выключено',
    // lang-ok: api.env dəyişənlərinin adları tərcümə olunmur
    reasons: { disabled: 'TIKTOK_ENABLED=1 не задан', missing_credentials: 'Нет TIKTOK_CLIENT_KEY или TIKTOK_CLIENT_SECRET', bad_format: 'Ключ приложения недействителен' },
    mode: 'Режим', modes: { inbox: 'Черновик — видео приходит во «Входящие» TikTok, публикуете вы сами в приложении', direct: 'Прямая публикация' },
    modeShort: { inbox: 'Черновик', direct: 'Прямая публикация' },
    privacy: 'Видимость', privacies: { SELF_ONLY: 'Только я', MUTUAL_FOLLOW_FRIENDS: 'Друзья', FOLLOWER_OF_CREATOR: 'Подписчики', PUBLIC_TO_EVERYONE: 'Все' },
    time: 'Время', account: 'Аккаунт', notConnected: 'Не подключён', connectedAs: 'Подключён', refreshUntil: 'Работает без переподключения до', refreshSoon: 'Скоро нужно будет подключить заново.',
    authError: 'TikTok не принял вход — подключите аккаунт заново.', scopeMissing: 'Нужное разрешение не выдано — подключите заново и подтвердите все разрешения.',
    // lang-ok[muslimscc]: имя аккаунта (@muslimscc)
    connect: 'Подключить TikTok', reconnect: 'Подключить заново', connectLead: 'Откроется страница TikTok: войдите в аккаунт @muslimscc и разрешите доступ. Нужно один раз.',
    disconnect: 'Отключить аккаунт', disconnectAsk: 'Отключить аккаунт TikTok?', yes: 'Да', cancel: 'Отмена', disconnected: 'Аккаунт отключён.',
    results: { connected: 'Аккаунт TikTok подключён.', denied: 'Доступ в TikTok не разрешён.', bad_state: 'Время подключения истекло или оно открыто в другом браузере — попробуйте снова.', exchange_failed: 'TikTok не подтвердил подключение — попробуйте чуть позже.', scope_missing: 'Подключено, но разрешение на видео не выдано — подключите заново.', bad_request: 'Подключение не удалось.', error: 'Подключение не удалось.' },
    slotsTitle: 'Видео на сегодня', slotOff: 'выключено', pending: 'Черновики во «Входящих» TikTok', pendingFull: 'Лимит TikTok исчерпан — опубликуйте черновики в приложении, затем уйдёт следующее видео.',
    kinds: { hadith: 'Хадис', dua: 'Дуа', name: 'Имя Аллаха', ayah: 'Аяты Корана (с чтением)' }, postAskSlot: 'Отправить это видео в TikTok сейчас?',
    today: 'Видео дня', file: 'Файл', ready: 'готов', missing: 'ещё не загружен', upload: 'Отправка', notYet: 'ещё не отправлено',
    st: { ready: 'Ждёт подтверждения', claimed: 'Идёт', retry: 'Ждёт повтора', processing: 'TikTok обрабатывает', sent: 'Во «Входящих» TikTok', published: 'Опубликовано', failed: 'Не удалось' },
    caption: 'Текст публикации', captionInbox: 'Вставьте этот текст в TikTok перед публикацией (в режиме черновика текст не подставляется автоматически).', copy: 'Копировать', copied: 'Скопировано',
    postNow: 'Отправить сейчас', postAsk: 'Отправить видео дня в TikTok сейчас?', postSent: 'Отправлено — результат появится здесь через несколько минут.', postErr: 'Отправка не началась.',
    recent: 'Последние отправки', none: 'Ещё ничего не отправлено.',
    // lang-ok[docs,md]: путь к файлу документации
    api: 'Подключение через API', audit: '21 декабря 2026 года TikTok отклонил наше приложение: оно только для аккаунта самого сайта, а приложения для личного использования TikTok не принимает. Поэтому мы публикуем видео вручную. Этот раздел понадобится, только если TikTok изменит правило.',
  },
  tr: {
    title: 'TikTok', lead: 'Günde üç video (hadis, dua veya Allah’ın ismi ve Kur’an ayetleri — Instagram’dakiyle aynı) TikTok için hazırlanır — yalnızca sitenin açık içeriği, kaynağıyla.',
    loading: 'Yükleniyor...', loadErr: 'Veriler yüklenemedi.', status: 'Durum', on: 'Açık', off: 'Kapalı',
    reasons: { disabled: 'TIKTOK_ENABLED=1 ayarlanmamış', missing_credentials: 'TIKTOK_CLIENT_KEY veya TIKTOK_CLIENT_SECRET yok', bad_format: 'Uygulama anahtarı geçersiz' },
    mode: 'Mod', modes: { inbox: 'Taslak — video TikTok gelen kutunuza düşer, paylaşımı uygulamada siz yaparsınız', direct: 'Doğrudan paylaşım' },
    modeShort: { inbox: 'Taslak', direct: 'Doğrudan paylaşım' },
    privacy: 'Görünürlük', privacies: { SELF_ONLY: 'Yalnızca ben', MUTUAL_FOLLOW_FRIENDS: 'Arkadaşlar', FOLLOWER_OF_CREATOR: 'Takipçiler', PUBLIC_TO_EVERYONE: 'Herkes' },
    time: 'Saat', account: 'Hesap', notConnected: 'Bağlı değil', connectedAs: 'Bağlı', refreshUntil: 'Yeniden bağlanmadan çalışır', refreshSoon: 'Yakında yeniden bağlanmanız gerekecek.',
    authError: 'TikTok girişi kabul etmedi — hesabı yeniden bağlayın.', scopeMissing: 'Gerekli izin verilmedi — yeniden bağlanıp tüm izinleri onaylayın.',
    connect: 'TikTok’u bağla', reconnect: 'Yeniden bağla', connectLead: 'TikTok sayfası açılır: @muslimscc hesabıyla giriş yapıp izin verin. Bir kez gerekir.',
    disconnect: 'Hesabın bağlantısını kes', disconnectAsk: 'TikTok hesabının bağlantısı kesilsin mi?', yes: 'Evet', cancel: 'İptal', disconnected: 'Hesabın bağlantısı kesildi.',
    results: { connected: 'TikTok hesabı bağlandı.', denied: 'TikTok’ta izin verilmedi.', bad_state: 'Bağlantının süresi doldu veya başka bir tarayıcıda açıldı — tekrar deneyin.', exchange_failed: 'TikTok bağlantıyı onaylamadı — biraz sonra tekrar deneyin.', scope_missing: 'Bağlandı ama video izni verilmedi — yeniden bağlayın.', bad_request: 'Bağlantı kurulamadı.', error: 'Bağlantı kurulamadı.' },
    slotsTitle: 'Bugünün videoları', slotOff: 'kapalı', pending: 'TikTok gelen kutusunda bekleyen taslaklar', pendingFull: 'TikTok sınırı doldu — taslakları uygulamada paylaşın, sonra sıradaki video gönderilir.',
    kinds: { hadith: 'Hadis', dua: 'Dua', name: 'Allah’ın ismi', ayah: 'Kur’an ayetleri (tilavetle)' }, postAskSlot: 'Bu video şimdi TikTok’a gönderilsin mi?',
    today: 'Bugünün videosu', file: 'Dosya', ready: 'hazır', missing: 'henüz yüklenmedi', upload: 'Gönderim', notYet: 'henüz gönderilmedi',
    st: { ready: 'Onay bekliyor', claimed: 'Sürüyor', retry: 'Yeniden denemeyi bekliyor', processing: 'TikTok işliyor', sent: 'TikTok gelen kutusunda', published: 'Paylaşıldı', failed: 'Başarısız' },
    caption: 'Açıklama metni', captionInbox: 'Paylaşmadan önce bu metni TikTok’a yapıştırın (taslak modunda metin otomatik eklenmez).', copy: 'Kopyala', copied: 'Kopyalandı',
    postNow: 'Şimdi gönder', postAsk: 'Bugünün videosu şimdi TikTok’a gönderilsin mi?', postSent: 'Gönderildi — sonuç birkaç dakika içinde burada görünecek.', postErr: 'Gönderim başlamadı.',
    recent: 'Son gönderimler', none: 'Henüz gönderim yok.',
    api: 'API bağlantısı', audit: '21 Aralık 2026: TikTok uygulamamızı reddetti; çünkü uygulama yalnızca sitenin kendi hesabı içindir ve TikTok kişisel kullanım için uygulama kabul etmiyor. Bu yüzden videoları elle paylaşıyoruz. Bu bölüm yalnızca TikTok kuralını değiştirirse gerekir.',
  },
  ar: {
    title: 'تيك توك', lead: 'تُجهَّز ثلاثة فيديوهات يوميًا (حديث، ودعاء أو اسم من أسماء الله، وآيات من القرآن — نفس ما في إنستغرام) لتيك توك — محتوى الموقع العام فقط، مع مصدره.',
    loading: 'جارٍ التحميل...', loadErr: 'تعذّر تحميل البيانات.', status: 'الحالة', on: 'مفعّل', off: 'معطّل',
    // lang-ok: أسماء متغيرات api.env لا تُترجم
    reasons: { disabled: 'لم يُضبط TIKTOK_ENABLED=1', missing_credentials: 'لا يوجد TIKTOK_CLIENT_KEY أو TIKTOK_CLIENT_SECRET', bad_format: 'مفتاح التطبيق غير صالح' },
    mode: 'الوضع', modes: { inbox: 'مسودة — يصل الفيديو إلى صندوق الوارد في تيك توك وتنشره أنت من التطبيق', direct: 'نشر مباشر' },
    modeShort: { inbox: 'مسودة', direct: 'نشر مباشر' },
    privacy: 'الظهور', privacies: { SELF_ONLY: 'أنا فقط', MUTUAL_FOLLOW_FRIENDS: 'الأصدقاء', FOLLOWER_OF_CREATOR: 'المتابعون', PUBLIC_TO_EVERYONE: 'الجميع' },
    time: 'الوقت', account: 'الحساب', notConnected: 'غير مرتبط', connectedAs: 'مرتبط', refreshUntil: 'يعمل دون إعادة الربط حتى', refreshSoon: 'ستحتاج إلى إعادة الربط قريبًا.',
    authError: 'رفض تيك توك تسجيل الدخول — اربط الحساب من جديد.', scopeMissing: 'لم يُمنح إذن مطلوب — أعد الربط ووافق على جميع الأذونات.',
    // lang-ok: اسم الحساب
    connect: 'ربط تيك توك', reconnect: 'إعادة الربط', connectLead: 'تُفتح صفحة تيك توك: سجّل الدخول بحساب @muslimscc واسمح بالوصول. مرة واحدة فقط.',
    disconnect: 'فصل الحساب', disconnectAsk: 'هل تريد فصل حساب تيك توك؟', yes: 'نعم', cancel: 'إلغاء', disconnected: 'تم فصل الحساب.',
    results: { connected: 'تم ربط حساب تيك توك.', denied: 'لم يُمنح الإذن في تيك توك.', bad_state: 'انتهت مهلة الربط أو فُتح في متصفح آخر — حاول مرة أخرى.', exchange_failed: 'لم يؤكد تيك توك الربط — حاول بعد قليل.', scope_missing: 'تم الربط لكن لم يُمنح إذن الفيديو — أعد الربط.', bad_request: 'فشل الربط.', error: 'فشل الربط.' },
    slotsTitle: 'فيديوهات اليوم', slotOff: 'معطّل', pending: 'المسودات المنتظرة في صندوق وارد تيك توك', pendingFull: 'بلغ حد تيك توك — انشر المسودات من التطبيق، ثم سيُرسل الفيديو التالي.',
    kinds: { hadith: 'حديث', dua: 'دعاء', name: 'اسم من أسماء الله', ayah: 'آيات من القرآن (مع التلاوة)' }, postAskSlot: 'هل تريد إرسال هذا الفيديو إلى تيك توك الآن؟',
    today: 'فيديو اليوم', file: 'الملف', ready: 'جاهز', missing: 'لم يُرفع بعد', upload: 'الإرسال', notYet: 'لم يُرسل بعد',
    st: { ready: 'بانتظار الموافقة', claimed: 'جارٍ', retry: 'بانتظار إعادة المحاولة', processing: 'تيك توك يعالج الفيديو', sent: 'في صندوق الوارد في تيك توك', published: 'نُشر', failed: 'فشل' },
    caption: 'نص المنشور', captionInbox: 'الصق هذا النص في تيك توك قبل النشر (في وضع المسودة لا يُضاف النص تلقائيًا).', copy: 'نسخ', copied: 'تم النسخ',
    postNow: 'أرسل الآن', postAsk: 'هل تريد إرسال فيديو اليوم إلى تيك توك الآن؟', postSent: 'تم الإرسال — ستظهر النتيجة هنا خلال دقائق.', postErr: 'لم يبدأ الإرسال.',
    recent: 'آخر الإرسالات', none: 'لم يُرسل شيء بعد.',
    // lang-ok: مسار ملف التوثيق
    api: 'الاتصال عبر API', audit: '21 ديسمبر 2026: رفض تيك توك تطبيقنا لأنه مخصّص لحساب الموقع نفسه فقط، وتيك توك لا يقبل التطبيقات ذات الاستخدام الشخصي. لذلك ننشر الفيديوهات يدويًا. ولن يلزم هذا القسم إلا إذا غيّر تيك توك هذه القاعدة.',
  },
}

// Dərcin təsdiqi ekranı (TikTok Content Sharing Guidelines — docs/TIKTOK.md → "Direct Post UX"). İngiliscə mətnlər
// TikTok-un tələb etdiyi ifadələrlə EYNİDİR (bəyannamə, etiket, ipucu); digər dillər — onların tərcüməsi.
// {music} / {bc} — keçid yerləri (Music Usage Confirmation / Branded Content Policy).
const AP = {
  az: {
    title: 'Bu günün TikTok videoları', lead: 'Heç nə avtomatik dərc olunmur. Hər videoya baxın, mətni düzəldin, ayarları özünüz seçin və «Dərc et» basın.',
    loading: 'TikTok hesabı yoxlanır...', loadErr: 'TikTok məlumatını almaq olmadı.', refresh: 'Yenilə',
    postingTo: 'Video bu TikTok hesabına dərc olunacaq', creatorErr: 'TikTok hazırda bu hesabdan dərcə icazə vermir. Bir az sonra yenidən cəhd edin.',
    settings: 'Dərc ayarları (bütün videolara aiddir)',
    privacy: 'Bu videoya kim baxa bilər', privacyPick: 'Seçin…', privacyHint: 'Susmaya görə seçim yoxdur — özünüz seçməlisiniz.',
    // lang-ok[Duet,Stitch]: TikTok funksiyalarının adı
    interactions: 'İstifadəçilərə icazə ver', comment: 'Şərh', duet: 'Duet', stitch: 'Stitch', offInApp: 'TikTok ayarlarınızda bağlıdır',
    disclose: 'Video məzmununu açıqla', discloseHint: 'Bu video nəyinsə müqabilində məhsul və ya xidmət reklam edirsə, açın. Video sizi, üçüncü tərəfi və ya hər ikisini tanıda bilər.',
    yourBrand: 'Sizin brendiniz', yourBrandHint: 'Özünüzü və ya öz işinizi tanıdırsınız. Video «Brand Organic» kimi təsnif olunacaq.',
    // lang-ok[Brand,Organic,Branded,Content]: TikTok-un rəsmi təsnifat adı
    branded: 'Brend məzmunu', brandedHint: 'Başqa brendi və ya üçüncü tərəfi tanıdırsınız. Video «Branded Content» kimi təsnif olunacaq.',
    labelPromo: 'Foto/videonuz «Tanıtım məzmunu» kimi işarələnəcək', labelPaid: 'Foto/videonuz «Ödənişli tərəfdaşlıq» kimi işarələnəcək',
    needDisclosure: 'Məzmununuzun sizi, üçüncü tərəfi və ya hər ikisini tanıtdığını göstərməlisiniz',
    brandedPrivate: 'Brend məzmununun görünməsi «Yalnız mən» ola bilməz.',
    declMusic: 'Dərc etməklə TikTok-un {music} qaydasını qəbul edirsiniz', declBranded: 'Dərc etməklə TikTok-un {bc} və {music} qaydalarını qəbul edirsiniz',
    // lang-ok[Music,Usage,Confirmation,Branded,Content,Policy]: TikTok sənədlərinin rəsmi adı
    music: 'Musiqidən istifadə təsdiqi (Music Usage Confirmation)', bc: 'Brend məzmunu siyasəti (Branded Content Policy)',
    caption: 'Başlıq və mətn (redaktə edə bilərsiniz)', duration: 'Müddət', tooLong: 'Video bu hesab üçün icazə veriləndən uzundur ({max} san) — dərc oluna bilməz.',
    post: 'Dərc et', postAll: 'Hamısını dərc et', posting: 'Göndərilir…', chosen: 'Seçilmiş görünmə',
    sent: 'TikTok-a göndərildi. Emal bir neçə dəqiqə çəkə bilər, videonun profildə görünməsi də vaxt ala bilər. Vəziyyət burada yenilənir.',
    none: 'Bu gün üçün hazır video hələ yoxdur.',
    // lang-ok[Duet]: TikTok funksiyasının adı
    errs: { privacy_required: 'Görünməni seçin.', privacy_not_allowed: 'Bu görünmə bu hesab üçün mümkün deyil — səhifəni yeniləyin.', comment_disabled: 'Şərhlər hesab ayarlarında bağlıdır.', duet_disabled: 'Duet hesab ayarlarında bağlıdır.', stitch_disabled: 'Stitch hesab ayarlarında bağlıdır.', disclosure_required: 'Kommersiya açıqlamasında ən azı bir seçim edin.', branded_private: 'Brend məzmunu «Yalnız mən» ola bilməz.', bad_caption: 'Mətn çox uzundur və ya yararsız simvol var.', duration_too_long: 'Video çox uzundur.', already: 'Bu video artıq göndərilib.', reel_missing: 'Video faylı tapılmadı.', creator_unavailable: 'TikTok hesabı yoxlanmadı — bir az sonra yenidən cəhd edin.', rate_limited: 'Çox tez-tez — bir az gözləyin.', default: 'Dərc başlamadı.' },
  },
  en: {
    title: 'Today’s TikTok videos', lead: 'Nothing is posted automatically. Check each video, edit the caption, choose the settings yourself and press “Post”.',
    loading: 'Checking the TikTok account...', loadErr: 'Could not load the TikTok data.', refresh: 'Refresh',
    postingTo: 'The video will be posted to this TikTok account', creatorErr: 'TikTok does not allow posting from this account right now. Please try again later.',
    settings: 'Post settings (apply to every video)',
    privacy: 'Who can view this video', privacyPick: 'Select…', privacyHint: 'There is no default — you have to choose.',
    interactions: 'Allow users to', comment: 'Comment', duet: 'Duet', stitch: 'Stitch', offInApp: 'turned off in your TikTok settings',
    disclose: 'Disclose video content', discloseHint: 'Turn on to disclose that this video promotes goods or services in exchange for something of value. Your video could promote yourself, a third party, or both.',
    yourBrand: 'Your brand', yourBrandHint: 'You are promoting yourself or your own business. This video will be classified as Brand Organic.',
    branded: 'Branded content', brandedHint: 'You are promoting another brand or a third party. This video will be classified as Branded Content.',
    labelPromo: 'Your photo/video will be labeled as \'Promotional content\'', labelPaid: 'Your photo/video will be labeled as \'Paid partnership\'',
    needDisclosure: 'You need to indicate if your content promotes yourself, a third party, or both',
    brandedPrivate: 'Branded content visibility cannot be set to private.',
    declMusic: 'By posting, you agree to TikTok\'s {music}', declBranded: 'By posting, you agree to TikTok\'s {bc} and {music}',
    music: 'Music Usage Confirmation', bc: 'Branded Content Policy',
    caption: 'Title and caption (you can edit it)', duration: 'Duration', tooLong: 'This video is longer than this account allows ({max} s) — it cannot be posted.',
    post: 'Post', postAll: 'Post all', posting: 'Sending…', chosen: 'Chosen visibility',
    sent: 'Sent to TikTok. Processing can take a few minutes, and it may take a while for the video to appear on your profile. The status updates here.',
    none: 'No video is ready for today yet.',
    errs: { privacy_required: 'Choose who can view the video.', privacy_not_allowed: 'This visibility is not available for this account — refresh the page.', comment_disabled: 'Comments are turned off in the account settings.', duet_disabled: 'Duet is turned off in the account settings.', stitch_disabled: 'Stitch is turned off in the account settings.', disclosure_required: 'Select at least one option in the content disclosure.', branded_private: 'Branded content cannot be private.', bad_caption: 'The caption is too long or contains invalid characters.', duration_too_long: 'The video is too long.', already: 'This video has already been sent.', reel_missing: 'The video file was not found.', creator_unavailable: 'Could not check the TikTok account — try again a little later.', rate_limited: 'Too many attempts — please wait a little.', default: 'Posting did not start.' },
  },
  ru: {
    title: 'Видео TikTok на сегодня', lead: 'Ничего не публикуется автоматически. Просмотрите каждое видео, отредактируйте текст, сами выберите настройки и нажмите «Опубликовать».',
    loading: 'Проверяем аккаунт TikTok...', loadErr: 'Не удалось получить данные TikTok.', refresh: 'Обновить',
    postingTo: 'Видео будет опубликовано в этом аккаунте TikTok', creatorErr: 'Сейчас TikTok не разрешает публикации с этого аккаунта. Попробуйте позже.',
    settings: 'Настройки публикации (для всех видео)',
    privacy: 'Кто может смотреть это видео', privacyPick: 'Выберите…', privacyHint: 'Значения по умолчанию нет — выберите сами.',
    interactions: 'Разрешить пользователям', comment: 'Комментарии', duet: 'Дуэт', stitch: 'Склейка', offInApp: 'выключено в настройках TikTok',
    disclose: 'Раскрыть характер контента', discloseHint: 'Включите, если это видео рекламирует товары или услуги в обмен на что-либо ценное. Видео может продвигать вас, третью сторону или обоих.',
    // lang-ok[Brand,Organic]: TikTok-un rəsmi təsnifat adı
    yourBrand: 'Ваш бренд', yourBrandHint: 'Вы продвигаете себя или собственный бизнес. Видео будет отнесено к категории «Brand Organic».',
    // lang-ok[Branded,Content]: TikTok-un rəsmi təsnifat adı
    branded: 'Брендированный контент', brandedHint: 'Вы продвигаете другой бренд или третью сторону. Видео будет отнесено к категории «Branded Content».',
    labelPromo: 'Ваше фото/видео будет помечено как «Рекламный контент»', labelPaid: 'Ваше фото/видео будет помечено как «Платное партнёрство»',
    needDisclosure: 'Нужно указать, продвигает ли ваш контент вас, третью сторону или обоих',
    brandedPrivate: 'Для брендированного контента нельзя выбрать видимость «Только я».',
    declMusic: 'Публикуя, вы соглашаетесь с {music} TikTok', declBranded: 'Публикуя, вы соглашаетесь с {bc} и {music} TikTok',
    // lang-ok[Music,Usage,Confirmation,Branded,Content,Policy]: официальные названия документов TikTok
    music: 'Подтверждением использования музыки (Music Usage Confirmation)', bc: 'Политикой брендированного контента (Branded Content Policy)',
    caption: 'Заголовок и текст (можно изменить)', duration: 'Длительность', tooLong: 'Видео длиннее, чем разрешено этому аккаунту ({max} с), — опубликовать нельзя.',
    post: 'Опубликовать', postAll: 'Опубликовать все', posting: 'Отправка…', chosen: 'Выбранная видимость',
    sent: 'Отправлено в TikTok. Обработка может занять несколько минут, и видео может появиться в профиле не сразу. Статус обновляется здесь.',
    none: 'На сегодня готовых видео пока нет.',
    errs: { privacy_required: 'Выберите, кто может смотреть видео.', privacy_not_allowed: 'Эта видимость недоступна для аккаунта — обновите страницу.', comment_disabled: 'Комментарии выключены в настройках аккаунта.', duet_disabled: 'Дуэт выключен в настройках аккаунта.', stitch_disabled: 'Склейка выключена в настройках аккаунта.', disclosure_required: 'Выберите хотя бы один вариант раскрытия.', branded_private: 'Брендированный контент не может быть приватным.', bad_caption: 'Текст слишком длинный или содержит недопустимые символы.', duration_too_long: 'Видео слишком длинное.', already: 'Это видео уже отправлено.', reel_missing: 'Файл видео не найден.', creator_unavailable: 'Не удалось проверить аккаунт TikTok — попробуйте чуть позже.', rate_limited: 'Слишком часто — подождите немного.', default: 'Публикация не началась.' },
  },
  tr: {
    title: 'Bugünün TikTok videoları', lead: 'Hiçbir şey otomatik paylaşılmaz. Her videoyu kontrol edin, metni düzenleyin, ayarları kendiniz seçin ve “Paylaş”a basın.',
    loading: 'TikTok hesabı kontrol ediliyor...', loadErr: 'TikTok verileri alınamadı.', refresh: 'Yenile',
    postingTo: 'Video bu TikTok hesabında paylaşılacak', creatorErr: 'TikTok şu anda bu hesaptan paylaşıma izin vermiyor. Lütfen daha sonra tekrar deneyin.',
    settings: 'Paylaşım ayarları (tüm videolar için)',
    privacy: 'Bu videoyu kimler izleyebilir', privacyPick: 'Seçin…', privacyHint: 'Varsayılan seçim yok — kendiniz seçmelisiniz.',
    interactions: 'Kullanıcıların şunlarına izin ver', comment: 'Yorum', duet: 'Düet', stitch: 'Birleştir', offInApp: 'TikTok ayarlarınızda kapalı',
    disclose: 'Video içeriğini açıkla', discloseHint: 'Bu video bir karşılık karşılığında ürün veya hizmet tanıtıyorsa açın. Videonuz sizi, üçüncü bir tarafı veya her ikisini tanıtabilir.',
    yourBrand: 'Kendi markanız', yourBrandHint: 'Kendinizi veya kendi işinizi tanıtıyorsunuz. Video «Brand Organic» olarak sınıflandırılacak.',
    branded: 'Markalı içerik', brandedHint: 'Başka bir markayı veya üçüncü bir tarafı tanıtıyorsunuz. Video «Branded Content» olarak sınıflandırılacak.',
    labelPromo: 'Fotoğrafınız/videonuz «Tanıtım içeriği» olarak etiketlenecek', labelPaid: 'Fotoğrafınız/videonuz «Ücretli ortaklık» olarak etiketlenecek',
    needDisclosure: 'İçeriğinizin sizi, üçüncü bir tarafı veya her ikisini tanıtıp tanıtmadığını belirtmelisiniz',
    brandedPrivate: 'Markalı içeriğin görünürlüğü «Yalnızca ben» olamaz.',
    declMusic: 'Paylaşarak TikTok’un {music} metnini kabul etmiş olursunuz', declBranded: 'Paylaşarak TikTok’un {bc} ve {music} metinlerini kabul etmiş olursunuz',
    music: 'Müzik Kullanım Onayı (Music Usage Confirmation)', bc: 'Markalı İçerik Politikası (Branded Content Policy)',
    caption: 'Başlık ve metin (düzenleyebilirsiniz)', duration: 'Süre', tooLong: 'Video bu hesap için izin verilenden uzun ({max} sn) — paylaşılamaz.',
    post: 'Paylaş', postAll: 'Hepsini paylaş', posting: 'Gönderiliyor…', chosen: 'Seçilen görünürlük',
    sent: 'TikTok’a gönderildi. İşleme birkaç dakika sürebilir ve videonun profilde görünmesi zaman alabilir. Durum burada güncellenir.',
    none: 'Bugün için hazır video henüz yok.',
    errs: { privacy_required: 'Videoyu kimlerin izleyebileceğini seçin.', privacy_not_allowed: 'Bu görünürlük bu hesap için kullanılamıyor — sayfayı yenileyin.', comment_disabled: 'Yorumlar hesap ayarlarında kapalı.', duet_disabled: 'Düet hesap ayarlarında kapalı.', stitch_disabled: 'Birleştirme hesap ayarlarında kapalı.', disclosure_required: 'İçerik açıklamasında en az bir seçenek seçin.', branded_private: 'Markalı içerik gizli olamaz.', bad_caption: 'Metin çok uzun veya geçersiz karakter içeriyor.', duration_too_long: 'Video çok uzun.', already: 'Bu video zaten gönderildi.', reel_missing: 'Video dosyası bulunamadı.', creator_unavailable: 'TikTok hesabı kontrol edilemedi — biraz sonra tekrar deneyin.', rate_limited: 'Çok sık — biraz bekleyin.', default: 'Paylaşım başlamadı.' },
  },
  ar: {
    title: 'فيديوهات تيك توك لهذا اليوم', lead: 'لا يُنشر شيء تلقائيًا. راجع كل فيديو، وعدّل النص، واختر الإعدادات بنفسك ثم اضغط «انشر».',
    loading: 'جارٍ التحقق من حساب تيك توك...', loadErr: 'تعذّر جلب بيانات تيك توك.', refresh: 'تحديث',
    postingTo: 'سيُنشر الفيديو على حساب تيك توك هذا', creatorErr: 'لا يسمح تيك توك حاليًا بالنشر من هذا الحساب. حاول لاحقًا.',
    settings: 'إعدادات النشر (لكل الفيديوهات)',
    privacy: 'من يمكنه مشاهدة هذا الفيديو', privacyPick: 'اختر…', privacyHint: 'لا يوجد اختيار افتراضي — عليك أن تختار.',
    interactions: 'السماح للمستخدمين بـ', comment: 'التعليق', duet: 'الثنائي', stitch: 'الدمج', offInApp: 'معطّل في إعدادات تيك توك',
    disclose: 'الإفصاح عن محتوى الفيديو', discloseHint: 'فعّله إن كان الفيديو يروّج لسلع أو خدمات مقابل شيء ذي قيمة. قد يروّج الفيديو لك أو لطرف ثالث أو لكليهما.',
    // lang-ok[Brand,Organic]: TikTok-un rəsmi təsnifat adı
    yourBrand: 'علامتك التجارية', yourBrandHint: 'أنت تروّج لنفسك أو لعملك الخاص. سيُصنَّف الفيديو «Brand Organic».',
    // lang-ok[Branded,Content]: TikTok-un rəsmi təsnifat adı
    branded: 'محتوى ممول', brandedHint: 'أنت تروّج لعلامة أخرى أو لطرف ثالث. سيُصنَّف الفيديو «Branded Content».',
    labelPromo: 'ستُوسم صورتك/الفيديو بـ «محتوى ترويجي»', labelPaid: 'ستُوسم صورتك/الفيديو بـ «شراكة مدفوعة»',
    needDisclosure: 'عليك أن تبيّن هل يروّج محتواك لك أو لطرف ثالث أو لكليهما',
    brandedPrivate: 'لا يمكن ضبط ظهور المحتوى الممول على «أنا فقط».',
    declMusic: 'بالنشر، فإنك توافق على {music} في تيك توك', declBranded: 'بالنشر، فإنك توافق على {bc} و{music} في تيك توك',
    // lang-ok: الأسماء الرسمية لوثائق تيك توك
    music: 'تأكيد استخدام الموسيقى (Music Usage Confirmation)', bc: 'سياسة المحتوى الممول (Branded Content Policy)',
    caption: 'العنوان والنص (يمكنك تعديله)', duration: 'المدة', tooLong: 'هذا الفيديو أطول مما يسمح به هذا الحساب ({max} ث) — لا يمكن نشره.',
    post: 'انشر', postAll: 'انشر الكل', posting: 'جارٍ الإرسال…', chosen: 'الظهور المختار',
    sent: 'أُرسل إلى تيك توك. قد تستغرق المعالجة بضع دقائق، وقد يتأخر ظهور الفيديو في الملف الشخصي. تُحدَّث الحالة هنا.',
    none: 'لا يوجد فيديو جاهز لهذا اليوم بعد.',
    errs: { privacy_required: 'اختر من يمكنه مشاهدة الفيديو.', privacy_not_allowed: 'هذا الظهور غير متاح لهذا الحساب — حدّث الصفحة.', comment_disabled: 'التعليقات معطّلة في إعدادات الحساب.', duet_disabled: 'الثنائي معطّل في إعدادات الحساب.', stitch_disabled: 'الدمج معطّل في إعدادات الحساب.', disclosure_required: 'اختر خيارًا واحدًا على الأقل في الإفصاح.', branded_private: 'لا يمكن أن يكون المحتوى الممول خاصًا.', bad_caption: 'النص طويل جدًا أو يحتوي على رموز غير صالحة.', duration_too_long: 'الفيديو طويل جدًا.', already: 'أُرسل هذا الفيديو من قبل.', reel_missing: 'لم يُعثر على ملف الفيديو.', creator_unavailable: 'تعذّر التحقق من حساب تيك توك — حاول بعد قليل.', rate_limited: 'محاولات كثيرة — انتظر قليلًا.', default: 'لم يبدأ النشر.' },
  },
}
const MUSIC_URL = 'https://www.tiktok.com/legal/page/global/music-usage-confirmation/en'
const BC_URL = 'https://www.tiktok.com/legal/page/global/bc-policy/en'
const LIVE = ['claimed', 'processing']

const fmtTime = (ms, lang) => {
  if (!ms) return ''
  try { return fmtDateL(ms, lang, { dateStyle: 'medium', timeStyle: 'short' }) } catch { return new Date(ms).toISOString().slice(0, 16) }
}
// Qoşulmadan qayıdış: ?tiktok=<nəticə> (server/tiktok.js → callback)
const RESULTS = ['connected', 'denied', 'bad_state', 'exchange_failed', 'scope_missing', 'bad_request', 'error']
function readResult() {
  try {
    const v = new URLSearchParams(window.location.search).get('tiktok')
    return RESULTS.includes(v) ? v : null
  } catch { return null }
}

export default function TikTokManager({ superAdmin = false }) {
  const { lang } = useLang()
  const l = pickUi(T, lang, 'en')
  const [result] = useState(readResult)
  const [apiOpen, setApiOpen] = useState(Boolean(result))        // TikTok-dan qayıdanda nəticə görünsün

  return (
    <div data-testid="admin-tiktok">
      <AdminHeader icon="tiktok" title={l.title} sub={l.lead} />
      {result && (result === 'connected' ? <p className="rt-note" role="status" data-testid="tt-result">{l.results[result]}</p> : <AdminAlert>{l.results[result]}</AdminAlert>)}
      <TikTokManual />
      <details className="admin-section tt-api" open={apiOpen} onToggle={(e) => setApiOpen(e.currentTarget.open)} data-testid="tt-api">
        <summary data-testid="tt-api-toggle">{l.api}</summary>
        <p className="admin-section-lead" data-testid="tt-audit">{l.audit}</p>
        {apiOpen && <Api l={l} lang={lang} superAdmin={superAdmin} />}
      </details>
    </div>
  )
}

/** Köhnə API bağlantısı (docs/TIKTOK.md) — yalnız bölmə açılanda yüklənir (Approval TikTok-a sorğu göndərir). */
function Api({ l, lang, superAdmin }) {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => {
    setFailed(false)
    return apiFetch('/api/admin/tiktok', { admin: true }).then(setData).catch(() => { setFailed(true); setData(null) })
  }, [])
  useEffect(() => { load() }, [load])
  return (
    <>
      {failed && <AdminAlert>{l.loadErr}</AdminAlert>}
      {!data && !failed && <AdminEmpty icon="tiktok" busy>{l.loading}</AdminEmpty>}
      {data && <Status l={l} lang={lang} data={data} superAdmin={superAdmin} onChange={load} />}
      {data && data.enabled && data.mode === 'direct' && data.approval && superAdmin && data.connected && !data.authError && (
        <Approval l={l} a={pickUi(AP, lang, 'en')} data={data} onDone={load} />
      )}
      {data && data.enabled && (Array.isArray(data.slots)
        ? <Slots l={l} data={data} superAdmin={superAdmin} onDone={load} />
        : <Today l={l} data={data} superAdmin={superAdmin} onDone={load} />)}
      {data && data.enabled && <Recent l={l} lang={lang} posts={data.posts} />}
    </>
  )
}

function Status({ l, lang, data, superAdmin, onChange }) {
  const [msg, setMsg] = useState(null)
  const on = data.enabled && data.connected && !data.authError
  const tok = data.token
  const disconnect = () => {
    setMsg(null)
    apiFetch('/api/admin/tiktok/disconnect', { method: 'POST', admin: true, body: { confirm: true } })
      .then(() => { setMsg({ ok: true, text: l.disconnected }); onChange() })
      .catch(() => setMsg({ ok: false, text: l.results.error }))
  }
  return (
    <section className="admin-section" aria-label={l.status}>
      <SectionTitle icon="tiktok" tone={on ? undefined : 'neutral'}>{l.status}: {on ? l.on : l.off}</SectionTitle>
      {!data.enabled && data.reason && <p className="admin-section-lead" data-testid="tt-reason">{l.reasons[data.reason] || data.reason}</p>}
      {data.enabled && (
        <dl className="ig-facts">
          <div><dt>{l.mode}</dt><dd>{l.modes[data.mode] || data.mode}</dd></div>
          {data.mode === 'direct' && data.privacy && <div><dt>{l.privacy}</dt><dd>{l.privacies[data.privacy] || data.privacy}</dd></div>}
          <div><dt>{l.time}</dt><dd>{Array.isArray(data.slots) ? data.slots.map((s) => s.time || l.slotOff).join(' · ') : data.time} <span className="rt-note">({data.timezone})</span></dd></div>
          {data.pending && <div><dt>{l.pending}</dt><dd data-testid="tt-pending">{data.pending.count} / {data.pending.max}</dd></div>}
          <div><dt>{l.account}</dt><dd data-testid="tt-account">{data.connected ? `${l.connectedAs}${data.account && data.account.name ? ` · ${data.account.name}` : ''}` : l.notConnected}</dd></div>
          {tok && tok.refreshExpiresAt && <div><dt>{l.refreshUntil}</dt><dd>{fmtTime(tok.refreshExpiresAt, lang)}</dd></div>}
        </dl>
      )}
      {data.authError && <AdminAlert>{l.authError}</AdminAlert>}
      {tok && !tok.scopeOk && !data.authError && <AdminAlert>{l.scopeMissing}</AdminAlert>}
      {tok && tok.refreshSoon && !data.authError && <p className="admin-section-lead">{l.refreshSoon}</p>}
      {data.enabled && superAdmin && (
        <>
          <p className="admin-section-lead">{l.connectLead}</p>
          <div className="ig-row">
            <button type="button" className="ui-btn ui-btn--primary" onClick={() => window.location.assign('/api/tiktok/connect')} data-testid="tt-connect">
              {data.connected ? l.reconnect : l.connect}
            </button>
            {data.connected && <Confirm t={{ confirm: l.disconnectAsk, yes: l.yes, cancel: l.cancel }} label={l.disconnect} testId="tt-disconnect" onYes={disconnect} />}
          </div>
          {msg && (msg.ok ? <p className="rt-note" role="status">{msg.text}</p> : <AdminAlert>{msg.text}</AdminAlert>)}
        </>
      )}
    </section>
  )
}

function Today({ l, data, superAdmin, onDone }) {
  const { file: f, post: p } = data.today
  const [msg, setMsg] = useState(null)
  const [copied, setCopied] = useState(false)
  const caption = (p && p.caption) || null
  const canPost = superAdmin && !data.approval && data.connected && !data.authError && f && !p
  const go = () => {
    setMsg(null)
    apiFetch('/api/admin/tiktok/post', { method: 'POST', admin: true, body: { confirm: true } })
      .then(() => { setMsg({ ok: true, text: l.postSent }); setTimeout(onDone, 5000) })
      .catch(() => setMsg({ ok: false, text: l.postErr }))
  }
  const copy = () => {
    try { navigator.clipboard.writeText(caption).then(() => setCopied(true), () => {}) } catch { /* */ }
  }
  return (
    <section className="admin-section" aria-label={l.today} data-testid="tt-today">
      <SectionTitle icon="play">{l.today}</SectionTitle>
      <dl className="ig-facts">
        <div><dt>{l.file}</dt><dd data-testid="tt-file">{data.today.date} — {f ? `${l.ready} · ${f.ref} · ${(f.durationMs / 1000).toFixed(1)} s · ${(f.size / 1048576).toFixed(1)} MB` : l.missing}</dd></div>
        <div><dt>{l.upload}</dt><dd>{p ? <>{l.st[p.status] || p.status}{p.error && p.status !== 'published' && p.status !== 'sent' ? <span className="rt-note"> · {p.error}</span> : null}</> : l.notYet}</dd></div>
      </dl>
      {caption && (
        <div>
          <h3 className="ig-caption-title">{l.caption}</h3>
          {data.mode === 'inbox' && <p className="admin-section-lead">{l.captionInbox}</p>}
          <pre className="ig-caption" dir="auto" data-testid="tt-caption">{caption}</pre>
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={copy}>{copied ? l.copied : l.copy}</button>
        </div>
      )}
      {canPost && (
        <div className="ig-row">
          <Confirm t={{ confirm: l.postAsk, yes: l.yes, cancel: l.cancel }} label={l.postNow} icon="send" testId="tt-post" onYes={go} />
        </div>
      )}
      {msg && (msg.ok ? <p className="rt-note" role="status">{msg.text}</p> : <AdminAlert>{msg.text}</AdminAlert>)}
    </section>
  )
}

/** 3 yuva (server/tiktok.js status().slots): vaxt, növ, fayl, göndəriş, caption + Kopyala, "İndi göndər". */
function Slots({ l, data, superAdmin, onDone }) {
  const full = data.pending && data.pending.count >= data.pending.max
  return (
    <section className="admin-section" aria-label={l.slotsTitle} data-testid="tt-today">
      <SectionTitle icon="play">{l.slotsTitle} <span className="rt-note">({data.today.date})</span></SectionTitle>
      {full && <AdminAlert>{l.pendingFull}</AdminAlert>}
      {data.slots.map((s) => <SlotRow key={s.key} l={l} s={s} data={data} superAdmin={superAdmin} onDone={onDone} />)}
    </section>
  )
}

function SlotRow({ l, s, data, superAdmin, onDone }) {
  const [msg, setMsg] = useState(null)
  const [copied, setCopied] = useState(false)
  const { file: f, post: p } = s
  const caption = (p && p.caption) || null
  // Təsdiq axınında (direct) env ayarları ilə "İndi göndər" yoxdur — dərc yalnız "Bu günün TikTok videoları" ekranından
  const canPost = superAdmin && !data.approval && s.time && data.connected && !data.authError && f && !p
  const go = () => {
    setMsg(null)
    apiFetch('/api/admin/tiktok/post', { method: 'POST', admin: true, body: { confirm: true, slot: s.key } })
      .then(() => { setMsg({ ok: true, text: l.postSent }); setTimeout(onDone, 5000) })
      .catch(() => setMsg({ ok: false, text: l.postErr }))
  }
  const copy = () => {
    try { navigator.clipboard.writeText(caption).then(() => setCopied(true), () => {}) } catch { /* */ }
  }
  const what = f ? `${l.ready} · ${f.ref || f.item || ''} · ${(f.durationMs / 1000).toFixed(1)} s · ${(f.size / 1048576).toFixed(1)} MB` : l.missing
  return (
    <div data-testid={`tt-slot-${s.key}`}>
      <h3 className="ig-caption-title">{s.time || l.slotOff} — {l.kinds[s.kind] || s.kind}</h3>
      <dl className="ig-facts">
        <div><dt>{l.file}</dt><dd>{what}</dd></div>
        <div><dt>{l.upload}</dt><dd>{p ? <>{l.st[p.status] || p.status}{p.error && p.status !== 'published' && p.status !== 'sent' ? <span className="rt-note"> · {p.error}</span> : null}</> : l.notYet}</dd></div>
      </dl>
      {caption && (
        <div>
          {data.mode === 'inbox' && <p className="admin-section-lead">{l.captionInbox}</p>}
          <pre className="ig-caption" dir="auto" data-testid={`tt-caption-${s.key}`}>{caption}</pre>
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={copy}>{copied ? l.copied : l.copy}</button>
        </div>
      )}
      {canPost && (
        <div className="ig-row">
          <Confirm t={{ confirm: l.postAskSlot, yes: l.yes, cancel: l.cancel }} label={l.postNow} icon="send" testId={`tt-post-${s.key}`} onYes={go} />
        </div>
      )}
      {msg && (msg.ok ? <p className="rt-note" role="status">{msg.text}</p> : <AdminAlert>{msg.text}</AdminAlert>)}
    </div>
  )
}

/** Bəyannamə (dərc düyməsindən əvvəl): yalnız musiqi və ya — brend məzmunu seçilibsə — brend siyasəti + musiqi, keçidlərlə. */
function Declaration({ a, branded }) {
  const parts = (branded ? a.declBranded : a.declMusic).split(/(\{music\}|\{bc\})/)
  return (
    <p className="tt-ap-decl" data-testid="tt-ap-decl">
      {parts.map((p, i) => (p === '{music}'
        ? <a key={i} href={MUSIC_URL} target="_blank" rel="noopener noreferrer">{a.music}</a>
        : p === '{bc}' ? <a key={i} href={BC_URL} target="_blank" rel="noopener noreferrer">{a.bc}</a> : p))}
    </p>
  )
}

/**
 * "Bu günün TikTok videoları" — TikTok Content Sharing Guidelines (Direct Post) üzrə təsdiq ekranı:
 * təzə creator_info (ad, avatar), görünmə seçimi (susmaya görə YOX), qarşılıqlı əlaqə (işarəsiz; hesabda bağlıdırsa boz),
 * kommersiya açıqlaması (susmaya görə bağlı), bəyannamə, önizləmə, redaktə olunan mətn, vəziyyət izlənməsi.
 * Server (POST /api/admin/tiktok/publish) eyni qaydaları təzə creator_info ilə yenidən yoxlayır.
 */
function Approval({ l, a, data, onDone }) {
  const [ap, setAp] = useState(null)
  const [loadErr, setLoadErr] = useState(null)
  const [privacy, setPrivacy] = useState('')
  const [allow, setAllow] = useState({ comment: false, duet: false, stitch: false })
  const [commercial, setCommercial] = useState(false)
  const [yourBrand, setYourBrand] = useState(false)
  const [branded, setBranded] = useState(false)
  const [captions, setCaptions] = useState({})
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [watch, setWatch] = useState(false)
  const load = useCallback(() => {
    setLoadErr(null)
    return apiFetch('/api/admin/tiktok/approval', { admin: true })
      .then((d) => {
        setAp(d)
        setCaptions((prev) => Object.fromEntries((d.items || []).map((it) => [it.slot, typeof prev[it.slot] === 'string' ? prev[it.slot] : (it.caption || '')])))
      })
      .catch((e) => { setAp(null); setLoadErr((e && e.code) || 'error') })
  }, [])
  useEffect(() => { load() }, [load])

  const live = (slot) => {
    const s = Array.isArray(data.slots) ? data.slots.find((x) => x.key === slot) : null
    return s ? s.post : null
  }
  const statusOf = (it) => { const p = live(it.slot); return p ? p.status : it.status }
  const approvable = (it) => { const st = statusOf(it); return !st || st === 'ready' || st === 'failed' }
  const items = ap ? ap.items || [] : []
  const anyLive = items.some((it) => LIVE.includes(statusOf(it)))
  // Dərcdən sonra vəziyyəti izlə (yalnız öz serverimizin statusu — TikTok-a əlavə sorğu yoxdur)
  useEffect(() => {
    if (!watch && !anyLive) return undefined
    const id = setInterval(() => { onDone() }, 8000)
    const stop = setTimeout(() => setWatch(false), 10 * 60e3)
    return () => { clearInterval(id); clearTimeout(stop) }
  }, [watch, anyLive, onDone])

  const ci = ap && ap.creator
  const max = (ap && ap.captionMax) || 2200
  const formErr = !privacy ? 'privacy_required'
    : commercial && !yourBrand && !branded ? 'disclosure_required'
      : commercial && branded && privacy === 'SELF_ONLY' ? 'branded_private' : null
  const canPost = (it) => Boolean(ci) && !ap.creatorError && !formErr && !busy && approvable(it) && it.durationOk && (captions[it.slot] || '').length <= max
  const ready = items.filter(canPost)

  const publish = (slots) => {
    setMsg(null)
    setBusy(true)
    const body = {
      confirm: true, slots,
      captions: Object.fromEntries(slots.map((s) => [s, captions[s] || ''])),
      choice: {
        privacy, allowComment: allow.comment && !ci.commentDisabled, allowDuet: allow.duet && !ci.duetDisabled, allowStitch: allow.stitch && !ci.stitchDisabled,
        commercial, yourBrand: commercial && yourBrand, brandedContent: commercial && branded,
      },
    }
    apiFetch('/api/admin/tiktok/publish', { method: 'POST', admin: true, body })
      .then(() => { setMsg({ ok: true, text: a.sent }); setWatch(true); onDone() })
      .catch((e) => setMsg({ ok: false, text: a.errs[e && e.code] || a.errs.default }))
      .finally(() => setBusy(false))
  }
  const label = commercial ? (branded ? a.labelPaid : yourBrand ? a.labelPromo : null) : null
  const postTitle = formErr === 'disclosure_required' ? a.needDisclosure : formErr ? a.errs[formErr] : undefined

  return (
    <section className="admin-section" aria-label={a.title} data-testid="tt-approval">
      <SectionTitle icon="send">{a.title} {ap && <span className="rt-note">({ap.day})</span>}</SectionTitle>
      <p className="admin-section-lead">{a.lead}</p>
      {!ap && !loadErr && <AdminEmpty icon="tiktok" busy>{a.loading}</AdminEmpty>}
      {loadErr && <AdminAlert>{a.errs[loadErr] || a.loadErr}</AdminAlert>}
      {ap && (
        <>
          {ci && (
            <div className="tt-ap-creator" data-testid="tt-ap-creator">
              {ci.avatarUrl && <img className="tt-ap-avatar" src={ci.avatarUrl} alt="" referrerPolicy="no-referrer" width="48" height="48" />}
              <div>
                <span className="rt-note">{a.postingTo}</span>
                <strong data-testid="tt-ap-nickname">{ci.nickname || ci.username}</strong>
                {ci.username && <span className="rt-note">@{ci.username}</span>}
              </div>
            </div>
          )}
          {ap.creatorError && <AdminAlert>{a.creatorErr}</AdminAlert>}
          <div className="ig-row"><button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={load} data-testid="tt-ap-refresh">{a.refresh}</button></div>
          {ci && !ap.creatorError && (
            <fieldset className="tt-ap-settings">
              <legend>{a.settings}</legend>
              <div className="admin-input-group">
                <label className="admin-input-label" htmlFor="tt-ap-privacy">{a.privacy}</label>
                <select id="tt-ap-privacy" className="admin-input" value={privacy} onChange={(e) => setPrivacy(e.target.value)} data-testid="tt-ap-privacy" aria-describedby="tt-ap-privacy-hint">
                  <option value="" disabled>{a.privacyPick}</option>
                  {ci.privacyOptions.map((p) => {
                    const off = p === 'SELF_ONLY' && commercial && branded
                    return <option key={p} value={p} disabled={off} title={off ? a.brandedPrivate : undefined}>{l.privacies[p] || p}</option>
                  })}
                </select>
                <span id="tt-ap-privacy-hint" className="tt-ap-hint">{commercial && branded ? a.brandedPrivate : a.privacyHint}</span>
              </div>
              <div role="group" aria-label={a.interactions}>
                <span className="admin-input-label">{a.interactions}</span>
                <div className="tt-ap-checks">
                  {[['comment', ci.commentDisabled], ['duet', ci.duetDisabled], ['stitch', ci.stitchDisabled]].map(([k, off]) => (
                    <label key={k} className={`tt-ap-check${off ? ' tt-ap-check--off' : ''}`} title={off ? a.offInApp : undefined}>
                      <input type="checkbox" checked={!off && allow[k]} disabled={off} onChange={(e) => setAllow((x) => ({ ...x, [k]: e.target.checked }))} data-testid={`tt-ap-${k}`} />
                      <span>{a[k]}{off && <span className="tt-ap-hint">{a.offInApp}</span>}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <AdminSwitch id="tt-ap-disclose" label={a.disclose} checked={commercial} onChange={(v) => { setCommercial(v); if (!v) { setYourBrand(false); setBranded(false) } }} />
                <span className="tt-ap-hint">{a.discloseHint}</span>
                {commercial && (
                  <div className="tt-ap-sub" data-testid="tt-ap-disclosure">
                    <label className="tt-ap-check">
                      <input type="checkbox" checked={yourBrand} onChange={(e) => setYourBrand(e.target.checked)} data-testid="tt-ap-yourbrand" />
                      <span>{a.yourBrand}<span className="tt-ap-hint">{a.yourBrandHint}</span></span>
                    </label>
                    <label className={`tt-ap-check${privacy === 'SELF_ONLY' ? ' tt-ap-check--off' : ''}`} title={privacy === 'SELF_ONLY' ? a.brandedPrivate : undefined}>
                      <input type="checkbox" checked={branded && privacy !== 'SELF_ONLY'} disabled={privacy === 'SELF_ONLY'} onChange={(e) => setBranded(e.target.checked)} data-testid="tt-ap-branded" />
                      <span>{a.branded}<span className="tt-ap-hint">{privacy === 'SELF_ONLY' ? a.brandedPrivate : a.brandedHint}</span></span>
                    </label>
                    {label && <p className="rt-note" role="status" data-testid="tt-ap-label">{label}</p>}
                    {!yourBrand && !branded && <p className="tt-ap-hint" role="status">{a.needDisclosure}</p>}
                  </div>
                )}
              </div>
            </fieldset>
          )}
          {!items.length && <AdminEmpty icon="tiktok">{a.none}</AdminEmpty>}
          {items.length > 0 && (
            <div className="tt-ap-items">
              {items.map((it) => {
                const st = statusOf(it)
                const p = live(it.slot)
                const err = p ? p.error : it.error
                const chosen = (p && p.privacy) || it.privacy
                return (
                  <article key={it.slot} className="tt-ap-item" data-testid={`tt-ap-item-${it.slot}`}>
                    <h3 className="ig-caption-title">{it.time ? `${it.time} — ` : ''}{l.kinds[it.kind] || it.kind}{it.ref ? ` · ${it.ref}` : ''}</h3>
                    <video className="tt-ap-video" controls preload="metadata" playsInline src={`/api/admin/tiktok/video/${encodeURIComponent(it.file)}`} aria-label={`${l.kinds[it.kind] || it.kind} — ${it.file}`} />
                    <dl className="ig-facts">
                      <div><dt>{a.duration}</dt><dd>{(it.durationMs / 1000).toFixed(1)} s</dd></div>
                      <div><dt>{l.upload}</dt><dd data-testid={`tt-ap-status-${it.slot}`}>{st ? (l.st[st] || st) : l.notYet}{err && st !== 'published' ? <span className="rt-note"> · {err}</span> : null}</dd></div>
                      {chosen && <div><dt>{a.chosen}</dt><dd>{l.privacies[chosen] || chosen}</dd></div>}
                    </dl>
                    {!it.durationOk && ci && <AdminAlert>{a.tooLong.replace('{max}', String(ci.maxSec))}</AdminAlert>}
                    {approvable(it) && (
                      <>
                        <div className="admin-input-group">
                          <label className="admin-input-label" htmlFor={`tt-ap-cap-${it.slot}`}>{a.caption}</label>
                          <textarea id={`tt-ap-cap-${it.slot}`} className="admin-input tt-ap-caption" dir="auto" maxLength={max} value={captions[it.slot] || ''}
                            onChange={(e) => { const v = e.target.value; setCaptions((x) => ({ ...x, [it.slot]: v })) }} data-testid={`tt-ap-caption-${it.slot}`} />
                          <span className="admin-hint admin-hint--end">{(captions[it.slot] || '').length} / {max}</span>
                        </div>
                        <Declaration a={a} branded={commercial && branded} />
                        <div className="ig-row">
                          <button type="button" className="ui-btn ui-btn--primary" disabled={!canPost(it)} title={postTitle} onClick={() => publish([it.slot])} data-testid={`tt-ap-post-${it.slot}`}>
                            {busy ? a.posting : a.post}
                          </button>
                        </div>
                      </>
                    )}
                  </article>
                )
              })}
            </div>
          )}
          {items.filter(approvable).length > 1 && ci && !ap.creatorError && (
            <>
              <Declaration a={a} branded={commercial && branded} />
              <div className="ig-row">
                <button type="button" className="ui-btn ui-btn--primary" disabled={ready.length < 1 || busy} title={postTitle} onClick={() => publish(ready.map((it) => it.slot))} data-testid="tt-ap-post-all">
                  {busy ? a.posting : `${a.postAll} (${ready.length})`}
                </button>
              </div>
            </>
          )}
          {msg && (msg.ok ? <p className="rt-note" role="status" data-testid="tt-ap-msg">{msg.text}</p> : <AdminAlert>{msg.text}</AdminAlert>)}
        </>
      )}
    </section>
  )
}

function Recent({ l, lang, posts }) {
  return (
    <section className="admin-section" aria-label={l.recent}>
      <SectionTitle icon="list">{l.recent}</SectionTitle>
      {!posts.length && <AdminEmpty icon="tiktok">{l.none}</AdminEmpty>}
      {posts.length > 0 && (
        <div className="ig-table-wrap">
          <table className="ig-table">
            <tbody>
              {posts.map((p) => (
                <tr key={`${p.day}-${p.slot || 'ayah'}`}>
                  <td>{p.day}</td>
                  <td>{p.kind ? `${l.kinds[p.kind] || p.kind} · ` : ''}{l.modeShort[p.mode] || p.mode}{p.item ? <span className="rt-note"> · {p.item}</span> : null}</td>
                  <td>{l.st[p.status] || p.status}{p.error && p.status !== 'published' && p.status !== 'sent' ? <span className="rt-note"> · {p.error}</span> : null}</td>
                  <td className="rt-note">{fmtTime(p.updated_at, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
