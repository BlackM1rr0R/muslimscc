// ═══════════════════════════════════════════════════════
// Admin: YouTube Shorts və Pinterest (server/youtube.js, server/pinterest.js; docs/YOUTUBE.md, docs/PINTEREST.md)
//
// Hər ikisi susmaya görə SÖNÜLÜDÜR (api.env-də açarlar yoxdursa yalnız səbəb göstərilir). Vəziyyət — admin+, əməllər — baş admin.
//   YouTube:   GET /api/admin/youtube · POST .../upload { slot, title, description, privacy } · POST .../auto { on, privacy } · POST .../disconnect
//   Pinterest: GET /api/admin/pinterest · GET .../boards (canlı) · GET .../cards · GET .../card/:slot · POST .../publish { boardId, pins } · POST .../disconnect
// Qaydalar: YouTube — başlıq, təsvir və görünməni istifadəçi seçir; Pinterest — hər pini istifadəçi özü seçir (planlayıcı yoxdur).
// Qoşulmadan qayıdış: ?social=<şəbəkə>.<nəticə>. Token və açarlar heç vaxt brauzerə gəlmir.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { apiFetch } from '../../api/http'
import { AdminHeader, AdminEmpty, AdminAlert, SectionTitle } from './AdminUi'
import { Confirm } from '../community/CommunityUi'
import '../../styles/ReadTogether.css'

