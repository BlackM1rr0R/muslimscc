// ═══════════════════════════════════════════════════════
// Admin paneli → Təhlükəsizlik → Giriş təhlükəsizliyi (server/adminSecurity.js)
//  • Panel sessiyaları: cihaz (brauzer · sistem), yaradılma, son görülmə, IP etiketi (heş — IP yox);
//    "Çıxış etdir" sessiyanı serverdə silir; cari sessiya üçün səhifədaxili təsdiq (window.confirm yox);
//    "Digər bütün sessiyalardan çıx". admin — yalnız öz sessiyaları; superadmin — bütün panel hesabları.
//  • Bloklananlar: yaddaşdaxili limitlərin görüntüsü; "Bloku aç" — yalnız superadmin.
//  • Uğursuz girişlər (30 gün): vaxt, hesab (naməlum — maskalı), üsul, səbəb, cihaz, IP etiketi.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import Icon from '../Icon'
import { AdminHeader, AdminEmpty, AdminAlert, AdminToast, SectionTitle } from './AdminUi'
import { AUTH_TEXT } from '../account/authText'
import { getAdminSessions, revokeAdminSession, revokeOtherAdminSessions, getBlocks, unblockEntry, getLoginFailures } from '../../api/adminSecurity'
import '../../styles/AdminSecurity.css'
import { dateFormatter } from '../../utils/localeFormat'

