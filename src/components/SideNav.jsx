// ═══════════════════════════════════════════════════════
// SideNav — saytın bütün bölmələri (kateqoriyalar), İKİ rejimdə
//
// Sahibin qərarı (#7, #5-i dar ekran üçün əvəz edir): "Mobildə Bölmələri
// YUXARIDA burger menyuya köçür, aşağı zolağı sil — aşağı hissə olmasın".
//
//   <SideNav mode="rail"  currentPage setPage />
//       ≥1024px: başlığın altında həmişə açıq yan panel (App.jsx-in
//       qabığında, sol sütun; ərəbcədə sağ sütun). Başlığın altına
//       bərkidilib, öz daxili sürüşməsi var. <1024px-də CSS ilə gizlənir.
//       (Bu rejim #5-dən bəri DƏYİŞMƏYİB.)
//
//   <SideNav mode="drawer" id open onClose currentPage setPage onOpenSearch returnFocusRef />
//       <1024px: başlıqdakı ☰ düyməsi (Header.jsx) açır — SAĞDAN (ərəbcədə
//       SOLDAN) sürüşüb gələn çəkmə menyu (drawer), eni min(88vw, 360px),
//       tam hündürlük. Yuxarıda brend + ✕, axtarış sahəsi, qruplar, altda
//       "Alətlər" (AI köməkçi, əlçatanlıq, bildirişlər — dar ekranda üzən
//       düymə yoxdur) və tema + dil ayarları.
//       Arxa fon qaralır və yüngül bulanır; Esc və arxa fona klik bağlayır,
//       fokus içəridə saxlanır və bağlananda ☰-yə qayıdır, arxadakı səhifə
//       sürüşmür. Kənara doğru ÜFÜQİ çəkmə (barmaq/siçan) bağlayır:
//       80px və ya sürətli "atma"; əks tərəfə rezin müqaviməti
//       (aşağıda useDrawerSwipe). Açılış yay kimi, qruplar növbə ilə
//       yumşaq gəlir (SideNav.css) — "hərəkəti azalt" rejimində hərəkət yoxdur.
//
// Ümumi:
// • Qruplar və bəndlər src/data/navigation.js-dəki NAV_GROUPS-dan gəlir.
// • Qruplar açılıb-bağlanır; istifadəçinin seçimi localStorage
//   "qm_sidenav_groups_v2" açarında yadda qalır (try/catch). Tam menyuda susmaya görə
//   HAMISI açıqdır (sahibin qərarı: "hər şey açıq olsun") — istifadəçi
//   istədiyini yığa bilər, seçimi növbəti gəlişdə də qalır.
// • Bəndlər həqiqi <a href> linkləridir (Ctrl/orta klik yeni tabda açır,
//   robotlar da görür); adi klikdə SPA naviqasiyası işləyir.
// • Yuxarıdakı axtarış sahəsi GlobalSearch dialoqunu açır: onOpenSearch
//   verilməyibsə "qm-open-search" hadisəsi göndərilir (Header.jsx dinləyir).
//
// Şəxsi hissə (sahibin istəyi, 2026-12; utils/navPersonal + hooks/useNavPersonal):
// • «Mənim bölmələrim» — bərkidilən bölmələr ən yuxarıda, ↑/↓ düymələri ilə sıralanır.
// • «Son açdıqlarım» — son açılan 5 bölmə (cari səhifə, ana səhifə, bərkidilən və arxivdəkilər çıxılır).
// • «Arxiv» — "oxuyub bitirdim" deyə arxivə atılanlar qrupundan çıxıb aşağıdakı yığılmış
//   qrupa düşür, oradan qaytarılır. Cari səhifə arxivdədirsə — «Arxiv» açılır (əlçatan qalır).
// • Sətir əməliyyatları: siçanlı ekranda sətrin üstünə gələndə / fokusda (bərkit, arxivə at);
//   toxunma ekranında "⋯" düyməsi və ya uzun basma; klaviaturada Shift+F10 / Kontekst düyməsi.
// • Süzgəc sahəsi: 130 sətri yazdıqca süzür (5 dilin adları, ə/ı/ş/ç/ğ/ö/ü ↔ sadə latın),
//   ↑/↓ ilə nəticələr arasında, Enter birincini açır, Esc təmizləyir.
// • Yaddaş yalnız mount-dan sonra oxunur (prerender / ilk render boşdur), boyamadan əvvəl —
//   əsas siyahı yerindən oynamır; bloklar yumşaq görünür ("hərəkəti azalt"da — animasiyasız).
//
// Sadə menyu (2026-12-21; susmaya görə, utils/navMode): öndə 10 əsas bölmə (data/navigation → NAV_ESSENTIALS),
// qalan bütün qruplar bir «Kəşf et» başlığının içində (susmaya görə yığılı; içindəki qruplar da). Heç bir link
// itmir — DOM-da qalır, süzgəc hamısını tapır, cari səhifə «Kəşf et»dədirsə o və qrupu özü açılır.
// «Tam menyunu göstər» — əvvəlki görünüş; seçim cihazda yadda qalır.
// ═══════════════════════════════════════════════════════

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import { applyUiDict } from '../i18n/load'
import { brandName } from '../config/brand'
import { NAV_GROUPS, NAV_ITEMS, NAV_ESSENTIALS, navGroupOf } from '../data/navigation'
import useNavPersonal from '../hooks/useNavPersonal'
import useMedia from '../hooks/useMedia'
import { createRowStore, ACTIVE, OPEN } from '../utils/navRowStore'
import {
  archivedSet, pinnedList, isPinned, setPinned, setArchived, movePinned,
  recentKeys, buildFilterIndex, filterKeys, MAX_PINS, MAX_RECENT, SHOW_RECENT,
} from '../utils/navPersonal'
import { readNavMode, writeNavMode, readDisc, writeDisc, discFor, DISCOVER_KEY, NAV_MODE_EVENT, NAV_MODE_KEY } from '../utils/navMode'
import { pathFor, exactPathFor, parsePath, hasPageInLang, EXTRA_LANGS, EXTRA_CODES } from '../seo/routes'
import { isOverlayEntry } from '../utils/useBackToClose'
import Icon, { BrandMark } from './Icon'
import '../styles/SideNav.css'
import { m } from 'motion/react'
import HoverPill from '../motion/HoverPill'
import { SPRING } from '../motion/presets'
import { pickUi } from '../utils/uiText'
import { useAuthUser } from '../api/userSession'
// D dəstəsi: "Yeni" nişanı (yalnız mount-dan sonra) və bələdçi tur
import { useNewBadges } from '../utils/whatsNewSeen'
import { openTour } from '../utils/tour'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Açar "v2"-dir: sahibin qərarı ilə susmaya görə BÜTÜN qruplar açıq oldu.
// Köhnə açarda (qm_sidenav_groups) yalnız bir qrup yazılmışdı — onu oxusaydıq,
// əvvəl saytda olmuş ziyarətçi yenə yığılmış menyu görərdi.
const STORAGE_KEY = 'qm_sidenav_groups_v2'
// Susmaya görə BÜTÜN qruplar açıq: ziyarətçi bölmələri bir baxışda görsün
// (yığmaq istəsə, qrup başlığına klik — seçimi yaddaşda qalır).
const DEFAULT_OPEN = NAV_GROUPS.map(g => g.key)

// Header.jsx bu hadisəni dinləyib axtarış dialoqunu açır
const OPEN_SEARCH_EVENT = 'qm-open-search'

// FloatingDock.jsx bu hadisə ilə paneli açır: detail = 'ai' | 'a11y' | 'notif'
const OPEN_DOCK_EVENT = 'qm-dock-open'
// ☰-yə toxunuş/hover/fokus (Header.jsx göndərir, eyni ad) — park olunmuş menyunu açılışdan əvvəl "isit"
const DRAWER_WARM_EVENT = 'qm-drawer-warm'
// Bağlanış animasiyası (SideNav.css → --qm-sn-close 260ms) bitəndən sonra; isidilib açılmayanda da
const DRAWER_REPARK_MS = 1200

// LangContext-in dil tərcihi açarı (dəyişmir) — menyudan dil seçiləndə yazılır
const LANG_PREF_KEY = 'muslim_cc_lang'

// Qrupun açılma animasiyası (SideNav.css → .qm-sn-items-wrap) + kiçik ehtiyat
const EXPAND_MS = 320

// «Arxiv» qrupunun açarı (NAV_GROUPS-da yoxdur — həmişə ən aşağıda, susmaya görə yığılı)
const ARCHIVE_KEY = 'archive'
const GROUP_KEYS = NAV_GROUPS.map(g => g.key)
const ESSENTIAL = new Set(NAV_ESSENTIALS)
const ITEM_BY_KEY = Object.fromEntries(NAV_ITEMS.map(it => [it.key, it]))
// Toxunma ekranında uzun basma (ms) və barmağın "tərpənmədi" sayılan yolu (px)
const LONG_PRESS_MS = 500
const LONG_PRESS_SLOP = 10
const TOUCH_MQ = '(hover: none), (pointer: coarse)'

// ── Üfüqi çəkib bağlama (useDrawerSwipe) ──
const SWIPE_SLOP = 10          // bu qədər hərəkətə qədər istiqamət bəlli deyil
const SWIPE_CLOSE_PX = 80      // bundan çox çəkmək bağlayır
const SWIPE_FLICK_PX = 24      // sürətli "atma" üçün minimum yol
const SWIPE_FLICK_SPEED = 0.5  // px/ms
const SWIPE_RUBBER_MAX = 24    // əks tərəfə (ekranın içinə) ən çox bu qədər

// Ayarlar sətrindəki dillər (Header.jsx-in dil menyusu ilə eyni sıra)
const LANG_OPTIONS = [
  { code: 'az', label: 'AZ', native: 'Azərbaycanca' },
  { code: 'en', label: 'EN', native: 'English' },
  { code: 'ru', label: 'RU', native: 'Русский' },
  { code: 'ar', label: 'AR', native: 'العربية' },
  { code: 'tr', label: 'TR', native: 'Türkçe' },
]

const SVG = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

// Çəkmə menyuda hesab kafeli (başlıqdakı HeaderAccount düyməsi <1024px-də gizlidir)
// panel — saytın hesabında panel rolu (editor/admin/superadmin) olanda idarə panelinə adlı sətir (/account/panel;
// telefon: başlıqdakı menyu gizlidir). İkon sətrində DEYİL — orada 7 düymə sıxışırdı (2026-11-24)
const ACCOUNT_LABELS = {
  az: { signIn: 'Daxil ol', account: 'Hesabım', panel: 'İdarə paneli' },
  en: { signIn: 'Sign in', account: 'My account', panel: 'Admin panel' },
  ru: { signIn: 'Войти', account: 'Мой аккаунт', panel: 'Админ-панель' },
  tr: { signIn: 'Giriş yap', account: 'Hesap', panel: 'Yönetim paneli' },
  ar: { signIn: 'دخول', account: 'حسابي', panel: 'لوحة الإدارة' },
}
const PANEL_ROLES = new Set(['editor', 'admin', 'superadmin'])