const T = {
  az: {
    title: 'YouTube və Pinterest', lead: 'Günün videoları və kartları saytın öz hesablarında paylaşılır — yalnız saytın açıq məzmunu, mənbəsi ilə.',
    loading: 'Yüklənir...', loadErr: 'Məlumatı yükləmək olmadı.', off: 'Sönülüdür', on: 'Açıqdır', status: 'Vəziyyət', account: 'Hesab', connected: 'Qoşulub', notConnected: 'Qoşulmayıb',
    reasons: { disabled: 'Serverdə açılmayıb', missing_credentials: 'Tətbiq açarları yoxdur', bad_format: 'Tətbiq açarı yararsızdır' }, guide: 'Qoşulma addımları:',
    connect: 'Hesabı qoş', reconnect: 'Yenidən qoş', disconnect: 'Hesabı ayır', disconnectAsk: 'Hesab ayrılsın?', yes: 'Bəli', cancel: 'Ləğv et',
    authError: 'Giriş qəbul edilmədi — hesabı yenidən qoşun.', scopeMissing: 'Lazımi icazə verilməyib — yenidən qoşun və bütün icazələri təsdiqləyin.',
    playlistsReconnect: 'Pleylistləri açmaq üçün YouTube-u yenidən qoşun (sonra avtomatik yükləməni yenidən açın).',
    captionsReconnect: 'Altyazılar və köhnə videoların yenilənməsi üçün YouTube-u yenidən qoşun (sonra avtomatik yükləməni yenidən açın).',
    seoTitle: 'Köhnə videoların başlıq və təsvirləri', seoLead: 'Əvvəl yüklənmiş film videolarına yeni başlıq, təsvir və açar sözlər verilir (gündə ən çox 20). Başlığını YouTube-da özünüz dəyişdiyiniz videolara toxunulmur.', seoStart: 'Yeniləməni başlat', seoStop: 'Dayandır', seoProgress: (u, k) => `Yeniləndi: ${u} · atlandı: ${k}`, seoDone: 'Hamısı yeniləndi.',
    vsTitle: 'Video statistikası', vsLead: 'Hər vaxt üçün: video 7 günlük olanda baxışların medianı. Yükləmə vaxtları avtomatik dəyişmir.', vsScope: 'Statistika əlçatmazdır — YouTube-u yenidən qoşun və bütün icazələri təsdiqləyin.', vsTime: 'Vaxt', vsVideos: 'Videolar', vsMedian: 'Baxış medianı', vsFew: 'Məlumat azdır', vsShort: 'Qısa video', vsLong: 'Uzun video', vsError: 'Son yoxlama alınmadı:',
    results: { connected: 'Hesab qoşuldu.', denied: 'İcazə verilmədi.', scope_missing: 'Qoşuldu, amma lazımi icazə verilmədi — yenidən qoşun.', bad_state: 'Qoşulma vaxtı keçib və ya başqa brauzerdə açılıb — yenidən cəhd edin.', error: 'Qoşulma alınmadı.' },
    kinds: { hadith: 'Hədis', dua: 'Dua', name: 'Allahın adı', ayah: 'Quran ayələri' }, missing: 'Bu gün üçün hələ hazır deyil.', none: 'hələ paylaşılmayıb',
    st: { claimed: 'Gedir', retry: 'Təkrar gözləyir', published: 'Paylaşılıb', failed: 'Alınmadı', unknown: 'Nəticə məlum deyil — təkrar etməzdən əvvəl hesabda yoxlayın' },
    privacy: 'Kimlər görə bilər', pick: 'Seçin…', priv: { public: 'Hamı', unlisted: 'Yalnız keçidi olanlar', private: 'Yalnız mən' },
    vTitle: 'Başlıq', vDesc: 'Təsvir', upload: 'YouTube-a yüklə', uploadAsk: 'Video YouTube-a yüklənsin?', watch: 'YouTube-da aç', sent: 'Göndərildi — nəticə bir azdan burada görünəcək.',
    auto: 'Hər gün avtomatik yüklə', autoLead: 'Açıq olanda yeni animasiyalı film hazır olanda gündə bir dəfə seçdiyiniz görünmə ilə yüklənir. İstədiyiniz vaxt söndürə bilərsiniz.', autoOn: 'Avtomatik yükləmə açıqdır', autoStart: 'Avtomatik yükləməni aç', autoStop: 'Avtomatik yükləməni söndür',
    terms: 'Yükləməklə YouTube-un istifadə şərtləri ilə razılaşırsınız.', termsLink: 'YouTube şərtləri', privacyLink: 'Google məxfilik siyasəti',
    board: 'Lövhə', boardsErr: 'Lövhələri yükləmək olmadı.', noBoards: 'Lövhə yoxdur — əvvəlcə Pinterest-də yaradın.', showCards: 'Bu günün kartlarını göstər', choose: 'Bu pini paylaş', link: 'Keçid', publish: 'Seçilənləri paylaş', publishAsk: 'Seçilmiş pinlər paylaşılsın?',
    trial: 'Sınaq rejimi: pinləri yalnız siz görürsünüz.', pinRule: 'Pinterest qaydası: hər pini özünüz seçirsiniz, avtomatik paylaşım yoxdur.',
    errs: { scope_missing: 'Əvvəlcə YouTube-u yenidən qoşun.', privacy_required: 'Videonu kimlərin görə biləcəyini seçin.', bad_title: 'Başlıq boş, çox uzun və ya icazəsiz simvolludur.', bad_description: 'Təsvir çox uzundur və ya icazəsiz simvol var.', bad_text: 'Mətn çox uzundur və ya başlıq boşdur.', board_required: 'Lövhə seçin.', already: 'Bu artıq paylaşılıb.', video_missing: 'Video hələ hazır deyil.', rate_limited: 'Çox tez-tez — bir az gözləyin.', default: 'Alınmadı — bir az sonra yenidən cəhd edin.' },
  },
  en: {
    title: 'YouTube and Pinterest', lead: 'The videos and cards of the day are shared on the site’s own accounts — only the site’s public content, with its source.',
    loading: 'Loading...', loadErr: 'Could not load the data.', off: 'Off', on: 'On', status: 'Status', account: 'Account', connected: 'Connected', notConnected: 'Not connected',
    reasons: { disabled: 'Not turned on on the server', missing_credentials: 'The app keys are missing', bad_format: 'The app key is invalid' }, guide: 'Setup steps:',
    connect: 'Connect account', reconnect: 'Reconnect', disconnect: 'Disconnect account', disconnectAsk: 'Disconnect the account?', yes: 'Yes', cancel: 'Cancel',
    authError: 'The sign-in was rejected — connect the account again.', scopeMissing: 'A required permission was not granted — reconnect and approve all permissions.',
    playlistsReconnect: 'Reconnect YouTube to enable playlists (then turn automatic upload back on).',
    captionsReconnect: 'Reconnect YouTube to enable subtitles and updating older videos (then turn automatic upload back on).',
    seoTitle: 'Titles and descriptions of older videos', seoLead: 'Older film uploads get the new title, description and tags (at most 20 a day). Videos whose title you changed on YouTube are left alone.', seoStart: 'Start updating', seoStop: 'Stop', seoProgress: (u, k) => `Updated: ${u} · skipped: ${k}`, seoDone: 'All done.',
    vsTitle: 'Video statistics', vsLead: 'For each time: the median number of views when a video is 7 days old. Upload times do not change automatically.', vsScope: 'Statistics are unavailable — reconnect YouTube and approve all permissions.', vsTime: 'Time', vsVideos: 'Videos', vsMedian: 'Median views', vsFew: 'Not enough data', vsShort: 'Short video', vsLong: 'Long video', vsError: 'The last check failed:',
    results: { connected: 'The account is connected.', denied: 'Access was not granted.', scope_missing: 'Connected, but a required permission was not granted — reconnect.', bad_state: 'The connection expired or was opened in another browser — please try again.', error: 'The connection failed.' },
    kinds: { hadith: 'Hadith', dua: 'Dua', name: 'Name of Allah', ayah: 'Quran verses' }, missing: 'Not ready for today yet.', none: 'not shared yet',
    st: { claimed: 'In progress', retry: 'Waiting to retry', published: 'Shared', failed: 'Failed', unknown: 'The result is unknown — check the account before trying again' },
    privacy: 'Who can see it', pick: 'Select…', priv: { public: 'Everyone', unlisted: 'Only people with the link', private: 'Only me' },
    vTitle: 'Title', vDesc: 'Description', upload: 'Upload to YouTube', uploadAsk: 'Upload the video to YouTube?', watch: 'Open on YouTube', sent: 'Sent — the result will appear here shortly.',
    auto: 'Upload automatically every day', autoLead: 'When on, a new animated film is uploaded once a day, when one is ready, with the visibility you chose. You can turn it off at any time.', autoOn: 'Automatic upload is on', autoStart: 'Turn on automatic upload', autoStop: 'Turn off automatic upload',
    terms: 'By uploading you agree to the YouTube Terms of Service.', termsLink: 'YouTube terms', privacyLink: 'Google privacy policy',
    board: 'Board', boardsErr: 'Could not load the boards.', noBoards: 'There are no boards — create one on Pinterest first.', showCards: 'Show today’s cards', choose: 'Share this Pin', link: 'Link', publish: 'Share selected', publishAsk: 'Share the selected Pins?',
    trial: 'Test mode: only you can see the Pins.', pinRule: 'Pinterest rule: you choose every Pin yourself; there is no automatic sharing.',
    errs: { scope_missing: 'Reconnect YouTube first.', privacy_required: 'Choose who can see the video.', bad_title: 'The title is empty, too long or has characters that are not allowed.', bad_description: 'The description is too long or has characters that are not allowed.', bad_text: 'The text is too long or the title is empty.', board_required: 'Choose a board.', already: 'This has already been shared.', video_missing: 'The video is not ready yet.', rate_limited: 'Too often — please wait a little.', default: 'It did not work — try again a little later.' },
  },
  ru: {
    title: 'YouTube и Pinterest', lead: 'Видео и карточки дня публикуются в собственных аккаунтах сайта — только открытые материалы сайта, с источником.',
    loading: 'Загрузка...', loadErr: 'Не удалось загрузить данные.', off: 'Выключено', on: 'Включено', status: 'Состояние', account: 'Аккаунт', connected: 'Подключён', notConnected: 'Не подключён',
    reasons: { disabled: 'Не включено на сервере', missing_credentials: 'Нет ключей приложения', bad_format: 'Неверный ключ приложения' }, guide: 'Шаги подключения:',
    connect: 'Подключить аккаунт', reconnect: 'Подключить заново', disconnect: 'Отключить аккаунт', disconnectAsk: 'Отключить аккаунт?', yes: 'Да', cancel: 'Отмена',
    authError: 'Вход отклонён — подключите аккаунт заново.', scopeMissing: 'Не выдано нужное разрешение — подключите заново и подтвердите все разрешения.',
    playlistsReconnect: 'Переподключите YouTube, чтобы включить плейлисты (затем снова включите автозагрузку).',
    captionsReconnect: 'Переподключите YouTube, чтобы включить субтитры и обновление старых видео (затем снова включите автозагрузку).',
    seoTitle: 'Заголовки и описания старых видео', seoLead: 'Ранее загруженные фильмы получают новые заголовок, описание и теги (не более 20 в день). Видео, заголовок которых вы изменили на YouTube, не трогаются.', seoStart: 'Начать обновление', seoStop: 'Остановить', seoProgress: (u, k) => `Обновлено: ${u} · пропущено: ${k}`, seoDone: 'Готово.',
    vsTitle: 'Статистика видео', vsLead: 'Для каждого времени: медиана просмотров, когда видео исполняется 7 дней. Время загрузки автоматически не меняется.', vsScope: 'Статистика недоступна — переподключите YouTube и подтвердите все разрешения.', vsTime: 'Время', vsVideos: 'Видео', vsMedian: 'Медиана просмотров', vsFew: 'Недостаточно данных', vsShort: 'Короткое видео', vsLong: 'Длинное видео', vsError: 'Последняя проверка не удалась:',
    results: { connected: 'Аккаунт подключён.', denied: 'Доступ не предоставлен.', scope_missing: 'Подключено, но нужное разрешение не выдано — подключите заново.', bad_state: 'Время подключения истекло или оно открыто в другом браузере — попробуйте ещё раз.', error: 'Подключиться не удалось.' },
    kinds: { hadith: 'Хадис', dua: 'Дуа', name: 'Имя Аллаха', ayah: 'Аяты Корана' }, missing: 'На сегодня ещё не готово.', none: 'ещё не опубликовано',
    st: { claimed: 'Отправляется', retry: 'Ждёт повтора', published: 'Опубликовано', failed: 'Не удалось', unknown: 'Результат неизвестен — проверьте аккаунт, прежде чем повторять' },
    privacy: 'Кто может видеть', pick: 'Выберите…', priv: { public: 'Все', unlisted: 'Только по ссылке', private: 'Только я' },
    vTitle: 'Заголовок', vDesc: 'Описание', upload: 'Загрузить на YouTube', uploadAsk: 'Загрузить видео на YouTube?', watch: 'Открыть на YouTube', sent: 'Отправлено — результат скоро появится здесь.',
    auto: 'Загружать автоматически каждый день', autoLead: 'Если включено, новый анимационный фильм загружается раз в день, когда он готов, с выбранной вами видимостью. Выключить можно в любой момент.', autoOn: 'Автоматическая загрузка включена', autoStart: 'Включить автоматическую загрузку', autoStop: 'Выключить автоматическую загрузку',
    terms: 'Загружая видео, вы соглашаетесь с условиями использования YouTube.', termsLink: 'Условия YouTube', privacyLink: 'Политика конфиденциальности Google',
    board: 'Доска', boardsErr: 'Не удалось загрузить доски.', noBoards: 'Досок нет — сначала создайте доску в Pinterest.', showCards: 'Показать карточки дня', choose: 'Опубликовать этот пин', link: 'Ссылка', publish: 'Опубликовать выбранные', publishAsk: 'Опубликовать выбранные пины?',
    trial: 'Тестовый режим: пины видите только вы.', pinRule: 'Правило Pinterest: каждый пин вы выбираете сами, автоматической публикации нет.',
    errs: { scope_missing: 'Сначала переподключите YouTube.', privacy_required: 'Выберите, кто может видеть видео.', bad_title: 'Заголовок пуст, слишком длинный или содержит недопустимые символы.', bad_description: 'Описание слишком длинное или содержит недопустимые символы.', bad_text: 'Текст слишком длинный или заголовок пуст.', board_required: 'Выберите доску.', already: 'Это уже опубликовано.', video_missing: 'Видео ещё не готово.', rate_limited: 'Слишком часто — подождите немного.', default: 'Не получилось — попробуйте чуть позже.' },
  },
  ar: {
    title: 'يوتيوب وبنترست', lead: 'تُنشر فيديوهات اليوم وبطاقاته على حسابات الموقع نفسه — محتوى الموقع العام فقط، مع مصدره.',
    loading: 'جارٍ التحميل...', loadErr: 'تعذّر تحميل البيانات.', off: 'متوقف', on: 'يعمل', status: 'الحالة', account: 'الحساب', connected: 'مرتبط', notConnected: 'غير مرتبط',
    reasons: { disabled: 'غير مفعّل على الخادم', missing_credentials: 'مفاتيح التطبيق غير موجودة', bad_format: 'مفتاح التطبيق غير صالح' }, guide: 'خطوات الربط:',
    connect: 'ربط الحساب', reconnect: 'إعادة الربط', disconnect: 'فصل الحساب', disconnectAsk: 'هل تريد فصل الحساب؟', yes: 'نعم', cancel: 'إلغاء',
    authError: 'رُفض تسجيل الدخول — أعد ربط الحساب.', scopeMissing: 'لم يُمنح إذن مطلوب — أعد الربط ووافق على كل الأذونات.',
    playlistsReconnect: 'أعد ربط YouTube لتفعيل قوائم التشغيل (ثم أعد تشغيل الرفع التلقائي).',
    captionsReconnect: 'أعد ربط YouTube لتفعيل الترجمة النصية وتحديث الفيديوهات السابقة (ثم أعد تشغيل الرفع التلقائي).',
    seoTitle: 'عناوين وأوصاف الفيديوهات السابقة', seoLead: 'تحصل الأفلام المرفوعة سابقًا على العنوان والوصف والوسوم الجديدة (20 في اليوم على الأكثر). لا تُمسّ الفيديوهات التي غيّرتَ عنوانها في YouTube.', seoStart: 'ابدأ التحديث', seoStop: 'إيقاف', seoProgress: (u, k) => `تم التحديث: ${u} · تم التخطي: ${k}`, seoDone: 'اكتمل التحديث.',
    vsTitle: 'إحصاءات الفيديو', vsLead: 'لكل وقت: وسيط عدد المشاهدات عندما يبلغ عمر الفيديو 7 أيام. لا تتغير أوقات الرفع تلقائيًا.', vsScope: 'الإحصاءات غير متاحة — أعد ربط يوتيوب ووافق على جميع الأذونات.', vsTime: 'الوقت', vsVideos: 'الفيديوهات', vsMedian: 'وسيط المشاهدات', vsFew: 'لا توجد بيانات كافية', vsShort: 'فيديو قصير', vsLong: 'فيديو طويل', vsError: 'تعذّر الفحص الأخير:',
    results: { connected: 'تم ربط الحساب.', denied: 'لم يُمنح الإذن.', scope_missing: 'تم الربط، لكن لم يُمنح إذن مطلوب — أعد الربط.', bad_state: 'انتهت مدة الربط أو فُتح في متصفح آخر — حاول مرة أخرى.', error: 'تعذّر الربط.' },
    kinds: { hadith: 'حديث', dua: 'دعاء', name: 'اسم من أسماء الله', ayah: 'آيات من القرآن' }, missing: 'غير جاهز لهذا اليوم بعد.', none: 'لم يُنشر بعد',
    st: { claimed: 'جارٍ الإرسال', retry: 'بانتظار إعادة المحاولة', published: 'نُشر', failed: 'لم ينجح', unknown: 'النتيجة غير معروفة — تحقق من الحساب قبل إعادة المحاولة' },
    privacy: 'من يمكنه المشاهدة', pick: 'اختر…', priv: { public: 'الجميع', unlisted: 'من لديه الرابط فقط', private: 'أنا فقط' },
    vTitle: 'العنوان', vDesc: 'الوصف', upload: 'الرفع إلى يوتيوب', uploadAsk: 'هل تريد رفع الفيديو إلى يوتيوب؟', watch: 'فتح على يوتيوب', sent: 'أُرسل — ستظهر النتيجة هنا بعد قليل.',
    auto: 'الرفع تلقائيًا كل يوم', autoLead: 'عند التفعيل يُرفع فيلم متحرك جديد مرة في اليوم، متى كان جاهزًا، بالظهور الذي اخترته. ويمكنك إيقافه في أي وقت.', autoOn: 'الرفع التلقائي مفعّل', autoStart: 'تفعيل الرفع التلقائي', autoStop: 'إيقاف الرفع التلقائي',
    terms: 'برفع الفيديو فإنك توافق على شروط خدمة يوتيوب.', termsLink: 'شروط يوتيوب', privacyLink: 'سياسة خصوصية غوغل',
    board: 'اللوحة', boardsErr: 'تعذّر تحميل اللوحات.', noBoards: 'لا توجد لوحات — أنشئ لوحة في بنترست أولًا.', showCards: 'عرض بطاقات اليوم', choose: 'انشر هذا الدبوس', link: 'الرابط', publish: 'نشر المحدد', publishAsk: 'هل تريد نشر الدبابيس المحددة؟',
    trial: 'وضع التجربة: لا يرى الدبابيس أحد سواك.', pinRule: 'قاعدة بنترست: تختار كل دبوس بنفسك، ولا يوجد نشر تلقائي.',
    errs: { scope_missing: 'أعد ربط YouTube أولًا.', privacy_required: 'اختر من يمكنه مشاهدة الفيديو.', bad_title: 'العنوان فارغ أو طويل جدًا أو يحتوي على رموز غير مسموح بها.', bad_description: 'الوصف طويل جدًا أو يحتوي على رموز غير مسموح بها.', bad_text: 'النص طويل جدًا أو العنوان فارغ.', board_required: 'اختر لوحة.', already: 'نُشر هذا من قبل.', video_missing: 'الفيديو غير جاهز بعد.', rate_limited: 'محاولات كثيرة — انتظر قليلًا.', default: 'لم ينجح ذلك — حاول بعد قليل.' },
  },
  tr: {
    title: 'YouTube ve Pinterest', lead: 'Günün videoları ve kartları sitenin kendi hesaplarında paylaşılır — yalnızca sitenin herkese açık içeriği, kaynağıyla.',
    loading: 'Yükleniyor...', loadErr: 'Veriler yüklenemedi.', off: 'Kapalı', on: 'Açık', status: 'Durum', account: 'Hesap', connected: 'Bağlı', notConnected: 'Bağlı değil',
    reasons: { disabled: 'Sunucuda açılmamış', missing_credentials: 'Uygulama anahtarları yok', bad_format: 'Uygulama anahtarı geçersiz' }, guide: 'Bağlantı adımları:',
    connect: 'Hesabı bağla', reconnect: 'Yeniden bağla', disconnect: 'Hesabın bağlantısını kes', disconnectAsk: 'Hesabın bağlantısı kesilsin mi?', yes: 'Evet', cancel: 'İptal',
    authError: 'Giriş reddedildi — hesabı yeniden bağlayın.', scopeMissing: 'Gerekli izin verilmedi — yeniden bağlayın ve tüm izinleri onaylayın.',
    playlistsReconnect: 'Oynatma listelerini etkinleştirmek için YouTube’u yeniden bağlayın (sonra otomatik yüklemeyi yeniden açın).',
    captionsReconnect: 'Altyazıları ve eski videoların güncellenmesini etkinleştirmek için YouTube’u yeniden bağlayın (sonra otomatik yüklemeyi yeniden açın).',
    seoTitle: 'Eski videoların başlık ve açıklamaları', seoLead: 'Daha önce yüklenen filmlere yeni başlık, açıklama ve etiketler verilir (günde en fazla 20). Başlığını YouTube’da kendiniz değiştirdiğiniz videolara dokunulmaz.', seoStart: 'Güncellemeyi başlat', seoStop: 'Durdur', seoProgress: (u, k) => `Güncellendi: ${u} · atlandı: ${k}`, seoDone: 'Hepsi güncellendi.',
    vsTitle: 'Video istatistikleri', vsLead: 'Her saat için: video 7 günlük olduğunda görüntülenmelerin medyanı. Yükleme saatleri otomatik değişmez.', vsScope: 'İstatistikler kullanılamıyor — YouTube’u yeniden bağlayın ve tüm izinleri onaylayın.', vsTime: 'Saat', vsVideos: 'Videolar', vsMedian: 'Medyan görüntülenme', vsFew: 'Yeterli veri yok', vsShort: 'Kısa video', vsLong: 'Uzun video', vsError: 'Son kontrol başarısız:',
    results: { connected: 'Hesap bağlandı.', denied: 'İzin verilmedi.', scope_missing: 'Bağlandı ama gerekli izin verilmedi — yeniden bağlayın.', bad_state: 'Bağlantının süresi doldu veya başka bir tarayıcıda açıldı — tekrar deneyin.', error: 'Bağlantı kurulamadı.' },
    kinds: { hadith: 'Hadis', dua: 'Dua', name: 'Allah’ın ismi', ayah: 'Kur’an ayetleri' }, missing: 'Bugün için henüz hazır değil.', none: 'henüz paylaşılmadı',
    st: { claimed: 'Gönderiliyor', retry: 'Tekrar bekliyor', published: 'Paylaşıldı', failed: 'Başarısız', unknown: 'Sonuç bilinmiyor — tekrar denemeden önce hesabı kontrol edin' },
    privacy: 'Kimler görebilir', pick: 'Seçin…', priv: { public: 'Herkes', unlisted: 'Yalnızca bağlantısı olanlar', private: 'Yalnızca ben' },
    vTitle: 'Başlık', vDesc: 'Açıklama', upload: 'YouTube’a yükle', uploadAsk: 'Video YouTube’a yüklensin mi?', watch: 'YouTube’da aç', sent: 'Gönderildi — sonuç birazdan burada görünecek.',
    auto: 'Her gün otomatik yükle', autoLead: 'Açıkken yeni animasyonlu film hazır olduğunda günde bir kez seçtiğiniz görünürlükle yüklenir. İstediğiniz zaman kapatabilirsiniz.', autoOn: 'Otomatik yükleme açık', autoStart: 'Otomatik yüklemeyi aç', autoStop: 'Otomatik yüklemeyi kapat',
    terms: 'Yükleyerek YouTube Hizmet Şartları’nı kabul etmiş olursunuz.', termsLink: 'YouTube şartları', privacyLink: 'Google gizlilik politikası',
    board: 'Pano', boardsErr: 'Panolar yüklenemedi.', noBoards: 'Pano yok — önce Pinterest’te bir pano oluşturun.', showCards: 'Bugünün kartlarını göster', choose: 'Bu pini paylaş', link: 'Bağlantı', publish: 'Seçilenleri paylaş', publishAsk: 'Seçilen pinler paylaşılsın mı?',
    trial: 'Deneme modu: pinleri yalnızca siz görürsünüz.', pinRule: 'Pinterest kuralı: her pini kendiniz seçersiniz, otomatik paylaşım yoktur.',
    errs: { scope_missing: 'Önce YouTube’u yeniden bağlayın.', privacy_required: 'Videoyu kimlerin görebileceğini seçin.', bad_title: 'Başlık boş, çok uzun veya izin verilmeyen karakter içeriyor.', bad_description: 'Açıklama çok uzun veya izin verilmeyen karakter içeriyor.', bad_text: 'Metin çok uzun veya başlık boş.', board_required: 'Bir pano seçin.', already: 'Bu zaten paylaşıldı.', video_missing: 'Video henüz hazır değil.', rate_limited: 'Çok sık — biraz bekleyin.', default: 'Olmadı — biraz sonra tekrar deneyin.' },
  },
}
const YT_TERMS = 'https://www.youtube.com/t/terms'
const G_PRIVACY = 'https://policies.google.com/privacy'
const RESULT_RE = /^(youtube|pinterest)\.(connected|denied|scope_missing|bad_state|bad_request|exchange_failed|error)$/

