#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════
// Ramazan xatırlatma məktubu — sahibin açarı (server/ramadanReminder.js; göndəriş server/mailCampaigns.js növbəsi ilə)
//
//   Konteynerdə (serverdə, root):
//     cd /opt/muslimscc
//     TAG=$(cat .current_tag) docker compose exec api node scripts/ramadan-reminder.js --status
//         — açıq / sönük, neçə gün əvvəl, növbəti Ramazan, göndəriş günü, artıq yaradılmış kampaniya
//     TAG=$(cat .current_tag) docker compose exec api node scripts/ramadan-reminder.js --preview [--lang az|en|ru|tr|ar] [--year 1448]
//         — məktubun mövzusu və mətni (heç nə göndərilmir)
//     TAG=$(cat .current_tag) docker compose exec api node scripts/ramadan-reminder.js --to <email> [--lang en]
//         — BİR sınaq məktubu (mövzu "[Test] …"); kampaniya yaradılmır
//     TAG=$(cat .current_tag) docker compose exec api node scripts/ramadan-reminder.js --enable [--days 7]
//     TAG=$(cat .current_tag) docker compose exec api node scripts/ramadan-reminder.js --disable
//
// Açar bazadadır (campaign_meta) — api-ni yenidən yaratmaq lazım deyil. Ünvanlar maskalanır, açarlar çap olunmur.
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const { createMailCampaignsRouter } = require('../mailCampaigns')
const { renderCampaign } = require('../mailer')

const USAGE = 'İstifadə:\n' +
  '  node scripts/ramadan-reminder.js --status\n' +
  '  node scripts/ramadan-reminder.js --preview [--lang az|en|ru|tr|ar] [--year <hicri il>]\n' +
  '  node scripts/ramadan-reminder.js --to <email> [--lang az|en|ru|tr|ar] [--year <hicri il>]\n' +
  '  node scripts/ramadan-reminder.js --enable [--days 1-30]\n' +
  '  node scripts/ramadan-reminder.js --disable'
const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/
const mask = (e) => { const [u, d] = String(e).split('@'); return `${(u || '').slice(0, 1)}***@${d || ''}` }

function parse(argv) {
  const o = { flags: new Set() }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (['--to', '--lang', '--year', '--days'].includes(a)) { o[a.slice(2)] = argv[++i]; continue }
    if (a.startsWith('--')) { o.flags.add(a.slice(2)); continue }
    o.bad = a
  }
  return o
}

/** ctx: { db, mailer, publicOrigin?, now?, out?, err? } → çıxış kodu */
async function run(argv, ctx) {
  const out = ctx.out || ((s) => console.log(s))
  const errOut = ctx.err || ((s) => console.error(s))
  const o = parse(argv)
  const known = new Set(['status', 'preview', 'enable', 'disable'])
  if (o.bad || [...o.flags].some((f) => !known.has(f)) || (o.lang != null && !LANGS.includes(o.lang)) || (o.year != null && !/^\d{4}$/.test(o.year))) { errOut(USAGE); return 2 }
  const publicOrigin = ctx.publicOrigin || 'https://muslims.cc'
  const deny = (req, res) => res.status(403).end()
  const router = createMailCampaignsRouter({ db: ctx.db, requireAdmin: deny, mailer: ctx.mailer, publicOrigin, now: ctx.now, secret: 'cli', log: { info: () => {}, error: errOut } })
  const rr = router.ramadanReminder
  const st = rr.status()
  const year = o.year ? Number(o.year) : (st.next && st.next.year)

  if (o.flags.has('enable') || o.flags.has('disable')) {
    if (o.days != null) {
      const n = Number(o.days)
      if (!Number.isInteger(n) || n < 1 || n > 30) { errOut('--days: 1..30'); return 2 }
      rr.setDays(n)
    }
    rr.setAuto(o.flags.has('enable'))
  }
  if (o.flags.has('status') || o.flags.has('enable') || o.flags.has('disable')) {
    const s = rr.status()
    out(`Ramazan xatırlatması: ${s.enabled ? 'YANDIRILIB' : 'SÖNÜK'} · Ramazandan ${s.days} gün əvvəl, ${s.sendAfter}-dan sonra (Asia/Baku)`)
    if (s.next) out(`Növbəti Ramazan ${s.next.year}: gözlənilən başlanğıc ${s.next.start} (Ümmül-Qura; hilalın görülməsinə bağlıdır) · ${s.next.daysLeft} gün qalıb · göndəriş günü ${s.next.sendOn}`)
    if (s.campaign) out(`Kampaniya artıq yaradılıb: #${s.campaign.id} (${s.campaign.status}, ${s.campaign.sent}/${s.campaign.recipients})`)
    if (s.enabled && !(ctx.mailer && ctx.mailer.enabled)) out('Diqqət: RESEND_API_KEY yoxdur — kampaniya yaradılmayacaq')
    return 0
  }

  const content = year ? rr.content(year) : null
  if (!content) { errOut(`Hicri il ${o.year || '?'} məlumat faylında yoxdur`); return 1 }
  const lang = o.lang || 'en'
  const v = content.versions[lang]
  const ctaUrl = `${publicOrigin}${lang === 'az' ? '' : `/${lang}`}${v.ctaUrl}`
  if (o.flags.has('preview')) {
    const m = renderCampaign(lang, { ...v, ctaUrl, header: content.header, theme: content.theme, origin: publicOrigin, unsubUrl: `${publicOrigin}/api/mail/unsubscribe?t=preview&l=${lang}` })
    out(`Mövzu: ${m.subject}\n\n${m.text}`)
    return 0
  }
  if (o.to != null) {
    const email = String(o.to).trim().toLowerCase()
    if (!EMAIL_RE.test(email)) { errOut(USAGE); return 2 }
    if (!ctx.mailer || !ctx.mailer.enabled) { errOut('RESEND_API_KEY təyin olunmayıb — göndəriş mümkün deyil'); return 1 }
    const m = renderCampaign(lang, { ...v, ctaUrl, header: content.header, theme: content.theme, origin: publicOrigin, test: true, unsubUrl: `${publicOrigin}/api/mail/unsubscribe?t=test&l=${lang}` })
    const r = await ctx.mailer.send({ to: email, ...m, kind: 'campaign-test' })
    if (!r || !r.ok) { errOut('✗ göndərilmədi'); return 1 }
    out(`✓ sınaq məktubu göndərildi: ${mask(email)} (${lang})`)
    return 0
  }
  errOut(USAGE)
  return 2
}

if (require.main === module) {
  const { openDb } = require('../db')
  const { createMailer } = require('../mailer')
  const db = openDb(process.env.DB_PATH || '/data/muslims.db')
  const mailer = createMailer({ apiKey: process.env.RESEND_API_KEY })
  const publicOrigin = (process.env.PUBLIC_ORIGIN || 'https://muslims.cc').replace(/\/+$/, '')
  run(process.argv.slice(2), { db, mailer, publicOrigin })
    .then((code) => { db.close(); process.exit(code) })
    .catch((e) => { console.error('xəta:', e && e.message); process.exit(1) })
}

module.exports = { run }