// Şəxsi hissə: bərkidilənlər, son açılanlar, arxiv, süzgəc. Say ifadələri — tam cümlə.
const ruFound = (n) => {
  const m10 = n % 10, m100 = n % 100
  if (m10 === 1 && m100 !== 11) return `Найден ${n} раздел`
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `Найдено ${n} раздела`
  return `Найдено ${n} разделов`
}
const arFound = (n) => {
  if (n === 1) return 'تم العثور على قسم واحد'
  if (n === 2) return 'تم العثور على قسمين'
  if (n >= 3 && n <= 10) return `تم العثور على ${n} أقسام`
  return `تم العثور على ${n} قسمًا`
}
const PERSONAL_LABELS = {
  az: {
    mine: 'Mənim bölmələrim',
    recent: 'Son açdıqlarım',
    archive: 'Arxiv',
    filter: 'Bölmələri süz',
    filterHint: 'Bölmənin adını yazın…',
    clear: 'Süzgəci təmizlə',
    results: 'Uyğun bölmələr',
    none: 'Belə bölmə tapılmadı',
    found: (n) => `${n} bölmə tapıldı`,
    inArchive: 'Arxivdə',
    pin: (x) => `Bərkit: ${x}`,
    toArchive: (x) => `Arxivə at: ${x}`,
    restore: (x) => `Arxivdən qaytar: ${x}`,
    up: (x) => `Yuxarı apar: ${x}`,
    down: (x) => `Aşağı apar: ${x}`,
    more: (x) => `Əməliyyatlar: ${x}`,
    pinned: (x) => `${x} bərkidildi`,
    unpinned: (x) => `${x} bərkidilənlərdən çıxdı`,
    archived: (x) => `${x} arxivə atıldı`,
    restored: (x) => `${x} arxivdən qaytarıldı`,
    moved: (x) => `${x} yerini dəyişdi`,
    pinFull: `Ən çox ${MAX_PINS} bölmə bərkitmək olar`,
  },
  en: {
    mine: 'My sections',
    recent: 'Recently opened',
    archive: 'Archive',
    filter: 'Filter sections',
    filterHint: 'Type a section name…',
    clear: 'Clear filter',
    results: 'Matching sections',
    none: 'No matching sections',
    found: (n) => (n === 1 ? '1 section found' : `${n} sections found`),
    inArchive: 'Archived',
    pin: (x) => `Pin ${x}`,
    toArchive: (x) => `Archive ${x}`,
    restore: (x) => `Restore ${x}`,
    up: (x) => `Move ${x} up`,
    down: (x) => `Move ${x} down`,
    more: (x) => `Actions for ${x}`,
    pinned: (x) => `${x} pinned`,
    unpinned: (x) => `${x} unpinned`,
    archived: (x) => `${x} archived`,
    restored: (x) => `${x} restored`,
    moved: (x) => `${x} moved`,
    pinFull: `You can pin up to ${MAX_PINS} sections`,
  },
  ru: {
    mine: 'Мои разделы',
    recent: 'Недавно открытые',
    archive: 'Архив',
    filter: 'Фильтр разделов',
    filterHint: 'Введите название раздела…',
    clear: 'Очистить фильтр',
    results: 'Подходящие разделы',
    none: 'Подходящих разделов нет',
    found: ruFound,
    inArchive: 'В архиве',
    pin: (x) => `Закрепить: ${x}`,
    toArchive: (x) => `В архив: ${x}`,
    restore: (x) => `Вернуть из архива: ${x}`,
    up: (x) => `Переместить выше: ${x}`,
    down: (x) => `Переместить ниже: ${x}`,
    more: (x) => `Действия: ${x}`,
    pinned: (x) => `Закреплено: ${x}`,
    unpinned: (x) => `Откреплено: ${x}`,
    archived: (x) => `Перенесено в архив: ${x}`,
    restored: (x) => `Возвращено из архива: ${x}`,
    moved: (x) => `Перемещено: ${x}`,
    pinFull: `Можно закрепить не больше ${MAX_PINS} разделов`,
  },
  tr: {
    mine: 'Bölümlerim',
    recent: 'Son açtıklarım',
    archive: 'Arşiv',
    filter: 'Bölümleri filtrele',
    filterHint: 'Bölüm adını yazın…',
    clear: 'Filtreyi temizle',
    results: 'Eşleşen bölümler',
    none: 'Eşleşen bölüm yok',
    found: (n) => `${n} bölüm bulundu`,
    inArchive: 'Arşivde',
    pin: (x) => `Sabitle: ${x}`,
    toArchive: (x) => `Arşivle: ${x}`,
    restore: (x) => `Arşivden çıkar: ${x}`,
    up: (x) => `Yukarı taşı: ${x}`,
    down: (x) => `Aşağı taşı: ${x}`,
    more: (x) => `İşlemler: ${x}`,
    pinned: (x) => `${x} sabitlendi`,
    unpinned: (x) => `${x} sabitlemeden çıkarıldı`,
    archived: (x) => `${x} arşivlendi`,
    restored: (x) => `${x} arşivden çıkarıldı`,
    moved: (x) => `${x} taşındı`,
    pinFull: `En fazla ${MAX_PINS} bölüm sabitlenebilir`,
  },
  ar: {
    mine: 'أقسامي',
    recent: 'فُتحت مؤخرًا',
    archive: 'الأرشيف',
    filter: 'تصفية الأقسام',
    filterHint: 'اكتب اسم القسم…',
    clear: 'مسح التصفية',
    results: 'الأقسام المطابقة',
    none: 'لا توجد أقسام مطابقة',
    found: arFound,
    inArchive: 'في الأرشيف',
    pin: (x) => `تثبيت ${x}`,
    toArchive: (x) => `أرشفة ${x}`,
    restore: (x) => `استعادة ${x} من الأرشيف`,
    up: (x) => `نقل ${x} إلى الأعلى`,
    down: (x) => `نقل ${x} إلى الأسفل`,
    more: (x) => `إجراءات ${x}`,
    pinned: (x) => `تم تثبيت ${x}`,
    unpinned: (x) => `تم إلغاء تثبيت ${x}`,
    archived: (x) => `تمت أرشفة ${x}`,
    restored: (x) => `تمت استعادة ${x}`,
    moved: (x) => `تم نقل ${x}`,
    pinFull: `يمكن تثبيت ${MAX_PINS} قسمًا كحد أقصى`,
  },
}

const LABELS = {
  az: {
    sections: 'Bölmələr',
    close: 'Menyunu bağla',
    home: 'Ana səhifə',
    search: 'Saytda axtar',
    searchHint: 'Hədis, ayə, dua axtar…',
    settings: 'Görünüş və dil',
    language: 'Dil',
    moreLangs: 'Digər dillər',
    chooseLang: 'Dil seçin…',
    dark: 'Qaranlıq rejim',
    notifications: 'Bildirişlər',
    tools: 'Alətlər',
    ai: 'AI köməkçi',
    a11y: 'Əlçatanlıq',
    tour: 'Burada nə edə bilərəm?',
    isNew: 'Yeni',
    discover: 'Kəşf et',
    toFull: 'Tam menyunu göstər',
    toSimple: 'Sadə menyuya keç',
    isFull: 'Tam menyu göstərilir',
    isSimple: 'Sadə menyu göstərilir',
  },
  en: {
    sections: 'Sections',
    close: 'Close menu',
    home: 'Home',
    search: 'Search the site',
    searchHint: 'Search hadith, verses, du’as…',
    settings: 'Appearance and language',
    language: 'Language',
    moreLangs: 'More languages',
    chooseLang: 'Choose a language…',
    dark: 'Dark mode',
    notifications: 'Notifications',
    tools: 'Tools',
    ai: 'AI assistant',
    a11y: 'Accessibility',
    tour: 'What can I do here?',
    isNew: 'New',
    discover: 'Discover',
    toFull: 'Show the full menu',
    toSimple: 'Switch to the simple menu',
    isFull: 'Full menu shown',
    isSimple: 'Simple menu shown',
  },
  ru: {
    sections: 'Разделы',
    close: 'Закрыть меню',
    home: 'Главная',
    search: 'Поиск по сайту',
    searchHint: 'Хадисы, аяты, дуа…',
    settings: 'Оформление и язык',
    language: 'Язык',
    moreLangs: 'Другие языки',
    chooseLang: 'Выберите язык…',
    dark: 'Тёмная тема',
    notifications: 'Уведомления',
    tools: 'Инструменты',
    ai: 'ИИ-помощник',
    a11y: 'Доступность',
    tour: 'Что здесь можно делать?',
    isNew: 'Новое',
    discover: 'Обзор',
    toFull: 'Показать полное меню',
    toSimple: 'Перейти к простому меню',
    isFull: 'Показано полное меню',
    isSimple: 'Показано простое меню',
  },
  ar: {
    sections: 'الأقسام',
    close: 'إغلاق القائمة',
    home: 'الرئيسية',
    search: 'البحث في الموقع',
    searchHint: 'ابحث عن حديث أو آية أو دعاء…',
    settings: 'المظهر واللغة',
    language: 'اللغة',
    moreLangs: 'لغات أخرى',
    chooseLang: 'اختر لغة…',
    dark: 'الوضع الداكن',
    notifications: 'الإشعارات',
    tools: 'الأدوات',
    ai: 'المساعد الذكي',
    a11y: 'إمكانية الوصول',
    tour: 'ماذا يمكنني أن أفعل هنا؟',
    isNew: 'جديد',
    discover: 'اكتشف',
    toFull: 'عرض القائمة الكاملة',
    toSimple: 'التبديل إلى القائمة المبسّطة',
    isFull: 'تُعرض القائمة الكاملة',
    isSimple: 'تُعرض القائمة المبسّطة',
  },
  tr: {
    sections: 'Bölümler',
    close: 'Menüyü kapat',
    home: 'Ana sayfa',
    search: 'Sitede ara',
    searchHint: 'Hadis, ayet, dua ara…',
    settings: 'Görünüm ve dil',
    language: 'Dil',
    moreLangs: 'Diğer diller',
    chooseLang: 'Dil seçin…',
    dark: 'Karanlık mod',
    notifications: 'Bildirimler',
    tools: 'Araçlar',
    ai: 'Yapay zekâ',
    a11y: 'Erişilebilirlik',
    tour: 'Burada neler yapabilirim?',
    isNew: 'Yeni',
    discover: 'Keşfet',
    toFull: 'Tam menüyü göster',
    toSimple: 'Sade menüye geç',
    isFull: 'Tam menü gösteriliyor',
    isSimple: 'Sade menü gösteriliyor',
  },
}

