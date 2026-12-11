// ═══════════════════════════════════════════════════════
// Admin paneli → "Sayt sağlamlığı" (yalnız admin / superadmin; server də yoxlayır — server/siteHealth.js)
//
//   screen="status"  Sistem vəziyyəti: canlı versiya (sayt + API commit-i, build vaxtı), CI nəticəsi (GitHub ictimai API,
//                    server keşləyir, token YOXDUR), baza ölçüsü + cədvəllər, disk, son ehtiyat nüsxə, uptime
//   screen="errors"  Brauzer xətaları qrup üzrə: say, səhifələr, brauzer ailəsi, ilk/son; "Həll edildi" → yenidən baş verərsə
//                    "Yenidən baş verdi" (server/clientErrors.js fingerprint)
//   screen="speed"   Gecəlik Lighthouse (seo-nightly.yml → /api/lh-ingest): səhifə üzrə son nəticə, 30 gecəlik trend,
//                    ən çox geriləyən əvvəl; LH_INGEST_TOKEN qurulmayıbsa — sahibin 2 addımı
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { apiFetch } from '../../api/http'
import { AdminHeader, AdminEmpty, AdminAlert, SectionTitle } from './AdminUi'
import { MiniTable, TrendCell, useVizFormat } from '../viz'
import Icon from '../Icon'
import '../../styles/AdminHealth.css'

/* global __BUILD_INFO__ */
const BUNDLE = typeof __BUILD_INFO__ === 'object' && __BUILD_INFO__ ? __BUILD_INFO__ : { sha: '', time: '', repo: '' }

