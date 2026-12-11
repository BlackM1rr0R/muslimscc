// ═══════════════════════════════════════════════════════
// Admin: saytın İSTİFADƏÇİLƏRİ (server/users.js, docs/USER-ACCOUNTS.md)
//   GET  /api/admin/users?q=&page=&verified=&lang=&role=&joined=&active=&status=&mailed=&sort=&dir=
//        — axtarış, süzgəclər, sıralama + səhifələmə (50); facets — saylar və dillər;
//        mailCount + mailed süzgəci + "məktub sayına görə" sıralama yalnız baş adminə (server süzür)
//   GET  /api/admin/users/:id                — kart: profil faktları (sirsiz) + baş adminə göndərilən məktublar
//   POST /api/admin/users/:id/role           — { role, mosqueId? }
//   POST /api/admin/users/:id/disable        — { disabled }
//   GET  /api/admin/role-audit?page=         — rol tarixçəsi
//   Baş admin: istifadəçiləri məktub üçün seçir və ya kartdan "Məktub yaz" → onCompose([{ id, email }]) → "E-poçt göndər"
//   (MailComposer: şablonlar, təmizləmə, noreply@muslims.cc; təsdiqlənməmiş / bloklanmış / imtina etmiş — heç vaxt)
// Yalnız admin / superadmin görür (AdminPage → /api/admin/me → role).
// Qaydalar serverdədir; burada yalnız mənasız seçimlər gizlədilir:
//   superadmin heç vaxt təklif olunmur (yalnız skriptlə), admin — yalnız superadmin-ə,
//   öz hesabınız, superadmin və (admin üçün) digər admin — yalnız oxumaq üçün.
// E2E şifrəli şəxsi məlumat (sinxron, qeydlər) serverdə oxunmur — kartda da yoxdur.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import Icon from '../Icon'
import { AdminHeader, AdminEmpty, AdminAlert, AdminToast, SectionTitle } from './AdminUi'
import { AUTH_TEXT } from '../account/authText'
import {
  adminListUsers, adminRoleAudit, adminSetDisabled, adminSetRole, adminUserDetail, assignableRoles, errorKey, roleRank, validMosqueId,
} from '../../api/userAuth'

// Rus dilində say formaları (1 письмо / 2 письма / 5 писем)
const ruN = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many }