// Qısayol işarəsi: Mac-da ⌘, digərlərində Ctrl
const IS_MAC = typeof navigator !== 'undefined' &&
  /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || '')

// Menyu daxilində fokuslana bilən elementlər (bağlı qrupdakılar isVisible ilə süzülür)
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Yadda saxlanmış açıq qrupları oxu. Yoxdursa — null (default işlənəcək). */
function readStoredGroups() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const arr = JSON.parse(raw)
    if (!Array.isArray(arr)) return null
    const known = new Set(NAV_GROUPS.map(g => g.key))
    // 2026-10: "Məscid" qrupu (mosque) "Əsas" (main) oldu — açıq vəziyyəti keçsin
    return arr.map(k => (k === 'mosque' ? 'main' : k)).filter(k => known.has(k))
  } catch {
    return null
  }
}

function writeStoredGroups(keys) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(keys))
  } catch {
    /* gizli rejim / bloklanmış yaddaş — sadəcə yadda saxlamırıq */
  }
}

/** Element həqiqətən görünür və fokuslana biləndirmi? (bağlı qrupdakılar yox) */
function isVisible(el) {
  if (!el) return false
  const style = window.getComputedStyle(el)
  return style.visibility !== 'hidden' && style.display !== 'none' && el.getClientRects().length > 0
}

/** Adi sol klikdirmi? (Ctrl/⌘/orta klik — brauzer linki yeni tabda açsın) */
function isPlainClick(e) {
  return !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
}

/**
 * Cari səhifənin sətri görünmürsə, onu sürüşən qutunun ortasına gətir.
 * scrollIntoView işlədilmir — o, bütün pəncərəni də sürüşdürə bilər.
 */
function revealCurrent(box) {
  const cur = box?.querySelector('.qm-sn-item.is-current')
  if (!cur) return
  const b = box.getBoundingClientRect()
  const r = cur.getBoundingClientRect()
  if (r.top >= b.top && r.bottom <= b.bottom) return
  box.scrollTop += (r.top - b.top) - (b.height - r.height) / 2
  // Yapışqan qrup başlığı (rail) yuxarıda yarıkəsik qalmasın: əvvəlki qrup
  // elə sonda bitirsə ki, onun başlığı axtarış sahəsinin altında yarımçıq
  // görünür (məs. ru "НАМАЗ И ПОКЛОНЕНИЕ"), qutunu həmin qrupun sonuna qədər
  // sürüşdür — başlıq tam çıxır, növbəti qrupun başlığı yuxarıda tam görünür.
  const top = box.getBoundingClientRect().top
  for (const g of box.querySelectorAll('.qm-sn-group')) {
    const gr = g.getBoundingClientRect()
    if (gr.top < top && gr.bottom > top) {
      const h = g.querySelector('.qm-sn-group-h')
      const hr = h && h.getBoundingClientRect()
      // Başlıq qrupun sonuna sıxılıb yuxarı itələnir (yarımçıq) — qrupun sonuna sür
      if (hr && hr.top < top + 1 && gr.bottom - top < hr.height + 4) {
        const before = box.scrollTop
        box.scrollTop += gr.bottom - top
        // Qutu artıq sonuna çatıbsa (aşağı sürüşmür) — əksinə, bir az yuxarı
        // sür ki, həmin başlıq tam görünsün
        if (box.scrollTop === before) box.scrollTop -= hr.height - (gr.bottom - top) + 2
      }
      break
    }
  }
}

/**
 * useDrawerSwipe — çəkmə menyunu KƏNARA doğru üfüqi çəkib bağlamaq.
 *
 * • Pointer Events (barmaq, siçan, qələm). Panelin touch-action: pan-y
 *   dəyəri var (SideNav.css): şaquli sürüşməni brauzer özü edir, üfüqi
 *   hərəkət isə bura gəlir. İlk 10px-də istiqamət müəyyənləşir — şaquli
 *   çıxsa, çəkmə başlamır (siyahı adi qaydada sürüşür).
 * • Kənara (LTR sağa, RTL sola) barmağı birbaşa izləyir; əks tərəfə
 *   "rezin" müqaviməti (kök qanunu, ən çox 24px).
 * • 80px-dən çox və ya sürətli "atma" (≥ 0.5 px/ms, ≥ 24px) bağlayır;
 *   az çəkiləndə panel yay kimi yerinə qayıdır (CSS keçidi).
 * • Çəkmə irəlilədikcə kök elementə --drawer-drag (0…1) yazılır — arxa fon
 *   onunla solğunlaşır. Yalnız transform (layout yoxdur).
 * • Linkin/düymənin üstündən başlanan çəkmədən sonra gələn klik udulur —
 *   ziyarətçi təsadüfən başqa səhifəyə keçmir (yalnız buraxılışdan sonrakı
 *   qısa an ərzində; sonrakı kliklər adi qaydada işləyir).
 */
function useDrawerSwipe(panelRef, onClose, rtl) {
  const stateRef = useRef(null)
  const suppressClickRef = useRef(false)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const rtlRef = useRef(rtl)
  rtlRef.current = rtl

  return useMemo(() => {
    const rootOf = (panel) => panel?.parentElement
    const setProgress = (panel, p) => rootOf(panel)?.style.setProperty('--drawer-drag', String(p))

    const onPointerDown = (e) => {
      suppressClickRef.current = false
      if (e.pointerType === 'mouse' && e.button !== 0) return
      if (e.target.closest?.('input, textarea, select')) return
      const panel = panelRef.current
      if (!panel) return
      stateRef.current = {
        id: e.pointerId,
        el: e.currentTarget,
        x0: e.clientX, y0: e.clientY,
        dx: 0, active: false,
        lastX: e.clientX, lastT: performance.now(), v: 0,
        w: panel.getBoundingClientRect().width || 1,
      }
    }

    const onPointerMove = (e) => {
      const s = stateRef.current
      if (!s || s.id !== e.pointerId) return
      const panel = panelRef.current
      if (!panel) return
      const sign = rtlRef.current ? -1 : 1   // bağlanma istiqaməti: LTR +x, RTL −x
      const rawX = e.clientX - s.x0
      const rawY = e.clientY - s.y0

      if (!s.active) {
        if (Math.abs(rawX) < SWIPE_SLOP && Math.abs(rawY) < SWIPE_SLOP) return
        // Şaquli niyyət — bu toxunuş siyahını sürüşdürür, çəkmə deyil
        if (Math.abs(rawY) >= Math.abs(rawX)) {
          stateRef.current = null
          return
        }
        s.active = true
        suppressClickRef.current = true
        try { s.el.setPointerCapture(e.pointerId) } catch { /* köhnə brauzer */ }
        panel.style.transition = 'none'
        rootOf(panel)?.classList.add('is-dragging')
      }

      const d = rawX * sign
      s.dx = d >= 0 ? d : -Math.min(SWIPE_RUBBER_MAX, Math.sqrt(-d) * 2.2)
      const now = performance.now()
      const dt = Math.max(1, now - s.lastT)
      s.v = ((e.clientX - s.lastX) * sign) / dt
      s.lastX = e.clientX
      s.lastT = now
      panel.style.transform = `translate3d(${s.dx * sign}px, 0, 0)`
      setProgress(panel, Math.max(0, Math.min(1, s.dx / s.w)))
    }

    const onPointerEnd = (e) => {
      const s = stateRef.current
      if (!s || s.id !== e.pointerId) return
      stateRef.current = null
      if (!s.active) return
      // Klik (əgər gələcəksə) buraxılışdan dərhal sonra gəlir; toxunuşla çəkmədə
      // isə heç gəlmir — bayraq qısa müddətdən sonra söndürülür ki, növbəti
      // (məs. klaviatura ilə) klik udulmasın
      window.setTimeout(() => { suppressClickRef.current = false }, 250)
      const panel = panelRef.current
      if (!panel) return
      panel.style.transition = ''
      rootOf(panel)?.classList.remove('is-dragging')
      setProgress(panel, 0)
      const shouldClose = e.type !== 'pointercancel' &&
        (s.dx > SWIPE_CLOSE_PX || (s.dx > SWIPE_FLICK_PX && s.v > SWIPE_FLICK_SPEED))
      if (shouldClose) {
        closeRef.current?.()
        // "is-open" götürüləndən sonra inline transform silinir — panel
        // olduğu yerdən kənara sürüşüb gedir (əvvəlcə geri sıçramır)
        requestAnimationFrame(() => { panel.style.transform = '' })
      } else {
        panel.style.transform = ''
      }
    }

    // Çəkmədən sonra gələn klik (link/düymə üstündə buraxılıbsa) udulur
    const onClickCapture = (e) => {
      if (!suppressClickRef.current) return
      suppressClickRef.current = false
      e.preventDefault()
      e.stopPropagation()
    }

    return {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onClickCapture,
      // Siçanla linki çəkəndə brauzerin öz "drag & drop"-u çəkməni kəsməsin
      onDragStart: (e) => e.preventDefault(),
    }
  }, [panelRef])
}

// "Alətlər" sətrinin ikonları (üzən düymənin menyusundakılarla eyni forma)
function SparkleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M16 3.5 L17.9 13.6 L28 16 L17.9 18.4 L16 28.5 L14.1 18.4 L4 16 L14.1 13.6 Z" fill="currentColor" />
      <path d="M24.5 5.5 L25.3 8.2 L28 9 L25.3 9.8 L24.5 12.5 L23.7 9.8 L21 9 L23.7 8.2 Z" fill="currentColor" opacity="0.85" />
    </svg>
  )
}

function A11yIcon() {
  return (
    <svg {...SVG}>
      <circle cx="12" cy="4.5" r="1.8" />
      <path d="M5 8.5l7 1.5 7-1.5M12 10v4.5M12 14.5l-3.2 6M12 14.5l3.2 6" />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg {...SVG}>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg className="qm-sn-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <line x1="16.5" y1="16.5" x2="21" y2="21" />
    </svg>
  )
}