const T = {
  az: {
    statusTitle: 'Sistem vəziyyəti', statusSub: 'Canlı versiya, {ci}, baza, ehtiyat nüsxə və işləmə vaxtı',
    errorsTitle: 'Brauzer xətaları', errorsSub: 'Eyni xətalar bir qrupda: neçə dəfə, harada, hansı brauzerdə',
    speedTitle: 'Sürət', speedSub: 'Gecəlik {lh} yoxlaması (mobil): səhifə üzrə nəticə və trend',
    refresh: 'Yenilə', loading: 'Yüklənir...', loadFailed: 'Məlumatı almaq alınmadı. Bir az sonra yenidən yoxlayın.', forbidden: 'Bu bölmə yalnız admin üçündür.',
    version: 'Canlı versiya', site: 'Sayt', api: 'API', builtAt: 'Build vaxtı', commit: 'Commit', unknownVer: 'məlum deyil (lokal build)',
    apiOlder: 'API-nin {img} faylı bu commit-dən köhnədir: {srv} qovluğu dəyişməyibsə əvvəlkisi yenidən istifadə olunur — bu normaldır.',
    pageStale: 'Bu səhifə köhnə versiyadadır — yeniləyin.',
    ci: '{ci} nəticəsi', ciAll: 'Commit-in yoxlamaları {gh}-da', ciNoRepo: 'Repo məlum deyil — yalnız keçid göstərilir.', ciUnavailable: '{gh}-dan cavab alınmadı (limit və ya şəbəkə). Keçiddən baxın.',
    ciState: { success: 'Uğurlu', failure: 'Yıxılıb', pending: 'Davam edir', none: 'İş tapılmadı', unknown: 'Məlum deyil' },
    server: 'Server prosesi', uptime: 'İşləyir', started: 'Başlayıb', memory: 'Yaddaş ({rss})', heap: '{js} yaddaşı',
    database: 'Verilənlər bazası', dbFile: 'Baza faylı', dbWal: '{wal} jurnalı', dbTotal: 'Cəmi', disk: 'Disk', diskFree: '{free} boş / {total}', tables: 'Əsas cədvəllər', table: 'Cədvəl', rows: 'Sətir', tableCount: 'Cəmi {n} cədvəl',
    backup: 'Ehtiyat nüsxə', lastBackup: 'Son nüsxə', backupSize: 'Arxiv ölçüsü', snapshot: 'Surətin ölçüsü', offsite: 'Serverdən kənar surət', interval: 'Gözlənilən aralıq', everyHours: 'hər {n} saat',
    offsiteState: { ok: 'Yükləndi', off: 'Sönülü', failed: 'Alınmadı' },
    backupState: { ok: 'Vaxtında', warn: 'Gecikir', bad: 'Çox köhnədir', unknown: 'Məlumat yoxdur' },
    backupUnknown: 'Hələ qeyd yoxdur: gecəlik {bk} növbəti dəfə işləyəndə burada görünəcək (yeni API versiyası lazımdır).',
    backupSnapshotOnly: 'Yalnız API tərəfindəki surətin vaxtı məlumdur — serverdəki {bk} yenilənəndə arxiv ölçüsü və kənar surət də görünəcək.',
    uptimeT: 'İşləmə vaxtı', uptimeNote: '{gha} hər 10 dəqiqədən bir ana səhifəni və {health}-i yoxlayır; sayt düşəndə «{upLabel}» nişanlı {issue} açılır, bərpa olunanda bağlanır.',
    uptimeOpen: 'Hazırda açıq kəsinti var', uptimeOk: 'Açıq kəsinti yoxdur', incidents: 'Son kəsintilər', noIncidents: 'Qeydə alınmış kəsinti yoxdur.', opened: 'Başlayıb', closed: 'Bağlanıb', stillOpen: 'hələ açıqdır', uptimeRuns: 'İşləmə vaxtı yoxlamaları',
    stOpen: 'Açıq', stResolved: 'Həll edilib', stAll: 'Hamısı', period: 'Dövr', p24h: '24 saat', p7d: '7 gün', p30d: '30 gün', pAll: 'Hamısı',
    memNote: 'Xətalar yaddaşda saxlanır və server yenidən başlayanda (deploy) sıfırlanır; «Həll edildi» işarəsi qalır. Toplanır: {since}.',
    noErrors: 'Bu filtrdə xəta yoxdur.', times: '{n} dəfə', once: '1 dəfə', firstSeen: 'İlk', lastSeen: 'Son', pages: 'Səhifələr', browsers: 'Brauzerlər', where: 'Yer', stack: 'Stack',
    reopened: 'Yenidən baş verdi', reopenedN: 'Həll ediləndən sonra {n} dəfə', resolvedAt: 'Həll edilib: {when}',
    markResolved: 'Həll edildi', reopen: 'Yenidən aç', saveFailed: 'Dəyişiklik saxlanmadı. Yenidən cəhd edin.', dropped: 'Qrup həddi dolub — {n} yeni qrup qeydə alınmadı.',
    kind: { error: 'Xəta', rejection: 'İşlənməmiş {promise}', boundary: 'Səhifə hissəsi çökdü' },
    notConfigured: 'Sürət paneli hələ qoşulmayıb', setupLead: 'Gecəlik {lh} işi nəticəni panelə göndərsin deyə iki addım lazımdır (eyni gizli dəyər hər iki yerdə):',
    step1: '{gh} → repo → {secretPath}: ad {tok}, dəyər — ən azı 32 simvolluq təsadüfi mətn (məs. {rand}).',
    step2: 'Serverdə {env} faylına {tok}=<eyni dəyər> sətrini əlavə edin. {env} yalnız API yenidən yaradılanda oxunur — növbəti deploy və ya {doc}-dəki kəsintisiz yenidən yaratma.',
    setupAfter: 'Bundan sonra hər gecə (01:17 UTC) nəticələr burada görünəcək.',
    noRuns: 'Hələ nəticə gəlməyib. Növbəti gecəlik yoxlamanı gözləyin və ya {run}.',
    lastRun: 'Son yoxlama: {when}', page: 'Səhifə', score: 'Bal', trend: 'Trend (30 gecə)', change: 'Dəyişmə', trendLabel: '{page}: performans balı, son 30 gecə',
    thresholds: 'Qırmızı: {lcp} ≥ 2,5 s, {cls} ≥ 0,1, {tbt} ≥ 600 ms, bal < 90. Siyahı ən çox geriləyən səhifədən başlayır (son 7 gecənin medianı ilə müqayisə).',
    worse: '{n} xal aşağı', better: '{n} xal yuxarı', same: 'dəyişməyib', nightly: 'Gecəlik iş',
  },
  en: {
    statusTitle: 'System status', statusSub: 'Live version, {ci}, database, backups and uptime',
    errorsTitle: 'Browser errors', errorsSub: 'Identical errors grouped: how often, where and in which browser',
    speedTitle: 'Speed', speedSub: 'Nightly {lh} run (mobile): results and trend per page',
    refresh: 'Refresh', loading: 'Loading...', loadFailed: 'Couldn’t load the data. Please try again in a moment.', forbidden: 'This section is for administrators only.',
    version: 'Live version', site: 'Website', api: 'API server', builtAt: 'Built', commit: 'Commit ID', unknownVer: 'unknown (local build)',
    apiOlder: 'The API image is older than this commit: when {srv} has not changed, the previous image is reused — that is expected.',
    pageStale: 'This page is running an older version — reload it.',
    ci: '{ci} result', ciAll: 'Checks for this commit on {gh}', ciNoRepo: 'Repository unknown — only the link is shown.', ciUnavailable: '{gh} did not respond (rate limit or network). Use the link instead.',
    ciState: { success: 'Passed', failure: 'Failed', pending: 'Running', none: 'No runs found', unknown: 'Unknown' },
    server: 'Server process', uptime: 'Running for', started: 'Started', memory: 'Memory ({rss})', heap: '{js} heap',
    database: 'Database', dbFile: 'Database file', dbWal: '{wal} journal', dbTotal: 'Total', disk: 'Disk space', diskFree: '{free} free of {total}', tables: 'Main tables', table: 'Table', rows: 'Rows', tableCount: '{n} tables in total',
    backup: 'Backups', lastBackup: 'Latest backup', backupSize: 'Archive size', snapshot: 'Snapshot size', offsite: 'Off-site copy', interval: 'Expected interval', everyHours: 'every {n} hours',
    offsiteState: { ok: 'Uploaded', off: 'Disabled', failed: 'Failed' },
    backupState: { ok: 'On time', warn: 'Late', bad: 'Too old', unknown: 'No data' },
    backupUnknown: 'Nothing recorded yet: it appears after the next nightly {bk} run (needs the new API image).',
    backupSnapshotOnly: 'Only the container snapshot time is known — once {bk} on the server is updated, archive size and off-site status appear too.',
    uptimeT: 'Uptime', uptimeNote: '{gha} checks the home page and {health} every 10 minutes; when the site is down an issue labelled “{upLabel}” is opened and closed again on recovery.',
    uptimeOpen: 'There is an open outage right now', uptimeOk: 'No open outage', incidents: 'Recent outages', noIncidents: 'No outages recorded.', opened: 'Started', closed: 'Closed', stillOpen: 'still open', uptimeRuns: 'Uptime checks',
    stOpen: 'Open', stResolved: 'Resolved', stAll: 'All', period: 'Period', p24h: '24 hours', p7d: '7 days', p30d: '30 days', pAll: 'All time',
    memNote: 'Errors are kept in memory and reset when the server restarts (deploy); the “resolved” mark is kept. Collecting since {since}.',
    noErrors: 'No errors for this filter.', times: '{n} times', once: 'once', firstSeen: 'First', lastSeen: 'Last', pages: 'Pages', browsers: 'Browsers', where: 'Location', stack: 'Stack trace',
    reopened: 'Happened again', reopenedN: '{n} times since it was resolved', resolvedAt: 'Resolved {when}',
    markResolved: 'Mark resolved', reopen: 'Reopen', saveFailed: 'The change wasn’t saved. Please try again.', dropped: 'The group limit is full — {n} new groups were not recorded.',
    kind: { error: 'Error', rejection: 'Unhandled promise', boundary: 'Component crash' },
    notConfigured: 'The speed panel is not connected yet', setupLead: 'Two steps let the nightly {lh} job send its results here (the same secret value in both places):',
    step1: '{gh} → repository → {secretPath}: name {tok}, value — a random string of at least 32 characters (e.g. {rand}).',
    step2: 'On the server add the line {tok}=… (the same value) to {env}. {env} is only read when a new API container is created — the next deploy, or the zero-downtime recreate in {doc}.',
    setupAfter: 'After that, results appear here every night (01:17 UTC).',
    noRuns: 'No results yet. Wait for the next nightly run or start {run}.',
    lastRun: 'Last run: {when}', page: 'Page', score: 'Score', trend: 'Trend (30 nights)', change: 'Change', trendLabel: '{page}: performance score, last 30 nights',
    thresholds: 'Red: {lcp} ≥ 2.5 s, {cls} ≥ 0.1, {tbt} ≥ 600 ms, score below 90. The list starts with the most regressed page (compared with the median of the previous 7 nights).',
    worse: '{n} points down', better: '{n} points up', same: 'unchanged', nightly: 'Nightly job',
  },
  ru: {
    statusTitle: 'Состояние системы', statusSub: 'Текущая версия, {ci}, база данных, резервные копии и аптайм',
    errorsTitle: 'Ошибки браузера', errorsSub: 'Одинаковые ошибки в одной группе: сколько раз, где и в каком браузере',
    speedTitle: 'Скорость', speedSub: 'Ночная проверка {lh} (мобильная): результат и тренд по страницам',
    refresh: 'Обновить', loading: 'Загрузка...', loadFailed: 'Не удалось загрузить данные. Повторите чуть позже.', forbidden: 'Этот раздел только для администраторов.',
    version: 'Текущая версия', site: 'Сайт', api: 'Сервер API', builtAt: 'Сборка', commit: 'Коммит', unknownVer: 'неизвестно (локальная сборка)',
    apiOlder: 'Образ API старше этого коммита: если папка {srv} не менялась, используется прежний образ — это нормально.',
    pageStale: 'Эта страница открыта в старой версии — обновите её.',
    ci: 'Результат {ci}', ciAll: 'Проверки коммита на {gh}', ciNoRepo: 'Репозиторий неизвестен — показана только ссылка.', ciUnavailable: '{gh} не ответил (лимит или сеть). Откройте ссылку.',
    ciState: { success: 'Успешно', failure: 'Упало', pending: 'Выполняется', none: 'Запусков нет', unknown: 'Неизвестно' },
    server: 'Процесс сервера', uptime: 'Работает', started: 'Запущен', memory: 'Память ({rss})', heap: 'Память {js}',
    database: 'База данных', dbFile: 'Файл базы', dbWal: 'Журнал {wal}', dbTotal: 'Всего', disk: 'Диск', diskFree: 'свободно {free} из {total}', tables: 'Основные таблицы', table: 'Таблица', rows: 'Строк', tableCount: 'Всего таблиц: {n}',
    backup: 'Резервные копии', lastBackup: 'Последняя копия', backupSize: 'Размер архива', snapshot: 'Размер снимка', offsite: 'Внешняя копия', interval: 'Ожидаемый интервал', everyHours: 'каждые {n} ч',
    offsiteState: { ok: 'Загружена', off: 'Отключена', failed: 'Ошибка' },
    backupState: { ok: 'Вовремя', warn: 'Опаздывает', bad: 'Слишком старая', unknown: 'Нет данных' },
    backupUnknown: 'Записей пока нет: появятся после следующего ночного запуска {bk} (нужен новый образ API).',
    backupSnapshotOnly: 'Известно только время снимка в контейнере — после обновления {bk} на сервере появятся размер архива и внешняя копия.',
    uptimeT: 'Аптайм', uptimeNote: '{gha} каждые 10 минут проверяет главную страницу и {health}; при падении открывается {issue} с меткой «{upLabel}», при восстановлении закрывается.',
    uptimeOpen: 'Сейчас есть открытый сбой', uptimeOk: 'Открытых сбоев нет', incidents: 'Последние сбои', noIncidents: 'Сбоев не зафиксировано.', opened: 'Начало', closed: 'Закрыт', stillOpen: 'ещё открыт', uptimeRuns: 'Проверки аптайма',
    stOpen: 'Открытые', stResolved: 'Решённые', stAll: 'Все', period: 'Период', p24h: '24 часа', p7d: '7 дней', p30d: '30 дней', pAll: 'За всё время',
    memNote: 'Ошибки хранятся в памяти и сбрасываются при перезапуске сервера (деплой); отметка «решено» сохраняется. Сбор с {since}.',
    noErrors: 'По этому фильтру ошибок нет.', times: '{n} раз(а)', once: '1 раз', firstSeen: 'Первая', lastSeen: 'Последняя', pages: 'Страницы', browsers: 'Браузеры', where: 'Место', stack: 'Стек вызовов',
    reopened: 'Повторилась', reopenedN: 'После решения: {n} раз(а)', resolvedAt: 'Решено {when}',
    markResolved: 'Отметить решённой', reopen: 'Открыть снова', saveFailed: 'Изменение не сохранено. Попробуйте ещё раз.', dropped: 'Лимит групп исчерпан — не записано новых групп: {n}.',
    kind: { error: 'Ошибка', rejection: 'Необработанный промис', boundary: 'Сбой компонента' },
    notConfigured: 'Панель скорости ещё не подключена', setupLead: 'Чтобы ночная проверка {lh} отправляла результаты сюда, нужны два шага (одно и то же секретное значение в обоих местах):',
    step1: '{gh} → репозиторий → {secretPath}: имя {tok}, значение — случайная строка не короче 32 символов (например, {rand}).',
    step2: 'На сервере добавьте строку {tok}=<то же значение> в {env}. {env} читается только при создании нового контейнера API — при следующем деплое или через пересоздание без простоя из {doc}.',
    setupAfter: 'После этого результаты будут появляться здесь каждую ночь (01:17 UTC).',
    noRuns: 'Результатов пока нет. Дождитесь ночной проверки или запустите {run}.',
    lastRun: 'Последняя проверка: {when}', page: 'Страница', score: 'Балл', trend: 'Тренд (30 ночей)', change: 'Изменение', trendLabel: '{page}: балл производительности за 30 ночей',
    thresholds: 'Красным: {lcp} ≥ 2,5 с, {cls} ≥ 0,1, {tbt} ≥ 600 мс, балл ниже 90. Список начинается со страницы с наибольшим ухудшением (сравнение с медианой 7 предыдущих ночей).',
    worse: 'хуже на {n} б.', better: 'лучше на {n} б.', same: 'без изменений', nightly: 'Ночная проверка',
  },
  ar: {
    statusTitle: 'حالة النظام', statusSub: 'الإصدار الحالي وCI وقاعدة البيانات والنسخ الاحتياطي ومدة التشغيل',
    errorsTitle: 'أخطاء المتصفح', errorsSub: 'الأخطاء المتطابقة في مجموعة واحدة: كم مرة وأين وفي أي متصفح',
    speedTitle: 'السرعة', speedSub: 'فحص {lh} الليلي (للجوال): النتيجة والاتجاه لكل صفحة',
    refresh: 'تحديث', loading: 'جارٍ التحميل...', loadFailed: 'تعذّر تحميل البيانات. حاول مرة أخرى بعد قليل.', forbidden: 'هذا القسم للمشرفين فقط.',
    version: 'الإصدار الحالي', site: 'الموقع', api: 'خادم API', builtAt: 'وقت البناء', commit: 'الإيداع', unknownVer: 'غير معروف (بناء محلي)',
    apiOlder: 'صورة API أقدم من هذا الإيداع: إن لم يتغير مجلد {srv} يُعاد استخدام الصورة السابقة — وهذا طبيعي.',
    pageStale: 'هذه الصفحة تعمل بإصدار أقدم — أعد تحميلها.',
    ci: 'نتيجة {ci}', ciAll: 'فحوصات هذا الإيداع على {gh}', ciNoRepo: 'المستودع غير معروف — يظهر الرابط فقط.', ciUnavailable: 'لم يستجب {gh} (حد الطلبات أو الشبكة). استخدم الرابط.',
    ciState: { success: 'ناجح', failure: 'فاشل', pending: 'قيد التشغيل', none: 'لا توجد تشغيلات', unknown: 'غير معروف' },
    server: 'عملية الخادم', uptime: 'يعمل منذ', started: 'بدأ', memory: 'الذاكرة ({rss})', heap: 'ذاكرة {js}',
    database: 'قاعدة البيانات', dbFile: 'ملف القاعدة', dbWal: 'سجل {wal}', dbTotal: 'المجموع', disk: 'القرص', diskFree: '{free} متاح من {total}', tables: 'الجداول الرئيسية', table: 'الجدول', rows: 'الصفوف', tableCount: 'إجمالي الجداول: {n}',
    backup: 'النسخ الاحتياطي', lastBackup: 'آخر نسخة', backupSize: 'حجم الأرشيف', snapshot: 'حجم اللقطة', offsite: 'نسخة خارج الخادم', interval: 'الفاصل المتوقع', everyHours: 'كل {n} ساعة',
    offsiteState: { ok: 'تم الرفع', off: 'معطّلة', failed: 'فشلت' },
    backupState: { ok: 'في الموعد', warn: 'متأخرة', bad: 'قديمة جدًا', unknown: 'لا بيانات' },
    backupUnknown: 'لا يوجد سجل بعد: سيظهر بعد التشغيل الليلي التالي لـ {bk} (يتطلب صورة API الجديدة).',
    backupSnapshotOnly: 'وقت اللقطة داخل الحاوية فقط معروف — بعد تحديث {bk} على الخادم سيظهر حجم الأرشيف وحالة النسخة الخارجية.',
    uptimeT: 'مدة التشغيل', uptimeNote: 'يفحص {gha} الصفحة الرئيسية و{health} كل 10 دقائق؛ عند تعطل الموقع تُفتح مشكلة بوسم «{upLabel}» وتُغلق عند العودة.',
    uptimeOpen: 'يوجد انقطاع مفتوح الآن', uptimeOk: 'لا يوجد انقطاع مفتوح', incidents: 'آخر الانقطاعات', noIncidents: 'لم تُسجَّل انقطاعات.', opened: 'البداية', closed: 'أُغلق', stillOpen: 'ما زال مفتوحًا', uptimeRuns: 'فحوصات التشغيل',
    stOpen: 'مفتوحة', stResolved: 'محلولة', stAll: 'الكل', period: 'الفترة', p24h: '24 ساعة', p7d: '7 أيام', p30d: '30 يومًا', pAll: 'كل الوقت',
    memNote: 'تُحفظ الأخطاء في الذاكرة وتُمسح عند إعادة تشغيل الخادم (النشر)؛ تبقى علامة «تم الحل». الجمع منذ {since}.',
    noErrors: 'لا أخطاء في هذا الفلتر.', times: '{n} مرة', once: 'مرة واحدة', firstSeen: 'أول مرة', lastSeen: 'آخر مرة', pages: 'الصفحات', browsers: 'المتصفحات', where: 'الموضع', stack: 'تتبع الاستدعاءات',
    reopened: 'تكرر مجددًا', reopenedN: '{n} مرة بعد الحل', resolvedAt: 'حُلّ {when}',
    markResolved: 'تم الحل', reopen: 'إعادة الفتح', saveFailed: 'لم يُحفظ التغيير. حاول مرة أخرى.', dropped: 'امتلأ حد المجموعات — لم تُسجَّل {n} مجموعة جديدة.',
    kind: { error: 'خطأ', rejection: 'وعد غير معالج', boundary: 'تعطل مكوّن' },
    notConfigured: 'لوحة السرعة غير موصولة بعد', setupLead: 'خطوتان ليرسل فحص {lh} الليلي نتائجه إلى هنا (القيمة السرية نفسها في المكانين):',
    step1: '{gh} ← المستودع ← {secretPath}: الاسم {tok}، والقيمة نص عشوائي لا يقل عن 32 حرفًا (مثل {rand}).',
    step2: 'على الخادم أضف السطر {tok}=<القيمة نفسها> إلى {env}. يُقرأ {env} فقط عند إنشاء حاوية API جديدة — في النشر التالي أو بإعادة الإنشاء دون توقف من {doc}.',
    setupAfter: 'بعد ذلك ستظهر النتائج هنا كل ليلة (01:17 UTC).',
    noRuns: 'لا نتائج بعد. انتظر الفحص الليلي التالي أو شغّل {run}.',
    lastRun: 'آخر فحص: {when}', page: 'الصفحة', score: 'الدرجة', trend: 'الاتجاه (30 ليلة)', change: 'التغير', trendLabel: '{page}: درجة الأداء لآخر 30 ليلة',
    thresholds: 'بالأحمر: {lcp} ≥ 2.5 ث، {cls} ≥ 0.1، {tbt} ≥ 600 مللي ث، الدرجة أقل من 90. تبدأ القائمة بالصفحة الأكثر تراجعًا (مقارنة بوسيط الليالي السبع السابقة).',
    worse: 'تراجع {n} نقطة', better: 'تحسن {n} نقطة', same: 'دون تغيير', nightly: 'الفحص الليلي',
  },
  tr: {
    statusTitle: 'Sistem durumu', statusSub: 'Canlı sürüm, {ci}, veritabanı, yedekler ve çalışma süresi',
    errorsTitle: 'Tarayıcı hataları', errorsSub: 'Aynı hatalar tek grupta: kaç kez, nerede, hangi tarayıcıda',
    speedTitle: 'Hız', speedSub: 'Gece {lh} taraması (mobil): sayfa bazında sonuç ve eğilim',
    refresh: 'Yenile', loading: 'Yükleniyor...', loadFailed: 'Veriler alınamadı. Biraz sonra tekrar deneyin.', forbidden: 'Bu bölüm yalnızca yöneticiler içindir.',
    version: 'Canlı sürüm', site: 'Site', api: 'API sunucusu', builtAt: 'Derleme zamanı', commit: 'Commit kimliği', unknownVer: 'bilinmiyor (yerel derleme)',
    apiOlder: 'API imajı bu commit’ten eski: {srv} klasörü değişmediyse önceki imaj yeniden kullanılır — bu normaldir.',
    pageStale: 'Bu sayfa eski sürümde açık — yenileyin.',
    ci: '{ci} sonucu', ciAll: 'Commit kontrolleri {gh}’da', ciNoRepo: 'Depo bilinmiyor — yalnızca bağlantı gösteriliyor.', ciUnavailable: '{gh} yanıt vermedi (limit veya ağ). Bağlantıyı kullanın.',
    ciState: { success: 'Başarılı', failure: 'Başarısız', pending: 'Sürüyor', none: 'Çalıştırma yok', unknown: 'Bilinmiyor' },
    server: 'Sunucu süreci', uptime: 'Çalışma süresi', started: 'Başladı', memory: 'Bellek ({rss})', heap: '{js} belleği',
    database: 'Veritabanı', dbFile: 'Veritabanı dosyası', dbWal: '{wal} günlüğü', dbTotal: 'Toplam', disk: 'Disk alanı', diskFree: '{total} içinde {free} boş', tables: 'Ana tablolar', table: 'Tablo', rows: 'Satır', tableCount: 'Toplam {n} tablo',
    backup: 'Yedekler', lastBackup: 'Son yedek', backupSize: 'Arşiv boyutu', snapshot: 'Anlık görüntü boyutu', offsite: 'Sunucu dışı kopya', interval: 'Beklenen aralık', everyHours: 'her {n} saatte',
    offsiteState: { ok: 'Yüklendi', off: 'Kapalı', failed: 'Başarısız' },
    backupState: { ok: 'Zamanında', warn: 'Gecikiyor', bad: 'Çok eski', unknown: 'Veri yok' },
    backupUnknown: 'Henüz kayıt yok: bir sonraki gece {bk} çalışınca burada görünecek (yeni API imajı gerekir).',
    backupSnapshotOnly: 'Yalnızca konteynerdeki anlık görüntünün zamanı biliniyor — sunucudaki {bk} güncellenince arşiv boyutu ve dış kopya da görünecek.',
    uptimeT: 'Çalışma süresi', uptimeNote: '{gha} her 10 dakikada ana sayfayı ve {health}’i kontrol eder; site çökünce «{upLabel}» etiketli bir issue açılır, düzelince kapanır.',
    uptimeOpen: 'Şu anda açık bir kesinti var', uptimeOk: 'Açık kesinti yok', incidents: 'Son kesintiler', noIncidents: 'Kayıtlı kesinti yok.', opened: 'Başlangıç', closed: 'Kapandı', stillOpen: 'hâlâ açık', uptimeRuns: 'Erişilebilirlik kontrolleri',
    stOpen: 'Açık', stResolved: 'Çözüldü', stAll: 'Tümü', period: 'Dönem', p24h: '24 saat', p7d: '7 gün', p30d: '30 gün', pAll: 'Tüm zamanlar',
    memNote: 'Hatalar bellekte tutulur ve sunucu yeniden başlayınca (dağıtım) sıfırlanır; «çözüldü» işareti kalır. Toplama başlangıcı: {since}.',
    noErrors: 'Bu filtrede hata yok.', times: '{n} kez', once: '1 kez', firstSeen: 'İlk', lastSeen: 'Son', pages: 'Sayfalar', browsers: 'Tarayıcılar', where: 'Konum', stack: 'Yığın izi',
    reopened: 'Yeniden oluştu', reopenedN: 'Çözüldükten sonra {n} kez', resolvedAt: 'Çözüldü: {when}',
    markResolved: 'Çözüldü olarak işaretle', reopen: 'Yeniden aç', saveFailed: 'Değişiklik kaydedilmedi. Tekrar deneyin.', dropped: 'Grup sınırı doldu — {n} yeni grup kaydedilmedi.',
    kind: { error: 'Hata', rejection: 'İşlenmemiş promise', boundary: 'Bileşen çöktü' },
    notConfigured: 'Hız paneli henüz bağlı değil', setupLead: 'Gece {lh} işinin sonuçları buraya göndermesi için iki adım gerekir (iki yerde aynı gizli değer):',
    step1: '{gh} → depo → {secretPath}: ad {tok}, değer — en az 32 karakterlik rastgele metin (ör. {rand}).',
    step2: 'Sunucuda {env} dosyasına {tok}=<aynı değer> satırını ekleyin. {env} yalnızca yeni API konteyneri oluşturulurken okunur — bir sonraki dağıtım veya {doc}’deki kesintisiz yeniden oluşturma.',
    setupAfter: 'Bundan sonra sonuçlar her gece (01:17 UTC) burada görünecek.',
    noRuns: 'Henüz sonuç yok. Bir sonraki gece taramasını bekleyin veya {run}.',
    lastRun: 'Son tarama: {when}', page: 'Sayfa', score: 'Puan', trend: 'Eğilim (30 gece)', change: 'Değişim', trendLabel: '{page}: performans puanı, son 30 gece',
    thresholds: 'Kırmızı: {lcp} ≥ 2,5 sn, {cls} ≥ 0,1, {tbt} ≥ 600 ms, puan 90’ın altında. Liste en çok gerileyen sayfayla başlar (önceki 7 gecenin medyanıyla karşılaştırma).',
    worse: '{n} puan düştü', better: '{n} puan arttı', same: 'değişmedi', nightly: 'Gece işi',
  },
}

