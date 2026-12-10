// ═══════════════════════════════════════════════════════════════════════
// Ramazan xatırlatma məktubu — mövcud admin kampaniyası mexanizmi ilə (server/mailCampaigns.js), SUSMAYA GÖRƏ SÖNÜK
//
// • Nə göndərir: Ramazandan N gün əvvəl (susmaya görə 7; 1–30) bir dəfə, saat 10:00 Asia/Baku-dan sonra, bütün uyğun
//   hesablara (təsdiqlənmiş, bloklanmamış, imtina etməmiş — kampaniyanın öz qaydası) məktub: gözlənilən başlanğıc tarixi
//   (Ümmül-Qura, saytın /road-to-ramadan hesabı — instagram-ramadan-data.js), hilalın görülməsi qeydi (saytın mətni),
//   saytdakı hazırlıq səhifələrinə keçidlər. Dini mətn (ayə / hədis / dua) YOXDUR — yalnız məlumat və keçid.
// • Dil: alıcının sayt dili (user_prefs) — az / en / ru / tr / ar; bilinməyən və 44 əlavə dil → en (kampaniyanın
//   versionFor qaydası). İmtina keçidi və List-Unsubscribe — kampaniyanınkı (mailer.renderCampaign).
// • Yandırmaq YALNIZ sahibin əli ilə: node scripts/ramadan-reminder.js --enable (campaign_meta 'ramadan_reminder_auto').
//   Testlərdə (VITEST / NODE_ENV=test) planlayıcı heç vaxt kampaniya yaratmır (opts.allowInTests yalnız unit testdə).
// • Bir dəfə: kampaniyanın request_id-si "ramadan-reminder-<hicri il>" (UNIQUE) — iki proses (blue/green) eyni anda
//   yoxlasa da bir kampaniya yaranır.
// tests/unit/server-ramadan-reminder.test.js · docs/SERVER-OPS.md → "Ramazan xatırlatma məktubu"
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const RDATA = require('./instagram-ramadan-data')
const { nowAt } = require('./telegramBot')

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const TZ = 'Asia/Baku'
const SEND_AFTER = '10:00'
const DEFAULT_DAYS = 7
const DAY_MS = 864e5
const AUTO_KEY = 'ramadan_reminder_auto'
const DAYS_KEY = 'ramadan_reminder_days'
const keyFor = (year) => `ramadan-reminder-${year}`

const dayMs = (d) => Date.parse(`${d}T00:00:00Z`)
const diffDays = (a, b) => Math.round((dayMs(b) - dayMs(a)) / DAY_MS)

// Məktubun mətni (interfeys mətni; tarix və hilal qeydi saytın öz ifadələridir — startsOn, labels.calc)
const TXT = {
  az: {
    subject: (y) => `Ramazan ${y} yaxınlaşır`,
    hello: 'Əssəlamu aleykum!',
    intro: (y) => `Mübarək Ramazan ${y} ayı yaxınlaşır.`,
    help: 'Hazırlaşmaq üçün saytdakı bu səhifələr kömək edə bilər:',
    road: 'Ramazana hazırlıq yolu — hər gün kiçik bir addım', times: 'Ramazan səhifəsi — şəhəriniz üçün səhur və iftar cədvəli, Ramazan bələdçisi və xətm planı',
    bye: 'Muslims.cc komandası', cta: 'Ramazana hazırlıq yolu',
  },
  en: {
    subject: (y) => `Ramadan ${y} is approaching`,
    hello: 'Assalamu alaykum,',
    intro: (y) => `The blessed month of Ramadan ${y} is near.`,
    help: 'These pages on the site may help you prepare:',
    road: 'Road to Ramadan — one small step each day', times: 'Ramadan page — suhoor and iftar timetable for your city, the Ramadan guide and a Quran completion plan',
    bye: 'The Muslims.cc team', cta: 'Road to Ramadan',
  },
  ru: {
    subject: (y) => `Рамадан ${y} приближается`,
    hello: 'Ассаляму алейкум!',
    intro: (y) => `Благословенный месяц Рамадан ${y} уже близко.`,
    help: 'Подготовиться помогут эти страницы сайта:',
    road: 'Путь к Рамадану — каждый день один небольшой шаг', times: 'Страница Рамадана — расписание сухура и ифтара для вашего города, руководство по Рамадану и план чтения Корана',
    bye: 'Команда Muslims.cc', cta: 'Путь к Рамадану',
  },
  tr: {
    subject: (y) => `Ramazan ${y} yaklaşıyor`,
    hello: 'Esselâmu aleyküm,',
    intro: (y) => `Mübarek Ramazan ${y} ayı yaklaşıyor.`,
    help: 'Hazırlanmak için sitedeki şu sayfalar yardımcı olabilir:',
    road: 'Ramazan’a hazırlık yolu — her gün küçük bir adım', times: 'Ramazan sayfası — şehriniz için sahur ve iftar vakitleri, Ramazan rehberi ve hatim planı',
    bye: 'Muslims.cc ekibi', cta: 'Ramazan’a hazırlık yolu',
  },
  ar: {
    subject: (y) => `رمضان ${y} يقترب`,
    hello: 'السلام عليكم،',
    intro: (y) => `اقترب شهر رمضان المبارك ${y}.`,
    help: 'قد تساعدك هذه الصفحات في الموقع على الاستعداد:',
    road: 'الطريق إلى رمضان — خطوة صغيرة كل يوم', times: 'صفحة رمضان — مواعيد السحور والإفطار لمدينتك ودليل رمضان وخطة ختم القرآن',
    bye: 'فريق Muslims.cc', cta: 'الطريق إلى رمضان',
  },
}