const LABELS = {
  az: {
    title: 'İstifadəçilər', sub: 'Saytın istifadəçi hesabları, rolları və onlara göndərilən məktublar', search: 'E-poçt və ya ad ilə axtar', find: 'Axtar',
    total: 'Cəmi', none: 'İstifadəçi tapılmadı', role: 'Rol', mosqueId: 'Məscidin ID-si', save: 'Rolu saxla',
    disable: 'Blokla', enable: 'Bloku aç', blocked: 'Bloklanıb', verified: 'E-poçt təsdiqlənib', unverified: 'E-poçt təsdiqlənməyib',
    created: 'Qeydiyyat', lastLogin: 'Son giriş', never: 'heç vaxt', prev: 'Əvvəlki', next: 'Növbəti', page: 'Səhifə',
    readOnly: 'Bu hesabın rolunu buradan dəyişmək olmaz', you: 'Bu sizsiniz',
    saved: 'Yadda saxlanıldı', audit: 'Rol tarixçəsi', auditNone: 'Hələ dəyişiklik yoxdur', script: 'Server skripti',
    actRole: 'Rol dəyişdi', actDisable: 'Bloklandı', actEnable: 'Blok açıldı', adminAccount: 'panel hesabı',
    errMosque: 'Məscidin ID-si: 1–64 simvol, yalnız latın hərfi, rəqəm, «-» və «_»',
    errScriptOnly: 'Baş admin rolu yalnız serverdə skriptlə verilir və alınır',
    errSuperOnly: 'Admin rolunu (və admini bloklamağı) yalnız baş admin edə bilər',
    errSelf: 'Öz rolunuzu və ya hesabınızı buradan dəyişə bilməzsiniz',
    errSessionReq: 'Bu bölmə üçün panelə e-poçt və şifrə ilə yenidən daxil olun',
    errBadRole: 'Naməlum rol',
    errForbidden: 'Bu bölmə yalnız admin və baş admin üçündür',
    filterVerified: 'E-poçt', all: 'Hamısı', onlyVerified: 'Təsdiqlənmiş', onlyUnverified: 'Təsdiqlənməmiş',
    filterLang: 'Sayt dili', anyLang: 'Bütün dillər', noLang: 'məlum deyil', sortLabel: 'Sıralama', sortNew: 'Ən yeni', sortOld: 'Ən köhnə',
    sortLogin: 'Son giriş', sortEmail: 'E-poçt (A–Z)', sortName: 'Ad (A–Z)', sortLang: 'Sayt dili (A–Z)', sortMails: 'Ən çox məktub alan',
    siteLang: 'Sayt dili', welcome: 'Xoş gəldin məktubu', welcomeNo: 'göndərilməyib', optedOut: 'Məktublardan imtina edib',
    stats: 'Təsdiqlənmiş: {v} · Təsdiqlənməmiş: {u} · İmtina edən: {o}',
    select: 'Məktub üçün seç', selectedN: 'Seçilib: {n}', selectPage: 'Bu səhifədəkiləri seç', clearSel: 'Seçimi təmizlə',
    composeSel: 'Seçilənlərə məktub yaz', composeOne: 'Məktub yaz', notEligible: 'Bu hesaba məktub göndərilmir (təsdiqlənməyib, bloklanıb və ya imtina edib)',
    filters: 'Süzgəclər', filtersN: (n) => `Süzgəclər (${n})`, clearFilters: 'Süzgəcləri təmizlə', filterRole: 'Rol', anyRole: 'Bütün rollar',
    filterJoined: 'Qeydiyyat', filterActive: 'Son giriş', anyTime: 'İstənilən vaxt', d1: 'Son 24 saat', d7: 'Son 7 gün', d30: 'Son 30 gün', d90: 'Son 90 gün', d365: 'Son il',
    neverIn: 'Heç daxil olmayıb', idle: '90 gündən çox girməyib', filterStatus: 'Vəziyyət', anyStatus: 'Hamısı', stBlocked: 'Bloklanmış', stOptout: 'İmtina edən', stMailable: 'Məktub ala bilən',
    filterMailed: 'Məktub göndərilib', mailedYes: 'Bəli', mailedNo: 'Xeyr', details: 'Ətraflı', detailsOf: (e) => `Ətraflı: ${e}`, composeTo: (e) => `Məktub yaz: ${e}`,
    mailsN: (n) => `${n} məktub göndərilib`, close: 'Bağla', card: 'İstifadəçi kartı', facts: 'Hesab', signIn: 'Giriş üsulları', password: 'Şifrə', passkeys: (n) => `Passkey: ${n}`,
    sessions: 'Aktiv sessiyalar', emailState: 'E-poçt', mailsState: 'Məktublar', acceptsMail: 'Qəbul edir', loadFailed: 'Kartın əlavə məlumatlarını yükləmək alınmadı',
    privacy: 'Şəxsi məlumatlar (sinxronizasiya, qeydlər, dua jurnalı) uçdan-uca şifrəlidir — panel onları görmür və görə bilməz.',
    manage: 'Rol və giriş', mails: 'Göndərilən məktublar', mailsNone: 'Bu istifadəçiyə hələ məktub göndərilməyib',
    mailsNote: '«Göndərildi» — poçt xidməti məktubu qəbul edib; çatdırılma və açılma izlənmir. Göndərən: noreply@muslims.cc. Kampaniya qeydləri 180 gün saxlanır.', // lang-ok[noreply]: göndərənin e-poçt ünvanı
    composeThis: 'Bu istifadəçiyə məktub yaz', whyUnverified: 'E-poçtu təsdiqlənməyib — təsdiqlənməmiş ünvana məktub göndərilmir.',
    whyBlocked: 'Hesab bloklanıb — məktub göndərilmir.', whyOptout: 'Məktublardan imtina edib — kampaniya və birbaşa məktublar göndərilmir (yalnız hesab təhlükəsizliyi məktubları gedir).',
    kind: { direct: 'Birbaşa (bir nəfərə)', selected: 'Seçilmişlərə', all: 'Hamıya', system: 'Avtomatik', welcome: 'Xoş gəldin məktubu' },
    status: { queued: 'Növbədə', sent: 'Göndərildi', failed: 'Alınmadı', skipped: 'Göndərilmədi', cancelled: 'Dayandırıldı' }, welcomeSubject: 'Xoş gəldin məktubu (avtomatik)',
  },
  en: {
    title: 'Users', sub: 'Site user accounts, roles and the emails sent to them', search: 'Search by email or name', find: 'Search',
    total: 'Total', none: 'No users found', role: 'Role', mosqueId: 'Mosque ID', save: 'Save role',
    disable: 'Block', enable: 'Unblock', blocked: 'Blocked', verified: 'Email confirmed', unverified: 'Email not confirmed',
    created: 'Signed up', lastLogin: 'Last sign-in', never: 'never', prev: 'Previous', next: 'Next', page: 'Page',
    readOnly: 'This account’s role cannot be changed here', you: 'This is you',
    saved: 'Saved', audit: 'Role history', auditNone: 'No changes yet', script: 'Server script',
    actRole: 'Role changed', actDisable: 'Blocked', actEnable: 'Unblocked', adminAccount: 'panel account',
    errMosque: 'Mosque ID: 1–64 characters, Latin letters, digits, «-» and «_» only',
    errScriptOnly: 'The superadmin role can only be granted or removed by a server script',
    errSuperOnly: 'Only a superadmin can grant or remove the admin role (or block an admin)',
    errSelf: 'You cannot change your own role or account here',
    errSessionReq: 'Sign in to the panel again with email and password to use this section',
    errBadRole: 'Unknown role',
    errForbidden: 'This section is only for admins and superadmins',
    filterVerified: 'Email', all: 'All', onlyVerified: 'Confirmed', onlyUnverified: 'Not confirmed',
    filterLang: 'Site language', anyLang: 'All languages', noLang: 'unknown', sortLabel: 'Sort', sortNew: 'Newest', sortOld: 'Oldest',
    sortLogin: 'Last sign-in', sortEmail: 'Email (A–Z)', sortName: 'Name (A–Z)', sortLang: 'Site language (A–Z)', sortMails: 'Most emails received',
    siteLang: 'Site language', welcome: 'Welcome email', welcomeNo: 'not sent', optedOut: 'Unsubscribed from emails',
    stats: 'Confirmed: {v} · Not confirmed: {u} · Unsubscribed: {o}',
    select: 'Select for email', selectedN: 'Selected: {n}', selectPage: 'Select everyone on this page', clearSel: 'Clear selection',
    composeSel: 'Email the selected users', composeOne: 'Write email', notEligible: 'This account cannot be emailed (not confirmed, blocked or unsubscribed)',
    filters: 'Filters', filtersN: (n) => `Filters (${n})`, clearFilters: 'Clear filters', filterRole: 'Role', anyRole: 'All roles',
    filterJoined: 'Signed up', filterActive: 'Last sign-in', anyTime: 'Any time', d1: 'Last 24 hours', d7: 'Last 7 days', d30: 'Last 30 days', d90: 'Last 90 days', d365: 'Last year',
    neverIn: 'Never signed in', idle: 'Inactive for 90+ days', filterStatus: 'Status', anyStatus: 'All', stBlocked: 'Blocked', stOptout: 'Unsubscribed', stMailable: 'Can receive email',
    filterMailed: 'Emailed', mailedYes: 'Yes', mailedNo: 'No', details: 'Details', detailsOf: (e) => `Details: ${e}`, composeTo: (e) => `Write email: ${e}`,
    mailsN: (n) => (n === 1 ? '1 email sent' : `${n} emails sent`), close: 'Close', card: 'User card', facts: 'Account', signIn: 'Sign-in methods', password: 'Password', passkeys: (n) => `Passkeys: ${n}`,
    sessions: 'Active sessions', emailState: 'Email', mailsState: 'Emails', acceptsMail: 'Accepts', loadFailed: 'Could not load the extra card details',
    privacy: 'Personal data (sync, notes, dua journal) is end-to-end encrypted — the panel does not and cannot see it.',
    manage: 'Role and access', mails: 'Emails sent', mailsNone: 'No emails have been sent to this user yet',
    mailsNote: '“Sent” means the mail service accepted the email; delivery and opens are not tracked. Sender: noreply@muslims.cc. Campaign records are kept for 180 days.',
    composeThis: 'Write an email to this user', whyUnverified: 'Email not confirmed — unconfirmed addresses are never emailed.',
    whyBlocked: 'Account is blocked — no emails are sent.', whyOptout: 'Unsubscribed — campaign and direct emails are not sent (only account security emails).',
    kind: { direct: 'Direct (one person)', selected: 'Selected users', all: 'Everyone', system: 'Automatic', welcome: 'Welcome email' },
    status: { queued: 'Queued', sent: 'Sent', failed: 'Failed', skipped: 'Not sent', cancelled: 'Stopped' }, welcomeSubject: 'Welcome email (automatic)',
  },
  ru: {
    title: 'Пользователи', sub: 'Аккаунты пользователей сайта, роли и отправленные им письма', search: 'Поиск по почте или имени', find: 'Найти',
    total: 'Всего', none: 'Пользователи не найдены', role: 'Роль', mosqueId: 'ID мечети', save: 'Сохранить роль',
    disable: 'Заблокировать', enable: 'Разблокировать', blocked: 'Заблокирован', verified: 'Почта подтверждена', unverified: 'Почта не подтверждена',
    created: 'Регистрация', lastLogin: 'Последний вход', never: 'никогда', prev: 'Назад', next: 'Далее', page: 'Страница',
    readOnly: 'Роль этого аккаунта здесь изменить нельзя', you: 'Это вы',
    saved: 'Сохранено', audit: 'История ролей', auditNone: 'Изменений пока нет', script: 'Серверный скрипт',
    actRole: 'Роль изменена', actDisable: 'Заблокирован', actEnable: 'Разблокирован', adminAccount: 'аккаунт панели',
    // lang-ok[ID]: texniki identifikator (latın hərfləri) — mətn yox
    errMosque: 'ID мечети: 1–64 символа, только латинские буквы, цифры, «-» и «_»',
    errScriptOnly: 'Роль суперадминистратора выдаётся и снимается только серверным скриптом',
    errSuperOnly: 'Выдавать и снимать роль администратора (и блокировать администратора) может только суперадминистратор',
    errSelf: 'Здесь нельзя менять собственную роль или аккаунт',
    errSessionReq: 'Чтобы открыть этот раздел, войдите в панель снова по почте и паролю',
    errBadRole: 'Неизвестная роль',
    errForbidden: 'Этот раздел только для администраторов и суперадминистраторов',
    filterVerified: 'Почта', all: 'Все', onlyVerified: 'Подтверждена', onlyUnverified: 'Не подтверждена',
    filterLang: 'Язык сайта', anyLang: 'Все языки', noLang: 'неизвестен', sortLabel: 'Сортировка', sortNew: 'Сначала новые', sortOld: 'Сначала старые',
    sortLogin: 'Последний вход', sortEmail: 'Почта (А–Я)', sortName: 'Имя (А–Я)', sortLang: 'Язык сайта (А–Я)', sortMails: 'Больше всего писем',
    siteLang: 'Язык сайта', welcome: 'Приветственное письмо', welcomeNo: 'не отправлено', optedOut: 'Отписался от писем',
    stats: 'Подтверждены: {v} · Не подтверждены: {u} · Отписались: {o}',
    select: 'Выбрать для письма', selectedN: 'Выбрано: {n}', selectPage: 'Выбрать всех на странице', clearSel: 'Сбросить выбор',
    composeSel: 'Написать выбранным', composeOne: 'Написать письмо', notEligible: 'Этому аккаунту письма не отправляются (почта не подтверждена, аккаунт заблокирован или отписан)',
    filters: 'Фильтры', filtersN: (n) => `Фильтры (${n})`, clearFilters: 'Сбросить фильтры', filterRole: 'Роль', anyRole: 'Все роли',
    filterJoined: 'Регистрация', filterActive: 'Последний вход', anyTime: 'Любое время', d1: 'За 24 часа', d7: 'За 7 дней', d30: 'За 30 дней', d90: 'За 90 дней', d365: 'За год',
    neverIn: 'Ни разу не входил', idle: 'Не входил больше 90 дней', filterStatus: 'Состояние', anyStatus: 'Все', stBlocked: 'Заблокированные', stOptout: 'Отписавшиеся', stMailable: 'Могут получать письма',
    filterMailed: 'Письма отправлялись', mailedYes: 'Да', mailedNo: 'Нет', details: 'Подробнее', detailsOf: (e) => `Подробнее: ${e}`, composeTo: (e) => `Написать письмо: ${e}`,
    mailsN: (n) => `${n} ${ruN(n, 'письмо отправлено', 'письма отправлено', 'писем отправлено')}`, close: 'Закрыть', card: 'Карточка пользователя', facts: 'Аккаунт', signIn: 'Способы входа', password: 'Пароль', passkeys: (n) => `Ключи доступа: ${n}`,
    sessions: 'Активные сеансы', emailState: 'Почта', mailsState: 'Письма', acceptsMail: 'Получает', loadFailed: 'Не удалось загрузить дополнительные данные карточки',
    privacy: 'Личные данные (синхронизация, заметки, журнал дуа) зашифрованы сквозным шифрованием — панель их не видит и не может увидеть.',
    manage: 'Роль и доступ', mails: 'Отправленные письма', mailsNone: 'Этому пользователю ещё не отправляли писем',
    mailsNote: '«Отправлено» — почтовый сервис принял письмо; доставка и открытия не отслеживаются. Отправитель: noreply@muslims.cc. Записи рассылок хранятся 180 дней.', // lang-ok[noreply]: göndərənin e-poçt ünvanı
    composeThis: 'Написать письмо этому пользователю', whyUnverified: 'Почта не подтверждена — на неподтверждённые адреса письма не отправляются.',
    whyBlocked: 'Аккаунт заблокирован — письма не отправляются.', whyOptout: 'Отписался — рассылки и личные письма не отправляются (только письма о безопасности аккаунта).',
    kind: { direct: 'Лично (одному)', selected: 'Выбранным', all: 'Всем', system: 'Автоматически', welcome: 'Приветственное письмо' },
    status: { queued: 'В очереди', sent: 'Отправлено', failed: 'Не удалось', skipped: 'Не отправлено', cancelled: 'Остановлено' }, welcomeSubject: 'Приветственное письмо (автоматически)',
  },
  tr: {
    title: 'Kullanıcılar', sub: 'Sitenin kullanıcı hesapları, rolleri ve onlara gönderilen e-postalar', search: 'E-posta veya ada göre ara', find: 'Ara',
    total: 'Toplam', none: 'Kullanıcı bulunamadı', role: 'Rol', mosqueId: 'Cami kimliği', save: 'Rolü kaydet',
    disable: 'Engelle', enable: 'Engeli kaldır', blocked: 'Engellendi', verified: 'E-posta onaylandı', unverified: 'E-posta onaylanmadı',
    created: 'Kayıt', lastLogin: 'Son giriş', never: 'hiç', prev: 'Önceki', next: 'Sonraki', page: 'Sayfa',
    readOnly: 'Bu hesabın rolü buradan değiştirilemez', you: 'Bu sizsiniz',
    saved: 'Kaydedildi', audit: 'Rol geçmişi', auditNone: 'Henüz değişiklik yok', script: 'Sunucu betiği',
    actRole: 'Rol değişti', actDisable: 'Engellendi', actEnable: 'Engel kaldırıldı', adminAccount: 'panel hesabı',
    errMosque: 'Cami kimliği: 1–64 karakter, yalnızca Latin harfleri, rakamlar, «-» ve «_»',
    errScriptOnly: 'Süper yönetici rolü yalnızca sunucuda betikle verilir ve alınır',
    errSuperOnly: 'Yönetici rolünü (ve yöneticiyi engellemeyi) yalnızca süper yönetici yapabilir',
    errSelf: 'Kendi rolünüzü veya hesabınızı buradan değiştiremezsiniz',
    errSessionReq: 'Bu bölüm için panele e-posta ve şifreyle yeniden giriş yapın',
    errBadRole: 'Bilinmeyen rol',
    errForbidden: 'Bu bölüm yalnızca yöneticiler ve süper yöneticiler içindir',
    filterVerified: 'E-posta', all: 'Tümü', onlyVerified: 'Onaylı', onlyUnverified: 'Onaysız',
    filterLang: 'Site dili', anyLang: 'Tüm diller', noLang: 'bilinmiyor', sortLabel: 'Sıralama', sortNew: 'En yeni', sortOld: 'En eski',
    sortLogin: 'Son giriş', sortEmail: 'E-posta (A–Z)', sortName: 'Ad (A–Z)', sortLang: 'Site dili (A–Z)', sortMails: 'En çok e-posta alan',
    siteLang: 'Site dili', welcome: 'Hoş geldin e-postası', welcomeNo: 'gönderilmedi', optedOut: 'E-postalardan çıktı',
    stats: 'Onaylı: {v} · Onaysız: {u} · Abonelikten çıkan: {o}',
    select: 'E-posta için seç', selectedN: 'Seçildi: {n}', selectPage: 'Bu sayfadakileri seç', clearSel: 'Seçimi temizle',
    composeSel: 'Seçilenlere e-posta yaz', composeOne: 'E-posta yaz', notEligible: 'Bu hesaba e-posta gönderilmez (onaysız, engelli veya abonelikten çıkmış)',
    filters: 'Filtreler', filtersN: (n) => `Filtreler (${n})`, clearFilters: 'Filtreleri temizle', filterRole: 'Rol', anyRole: 'Tüm roller',
    filterJoined: 'Kayıt', filterActive: 'Son giriş', anyTime: 'Herhangi bir zaman', d1: 'Son 24 saat', d7: 'Son 7 gün', d30: 'Son 30 gün', d90: 'Son 90 gün', d365: 'Son bir yıl',
    neverIn: 'Hiç giriş yapmadı', idle: '90 günden uzun süredir girmedi', filterStatus: 'Durum', anyStatus: 'Tümü', stBlocked: 'Engelli', stOptout: 'Abonelikten çıkan', stMailable: 'E-posta alabilen',
    filterMailed: 'E-posta gönderildi', mailedYes: 'Evet', mailedNo: 'Hayır', details: 'Ayrıntılar', detailsOf: (e) => `Ayrıntılar: ${e}`, composeTo: (e) => `E-posta yaz: ${e}`,
    mailsN: (n) => `${n} e-posta gönderildi`, close: 'Kapat', card: 'Kullanıcı kartı', facts: 'Hesap', signIn: 'Giriş yöntemleri', password: 'Şifre', passkeys: (n) => `Geçiş anahtarı: ${n}`,
    sessions: 'Etkin oturumlar', emailState: 'E-posta', mailsState: 'E-postalar', acceptsMail: 'Kabul ediyor', loadFailed: 'Kartın ek bilgileri yüklenemedi',
    privacy: 'Kişisel veriler (senkronizasyon, notlar, dua günlüğü) uçtan uca şifrelidir — panel bunları görmez ve göremez.',
    manage: 'Rol ve erişim', mails: 'Gönderilen e-postalar', mailsNone: 'Bu kullanıcıya henüz e-posta gönderilmedi',
    mailsNote: '«Gönderildi» — e-posta hizmeti iletiyi kabul etti; teslim ve açılma izlenmez. Gönderen: noreply@muslims.cc. Kampanya kayıtları 180 gün saklanır.',
    composeThis: 'Bu kullanıcıya e-posta yaz', whyUnverified: 'E-posta onaylanmadı — onaysız adreslere e-posta gönderilmez.',
    whyBlocked: 'Hesap engellendi — e-posta gönderilmez.', whyOptout: 'Abonelikten çıktı — kampanya ve doğrudan e-postalar gönderilmez (yalnızca hesap güvenliği e-postaları).',
    kind: { direct: 'Doğrudan (tek kişi)', selected: 'Seçilenlere', all: 'Herkese', system: 'Otomatik', welcome: 'Hoş geldin e-postası' },
    status: { queued: 'Sırada', sent: 'Gönderildi', failed: 'Başarısız', skipped: 'Gönderilmedi', cancelled: 'Durduruldu' }, welcomeSubject: 'Hoş geldin e-postası (otomatik)',
  },
  ar: {
    title: 'المستخدمون', sub: 'حسابات مستخدمي الموقع وأدوارهم والرسائل المرسلة إليهم', search: 'ابحث بالبريد الإلكتروني أو الاسم', find: 'بحث',
    total: 'المجموع', none: 'لم يُعثر على مستخدمين', role: 'الدور', mosqueId: 'معرّف المسجد', save: 'حفظ الدور',
    disable: 'حظر', enable: 'رفع الحظر', blocked: 'محظور', verified: 'البريد مؤكَّد', unverified: 'البريد غير مؤكَّد',
    created: 'التسجيل', lastLogin: 'آخر دخول', never: 'أبدًا', prev: 'السابق', next: 'التالي', page: 'الصفحة',
    readOnly: 'لا يمكن تغيير دور هذا الحساب من هنا', you: 'هذا أنت',
    saved: 'تم الحفظ', audit: 'سجل الأدوار', auditNone: 'لا توجد تغييرات بعد', script: 'سكربت الخادم',
    actRole: 'تغيّر الدور', actDisable: 'حُظر', actEnable: 'رُفع الحظر', adminAccount: 'حساب اللوحة',
    errMosque: 'معرّف المسجد: من 1 إلى 64 رمزًا، حروف لاتينية وأرقام و«-» و«_» فقط',
    errScriptOnly: 'دور المشرف الأعلى يُمنح ويُسحب بسكربت على الخادم فقط',
    errSuperOnly: 'لا يمنح دور المشرف ولا يسحبه (ولا يحظر مشرفًا) إلا المشرف الأعلى',
    errSelf: 'لا يمكنك تغيير دورك أو حسابك من هنا',
    errSessionReq: 'لاستخدام هذا القسم سجّل الدخول إلى اللوحة مجددًا بالبريد وكلمة المرور',
    errBadRole: 'دور غير معروف',
    errForbidden: 'هذا القسم للمشرفين والمشرفين الأعلين فقط',
    filterVerified: 'البريد', all: 'الكل', onlyVerified: 'مؤكَّد', onlyUnverified: 'غير مؤكَّد',
    filterLang: 'لغة الموقع', anyLang: 'كل اللغات', noLang: 'غير معروفة', sortLabel: 'الترتيب', sortNew: 'الأحدث', sortOld: 'الأقدم',
    sortLogin: 'آخر دخول', sortEmail: 'البريد (أبجديًا)', sortName: 'الاسم (أبجديًا)', sortLang: 'لغة الموقع (أبجديًا)', sortMails: 'الأكثر استلامًا للرسائل',
    siteLang: 'لغة الموقع', welcome: 'رسالة الترحيب', welcomeNo: 'لم تُرسل', optedOut: 'ألغى الاشتراك في الرسائل',
    stats: 'مؤكَّدون: {v} · غير مؤكَّدين: {u} · ألغوا الاشتراك: {o}',
    select: 'اختر للمراسلة', selectedN: 'المحدَّدون: {n}', selectPage: 'حدّد كل من في هذه الصفحة', clearSel: 'مسح التحديد',
    composeSel: 'راسل المحدَّدين', composeOne: 'اكتب رسالة', notEligible: 'لا تُرسل رسائل إلى هذا الحساب (غير مؤكَّد أو محظور أو ألغى الاشتراك)',
    filters: 'عوامل التصفية', filtersN: (n) => `عوامل التصفية (${n})`, clearFilters: 'مسح عوامل التصفية', filterRole: 'الدور', anyRole: 'كل الأدوار',
    filterJoined: 'التسجيل', filterActive: 'آخر دخول', anyTime: 'أي وقت', d1: 'آخر 24 ساعة', d7: 'آخر 7 أيام', d30: 'آخر 30 يومًا', d90: 'آخر 90 يومًا', d365: 'آخر سنة',
    neverIn: 'لم يسجّل الدخول قط', idle: 'لم يدخل منذ أكثر من 90 يومًا', filterStatus: 'الحالة', anyStatus: 'الكل', stBlocked: 'محظورون', stOptout: 'ألغوا الاشتراك', stMailable: 'يمكنهم استلام الرسائل',
    filterMailed: 'أُرسلت إليه رسائل', mailedYes: 'نعم', mailedNo: 'لا', details: 'التفاصيل', detailsOf: (e) => `التفاصيل: ${e}`, composeTo: (e) => `اكتب رسالة: ${e}`,
    mailsN: (n) => `عدد الرسائل المرسلة: ${n}`, close: 'إغلاق', card: 'بطاقة المستخدم', facts: 'الحساب', signIn: 'طرق الدخول', password: 'كلمة المرور', passkeys: (n) => `مفاتيح المرور: ${n}`,
    sessions: 'الجلسات النشطة', emailState: 'البريد', mailsState: 'الرسائل', acceptsMail: 'يقبل', loadFailed: 'تعذّر تحميل التفاصيل الإضافية للبطاقة',
    privacy: 'البيانات الشخصية (المزامنة والملاحظات وسجل الأدعية) مشفّرة من طرف إلى طرف — اللوحة لا تراها ولا تستطيع رؤيتها.',
    manage: 'الدور والوصول', mails: 'الرسائل المرسلة', mailsNone: 'لم تُرسل أي رسالة إلى هذا المستخدم بعد',
    mailsNote: '«أُرسلت» تعني أن خدمة البريد قبلت الرسالة؛ لا يُتتبّع التسليم ولا الفتح. المرسل: noreply@muslims.cc. تُحفظ سجلات الحملات 180 يومًا.', // lang-ok[noreply]: göndərənin e-poçt ünvanı
    composeThis: 'اكتب رسالة إلى هذا المستخدم', whyUnverified: 'البريد غير مؤكَّد — لا تُرسل رسائل إلى عناوين غير مؤكَّدة.',
    whyBlocked: 'الحساب محظور — لا تُرسل رسائل.', whyOptout: 'ألغى الاشتراك — لا تُرسل الحملات ولا الرسائل المباشرة (فقط رسائل أمان الحساب).',
    kind: { direct: 'مباشرة (لشخص واحد)', selected: 'للمحدَّدين', all: 'للجميع', system: 'تلقائية', welcome: 'رسالة الترحيب' },
    status: { queued: 'في الانتظار', sent: 'أُرسلت', failed: 'فشلت', skipped: 'لم تُرسل', cancelled: 'أُوقفت' }, welcomeSubject: 'رسالة الترحيب (تلقائية)',
  },
}