// Texniki adlar tərcümə olunmur — mətnlərdə yer tutucu kimi ({gh}, {lh} …), göstərilərkən doldurulur
const TERMS = {
  gh: 'GitHub', gha: 'GitHub Actions', lh: 'Lighthouse', ci: 'CI', bk: 'backup.sh', env: 'api.env', tok: 'LH_INGEST_TOKEN', srv: 'server/',
  health: '/api/health', run: 'Actions → SEO nightly → Run workflow', secretPath: 'Settings → Secrets and variables → Actions → New repository secret',
  rand: 'openssl rand -hex 32', doc: 'docs/TIKTOK.md', lcp: 'LCP', cls: 'CLS', tbt: 'TBT', rss: 'RSS', js: 'JS', wal: 'WAL', upLabel: 'uptime',
  promise: 'Promise', img: 'image', issue: 'issue',
}
const withTerms = (o) => (typeof o === 'string'
  ? o.replace(/\{(\w+)\}/g, (m, k) => (Object.hasOwn(TERMS, k) ? TERMS[k] : m))
  : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, withTerms(v)])) : o)

const fill = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? '' : String(vars[k])))
const short = (sha) => (typeof sha === 'string' && sha ? sha.slice(0, 7) : '')
const commitUrl = (repo, sha) => (repo && sha ? `https://github.com/${repo}/commit/${sha}` : null)
const TONE = { ok: 'ok', warn: 'warn', bad: 'bad', unknown: 'note', success: 'ok', failure: 'bad', pending: 'note', none: 'note' }

