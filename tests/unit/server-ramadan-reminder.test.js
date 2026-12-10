// Server: Ramazan xatırlatma məktubu (server/ramadanReminder.js → server/mailCampaigns.js növbəsi)
//   • susmaya görə SÖNÜK; testlərdə (VITEST) açıq olsa belə kampaniya yaratmır (allowInTests yalnız burada)
//   • göndəriş günü: Ramazandan N gün əvvəl, 10:00 Bakıdan sonra; bir dəfə (request_id UNIQUE, iki proses)
//   • alıcılar kampaniya qaydası ilə (təsdiqlənməmiş / bloklanmış / imtina etmiş — yox), dil versiyası, imtina keçidi
//   • məzmun: 5 dil, gözlənilən tarix və hilal qeydi saytın mətnidir; dini mətn yoxdur; validContent-dən keçir
import { describe, it, expect } from 'vitest'
import { require } from './server-helpers.js'

const { openDb } = require('../../server/db.js')
const auth = require('../../server/auth.js')
const users = require('../../server/users.js')
const mc = require('../../server/mailCampaigns.js')
const RR = require('../../server/ramadanReminder.js')
const RDATA = require('../../server/instagram-ramadan-data.js')
const { run } = require('../../server/scripts/ramadan-reminder.js')

const ORIGIN = 'https://muslims.cc'
const baku = (iso) => Date.parse(`${iso}+04:00`)
const silent = { error() {}, info() {}, warn() {} }

function setup({ allowInTests = true, clock = baku('2027-02-01T10:30:00') } = {}) {
  const db = openDb(':memory:')
  auth.createAuthStore(db)
  users.createUsersStore(db)
  const mail = []
  const mailer = { enabled: true, send: async (m) => { mail.push(m); return { ok: true } } }
  const state = { t: clock }
  const mk = () => mc.createMailCampaignsRouter({
    db, requireAdmin: (q, r) => r.status(403).end(), mailer, secret: 'test-secret-0123456789', publicOrigin: ORIGIN, now: () => state.t,
    gapMs: 0, allowFastGap: true, sleep: async () => {}, log: silent, allowRamadanReminderInTests: allowInTests,
  })
  const router = mk()
  // users cədvəli db.js-dədir; user_prefs mailCampaigns yaradır
  const ins = db.raw.prepare('INSERT INTO users (email, email_verified, display_name, created_at, updated_at, disabled) VALUES (?, ?, ?, 1, 1, ?)')
  const pref = db.raw.prepare('INSERT INTO user_prefs (user_id, lang, updated_at) VALUES (?, ?, 0)')
  const ids = {}
  for (const [k, email, ver, lang, dis] of [['az', 'az@example.com', 1, 'az', 0], ['ar', 'ar@example.com', 1, 'ar', 0], ['de', 'de@example.com', 1, 'de', 0],
    ['none', 'none@example.com', 1, null, 0], ['unver', 'unver@example.com', 0, 'az', 0], ['blocked', 'blocked@example.com', 1, 'en', 1], ['opted', 'opted@example.com', 1, 'en', 0]]) {
    ids[k] = Number(ins.run(email, ver, k, dis).lastInsertRowid)
    if (lang) pref.run(ids[k], lang)
  }
  router.store.optout(ids.opted, 1)
  return { db, router, mail, state, ids, mk }
}

