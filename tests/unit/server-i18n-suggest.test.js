// Server: tərcümə təklifləri (server/i18nSuggest.js)
//   • yoxlama: dil (44), açar HƏMİN dilin lüğətində, {0} eyni, ﷺ/ərəb, HTML, keçid, uzunluq, gövdəsiz sorğu
//   • CSRF (X-Requested-With + Origin), IP heşi üzrə limit, IP / cookie saxlanmır, təkrar → 200 duplicate
//   • admin: sessiyasız 401, editor/admin 403, yalnız superadmin; təsdiq / rədd / düzəlt-təsdiq, əvəzləmə, ixrac, tətbiq, təmizləmə
//   • server/i18nKeys.js lüğətlərlə eynidir (scripts/gen-i18n-keys.mjs)
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { require, express, listen } from './server-helpers.js'
import { buildKeyData, render } from '../../scripts/gen-i18n-keys.mjs'

const { openDb } = require('../../server/db.js')
const auth = require('../../server/auth.js')
const users = require('../../server/users.js')
const sugg = require('../../server/i18nSuggest.js')

const ORIGIN = 'https://muslims.cc'
const ADMIN_PASS = 'admin-paneli-şifrəsi-123'
const H = { 'content-type': 'application/json', 'x-requested-with': 'fetch' }

// Kiçik lüğətlər (müvəqqəti qovluq) → açar məlumatı
let keyData, tmp
// Hüquqi səhifə mətni kimi (LegalDocument.jsx): link hədəfi yer tutucu ilə, qalın yazı, ad yer tutucusu
const LEGAL = 'For anything else, [get in touch]({toContact}). **Note:** {brand} stores nothing.'
beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'i18n-keys-'))
  fs.writeFileSync(path.join(tmp, 'de.json'), JSON.stringify({
    Close: 'Schließen', '{0} days left': 'Noch {0} Tage', ' No open reports.': ' Keine offenen Meldungen.',
    'The Prophet ﷺ said': 'Der Prophet ﷺ sagte', 'Say بِسْمِ اللَّهِ before eating': 'Sag بِسْمِ اللَّهِ vor dem Essen',
    DELETE: 'DELETE', 'en-GB': 'de-DE',
    [LEGAL]: 'Für alles andere [schreib uns]({toContact}). **Hinweis:** {brand} speichert nichts.', 'Visit https://muslims.cc': 'Besuche https://muslims.cc',
  }))
  fs.writeFileSync(path.join(tmp, 'fa.json'), JSON.stringify({ Close: 'بستن', 'Only in Persian': 'فقط فارسی' }))
  keyData = buildKeyData(tmp)
})
afterAll(() => { try { fs.rmSync(tmp, { recursive: true, force: true }) } catch { /* */ } })