/**
 * Menyunun bir sətri (memo): link + (yalnız AKTİV sətirdə) əməliyyat düymələri.
 * block: 'g' (qrup), 'pin' (Mənim bölmələrim), 'rec' (Son açdıqlarım), 'arc' (Arxiv), 'f' (süzgəc nəticəsi).
 * Aktivlik (siçan üstündə / fokusda / açılıb) utils/navRowStore-dan gəlir — dəyişəndə yalnız bu sətir
 * render olunur. Bütün props primitiv və ya sabitdir (api, store, pl) — marşrut dəyişəndə yalnız
 * cari səhifəsi dəyişən 2 sətir və «Son açdıqlarım» yenidən render olunur.
 * Ekran oxuyucusu / klaviatura: link fokusda olanda sətir aktivdir (düymələr DOM-da), Shift+F10 /
 * Kontekst düyməsi onları Tab sırasına salıb birincisinə fokus verir (aria-keyshortcuts);
 * toxunma ekranında (VoiceOver/TalkBack daxil) hər sətirdə "⋯" düyməsi.
 */
const NavRow = memo(function NavRow({
  item, block, mode, href, label, isRail, markCurrent, isHere, isNew, newText, tagText,
  pinned, inArchive, pinsFull, first, last, coarse, pl, store, api,
}) {
  const key = item.key
  const row = `${block}:${key}`
  const flags = useSyncExternalStore(store.subscribe, () => store.flags(row), () => 0)
  const rowOpen = (flags & OPEN) !== 0
  const showActs = rowOpen || ((flags & ACTIVE) !== 0 && !coarse)
  const liRef = useRef(null)
  // Açılan kimi (⋯ / uzun basma / Shift+F10) birinci aktiv düyməyə fokus
  useEffect(() => {
    if (!rowOpen || !store.takeFocus(row)) return
    liRef.current?.querySelector('.qm-sn-item-act:not(:disabled)')?.focus()
  }, [rowOpen, row, store])

  const newId = isNew ? `qm-sn-new-${mode}-${key}` : undefined
  const tagId = tagText ? `qm-sn-arc-${mode}-${key}` : undefined
  const actBtn = (act, icon, aria, extra = {}) => (
    <button
      key={act}
      type="button"
      className="qm-sn-item-act"
      data-act={act}
      aria-label={aria}
      title={aria}
      // Tab sırasına yalnız sətir açıq olanda (⋯ / uzun basma / Shift+F10) — əks halda hər sətir
      // klaviatura ilə menyunu keçməyi üç dəfə uzadırdı
      tabIndex={rowOpen ? undefined : -1}
      onClick={(e) => api.act(act, key, e.currentTarget.closest('li'))}
      {...extra}
    >
      <Icon name={icon} size={16} />
    </button>
  )
  let acts = null
  if (showActs) {
    if (block === 'pin') {
      acts = [
        actBtn('up', 'arrowUp', pl.up(label), { disabled: first }),
        actBtn('down', 'arrowDown', pl.down(label), { disabled: last }),
        actBtn('pin', 'pushpin', pl.pin(label), { 'aria-pressed': true }),
      ]
    } else if (block === 'arc' || inArchive) {
      acts = [actBtn('restore', 'unarchive', pl.restore(label))]
    } else {
      acts = [
        // Dəyişən ad yox, sabit ad + aria-pressed (ARIA keçid düyməsi qaydası)
        actBtn('pin', 'pushpin', pl.pin(label), {
          'aria-pressed': pinned,
          'aria-disabled': !pinned && pinsFull ? true : undefined,
        }),
        actBtn('archive', 'archiveBox', pl.toArchive(label)),
      ]
    }
  }
  return (
    <li
      ref={liRef}
      data-row={row}
      className={`qm-sn-li${isNew ? ' has-new' : ''}${tagId ? ' has-tag' : ''}${rowOpen ? ' is-acts-open' : ''}${pinned && block !== 'pin' ? ' is-pinned' : ''}`}
    >
      <a
        href={href}
        className={`qm-sn-item${markCurrent ? ' is-current' : ''}${isHere ? ' is-here' : ''}`}
        aria-current={markCurrent ? 'page' : undefined}
        aria-describedby={[newId, tagId].filter(Boolean).join(' ') || undefined}
        aria-keyshortcuts="Shift+F10"
        onClick={(e) => api.click(e, key)}
      >
        {/* Xətti SVG ikon (Icon.jsx); ikon yoxdursa emoji ehtiyatı. Yan paneldə qızılı xətt üzərinə gələndə yenidən çəkilir (İkon A, ui.css → .ic-draw) */}
        <span className="qm-sn-item-icon" aria-hidden="true">
          <Icon name={key} size={18} fallback={item.icon} draw={isRail} />
        </span>
        <span className="qm-sn-item-label">{label}</span>
      </a>
      {isNew && <span className="qm-sn-new" id={newId}>{newText}</span>}
      {tagId && <span className="qm-sn-new qm-sn-tag" id={tagId}>{tagText}</span>}
      {acts && <span className={`qm-sn-acts${rowOpen ? ' is-open' : ''}`}>{acts}</span>}
      {/* Toxunma ekranında: əməliyyatları açan "⋯" */}
      {coarse && (
        <button
          type="button"
          className="qm-sn-item-more"
          aria-expanded={rowOpen}
          aria-label={pl.more(label)}
          onClick={(e) => api.more(e.currentTarget.closest('li'), rowOpen)}
        >
          <Icon name={rowOpen ? 'close' : 'moreH'} size={18} />
        </button>
      )}
    </li>
  )
})