const LABELS = {
  az: {
    title: 'Giriş təhlükəsizliyi', sub: 'Panel sessiyaları, bloklananlar və uğursuz girişlər',
    sessions: 'Panel sessiyaları', sessionsOwn: 'Sizin açıq sessiyalarınız', sessionsAll: 'Bütün panel hesablarının açıq sessiyaları',
    current: 'Bu cihaz', created: 'Açılıb', lastSeen: 'Son fəaliyyət', ipTag: 'IP işarəsi', unknownDevice: 'Naməlum cihaz',
    revoke: 'Çıxış etdir', revokeOthers: 'Digər bütün sessiyalardan çıx', noSessions: 'Açıq sessiya yoxdur',
    confirmTitle: 'Bu cihazdakı sessiyanı bağlayaq?', confirmText: 'Paneldən dərhal çıxacaqsınız və yenidən daxil olmalı olacaqsınız.', confirmYes: 'Bəli, çıxış et', cancel: 'Ləğv et',
    revoked: 'Sessiya bağlandı', othersRevoked: 'Digər sessiyalar bağlandı',
    blocks: 'Hazırda bloklananlar', blocksNote: 'Çox səhv cəhddən sonra müvəqqəti blok (serverin yaddaşında; vaxtı bitəndə özü açılır).', noBlocks: 'Hazırda bloklanmış IP və ya hesab yoxdur',
    ip: 'IP', account: 'Hesab', attempts: 'Cəhd', until: 'Bitir', unblock: 'Bloku aç', unblocked: 'Blok açıldı', onlySuper: 'Bloku yalnız baş admin aça bilər.',
    src_loginIp: 'Giriş (IP)', src_loginEmail: 'Giriş (hesab)', src_google: 'Google ilə giriş', src_passkey: 'Passkey', src_twoFactor: 'İki addımlı kod',
    failures: 'Uğursuz girişlər', failuresNote: 'Son 30 gün. Naməlum e-poçtlar maskalanır; IP saxlanmır — yalnız işarə.', noFailures: 'Uğursuz giriş yoxdur',
    search: 'E-poçt və ya IP işarəsi', find: 'Axtar', period: 'Dövr', d1: 'Son 24 saat', d7: 'Son 7 gün', d30: 'Son 30 gün',
    who: 'Hesab', allAccounts: 'Hamısı', knownOnly: 'Mövcud hesablar', unknownOnly: 'Naməlum e-poçtlar', unknownBadge: 'naməlum',
    m_password: 'Şifrə', 'm_2fa': 'İki addımlı kod', r_invalid: 'yanlış məlumat', r_disabled: 'bloklanmış hesab', r_blocked: 'limitə düşüb', r_code: 'yanlış kod',
    total: 'Cəmi', prev: 'Əvvəlki', next: 'Növbəti', page: 'Səhifə', loading: 'Yüklənir...', failed: 'Yükləmək alınmadı. Yenidən cəhd edin.', retry: 'Yenidən', refresh: 'Yenilə',
    actionFailed: 'Əməliyyat alınmadı. Yenidən cəhd edin.', forbidden: 'Bunun üçün icazəniz yoxdur.',
  },
  en: {
    title: 'Sign-in security', sub: 'Panel sessions, current blocks and failed sign-ins',
    sessions: 'Panel sessions', sessionsOwn: 'Your open sessions', sessionsAll: 'Open sessions of all panel accounts',
    current: 'This device', created: 'Opened', lastSeen: 'Last activity', ipTag: 'IP tag', unknownDevice: 'Unknown device',
    revoke: 'Sign out', revokeOthers: 'Sign out all other sessions', noSessions: 'No open sessions',
    confirmTitle: 'Sign out the session on this device?', confirmText: 'You will leave the panel immediately and will need to sign in again.', confirmYes: 'Yes, sign me out', cancel: 'Cancel',
    revoked: 'Session signed out', othersRevoked: 'Other sessions signed out',
    blocks: 'Currently blocked', blocksNote: 'Temporary blocks after too many failed attempts (kept in server memory; they lift on their own when they expire).', noBlocks: 'No IP or account is blocked right now',
    ip: 'IP', account: 'Account', attempts: 'Attempts', until: 'Until', unblock: 'Lift block', unblocked: 'Block lifted', onlySuper: 'Only the super administrator can lift blocks.',
    src_loginIp: 'Sign-in (IP)', src_loginEmail: 'Sign-in (account)', src_google: 'Google sign-in', src_passkey: 'Passkey', src_twoFactor: 'Two-step code',
    failures: 'Failed sign-ins', failuresNote: 'Last 30 days. Unknown emails are masked; IPs are not stored — only a tag.', noFailures: 'No failed sign-ins',
    search: 'Email or IP tag', find: 'Search', period: 'Period', d1: 'Last 24 hours', d7: 'Last 7 days', d30: 'Last 30 days',
    who: 'Account', allAccounts: 'All', knownOnly: 'Existing accounts', unknownOnly: 'Unknown emails', unknownBadge: 'unknown',
    m_password: 'Password', 'm_2fa': 'Two-step code', r_invalid: 'wrong credentials', r_disabled: 'blocked account', r_blocked: 'rate-limited', r_code: 'wrong code',
    total: 'Total', prev: 'Previous', next: 'Next', page: 'Page', loading: 'Loading...', failed: 'Couldn’t load. Please try again.', retry: 'Retry', refresh: 'Refresh',
    actionFailed: 'That didn’t work. Please try again.', forbidden: 'You don’t have permission for this.',
  },
  ru: {
    title: 'Безопасность входа', sub: 'Сеансы панели, текущие блокировки и неудачные входы',
    sessions: 'Сеансы панели', sessionsOwn: 'Ваши открытые сеансы', sessionsAll: 'Открытые сеансы всех аккаунтов панели',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    current: 'Это устройство', created: 'Открыт', lastSeen: 'Последняя активность', ipTag: 'Метка IP', unknownDevice: 'Неизвестное устройство',
    revoke: 'Завершить', revokeOthers: 'Завершить все другие сеансы', noSessions: 'Нет открытых сеансов',
    confirmTitle: 'Завершить сеанс на этом устройстве?', confirmText: 'Вы сразу выйдете из панели и должны будете войти снова.', confirmYes: 'Да, выйти', cancel: 'Отмена',
    revoked: 'Сеанс завершён', othersRevoked: 'Другие сеансы завершены',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    blocks: 'Сейчас заблокированы', blocksNote: 'Временные блокировки после множества неудачных попыток (в памяти сервера; снимаются сами по истечении срока).', noBlocks: 'Сейчас нет заблокированных IP или аккаунтов',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    ip: 'IP', account: 'Аккаунт', attempts: 'Попыток', until: 'До', unblock: 'Снять блокировку', unblocked: 'Блокировка снята', onlySuper: 'Снимать блокировки может только суперадминистратор.',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    src_loginIp: 'Вход (IP)', src_loginEmail: 'Вход (аккаунт)', src_google: 'Вход через Google', src_passkey: 'Ключ доступа', src_twoFactor: 'Код двухэтапной проверки',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    failures: 'Неудачные входы', failuresNote: 'Последние 30 дней. Неизвестные адреса почты маскируются; IP не хранится — только метка.', noFailures: 'Неудачных входов нет',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    search: 'Адрес почты или метка IP', find: 'Найти', period: 'Период', d1: 'За 24 часа', d7: 'За 7 дней', d30: 'За 30 дней',
    who: 'Аккаунт', allAccounts: 'Все', knownOnly: 'Существующие аккаунты', unknownOnly: 'Неизвестные адреса почты', unknownBadge: 'неизвестный',
    m_password: 'Пароль', 'm_2fa': 'Код двухэтапной проверки', r_invalid: 'неверные данные', r_disabled: 'заблокированный аккаунт', r_blocked: 'превышен лимит', r_code: 'неверный код',
    total: 'Всего', prev: 'Назад', next: 'Далее', page: 'Страница', loading: 'Загрузка...', failed: 'Не удалось загрузить. Попробуйте ещё раз.', retry: 'Повторить', refresh: 'Обновить',
    actionFailed: 'Не получилось. Попробуйте ещё раз.', forbidden: 'У вас нет прав на это действие.',
  },
  ar: {
    title: 'أمان تسجيل الدخول', sub: 'جلسات اللوحة والحظر الحالي ومحاولات الدخول الفاشلة',
    sessions: 'جلسات اللوحة', sessionsOwn: 'جلساتك المفتوحة', sessionsAll: 'الجلسات المفتوحة لكل حسابات اللوحة',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    current: 'هذا الجهاز', created: 'فُتحت', lastSeen: 'آخر نشاط', ipTag: 'وسم IP', unknownDevice: 'جهاز غير معروف',
    revoke: 'إنهاء الجلسة', revokeOthers: 'إنهاء كل الجلسات الأخرى', noSessions: 'لا توجد جلسات مفتوحة',
    confirmTitle: 'إنهاء الجلسة على هذا الجهاز؟', confirmText: 'ستخرج من اللوحة فورًا وستحتاج إلى تسجيل الدخول مجددًا.', confirmYes: 'نعم، أخرجني', cancel: 'إلغاء',
    revoked: 'أُنهيت الجلسة', othersRevoked: 'أُنهيت الجلسات الأخرى',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    blocks: 'المحظورون حاليًا', blocksNote: 'حظر مؤقت بعد محاولات فاشلة كثيرة (في ذاكرة الخادم؛ يُرفع تلقائيًا عند انتهاء مدته).', noBlocks: 'لا يوجد عنوان IP أو حساب محظور الآن',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    ip: 'IP', account: 'حساب', attempts: 'المحاولات', until: 'حتى', unblock: 'رفع الحظر', unblocked: 'رُفع الحظر', onlySuper: 'لا يرفع الحظر إلا المشرف الأعلى.',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    src_loginIp: 'الدخول (IP)', src_loginEmail: 'الدخول (حساب)', src_google: 'الدخول عبر Google', src_passkey: 'مفتاح المرور', src_twoFactor: 'رمز التحقق بخطوتين',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    failures: 'محاولات الدخول الفاشلة', failuresNote: 'آخر 30 يومًا. تُخفى عناوين البريد غير المعروفة؛ لا يُخزَّن IP — وسم فقط.', noFailures: 'لا توجد محاولات فاشلة',
    // lang-ok[IP]: texniki termin (IP ünvanı) — ru/ar admin mətnlərində də belə yazılır
    search: 'البريد أو وسم IP', find: 'بحث', period: 'الفترة', d1: 'آخر 24 ساعة', d7: 'آخر 7 أيام', d30: 'آخر 30 يومًا',
    who: 'الحساب', allAccounts: 'الكل', knownOnly: 'حسابات موجودة', unknownOnly: 'بريد غير معروف', unknownBadge: 'غير معروف',
    m_password: 'كلمة المرور', 'm_2fa': 'رمز التحقق بخطوتين', r_invalid: 'بيانات خاطئة', r_disabled: 'حساب محظور', r_blocked: 'تجاوز الحد', r_code: 'رمز خاطئ',
    total: 'المجموع', prev: 'السابق', next: 'التالي', page: 'الصفحة', loading: 'جارٍ التحميل...', failed: 'تعذّر التحميل. حاول مرة أخرى.', retry: 'إعادة', refresh: 'تحديث',
    actionFailed: 'لم تنجح العملية. حاول مرة أخرى.', forbidden: 'ليست لديك صلاحية لذلك.',
  },
  tr: {
    title: 'Giriş güvenliği', sub: 'Panel oturumları, mevcut engeller ve başarısız girişler',
    sessions: 'Panel oturumları', sessionsOwn: 'Açık oturumlarınız', sessionsAll: 'Tüm panel hesaplarının açık oturumları',
    current: 'Bu cihaz', created: 'Açıldı', lastSeen: 'Son etkinlik', ipTag: 'IP etiketi', unknownDevice: 'Bilinmeyen cihaz',
    revoke: 'Oturumu kapat', revokeOthers: 'Diğer tüm oturumları kapat', noSessions: 'Açık oturum yok',
    confirmTitle: 'Bu cihazdaki oturum kapatılsın mı?', confirmText: 'Panelden hemen çıkacaksınız ve yeniden giriş yapmanız gerekecek.', confirmYes: 'Evet, çıkış yap', cancel: 'Vazgeç',
    revoked: 'Oturum kapatıldı', othersRevoked: 'Diğer oturumlar kapatıldı',
    blocks: 'Şu anda engellenenler', blocksNote: 'Çok sayıda hatalı denemeden sonra geçici engel (sunucu belleğinde; süresi dolunca kendiliğinden kalkar).', noBlocks: 'Şu anda engellenmiş IP veya hesap yok',
    ip: 'IP', account: 'Hesap', attempts: 'Deneme', until: 'Bitiş', unblock: 'Engeli kaldır', unblocked: 'Engel kaldırıldı', onlySuper: 'Engelleri yalnızca süper yönetici kaldırabilir.',
    src_loginIp: 'Giriş (IP)', src_loginEmail: 'Giriş (hesap)', src_google: 'Google ile giriş', src_passkey: 'Geçiş anahtarı', src_twoFactor: 'İki adımlı kod',
    failures: 'Başarısız girişler', failuresNote: 'Son 30 gün. Bilinmeyen e-postalar maskelenir; IP saklanmaz — yalnızca etiket.', noFailures: 'Başarısız giriş yok',
    search: 'E-posta veya IP etiketi', find: 'Ara', period: 'Dönem', d1: 'Son 24 saat', d7: 'Son 7 gün', d30: 'Son 30 gün',
    who: 'Hesap', allAccounts: 'Tümü', knownOnly: 'Mevcut hesaplar', unknownOnly: 'Bilinmeyen e-postalar', unknownBadge: 'bilinmeyen',
    m_password: 'Şifre', 'm_2fa': 'İki adımlı kod', r_invalid: 'hatalı bilgiler', r_disabled: 'engelli hesap', r_blocked: 'sınıra takıldı', r_code: 'hatalı kod',
    total: 'Toplam', prev: 'Önceki', next: 'Sonraki', page: 'Sayfa', loading: 'Yükleniyor...', failed: 'Yüklenemedi. Lütfen tekrar deneyin.', retry: 'Tekrar', refresh: 'Yenile',
    actionFailed: 'İşlem başarısız. Lütfen tekrar deneyin.', forbidden: 'Bunun için yetkiniz yok.',
  },
}

