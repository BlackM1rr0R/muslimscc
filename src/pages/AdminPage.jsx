import { lazy, Suspense, useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import LayoutFeatures from '../motion/LayoutFeatures'
import HoverPill from '../motion/HoverPill'
import { SPRING } from '../motion/presets'
import { useLang } from '../contexts/LangContext'
import { brandName } from '../config/brand'
import { getVideos } from '../data/videos'
import { watchAdmin, signOutAdmin } from '../api/adminAuth'
import { refreshMe } from '../api/userSession'
import { adminSummary } from '../api/userAuth'
import { pathFor } from '../seo/routes'
import { getBooks } from '../data/books'
import {
  getCustomHadiths, getCustomDuas, getAnnouncements,
  getCustomQuotes, getCustomEvents, getCustomPlaces,
} from '../data/adminContent'
import VideoManager from '../components/admin/VideoManager'
import BookManager from '../components/admin/BookManager'
import PushNotificationManager from '../components/admin/PushNotificationManager'
import HadithManager from '../components/admin/HadithManager'
import DuaManager from '../components/admin/DuaManager'
import AnnouncementManager from '../components/admin/AnnouncementManager'
import DailyContentManager from '../components/admin/DailyContentManager'
import DashboardOverview from '../components/admin/DashboardOverview'
import QuoteManager from '../components/admin/QuoteManager'
import EventManager from '../components/admin/EventManager'
import HeroBannerManager from '../components/admin/HeroBannerManager'
import SettingsManager from '../components/admin/SettingsManager'
import BackupManager from '../components/admin/BackupManager'
import StatsManager from '../components/admin/StatsManager'
import SeedManager from '../components/admin/SeedManager'
import AccountManager from '../components/admin/AccountManager'
import FeedbackManager from '../components/admin/FeedbackManager'
import AnalyticsManager from '../components/admin/AnalyticsManager'
import UserManager from '../components/admin/UserManager'
import AdminAttention from '../components/admin/AdminAttention'
// K: icma moderasiyası (dua divarı, qadağan sözlər, profil şikayətləri, məscidlər) — panel rolu editor+
const CommunityModeration = lazy(() => import('../components/admin/CommunityModeration'))
// İcma lövhələri: namaz otaqları, cənazə elanları, könüllülər — panel rolu editor+
const CommunityBoardsModeration = lazy(() => import('../components/admin/CommunityBoardsModeration'))
// İstifadəçilərə məktub — yalnız baş admin (server/mailCampaigns.js)
const MailComposer = lazy(() => import('../components/admin/MailComposer'))
// Instagram avtoposteri (server/instagram.js) — vəziyyət admin+; önizləmə / dərc yalnız baş admin
const InstagramManager = lazy(() => import('../components/admin/InstagramManager'))
// TikTok yükləyicisi (server/tiktok.js) — vəziyyət admin+; qoşulma / göndəriş yalnız baş admin
const TikTokManager = lazy(() => import('../components/admin/TikTokManager'))
// YouTube Shorts və Pinterest (server/youtube.js, server/pinterest.js) — susmaya görə sönülü
const SocialPublishManager = lazy(() => import('../components/admin/SocialPublishManager'))
// Tərcümə təklifləri (44 əlavə dil, server/i18nSuggest.js) — yalnız baş admin
const I18nSuggestionsManager = lazy(() => import('../components/admin/I18nSuggestionsManager'))
// Təhlükəsizlik (server/adminSecurity.js): fəaliyyət jurnalı + giriş təhlükəsizliyi — admin / superadmin
const AuditLog = lazy(() => import('../components/admin/AuditLog'))
const LoginSecurity = lazy(() => import('../components/admin/LoginSecurity'))
// Sayt sağlamlığı: sistem vəziyyəti / brauzer xətaları / sürət (server/siteHealth.js) — admin / superadmin
const SiteHealthManager = lazy(() => import('../components/admin/SiteHealthManager'))
// Ümumi axtarış (Ctrl K) — yalnız açılanda yüklənir
const AdminSearch = lazy(() => import('../components/admin/AdminSearch'))
import { AUTH_TEXT } from '../components/account/authText'
import { AdminEmpty, AdminAlert } from '../components/admin/AdminUi'
// Saytın istifadəçi hesabı ilə panel (server/adminSso.js): 2FA bələdçisi, "Hesab" bölməsinin qeydi
import { AdminSiteGate, SiteAccountNote, SITE_GATE_STATUSES, siteBackLabel } from '../components/admin/AdminSiteGate'
import Icon, { BrandMark } from '../components/Icon'
import '../styles/AdminPage.css'
import { pickUi } from '../utils/uiText'
// Break-glass (serverdə ADMIN_LEGACY_LOGIN=1): ayrıca admin hesabının forması — adi halda heç yüklənmir
const LegacyAdminLogin = lazy(() => import('../components/admin/LegacyAdminLogin'))

// Panelin giriş yoxlaması alınmadıqda (server əlçatmazdır) — panelin öz mətnləri
const GATE_LABELS = {
  az: { unavailable: 'Server cavab vermir. Bir az sonra yenidən yoxlayın.', retry: 'Yenidən yoxla' },
  en: { unavailable: 'The server is not responding. Please try again in a moment.', retry: 'Try again' },
  ru: { unavailable: 'Сервер не отвечает. Повторите попытку чуть позже.', retry: 'Повторить' },
  ar: { unavailable: 'الخادم لا يستجيب. حاول مرة أخرى بعد قليل.', retry: 'إعادة المحاولة' },
  tr: { unavailable: 'Sunucu yanıt vermiyor. Biraz sonra tekrar deneyin.', retry: 'Tekrar dene' },
}

const LABELS = {
  az: { i18nSuggest:'Tərcümə təklifləri', tiktok:'TikTok', instagram:'Instagram', social:'YouTube / Pinterest', boards:'İcma lövhələri', mail:'E-poçt göndər', moderation:'Dua divarına nəzarət', users:'İstifadəçilər', roleLabel:'Panel rolu', checking:'Giriş yoxlanılır...', account:'Hesab və şifrə', dashboard:'İdarə paneli', videos:'Videolar', books:'Kitablar', hadiths:'Hədislər', duas:'Dualar', quotes:'Sitatlar', announcements:'Elanlar', events:'Hadisələr', daily:'Günün məzmunu', hero:'Ana səhifə lövhəsi', settings:'Parametrlər', analytics:'Sayt statistikası', feedback:'Səhv bildirişləri', stats:'Statistika', backup:'Ehtiyat nüsxə və bərpa', seed:'İlkin məlumatlar', pushNotif:'Anlıq bildirişlər', logout:'Çıxış', adminPanel:'Admin paneli', sections:'Admin bölmələri', dark:'Qaranlıq rejim', light:'İşıqlı rejim',
    gOverview:'Ümumi baxış', gContent:'Məzmun', gCommunity:'İcma və nəzarət', gPeople:'İstifadəçilər və poçt', gSocial:'Sosial şəbəkələr', gHealth:'Sayt sağlamlığı', healthStatus:'Sistem vəziyyəti', healthErrors:'Brauzer xətaları', healthSpeed:'Sürət', gSecurity:'Təhlükəsizlik', auditLog:'Fəaliyyət jurnalı', loginSecurity:'Giriş təhlükəsizliyi', gSettings:'Parametrlər',
    search:'Axtar', searchOpen:'Paneldə axtar', collapse:'Yan menyunu yığ', expand:'Yan menyunu aç', menu:'Menyu', overviewShort:'Ümumi', quickNav:'Tez keçid', pending:(n) => `${n} gözləyir` },
  en: { i18nSuggest:'Translation suggestions', tiktok:'TikTok', instagram:'Instagram', social:'YouTube / Pinterest', boards:'Community boards', mail:'Send email', moderation:'Dua wall moderation', users:'Users', roleLabel:'Panel role', checking:'Checking sign-in...', account:'Account & password', dashboard:'Dashboard', videos:'Videos', books:'Books', hadiths:'Hadiths', duas:'Duas', quotes:'Quotes', announcements:'Announcements', events:'Events', daily:'Daily Content', hero:'Hero banner', settings:'Settings', analytics:'Site analytics', feedback:'Error reports', stats:'Statistics', backup:'Backup & Restore', seed:'Seed Data', pushNotif:'Push Notifications', logout:'Log out', adminPanel:'Admin Panel', sections:'Admin sections', dark:'Dark mode', light:'Light mode',
    gOverview:'Overview', gContent:'Content', gCommunity:'Community & moderation', gPeople:'Users & email', gSocial:'Social media', gHealth:'Site health', healthStatus:'System status', healthErrors:'Browser errors', healthSpeed:'Speed', gSecurity:'Security', auditLog:'Activity log', loginSecurity:'Sign-in security', gSettings:'Settings',
    search:'Search', searchOpen:'Search the panel', collapse:'Collapse sidebar', expand:'Expand sidebar', menu:'Menu', overviewShort:'Overview', quickNav:'Quick navigation', pending:(n) => `${n} waiting` },
  ru: { i18nSuggest:'Предложения по переводу', tiktok:'TikTok', instagram:'Instagram', social:'YouTube / Pinterest', boards:'Доски сообщества', mail:'Отправить письмо', moderation:'Модерация стены дуа', users:'Пользователи', roleLabel:'Роль в панели', checking:'Проверка входа...', account:'Аккаунт и пароль', dashboard:'Главная', videos:'Видео', books:'Книги', hadiths:'Хадисы', duas:'Дуа', quotes:'Цитаты', announcements:'Объявления', events:'События', daily:'Контент дня', hero:'Главный баннер', settings:'Настройки', analytics:'Статистика сайта', feedback:'Сообщения об ошибках', stats:'Статистика', backup:'Резервная копия', seed:'Начальные данные', pushNotif:'Мгновенные уведомления', logout:'Выход', adminPanel:'Админ-панель', sections:'Разделы админки', dark:'Тёмная тема', light:'Светлая тема',
    gOverview:'Обзор', gContent:'Контент', gCommunity:'Сообщество и модерация', gPeople:'Пользователи и почта', gSocial:'Соцсети', gHealth:'Состояние сайта', healthStatus:'Состояние системы', healthErrors:'Ошибки браузера', healthSpeed:'Скорость', gSecurity:'Безопасность', auditLog:'Журнал действий', loginSecurity:'Безопасность входа', gSettings:'Настройки',
    search:'Поиск', searchOpen:'Поиск по панели', collapse:'Свернуть меню', expand:'Развернуть меню', menu:'Меню', overviewShort:'Обзор', quickNav:'Быстрый переход', pending:(n) => `Ожидает: ${n}` },
  ar: { i18nSuggest:'اقتراحات الترجمة', tiktok:'تيك توك', instagram:'إنستغرام', social:'يوتيوب / بنترست', boards:'لوحات المجتمع', mail:'إرسال بريد', moderation:'الإشراف على جدار الدعاء', users:'المستخدمون', roleLabel:'الدور في اللوحة', checking:'جارٍ التحقق من تسجيل الدخول...', account:'الحساب وكلمة المرور', dashboard:'لوحة التحكم', videos:'الفيديوهات', books:'الكتب', hadiths:'الأحاديث', duas:'الأدعية', quotes:'الاقتباسات', announcements:'الإعلانات', events:'الأحداث', daily:'محتوى اليوم', hero:'بانر رئيسي', settings:'الإعدادات', analytics:'إحصائيات الموقع', feedback:'بلاغات الأخطاء', stats:'الإحصائيات', backup:'النسخ الاحتياطي', seed:'البيانات الأولية', pushNotif:'الإشعارات', logout:'خروج', adminPanel:'لوحة الإدارة', sections:'أقسام الإدارة', dark:'الوضع الداكن', light:'الوضع الفاتح',
    gOverview:'نظرة عامة', gContent:'المحتوى', gCommunity:'المجتمع والإشراف', gPeople:'المستخدمون والبريد', gSocial:'وسائل التواصل', gHealth:'صحة الموقع', healthStatus:'حالة النظام', healthErrors:'أخطاء المتصفح', healthSpeed:'السرعة', gSecurity:'الأمان', auditLog:'سجل النشاط', loginSecurity:'أمان تسجيل الدخول', gSettings:'الإعدادات',
    search:'بحث', searchOpen:'ابحث في اللوحة', collapse:'طيّ القائمة الجانبية', expand:'توسيع القائمة الجانبية', menu:'القائمة', overviewShort:'نظرة عامة', quickNav:'تنقل سريع', pending:(n) => `بانتظار المراجعة: ${n}` },
  tr: { i18nSuggest:'Çeviri önerileri', tiktok:'TikTok', instagram:'Instagram', social:'YouTube / Pinterest', boards:'Topluluk panoları', mail:'E-posta gönder', moderation:'Dua duvarı moderasyonu', users:'Kullanıcılar', roleLabel:'Panel rolü', checking:'Giriş kontrol ediliyor...', account:'Hesap ve şifre', dashboard:'Yönetim Paneli', videos:'Videolar', books:'Kitaplar', hadiths:'Hadisler', duas:'Dualar', quotes:'Alıntılar', announcements:'Duyurular', events:'Olaylar', daily:'Günün İçeriği', hero:'Ana afiş', settings:'Ayarlar', analytics:'Site istatistikleri', feedback:'Hata bildirimleri', stats:'İstatistik', backup:'Yedekleme ve geri yükleme', seed:'Başlangıç verileri', pushNotif:'Anlık bildirimler', logout:'Çıkış', adminPanel:'Yönetim paneli', sections:'Yönetim bölümleri', dark:'Karanlık mod', light:'Aydınlık mod',
    gOverview:'Genel bakış', gContent:'İçerik', gCommunity:'Topluluk ve moderasyon', gPeople:'Kullanıcılar ve e-posta', gSocial:'Sosyal medya', gHealth:'Site sağlığı', healthStatus:'Sistem durumu', healthErrors:'Tarayıcı hataları', healthSpeed:'Hız', gSecurity:'Güvenlik', auditLog:'Etkinlik günlüğü', loginSecurity:'Giriş güvenliği', gSettings:'Ayarlar',
    search:'Ara', searchOpen:'Panelde ara', collapse:'Kenar menüsünü daralt', expand:'Kenar menüsünü genişlet', menu:'Menü', overviewShort:'Genel', quickNav:'Hızlı geçiş', pending:(n) => `${n} bekliyor` },
}

// Baş admin üçün güclü tövsiyə: iki addımlı yoxlama açılana qədər hər bölmənin üstündə (server/security.js)
const TF_BANNER = {
  az: { tfBanner:'Baş admin hesabında iki addımlı yoxlama bağlıdır. Şifrə oğurlansa, saytın hər şeyi təhlükədədir — onu indi açmağı qəti tövsiyə edirik.', tfBannerBtn:'İki addımlı yoxlamanı aç' },
  en: { tfBanner:'Two-step verification is off on this super administrator account. If the password is stolen, the whole site is at risk — we strongly recommend turning it on now.', tfBannerBtn:'Turn on two-step verification' },
  ru: { tfBanner:'На аккаунте суперадминистратора двухэтапная проверка отключена. Если пароль украдут, под угрозой окажется весь сайт — настоятельно рекомендуем включить её сейчас.', tfBannerBtn:'Включить двухэтапную проверку' },
  ar: { tfBanner:'التحقق بخطوتين غير مفعّل في حساب المشرف الأعلى. إن سُرقت كلمة المرور فالموقع كله في خطر — ننصح بشدة بتفعيله الآن.', tfBannerBtn:'تفعيل التحقق بخطوتين' },
  tr: { tfBanner:'Süper yönetici hesabında iki adımlı doğrulama kapalı. Şifre çalınırsa tüm site tehlikeye girer — şimdi açmanızı kesinlikle öneririz.', tfBannerBtn:'İki adımlı doğrulamayı aç' },
}

// ═══ Menyu qrupları ═══
// Hər element: key (renderTab-dakı case), icon (Icon.jsx), labelKey (LABELS), noCount (məzmun sayı göstərilməsin),
// minRole ('admin' | 'superadmin' — server də yoxlayır), badge (server/adminSummary.js → badges[<açar>]: gözləyən iş sayı).
// Boş qrup göstərilmir. Paralel bölmələr öz elementlərini müvafiq qrupa əlavə edir:
//   'health'   — Sayt sağlamlığı (sistem vəziyyəti, xətalar, sürət); xəta sayı nişanı üçün badge:'errors'
//   'security' — Təhlükəsizlik (fəaliyyət jurnalı, giriş təhlükəsizliyi)
const NAV_GROUPS = [
  {
    id: 'overview', labelKey: 'gOverview',
    items: [
      { key:'dashboard', icon:'home', labelKey:'dashboard', noCount:true },
      { key:'analytics', icon:'analytics', labelKey:'analytics', noCount:true },
      { key:'stats',     icon:'list', labelKey:'stats', noCount:true },
    ],
  },
  {
    id: 'content', labelKey: 'gContent',
    items: [
      { key:'videos',        icon:'videos', labelKey:'videos' },
      { key:'books',         icon:'books', labelKey:'books' },
      { key:'hadiths',       icon:'hadith', labelKey:'hadiths' },
      { key:'duas',          icon:'duas', labelKey:'duas' },
      { key:'quotes',        icon:'quotes', labelKey:'quotes' },
      { key:'announcements', icon:'announcements', labelKey:'announcements' },
      { key:'events',        icon:'calendar', labelKey:'events' },
      { key:'daily',         icon:'sparkle', labelKey:'daily', noCount:true },
      { key:'hero',          icon:'palette', labelKey:'hero', noCount:true },
      { key:'pushNotif',     icon:'bell', labelKey:'pushNotif', noCount:true },
    ],
  },
  {
    id: 'community', labelKey: 'gCommunity',
    items: [
      // Dua divarı + açıq profil şikayətləri + məscid nümayəndələri — bütün panel rolları (editor+)
      { key:'moderation', icon:'shield', labelKey:'moderation', noCount:true, badge:'moderation' },
      // Namaz otaqları, ictimai cənazə elanları, könüllülər (server/prayerRooms.js, janaza.js, volunteers.js) — editor+
      { key:'boards',     icon:'prayerrooms', labelKey:'boards', noCount:true, badge:'boards' },
      { key:'feedback',   icon:'alert', labelKey:'feedback', noCount:true, badge:'feedback' },
      // Ziyarətçilərin tərcümə düzəlişləri (44 əlavə dil) — yalnız baş admin (server də yoxlayır)
      { key:'i18nSuggest', icon:'globe', labelKey:'i18nSuggest', noCount:true, minRole:'superadmin', badge:'i18nSuggest' },
    ],
  },
  {
    id: 'people', labelKey: 'gPeople',
    items: [
      // Saytın istifadəçiləri və rolları — yalnız admin / superadmin (server/users.js)
      { key:'users', icon:'user', labelKey:'users', noCount:true, minRole:'admin' },
      // İstifadəçilərə məktub — yalnız baş admin (server də yoxlayır)
      { key:'mail',  icon:'mail', labelKey:'mail', noCount:true, minRole:'superadmin' },
    ],
  },
  {
    id: 'social', labelKey: 'gSocial',
    items: [
      // Instagram avtoposteri — admin / superadmin (önizləmə və dərc düymələri yalnız superadmin)
      { key:'instagram', icon:'instagram', labelKey:'instagram', noCount:true, minRole:'admin' },
      // TikTok yükləyicisi — admin / superadmin (qoşulma və göndəriş düymələri yalnız superadmin)
      { key:'tiktok',    icon:'tiktok', labelKey:'tiktok', noCount:true, minRole:'admin' },
      { key:'social',    icon:'play', labelKey:'social', noCount:true, minRole:'admin' },
    ],
  },
  {
    id: 'health', labelKey: 'gHealth',
    items: [
      // Sayt sağlamlığı bölmələri bura
      // Sayt sağlamlığı (server/siteHealth.js) — admin / superadmin: versiya, CI, baza, ehtiyat nüsxə; xəta qrupları; gecəlik Lighthouse
      { key:'healthStatus', icon:'analytics', labelKey:'healthStatus', noCount:true, minRole:'admin' },
      { key:'healthErrors', icon:'alert', labelKey:'healthErrors', noCount:true, minRole:'admin', badge:'errors' },
      { key:'healthSpeed',  icon:'bolt', labelKey:'healthSpeed', noCount:true, minRole:'admin' },
    ],
  },
  {
    id: 'security', labelKey: 'gSecurity',
    items: [
      // Təhlükəsizlik bölmələri bura
      // Fəaliyyət jurnalı (admin_audit ∪ role_audit) — admin özünü + redaktorları, superadmin hamını görür (server/adminSecurity.js)
      { key:'auditLog', icon:'history', labelKey:'auditLog', noCount:true, minRole:'admin' },
      // Panel sessiyaları, bloklananlar, uğursuz girişlər — admin+; bloku açmaq / başqasının sessiyası yalnız superadmin
      { key:'loginSecurity', icon:'key', labelKey:'loginSecurity', noCount:true, minRole:'admin' },
      { key:'account', icon:'lock', labelKey:'account', noCount:true },
    ],
  },
  {
    id: 'settings', labelKey: 'gSettings',
    items: [
      { key:'settings', icon:'list', labelKey:'settings', noCount:true },
      { key:'backup',   icon:'download', labelKey:'backup', noCount:true },
      { key:'seed',     icon:'leaf', labelKey:'seed', noCount:true },
    ],
  },
]

const ROLE_RANK = { editor: 1, admin: 2, superadmin: 3 }
// Yan menyunun yığılmış halı (yalnız bu cihaz, geniş ekran) — mount-dan SONRA oxunur
const RAIL_KEY = 'muslimcc.admin.navRail'
const store = {
  get: () => { try { return window.localStorage.getItem(RAIL_KEY) === '1' } catch { return false } },
  set: (v) => { try { if (v) window.localStorage.setItem(RAIL_KEY, '1'); else window.localStorage.removeItem(RAIL_KEY) } catch { /* gizli rejim */ } },
}
const reducedMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false } }
const SUMMARY_EVERY = 120e3