/** Hicri il → məlumat faylındakı Ramazan ({ y, s, e, startsOn }) | null */
const yearData = (hy) => RDATA.years.find((x) => x.y === Number(hy)) || null

/**
 * Kampaniya məzmunu (mailCampaigns.validContent formatı): 5 dil, ehtiyat en, 'dawn' mövzusu (aypara, ulduz, fənərlər).
 * origin — saytın ünvanı (keçidlər yalnız ona).
 */
function reminderContent(hijriYear, origin = 'https://muslims.cc') {
  const y = yearData(hijriYear)
  if (!y) return null
  const o = String(origin).replace(/\/+$/, '')
  const versions = {}
  for (const L of LANGS) {
    const t = TXT[L]
    const pre = L === 'az' ? '' : `/${L}`
    const body = [
      t.hello,
      `${t.intro(y.y)} **${y.startsOn[L]}**`,
      RDATA.labels[L].calc,
      `${t.help}\n• ${t.road}: ${o}${pre}/road-to-ramadan\n• ${t.times}: ${o}${pre}/ramadan`,
      t.bye,
    ].join('\n\n')
    versions[L] = { subject: t.subject(y.y), body, ctaLabel: t.cta, ctaUrl: '/road-to-ramadan' }
  }
  return { mode: 'perLang', header: 'gif', theme: 'dawn', fallback: 'en', versions }
}

/** Bu gün (Bakı) üçün: növbəti / cari Ramazan və qalan gün */
function upcoming(dateKey) {
  const y = RDATA.years.find((x) => x.e >= dateKey)
  if (!y) return null
  return { year: y.y, start: y.s, end: y.e, daysLeft: diffDays(dateKey, y.s) }
}

const inTests = () => Boolean(process.env.VITEST) || process.env.NODE_ENV === 'test'

/**
 * opts: { db, store (mailCampaigns router.store), mailer, publicOrigin?, now?, log?, allowInTests? }
 * → { tick, status, setAuto, setDays, content }
 */
function createRamadanReminder(opts) {
  const { db, store, mailer = null, publicOrigin = 'https://muslims.cc', now = () => Date.now(), log = console } = opts
  const raw = db.raw || db
  const metaGet = raw.prepare('SELECT v FROM campaign_meta WHERE k = ?')
  const metaSet = raw.prepare('INSERT INTO campaign_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
  const autoOn = () => Number((metaGet.get(AUTO_KEY) || {}).v) === 1
  const days = () => { const v = Number((metaGet.get(DAYS_KEY) || {}).v); return Number.isInteger(v) && v >= 1 && v <= 30 ? v : DEFAULT_DAYS }

  /** Bu gün göndərmə günüdürmü? → { year, start, daysLeft, key } | null */
  function due(t = now()) {
    const b = nowAt(TZ, t)
    const u = upcoming(b.dateKey)
    if (!u || u.daysLeft < 1 || u.daysLeft > days() || b.hhmm < SEND_AFTER) return null
    return { ...u, key: keyFor(u.year) }
  }

  /** Planlayıcı (kampaniya tick-i içindən): şərtlər ödənirsə BİR kampaniya yaradır, göndərişi kampaniya növbəsi edir */
  function tick() {
    if (!autoOn()) return 0
    if (inTests() && !opts.allowInTests) return 0
    if (!mailer || mailer.enabled === false) return 0
    const d = due()
    if (!d || store.campaignByKey(d.key)) return 0
    const content = reminderContent(d.year, publicOrigin)
    const r = store.createSystemCampaign(content, { key: d.key })
    if (r && r.id && !r.duplicate) log.info && log.info(`ramadan reminder ${d.year}: campaign ${r.id} queued ${r.count}`)
    return r && r.id && !r.duplicate ? 1 : 0
  }

  function status(t = now()) {
    const b = nowAt(TZ, t)
    const u = upcoming(b.dateKey)
    const c = u ? store.campaignByKey(keyFor(u.year)) : null
    return {
      enabled: autoOn(), days: days(), sendAfter: SEND_AFTER, today: b.dateKey,
      next: u ? { year: u.year, start: u.start, daysLeft: u.daysLeft, sendOn: new Date(dayMs(u.start) - days() * DAY_MS).toISOString().slice(0, 10) } : null,
      campaign: c ? { id: c.id, status: c.status, recipients: c.recipient_count, sent: c.sent } : null,
    }
  }

  return {
    tick, status, due,
    setAuto: (on) => metaSet.run(AUTO_KEY, on ? 1 : 0),
    setDays: (n) => { if (!(Number.isInteger(n) && n >= 1 && n <= 30)) throw new Error('days: 1..30'); metaSet.run(DAYS_KEY, n) },
    content: (year) => reminderContent(year, publicOrigin),
  }
}

module.exports = { createRamadanReminder, reminderContent, upcoming, keyFor, TXT, DEFAULT_DAYS, SEND_AFTER, AUTO_KEY, DAYS_KEY }