export default function SideNav({ mode = 'drawer', id, open = false, onClose, currentPage, setPage, onOpenSearch, returnFocusRef }) {
  const isRail = mode === 'rail'
  const { lang, siteLang = lang, dir: uiDir, setLang, dark, toggleDark } = useLang()
  const routerNavigate = useNavigate()
  const l = pickUi(LABELS, lang)
  const al = pickUi(ACCOUNT_LABELS, lang)
  const { status: authStatus, user: authUser } = useAuthUser()
  const accountKey = authStatus === 'anon' ? 'login' : 'account'
  const hasPanel = authStatus === 'user' && PANEL_ROLES.has(authUser?.role)
  // İstiqamət kontekstdən: ərəbcə və rtl əlavə dillər (urdu interfeysi) — rtl
  const isRtl = (uiDir || (lang === 'ar' ? 'rtl' : 'ltr')) === 'rtl'
  const pl = pickUi(PERSONAL_LABELS, lang)
  // Şəxsi hissə: bərkidilənlər, arxiv, son açılanlar (prerender və ilk render-də boş)
  const { prefs, recent, ready, updatePrefs, recordRecent } = useNavPersonal()
  const archived = useMemo(() => {
    const s = archivedSet(prefs)
    for (const k of s) if (!ITEM_BY_KEY[k]) s.delete(k)
    return s
  }, [prefs])
  // Cari səhifə arxivdədirsə — onun "qrupu" «Arxiv»dir (açılır, sətri görünür)
  const currentGroup = archived.has(currentPage) ? ARCHIVE_KEY : navGroupOf(currentPage)
  // Hələ açılmamış yeni səhifələr (prerender və ilk render-də boş)
  const newKeys = useNewBadges()

  // Açıq qruplar: yadda saxlanmış seçim (yoxdursa hamısı) + cari səhifənin qrupu
  const [expanded, setExpanded] = useState(() => {
    const set = new Set(readStoredGroups() ?? DEFAULT_OPEN)
    if (currentGroup) set.add(currentGroup)
    return set
  })

  // Sadə / tam menyu — yaddaş mount-dan sonra, boyamadan əvvəl oxunur (ilk render — sadə; prerender ilə eyni)
  const [navMode, setNavMode] = useState('simple')
  const simple = navMode === 'simple'
  // Sadə menyuda açıq olanlar: «Kəşf et» və içindəki qruplar (+ cari səhifənin yeri)
  const [disc, setDisc] = useState(() => new Set(discFor(currentPage, navGroupOf(currentPage), NAV_ESSENTIALS)))
  useIsoLayoutEffect(() => {
    setNavMode(readNavMode())
    setDisc(prev => new Set([...prev, ...readDisc(GROUP_KEYS)]))
    const on = (e) => { if (e.type === NAV_MODE_EVENT || e.key === NAV_MODE_KEY || e.key == null) setNavMode(e.detail || readNavMode()) }
    window.addEventListener(NAV_MODE_EVENT, on)
    window.addEventListener('storage', on)
    return () => { window.removeEventListener(NAV_MODE_EVENT, on); window.removeEventListener('storage', on) }
  }, [])
  // Cari səhifə görünsün (yaddaşa yazılmır)
  const revealDisc = (key) => {
    const need = archived.has(key) ? [] : discFor(key, navGroupOf(key), NAV_ESSENTIALS)
    setDisc(prev => (need.every(k => prev.has(k)) ? prev : new Set([...prev, ...need])))
  }

  // Menyu: vizual açıq vəziyyət bir kadr gecikir ki, ilk mount-da da
  // (open=true ilə) kənardan sürüşüb gəlmə animasiyası görünsün
  const [shown, setShown] = useState(false)

  // PERFORMANS (2026-12-20): bağlı menyu "park" olunur — .is-parked → content-visibility: hidden.
  // Telefonda menyu boş vaxtda əvvəlcədən qurulur (Header.jsx, açılış axıcı olsun), amma onun ~1 900
  // DOM düyünü bağlı ikən də hər tam layout-a (şrift gələndə, ünvan zolağı, rem dəyişəndə) qatılırdı:
  // /quran-da CPU ×4-də tam relayout ~1.4 s → ~0.3 s (ölçülüb). Gizli menyunun mətni də
  // (məs. "Rabbanā") latin-ext şriftini (83 KB) yükləyirdi. DOM və vəziyyət qalır — yalnız render atlanır.
  // ☰-yə barmaq/siçan toxunanda və ya fokusda ("qm-drawer-warm") park götürülür ki, açılış kadrında
  // layout hazır olsun; açılmasa, bir azdan yenə park olunur. Bağlananda — animasiya bitəndən sonra.
  const [parked, setParked] = useState(true)
  useEffect(() => { if (open) setParked(false) }, [open])
  useEffect(() => {
    if (isRail || open || parked) return undefined
    const t = setTimeout(() => setParked(true), DRAWER_REPARK_MS)
    return () => clearTimeout(t)
  }, [open, parked, isRail])
  useEffect(() => {
    if (isRail) return undefined
    const warm = () => setParked(false)
    window.addEventListener(DRAWER_WARM_EVENT, warm)
    return () => window.removeEventListener(DRAWER_WARM_EVENT, warm)
  }, [isRail])

  const panelRef = useRef(null)
  const bodyRef = useRef(null)
  const closeBtnRef = useRef(null)
  const triggerRef = useRef(null)        // menyunu açan element (☰) — fokus ora qayıdır
  const skipRestoreRef = useRef(false)   // axtarışa / alətlərə keçəndə fokusu qaytarma
  const wasOpenRef = useRef(false)
  // Çəkmə menyuda dil paneli (bağlananda yığılır)
  const [langOpen, setLangOpen] = useState(false)
  useEffect(() => { if (!open) setLangOpen(false) }, [open])
  const langPanelId = `${id || 'qm-sn'}-langs`
  const langCode = String(siteLang || lang).toUpperCase()

  // ── Şəxsi hissə: süzgəc, sətir əməliyyatları, elanlar ──
  const [query, setQuery] = useState('')
  // Aktiv sətir (siçan / fokus / açıq) — React vəziyyəti deyil: dəyişəndə yalnız 2 sətir render olunur
  const [rowStore] = useState(createRowStore)
  const [status, setStatus] = useState('')          // ekran oxuyucusuna elan (aria-live="polite")
  const filterRef = useRef(null)
  const pendingFocusRef = useRef(null)              // əməliyyatdan sonra fokusun gedəcəyi yer
  const pressRef = useRef(null)                     // uzun basma: { id, x, y, timer, row }
  const pressFiredRef = useRef(false)               // uzun basmadan sonrakı klik udulur
  const ctxKeyRef = useRef(0)                       // klaviatura ilə kontekst menyusu (vaxt)
  const filterId = `${id || 'qm-sn'}-${mode}-filter`
  // Toxunma ekranı ("⋯" düyməsi) — SideNav.css-dəki eyni sorğu; serverdə false
  const coarse = useMedia(TOUCH_MQ, false)

  // «Son açdıqlarım»: açılan bölmə qeyd olunur (ana səhifə — yox; tanınmayan marşrut — yox)
  useEffect(() => {
    if (currentPage && currentPage !== 'home' && ITEM_BY_KEY[currentPage]) recordRecent(currentPage)
  }, [currentPage, recordRecent])

  // Menyu bağlananda süzgəc və açıq sətir təmizlənir
  useEffect(() => {
    if (isRail || open) return
    setQuery('')
    rowStore.setOpen(null)
  }, [open, isRail, rowStore])

  // Süzgəc indeksi: 5 dilin adları (əlavə dildə "en" yerində tərcümədir — dil dəyişəndə yenidən)
  // PERFORMANS (2026-12-17): indeks yalnız süzgəcə ilk hərf yazılanda qurulur — əvvəl yan panelin hər
  // açılışında (telefonda boş vaxtda əvvəlcədən) ~200 ad normallaşdırılırdı (CPU ×4-də 40–60 ms, prof.cjs).
  const hasQuery = query.trim() !== ''
  const filterIndex = useMemo(
    () => (hasQuery ? buildFilterIndex(NAV_ITEMS) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, siteLang, hasQuery],
  )
  const matches = useMemo(() => (filterIndex ? filterKeys(filterIndex, query) : null), [filterIndex, query])
  const filtering = matches !== null
  useEffect(() => {
    if (matches === null) return
    setStatus(matches.length ? pl.found(matches.length) : pl.none)
  }, [matches, pl])

  // Əməliyyatdan sonra fokus: düymə yox olubsa (sətir başqa bloka keçib) — növbəti uyğun yerə
  useEffect(() => {
    const want = pendingFocusRef.current
    if (!want) return
    pendingFocusRef.current = null
    const act = document.activeElement
    const box = isRail ? bodyRef.current?.parentElement : panelRef.current
    // force — fokus yerində olsa belə köçürülür (əməliyyatları açanda)
    // (toxunma rejimində əməliyyat zolağı bağlananda düymə görünməz olur — onda da köçürülür)
    if (!want.force && act && act !== document.body && act.isConnected && !act.disabled && isVisible(act) && box?.contains(act)) return
    for (const c of want.list) {
      const el = typeof c === 'function' ? c() : c
      if (el && el.isConnected && !el.disabled && isVisible(el)) { el.focus({ preventScroll: false }); return }
    }
  })

  const rowSel = (row) => `li[data-row="${row}"]`
  const itemLabel = (key) => {
    const it = ITEM_BY_KEY[key]
    return it ? (pickUi(it.label, lang) || it.label.en) : key
  }

  /** Sətrin qonşu linkləri və qrup başlığı — sətir yox olsa fokus bura keçir */
  const neighbours = (li) => {
    if (!li) return []
    // Sətir yerində qalıbsa (toxunma: zolaq bağlandı) — onun "⋯" düyməsi və ya linki
    const near = [li.querySelector('.qm-sn-item-more'), li.querySelector('.qm-sn-item')]
    const next = li.nextElementSibling?.querySelector('.qm-sn-item')
    const prev = li.previousElementSibling?.querySelector('.qm-sn-item')
    if (next) near.push(next)
    if (prev) near.push(prev)
    const g = li.closest('.qm-sn-group, .qm-sn-shelf')
    const head = g?.querySelector('.qm-sn-group-btn')
    if (head) near.push(head)
    near.push(() => filterRef.current)
    return near
  }

  const togglePin = (key, li) => {
    const label = itemLabel(key)
    const on = !isPinned(prefs, key)
    const next = updatePrefs(p => setPinned(p, key, on))
    if (on && !isPinned(next, key)) { setStatus(pl.pinFull); return }
    setStatus(on ? pl.pinned(label) : pl.unpinned(label))
    rowStore.setOpen(null)
    pendingFocusRef.current = { list: neighbours(li) }
  }

  const toggleArchive = (key, li) => {
    const label = itemLabel(key)
    const on = !archived.has(key)
    updatePrefs(p => setArchived(p, key, on))
    setStatus(on ? pl.archived(label) : pl.restored(label))
    rowStore.setOpen(null)
    pendingFocusRef.current = { list: neighbours(li) }
  }

  const movePin = (key, dir, li) => {
    updatePrefs(p => movePinned(p, key, dir, Date.now()))
    setStatus(pl.moved(itemLabel(key)))
    // Sətir yerini dəyişəndə React onun DOM düyününü köçürə bilər (fokus itir) — eyni düyməyə qaytar;
    // kənara çatıbsa (düymə söndü) — əks istiqamət düyməsinə, o da yoxdursa — linkə
    const row = li?.dataset.row
    const q = (sel) => () => bodyRef.current?.querySelector(`${rowSel(row)} ${sel}`)
    const same = dir < 0 ? 'up' : 'down'
    const other = dir < 0 ? 'down' : 'up'
    pendingFocusRef.current = { list: [q(`[data-act="${same}"]`), q(`[data-act="${other}"]`), q('.qm-sn-item')] }
  }

  // ── Səhifə dəyişəndə onun qrupu açılsın və sətri görünsün ──
  // (istifadəçinin öz seçimi deyil — yaddaşa yazılmır)
  useEffect(() => {
    if (currentGroup) {
      setExpanded(prev => (prev.has(currentGroup) ? prev : new Set(prev).add(currentGroup)))
    }
    revealDisc(currentPage)
    if (!isRail) return undefined
    const t = window.setTimeout(() => revealCurrent(bodyRef.current), EXPAND_MS)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentGroup, currentPage, isRail])

  // ── Yan panel: cari sətrin qızılı göstəricisi SÜRÜŞÜR ──
  // Bir element (.qm-sn-ind) sürüşən qutunun içində cari sətrin hündürlüyünün
  // ortasına translateY ilə gedir (yalnız transform). Qrup açılıb-bağlananda
  // sətirlər yerini dəyişir — animasiya bitəndə (EXPAND_MS) yenidən ölçülür.
  // Cari səhifə bağlı qrupdadırsa və ya paneldə yoxdursa — göstərici solur.
  const [ind, setInd] = useState({ y: 0, on: false, instant: true })
  useLayoutEffect(() => {
    if (!isRail) return undefined
    const measure = () => {
      const box = bodyRef.current
      const cur = box?.querySelector('.qm-sn-group.is-expanded .qm-sn-item.is-current')
      if (!cur || !cur.offsetHeight || window.getComputedStyle(cur).visibility === 'hidden') { setInd(p => (p.on ? { ...p, on: false } : p)); return }
      // Qutunun məzmununa nisbətən (sürüşmə də nəzərə alınır)
      const b = box.getBoundingClientRect()
      const r = cur.getBoundingClientRect()
      const y = Math.round(r.top - b.top + box.scrollTop + r.height / 2)
      setInd(p => (p.y === y && p.on ? p : { y, on: true, instant: !p.on }))
    }
    measure()
    // qrupun açılma animasiyası və panelin ilk giriş animasiyası bitəndə
    const t1 = window.setTimeout(measure, EXPAND_MS)
    const t2 = window.setTimeout(measure, 900)
    return () => { window.clearTimeout(t1); window.clearTimeout(t2) }
    // prefs/recent/filtering: bərkidilənlər, son açılanlar və süzgəc sətirlərin yerini dəyişir
  }, [isRail, currentPage, expanded, disc, navMode, lang, prefs, recent, filtering])
  useEffect(() => {
    if (!ind.instant || !ind.on) return undefined
    const r = requestAnimationFrame(() => setInd(p => ({ ...p, instant: false })))
    return () => cancelAnimationFrame(r)
  }, [ind.instant, ind.on])

  // ── Menyu: açılış / bağlanış — animasiya, fokus, scroll kilidi ──
  useEffect(() => {
    if (isRail) return undefined
    if (!open) {
      setShown(false)
      if (wasOpenRef.current) {
        wasOpenRef.current = false
        const trigger = triggerRef.current
        triggerRef.current = null
        if (!skipRestoreRef.current && trigger && document.contains(trigger) && typeof trigger.focus === 'function') {
          trigger.focus({ preventScroll: true })
        }
        skipRestoreRef.current = false
      }
      return undefined
    }

    wasOpenRef.current = true
    // Fokus ☰-yə qayıtsın (Safari toxunuşda düyməni fokuslamır — ona görə ref üstündür)
    const active = document.activeElement
    if (returnFocusRef?.current) {
      triggerRef.current = returnFocusRef.current
    } else if (active && active !== document.body && !panelRef.current?.contains(active)) {
      triggerRef.current = active
    }

    // Cari səhifənin qrupu açıq olsun (əvvəl bağlanmış olsa belə)
    if (currentGroup) {
      setExpanded(prev => (prev.has(currentGroup) ? prev : new Set(prev).add(currentGroup)))
    }
    revealDisc(currentPage)

    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setShown(true))
    })

    // Arxadakı səhifə sürüşməsin. Kilid <html>-dədir, body-də YOX:
    // globals.css-də html { overflow-x: clip } var, ona görə body-nin
    // overflow-u pəncərəyə ötürülmür — body.style.overflow='hidden' səhifəni
    // kilidləmirdi (təkər, trackpad, arxa fonda barmaq yenə sürüşdürürdü),
    // üstəlik body-ni sürüşən qaba çevirib yapışqan (sticky) panelləri yerindən
    // qoparırdı. <html>-in overflow-u isə birbaşa pəncərəyə keçir.
    // Scrollbar enini kompensasiya edirik ki, səhifə tullanmasın; eyni en
    // --qm-scroll-lock-gap dəyişəninə də yazılır — sabit başlıq onu oxuyur.
    // (hooks/useScrollDirection kilidi html.style.overflow ilə tanıyır.)
    const body = document.body
    const root = document.documentElement
    const prevRootOverflow = root.style.overflow
    const prevPaddingRight = body.style.paddingRight
    const scrollbar = window.innerWidth - root.clientWidth
    root.style.overflow = 'hidden'
    if (scrollbar > 0) {
      body.style.paddingRight = `${scrollbar}px`
      root.style.setProperty('--qm-scroll-lock-gap', `${scrollbar}px`)
    }

    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
      root.style.overflow = prevRootOverflow
      body.style.paddingRight = prevPaddingRight
      root.style.removeProperty('--qm-scroll-lock-gap')
    }
    // currentGroup yalnız açılış anında lazımdır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isRail])

  // Menyu görünən kimi fokus "bağla" düyməsinə keçir, cari səhifə görünən yerə gəlir
  useEffect(() => {
    if (isRail || !shown) return undefined
    closeBtnRef.current?.focus({ preventScroll: true })
    const t = window.setTimeout(() => revealCurrent(bodyRef.current), EXPAND_MS)
    return () => window.clearTimeout(t)
  }, [shown, isRail])

  // ── Klaviatura (menyu): Esc bağlayır, Tab menyu daxilində dövr edir ──
  useEffect(() => {
    if (isRail || !open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose?.()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const nodes = Array.from(panelRef.current.querySelectorAll(FOCUSABLE)).filter(isVisible)
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      const activeEl = document.activeElement
      const inside = panelRef.current.contains(activeEl)
      if (e.shiftKey && (activeEl === first || !inside)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (activeEl === last || !inside)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, isRail])

  // Qrupu aç/bağla və seçimi yadda saxla (yalnız istifadəçinin öz seçimi yazılır)
  const toggleGroup = (key) => {
    const next = new Set(expanded)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    writeStoredGroups([...next])
    setExpanded(next)
  }

  // Sadə menyuda «Kəşf et» və onun qrupları
  const toggleDisc = (key) => {
    const next = new Set(disc)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    writeDisc(next)
    setDisc(next)
  }
  const switchMode = () => {
    const next = simple ? 'full' : 'simple'
    writeNavMode(next)
    setNavMode(next)
    setStatus(next === 'full' ? l.isFull : l.isSimple)
  }

  const onItemClick = (e, key) => {
    // Uzun basmadan sonra gələn klik keçid etmir (əməliyyatlar açıldı)
    if (pressFiredRef.current) {
      pressFiredRef.current = false
      e.preventDefault()
      return
    }
    if (!isPlainClick(e)) return
    e.preventDefault()
    setPage?.(key)
    if (query) setQuery('')
    rowStore.setOpen(null)
    if (!isRail) onClose?.()
  }

  // ── Sətirlər: klaviatura (↑/↓, Home/End, Shift+F10), uzun basma — hadisələr qutuda toplanır ──
  const visibleLinks = () => Array.from(bodyRef.current?.querySelectorAll('.qm-sn-item') || []).filter(isVisible)

  /** Sətrin əməliyyatlarını aç və birinci düyməyə fokus ver */
  const openRowActions = (li) => {
    const row = li?.dataset.row
    if (!row) return
    // Artıq açıqdırsa — sadəcə fokus; yoxsa sətir açılır və NavRow birinci düyməyə fokus verir
    if (rowStore.getOpen() === row) { li.querySelector('.qm-sn-item-act:not(:disabled)')?.focus(); return }
    rowStore.setOpen(row, true)
  }

  const onBodyKeyDown = (e) => {
    const t = e.target
    const li = t.closest?.('li[data-row]')
    // Açıq əməliyyatlar (toxunma rejimi): Esc bağlayır, fokus "⋯"-yə qayıdır
    if (e.key === 'Escape' && li && rowStore.getOpen() === li.dataset.row) {
      e.preventDefault()
      e.stopPropagation()
      rowStore.setOpen(null)
      const more = li.querySelector('.qm-sn-item-more')
      ;(isVisible(more) ? more : li.querySelector('.qm-sn-item'))?.focus()
      return
    }
    // Süzgəc nəticəsində Esc — süzgəc təmizlənir, fokus sahəyə qayıdır (menyu bağlanmır)
    if (e.key === 'Escape' && filtering) {
      e.preventDefault()
      e.stopPropagation()
      setQuery('')
      filterRef.current?.focus()
      return
    }
    if (!t.classList?.contains('qm-sn-item')) return
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
      e.preventDefault()
      ctxKeyRef.current = Date.now()
      openRowActions(li)
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return
    const links = visibleLinks()
    const i = links.indexOf(t)
    if (i < 0) return
    e.preventDefault()
    if (e.key === 'ArrowUp' && i === 0) { filterRef.current?.focus(); return }
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? links.length - 1 : i + (e.key === 'ArrowDown' ? 1 : -1)
    links[Math.max(0, Math.min(links.length - 1, j))]?.focus()
  }

  const cancelPress = () => {
    const p = pressRef.current
    if (p) window.clearTimeout(p.timer)
    pressRef.current = null
  }
  const onBodyPointerDown = (e) => {
    cancelPress()
    pressFiredRef.current = false
    if (e.pointerType === 'mouse') return
    const link = e.target.closest?.('.qm-sn-item')
    const li = link?.closest('li[data-row]')
    if (!li) return
    const timer = window.setTimeout(() => {
      pressRef.current = null
      pressFiredRef.current = true
      openRowActions(li)
    }, LONG_PRESS_MS)
    pressRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, timer }
  }
  const onBodyPointerMove = (e) => {
    const p = pressRef.current
    if (!p || p.id !== e.pointerId) return
    if (Math.abs(e.clientX - p.x) > LONG_PRESS_SLOP || Math.abs(e.clientY - p.y) > LONG_PRESS_SLOP) cancelPress()
  }
  // Toxunma / klaviatura ilə kontekst menyusu — əvəzinə sətrin əməliyyatları; siçanın sağ kliki — brauzerin öz menyusu
  const onBodyContextMenu = (e) => {
    if (!e.target.closest?.('.qm-sn-item')) return
    const byKey = Date.now() - ctxKeyRef.current < 600
    if (pressFiredRef.current || pressRef.current || byKey || e.nativeEvent?.pointerType === 'touch') {
      e.preventDefault()
      if (!pressFiredRef.current && !byKey) {
        cancelPress()
        pressFiredRef.current = true
        openRowActions(e.target.closest('li[data-row]'))
      }
    }
  }
  useEffect(() => () => { const p = pressRef.current; if (p) window.clearTimeout(p.timer) }, [])

  // Süzgəc sahəsi: ↓ — birinci nəticə, Enter — birincini aç, Esc — təmizlə (boşdursa menyu bağlanır)
  const onFilterKeyDown = (e) => {
    if (e.key === 'Escape' && query) {
      e.preventDefault()
      e.stopPropagation()
      setQuery('')
      return
    }
    if (e.key === 'ArrowDown') {
      const first = visibleLinks()[0]
      if (first) { e.preventDefault(); first.focus() }
      return
    }
    if (e.key === 'Enter' && matches?.length) {
      e.preventDefault()
      const key = matches[0]
      setQuery('')
      setPage?.(key)
      if (!isRail) onClose?.()
    }
  }

  // Menyunu bağlamazdan əvvəl fokusu açan düyməyə veririk ki, növbəti dialoq
  // (axtarış, bildiriş ayarları) "əvvəlki element" kimi gizli menyunu yox,
  // həmin düyməni yadda saxlasın; menyunun öz fokus bərpası isə atlanır.
  const handOffFocus = () => {
    const trigger = triggerRef.current
    if (trigger && document.contains(trigger) && typeof trigger.focus === 'function') {
      trigger.focus({ preventScroll: true })
    }
    skipRestoreRef.current = true
    onClose?.()
  }

  const openSearch = () => {
    if (!isRail) handOffFocus()
    if (onOpenSearch) onOpenSearch()
    else window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT))
  }

  // Bələdçi tur (TourHost): çəkmə menyu əvvəlcə bağlanır, fokus ☰-yə verilir (tur bağlananda ora qayıdır)
  const startTour = () => {
    if (!isRail) handOffFocus()
    openTour()
  }
  const modeBtn = (
    <button type="button" className="qm-sn-mode" onClick={switchMode} data-testid="sn-mode">
      <Icon name={simple ? 'list' : 'compass'} size={16} />
      <span>{simple ? l.toFull : l.toSimple}</span>
    </button>
  )
  const tourBtn = (
    <button type="button" className="qm-sn-tour" onClick={startTour} aria-haspopup="dialog">
      <Icon name="tour" size={18} />
      <span>{l.tour}</span>
    </button>
  )

  // Alətlər: AI köməkçi, əlçatanlıq, bildiriş ayarları — panelləri FloatingDock açır
  const openTool = (key) => {
    handOffFocus()
    window.dispatchEvent(new CustomEvent(OPEN_DOCK_EVENT, { detail: key }))
  }

  // Dil seçimi. Menyu açıqdırsa ünvan "replace" ilə dəyişir: menyunun tarixçə
  // girişi (utils/useBackToClose) yeni dilin ünvanı ilə əvəzlənir, menyu isə
  // girişini yenidən qoyur — Geri əvvəlcə menyunu bağlayır.
  const pickLang = (code) => {
    if (!code || code === siteLang) return
    if (!isRail && isOverlayEntry()) {
      try { window.localStorage.setItem(LANG_PREF_KEY, code) } catch { /* yaddaş bağlıdır */ }
      // Detal səhifəsində (/quran/2-…) eyni surə yeni dildə açılsın; əlavə
      // dildə bu səhifə yoxdursa — həmin dildə Quran (src/seo/langs.js)
      const to = hasPageInLang(currentPage, code)
        ? exactPathFor(currentPage, code, parsePath(window.location.pathname).param)
        : exactPathFor('quran', code)
      // Lüğət əvvəl yüklənsin — səhifə bir anlıq ingiliscə görünməsin (LangContext → setLang ilə eyni)
      applyUiDict(code).catch(() => {}).then(() => routerNavigate(to, { replace: true }))
      return
    }
    setLang?.(code)
  }

  // ── Kənara üfüqi çəkib bağlama (yalnız menyu) ──
  const swipeProps = useDrawerSwipe(panelRef, onClose, isRtl)

  // ── Qruplar (hər iki rejimdə eyni) ──
  // --gi (qrupun sırası) hər iki rejimə verilir: menyuda da, yan paneldə də
  // qruplar növbə ilə yumşaq görünür (SideNav.css).
  const GroupHeading = isRail ? 'div' : 'h2'

  // Bərkidilənlər və son açılanlar (yalnız tanınan bölmələr; yaddaş oxunana qədər boş)
  const pins = ready ? pinnedList(prefs).filter(k => ITEM_BY_KEY[k]) : []
  const recents = ready
    ? recentKeys(recent, new Set([currentPage, 'home', ...pins, ...archived]), MAX_RECENT).filter(k => ITEM_BY_KEY[k]).slice(0, SHOW_RECENT)
    : []
  const pinsFull = pins.length >= MAX_PINS

  // Sətirlərin sabit əməliyyatları (memo-lu NavRow-lar hər render-də yenidən qurulmasın)
  const handlersRef = useRef(null)
  handlersRef.current = { onItemClick, togglePin, toggleArchive, movePin, openRowActions }
  const rowApi = useMemo(() => ({
    click: (e, key) => handlersRef.current.onItemClick(e, key),
    act: (act, key, li) => {
      const h = handlersRef.current
      if (act === 'up' || act === 'down') h.movePin(key, act === 'up' ? -1 : 1, li)
      else if (act === 'pin') h.togglePin(key, li)
      else h.toggleArchive(key, li)
    },
    more: (li, isOpen) => {
      if (isOpen) rowStore.setOpen(null)
      else handlersRef.current.openRowActions(li)
    },
  }), [rowStore])

  const renderRow = (item, block, index = 0, count = 1) => {
    const key = item.key
    const isCurrent = key === currentPage
    const markCurrent = isCurrent && block !== 'pin' && block !== 'rec'
    const inArchive = archived.has(key)
    return (
      <NavRow
        key={key}
        item={item}
        block={block}
        mode={mode}
        href={pathFor(key, lang)}
        label={pickUi(item.label, lang) || item.label.en}
        isRail={isRail}
        markCurrent={markCurrent}
        isHere={isCurrent && !markCurrent}
        // "Yeni" nişanı linkin adına qarışmır (ad dəyişməsin), aria-describedby ilə oxunur
        isNew={block === 'g' && !isCurrent && newKeys.has(key)}
        newText={l.isNew}
        tagText={block === 'f' && inArchive ? pl.inArchive : ''}
        pinned={isPinned(prefs, key)}
        inArchive={inArchive}
        pinsFull={pinsFull}
        first={index === 0}
        last={index === count - 1}
        coarse={coarse}
        pl={pl}
        store={rowStore}
        api={rowApi}
      />
    )
  }

  const renderGroup = (key, label, items, gi, block = 'g', badge = null, inDisc = false) => {
    const isOpen = (inDisc ? disc : expanded).has(key)
    const hasCurrent = items.some(it => it.key === currentPage)
    const listId = `qm-sn-${mode}-${key}`
    return (
      <div
        key={key}
        className={`qm-sn-group${isOpen ? ' is-expanded' : ''}${hasCurrent ? ' has-current' : ''}${block === 'arc' ? ' qm-sn-group--archive' : ''}`}
        style={{ '--gi': gi }}
      >
        <GroupHeading className="qm-sn-group-h">
          <button
            type="button"
            className="qm-sn-group-btn"
            aria-expanded={isOpen}
            aria-controls={listId}
            onClick={() => (inDisc ? toggleDisc(key) : toggleGroup(key))}
          >
            <span className="qm-sn-group-label">{label}</span>
            {badge}
            {hasCurrent && !isOpen && <span className="qm-sn-group-dot" aria-hidden="true" />}
            <svg className="qm-sn-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </GroupHeading>
        <div className="qm-sn-items-wrap" id={listId}>
          <ul className="qm-sn-items" aria-label={label}>
            {items.map(item => renderRow(item, block))}
          </ul>
        </div>
      </div>
    )
  }

  // «Mənim bölmələrim» / «Son açdıqlarım» — yığılmayan sakit bloklar (qrup başlığı üslubunda)
  const renderShelf = (kind, label, keys) => {
    if (!keys.length) return null
    const headId = `qm-sn-${mode}-${kind}-h`
    return (
      <div key={kind} className={`qm-sn-shelf qm-sn-shelf--${kind}`} data-testid={`sn-${kind}`}>
        <GroupHeading className="qm-sn-shelf-h" id={headId}>{label}</GroupHeading>
        <ul className="qm-sn-items" aria-labelledby={headId}>
          {keys.map((k, i) => renderRow(ITEM_BY_KEY[k], kind, i, keys.length))}
        </ul>
      </div>
    )
  }

  // Sadə menyu: bir başlıq, içində bütün qruplar (əsas bölmələr və arxivdəkilər çıxılıb)
  const renderDiscover = () => {
    const isOpen = disc.has(DISCOVER_KEY)
    const inside = NAV_GROUPS.map(g => ({ g, items: g.items.filter(it => !ESSENTIAL.has(it.key) && !archived.has(it.key)) })).filter(x => x.items.length)
    const hasCurrent = inside.some(x => x.items.some(it => it.key === currentPage))
    const wrapId = `qm-sn-${mode}-discover`
    return (
      <div key={DISCOVER_KEY} className={`qm-sn-disc${isOpen ? ' is-open' : ''}`} data-testid="sn-discover">
        <GroupHeading className="qm-sn-group-h">
          <button type="button" className="qm-sn-group-btn qm-sn-disc-btn" aria-expanded={isOpen} aria-controls={wrapId} onClick={() => toggleDisc(DISCOVER_KEY)}>
            <span className="qm-sn-item-icon" aria-hidden="true"><Icon name="compass" size={18} /></span>
            <span className="qm-sn-group-label">{l.discover}</span>
            {hasCurrent && !isOpen && <span className="qm-sn-group-dot" aria-hidden="true" />}
            <svg className="qm-sn-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </GroupHeading>
        <div className="qm-sn-disc-wrap" id={wrapId}>
          <div className="qm-sn-disc-in">
            {inside.map(({ g, items }, gi) => renderGroup(g.key, pickUi(g.label, lang) || g.label.en, items, gi, 'g', null, true))}
          </div>
        </div>
      </div>
    )
  }

  let groups
  if (filtering) {
    // Süzgəc: bütün bölmələr (arxivdəkilər də) bir düz siyahıda, menyunun sırası ilə
    groups = (
      <div className="qm-sn-results" id={`qm-sn-${mode}-results`} data-testid="sn-results">
        {matches.length ? (
          <ul className="qm-sn-items" aria-label={pl.results}>
            {matches.map(k => renderRow(ITEM_BY_KEY[k], 'f'))}
          </ul>
        ) : (
          <p className="qm-sn-empty">{pl.none}</p>
        )}
      </div>
    )
  } else {
    const archivedItems = NAV_ITEMS.filter(it => archived.has(it.key))
    groups = [
      renderShelf('pin', pl.mine, pins),
      renderShelf('rec', pl.recent, recents),
      ...(simple ? [
        renderGroup('main', pickUi(NAV_GROUPS[0].label, lang) || NAV_GROUPS[0].label.en, NAV_ESSENTIALS.filter(k => !archived.has(k)).map(k => ITEM_BY_KEY[k]), 0),
        renderDiscover(),
      ] : NAV_GROUPS.map((group, gi) => {
        const items = group.items.filter(it => !archived.has(it.key))
        if (!items.length) return null
        return renderGroup(group.key, pickUi(group.label, lang) || group.label.en, items, gi)
      })),
      archivedItems.length > 0 && renderGroup(
        ARCHIVE_KEY, pl.archive, archivedItems, NAV_GROUPS.length, 'arc',
        <span className="qm-sn-count" aria-hidden="true">{archivedItems.length}</span>,
      ),
    ]
  }

  // Süzgəc sahəsi (hər iki rejimdə — axtarış düyməsinin altında)
  const filterBox = (
    <div className="qm-sn-filter-wrap">
      <label className="qm-sn-sr" htmlFor={filterId}>{pl.filter}</label>
      <span className="qm-sn-filter-icon" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 5h16l-6.2 7.4V19l-3.6-1.8v-4.8z" />
        </svg>
      </span>
      <input
        ref={filterRef}
        id={filterId}
        className="qm-sn-filter"
        type="search"
        enterKeyHint="go"
        autoComplete="off"
        spellCheck={false}
        placeholder={pl.filterHint}
        value={query}
        onChange={(e) => { setQuery(e.target.value); rowStore.setOpen(null) }}
        onKeyDown={onFilterKeyDown}
        aria-controls={filtering ? `qm-sn-${mode}-results` : undefined}
      />
      {query && (
        <button
          type="button"
          className="qm-sn-filter-clear"
          onClick={() => { setQuery(''); filterRef.current?.focus() }}
          aria-label={pl.clear}
          title={pl.clear}
        >
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  )
  // Elan sahəsi (boş ola bilər; "alert" deyil). role="status" YOX — yan panel hər səhifədə var və
  // səhifənin öz role="status" bildirişləri (qeydiyyat, saxlanıldı…) ilə qarışırdı; aria-live eyni cür oxunur
  const liveRegion = <p className="qm-sn-sr" aria-live="polite" aria-atomic="true" data-testid="sn-live">{status}</p>
  // Aktiv sətir: siçan (pointerover — yalnız siçan), klaviatura fokusu (focusin/focusout)
  const rowOf = (el) => el?.closest?.('li[data-row]')?.dataset.row ?? null
  const bodyEvents = {
    onKeyDown: onBodyKeyDown,
    onPointerOver: (e) => { if (e.pointerType === 'mouse') rowStore.setHover(rowOf(e.target)) },
    onPointerLeave: () => rowStore.setHover(null),
    onFocus: (e) => rowStore.setFocus(rowOf(e.target)),
    onBlur: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) rowStore.setFocus(null) },
    onPointerDown: onBodyPointerDown,
    onPointerMove: onBodyPointerMove,
    onPointerUp: cancelPress,
    onPointerCancel: cancelPress,
    onContextMenu: onBodyContextMenu,
  }

  // ═══ Yan panel (≥1024px) ═══
  if (isRail) {
    return (
      <nav className="qm-sn qm-sn--rail" aria-label={l.sections} dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="qm-sn-search-wrap">
          {/* Görünən mətn düymənin adıdır (səslə idarədə "axtar" deyən tapsın) */}
          <button
            type="button"
            className="qm-sn-search"
            onClick={openSearch}
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+K Meta+K /"
          >
            <SearchIcon />
            <span className="qm-sn-search-text">{l.search}</span>
            <kbd className="qm-sn-kbd" aria-hidden="true">{IS_MAC ? '⌘K' : 'Ctrl K'}</kbd>
          </button>
        </div>
        {/* Sadə menyuda (10 bölmə) süzgəc lazım deyil — iki axtarış sahəsi üst-üstə durmasın */}
        {(!simple || filtering) && filterBox}
        {liveRegion}
        <div className={`qm-sn-body has-pill${ind.on ? ' has-ind' : ''}`} ref={bodyRef} {...bodyEvents}>
          {/* v6: siçanın üstündə olduğu sətrin arxasında sürüşən "hap" (src/motion/HoverPill) */}
          <HoverPill containerRef={bodyRef} selector=".qm-sn-item" className="qm-sn-hover" />
          {/* Cari sətrin qızılı göstəricisi — Motion yayı ilə (ilk ölçüdə yerində doğulur) */}
          <m.span
            className="qm-sn-ind is-on"
            initial={false}
            animate={{ y: ind.y, opacity: ind.on ? 1 : 0 }}
            transition={ind.instant ? { duration: 0, opacity: { duration: 0.24 } } : { ...SPRING.bouncy, opacity: { duration: 0.24 } }}
            aria-hidden="true"
          />
          {groups}
          {!filtering && modeBtn}
            {!filtering && tourBtn}
        </div>
        {/* İlk gəliş turu təklifi bura düşür (tour/TourOffer — portal) */}
        <div data-tour-slot="rail" />
        {/* Hesab — 1024–1439px (başlıqda yer azdır, orada düymə ≥1440px-dədir; SideNav.css) */}
        <div className="qm-sn-rail-foot">
          <a
            className="qm-sn-account"
            href={pathFor(accountKey, siteLang)}
            onClick={(e) => onItemClick(e, accountKey)}
            aria-current={currentPage === accountKey ? 'page' : undefined}
          >
            <span className="qm-sn-tool-icon"><Icon name="user" size={18} /></span>
            <span>{accountKey === 'login' ? al.signIn : al.account}</span>
          </a>
          {hasPanel && (
            <a className="qm-sn-account" href={pathFor('admin', siteLang)} data-testid="sn-rail-admin-panel">
              <span className="qm-sn-tool-icon"><Icon name="shield" size={18} /></span>
              <span>{al.panel}</span>
            </a>
          )}
        </div>
      </nav>
    )
  }

  // ═══ Kənardan sürüşüb gələn çəkmə menyu (<1024px) ═══
  const visible = open && shown

  // Brend adı domen kimi: "Muslims" + vurğulu ".cc" (başlıqdakı loqo kimi)
  const brand = brandName(lang)
  const brandSplit = brand.lastIndexOf('.')
  const brandMain = brandSplit > 0 ? brand.slice(0, brandSplit) : brand
  const brandAccent = brandSplit > 0 ? brand.slice(brandSplit) : ''

  return (
    <div
      className={`qm-sn qm-sn--drawer${visible ? ' is-open' : ''}${!open && !shown && parked ? ' is-parked' : ''}`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div className="qm-sn-backdrop" onClick={() => onClose?.()} aria-hidden="true" />

      <div
        ref={panelRef}
        id={id}
        className="qm-sn-panel"
        role="dialog"
        aria-modal="true"
        aria-label={l.sections}
        {...swipeProps}
      >
        {/* Daxili qab: alçaq ekranda (telefon üfüqi) sürüşən məhz budur —
            panelin özü sürüşən konteyner olmur (SideNav.css → .qm-sn-inner) */}
        <div className="qm-sn-inner">
          {/* ── Yuxarı sətir: brend (ana səhifəyə) + ✕ (başlıqdakı ☰-nin yerində) ── */}
          <div className="qm-sn-head">
            <a
              className="qm-sn-brand"
              href={pathFor('home', lang)}
              onClick={(e) => onItemClick(e, 'home')}
              aria-label={`${brand} — ${l.home}`}
            >
              <span className="qm-sn-brand-mark" aria-hidden="true">
                <BrandMark size={32} />
              </span>
              <span className="qm-sn-brand-name">
                {brandMain}
                {brandAccent && <span className="qm-sn-brand-accent">{brandAccent}</span>}
              </span>
            </a>
            {/* Axtarış (GlobalSearch dialoqunu açır) — ✕-in yanında ikon: əvvəlki tam enli sətir
                süzgəc sahəsi ilə birlikdə 360×780-də menyu sətirlərinə yer qoymurdu (ux-layout ≥12 sətir) */}
            <div className="qm-sn-head-acts">
            <button
              type="button"
              className="qm-sn-close qm-sn-head-search"
              onClick={openSearch}
              aria-haspopup="dialog"
              aria-label={l.searchHint}
              title={l.search}
            >
              <SearchIcon />
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              className="qm-sn-close"
              onClick={() => onClose?.()}
              aria-label={l.close}
            >
              {/* Başlıqdakı ☰ ilə eyni üç xətt, eyni yerdə: panel yerinə çatanda
                  ☰ yumşaq şəkildə ✕-ə çevrilir, bağlananda geri ☰ olur
                  (panel başlığın ☰ düyməsini örtür — keçid burada görünür) */}
              <span className="qm-sn-x" aria-hidden="true">
                <span className="qm-sn-x-line" />
                <span className="qm-sn-x-line" />
                <span className="qm-sn-x-line" />
              </span>
            </button>
            </div>
          </div>

          {filterBox}
          {liveRegion}

          {/* ── Qruplar ── */}
          <nav className="qm-sn-body" ref={bodyRef} aria-label={l.sections} {...bodyEvents}>
            {groups}
            {!filtering && modeBtn}
            {!filtering && tourBtn}
          </nav>

          {/* ── Alt hissə: bir sətir ikon düymələri (alətlər, hesab, tema, dil) ──
              Adlar aria-label + title-dadır (əvvəlki kafellər ~210px tuturdu, bölmələrə yer qalmırdı).
              Dillər "AZ ▾" düyməsinin arxasındadır — açılanda sətrin üstündə panel çıxır. */}
          <div className="qm-sn-foot">
            {langOpen && (
              <div className="qm-sn-langpanel" id={langPanelId} role="group" aria-label={l.language}>
                <div className="qm-sn-langs">
                  {LANG_OPTIONS.map(x => {
                    const current = x.code === siteLang
                    return (
                      <button
                        key={x.code}
                        type="button"
                        className={`qm-sn-lang${current ? ' is-current' : ''}`}
                        onClick={() => pickLang(x.code)}
                        aria-pressed={current}
                        aria-label={`${x.label} — ${x.native}`}
                        lang={x.code}
                      >
                        {x.label}
                      </button>
                    )
                  })}
                </div>
                {/* Əlavə dillər (yalnız Quran) — telefonda rahat olan doğma seçici */}
                <label className="qm-sn-morelangs">
                  <span className="qm-sn-morelangs__label">{l.moreLangs}</span>
                  <select
                    className="qm-sn-morelangs__select"
                    value={EXTRA_LANGS[siteLang] ? siteLang : ''}
                    onChange={(e) => pickLang(e.target.value)}
                  >
                    <option value="" disabled>{l.chooseLang}</option>
                    {EXTRA_CODES.map(c => (
                      <option key={c} value={c} lang={c}>{EXTRA_LANGS[c].name}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            {/* İdarə paneli — yalnız panel rolunda, hesab ikonunun üstündə adlı sətir (menyunun sətir üslubunda).
                Ünvan src/seo/routes.js → ADMIN_PATH; tam səhifə keçidi — panelin öz başlığı/menyusu var */}
            {hasPanel && (
              <a className="qm-sn-item qm-sn-panel-link" href={pathFor('admin', siteLang)} data-testid="sn-admin-panel">
                <span className="qm-sn-item-icon" aria-hidden="true"><Icon name="shield" size={18} /></span>
                <span className="qm-sn-item-label">{al.panel}</span>
              </a>
            )}
            <div className="qm-sn-bar" role="group" aria-label={l.tools}>
              {currentPage !== 'aichat' && (
                <button type="button" className="qm-sn-tool" onClick={() => openTool('ai')} aria-haspopup="dialog" aria-label={l.ai} title={l.ai}>
                  <span className="qm-sn-tool-icon"><SparkleIcon /></span>
                </button>
              )}
              <button type="button" className="qm-sn-tool" onClick={() => openTool('a11y')} aria-haspopup="dialog" aria-label={l.a11y} title={l.a11y}>
                <span className="qm-sn-tool-icon"><A11yIcon /></span>
              </button>
              <button type="button" className="qm-sn-tool" onClick={() => openTool('notif')} aria-haspopup="dialog" aria-label={l.notifications} title={l.notifications}>
                <span className="qm-sn-tool-icon"><BellIcon /></span>
              </button>
              {/* Hesab: anonim — /login, daxil olub (və ya ipucu var) — /account */}
              <a
                className="qm-sn-tool"
                href={pathFor(accountKey, siteLang)}
                onClick={(e) => onItemClick(e, accountKey)}
                aria-current={currentPage === accountKey ? 'page' : undefined}
                aria-label={accountKey === 'login' ? al.signIn : al.account}
                title={accountKey === 'login' ? al.signIn : al.account}
              >
                <span className="qm-sn-tool-icon"><Icon name="user" size={18} /></span>
              </a>
              <button
                type="button"
                className="qm-sn-tool"
                onClick={(e) => toggleDark?.(e)}
                aria-pressed={Boolean(dark)}
                aria-label={l.dark}
                title={l.dark}
              >
                <span className="qm-sn-tool-icon">
                  {dark ? (
                    <svg {...SVG}>
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
                    </svg>
                  ) : (
                    <svg {...SVG}>
                      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
                    </svg>
                  )}
                </span>
              </button>
              {/* Görünən kod ("AZ") adın əvvəlindədir (WCAG 2.5.3) */}
              <button
                type="button"
                className={`qm-sn-langbtn${langOpen ? ' is-open' : ''}`}
                onClick={() => setLangOpen(v => !v)}
                aria-expanded={langOpen}
                aria-controls={langOpen ? langPanelId : undefined}
                aria-label={`${langCode} — ${l.language}`}
              >
                <Icon name="globe" size={16} />
                <span className="qm-sn-langbtn__code">{langCode}</span>
                <svg className="qm-sn-langbtn__chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 15 12 9 18 15" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