export default function AdminPage({ setPage, onDenied }) {
  // Admin səhifəsində sayt başlığı yoxdur — tema açarı yan menyudadır
  const { lang, siteLang = lang, dark, toggleDark } = useLang()
  const l = pickUi(LABELS, lang)
  const gl = pickUi(GATE_LABELS, lang)
  const routerNavigate = useNavigate()

  // TikTok qoşulmasından qayıdış (?tiktok=<nəticə>, server/tiktok.js) — birbaşa TikTok bölməsi açılır
  const [activeTab, setActiveTab] = useState(() => {
    try { const q = new URLSearchParams(window.location.search); return q.has('tiktok') ? 'tiktok' : q.has('social') ? 'social' : 'dashboard' } catch { return 'dashboard' }
  })
  const [counts, setCounts] = useState({ videos:0, books:0, hadiths:0, duas:0, quotes:0, announcements:0, events:0, places:0 })
  // Telefonda: menyu çekməcəsi; genişdə: yığılmış (yalnız ikonlar) yan menyu
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [rail, setRail] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [summary, setSummary] = useState(null)
  // Axtarışdan seçilən istifadəçi / məzmun elementi
  const [userFocus, setUserFocus] = useState(null)
  const [itemFocus, setItemFocus] = useState(null)
  const navRef = useRef(null)
  const toggleRef = useRef(null)
  const summaryAt = useRef(0)

  // Panel YALNIZ saytın hesabı ilə (GET /api/admin/me → server/adminSso.js; ayrıca admin girişi yoxdur):
  //  • panel rolu + 2FA → panel; rol var, amma 2FA bağlı / yenidən giriş / qorunma → bələdçi (AdminSiteGate);
  //  • 401: sayt hesabına daxil olmayıbsa → /login?next=<panel> (girişdən sonra bura qayıdır);
  //    daxil olub, amma panel rolu yoxdursa → 404 (onDenied — App.jsx həmin ünvanda "Səhifə tapılmadı" göstərir);
  //  • server break-glass rejimindədirsə (ADMIN_LEGACY_LOGIN=1 → 401 legacyLogin:true) — ayrıca admin forması.
  // Müvəqqəti şifrə ilə (mustChangePassword, yalnız break-glass) panel açılmır — "Şifrəni dəyiş" forması.
  const [authStatus, setAuthStatus] = useState('loading')
  const [account, setAccount] = useState({ email: '', mustChangePassword: false, role: '', twoFactor: undefined, via: 'session' })
  // Break-glass girişindən və ya "Yenidən yoxla"-dan sonra yoxlama təkrarlanır
  const [authTick, setAuthTick] = useState(0)
  useEffect(() => {
    let alive = true
    const stop = watchAdmin(({ status, email, mustChangePassword, role, twoFactor, via, legacyLogin }) => {
      if (!alive) return
      if (status === 'signedOut' && legacyLogin) { setAuthStatus('legacy'); return }
      if (status === 'signedOut') {
        // Panel sessiyası yoxdur: sayt hesabının özünə baxılır (yoxlanana qədər "Yoxlanılır...")
        refreshMe().then((user) => {
          if (!alive) return
          if (user) { if (onDenied) onDenied(); return }
          routerNavigate(`${pathFor('login', siteLang)}?next=${encodeURIComponent(window.location.pathname)}`, { replace: true })
        }, () => { if (alive) setAuthStatus('unavailable') })
        return
      }
      setAuthStatus(status)
      if (status === 'admin') setAccount({ email, mustChangePassword, role, twoFactor, via })
    })
    return () => { alive = false; stop() }
  // Yalnız authTick dəyişəndə yenidən abunə (setPage/onDenied hər render-də yeni funksiyadır)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authTick])
  const recheck = () => { setAuthStatus('loading'); setAuthTick((t) => t + 1) }
  const isAdmin = authStatus === 'admin' && !account.mustChangePassword
  // İstifadəçi idarəsi yalnız admin və superadmin üçün (editor görmür)
  const canUsers = account.role === 'admin' || account.role === 'superadmin'
  const canMail = account.role === 'superadmin'
  const rank = ROLE_RANK[account.role] || 1
  const navGroups = NAV_GROUPS
    .map(g => ({ ...g, items: g.items.filter(it => !it.minRole || rank >= ROLE_RANK[it.minRole]) }))
    .filter(g => g.items.length > 0)
  const navItems = navGroups.flatMap(g => g.items)
  // "İstifadəçilər" bölməsində seçilənlər → "E-poçt göndər" bölməsinə ötürülür ({ id, email }[])
  const [mailTargets, setMailTargets] = useState([])
  const roleNames = pickUi(AUTH_TEXT, lang).roles

  const scrollTop = () => window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
  const go = useCallback((tab) => { setActiveTab(tab); setSidebarOpen(false); window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' }) }, [])
  const composeTo = (list) => { setMailTargets(list); go('mail') }

  // Yığılmış menyu — yalnız bu cihazda yadda qalır (ilk render serverdəki kimi açıq)
  useEffect(() => { setRail(store.get()) }, [])
  const toggleRail = () => setRail((v) => { store.set(!v); return !v })

  useEffect(() => {
    if (isAdmin) refreshCounts()
  }, [activeTab, isAdmin])

  const refreshCounts = async () => {
    const [v, b, h, d, q, a, e, p] = await Promise.all([
      getVideos(), getBooks(), getCustomHadiths(), getCustomDuas(),
      getCustomQuotes(), getAnnouncements(), getCustomEvents(), getCustomPlaces(),
    ])
    setCounts({
      videos: v.length, books: b.length, hadiths: h.length, duas: d.length,
      quotes: q.length, announcements: a.length, events: e.length, places: p.length,
    })
  }

  // Gözləyən işlər (menyu nişanları + "Diqqət tələb edir"): açılanda, 2 dəqiqədən bir və bölmə dəyişəndə (≥ 30 s aralıqla)
  const loadSummary = useCallback(async (force = false) => {
    if (!force && Date.now() - summaryAt.current < 30e3) return
    summaryAt.current = Date.now()
    try { setSummary(await adminSummary()) } catch { /* nişansız davam — bölmələr özləri işləyir */ }
  }, [])
  useEffect(() => {
    if (!isAdmin) return undefined
    loadSummary(true)
    const t = setInterval(() => { if (document.visibilityState !== 'hidden') loadSummary(true) }, SUMMARY_EVERY)
    return () => clearInterval(t)
  }, [isAdmin, loadSummary])
  useEffect(() => { if (isAdmin) loadSummary() }, [activeTab, isAdmin, loadSummary])
  const badgeOf = (item) => (item.badge && summary && summary.badges ? Number(summary.badges[item.badge]) || 0 : 0)
  const pendingTotal = navItems.reduce((n, it) => n + badgeOf(it), 0)

  // Ctrl K / ⌘K — ümumi axtarış
  useEffect(() => {
    if (!isAdmin) return undefined
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === 'k') { e.preventDefault(); setSidebarOpen(false); setSearchOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isAdmin])

  // Telefon çekməcəsi: Escape bağlayır, fon sürüşmür, fokus birinci bölməyə; bağlananda menyu düyməsinə qayıdır
  useEffect(() => {
    if (!sidebarOpen) return undefined
    const onKey = (e) => { if (e.key === 'Escape') { setSidebarOpen(false); toggleRef.current && toggleRef.current.focus() } }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const first = navRef.current && navRef.current.querySelector('.admin-nav-btn[aria-current="page"], .admin-nav-btn')
    if (first && window.matchMedia && window.matchMedia('(max-width: 899.98px)').matches) first.focus({ preventScroll: true })
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [sidebarOpen])

  // Axtarışdan seçilən məzmun elementi: bölmə açılır, element görünənə qədər gözlənilir, mərkəzə gətirilir və vurğulanır
  useEffect(() => {
    if (!itemFocus || itemFocus.tab !== activeTab) return undefined
    let tries = 0, raf = 0, timer = 0
    const find = () => {
      const el = document.querySelector(`.admin-main [data-item-id="${CSS.escape(String(itemFocus.id))}"]`)
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' })
        el.classList.add('is-flash')
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
        el.focus({ preventScroll: true })
        timer = setTimeout(() => el.classList.remove('is-flash'), 2400)
        setItemFocus(null)
        return
      }
      if (++tries < 90) raf = requestAnimationFrame(find)
      else setItemFocus(null)
    }
    raf = requestAnimationFrame(find)
    return () => { cancelAnimationFrame(raf); clearTimeout(timer) }
  }, [itemFocus, activeTab])

  const onSearchPick = useCallback((hit) => {
    setSearchOpen(false)
    if (hit.type === 'tab') go(hit.tab)
    else if (hit.type === 'user') { setUserFocus({ q: hit.email || '', id: hit.id, n: Date.now() }); go('users') }
    else if (hit.type === 'users') { setUserFocus({ q: hit.q || '', id: null, n: Date.now() }); go('users') }
    else if (hit.type === 'item') { setItemFocus({ tab: hit.tab, id: hit.id }); setActiveTab(hit.tab); setSidebarOpen(false) }
  }, [go])

  const viaSite = account.via === 'site'
  // Sayt hesabı ilə: "Sayta qayıt" (sayt hesabından çıxış saytın öz menyusundadır)
  const handleLogout = async () => { if (!viaSite) await signOutAdmin(); setPage('home') }

  const dashboard = () => (
    <DashboardOverview counts={counts} setActiveTab={setActiveTab}
      attention={<AdminAttention summary={summary} canUsers={canUsers} canMail={canMail} tabs={navItems} onGo={go} />} />
  )

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard':     return dashboard()
      case 'videos':        return <VideoManager onUpdate={refreshCounts} />
      case 'books':         return <BookManager onUpdate={refreshCounts} />
      case 'hadiths':       return <HadithManager onUpdate={refreshCounts} />
      case 'duas':          return <DuaManager onUpdate={refreshCounts} />
      case 'quotes':        return <QuoteManager onUpdate={refreshCounts} />
      case 'announcements': return <AnnouncementManager onUpdate={refreshCounts} />
      case 'events':        return <EventManager onUpdate={refreshCounts} />
      case 'daily':         return <DailyContentManager />
      case 'pushNotif':     return <PushNotificationManager />
      case 'moderation':    return <Suspense fallback={<AdminEmpty icon="shield" busy>{l.checking}</AdminEmpty>}><CommunityModeration /></Suspense>
      case 'boards':        return <Suspense fallback={<AdminEmpty icon="prayerrooms" busy>{l.checking}</AdminEmpty>}><CommunityBoardsModeration /></Suspense>
      case 'hero':          return <HeroBannerManager />
      case 'settings':      return <SettingsManager />
      case 'stats':         return <StatsManager />
      case 'feedback':      return <FeedbackManager />
      case 'analytics':     return <AnalyticsManager />
      case 'backup':        return <BackupManager />
      case 'seed':          return <SeedManager />
      case 'users':         return canUsers ? <UserManager key={userFocus ? userFocus.n : 'u'} actorRole={account.role} actorEmail={account.email} onCompose={canMail ? composeTo : undefined} initialQuery={userFocus ? userFocus.q : ''} openUserId={userFocus ? userFocus.id : null} /> : dashboard()
      case 'mail':          return canMail ? <Suspense fallback={<AdminEmpty icon="mail" busy>{l.checking}</AdminEmpty>}><MailComposer targets={mailTargets} onClearTargets={() => setMailTargets([])} onBack={canUsers ? () => go('users') : undefined} /></Suspense> : dashboard()
      case 'i18nSuggest':   return canMail ? <Suspense fallback={<AdminEmpty icon="globe" busy>{l.checking}</AdminEmpty>}><I18nSuggestionsManager /></Suspense> : dashboard()
      case 'instagram':     return canUsers ? <Suspense fallback={<AdminEmpty icon="instagram" busy>{l.checking}</AdminEmpty>}><InstagramManager superAdmin={canMail} /></Suspense> : dashboard()
      case 'tiktok':        return canUsers ? <Suspense fallback={<AdminEmpty icon="tiktok" busy>{l.checking}</AdminEmpty>}><TikTokManager superAdmin={canMail} /></Suspense> : dashboard()
      case 'social':        return canUsers ? <Suspense fallback={<AdminEmpty icon="play" busy>{l.checking}</AdminEmpty>}><SocialPublishManager superAdmin={canMail} /></Suspense> : dashboard()
      case 'auditLog':      return canUsers ? <Suspense fallback={<AdminEmpty icon="history" busy>{l.checking}</AdminEmpty>}><AuditLog actorRole={account.role} /></Suspense> : dashboard()
      case 'loginSecurity': return canUsers ? <Suspense fallback={<AdminEmpty icon="key" busy>{l.checking}</AdminEmpty>}><LoginSecurity /></Suspense> : dashboard()
      case 'healthStatus':  return canUsers ? <Suspense fallback={<AdminEmpty icon="analytics" busy>{l.checking}</AdminEmpty>}><SiteHealthManager screen="status" /></Suspense> : dashboard()
      case 'healthErrors':  return canUsers ? <Suspense fallback={<AdminEmpty icon="alert" busy>{l.checking}</AdminEmpty>}><SiteHealthManager screen="errors" /></Suspense> : dashboard()
      case 'healthSpeed':   return canUsers ? <Suspense fallback={<AdminEmpty icon="bolt" busy>{l.checking}</AdminEmpty>}><SiteHealthManager screen="speed" /></Suspense> : dashboard()
      case 'account':       return viaSite ? <SiteAccountNote email={account.email} /> : <AccountManager email={account.email} twoFactor={account.twoFactor} onTwoFactor={(on) => setAccount(a => ({ ...a, twoFactor: on }))} />
      default:              return dashboard()
    }
  }

  // Telefonda menyu düyməsində cari bölmə görünür
  const activeItem = navItems.find(it => it.key === activeTab) || NAV_GROUPS[0].items[0]

  // Müvəqqəti şifrə: əvvəlcə yenisi təyin olunmalıdır (server də digər API-ləri bağlayır)
  if (authStatus === 'admin' && account.mustChangePassword) {
    return (
      <div className="admin-page">
        <div className="admin-main admin-main--solo">
          <AccountManager
            email={account.email}
            forced
            onChanged={() => setAccount(a => ({ ...a, mustChangePassword: false }))}
            onLogout={handleLogout}
          />
        </div>
      </div>
    )
  }

  // Sayt hesabının panel rolu var, amma şərt ödənməyib (2FA və s.) — yalnız bələdçi, heç bir məlumat yox
  if (SITE_GATE_STATUSES.has(authStatus)) {
    return (
      <div className="admin-page">
        <div className="admin-main admin-main--solo">
          <AdminSiteGate status={authStatus} setPage={setPage} />
        </div>
      </div>
    )
  }

  // Break-glass: serverdə ADMIN_LEGACY_LOGIN=1 — ayrıca admin hesabının forması (docs/ADMIN-SECURITY.md)
  if (authStatus === 'legacy') {
    return (
      <Suspense fallback={<div className="admin-page"><AdminEmpty icon="shield" busy>{l.checking}</AdminEmpty></div>}>
        <LegacyAdminLogin setPage={setPage} onSignedIn={recheck} />
      </Suspense>
    )
  }

  // Server əlçatmazdır — panel açılmır, təkrar yoxlama düyməsi
  if (authStatus === 'unavailable') {
    return (
      <div className="admin-page">
        <div className="admin-main admin-main--solo">
          <AdminAlert tone="warn">{gl.unavailable}</AdminAlert>
          <p className="admin-site-gate__actions">
            <button type="button" className="ui-btn ui-btn--primary" onClick={recheck}>{gl.retry}</button>
          </p>
        </div>
      </div>
    )
  }

  // Giriş təsdiqlənənə qədər panel (və idarəedicilər) render olunmur
  if (!isAdmin) {
    return (
      <div className="admin-page">
        <AdminEmpty icon="shield" busy>{l.checking}</AdminEmpty>
      </div>
    )
  }

  // Telefonun alt paneli: ümumi baxış, (admin+) istifadəçilər / (editor) moderasiya, axtarış, menyu
  const bottomKey = canUsers ? 'users' : 'moderation'
  const bottomItem = navItems.find(it => it.key === bottomKey)
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || '')

  return (
    <div className={`admin-page${sidebarOpen ? ' is-nav-open' : ''}`}>
      <div className={`admin-container${rail ? ' is-rail' : ''}`}>

        {/* Yan menyu — geniş ekranda yapışqan (yığıla bilir); <900px-də çekməcə (yuxarıdakı düymə və ya alt paneldəki "Menyu") */}
        <aside className={`admin-sidebar${sidebarOpen ? ' is-open' : ''}`}>
          <div className="admin-sidebar-header">
            <BrandMark size={36} className="admin-sidebar-logo" />
            <div className="admin-sidebar-id">
              <div className="admin-sidebar-title">{l.adminPanel}</div>
              <div className="admin-sidebar-sub">{brandName(lang)}</div>
              {account.role && (
                <span className={`ui-badge admin-role-badge${account.role === 'superadmin' ? ' admin-role-badge--super' : ''}`} data-testid="admin-role" title={l.roleLabel}>
                  <span className="ui-sr-only">{l.roleLabel}: </span>{roleNames[account.role] || account.role}
                </span>
              )}
            </div>
            <button type="button" className="admin-rail-toggle" onClick={toggleRail} aria-expanded={!rail} aria-controls="admin-nav"
              aria-label={rail ? l.expand : l.collapse} title={rail ? l.expand : l.collapse} data-testid="admin-rail-toggle">
              <Icon name="chevronLeft" size={18} className="ui-flip-rtl" />
            </button>
          </div>

          <button type="button" className="admin-search-trigger" onClick={() => setSearchOpen(true)} aria-haspopup="dialog" title={l.searchOpen} data-testid="admin-search-open">
            <Icon name="search" size={18} />
            <span className="admin-nav-text">{l.search}…</span>
            <kbd className="admin-kbd" aria-hidden="true">{isMac ? '⌘' : 'Ctrl'} K</kbd>
          </button>

          <button
            ref={toggleRef}
            type="button"
            className="admin-menu-toggle"
            aria-expanded={sidebarOpen}
            aria-controls="admin-nav"
            onClick={() => setSidebarOpen(v => !v)}
          >
            <Icon name={activeItem.icon} className="admin-nav-icon" />
            <span className="admin-nav-text">{l[activeItem.labelKey]}</span>
            {pendingTotal > 0 && !sidebarOpen && <span className="admin-nav-dot" aria-hidden="true" />}
            <Icon name={sidebarOpen ? 'close' : 'chevronDown'} size={18} className="admin-menu-chev" />
          </button>

          {/* v6: siçanın altında yumşaq hap (HoverPill), aktiv sətrin zümrüd zolağı yayla yeni sətrə sürüşür (layoutId) */}
          <LayoutFeatures>
          <nav id="admin-nav" ref={navRef} className="admin-nav-groups admin-nav-groups--mo" aria-label={l.sections}>
            <HoverPill containerRef={navRef} selector=".admin-nav-btn" className="admin-nav-hover" />
            {navGroups.map((group) => (
              <div key={group.id} className="admin-nav-section" role="group" aria-labelledby={`admin-nav-g-${group.id}`} data-group={group.id}>
                <div className="admin-nav-section-label" id={`admin-nav-g-${group.id}`}>{l[group.labelKey]}</div>
                {group.items.map(item => {
                  const badge = badgeOf(item)
                  const label = l[item.labelKey]
                  return (
                    <button
                      key={item.key}
                      type="button"
                      className={`admin-nav-btn ${activeTab === item.key ? 'active' : ''}`}
                      aria-current={activeTab === item.key ? 'page' : undefined}
                      title={rail ? label : undefined}
                      data-tab={item.key}
                      onClick={() => go(item.key)}
                    >
                      {activeTab === item.key && <m.span layoutId="admin-nav-mark" className="admin-nav-mark" transition={SPRING.snappy} aria-hidden="true" />}
                      <Icon name={item.icon} className="admin-nav-icon" />
                      <span className="admin-nav-text">{label}</span>
                      {badge > 0 ? (
                        <span className="admin-nav-badge admin-nav-badge--alert" data-testid={`nav-badge-${item.key}`}>
                          <span aria-hidden="true">{badge > 99 ? '99+' : badge}</span><span className="ui-sr-only">{l.pending(badge)}</span>
                        </span>
                      ) : !item.noCount && counts[item.key] > 0 && (
                        <span className="admin-nav-badge">{counts[item.key]}</span>
                      )}
                    </button>
                  )
                })}
              </div>
            ))}
          </nav>
          </LayoutFeatures>

          <div className="admin-sidebar-footer">
            <button type="button" className="ui-btn ui-btn--ghost admin-logout-btn admin-theme-btn" onClick={toggleDark} aria-pressed={!!dark} title={rail ? (dark ? l.light : l.dark) : undefined}>
              <Icon name={dark ? 'sun' : 'moon'} className="ui-btn__icon" /> <span className="admin-nav-text">{dark ? l.light : l.dark}</span>
            </button>
            <button type="button" className="ui-btn ui-btn--ghost admin-logout-btn" onClick={handleLogout} title={rail ? (viaSite ? siteBackLabel(lang) : l.logout) : undefined}>
              <Icon name="enter" className="ui-btn__icon admin-back-arrow" /> <span className="admin-nav-text">{viaSite ? siteBackLabel(lang) : l.logout}</span>
            </button>
          </div>
        </aside>

        {/* Əsas sahə (div — səhifənin <main>-i App.jsx-dədir); key: tab dəyişəndə məzmun yumşaq girsin */}
        <div className="admin-main" key={activeTab}>
          {account.role === 'superadmin' && account.twoFactor === false && activeTab !== 'account' && (
            <AdminAlert tone="warn" className="admin-2fa-banner">
              {pickUi(TF_BANNER, lang).tfBanner}{' '}
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => setActiveTab('account')}>{pickUi(TF_BANNER, lang).tfBannerBtn}</button>
            </AdminAlert>
          )}
          {renderTab()}
        </div>

      </div>

      {/* Telefonun alt paneli (≥900px-də gizli; çekməcə açıq olanda da gizli — dublikat düymə olmasın) */}
      <nav className="admin-bottomnav" aria-label={l.quickNav}>
        <button type="button" className={`admin-bottomnav__btn${activeTab === 'dashboard' ? ' is-active' : ''}`} aria-current={activeTab === 'dashboard' ? 'page' : undefined} onClick={() => go('dashboard')}>
          <Icon name="home" size={22} /><span>{l.overviewShort}</span>
        </button>
        {bottomItem && (
          <button type="button" className={`admin-bottomnav__btn${activeTab === bottomItem.key ? ' is-active' : ''}`} aria-current={activeTab === bottomItem.key ? 'page' : undefined} onClick={() => go(bottomItem.key)}>
            <Icon name={bottomItem.icon} size={22} /><span>{l[bottomItem.labelKey]}</span>
            {badgeOf(bottomItem) > 0 && <span className="admin-nav-dot" aria-hidden="true" />}
          </button>
        )}
        <button type="button" className="admin-bottomnav__btn" onClick={() => setSearchOpen(true)} aria-haspopup="dialog">
          <Icon name="search" size={22} /><span>{l.search}</span>
        </button>
        <button type="button" className="admin-bottomnav__btn" aria-expanded={sidebarOpen} aria-controls="admin-nav" onClick={() => { setSidebarOpen(true); scrollTop() }}>
          <Icon name="list" size={22} /><span>{l.menu}</span>
          {pendingTotal > 0 && <span className="admin-nav-dot" aria-hidden="true" />}
        </button>
      </nav>

      {searchOpen && (
        <Suspense fallback={null}>
          <AdminSearch onClose={() => setSearchOpen(false)} onPick={onSearchPick} tabs={navItems.map(it => ({ key: it.key, icon: it.icon, label: l[it.labelKey] }))} canUsers={canUsers} />
        </Suspense>
      )}
    </div>
  )
}
