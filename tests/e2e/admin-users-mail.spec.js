// ═══════════════════════════════════════════════════════
// Admin paneli v7: qruplu menyu + nişanlar, "Diqqət tələb edir", İstifadəçilər (cədvəl, süzgəclər, kart,
// göndərilən məktublar), kartdan birbaşa məktub (MailComposer, noreply@muslims.cc), ümumi axtarış (Ctrl K),
// yığılan yan menyu (masaüstü) və alt panel (telefon).
// Server yoxdur — /api/admin/* burada saxtadır (fixtures.js ümumi 401 → adminAuth.js → bu fayl).
// Server qaydaları (rol, CSRF, alıcı başına qeyd, imtina) — tests/unit/server-admin-users-mail.test.js.
// ═══════════════════════════════════════════════════════
import { test, expect } from './fixtures.js'
import { fakeAdminSession, ADMIN_EMAIL, ADMIN_PANEL } from './adminAuth.js'

const T0 = Date.UTC(2026, 10, 1)
const USERS = [
  { id: 1, email: 'zeyneb@example.com', emailVerified: true, displayName: 'Zeynəb', role: 'user', mosqueId: null, disabled: false, createdAt: T0, lastLoginAt: T0 + 864e5, siteLang: 'az', welcomeSentAt: T0, emailOptOut: false, mailCount: 2 },
  { id: 2, email: 'quiet@example.com', emailVerified: true, displayName: '', role: 'user', mosqueId: null, disabled: false, createdAt: T0, lastLoginAt: null, siteLang: 'en', welcomeSentAt: null, emailOptOut: true, mailCount: 0 },
  { id: 3, email: 'rep@example.com', emailVerified: true, displayName: 'Rəşad', role: 'mosque_rep', mosqueId: 'baku-1', disabled: false, createdAt: T0, lastLoginAt: null, siteLang: 'ru', welcomeSentAt: null, emailOptOut: false, mailCount: 0 },
]
const MAILS = [
  { campaignId: 7, subject: 'Ramazan mübarək', lang: 'az', kind: 'all', status: 'sent', recipients: 120, createdAt: T0 + 5 * 864e5, at: T0 + 5 * 864e5 },
  { campaignId: 4, subject: 'Şəxsi sual', lang: 'az', kind: 'direct', status: 'failed', recipients: 1, createdAt: T0 + 2 * 864e5, at: T0 + 2 * 864e5 },
  { campaignId: null, subject: null, lang: null, kind: 'welcome', status: 'sent', recipients: 1, createdAt: T0, at: T0 },
]
const SUMMARY = {
  generatedAt: T0, today: { visitors: 45, views: 120 }, users: { today: 3, week: 11, total: 900 },
  badges: { moderation: 2, boards: 1, feedback: 4, errors: 0, i18nSuggest: 5 },
  lastCampaign: { id: 7, subject: 'Ramazan mübarək', status: 'done', createdAt: T0, recipientCount: 120, sent: 118, failed: 2 },
}