const sameEmail = (a, b) => Boolean(a && b) && String(a).trim().toLowerCase() === String(b).trim().toLowerCase()

/** Bu hesabın rolunu / blokunu panel istifadəçisi dəyişə bilərmi (server qaydasının əksi)? */
function editable(actorRole, actorEmail, u) {
  if (sameEmail(actorEmail, u.email)) return false
  if (u.role === 'superadmin') return false
  if (u.role === 'admin' && actorRole !== 'superadmin') return false
  return roleRank(actorRole) >= roleRank('admin')
}

const fillN = (s, vars) => String(s).replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? '' : String(vars[k])))
/** Məktub ala bilərmi (server də eyni qaydanı tətbiq edir): təsdiqli, bloklanmamış, imtina etməmiş */
const mailable = (u) => Boolean(u.emailVerified && !u.disabled && !u.emailOptOut)
// Sıralama seçimi → API (sort, dir); 'new' — köhnə susmaya görə (id DESC)
const SORTS = { new: ['', ''], old: ['created', 'asc'], login: ['lastLogin', 'desc'], email: ['email', 'asc'], name: ['name', 'asc'], lang: ['lang', 'asc'], mails: ['mails', 'desc'] }
const NO_FILTERS = { verified: '', lang: '', role: '', joined: '', active: '', status: '', mailed: '' }
const ROLE_LIST = ['user', 'mosque_rep', 'editor', 'admin', 'superadmin']
const initial = (u) => { const s = String(u.displayName || u.email || '?').trim(); return s ? [...s][0].toLocaleUpperCase() : '?' }