const errText = (l, e) => (e && e.status === 403 ? l.forbidden : l.actionFailed)

function useFmt(lang) {
  return useMemo(() => {
    let f = null
    try { f = dateFormatter(lang, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) } catch { /* köhnə brauzer */ }
    return (ms) => (ms ? (f ? f.format(new Date(ms)) : new Date(ms).toLocaleString()) : '')
  }, [lang])
}

function SessionsSection({ l, fmt, roles, notify }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState('')
  const [confirm, setConfirm] = useState(null)   // cari sessiya üçün təsdiq paneli
  const [actionError, setActionError] = useState('')
  const yesRef = useRef(null)
  const load = useCallback(() => {
    setError(false)
    getAdminSessions().then(setData, () => setError(true))
  }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { if (confirm && yesRef.current) yesRef.current.focus() }, [confirm])

  const doRevoke = async (s, confirmCurrent = false) => {
    setBusy(s.id); setActionError('')
    try {
      const r = await revokeAdminSession(s.userId, s.id, confirmCurrent)
      if (r && r.current) { window.location.reload(); return }
      notify(l.revoked)
      setConfirm(null)
      load()
    } catch (e) {
      if (e && e.code === 'confirm_current') setConfirm(s)
      else setActionError(errText(l, e))
    } finally { setBusy('') }
  }
  const revokeOthers = async () => {
    setBusy('others'); setActionError('')
    try { await revokeOtherAdminSessions(); notify(l.othersRevoked); load() } catch (e) { setActionError(errText(l, e)) } finally { setBusy('') }
  }
  const hasOthersOwn = data && data.sessions.some((s) => !s.current && s.userId === (data.sessions.find((x) => x.current) || {}).userId)

  return (
    <section className="admin-section" aria-labelledby="asec-sessions-title" data-testid="admin-sessions">
      <div id="asec-sessions-title"><SectionTitle icon="device">{l.sessions}</SectionTitle></div>
      {data && <p className="asec-note">{data.scope === 'all' ? l.sessionsAll : l.sessionsOwn}</p>}
      {error && <AdminAlert>{l.failed} <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={load}>{l.retry}</button></AdminAlert>}
      {actionError && <AdminAlert>{actionError}</AdminAlert>}
      {!data && !error && <AdminEmpty icon="device" busy>{l.loading}</AdminEmpty>}
      {data && data.sessions.length === 0 && <AdminEmpty icon="device">{l.noSessions}</AdminEmpty>}
      {data && data.sessions.length > 0 && (
        <ul className="asec-cards">
          {data.sessions.map((s) => (
            <li key={`${s.userId}-${s.id}`} className="ui-card asec-card" data-testid="admin-session" data-current={s.current ? '1' : '0'}>
              <div className="asec-card__main">
                <strong className="asec-card__title"><Icon name="device" size={18} /> <bdi>{s.device || l.unknownDevice}</bdi></strong>
                <span className="asec-card__badges">
                  {s.current && <span className="ui-badge ui-badge--ok">{l.current}</span>}
                  {data.scope === 'all' && <span className="ui-badge ui-badge--outline"><bdi>{s.email}</bdi></span>}
                  {data.scope === 'all' && <span className="ui-badge">{roles[s.role] || s.role}</span>}
                </span>
                <span className="asec-meta">{l.created}: {fmt(s.createdAt)} · {l.lastSeen}: {fmt(s.lastSeenAt)}{s.ipTag && <> · {l.ipTag}: <code dir="ltr">{s.ipTag}</code></>}</span>
              </div>
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={Boolean(busy)} onClick={() => (s.current ? setConfirm(s) : doRevoke(s))}>
                <Icon name="logout" className="ui-btn__icon" /> {l.revoke}
              </button>
              {confirm && confirm.id === s.id && confirm.userId === s.userId && (
                <div className="asec-confirm" role="group" aria-labelledby="asec-confirm-title" data-testid="revoke-current-confirm">
                  <p id="asec-confirm-title" className="asec-confirm__title"><Icon name="alert" size={18} /> {l.confirmTitle}</p>
                  <p className="asec-confirm__text">{l.confirmText}</p>
                  <div className="asec-confirm__btns">
                    <button ref={yesRef} type="button" className="ui-btn ui-btn--primary ui-btn--sm asec-btn-danger" disabled={Boolean(busy)} onClick={() => doRevoke(s, true)}>{l.confirmYes}</button>
                    <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setConfirm(null)}>{l.cancel}</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {data && data.siteAccount && hasOthersOwn && (
        <p className="asec-actions">
          <button type="button" className="ui-btn ui-btn--secondary" disabled={Boolean(busy)} onClick={revokeOthers} data-testid="revoke-others">
            <Icon name="logout" className="ui-btn__icon" /> {l.revokeOthers}
          </button>
        </p>
      )}
    </section>
  )
}

function BlocksSection({ l, fmt, notify }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState('')
  const [actionError, setActionError] = useState('')
  const load = useCallback(() => { setError(false); getBlocks().then(setData, () => setError(true)) }, [])
  useEffect(() => { load() }, [load])
  const unblock = async (b) => {
    setBusy(b.source + b.key); setActionError('')
    try { await unblockEntry(b.source, b.key); notify(l.unblocked); load() } catch (e) { setActionError(errText(l, e)); load() } finally { setBusy('') }
  }
  return (
    <section className="admin-section" aria-labelledby="asec-blocks-title" data-testid="admin-blocks">
      <div id="asec-blocks-title" className="asec-head">
        <SectionTitle icon="lock">{l.blocks}</SectionTitle>
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={load}><Icon name="refresh" className="ui-btn__icon" /> {l.refresh}</button>
      </div>
      <p className="asec-note">{l.blocksNote}{data && !data.canUnblock && <> {l.onlySuper}</>}</p>
      {error && <AdminAlert>{l.failed} <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={load}>{l.retry}</button></AdminAlert>}
      {actionError && <AdminAlert>{actionError}</AdminAlert>}
      {!data && !error && <AdminEmpty icon="lock" busy>{l.loading}</AdminEmpty>}
      {data && data.blocks.length === 0 && <AdminEmpty icon="check">{l.noBlocks}</AdminEmpty>}
      {data && data.blocks.length > 0 && (
        <ul className="asec-cards">
          {data.blocks.map((b) => (
            <li key={b.source + b.key} className="ui-card asec-card" data-testid="admin-block">
              <div className="asec-card__main">
                <strong className="asec-card__title"><bdi>{b.label}</bdi></strong>
                <span className="asec-card__badges">
                  <span className={`ui-badge ${b.kind === 'ip' ? 'ui-badge--warn' : 'ui-badge--brand'}`}>{b.kind === 'ip' ? l.ip : l.account}</span>
                  <span className="ui-badge ui-badge--outline">{l[`src_${b.source}`] || b.source}</span>
                </span>
                <span className="asec-meta">{l.attempts}: <span className="ui-num">{b.attempts}</span> · {l.until}: {fmt(b.until)}</span>
              </div>
              {data.canUnblock && (
                <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={Boolean(busy)} onClick={() => unblock(b)}>
                  <Icon name="check" className="ui-btn__icon" /> {l.unblock}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function FailuresSection({ l, fmt }) {
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState({ q: '', days: '30', known: '' })
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const ctl = new AbortController()
    setError(false)
    getLoginFailures({ ...filters, page }, ctl.signal).then(setData, (e) => { if (e && e.name === 'AbortError') return; setError(true) })
    return () => ctl.abort()
  }, [filters, page, tick])
  const setF = (k) => (e) => { const v = e.target.value; setPage(1); setFilters((f) => ({ ...f, [k]: v })) }
  const pages = data ? Math.max(1, Math.ceil((data.total || 0) / (data.pageSize || 50))) : 1
  return (
    <section className="admin-section" aria-labelledby="asec-fail-title" data-testid="admin-failures">
      <div id="asec-fail-title"><SectionTitle icon="alert">{l.failures}</SectionTitle></div>
      <p className="asec-note">{l.failuresNote}</p>
      <form className="admin-users-search" role="search" onSubmit={(e) => { e.preventDefault(); setPage(1); setFilters((f) => ({ ...f, q: q.trim() })) }}>
        <label className="ui-sr-only" htmlFor="asec-fail-q">{l.search}</label>
        <input id="asec-fail-q" type="search" className="ui-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={l.search} maxLength={80} />
        <button type="submit" className="ui-btn ui-btn--secondary"><Icon name="search" className="ui-btn__icon" /> {l.find}</button>
      </form>
      <div className="asec-filters">
        <label className="ui-field">
          <span className="ui-field__label">{l.period}</span>
          <select className="ui-select ui-select--sm" value={filters.days} onChange={setF('days')} data-testid="failures-period">
            <option value="1">{l.d1}</option><option value="7">{l.d7}</option><option value="30">{l.d30}</option>
          </select>
        </label>
        <label className="ui-field">
          <span className="ui-field__label">{l.who}</span>
          <select className="ui-select ui-select--sm" value={filters.known} onChange={setF('known')} data-testid="failures-known">
            <option value="">{l.allAccounts}</option><option value="1">{l.knownOnly}</option><option value="0">{l.unknownOnly}</option>
          </select>
        </label>
      </div>
      {error && <AdminAlert>{l.failed} <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setTick((t) => t + 1)}>{l.retry}</button></AdminAlert>}
      {!data && !error && <AdminEmpty icon="alert" busy>{l.loading}</AdminEmpty>}
      {data && (
        <>
          <p className="admin-users-total" aria-live="polite">{l.total}: <span className="ui-num">{data.total || 0}</span></p>
          {data.entries.length === 0 ? <AdminEmpty icon="check">{l.noFailures}</AdminEmpty> : (
            <ol className="admin-audit asec-log" data-testid="failure-entries">
              {data.entries.map((f) => (
                <li key={f.id} data-testid="failure-entry">
                  <span className="admin-audit__when"><time dateTime={new Date(f.at).toISOString()}>{fmt(f.at)}</time></span>
                  <span className="admin-audit__what">
                    <span className="asec-what">
                      <strong><bdi>{f.account}</bdi></strong>
                      {!f.known && <span className="ui-badge ui-badge--note">{l.unknownBadge}</span>}
                    </span>
                    <span className="asec-meta">{l[`m_${f.method}`] || f.method} · {l[`r_${f.reason}`] || f.reason}{f.device && <> · <bdi>{f.device}</bdi></>}</span>
                  </span>
                  <span className="admin-audit__who">{l.ipTag}: <code dir="ltr">{f.ipTag || '—'}</code></span>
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
    </section>
  )
}

export default function LoginSecurity() {
  const { lang } = useLang()
  const l = pickUi(LABELS, lang)
  const roles = pickUi(AUTH_TEXT, lang).roles
  const fmt = useFmt(lang)
  const [toast, setToast] = useState('')
  const timer = useRef(null)
  const notify = useCallback((msg) => {
    setToast(msg)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 2600)
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <div className="asec" data-testid="admin-login-security">
      <AdminHeader icon="key" title={l.title} sub={l.sub} />
      <SessionsSection l={l} fmt={fmt} roles={roles} notify={notify} />
      <BlocksSection l={l} fmt={fmt} notify={notify} />
      <FailuresSection l={l} fmt={fmt} />
      <AdminToast message={toast} />
    </div>
  )
}