function readResult() {
  try {
    const m = RESULT_RE.exec(new URLSearchParams(window.location.search).get('social') || '')
    return m ? { ns: m[1], code: m[2] } : null
  } catch { return null }
}

/** Vəziyyəti yüklə; göndərişdən sonra bir neçə dəfə yenilə (yalnız öz serverimiz). */
function useStatus(url) {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [watch, setWatch] = useState(0)
  const load = useCallback(() => apiFetch(url, { admin: true }).then((d) => { setData(d); setFailed(false) }).catch(() => setFailed(true)), [url])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (!watch) return undefined
    const id = setTimeout(() => { load(); setWatch((n) => n - 1) }, 4000)
    return () => clearTimeout(id)
  }, [watch, load])
  return { data, failed, load, follow: () => setWatch(15) }
}

export default function SocialPublishManager({ superAdmin = false }) {
  const { lang } = useLang()
  const l = pickUi(T, lang, 'en')
  const [result] = useState(readResult)
  return (
    <div data-testid="admin-social">
      <AdminHeader icon="play" title={l.title} sub={l.lead} />
      <YouTube l={l} superAdmin={superAdmin} result={result && result.ns === 'youtube' ? result.code : null} />
      <Pinterest l={l} superAdmin={superAdmin} result={result && result.ns === 'pinterest' ? result.code : null} />
    </div>
  )
}