async function fakeApi(page, role) {
  await fakeAdminSession(page, 'site', { role })
  const sup = role === 'superadmin'
  const state = { listQueries: [], bodies: [], details: [] }
  await page.route((u) => u.pathname === '/api/admin/me' || u.pathname === '/api/admin/summary' || u.pathname.startsWith('/api/admin/users') || u.pathname === '/api/admin/role-audit' || u.pathname.startsWith('/api/admin/mail/'), async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const method = req.method()
    if (url.pathname === '/api/admin/me') return route.fulfill({ json: { email: ADMIN_EMAIL, via: 'site', mustChangePassword: false, role, twoFactor: true } })
    if (method !== 'GET' && !req.headers()['x-requested-with']) return route.fulfill({ status: 403, json: { error: 'Forbidden', code: 'forbidden' } })
    if (url.pathname === '/api/admin/summary') {
      return route.fulfill({ json: sup ? SUMMARY : { ...SUMMARY, lastCampaign: null, badges: { moderation: 2, boards: 1, feedback: 4, errors: 0 } } })
    }
    if (url.pathname === '/api/admin/role-audit') return route.fulfill({ json: { entries: [], page: 1, pageSize: 50 } })
    if (url.pathname === '/api/admin/users') {
      state.listQueries.push(url.search)
      const q = (url.searchParams.get('q') || '').toLowerCase()
      const mailed = sup ? url.searchParams.get('mailed') : null
      let list = USERS.filter((u) => (!q || u.email.includes(q)) && (mailed == null || (mailed === '1') === u.mailCount > 0))
      if (!sup) list = list.map(({ mailCount: _m, ...u }) => u)
      return route.fulfill({ json: { users: list, page: 1, pageSize: 50, total: list.length, facets: { users: 3, verified: 3, unverified: 0, optedOut: 1, langs: [{ lang: 'az', n: 1 }] } } })
    }
    const d = /^\/api\/admin\/users\/(\d+)$/.exec(url.pathname)
    if (d) {
      state.details.push(Number(d[1]))
      const u = USERS.find((x) => x.id === Number(d[1]))
      if (!u) return route.fulfill({ status: 404, json: { error: 'Not found', code: 'not_found' } })
      const { mailCount, ...rest } = u
      return route.fulfill({ json: { user: { ...rest, ...(sup ? { mailCount } : {}), hasPassword: true, providers: ['google'], passkeys: 1, activeSessions: 2 }, mails: sup ? (u.id === 1 ? MAILS : []) : null } })
    }
    if (url.pathname.startsWith('/api/admin/mail/') && !sup) return route.fulfill({ status: 403, json: { error: 'Forbidden', code: 'superadmin_required' } })
    const body = method === 'GET' ? null : (req.postDataJSON() || {})
    if (body) state.bodies.push({ path: url.pathname, body })
    if (url.pathname === '/api/admin/mail/preview') {
      const v = body.content.versions[Object.keys(body.content.versions)[0]]
      return route.fulfill({ json: { lang: 'az', subject: v.subject, text: v.body, html: '<!doctype html><html><body><p>x</p></body></html>' } })
    }
    if (url.pathname === '/api/admin/mail/audience') return route.fulfill({ json: { count: body.recipients.ids ? body.recipients.ids.length : 2, byVersion: { az: 1 }, excluded: { unverified: 0, disabled: 0, optedOut: 0, missing: 0 } } })
    if (url.pathname === '/api/admin/mail/campaigns' && method === 'GET') return route.fulfill({ json: { campaigns: [], mailEnabled: true, queue: { sentLastHour: 0, maxPerHour: 300, gapMs: 700 } } })
    if (url.pathname === '/api/admin/mail/campaigns' && method === 'POST') {
      return route.fulfill({ status: 201, json: { campaign: { id: 9, subject: 'Salam', status: 'sending', createdAt: T0, createdBy: ADMIN_EMAIL, recipientCount: 1, sent: 0, failed: 0, skipped: 0, pending: 1, cancelled: 0, finishedAt: null, mode: 'single', langs: ['az'] } } })
    }
    return route.fulfill({ status: 404, json: { error: 'Not found', code: 'not_found' } })
  })
  // Ümumi axtarışın məzmun indeksi: bir hədis
  await page.route((u) => u.pathname === '/api/content/hadiths', (route) => route.fulfill({
    json: [{ id: 'h-niyyet', ar: 'إنما الأعمال بالنيات', text: { az: 'Əməllər niyyətlərə görədir', en: 'Actions are by intentions' }, source: 'Buxari 1', category: 'general' }],
  }))
  return state
}

async function openPanel(page) {
  await page.goto(ADMIN_PANEL)
  await expect(page.getByRole('heading', { level: 1, name: 'İdarə paneli' })).toBeVisible()
}

async function openTab(page, name) {
  const toggle = page.locator('.admin-menu-toggle')
  if (await toggle.isVisible()) await toggle.click()
  await page.locator('.admin-nav-btn', { hasText: name }).click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
}