describe('Ramazan xatırlatması — məzmun', () => {
  it('5 dil, ehtiyat en, dawn; gözlənilən tarix və hilal qeydi saytın mətnidir; validContent-dən keçir', () => {
    const c = RR.reminderContent(1448, ORIGIN)
    const y = RDATA.years.find((x) => x.y === 1448)
    expect(y.s).toBe('2027-02-08')
    expect(Object.keys(c.versions).sort()).toEqual(['ar', 'az', 'en', 'ru', 'tr'])
    expect(c).toMatchObject({ mode: 'perLang', fallback: 'en', theme: 'dawn', header: 'gif' })
    for (const L of Object.keys(c.versions)) {
      const v = c.versions[L]
      expect(v.body).toContain(y.startsOn[L])
      expect(v.body).toContain(RDATA.labels[L].calc)
      expect(v.body).toContain(`${ORIGIN}${L === 'az' ? '' : `/${L}`}/road-to-ramadan`)
      expect(v.subject).toContain('1448')
    }
    expect(c.versions.en.body).toContain('Expected start: 8 February 2027')
    expect(c.versions.en.body).toMatch(/announced locally \(by sighting or calculation/)
    const v = mc.validContent(c, ORIGIN)
    expect(v.error).toBeUndefined()
    expect(v.content.versions.en.ctaUrl).toBe('https://muslims.cc/en/road-to-ramadan')
    expect(v.content.versions.az.ctaUrl).toBe('https://muslims.cc/road-to-ramadan')
    expect(RR.reminderContent(1300)).toBeNull()
  })

  it('növbəti Ramazan və qalan gün (Bakı təqvimi)', () => {
    expect(RR.upcoming('2026-12-10')).toMatchObject({ year: 1448, start: '2027-02-08', daysLeft: 60 })
    expect(RR.upcoming('2027-02-01')).toMatchObject({ year: 1448, daysLeft: 7 })
    expect(RR.upcoming('2027-02-20')).toMatchObject({ year: 1448, daysLeft: -12 })
  })
})

describe('Ramazan xatırlatması — planlayıcı', () => {
  it('susmaya görə SÖNÜK: göndəriş günü tick heç nə yaratmır', async () => {
    const { router, mail, db } = setup()
    expect(router.ramadanReminder.status()).toMatchObject({ enabled: false, days: 7, next: { year: 1448, sendOn: '2027-02-01', daysLeft: 7 } })
    expect(await router.tick()).toBe(0)
    expect(mail).toHaveLength(0)
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM campaigns').get().n).toBe(0)
  })

  it('testlərdə (VITEST) yandırılsa belə — allowInTests olmadan kampaniya yoxdur', async () => {
    const { router, mail, db } = setup({ allowInTests: false })
    router.ramadanReminder.setAuto(true)
    expect(await router.tick()).toBe(0)
    expect(mail).toHaveLength(0)
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM campaigns').get().n).toBe(0)
  })

  it('yandırılıb: 10:00-dan əvvəl yox, sonra BİR kampaniya — uyğun alıcılara, dil versiyası, imtina keçidi; ikinci proses yenisini yaratmır', async () => {
    const { router, mail, db, state, ids, mk } = setup({ clock: baku('2027-02-01T09:59:00') })
    router.ramadanReminder.setAuto(true)
    expect(await router.tick()).toBe(0)
    expect(mail).toHaveLength(0)
    // 8 gün qalmış — hələ tezdir
    state.t = baku('2027-01-31T12:00:00')
    expect(await router.tick()).toBe(0)
    state.t = baku('2027-02-01T10:01:00')
    expect(await router.tick()).toBe(4)
    const c = db.raw.prepare('SELECT * FROM campaigns').all()
    expect(c).toHaveLength(1)
    expect(c[0]).toMatchObject({ request_id: 'ramadan-reminder-1448', created_by: null, recipient_count: 4 })
    const to = Object.fromEntries(mail.map((m) => [m.to, m]))
    expect(Object.keys(to).sort()).toEqual(['ar@example.com', 'az@example.com', 'de@example.com', 'none@example.com'])
    expect(to['az@example.com'].subject).toBe('Ramazan 1448 yaxınlaşır')
    expect(to['ar@example.com'].subject).toBe('رمضان 1448 يقترب')
    expect(to['de@example.com'].subject).toBe('Ramadan 1448 is approaching')     // əlavə dil → en
    expect(to['none@example.com'].text).toContain('Expected start: 8 February 2027')
    for (const m of mail) {
      expect(m.kind).toBe('campaign')
      expect(m.headers['List-Unsubscribe']).toMatch(/\/api\/mail\/unsubscribe\?t=\d+\.news\./)
    }
    expect(mail.map((m) => m.to)).not.toContain('opted@example.com')
    // Eyni gün təkrar tick və ikinci proses (blue/green) — yeni kampaniya yoxdur
    state.t = baku('2027-02-01T11:00:00')
    expect(await router.tick()).toBe(0)
    const other = mk()
    expect(await other.tick()).toBe(0)
    expect(other.ramadanReminder.status().campaign).toMatchObject({ status: 'done', recipients: 4, sent: 4 })
    // Sonrakı günlərdə də (pəncərə hələ açıqdır) — yenə bir dəfə
    state.t = baku('2027-02-05T12:00:00')
    expect(await router.tick()).toBe(0)
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM campaigns').get().n).toBe(1)
    expect(ids.unver).toBeTruthy()
  })

  it('e-poçt sönülüdür (RESEND_API_KEY yox) — kampaniya yaradılmır; Ramazanda / sonra — heç nə', async () => {
    const { db, router, state } = setup({ clock: baku('2027-02-10T12:00:00') })
    router.ramadanReminder.setAuto(true)
    expect(await router.tick()).toBe(0)
    state.t = baku('2027-03-10T12:00:00')
    expect(router.ramadanReminder.due()).toBeNull()
    const off = mc.createMailCampaignsRouter({ db, requireAdmin: () => {}, mailer: { enabled: false, send: async () => ({ ok: false, skipped: true }) }, secret: 's', now: () => baku('2027-02-02T12:00:00'), log: silent, allowRamadanReminderInTests: true })
    expect(await off.tick()).toBe(0)
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM campaigns').get().n).toBe(0)
  })

  it('CLI: --status, --enable --days, --preview (göndərmir), --disable', async () => {
    const { db, mail } = setup()
    const lines = []
    const ctx = { db, mailer: { enabled: true, send: async () => ({ ok: true }) }, publicOrigin: ORIGIN, now: () => baku('2026-12-10T12:00:00'), out: (s) => lines.push(s), err: (s) => lines.push(s) }
    expect(await run(['--status'], ctx)).toBe(0)
    expect(lines.join('\n')).toMatch(/SÖNÜK/)
    expect(lines.join('\n')).toMatch(/2027-02-08/)
    lines.length = 0
    expect(await run(['--enable', '--days', '10'], ctx)).toBe(0)
    expect(lines.join('\n')).toMatch(/YANDIRILIB · Ramazandan 10 gün/)
    expect(lines.join('\n')).toMatch(/göndəriş günü 2027-01-29/)
    lines.length = 0
    expect(await run(['--preview', '--lang', 'ru'], ctx)).toBe(0)
    expect(lines.join('\n')).toMatch(/Ожидаемое начало: 8 февраля 2027/)
    expect(await run(['--enable', '--days', '99'], ctx)).toBe(2)
    expect(await run(['--disable'], ctx)).toBe(0)
    expect(await run(['--bogus'], ctx)).toBe(2)
    expect(mail).toHaveLength(0)
  })
})