function RoleBadges({ u, l, roles, me }) {
  return (
    <span className="admin-user__badges">
      <span className={`ui-badge${u.role === 'superadmin' ? ' admin-role-badge--super' : u.role === 'admin' ? ' ui-badge--solid' : u.role === 'user' ? '' : ' ui-badge--brand'}`}>{roles[u.role] || u.role}</span>
      {u.mosqueId && <span className="ui-badge ui-badge--outline"><Icon name="mosques" size={14} /> <bdi>{u.mosqueId}</bdi></span>}
      <span className={`ui-badge ${u.emailVerified ? 'ui-badge--ok' : 'ui-badge--warn'}`}>{u.emailVerified ? l.verified : l.unverified}</span>
      {u.disabled && <span className="ui-badge ui-badge--bad">{l.blocked}</span>}
      {u.emailOptOut && <span className="ui-badge ui-badge--note" data-testid="user-optout">{l.optedOut}</span>}
      {me && <span className="ui-badge ui-badge--note">{l.you}</span>}
    </span>
  )
}

function UserRow({ u, l, roles, fmt, me, selectable, checked, onToggle, onOpen, onCompose }) {
  const canMail = mailable(u)
  return (
    <li className="admin-urow" data-testid="admin-user" data-email={u.email}>
      {selectable && (
        <label className="admin-urow__pick" title={canMail ? l.select : l.notEligible}>
          <input type="checkbox" checked={checked} disabled={!canMail} onChange={() => onToggle(u)} aria-label={`${l.select}: ${u.email || ''}`} data-testid="user-pick" />
        </label>
      )}
      <span className="admin-urow__avatar" aria-hidden="true">{initial(u)}</span>
      <div className="admin-urow__who">
        <strong className="admin-urow__email"><bdi>{u.email || '—'}</bdi></strong>
        {u.displayName && <span className="admin-user__name"><bdi>{u.displayName}</bdi></span>}
        <RoleBadges u={u} l={l} roles={roles} me={me} />
      </div>
      <div className="admin-urow__meta" data-testid="user-extra">
        <span>{l.siteLang}: <span className="ui-num">{u.siteLang ? u.siteLang.toUpperCase() : l.noLang}</span></span>
        <span>{l.created}: {fmt(u.createdAt)}</span>
        <span>{l.lastLogin}: {u.lastLoginAt ? fmt(u.lastLoginAt) : l.never}</span>
      </div>
      <div className="admin-urow__actions">
        {u.mailCount != null && (
          <span className={`ui-badge admin-urow__mails${u.mailCount ? ' ui-badge--brand' : ''}`} data-testid="user-mailcount" title={l.mailsN(u.mailCount)}>
            <Icon name="mail" size={14} /> <span aria-hidden="true" className="ui-num">{u.mailCount}</span><span className="ui-sr-only">{l.mailsN(u.mailCount)}</span>
          </span>
        )}
        {onCompose && canMail && (
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm admin-urow__icon" onClick={() => onCompose([{ id: u.id, email: u.email }])} aria-label={l.composeTo(u.email)} title={l.composeOne}>
            <Icon name="send" className="ui-btn__icon" />
          </button>
        )}
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={(e) => onOpen(u, e.currentTarget)} aria-label={l.detailsOf(u.email)} aria-haspopup="dialog" data-testid="user-open">
          {l.details} <Icon name="chevron" size={16} className="ui-flip-rtl" />
        </button>
      </div>
    </li>
  )
}