describe('açar indeksi və yoxlama', () => {
  it('açar yalnız HƏMİN dilin lüğətindədirsə keçir', () => {
    const idx = sugg.createKeyIndex(keyData)
    expect(idx.has('de', 'Close')).toBe(true)
    expect(idx.has('fa', 'Close')).toBe(true)
    expect(idx.has('fa', 'Only in Persian')).toBe(true)
    expect(idx.has('de', 'Only in Persian')).toBe(false)          // başqa dilin açarı
    expect(idx.has('de', 'Indeed, We have granted you a clear conquest.')).toBe(false)  // lüğətdə olmayan (ayə) mətn
    expect(idx.has('xx', 'Close')).toBe(false)
    expect(idx.has('de', 42)).toBe(false)
  })

  it('validSuggestion: kodlar', () => {
    const idx = sugg.createKeyIndex(keyData)
    const v = (b) => sugg.validSuggestion(b, idx)
    expect(v(undefined).error).toBe('bad_request')
    expect(v(null).error).toBe('bad_request')
    expect(v([]).error).toBe('bad_request')
    expect(v({ lang: 'az', key: 'Close', text: 'x' }).error).toBe('bad_lang')    // əsas dillər daxil deyil
    expect(v({ lang: 'en', key: 'Close', text: 'x' }).error).toBe('bad_lang')
    expect(v({ lang: 'de', key: '', text: 'x' }).error).toBe('bad_key')
    expect(v({ lang: 'de', key: 'x'.repeat(1201), text: 'x' }).error).toBe('bad_key')
    expect(v({ lang: 'de', key: 'Only in Persian', text: 'Nur' }).error).toBe('unknown_key')
    expect(v({ lang: 'de', key: 'DELETE', text: 'LÖSCHEN' }).error).toBe('unknown_key')     // təsdiq sözü hərfi qalır
    expect(v({ lang: 'de', key: 'en-GB', text: 'de-AT' }).error).toBe('unknown_key')        // lokal kodu
    expect(v({ lang: 'de', key: 'Close', text: 5 }).error).toBe('bad_text')
    expect(v({ lang: 'de', key: 'Close', text: '   ' }).error).toBe('bad_text')
    expect(v({ lang: 'de', key: 'Close', text: '…!' }).error).toBe('bad_text')
    expect(v({ lang: 'de', key: 'Close', text: 'x'.repeat(201) }).error).toBe('too_long')
    expect(v({ lang: 'de', key: 'Close', text: '<b>Zu</b>' }).error).toBe('html')
    expect(v({ lang: 'de', key: 'Close', text: 'Zu &amp; weg' }).error).toBe('html')
    expect(v({ lang: 'de', key: 'Close', text: 'Zu https://evil.example' }).error).toBe('link')
    expect(v({ lang: 'de', key: 'Close', text: 'Zu evil.com' }).error).toBe('link')
    expect(v({ lang: 'de', key: 'Visit https://muslims.cc', text: 'Besuche https://muslims.cc' }).text).toBe('Besuche https://muslims.cc')   // açarda keçid varsa — olar
    expect(v({ lang: 'de', key: '{0} days left', text: 'Noch Tage' }).error).toBe('placeholders')
    expect(v({ lang: 'de', key: '{0} days left', text: 'Noch {1} Tage' }).error).toBe('placeholders')
    expect(v({ lang: 'de', key: 'The Prophet ﷺ said', text: 'Der Prophet sagte' }).error).toBe('arabic')
    expect(v({ lang: 'de', key: 'Say بِسْمِ اللَّهِ before eating', text: 'Sag Bismillah vor dem Essen' }).error).toBe('arabic')
  })

  it('hüquqi mətn: link hədəfi, qalın yazı, adlı yer tutucu dəyişdirilə bilməz (saxlanan XSS / link inyeksiyası)', () => {
    const idx = sugg.createKeyIndex(keyData)
    const v = (text) => sugg.validSuggestion({ lang: 'de', key: LEGAL, text }, idx)
    const ok = 'Sonst [kontaktiere uns]({toContact}). **Achtung:** {brand} speichert nichts.'
    expect(v(ok).text).toBe(ok)
    expect(v(ok.replace('({toContact})', '(javascript:alert(1))')).error).toBe('markup')      // javascript: href
    expect(v(ok.replace('({toContact})', '(//evil.example/x)')).error).toBe('markup')        // //host href
    expect(v(ok.replace('[kontaktiere uns]({toContact})', 'kontaktiere uns')).error).toBe('markup')  // {toContact} atılıb
    expect(v(ok.replace('{brand}', 'Wir')).error).toBe('placeholders')                         // adlı yer tutucu atılıb
    expect(v(ok.replace('{brand}', '{brandX}')).error).toBe('placeholders')
    expect(v(ok.replace('**Achtung:**', 'Achtung:')).error).toBe('markup')                    // qalın sayı dəyişib
    expect(v(ok + ' **mehr**').error).toBe('markup')
    expect(v(ok + ' [hier](https://evil.example)').error).toBe('link')
    expect(v(ok + ' [hier](page:terms)').error).toBe('markup')                                // əlavə link
    // açarda link yoxdursa "[…](" ümumiyyətlə olmaz
    expect(sugg.validSuggestion({ lang: 'de', key: 'Close', text: '[Zu](#top)' }, idx).error).toBe('markup')
    expect(sugg.validSuggestion({ lang: 'de', key: 'Close', text: '[Zu](' }, idx).error).toBe('markup')
  })

  it('görünməz simvollar atılır, keçid NFKC formada yoxlanır', () => {
    const idx = sugg.createKeyIndex(keyData)
    const v = (text) => sugg.validSuggestion({ lang: 'de', key: 'Close', text }, idx)
    for (const c of ['\u200B', '\u2060', '\u2063', '\u00AD', '\u180E', '\uFFF9', '\uFEFF', '\u{E0041}', '\u{E007F}', '\u202E', '\u2066']) {
      expect(v(`Schlie${c}ßen`).text, c.codePointAt(0).toString(16)).toBe('Schließen')
    }
    expect(v('Schlie\u200Dßen\u200E').text).toBe('Schlie\u200Dßen\u200E')   // ZWJ / LRM qalır
    expect(v('Zu ｗｗｗ．evil．com').error).toBe('link')                       // tam enli → NFKC
    expect(v('Zu ｈｔｔｐｓ：／／evil').error).toBe('link')
    expect(v('Zu \uFF1Cb\uFF1E').error).toBe('html')
  })

  it('normallaşdırma: idarə/bidi simvolları atılır, ZWNJ qalır, açarın kənar boşluqları saxlanır', () => {
    const idx = sugg.createKeyIndex(keyData)
    const v = (b) => sugg.validSuggestion(b, idx)
    expect(v({ lang: 'de', key: 'Close', text: '  Schli‮eßen\u0007\n ' }).text).toBe('Schließen')
    expect(v({ lang: 'fa', key: 'Close', text: 'می‌بندم' }).text).toBe('می‌بندم')
    expect(v({ lang: 'de', key: ' No open reports.', text: 'Keine offenen Berichte.' }).text).toBe(' Keine offenen Berichte.')
    expect(v({ lang: 'de', key: '{0} days left', text: 'Noch {0} Tage übrig' })).toEqual({ lang: 'de', key: '{0} days left', text: 'Noch {0} Tage übrig' })
  })
})