/** Bayt → "12,3 MB" (1024 əsasında) */
function bytes(f, n) {
  if (!Number.isFinite(n)) return '—'
  const u = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0, v = n
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++ }
  return `${f.num(v, { maximumFractionDigits: v < 10 && i > 0 ? 1 : 0 })} ${u[i]}`
}
/** Saniyə → "3 g 4 s 12 d" kimi qısa (vahid hərfləri dilə bağlı deyil — rəqəm + h/m) */
function duration(sec) {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60)
  return d > 0 ? `${d}d ${h}h ${m}m` : h > 0 ? `${h}h ${m}m` : `${m}m`
}

/** Ümumi yükləyici: { data, error, loading, reload } */
function useAdminJson(url) {
  const [state, setState] = useState({ data: null, error: '', loading: true })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!url) return undefined
    const ac = new AbortController()
    setState((s) => ({ ...s, loading: true }))
    apiFetch(url, { admin: true, signal: ac.signal })
      .then((data) => setState({ data, error: '', loading: false }))
      .catch((e) => { if (!ac.signal.aborted) setState((s) => ({ data: s.data, error: e && e.status === 403 ? 'forbidden' : 'failed', loading: false })) })
    return () => ac.abort()
  }, [url, tick])
  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { ...state, reload }
}

