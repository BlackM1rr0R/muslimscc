// ═══════════════════════════════════════════════════════
// Admin icmalı — "Diqqət tələb edir" zolağı (ən vacib saylar birinci)
//   Mənbə: GET /api/admin/summary (server/adminSummary.js) — AdminPage yükləyir və 2 dəqiqədən bir yeniləyir.
//   Kartlar: bu günün ziyarəti · yeni qeydiyyat (admin+) · moderasiya növbəsi · açıq səhv bildirişləri ·
//   brauzer xətaları · tərcümə təklifləri və son məktub (baş admin).
//   Sahə null-dursa (mənbə yoxdur) "—" — rəqəm uydurulmur. Kart bölməyə keçiddir (<a href="#tab">), düymə deyil.
// ═══════════════════════════════════════════════════════
import { useMemo } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import Icon from '../Icon'

const LABELS = {
  az: {
    title: 'Diqqət tələb edir', visitors: 'Bu gün ziyarətçi', views: (n) => `${n} baxış`, signups: 'Yeni qeydiyyat', signupsHint: (n) => `son 7 gündə: ${n}`,
    moderation: 'Yoxlama gözləyir', modHint: 'dua divarı, profillər, lövhələr', feedback: 'Yeni səhv bildirişləri', feedbackHint: 'ziyarətçilərdən',
    errors: 'Brauzer xətaları', errorsHint: 'server başlayandan bəri, növ', i18n: 'Tərcümə təklifləri', i18nHint: 'təsdiq gözləyir',
    lastMail: 'Son məktub', noMail: 'Hələ məktub göndərilməyib', mailSent: (s, n) => `${s} / ${n} göndərildi`,
    st: { sending: 'göndərilir', done: 'bitib', cancelled: 'dayandırılıb' }, none: 'Gözləyən iş yoxdur', na: 'məlumat yoxdur',
  },
  en: {
    title: 'Needs attention', visitors: 'Visitors today', views: (n) => (n === 1 ? '1 page view' : `${n} page views`), signups: 'New sign-ups', signupsHint: (n) => `last 7 days: ${n}`,
    moderation: 'Awaiting moderation', modHint: 'dua wall, profiles, boards', feedback: 'New error reports', feedbackHint: 'from visitors',
    errors: 'Browser errors', errorsHint: 'kinds since server start', i18n: 'Translation suggestions', i18nHint: 'awaiting approval',
    lastMail: 'Last email', noMail: 'No email sent yet', mailSent: (s, n) => `${s} of ${n} sent`,
    st: { sending: 'sending', done: 'finished', cancelled: 'stopped' }, none: 'Nothing waiting', na: 'no data',
  },
  ru: {
    title: 'Требует внимания', visitors: 'Посетители сегодня', views: (n) => `Просмотров: ${n}`, signups: 'Новые регистрации', signupsHint: (n) => `за 7 дней: ${n}`,
    moderation: 'Ждёт модерации', modHint: 'стена дуа, профили, доски', feedback: 'Новые сообщения об ошибках', feedbackHint: 'от посетителей',
    errors: 'Ошибки браузера', errorsHint: 'видов с запуска сервера', i18n: 'Предложения по переводу', i18nHint: 'ждут проверки',
    lastMail: 'Последнее письмо', noMail: 'Писем ещё не было', mailSent: (s, n) => `Отправлено ${s} из ${n}`,
    st: { sending: 'отправляется', done: 'завершено', cancelled: 'остановлено' }, none: 'Ничего не ждёт', na: 'нет данных',
  },
  ar: {
    title: 'يحتاج إلى انتباه', visitors: 'زوار اليوم', views: (n) => `المشاهدات: ${n}`, signups: 'تسجيلات جديدة', signupsHint: (n) => `آخر 7 أيام: ${n}`,
    moderation: 'بانتظار الإشراف', modHint: 'جدار الدعاء، الملفات، اللوحات', feedback: 'بلاغات أخطاء جديدة', feedbackHint: 'من الزوار',
    errors: 'أخطاء المتصفح', errorsHint: 'أنواع منذ تشغيل الخادم', i18n: 'اقتراحات الترجمة', i18nHint: 'بانتظار الموافقة',
    lastMail: 'آخر رسالة', noMail: 'لم تُرسل أي رسالة بعد', mailSent: (s, n) => `أُرسلت ${s} من ${n}`,
    st: { sending: 'قيد الإرسال', done: 'انتهت', cancelled: 'أُوقفت' }, none: 'لا شيء بالانتظار', na: 'لا بيانات',
  },
  tr: {
    title: 'İlgi bekleyenler', visitors: 'Bugünkü ziyaretçi', views: (n) => `${n} görüntüleme`, signups: 'Yeni kayıtlar', signupsHint: (n) => `son 7 gün: ${n}`,
    moderation: 'Moderasyon bekliyor', modHint: 'dua duvarı, profiller, panolar', feedback: 'Yeni hata bildirimleri', feedbackHint: 'ziyaretçilerden',
    errors: 'Tarayıcı hataları', errorsHint: 'sunucu başlangıcından beri, tür', i18n: 'Çeviri önerileri', i18nHint: 'onay bekliyor',
    lastMail: 'Son e-posta', noMail: 'Henüz e-posta gönderilmedi', mailSent: (s, n) => `${s} / ${n} gönderildi`,
    st: { sending: 'gönderiliyor', done: 'bitti', cancelled: 'durduruldu' }, none: 'Bekleyen iş yok', na: 'veri yok',
  },
}