/** İstifadəçi kartı (yan çekməcə): faktlar, rol/blok, göndərilən məktublar, "Məktub yaz" */
function UserDrawer({ id, seed, actorRole, actorEmail, l, roles, fmt, fmtDay, onClose, onSaved, onCompose, errMsg }) {
  const { lang } = useLang()
  const [detail, setDetail] = useState(null)
  const [mails, setMails] = useState(null)
  const [loadErr, setLoadErr] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const u = useMemo(() => (detail ? { ...(seed || {}), ...detail } : seed), [seed, detail])
  const [role, setRole] = useState(u ? u.role : 'user')
  const [mosque, setMosque] = useState(u ? u.mosqueId || '' : '')
  const panelRef = useRef(null)
  const headRef = useRef(null)

  useEffect(() => {
    let alive = true
    adminUserDetail(id).then(
      (r) => { if (!alive) return; setDetail(r && r.user ? r.user : null); setMails(r && Array.isArray(r.mails) ? r.mails : null) },
      () => { if (alive) setLoadErr(true) },
    )
    return () => { alive = false }
  }, [id])
  useEffect(() => { if (u) { setRole(u.role); setMosque(u.mosqueId || '') } }, [u && u.role, u && u.mosqueId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fokus başlığa; Escape bağlayır; Tab çekməcədən çıxmır; fon sürüşmür
  useEffect(() => {
    headRef.current && headRef.current.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])
  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); return }
    if (e.key !== 'Tab' || !panelRef.current) return
    const f = [...panelRef.current.querySelectorAll('button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex="-1"]')]
    if (!f.length) return
    const first = f[0], last = f[f.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }

  const me = u ? sameEmail(actorEmail, u.email) : false
  const canEdit = u ? editable(actorRole, actorEmail, u) : false
  const options = assignableRoles(actorRole)
  const dirty = u ? role !== u.role || (role === 'mosque_rep' && mosque.trim() !== (u.mosqueId || '')) : false
  const act = async (fn) => {
    setBusy(true); setErr('')
    try { const r = await fn(); if (r && r.user) setDetail((d) => ({ ...(d || {}), ...r.user })); onSaved(r && r.user) } catch (e) { setErr(errMsg(e)) } finally { setBusy(false) }
  }
  const saveRole = () => {
    if (role === 'mosque_rep' && !validMosqueId(mosque.trim())) { setErr(l.errMosque); return }
    act(() => adminSetRole(u.id, role, mosque.trim()))
  }
  const why = u && !mailable(u) ? (!u.emailVerified ? l.whyUnverified : u.disabled ? l.whyBlocked : l.whyOptout) : ''
  const providers = detail ? [detail.hasPassword && l.password, ...(detail.providers || []).map((p) => (p === 'google' ? 'Google' : p)), detail.passkeys ? l.passkeys(detail.passkeys) : null].filter(Boolean) : null

  return createPortal(
    <div className="admin-drawer" dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={panelRef} className="admin-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="admin-drawer-title" onKeyDown={onKeyDown} data-testid="user-drawer" data-email={u ? u.email : ''}>
        <header className="admin-drawer__head">
          {u && <span className="admin-urow__avatar admin-urow__avatar--lg" aria-hidden="true">{initial(u)}</span>}
          <div className="admin-drawer__id">
            <p className="admin-drawer__kicker">{l.card}</p>
            <h2 id="admin-drawer-title" ref={headRef} tabIndex={-1}><bdi>{u ? u.email : '…'}</bdi></h2>
            {u && u.displayName && <p className="admin-user__name"><bdi>{u.displayName}</bdi></p>}
          </div>
          <button type="button" className="admin-search__close" onClick={onClose} aria-label={l.close}><Icon name="close" size={20} /></button>
        </header>

        {!u ? <AdminEmpty busy /> : (
          <div className="admin-drawer__body">
            <RoleBadges u={u} l={l} roles={roles} me={me} />
            {loadErr && <AdminAlert tone="warn">{l.loadFailed}</AdminAlert>}
            {err && <AdminAlert>{err}</AdminAlert>}

            <section className="admin-drawer__sec" aria-labelledby="admin-drawer-facts">
              <h3 id="admin-drawer-facts">{l.facts}</h3>
              <dl className="admin-facts">
                <div><dt>{l.created}</dt><dd>{fmt(u.createdAt)}</dd></div>
                <div><dt>{l.lastLogin}</dt><dd>{u.lastLoginAt ? fmt(u.lastLoginAt) : l.never}</dd></div>
                <div><dt>{l.siteLang}</dt><dd className="ui-num">{u.siteLang ? u.siteLang.toUpperCase() : l.noLang}</dd></div>
                <div><dt>{l.emailState}</dt><dd>{u.emailVerified ? l.verified : l.unverified}</dd></div>
                {providers && <div><dt>{l.signIn}</dt><dd>{providers.join(' · ') || '—'}</dd></div>}
                {detail && <div><dt>{l.sessions}</dt><dd className="ui-num">{detail.activeSessions}</dd></div>}
                <div><dt>{l.welcome}</dt><dd>{u.welcomeSentAt ? fmt(u.welcomeSentAt) : l.welcomeNo}</dd></div>
                <div><dt>{l.mailsState}</dt><dd>{u.emailOptOut ? l.optedOut : l.acceptsMail}</dd></div>
              </dl>
              <p className="admin-drawer__note"><Icon name="lock" size={16} /> {l.privacy}</p>
            </section>

            <section className="admin-drawer__sec" aria-labelledby="admin-drawer-manage">
              <h3 id="admin-drawer-manage">{l.manage}</h3>
              {canEdit ? (
                <div className="admin-user__controls">
                  <label className="ui-field">
                    <span className="ui-field__label">{l.role}</span>
                    <select className="ui-select ui-select--sm" value={role} onChange={(e) => setRole(e.target.value)} disabled={busy} data-testid="role-select">
                      {/* Cari rol təklif siyahısında yoxdursa da görünsün (məs. admin superadmin-ə) */}
                      {[...new Set([...options, ...(options.includes(u.role) ? [] : [u.role])])].map(r => (
                        <option key={r} value={r} disabled={!options.includes(r)}>{roles[r] || r}</option>
                      ))}
                    </select>
                  </label>
                  {role === 'mosque_rep' && (
                    <label className="ui-field">
                      <span className="ui-field__label">{l.mosqueId}</span>
                      <input className="ui-input ui-input--sm" value={mosque} onChange={(e) => setMosque(e.target.value)} maxLength={64} spellCheck={false} autoCapitalize="none" placeholder="baku-taza-pir" disabled={busy} />
                    </label>
                  )}
                  <div className="admin-user__btns">
                    <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={saveRole} disabled={busy || !dirty}>{l.save}</button>
                    <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => act(() => adminSetDisabled(u.id, !u.disabled))} disabled={busy}>
                      <Icon name={u.disabled ? 'check' : 'close'} className="ui-btn__icon" /> {u.disabled ? l.enable : l.disable}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="admin-user__ro"><Icon name="lock" size={16} /> {l.readOnly}</p>
              )}
            </section>

            {mails !== null && (
              <section className="admin-drawer__sec" aria-labelledby="admin-drawer-mails">
                <h3 id="admin-drawer-mails">{l.mails} <span className="ui-badge ui-num">{mails.filter((x) => x.kind !== 'welcome').length}</span></h3>
                {onCompose && (mailable(u) ? (
                  <p><button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => onCompose([{ id: u.id, email: u.email }])} data-testid="drawer-compose">
                    <Icon name="mail" className="ui-btn__icon" /> {l.composeThis}
                  </button></p>
                ) : <p className="admin-drawer__note" data-testid="drawer-no-mail"><Icon name="info" size={16} /> {why}</p>)}
                {mails.length === 0 ? <p className="admin-drawer__empty">{l.mailsNone}</p> : (
                  <ol className="admin-mails" data-testid="user-mails">
                    {mails.map((x, i) => (
                      <li key={`${x.campaignId ?? 'w'}-${i}`} className="admin-mails__item" data-kind={x.kind} data-status={x.status}>
                        <span className="admin-mails__subj"><bdi>{x.kind === 'welcome' ? l.welcomeSubject : x.subject}</bdi></span>
                        <span className="admin-mails__meta">
                          <time dateTime={new Date(x.at).toISOString()}>{fmtDay(x.at)}</time>
                          <span className="ui-badge ui-badge--outline">{l.kind[x.kind] || x.kind}</span>
                          <span className={`ui-badge ${x.status === 'sent' ? 'ui-badge--ok' : x.status === 'failed' ? 'ui-badge--bad' : x.status === 'queued' ? 'ui-badge--note' : ''}`}>{l.status[x.status] || x.status}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
                <p className="admin-drawer__note admin-drawer__note--small">{l.mailsNote}</p>
              </section>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

export default function UserManager({ actorRole = 'admin', actorEmail = '', onCompose, initialQuery = '', openUserId = null }) {
  const { lang } = useLang()
  const l = pickUi(LABELS, lang)
  const common = pickUi(AUTH_TEXT, lang)
  const roles = common.roles
  const superAdmin = actorRole === 'superadmin'
  const [q, setQ] = useState(initialQuery)
  const [query, setQuery] = useState(initialQuery)
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [toast, setToast] = useState('')
  const [audit, setAudit] = useState(null)
  const [auditPage, setAuditPage] = useState(1)
  const [filters, setFilters] = useState(NO_FILTERS)
  const [sortKey, setSortKey] = useState('new')
  const [showFilters, setShowFilters] = useState(false)
  // Məktub üçün seçilənlər (yalnız baş admin): id → { id, email }; səhifələr arasında qalır
  const [picked, setPicked] = useState({})
  // Açıq kart: { id, seed, opener }
  const [drawer, setDrawer] = useState(() => (openUserId ? { id: openUserId, seed: null, opener: null } : null))
  const toastTimer = useRef(0)

  const fmt = useMemo(() => {
    let f = null
    try { f = new Intl.DateTimeFormat(lang === 'az' ? 'az-Latn-AZ' : lang, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) } catch { /* köhnə brauzer */ }
    return (ms) => (ms ? (f ? f.format(new Date(ms)) : new Date(ms).toLocaleString()) : '')
  }, [lang])
  const fmtDay = useMemo(() => {
    let f = null
    try { f = new Intl.DateTimeFormat(lang === 'az' ? 'az-Latn-AZ' : lang, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) } catch { /* köhnə brauzer */ }
    return (ms) => (ms ? (f ? f.format(new Date(ms)) : new Date(ms).toLocaleString()) : '')
  }, [lang])

  const errMsg = useCallback((e) => {
    if (e && e.local) return l[e.local]
    const k = errorKey(e)
    return l[k] || common[k] || common.errUnknown
  }, [l, common])

  const load = useCallback(async () => {
    setErr('')
    const [sort, dir] = SORTS[sortKey] || SORTS.new
    try { setData(await adminListUsers({ q: query, page, sort, dir, ...filters })) } catch (e) { setErr(errMsg(e)); setData({ users: [], total: 0, page, pageSize: 50 }) }
  }, [query, page, filters, sortKey, errMsg])
  useEffect(() => { load() }, [load])

  const loadAudit = useCallback(async () => {
    try { setAudit(await adminRoleAudit(auditPage)) } catch { setAudit({ entries: [], page: auditPage, pageSize: 50 }) }
  }, [auditPage])
  useEffect(() => { loadAudit() }, [loadAudit])
  useEffect(() => () => clearTimeout(toastTimer.current), [])

  const onSaved = (u) => {
    setErr('')
    if (u) setData(d => d && ({ ...d, users: d.users.map(x => (x.id === u.id ? { ...x, ...u } : x)) }))
    setToast(l.saved)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2400)
    loadAudit()
  }

  const pages = data ? Math.max(1, Math.ceil((data.total || 0) / (data.pageSize || 50))) : 1
  const pickedList = Object.values(picked)
  const toggle = (u) => setPicked((p) => {
    const next = { ...p }
    if (next[u.id]) delete next[u.id]
    else next[u.id] = { id: u.id, email: u.email }
    return next
  })
  const pickPage = () => setPicked((p) => {
    const next = { ...p }
    for (const u of (data && data.users) || []) if (mailable(u)) next[u.id] = { id: u.id, email: u.email }
    return next
  })
  const facets = data && data.facets
  const langOptions = facets && Array.isArray(facets.langs) ? facets.langs.filter((x) => x.lang !== 'none') : []
  const setFilter = (k) => (e) => { const v = e.target.value; setFilters((f) => ({ ...f, [k]: v })); setPage(1) }
  const activeFilters = Object.values(filters).filter(Boolean).length
  const actText = { role: l.actRole, disable: l.actDisable, enable: l.actEnable }
  const open = (u, opener) => setDrawer({ id: u.id, seed: u, opener })
  const closeDrawer = () => {
    const back = drawer && drawer.opener
    setDrawer(null)
    if (back && document.contains(back)) requestAnimationFrame(() => back.focus())
  }
  const composeFromDrawer = onCompose ? (list) => { setDrawer(null); onCompose(list) } : undefined
  // Kartın ilkin məlumatı siyahıdakı sətirdən (rol/blok dəyişəndə də təzə qalır); axtarışdan gələndə — serverdən
  const drawerSeed = drawer ? ((data && data.users.find((x) => x.id === drawer.id)) || drawer.seed) : null

  const periodOptions = (withNever) => (
    <>
      <option value="">{l.anyTime}</option>
      <option value="1">{l.d1}</option>
      <option value="7">{l.d7}</option>
      <option value="30">{l.d30}</option>
      <option value="90">{l.d90}</option>
      <option value="365">{l.d365}</option>
      {withNever && <option value="idle">{l.idle}</option>}
      {withNever && <option value="never">{l.neverIn}</option>}
    </>
  )

  return (
    <div className="admin-users">
      <AdminHeader icon="user" title={l.title} sub={l.sub} />
      <form className="admin-users-search" role="search" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(q.trim()) }}>
        <label className="ui-sr-only" htmlFor="admin-users-q">{l.search}</label>
        <input id="admin-users-q" type="search" className="ui-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={l.search} maxLength={100} />
        <button type="submit" className="ui-btn ui-btn--secondary"><Icon name="search" className="ui-btn__icon" /> {l.find}</button>
        <button type="button" className="ui-btn ui-btn--ghost admin-users-filters-toggle" aria-expanded={showFilters} aria-controls="admin-users-filters" onClick={() => setShowFilters((v) => !v)}>
          <Icon name="list" className="ui-btn__icon" /> {activeFilters ? l.filtersN(activeFilters) : l.filters}
        </button>
      </form>
      <div id="admin-users-filters" className={`admin-users-filters${showFilters ? ' is-open' : ''}`}>
        <label className="ui-field">
          <span className="ui-field__label">{l.filterRole}</span>
          <select className="ui-select ui-select--sm" value={filters.role} onChange={setFilter('role')} data-testid="filter-role">
            <option value="">{l.anyRole}</option>
            {ROLE_LIST.map((r) => <option key={r} value={r}>{roles[r] || r}</option>)}
          </select>
        </label>
        <label className="ui-field">
          <span className="ui-field__label">{l.filterVerified}</span>
          <select className="ui-select ui-select--sm" value={filters.verified} onChange={setFilter('verified')} data-testid="filter-verified">
            <option value="">{l.all}</option>
            <option value="1">{l.onlyVerified}</option>
            <option value="0">{l.onlyUnverified}</option>
          </select>
        </label>
        <label className="ui-field">
          <span className="ui-field__label">{l.filterStatus}</span>
          <select className="ui-select ui-select--sm" value={filters.status} onChange={setFilter('status')} data-testid="filter-status">
            <option value="">{l.anyStatus}</option>
            <option value="mailable">{l.stMailable}</option>
            <option value="optout">{l.stOptout}</option>
            <option value="blocked">{l.stBlocked}</option>
          </select>
        </label>
        <label className="ui-field">
          <span className="ui-field__label">{l.filterJoined}</span>
          <select className="ui-select ui-select--sm" value={filters.joined} onChange={setFilter('joined')} data-testid="filter-joined">{periodOptions(false)}</select>
        </label>
        <label className="ui-field">
          <span className="ui-field__label">{l.filterActive}</span>
          <select className="ui-select ui-select--sm" value={filters.active} onChange={setFilter('active')} data-testid="filter-active">{periodOptions(true)}</select>
        </label>
        {superAdmin && (
          <label className="ui-field">
            <span className="ui-field__label">{l.filterMailed}</span>
            <select className="ui-select ui-select--sm" value={filters.mailed} onChange={setFilter('mailed')} data-testid="filter-mailed">
              <option value="">{l.all}</option>
              <option value="1">{l.mailedYes}</option>
              <option value="0">{l.mailedNo}</option>
            </select>
          </label>
        )}
        <label className="ui-field">
          <span className="ui-field__label">{l.filterLang}</span>
          <select className="ui-select ui-select--sm" value={filters.lang} onChange={setFilter('lang')} data-testid="filter-lang">
            <option value="">{l.anyLang}</option>
            {langOptions.map((x) => <option key={x.lang} value={x.lang}>{x.lang.toUpperCase()} ({x.n})</option>)}
            <option value="none">{l.noLang}</option>
          </select>
        </label>
        <label className="ui-field">
          <span className="ui-field__label">{l.sortLabel}</span>
          <select className="ui-select ui-select--sm" value={sortKey} onChange={(e) => { setSortKey(e.target.value); setPage(1) }} data-testid="sort-users">
            <option value="new">{l.sortNew}</option>
            <option value="old">{l.sortOld}</option>
            <option value="login">{l.sortLogin}</option>
            <option value="email">{l.sortEmail}</option>
            <option value="name">{l.sortName}</option>
            <option value="lang">{l.sortLang}</option>
            {superAdmin && <option value="mails">{l.sortMails}</option>}
          </select>
        </label>
        {activeFilters > 0 && (
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm admin-users-clear" onClick={() => { setFilters(NO_FILTERS); setPage(1) }}>
            <Icon name="close" className="ui-btn__icon" /> {l.clearFilters}
          </button>
        )}
      </div>
      {onCompose && (
        <div className="admin-users-pickbar" data-testid="pick-bar">
          <span className="ui-num" aria-live="polite">{fillN(l.selectedN, { n: pickedList.length })}</span>
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={pickPage} disabled={!data || !data.users.some(mailable)}>{l.selectPage}</button>
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setPicked({})} disabled={!pickedList.length}>{l.clearSel}</button>
          <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => onCompose(pickedList)} disabled={!pickedList.length}>
            <Icon name="mail" className="ui-btn__icon" /> {l.composeSel}
          </button>
        </div>
      )}
      {err && <AdminAlert>{err}</AdminAlert>}
      {data === null ? <AdminEmpty busy /> : (
        <>
          <p className="admin-users-total" aria-live="polite">{l.total}: <span className="ui-num">{data.total || 0}</span>
            {facets && <> · {fillN(l.stats, { v: facets.verified, u: facets.unverified, o: facets.optedOut })}</>}
          </p>
          {data.users.length === 0 ? <AdminEmpty icon="user">{l.none}</AdminEmpty> : (
            <ul className="admin-ulist">
              {data.users.map(u => (
                <UserRow key={u.id} u={u} l={l} roles={roles} fmt={fmt} me={sameEmail(actorEmail, u.email)}
                  selectable={Boolean(onCompose)} checked={Boolean(picked[u.id])} onToggle={toggle} onOpen={open} onCompose={onCompose} />
              ))}
            </ul>
          )}
          {pages > 1 && (
            <nav className="admin-users-pager" aria-label={l.page}>
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>{l.prev}</button>
              <span className="ui-num">{l.page} {page} / {pages}</span>
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>{l.next}</button>
            </nav>
          )}
        </>
      )}

      <section className="admin-section admin-users-audit" aria-labelledby="admin-audit-title">
        <span id="admin-audit-title"><SectionTitle icon="clock">{l.audit}</SectionTitle></span>
        {audit === null ? <AdminEmpty busy /> : audit.entries.length === 0 ? <AdminEmpty icon="clock">{l.auditNone}</AdminEmpty> : (
          <ol className="admin-audit" data-testid="role-audit">
            {audit.entries.map(x => (
              <li key={x.id}>
                <span className="admin-audit__when">{fmt(x.at)}</span>
                <span className="admin-audit__what">
                  <strong>{actText[x.action] || x.action}</strong>{' '}
                  <bdi>{x.targetEmail || `#${x.targetId}`}</bdi>
                  {x.targetKind === 'admin' && <> ({l.adminAccount})</>}
                  {x.action === 'role' && <>: {roles[x.oldRole] || x.oldRole} → {roles[x.newRole] || x.newRole}</>}
                </span>
                <span className="admin-audit__who">{x.actorKind === 'script' ? l.script : <bdi>{x.actorEmail || `#${x.actorId}`}</bdi>}</span>
              </li>
            ))}
          </ol>
        )}
        {audit && (audit.page > 1 || audit.entries.length >= (audit.pageSize || 50)) && (
          <nav className="admin-users-pager" aria-label={l.audit}>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" disabled={auditPage <= 1} onClick={() => setAuditPage(p => p - 1)}>{l.prev}</button>
            <span className="ui-num">{l.page} {auditPage}</span>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" disabled={audit.entries.length < (audit.pageSize || 50)} onClick={() => setAuditPage(p => p + 1)}>{l.next}</button>
          </nav>
        )}
      </section>
      <AdminToast message={toast} />
      {drawer && (
        <UserDrawer key={drawer.id} id={drawer.id} seed={drawerSeed} actorRole={actorRole} actorEmail={actorEmail} l={l} roles={roles} fmt={fmt} fmtDay={fmtDay}
          onClose={closeDrawer} onSaved={onSaved} onCompose={composeFromDrawer} errMsg={errMsg} />
      )}
    </div>
  )
}