function When({ iso, f }) {
  if (!iso) return <span>—</span>
  const t = Date.parse(iso)
  return <time dateTime={iso} title={f.date(new Date(t), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}>{f.rel(t)}</time>
}

function RefreshBtn({ onClick, busy, l }) {
  return (
    <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={onClick} disabled={busy} aria-busy={busy || undefined}>
      <Icon name="refresh" className="ui-btn__icon" /> {l.refresh}
    </button>
  )
}

function LoadState({ q, l, icon }) {
  if (q.error && !q.data) return <AdminAlert tone={q.error === 'forbidden' ? 'warn' : 'bad'}>{q.error === 'forbidden' ? l.forbidden : l.loadFailed}</AdminAlert>
  if (!q.data) return <AdminEmpty icon={icon} busy>{l.loading}</AdminEmpty>
  return null
}

// ─────────────────────────── Sistem vəziyyəti ───────────────────────────
function SystemStatus({ l, f }) {
  const q = useAdminJson('/api/admin/health/status')
  const [live, setLive] = useState(null)
  useEffect(() => {
    let alive = true
    fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (alive && j && typeof j === 'object') setLive(j) }).catch(() => {})
    return () => { alive = false }
  }, [q.data])
  const s = q.data
  const web = {
    sha: (live && /^[0-9a-f]{40}$/.test(live.sha || '') ? live.sha : BUNDLE.sha) || '',
    time: (live && typeof live.time === 'string' ? live.time : BUNDLE.time) || '',
    repo: (live && /^[\w.-]+\/[\w.-]+$/.test(live.repo || '') ? live.repo : BUNDLE.repo) || '',
  }
  const repo = (s && s.api.repo) || web.repo
  // CI: ən yeni build-in commit-i (sayt və ya API)
  const ciSha = useMemo(() => {
    if (!s) return ''
    const a = s.api.sha ? { sha: s.api.sha, t: Date.parse(s.api.builtAt || '') || 0 } : null
    const w = web.sha ? { sha: web.sha, t: Date.parse(web.time) || 0 } : null
    return (a && w ? (a.t >= w.t ? a : w) : a || w || {}).sha || ''
  }, [s, web.sha, web.time])
  const ci = useAdminJson(ciSha ? `/api/admin/health/ci?sha=${ciSha}` : '')

  const head = <AdminHeader icon="analytics" title={l.statusTitle} sub={l.statusSub}><RefreshBtn l={l} busy={q.loading} onClick={() => { q.reload(); if (ciSha) ci.reload() }} /></AdminHeader>
  const ls = <LoadState q={q} l={l} icon="analytics" />
  if (!s) return <div className="hl">{head}{ls}</div>

  const stale = BUNDLE.sha && web.sha && BUNDLE.sha !== web.sha
  const verRow = (label, sha, time, testId) => (
    <div>
      <dt>{label}</dt>
      <dd data-testid={testId}>
        {sha
          ? (commitUrl(repo, sha)
            ? <a className="hl-sha ui-mono" href={commitUrl(repo, sha)} target="_blank" rel="noopener noreferrer">{short(sha)}<Icon name="external" size={14} /></a>
            : <span className="hl-sha ui-mono">{short(sha)}</span>)
          : <span className="hl-muted">{l.unknownVer}</span>}
        {time && <span className="hl-sub"> · <When iso={time} f={f} /></span>}
      </dd>
    </div>
  )
  const b = s.backup || { state: 'unknown' }
  const diskUsed = s.disk && s.disk.total > 0 ? Math.round(((s.disk.total - s.disk.free) / s.disk.total) * 100) : null
  const ciData = ci.data
  const up = ciData && ciData.uptime

  return (
    <div className="hl">
      {head}
      {q.error && <AdminAlert tone="warn">{l.loadFailed}</AdminAlert>}
      {stale && <AdminAlert tone="note">{l.pageStale}</AdminAlert>}

      <section className="admin-section" aria-labelledby="hl-ver">
        <span id="hl-ver"><SectionTitle icon="sparkle">{l.version}</SectionTitle></span>
        <dl className="ui-kv">
          {verRow(l.site, web.sha, web.time, 'hl-web-sha')}
          {verRow(l.api, s.api.sha, s.api.builtAt, 'hl-api-sha')}
        </dl>
        {s.api.sha && web.sha && s.api.sha !== web.sha && Date.parse(s.api.builtAt || '') < Date.parse(web.time || '') && <p className="admin-hint">{l.apiOlder}</p>}
      </section>

      <section className="admin-section" aria-labelledby="hl-ci">
        <span id="hl-ci"><SectionTitle icon="check">{l.ci}</SectionTitle></span>
        {ciSha && ciData && (
          <p className="hl-row">
            <span className={`ui-badge ui-badge--${TONE[ciData.state] || 'note'}`} data-testid="hl-ci-state">{l.ciState[ciData.state] || l.ciState.unknown}</span>
            <span className="hl-sha ui-mono">{short(ciSha)}</span>
          </p>
        )}
        {ciSha && !ciData && !ci.error && <p className="hl-muted" role="status">{l.loading}</p>}
        {ciData && ciData.reason === 'no_repo' && <p className="admin-hint">{l.ciNoRepo}</p>}
        {(ci.error || (ciData && ciData.reason && ciData.reason !== 'no_repo')) && <p className="admin-hint">{l.ciUnavailable}</p>}
        {ciData && ciData.runs.length > 0 && (
          <ul className="hl-list" data-testid="hl-ci-runs">
            {ciData.runs.map((r, i) => (
              <li key={`${r.name}-${i}`}>
                <span className={`ui-badge ui-badge--${r.status !== 'completed' ? 'note' : r.conclusion === 'success' ? 'ok' : ['skipped', 'neutral', 'cancelled'].includes(r.conclusion) ? 'outline' : 'bad'}`}>{r.status !== 'completed' ? l.ciState.pending : r.conclusion === 'success' ? l.ciState.success : r.conclusion === 'failure' ? l.ciState.failure : r.conclusion}</span>
                {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer"><bdi>{r.name}</bdi></a> : <bdi>{r.name}</bdi>}
              </li>
            ))}
          </ul>
        )}
        {repo && ciSha && (
          <p><a className="ui-link" href={`https://github.com/${repo}/commit/${ciSha}/checks`} target="_blank" rel="noopener noreferrer">{l.ciAll} <Icon name="external" size={14} /></a></p>
        )}
      </section>

      <div className="hl-grid">
        <section className="admin-section" aria-labelledby="hl-srv">
          <span id="hl-srv"><SectionTitle icon="bolt">{l.server}</SectionTitle></span>
          <dl className="ui-kv">
            <div><dt>{l.uptime}</dt><dd data-testid="hl-uptime"><bdi>{duration(s.api.uptimeSec)}</bdi></dd></div>
            <div><dt>{l.started}</dt><dd><When iso={s.api.startedAt} f={f} /></dd></div>
            <div><dt>{l.memory}</dt><dd>{bytes(f, s.api.memory.rss)}</dd></div>
            <div><dt>{l.heap}</dt><dd>{bytes(f, s.api.memory.heapUsed)} / {bytes(f, s.api.memory.heapTotal)}</dd></div>
            <div><dt>Node.js</dt><dd className="ui-mono"><bdi>{s.api.node}</bdi></dd></div>
          </dl>
        </section>

        <section className="admin-section" aria-labelledby="hl-bk">
          <span id="hl-bk"><SectionTitle icon="download">{l.backup}</SectionTitle></span>
          <p className="hl-row"><span className={`ui-badge ui-badge--${TONE[b.state]}`} data-testid="hl-backup-state">{l.backupState[b.state]}</span></p>
          <dl className="ui-kv">
            <div><dt>{l.lastBackup}</dt><dd><When iso={b.at || b.snapshotAt} f={f} /></dd></div>
            {b.size != null && <div><dt>{l.backupSize}</dt><dd>{bytes(f, b.size)}</dd></div>}
            {b.snapshotBytes != null && <div><dt>{l.snapshot}</dt><dd>{bytes(f, b.snapshotBytes)}</dd></div>}
            {b.offsite && <div><dt>{l.offsite}</dt><dd><span className={`ui-badge ui-badge--${b.offsite === 'ok' ? 'ok' : b.offsite === 'failed' ? 'bad' : 'outline'}`}>{l.offsiteState[b.offsite]}</span></dd></div>}
            <div><dt>{l.interval}</dt><dd>{fill(l.everyHours, { n: b.expectedHours || 24 })}</dd></div>
          </dl>
          {b.state === 'unknown' && <p className="admin-hint">{l.backupUnknown}</p>}
          {b.source === 'snapshot' && <p className="admin-hint">{l.backupSnapshotOnly}</p>}
        </section>
      </div>

      <section className="admin-section" aria-labelledby="hl-db">
        <span id="hl-db"><SectionTitle icon="list">{l.database}</SectionTitle></span>
        <dl className="ui-kv">
          <div><dt>{l.dbFile}</dt><dd>{bytes(f, s.db.size)}</dd></div>
          <div><dt>{l.dbWal}</dt><dd>{bytes(f, s.db.wal)}</dd></div>
          <div><dt>{l.dbTotal}</dt><dd data-testid="hl-db-total">{bytes(f, s.db.total)}</dd></div>
          {s.disk && (
            <div>
              <dt>{l.disk}</dt>
              <dd>
                {fill(l.diskFree, { free: bytes(f, s.disk.free), total: bytes(f, s.disk.total) })}
                <span className={`ui-meter ui-meter--sm hl-meter${diskUsed >= 90 ? ' is-bad' : diskUsed >= 75 ? ' is-warn' : ''}`} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={diskUsed} aria-label={l.disk} style={{ '--value': `${diskUsed}%` }}><span className="ui-meter__fill" /></span>
              </dd>
            </div>
          )}
        </dl>
        {s.db.tables.length > 0 && (
          <MiniTable
            className="hl-table"
            caption={l.tables}
            captionHidden={false}
            columns={[{ key: 'name', label: l.table, render: (r) => <span className="ui-mono">{r.name}</span> }, { key: 'rows', label: l.rows, align: 'end', render: (r) => f.num(r.rows) }]}
            rows={s.db.tables.map((t) => ({ key: t.name, ...t }))}
          />
        )}
        <p className="admin-hint">{fill(l.tableCount, { n: s.db.tableCount })}</p>
      </section>

      <section className="admin-section" aria-labelledby="hl-up">
        <span id="hl-up"><SectionTitle icon="clock">{l.uptimeT}</SectionTitle></span>
        <p className="admin-section-lead">{l.uptimeNote}</p>
        {up && (
          <>
            <p className="hl-row"><span className={`ui-badge ui-badge--${up.open ? 'bad' : 'ok'}`} data-testid="hl-uptime-state">{up.open ? l.uptimeOpen : l.uptimeOk}</span></p>
            <h3 className="hl-h3">{l.incidents}</h3>
            {up.incidents.length ? (
              <ul className="hl-list">
                {up.incidents.map((i) => (
                  <li key={i.number}>
                    <span className={`ui-badge ui-badge--${i.state === 'open' ? 'bad' : 'outline'}`}>{i.state === 'open' ? l.stillOpen : l.closed}</span>
                    <span>{l.opened}: <When iso={i.createdAt} f={f} /></span>
                    {i.url && <a href={i.url} target="_blank" rel="noopener noreferrer" className="hl-sha ui-mono">#{i.number}</a>}
                  </li>
                ))}
              </ul>
            ) : <p className="hl-muted">{l.noIncidents}</p>}
          </>
        )}
        {repo && <p><a className="ui-link" href={`https://github.com/${repo}/actions/workflows/uptime.yml`} target="_blank" rel="noopener noreferrer">{l.uptimeRuns} <Icon name="external" size={14} /></a></p>}
      </section>
    </div>
  )
}

// ─────────────────────────── Xəta qrupları ───────────────────────────
const PERIOD_KEYS = [['24h', 'p24h'], ['7d', 'p7d'], ['30d', 'p30d'], ['all', 'pAll']]

function ErrorGroups({ l, f }) {
  const [status, setStatus] = useState('open')
  const [period, setPeriod] = useState('7d')
  const q = useAdminJson(`/api/admin/health/errors?status=${status}&period=${period}`)
  // Optimistik: düymə dərhal dəyişir, server cavabından sonra siyahı təzələnir
  const [pending, setPending] = useState({})
  const [failed, setFailed] = useState('')
  const toggle = async (g) => {
    const resolved = g.status !== 'resolved'
    setPending((p) => ({ ...p, [g.fp]: resolved ? 'resolved' : 'open' }))
    setFailed('')
    try {
      await apiFetch(`/api/admin/health/errors/${g.fp}/resolve`, { method: 'POST', admin: true, body: { resolved } })
      q.reload()
    } catch {
      setFailed(l.saveFailed)
      setPending((p) => { const n = { ...p }; delete n[g.fp]; return n })
    }
  }
  useEffect(() => { setPending({}) }, [q.data])
  const d = q.data
  const counts = d ? d.counts : null

  return (
    <div className="hl">
      <AdminHeader icon="alert" title={l.errorsTitle} sub={l.errorsSub}><RefreshBtn l={l} busy={q.loading} onClick={q.reload} /></AdminHeader>

      <div className="hl-filters">
        <div className="ui-segmented" role="radiogroup" aria-label={l.errorsTitle} data-testid="hl-err-status">
          {[['open', l.stOpen, counts ? counts.open + counts.reopened : null], ['resolved', l.stResolved, counts ? counts.resolved : null], ['all', l.stAll, null]].map(([k, label, n]) => (
            <button key={k} type="button" role="radio" aria-checked={status === k} onClick={() => setStatus(k)}>
              {label}{n != null && <span className="hl-count"> {f.num(n)}</span>}
            </button>
          ))}
        </div>
        <div className="ui-segmented" role="radiogroup" aria-label={l.period} data-testid="hl-err-period">
          {PERIOD_KEYS.map(([k, key]) => <button key={k} type="button" role="radio" aria-checked={period === k} onClick={() => setPeriod(k)}>{l[key]}</button>)}
        </div>
      </div>

      {failed && <AdminAlert tone="bad">{failed}</AdminAlert>}
      <LoadState q={q} l={l} icon="alert" />
      {d && (
        <>
          <p className="admin-hint">{fill(l.memNote, { since: d.since ? f.date(new Date(d.since), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—' })}</p>
          {d.dropped > 0 && <AdminAlert tone="warn">{fill(l.dropped, { n: d.dropped })}</AdminAlert>}
          {d.groups.length === 0 ? <AdminEmpty icon="check">{l.noErrors}</AdminEmpty> : (
            <ul className="hl-errs" data-testid="hl-err-list">
              {d.groups.map((g) => {
                const st = pending[g.fp] || g.status
                return (
                  <li key={g.fp} className={`admin-section hl-err hl-err--${st}`} data-testid="hl-err" data-fp={g.fp}>
                    <div className="hl-err__head">
                      <span className="ui-badge ui-badge--outline">{l.kind[g.kind] || g.kind}</span>
                      {st === 'reopened' && <span className="ui-badge ui-badge--warn" data-testid="hl-err-reopened">{l.reopened}</span>}
                      {st === 'resolved' && <span className="ui-badge ui-badge--ok">{l.stResolved}</span>}
                      <span className="ui-badge ui-badge--num">{g.count === 1 ? l.once : fill(l.times, { n: f.num(g.count) })}</span>
                    </div>
                    <p className="hl-err__msg"><bdi dir="ltr">{g.message}</bdi></p>
                    {(g.frame || g.source) && <p className="hl-err__where"><span className="ui-sr-only">{l.where}: </span><bdi dir="ltr" className="ui-mono">{g.frame || g.source}</bdi></p>}
                    <dl className="hl-err__meta">
                      <div><dt>{l.firstSeen}</dt><dd><When iso={g.first} f={f} /></dd></div>
                      <div><dt>{l.lastSeen}</dt><dd><When iso={g.last} f={f} /></dd></div>
                      {st === 'reopened' && <div><dt>{l.reopened}</dt><dd>{fill(l.reopenedN, { n: f.num(g.sinceResolved) })}</dd></div>}
                      {st === 'resolved' && g.resolvedAt && <div><dt>{l.stResolved}</dt><dd><When iso={g.resolvedAt} f={f} /></dd></div>}
                    </dl>
                    {g.pages.length > 0 && (
                      <div className="hl-err__chips"><span className="hl-err__label">{l.pages}</span>
                        {g.pages.map((p) => <span key={p.path} className="ui-badge ui-badge--outline"><bdi dir="ltr">{p.path}</bdi> · {f.num(p.count)}</span>)}
                      </div>
                    )}
                    {g.browsers.length > 0 && (
                      <div className="hl-err__chips"><span className="hl-err__label">{l.browsers}</span>
                        {g.browsers.map((b) => <span key={b.name} className="ui-badge"><bdi>{b.name}</bdi> · {f.num(b.count)}</span>)}
                      </div>
                    )}
                    {g.stack && (
                      <details className="hl-err__stack"><summary>{l.stack}</summary><pre dir="ltr">{g.stack}</pre></details>
                    )}
                    <div className="hl-err__actions">
                      <button type="button" className={`ui-btn ui-btn--sm ${st === 'resolved' ? 'ui-btn--ghost' : 'ui-btn--secondary'}`} onClick={() => toggle({ ...g, status: st })} disabled={Boolean(pending[g.fp])} data-testid="hl-err-toggle">
                        <Icon name={st === 'resolved' ? 'refresh' : 'check'} className="ui-btn__icon" /> {st === 'resolved' ? l.reopen : l.markResolved}
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

// ─────────────────────────── Sürət (Lighthouse) ───────────────────────────
function SpeedPanel({ l, f }) {
  const q = useAdminJson('/api/admin/health/speed')
  const d = q.data
  const th = (d && d.thresholds) || { lcpMs: 2500, cls: 0.1, tbtMs: 600, perf: 0.9 }
  const cell = (bad, text) => <span className={bad ? 'hl-bad' : 'hl-good'}>{text}{bad && <span className="ui-sr-only"> !</span>}</span>
  const columns = [
    { key: 'url', label: l.page, render: (r) => <bdi dir="ltr" className="ui-mono hl-url">{r.url}</bdi> },
    { key: 'perf', label: l.score, align: 'end', render: (r) => (r.latest.perf == null ? '—' : cell(r.latest.perf < th.perf, f.num(Math.round(r.latest.perf * 100)))) },
    { key: 'lcp', label: 'LCP', align: 'end', render: (r) => (r.latest.lcp == null ? '—' : cell(r.latest.lcp >= th.lcpMs, `${f.num(r.latest.lcp / 1000, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} s`)) },
    { key: 'cls', label: 'CLS', align: 'end', render: (r) => (r.latest.cls == null ? '—' : cell(r.latest.cls >= th.cls, f.num(r.latest.cls, { maximumFractionDigits: 3 }))) },
    { key: 'tbt', label: 'TBT', align: 'end', hideSm: true, render: (r) => (r.latest.tbt == null ? '—' : cell(r.latest.tbt >= th.tbtMs, `${f.num(r.latest.tbt, { maximumFractionDigits: 0 })} ms`)) },
    { key: 'trend', label: l.trend, render: (r) => <TrendCell values={r.trend.map((x) => (x.perf == null ? 0 : Math.round(x.perf * 100)))} label={fill(l.trendLabel, { page: r.url })} /> },
    { key: 'change', label: l.change, align: 'end', render: (r) => (r.regression > 0 ? <span className="hl-bad">{fill(l.worse, { n: r.regression })}</span> : r.regression < 0 ? <span className="hl-good">{fill(l.better, { n: -r.regression })}</span> : <span className="hl-muted">{l.same}</span>) },
  ]
  return (
    <div className="hl">
      <AdminHeader icon="bolt" title={l.speedTitle} sub={l.speedSub}><RefreshBtn l={l} busy={q.loading} onClick={q.reload} /></AdminHeader>
      <LoadState q={q} l={l} icon="bolt" />
      {d && !d.configured && (
        <section className="admin-section hl-setup" data-testid="hl-speed-setup" aria-labelledby="hl-setup-t">
          <h2 id="hl-setup-t" className="admin-section-title"><span className="ui-icon-tile ui-icon-tile--sm ui-icon-tile--accent" aria-hidden="true"><Icon name="info" /></span><span>{l.notConfigured}</span></h2>
          <p className="admin-section-lead">{l.setupLead}</p>
          <ol className="hl-steps">
            <li>{l.step1}</li>
            <li>{l.step2}</li>
          </ol>
          <p className="admin-hint">{l.setupAfter}</p>
        </section>
      )}
      {d && d.pages.length === 0 && d.configured && <AdminEmpty icon="bolt">{l.noRuns}</AdminEmpty>}
      {d && d.pages.length > 0 && (
        <section className="admin-section" aria-labelledby="hl-speed-t">
          <span id="hl-speed-t"><SectionTitle icon="analytics">{l.nightly}</SectionTitle></span>
          {d.lastRunAt && <p className="admin-hint" data-testid="hl-speed-last">{fill(l.lastRun, { when: f.date(new Date(d.lastRunAt), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })}</p>}
          <MiniTable className="hl-table hl-speed" caption={l.speedTitle} columns={columns} rows={d.pages.map((p) => ({ key: p.url, ...p }))} />
          <p className="admin-hint">{l.thresholds}</p>
        </section>
      )}
    </div>
  )
}

export default function SiteHealthManager({ screen = 'status' }) {
  const { lang } = useLang()
  const l = useMemo(() => withTerms(pickUi(T, lang)), [lang])
  const f = useVizFormat(lang)
  if (screen === 'errors') return <ErrorGroups l={l} f={f} />
  if (screen === 'speed') return <SpeedPanel l={l} f={f} />
  return <SystemStatus l={l} f={f} />
}