/** Hər iki şəbəkə üçün ortaq baş hissə: vəziyyət, qoşulma nəticəsi, hesab, qoş / ayır. */
function Head({ l, ns, name, doc, icon, data, result, superAdmin, accountName, onChange }) {
  const [err, setErr] = useState(false)
  const on = data.enabled && data.connected && !data.authError
  const disconnect = () => {
    setErr(false)
    apiFetch(`/api/admin/${ns}/disconnect`, { method: 'POST', admin: true, body: { confirm: true } }).then(onChange).catch(() => setErr(true))
  }
  return (
    <>
      <SectionTitle icon={icon} tone={on ? undefined : 'neutral'}>{name}: {on ? l.on : l.off}</SectionTitle>
      {result && (result === 'connected' ? <p className="rt-note" role="status">{l.results.connected}</p> : <AdminAlert>{l.results[result] || l.results.error}</AdminAlert>)}
      {!data.enabled && (
        <p className="admin-section-lead" data-testid={`sp-reason-${ns}`}>{l.reasons[data.reason] || data.reason}. {l.guide} <span lang="en" dir="ltr">{doc}</span></p>
      )}
      {data.enabled && (
        <>
          <dl className="ig-facts"><div><dt>{l.account}</dt><dd data-testid={`sp-account-${ns}`}>{data.connected ? `${l.connected}${accountName ? ` · ${accountName}` : ''}` : l.notConnected}</dd></div></dl>
          {data.authError && <AdminAlert>{l.authError}</AdminAlert>}
          {data.token && !data.token.scopeOk && !data.authError && <AdminAlert>{l.scopeMissing}</AdminAlert>}
          {superAdmin && (
            <div className="ig-row sp-gap">
              <button type="button" className={`ui-btn ${on ? 'ui-btn--ghost' : 'ui-btn--primary'} tt-tap`} onClick={() => window.location.assign(`/api/${ns}/connect`)} data-testid={`sp-connect-${ns}`}>{data.connected ? l.reconnect : l.connect}</button>
              {data.connected && <Confirm t={{ confirm: l.disconnectAsk, yes: l.yes, cancel: l.cancel }} label={l.disconnect} testId={`sp-disconnect-${ns}`} onYes={disconnect} />}
            </div>
          )}
          {err && <AdminAlert>{l.errs.default}</AdminAlert>}
        </>
      )}
    </>
  )
}
const Post = ({ l, post, testId }) => (
  <p className="rt-note" data-testid={testId}>
    {post ? (l.st[post.status] || post.status) : l.none}
    {post && post.privacy ? ` · ${l.priv[post.privacy] || post.privacy}` : ''}
    {post && post.error && post.status !== 'published' ? ` · ${post.error}` : ''}
  </p>
)
const busyPost = (p) => Boolean(p) && ['claimed', 'published'].includes(p.status)