/**
 * summary — /api/admin/summary cavabı (null — yüklənir); tabs — görünən menyu elementləri ({ key, badge }),
 * onGo(tab) — bölməyə keçid. Keçid yalnız həmin bölmə bu rola görünürsə qoyulur.
 */
export default function AdminAttention({ summary, canUsers, canMail, tabs = [], onGo }) {
  const { lang } = useLang()
  const l = pickUi(LABELS, lang)
  const nf = useMemo(() => { try { return new Intl.NumberFormat(lang === 'az' ? 'az-Latn-AZ' : lang) } catch { return null } }, [lang])
  const fmt = (n) => (n == null ? '—' : nf ? nf.format(n) : String(n))
  const has = (key) => tabs.some((t) => t.key === key)
  const tabFor = (badge) => (tabs.find((t) => t.badge === badge) || {}).key
  const loading = summary == null
  const s = summary || {}
  const b = s.badges || {}
  const sum = (...xs) => (xs.every((x) => x == null) ? null : xs.reduce((a, x) => a + (x || 0), 0))

  const cards = [
    { id: 'visitors', icon: 'analytics', label: l.visitors, value: s.today ? s.today.visitors : null, hint: s.today ? l.views(fmt(s.today.views)) : null, tab: has('analytics') ? 'analytics' : null },
  ]
  if (canUsers) cards.push({ id: 'signups', icon: 'user', label: l.signups, value: s.users ? s.users.today : null, hint: s.users ? l.signupsHint(fmt(s.users.week)) : null, tab: 'users' })
  const mod = sum(b.moderation, b.boards)
  cards.push({ id: 'moderation', icon: 'shield', label: l.moderation, value: mod, hint: l.modHint, tab: (b.moderation || 0) === 0 && (b.boards || 0) > 0 ? 'boards' : 'moderation', warn: mod > 0 })
  cards.push({ id: 'feedback', icon: 'alert', label: l.feedback, value: b.feedback ?? null, hint: l.feedbackHint, tab: 'feedback', warn: b.feedback > 0 })
  cards.push({ id: 'errors', icon: 'bolt', label: l.errors, value: b.errors ?? null, hint: l.errorsHint, tab: tabFor('errors') || null, warn: b.errors > 0 })
  if (canMail) {
    cards.push({ id: 'i18n', icon: 'globe', label: l.i18n, value: b.i18nSuggest ?? null, hint: l.i18nHint, tab: 'i18nSuggest', warn: b.i18nSuggest > 0 })
    const c = s.lastCampaign
    cards.push({
      id: 'mail', icon: 'mail', label: l.lastMail, wide: true, tab: 'mail',
      text: c ? c.subject : (loading ? null : l.noMail),
      hint: c ? `${l.st[c.status] || c.status} · ${l.mailSent(fmt(c.sent), fmt(c.recipientCount))}` : null,
    })
  }

  return (
    <section className="admin-attn" aria-labelledby="admin-attn-title" aria-busy={loading || undefined} data-testid="admin-attention">
      <h2 id="admin-attn-title" className="admin-attn__title">{l.title}</h2>
      <ul className="admin-attn__grid">
        {cards.map((c) => {
          const body = (
            <>
              <span className={`ui-icon-tile ui-icon-tile--sm${c.warn ? ' ui-icon-tile--accent' : ''}`} aria-hidden="true"><Icon name={c.icon} /></span>
              <span className="admin-attn__label">{c.label}</span>
              {c.wide
                ? <span className="admin-attn__text"><bdi>{c.text || '—'}</bdi></span>
                : <span className="admin-attn__value ui-num">{loading ? '—' : fmt(c.value)}</span>}
              {!loading && <span className="admin-attn__hint">{c.value === null && !c.wide ? l.na : c.hint}</span>}
            </>
          )
          return (
            <li key={c.id} className={`admin-attn__card${c.warn ? ' is-warn' : ''}${c.wide ? ' is-wide' : ''}`} data-card={c.id}>
              {c.tab && onGo
                ? <a href={`#${c.tab}`} className="admin-attn__link" onClick={(e) => { e.preventDefault(); onGo(c.tab) }}>{body}</a>
                : <div className="admin-attn__link is-static">{body}</div>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