describe('server/i18nKeys.js', () => {
  it('lüğətlərlə eynidir (köhnədirsə: node scripts/gen-i18n-keys.mjs)', () => {
    const cur = fs.readFileSync(path.resolve(__dirname, '../../server/i18nKeys.js'), 'utf8')
    expect(cur === render(buildKeyData()), 'server/i18nKeys.js köhnədir — node scripts/gen-i18n-keys.mjs').toBe(true)
  }, 60000)   // 44 lüğət (~75 MB JSON) oxunur
  it('real açar keçir, əsas dillər və lüğətdə olmayan mətn keçmir', () => {
    const idx = sugg.createKeyIndex(require('../../server/i18nKeys.js'))
    expect(idx.langs.size).toBe(44)
    for (const l of ['az', 'en', 'ru', 'ar', 'tr', 'ff']) expect(idx.langs.has(l)).toBe(false)
    const de = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../src/i18n/de.json'), 'utf8'))
    const k = Object.keys(de).find((x) => de[x] && x.length > 8)
    expect(idx.has('de', k)).toBe(true)
    expect(idx.has('de', 'In the name of Allah, the Entirely Merciful, the Especially Merciful.')).toBe(false)
  })
})

describe('HTTP', () => {
  let srv, db, store, authStore, router, clock = Date.UTC(2026, 11, 10, 10)
  const now = () => clock
  beforeAll(async () => {
    db = openDb(':memory:')
    authStore = auth.createAuthStore(db)
    store = users.createUsersStore(db)
    for (const email of ['owner@muslims.cc', 'admin@muslims.cc', 'editor@muslims.cc']) await authStore.createAdmin(email, ADMIN_PASS)
    store.setAdminRole('owner@muslims.cc', 'superadmin')
    store.setAdminRole('editor@muslims.cc', 'editor')
    const allowedOrigins = [ORIGIN]
    const requireAdmin = auth.createRequireAdmin({ legacyLogin: true, store: authStore, allowedOrigins })
    const app = express()
    app.set('trust proxy', 1)
    app.use('/api', auth.createAuthRouter({ legacyLogin: true, store: authStore, requireAdmin, allowedOrigins, adminRoleOf: store.adminRole }))
    router = sugg.createI18nSuggestRouter({ db, requireAdmin, adminRoleOf: store.adminRole, allowedOrigins, keyData, now, limits: [{ windowMs: 600e3, max: 1000 }] })
    app.use('/api', router)
    // Limit üçün ayrıca nüsxə (kiçik hədd)
    const app2 = express()
    app2.set('trust proxy', 1)
    app2.use('/api', sugg.createI18nSuggestRouter({ db: openDb(':memory:'), requireAdmin, adminRoleOf: store.adminRole, allowedOrigins, keyData, now, limits: [{ windowMs: 600e3, max: 3 }, { windowMs: 86400e3, max: 4 }] }))
    app.use('/rl', app2)
    srv = await listen(app)
  })
  afterAll(() => srv && srv.close())

  const call = (p, { method = 'POST', body, cookie, headers = H, raw } = {}) => fetch(srv.url + p, {
    method, headers: { ...headers, ...(cookie ? { cookie } : {}) }, body: raw !== undefined ? raw : body === undefined ? undefined : JSON.stringify(body),
  })
  const cookieOf = (r) => (r.headers.getSetCookie() || []).map((c) => c.split(';')[0]).find((c) => c.startsWith(auth.COOKIE_NAME + '=')) || ''
  const login = async (email) => cookieOf(await call('/api/admin/login', { body: { email, password: ADMIN_PASS } }))
  const suggest = (body, opts = {}) => call('/api/i18n/suggest', { body, ...opts })

  it('CSRF: X-Requested-With yoxdursa və ya yad Origin — 403', async () => {
    expect((await suggest({ lang: 'de', key: 'Close', text: 'Zumachen' }, { headers: { 'content-type': 'application/json' } })).status).toBe(403)
    const r = await suggest({ lang: 'de', key: 'Close', text: 'Zumachen' }, { headers: { ...H, origin: 'https://evil.example' } })
    expect(r.status).toBe(403)
    expect((await r.json()).code).toBe('forbidden')
  })

  it('gövdəsiz / JSON olmayan sorğu → 400 bad_request', async () => {
    expect((await (await suggest(undefined, { headers: { 'x-requested-with': 'fetch' } })).json()).code).toBe('bad_request')
    expect((await (await call('/api/i18n/suggest', { headers: { 'x-requested-with': 'fetch', 'content-type': 'text/plain' }, raw: 'lang=de' })).json()).code).toBe('bad_request')
    const bad = await call('/api/i18n/suggest', { raw: '{"lang":' })
    expect(bad.status).toBe(400)
  })

  it('düzgün təklif → 201, təkrar → 200 duplicate; yalnız dil/açar/mətn/vaxt saxlanır', async () => {
    const r = await suggest({ lang: 'de', key: 'Close', text: 'Zumachen', extra: 'x', email: 'a@b.c' }, { headers: { ...H, origin: ORIGIN, 'x-forwarded-for': '203.0.113.7' } })
    expect(r.status).toBe(201)
    expect(await r.json()).toEqual({ ok: true })
    const d = await suggest({ lang: 'de', key: 'Close', text: 'Zumachen' })
    expect(d.status).toBe(200)
    expect((await d.json()).duplicate).toBe(true)
    const cols = db.raw.prepare('PRAGMA table_info(i18n_suggestions)').all().map((c) => c.name)
    expect(cols.sort()).toEqual(['created_at', 'decided_at', 'id', 'lang', 'source', 'status', 'text'])
    const dump = JSON.stringify(db.raw.prepare('SELECT * FROM i18n_suggestions').all())
    expect(dump).not.toContain('203.0.113')
    expect(dump).not.toContain('a@b.c')
  })

  it('xəta kodları HTTP-də', async () => {
    const code = async (b) => { const r = await suggest(b); return [r.status, (await r.json()).code] }
    expect(await code({ lang: 'de', key: 'Only in Persian', text: 'Nur Persisch' })).toEqual([400, 'unknown_key'])
    expect(await code({ lang: 'de', key: '{0} days left', text: 'Noch Tage' })).toEqual([400, 'placeholders'])
    expect(await code({ lang: 'de', key: 'Close', text: '<script>x</script>' })).toEqual([400, 'html'])
    expect(await code({ lang: 'tr', key: 'Close', text: 'Kapat' })).toEqual([400, 'bad_lang'])
  })

  it('IP heşi üzrə limit → 429 rate_limited; yoxlamadan ƏVVƏL — yanlış sorğular (probe) da sayılır', async () => {
    const s = (text) => call('/rl/api/i18n/suggest', { body: { lang: 'de', key: 'Close', text } })
    expect((await call('/rl/api/i18n/suggest', { body: { lang: 'de', key: 'nope', text: 'x' } })).status).toBe(400)   // 1
    for (const t of ['Zu 1', 'Zu 2']) expect((await s(t)).status).toBe(201)                                             // 2, 3
    const r = await s('Zu 3')
    expect(r.status).toBe(429)
    expect((await r.json()).code).toBe('rate_limited')
    // limitdə yoxlama da işləmir — açar siyahısını sınamaq olmur
    expect((await call('/rl/api/i18n/suggest', { body: { lang: 'de', key: 'nope', text: 'x' } })).status).toBe(429)
    clock += 601e3           // 10 dəqiqəlik pəncərə keçdi; gündəlik hədd (4) hələ qalır
    expect((await s('Zu 4')).status).toBe(201)
    expect((await s('Zu 5')).status).toBe(429)
    clock += 86400e3
    expect((await s('Zu 6')).status).toBe(201)
  })

  it('gözləyən hədləri: (dil, açar) → 409 key_full, dil → 503 full; limit yaddaşı ən köhnəni atır', async () => {
    const app = express()
    app.set('trust proxy', 1)
    const r = sugg.createI18nSuggestRouter({ db: openDb(':memory:'), requireAdmin: (q, s2, n) => n(), adminRoleOf: () => 'superadmin', keyData, now, limits: [{ windowMs: 600e3, max: 2 }], maxPendingLang: 3, maxPendingKey: 2, maxHitKeys: 3 })
    app.use('/api', r)
    const one = await listen(app)
    try {
      let ip = 0
      const post = (body, addr = `198.51.100.${++ip}`) => fetch(one.url + '/api/i18n/suggest', { method: 'POST', headers: { ...H, 'x-forwarded-for': addr }, body: JSON.stringify(body) })
      expect((await post({ lang: 'de', key: 'Close', text: 'Zu A' })).status).toBe(201)
      expect((await post({ lang: 'de', key: 'Close', text: 'Zu B' })).status).toBe(201)
      const kf = await post({ lang: 'de', key: 'Close', text: 'Zu C' })
      expect(kf.status).toBe(409)
      expect((await kf.json()).code).toBe('key_full')
      expect((await post({ lang: 'de', key: '{0} days left', text: 'Noch {0} Tage!' })).status).toBe(201)   // dildə 3
      const lf = await post({ lang: 'de', key: ' No open reports.', text: 'Nichts offen.' })
      expect(lf.status).toBe(503)
      expect((await lf.json()).code).toBe('full')
      expect((await post({ lang: 'fa', key: 'Close', text: 'ببند' })).status).toBe(201)                    // başqa dil — olar
      // Eviksiya: A iki dəfə (limitdə), sonra 3 yeni IP → A ən köhnə idi və atıldı (hamısı silinmir)
      const A = '192.0.2.1'
      await post({ lang: 'xx', key: 'Close', text: 'x' }, A)
      await post({ lang: 'xx', key: 'Close', text: 'x' }, A)
      expect((await post({ lang: 'xx', key: 'Close', text: 'x' }, A)).status).toBe(429)
      const B = '192.0.2.2'
      await post({ lang: 'xx', key: 'Close', text: 'x' }, B)
      await post({ lang: 'xx', key: 'Close', text: 'x' }, B)
      expect((await post({ lang: 'xx', key: 'Close', text: 'x' }, B)).status).toBe(429)
      for (const x of ['192.0.2.10', '192.0.2.11']) await post({ lang: 'xx', key: 'Close', text: 'x' }, x)
      // ölçü 3: B (son fəaliyyət A-dan sonra) qalır, A atılıb
      expect((await post({ lang: 'xx', key: 'Close', text: 'x' }, B)).status).toBe(429)
      expect((await post({ lang: 'xx', key: 'Close', text: 'x' }, A)).status).toBe(400)
    } finally { await one.close() }
  })

  it('admin: sessiyasız 401, editor və admin 403 (yalnız superadmin)', async () => {
    expect((await call('/api/admin/i18n-suggestions', { method: 'GET', headers: {} })).status).toBe(401)
    for (const email of ['editor@muslims.cc', 'admin@muslims.cc']) {
      const c = await login(email)
      const r = await call('/api/admin/i18n-suggestions', { method: 'GET', cookie: c, headers: {} })
      expect(r.status).toBe(403)
      expect((await r.json()).code).toBe('superadmin_required')
      expect((await call('/api/admin/i18n-suggestions/1', { body: { action: 'approve' }, cookie: c })).status).toBe(403)
      expect((await call('/api/admin/i18n-suggestions/export', { method: 'GET', cookie: c, headers: {} })).status).toBe(403)
    }
  })

  it('superadmin: siyahı, düzəlt-təsdiq, rədd, əvəzləmə, ixrac, tətbiq, təmizləmə', async () => {
    const c = await login('owner@muslims.cc')
    await suggest({ lang: 'de', key: 'Close', text: 'Schliessen' })
    await suggest({ lang: 'fa', key: 'Only in Persian', text: 'تنها فارسی' })
    const list = async (qs = '') => (await call(`/api/admin/i18n-suggestions${qs}`, { method: 'GET', cookie: c, headers: {} })).json()
    const all = await list()
    expect(all.counts.pending).toBe(3)
    expect(all.items.map((x) => x.lang)).toEqual(['de', 'de', 'fa'])   // dilə görə qruplanır
    expect(all.langs).toEqual([{ lang: 'de', n: 2 }, { lang: 'fa', n: 1 }])
    expect((await list('?lang=fa')).items).toHaveLength(1)
    const [a, b] = all.items
    const fa = all.items[2]
    // CSRF admin yazısında da
    expect((await call(`/api/admin/i18n-suggestions/${a.id}`, { body: { action: 'approve' }, cookie: c, headers: { 'content-type': 'application/json' } })).status).toBe(403)
    // pis əməl / gövdəsiz / pis id / yoxdur
    expect((await call(`/api/admin/i18n-suggestions/${a.id}`, { body: { action: 'delete' }, cookie: c })).status).toBe(400)
    expect((await call(`/api/admin/i18n-suggestions/${a.id}`, { cookie: c, headers: { 'x-requested-with': 'fetch' } })).status).toBe(400)
    expect((await call('/api/admin/i18n-suggestions/abc', { body: { action: 'reject' }, cookie: c })).status).toBe(400)
    expect((await call('/api/admin/i18n-suggestions/99999', { body: { action: 'reject' }, cookie: c })).status).toBe(404)
    // düzəlt-təsdiq: düzəliş də yoxlanır
    const badEdit = await call(`/api/admin/i18n-suggestions/${a.id}`, { body: { action: 'approve', text: '<i>x</i>' }, cookie: c })
    expect((await badEdit.json()).code).toBe('html')
    const ok = await (await call(`/api/admin/i18n-suggestions/${a.id}`, { body: { action: 'approve', text: ' Zumachen ' }, cookie: c })).json()
    expect(ok.item).toMatchObject({ status: 'approved', text: 'Zumachen', key: 'Close', lang: 'de' })
    // eyni açarın ikinci təsdiqi birincini əvəz edir
    await call(`/api/admin/i18n-suggestions/${b.id}`, { body: { action: 'approve' }, cookie: c })
    const appr = await list('?status=approved')
    expect(appr.items.map((x) => x.id)).toEqual([b.id])
    expect((await list('?status=rejected')).items.map((x) => x.id)).toEqual([a.id])
    await call(`/api/admin/i18n-suggestions/${fa.id}`, { body: { action: 'reject' }, cookie: c })
    // ixrac
    const ex = await (await call('/api/admin/i18n-suggestions/export', { method: 'GET', cookie: c, headers: {} })).json()
    expect(ex.format).toBe('muslims.cc/i18n-suggestions@1')
    expect(ex.items).toEqual([{ id: b.id, lang: 'de', key: 'Close', text: 'Schliessen' }])
    // tətbiq olundu
    expect((await call('/api/admin/i18n-suggestions/applied', { body: { ids: ['1'] }, cookie: c })).status).toBe(400)
    expect((await call('/api/admin/i18n-suggestions/applied', { body: {}, cookie: c })).status).toBe(400)
    const ap = await (await call('/api/admin/i18n-suggestions/applied', { body: { ids: [b.id, fa.id] }, cookie: c })).json()
    expect(ap).toEqual({ ok: true, n: 1 })   // yalnız təsdiqlənmiş olan
    expect((await call(`/api/admin/i18n-suggestions/${b.id}`, { body: { action: 'reject' }, cookie: c })).status).toBe(409)
    // dilin bütün gözləyənlərini rədd et
    await suggest({ lang: 'fa', key: 'Close', text: 'بستن پنجره' })
    await suggest({ lang: 'fa', key: 'Only in Persian', text: 'فقط به فارسی' })
    await suggest({ lang: 'de', key: 'Close', text: 'Zuklappen' })
    expect((await call('/api/admin/i18n-suggestions/reject-pending', { body: { lang: 'zz' }, cookie: c })).status).toBe(400)
    expect(await (await call('/api/admin/i18n-suggestions/reject-pending', { body: { lang: 'fa' }, cookie: c })).json()).toEqual({ ok: true, n: 2 })
    expect((await list()).items.map((x) => x.lang)).toEqual(['de'])
    await call(`/api/admin/i18n-suggestions/${(await list()).items[0].id}`, { body: { action: 'reject' }, cookie: c })
    // təmizləmə: 90 gündən köhnə rədd/tətbiq olunanlar
    expect(router.purge()).toBe(0)
    clock += 91 * 86400e3
    expect(router.purge()).toBe(6)
    expect((await list('?status=applied')).items).toHaveLength(0)
    expect((await list()).counts.pending).toBe(0)
  })
})