test.describe('admin paneli v7: istifadəçilər və poçt', () => {
  test('qruplu menyu, gözləyən iş nişanları və "Diqqət tələb edir"', async ({ page }) => {
    await fakeApi(page, 'superadmin')
    await openPanel(page)
    const nav = page.locator('#admin-nav')
    for (const g of ['Ümumi baxış', 'Məzmun', 'İcma və nəzarət', 'İstifadəçilər və poçt', 'Sosial şəbəkələr', 'Təhlükəsizlik', 'Parametrlər']) {
      await expect(nav.locator('.admin-nav-section-label', { hasText: g })).toBeAttached()
    }
    await expect(page.getByTestId('nav-badge-moderation')).toContainText('2')
    await expect(page.getByTestId('nav-badge-feedback')).toContainText('4')
    await expect(page.getByTestId('nav-badge-i18nSuggest')).toContainText('5')
    const attn = page.getByTestId('admin-attention')
    await expect(attn.locator('[data-card="visitors"]')).toContainText('45')
    await expect(attn.locator('[data-card="signups"]')).toContainText('3')
    await expect(attn.locator('[data-card="moderation"]')).toContainText('3')
    await expect(attn.locator('[data-card="mail"]')).toContainText('Ramazan mübarək')
    await attn.locator('[data-card="signups"] a').click()
    await expect(page.getByRole('heading', { level: 1, name: 'İstifadəçilər' })).toBeVisible()
  })

  test('baş admin: məktub sayı, süzgəc, kart → göndərilən məktublar → birbaşa məktub (bir nəfərə)', async ({ page }) => {
    const state = await fakeApi(page, 'superadmin')
    await openPanel(page)
    await openTab(page, 'İstifadəçilər')
    const row = page.locator('[data-testid="admin-user"][data-email="zeyneb@example.com"]')
    await expect(row.getByTestId('user-mailcount')).toContainText('2')
    await expect(row.getByTestId('user-mailcount')).toHaveAttribute('title', '2 məktub göndərilib')

    // "Məktub göndərilib: Bəli" süzgəci serverə gedir
    const toggle = page.locator('.admin-users-filters-toggle')
    if (await toggle.isVisible()) await toggle.click()
    await page.getByTestId('filter-mailed').selectOption('1')
    await expect.poll(() => state.listQueries.some((s) => s.includes('mailed=1'))).toBe(true)
    await expect(page.locator('[data-testid="admin-user"]')).toHaveCount(1)
    await page.getByRole('button', { name: 'Süzgəcləri təmizlə' }).click()
    await expect(page.locator('[data-testid="admin-user"]')).toHaveCount(3)

    await row.getByTestId('user-open').click()
    const card = page.getByTestId('user-drawer')
    await expect(card).toBeVisible()
    await expect(card.getByRole('heading', { level: 2 })).toBeFocused()
    await expect(card).toContainText('Google')
    await expect(card).toContainText('Passkey: 1')
    const mails = card.getByTestId('user-mails')
    await expect(mails.locator('li')).toHaveCount(3)
    await expect(mails.locator('li').nth(0)).toContainText('Ramazan mübarək')
    await expect(mails.locator('li').nth(0)).toContainText('Hamıya')
    await expect(mails.locator('li').nth(0)).toContainText('Göndərildi')
    await expect(mails.locator('li').nth(1)).toContainText('Birbaşa (bir nəfərə)')
    await expect(mails.locator('li').nth(1)).toContainText('Alınmadı')
    await expect(mails.locator('li').nth(2)).toContainText('Xoş gəldin məktubu')
    await expect(card).toContainText('noreply@muslims.cc')

    await card.getByTestId('drawer-compose').click()
    await expect(page.getByTestId('user-drawer')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: 'E-poçt göndər' })).toBeVisible()
    await expect(page.getByTestId('mail-targets')).toContainText('zeyneb@example.com')
    await page.getByLabel('Mövzu').fill('Salam')
    await page.getByRole('textbox', { name: 'Mətn', exact: true }).fill('Sualınızın cavabı')
    await page.getByRole('button', { name: 'Göndərməyə hazırla' }).click()
    await expect(page.getByTestId('mail-confirm')).toContainText('1 nəfərə')
    await page.getByTestId('mail-confirm-send').click()
    await expect.poll(() => state.bodies.find((b) => b.path === '/api/admin/mail/campaigns')).toBeTruthy()
    const create = state.bodies.find((b) => b.path === '/api/admin/mail/campaigns')
    expect(create.body).toMatchObject({ recipients: { mode: 'one', ids: [1] }, confirmCount: 1 })
    // Göndərən ünvanı formadan gəlmir — server həmişə noreply@muslims.cc istifadə edir
    expect(JSON.stringify(create.body)).not.toMatch(/"from"/)

    await page.getByRole('button', { name: 'Siyahıya qayıt' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'İstifadəçilər' })).toBeVisible()
  })

  test('imtina etmiş istifadəçi: kartda "Məktub yaz" yoxdur, səbəb yazılır; Escape kartı bağlayır', async ({ page }) => {
    await fakeApi(page, 'superadmin')
    await openPanel(page)
    await openTab(page, 'İstifadəçilər')
    const row = page.locator('[data-testid="admin-user"][data-email="quiet@example.com"]')
    await expect(row.getByTestId('user-pick')).toBeDisabled()
    await row.getByTestId('user-open').click()
    const card = page.getByTestId('user-drawer')
    await expect(card.getByTestId('drawer-no-mail')).toContainText('imtina edib')
    await expect(card.getByTestId('drawer-compose')).toHaveCount(0)
    await expect(card).toContainText('Bu istifadəçiyə hələ məktub göndərilməyib')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('user-drawer')).toHaveCount(0)
    await expect(row.getByTestId('user-open')).toBeFocused()
  })

  test('admin: məktub sayı, "Məktub göndərilib" süzgəci və məktub tarixçəsi görünmür', async ({ page }) => {
    await fakeApi(page, 'admin')
    await openPanel(page)
    await expect(page.getByTestId('admin-attention').locator('[data-card="mail"]')).toHaveCount(0)
    await openTab(page, 'İstifadəçilər')
    await expect(page.getByTestId('user-mailcount')).toHaveCount(0)
    await expect(page.getByTestId('filter-mailed')).toHaveCount(0)
    await page.locator('[data-testid="admin-user"][data-email="zeyneb@example.com"]').getByTestId('user-open').click()
    const card = page.getByTestId('user-drawer')
    await expect(card.getByTestId('role-select')).toBeVisible()
    await expect(card.getByTestId('user-mails')).toHaveCount(0)
    await expect(card.getByTestId('drawer-compose')).toHaveCount(0)
  })

  test('ümumi axtarış (Ctrl K): istifadəçi → kart, hədis → bölmədə vurğulanır, bölmə adı', async ({ page }, info) => {
    await fakeApi(page, 'superadmin')
    await openPanel(page)
    if (info.project.name === 'mobile') await page.locator('.admin-bottomnav').getByRole('button', { name: 'Axtar' }).click()
    else await page.keyboard.press('Control+K')
    const dlg = page.getByTestId('admin-search')
    const input = dlg.getByRole('combobox')
    await expect(input).toBeFocused()

    await input.fill('zeyn')
    const opt = dlg.getByRole('option', { name: /zeyneb@example\.com/ })
    await expect(opt).toBeVisible()
    await input.press('ArrowDown')
    await expect(dlg.getByRole('option', { selected: true })).toBeVisible()
    await opt.click()
    await expect(page.getByTestId('admin-search')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: 'İstifadəçilər' })).toBeVisible()
    await expect(page.getByTestId('user-drawer')).toHaveAttribute('data-email', 'zeyneb@example.com')
    await page.keyboard.press('Escape')

    if (info.project.name === 'mobile') await page.locator('.admin-bottomnav').getByRole('button', { name: 'Axtar' }).click()
    else await page.keyboard.press('Control+K')
    await page.getByTestId('admin-search').getByRole('combobox').fill('niyyət')
    await page.getByTestId('admin-search').getByRole('option', { name: /niyyətlərə/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Hədislər' })).toBeVisible()
    await expect(page.locator('[data-item-id="h-niyyet"]')).toBeFocused()

    if (info.project.name === 'mobile') await page.locator('.admin-bottomnav').getByRole('button', { name: 'Axtar' }).click()
    else await page.keyboard.press('Control+K')
    await page.getByTestId('admin-search').getByRole('combobox').fill('e-poçt')
    await page.getByTestId('admin-search').getByRole('combobox').press('Enter')
    await expect(page.getByRole('heading', { level: 1, name: 'E-poçt göndər' })).toBeVisible()
  })

  test('masaüstü: yan menyu yığılır (yalnız ikonlar), seçim yenidən açılanda qalır', async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'yığılan yan menyu yalnız geniş ekranda')
    await fakeApi(page, 'superadmin')
    await openPanel(page)
    const rail = page.getByTestId('admin-rail-toggle')
    await expect(rail).toHaveAttribute('aria-expanded', 'true')
    await rail.click()
    await expect(page.locator('.admin-container')).toHaveClass(/is-rail/)
    await expect(rail).toHaveAttribute('aria-expanded', 'false')
    // Mətn görünmür, amma düymənin adı qalır və işləyir
    const users = page.locator('.admin-nav-btn', { hasText: 'İstifadəçilər' })
    expect((await users.boundingBox()).width).toBeLessThan(80)
    await users.click()
    await expect(page.getByRole('heading', { level: 1, name: 'İstifadəçilər' })).toBeVisible()
    await page.reload()
    await expect(page.locator('.admin-container')).toHaveClass(/is-rail/)
    await page.getByTestId('admin-rail-toggle').click()
    await expect(page.locator('.admin-container')).not.toHaveClass(/is-rail/)
  })

  test('telefon: alt panel və menyu çekməcəsi (Escape bağlayır, dublikat düymə yoxdur)', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'alt panel yalnız telefonda')
    await fakeApi(page, 'superadmin')
    await openPanel(page)
    const bottom = page.locator('.admin-bottomnav')
    await expect(bottom).toBeVisible()
    await bottom.getByRole('button', { name: 'İstifadəçilər' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'İstifadəçilər' })).toBeVisible()
    await bottom.getByRole('button', { name: 'Menyu' }).click()
    await expect(page.locator('.admin-sidebar')).toHaveClass(/is-open/)
    await expect(bottom).toBeHidden()
    const target = page.locator('.admin-nav-btn', { hasText: 'Hədislər' })
    const box = await target.boundingBox()
    expect(box.height).toBeGreaterThanOrEqual(44)
    await page.keyboard.press('Escape')
    await expect(page.locator('.admin-sidebar')).not.toHaveClass(/is-open/)
    await expect(bottom).toBeVisible()
  })
})