function Privacy({ l, id, value, onChange }) {
  return (
    <div className="admin-input-group">
      <label className="admin-input-label" htmlFor={id}>{l.privacy}</label>
      <select id={id} className="admin-input" value={value} onChange={(e) => onChange(e.target.value)} data-testid={id}>
        <option value="" disabled>{l.pick}</option>
        {['public', 'unlisted', 'private'].map((p) => <option key={p} value={p}>{l.priv[p]}</option>)}
      </select>
    </div>
  )
}

function YouTube({ l, superAdmin, result }) {
  const { data, failed, load, follow } = useStatus('/api/admin/youtube')
  const [autoPrivacy, setAutoPrivacy] = useState('')
  const [err, setErr] = useState(null)
  const live = data && data.enabled && data.connected && !data.authError
  const setAuto = (on) => {
    setErr(null)
    apiFetch('/api/admin/youtube/auto', { method: 'POST', admin: true, body: { confirm: true, on, ...(on ? { privacy: autoPrivacy } : {}) } })
      .then(load).catch((e) => setErr(l.errs[e && e.code] || l.errs.default))
  }
  const setSeo = (on) => {
    setErr(null)
    apiFetch('/api/admin/youtube/seo-backfill', { method: 'POST', admin: true, body: { confirm: true, on } })
      .then(load).catch((e) => setErr(l.errs[e && e.code] || l.errs.default))
  }
  return (
    <section className="admin-section" aria-label="YouTube" data-testid="sp-youtube">
      {failed && <AdminAlert>{l.loadErr}</AdminAlert>}
      {!data && !failed && <AdminEmpty icon="play" busy>{l.loading}</AdminEmpty>}
      {data && <Head l={l} ns="youtube" name="YouTube" doc="docs/YOUTUBE.md" icon="play" data={data} result={result} superAdmin={superAdmin} accountName={data.account && data.account.name} onChange={load} />}
      {live && data.playlists && data.playlists.needsReconnect && <p className="rt-note" data-testid="sp-yt-playlists-reconnect">{l.playlistsReconnect}</p>}
      {live && data.captions && data.captions.needsReconnect && !(data.playlists && data.playlists.needsReconnect) && <p className="rt-note" data-testid="sp-yt-captions-reconnect">{l.captionsReconnect}</p>}
      {live && superAdmin && (
        <>
          <h3 className="ig-caption-title">{l.auto}</h3>
          <p className="admin-section-lead">{l.autoLead}</p>
          {data.auto ? (
            <div className="ig-row">
              <span className="rt-note" role="status" data-testid="sp-yt-auto-on">{l.autoOn} · {l.priv[data.auto.privacy]}</span>
              <button type="button" className="ui-btn ui-btn--secondary tt-tap" onClick={() => setAuto(false)} data-testid="sp-yt-auto-off">{l.autoStop}</button>
            </div>
          ) : (
            <div className="ig-row">
              <Privacy l={l} id="sp-yt-auto-privacy" value={autoPrivacy} onChange={setAutoPrivacy} />
              <button type="button" className="ui-btn ui-btn--secondary tt-tap" disabled={!autoPrivacy} onClick={() => setAuto(true)} data-testid="sp-yt-auto-start">{l.autoStart}</button>
            </div>
          )}
          {data.seoBackfill && !data.seoBackfill.needsReconnect && (
            <>
              <h3 className="ig-caption-title">{l.seoTitle}</h3>
              <p className="admin-section-lead">{l.seoLead}</p>
              <div className="ig-row">
                <span className="rt-note" role="status" data-testid="sp-yt-seo-status">{data.seoBackfill.done ? l.seoDone : l.seoProgress(data.seoBackfill.updated, data.seoBackfill.skipped)}</span>
                <button type="button" className="ui-btn ui-btn--secondary tt-tap" onClick={() => setSeo(!(data.seoBackfill.on && !data.seoBackfill.done))} data-testid="sp-yt-seo-toggle">{data.seoBackfill.on && !data.seoBackfill.done ? l.seoStop : l.seoStart}</button>
              </div>
            </>
          )}
          {err && <AdminAlert>{err}</AdminAlert>}
        </>
      )}
      {live && (
        <>
          <div className="tt-ap-items">
            {data.items.map((it) => <YtItem key={`${data.day}-${it.slot}`} l={l} it={it} superAdmin={superAdmin} onSent={() => { load(); follow() }} />)}
          </div>
          {data.videoStats && <VideoStats l={l} s={data.videoStats} />}
          <p className="tt-ap-decl">{l.terms} <a href={YT_TERMS} target="_blank" rel="noopener noreferrer">{l.termsLink}</a> · <a href={G_PRIVACY} target="_blank" rel="noopener noreferrer">{l.privacyLink}</a></p>
        </>
      )}
    </section>
  )
}

/** Yuva üzrə 7 günlük videoların baxış medianı (server/youtube-videos.js) — yalnız göstərir, vaxtları dəyişmir. */
function VideoStats({ l, s }) {
  return (
    <div data-testid="sp-yt-stats">
      <h3 className="ig-caption-title">{l.vsTitle}</h3>
      {!s.available && <p className="rt-note">{l.vsScope}</p>}
      {s.available && (
        <>
          <p className="admin-section-lead">{l.vsLead}</p>
          <div className="ig-table-wrap">
            <table className="ig-table">
              <thead><tr><th scope="col">{l.vsTime}</th><th scope="col">{l.vsVideos}</th><th scope="col">{l.vsMedian}</th></tr></thead>
              <tbody>
                {s.slots.map((r) => (
                  <tr key={r.slot} data-testid={`sp-yt-stats-${r.slot}`}>
                    <td>{r.time ? `${r.time} · ` : ''}{r.slot === 'long' ? l.vsLong : /^film-/.test(r.slot) ? l.vsShort : (l.kinds[r.slot] || r.slot)}</td>
                    <td>{r.n}</td>
                    <td>{r.medianViews ?? l.vsFew}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {s.lastError && <p className="rt-note">{l.vsError} <bdi lang="en">{s.lastError}</bdi></p>}
        </>
      )}
    </div>
  )
}

function YtItem({ l, it, superAdmin, onSent }) {
  const [title, setTitle] = useState(it.title)
  const [desc, setDesc] = useState(it.description)
  const [privacy, setPrivacy] = useState('')
  const [msg, setMsg] = useState(null)
  const name = l.kinds[it.kind] || l.kinds[it.slot] || it.slot
  const id = `sp-yt-${it.slot}`
  const go = () => {
    setMsg(null)
    apiFetch('/api/admin/youtube/upload', { method: 'POST', admin: true, body: { confirm: true, slot: it.slot, title, description: desc, privacy } })
      .then(() => { setMsg({ ok: true, text: l.sent }); onSent() })
      .catch((e) => setMsg({ ok: false, text: l.errs[e && e.code] || l.errs.default }))
  }
  return (
    <article className="tt-ap-item" data-testid={id}>
      <h3 className="ig-caption-title">{it.time ? `${it.time} — ` : ''}{name}</h3>
      {!it.file && <p className="admin-section-lead">{l.missing}</p>}
      {it.file && <video className="tt-ap-video" controls preload="metadata" playsInline src={`/api/admin/tiktok/manual/video/${encodeURIComponent(it.file)}`} aria-label={name} />}
      <Post l={l} post={it.post} testId={`${id}-status`} />
      {it.post && it.post.url && <a className="ui-link" href={it.post.url} target="_blank" rel="noopener noreferrer">{l.watch}</a>}
      {it.file && superAdmin && !busyPost(it.post) && (
        <>
          <div className="admin-input-group">
            <label className="admin-input-label" htmlFor={`${id}-title`}>{l.vTitle}</label>
            <input id={`${id}-title`} className="admin-input" dir="auto" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="admin-input-group">
            <label className="admin-input-label" htmlFor={`${id}-desc`}>{l.vDesc}</label>
            <textarea id={`${id}-desc`} className="admin-input tt-ap-caption" dir="auto" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </div>
          <Privacy l={l} id={`${id}-privacy`} value={privacy} onChange={setPrivacy} />
          <Confirm t={{ confirm: l.uploadAsk, yes: l.yes, cancel: l.cancel }} label={l.upload} icon="send" testId={`${id}-upload`} disabled={!privacy || !title.trim()} onYes={go} />
        </>
      )}
      {msg && (msg.ok ? <p className="rt-note" role="status">{msg.text}</p> : <AdminAlert>{msg.text}</AdminAlert>)}
    </article>
  )
}

function Pinterest({ l, superAdmin, result }) {
  const { data, failed, load, follow } = useStatus('/api/admin/pinterest')
  const [boards, setBoards] = useState(null)
  const [boardsErr, setBoardsErr] = useState(null)
  const [board, setBoard] = useState('')
  const [cards, setCards] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const live = Boolean(data && data.enabled && data.connected && !data.authError && superAdmin)
  useEffect(() => {
    if (!live) return
    apiFetch('/api/admin/pinterest/boards', { admin: true })
      .then((d) => { setBoards(d); if (d.boards.length === 1) setBoard(d.boards[0].id) })
      .catch((e) => setBoardsErr((e && e.code) || 'error'))
  }, [live])
  const show = () => {
    setBusy(true)
    setMsg(null)
    apiFetch('/api/admin/pinterest/cards', { admin: true })
      .then((d) => setCards(d.items.map((x) => ({ ...x, on: false }))))
      .catch(() => setMsg({ ok: false, text: l.loadErr }))
      .finally(() => setBusy(false))
  }
  const patch = (slot, p) => setCards((list) => list.map((x) => (x.slot === slot ? { ...x, ...p } : x)))
  const postOf = (slot) => { const x = data.items.find((i) => i.slot === slot); return x ? x.post : null }
  const chosen = cards ? cards.filter((x) => x.on && !busyPost(postOf(x.slot))) : []
  const publish = () => {
    setMsg(null)
    apiFetch('/api/admin/pinterest/publish', { method: 'POST', admin: true, body: { confirm: true, boardId: board, pins: chosen.map(({ slot, title, description }) => ({ slot, title, description })) } })
      .then(() => { setMsg({ ok: true, text: l.sent }); load(); follow() })
      .catch((e) => setMsg({ ok: false, text: l.errs[e && e.code] || l.errs.default }))
  }
  return (
    <section className="admin-section" aria-label="Pinterest" data-testid="sp-pinterest">
      {failed && <AdminAlert>{l.loadErr}</AdminAlert>}
      {!data && !failed && <AdminEmpty icon="image" busy>{l.loading}</AdminEmpty>}
      {data && <Head l={l} ns="pinterest" name="Pinterest" doc="docs/PINTEREST.md" icon="image" data={data} result={result} superAdmin={superAdmin} accountName={boards && boards.username ? `@${boards.username}` : null} onChange={load} />}
      {live && (
        <>
          {data.sandbox && <AdminAlert tone="note">{l.trial}</AdminAlert>}
          <p className="admin-section-lead">{l.pinRule}</p>
          {boardsErr && <AdminAlert>{l.boardsErr} ({boardsErr})</AdminAlert>}
          {boards && !boards.boards.length && <AdminAlert tone="note">{l.noBoards}</AdminAlert>}
          <div className="ig-row">
            {boards && boards.boards.length > 0 && (
              <div className="admin-input-group">
                <label className="admin-input-label" htmlFor="sp-pin-board">{l.board}</label>
                <select id="sp-pin-board" className="admin-input" value={board} onChange={(e) => setBoard(e.target.value)} data-testid="sp-pin-board">
                  <option value="" disabled>{l.pick}</option>
                  {boards.boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
            )}
            {!cards && <button type="button" className="ui-btn ui-btn--secondary tt-tap" disabled={busy} onClick={show} data-testid="sp-pin-show">{busy ? l.loading : l.showCards}</button>}
          </div>
          {cards && (
            <div className="tt-ap-items">
              {cards.map((c) => {
                const post = postOf(c.slot)
                const id = `sp-pin-${c.slot}`
                return (
                  <article key={c.slot} className="tt-ap-item" data-testid={id}>
                    <h3 className="ig-caption-title">{l.kinds[c.kind] || l.kinds[c.slot] || c.slot}</h3>
                    {!c.ready && <p className="admin-section-lead">{l.missing}</p>}
                    {c.ready && <img className="sp-card" src={`/api/admin/pinterest/card/${c.slot}`} alt={c.alt} width="1080" height="1350" loading="lazy" />}
                    <Post l={l} post={post} testId={`${id}-status`} />
                    {c.ready && !busyPost(post) && (
                      <>
                        <div className="admin-input-group">
                          <label className="admin-input-label" htmlFor={`${id}-title`}>{l.vTitle}</label>
                          <input id={`${id}-title`} className="admin-input" dir="auto" maxLength={100} value={c.title} onChange={(e) => patch(c.slot, { title: e.target.value })} />
                        </div>
                        <div className="admin-input-group">
                          <label className="admin-input-label" htmlFor={`${id}-desc`}>{l.vDesc}</label>
                          <textarea id={`${id}-desc`} className="admin-input tt-ap-caption" dir="auto" maxLength={800} value={c.description} onChange={(e) => patch(c.slot, { description: e.target.value })} />
                        </div>
                        <p className="tt-ap-hint">{l.link}: <a className="ui-link" href={c.link} target="_blank" rel="noopener noreferrer" dir="ltr">{c.link}</a></p>
                        <label className="tt-manual-tick">
                          <input type="checkbox" checked={c.on} onChange={(e) => patch(c.slot, { on: e.target.checked })} data-testid={`${id}-on`} />
                          <span>{l.choose}</span>
                        </label>
                      </>
                    )}
                  </article>
                )
              })}
            </div>
          )}
          {cards && <Confirm t={{ confirm: l.publishAsk, yes: l.yes, cancel: l.cancel }} label={`${l.publish} (${chosen.length})`} icon="send" testId="sp-pin-publish" disabled={!board || !chosen.length || chosen.some((x) => !x.title.trim())} onYes={publish} />}
          {msg && (msg.ok ? <p className="rt-note" role="status">{msg.text}</p> : <AdminAlert>{msg.text}</AdminAlert>)}
        </>
      )}
    </section>
  )
}
