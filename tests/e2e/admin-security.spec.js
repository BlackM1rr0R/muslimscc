// ═══════════════════════════════════════════════════════
// Admin paneli → Təhlükəsizlik (server/adminSecurity.js): «Fəaliyyət jurnalı» + «Giriş təhlükəsizliyi»
// • Baş admin: jurnal (role_audit sətri də), süzgəclər → sorğu parametrləri, axtarış
// • Sessiyalar: başqa sessiyanı bağlamaq; CARİ sessiya — səhifədaxili təsdiq (window.confirm YOX), ləğv et / təsdiqlə
// • Bloklananlar: «Bloku aç» (yalnız baş admin); uğursuz girişlər — maskalı naməlum hesab, süzgəc
// • Admin: jurnal alt yazısı «Sizin və redaktorların»; «Bloku aç» düyməsi yoxdur; redaktor bölmələri görmür
// • Telefon (360 px) və ərəbcə RTL: üfüqi sürüşmə yoxdur
// Server yoxdur — /api/admin/audit, /api/admin/security/* saxtadır (fixtures.js → fakeAdminSecurityApi).
// Real icazələr / ləğv / redaktə tests/unit/server-admin-security.test.js-dədir.
// ═══════════════════════════════════════════════════════
import { test, expect, fakeAdminSecurityApi } from './fixtures.js'
import { fakeAdminSession, ADMIN_PANEL } from './adminAuth.js'

async function open(page, role, path = ADMIN_PANEL) {
  await fakeAdminSession(page, 'site', { role })
  const api = await fakeAdminSecurityApi(page, { role })
  page.on('dialog', (d) => { throw new Error(`gözlənilməz brauzer dialoqu: ${d.type()} ${d.message()}`) })
  await page.goto(path)
  await page.locator('.admin-nav-btn').first().waitFor({ state: 'attached' })
  return api
}

async function openTab(page, name) {
  const toggle = page.locator('.admin-menu-toggle')
  if (await toggle.isVisible()) await toggle.click()
  await page.locator('.admin-nav-btn', { hasText: name }).click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
}

test.describe('admin: Təhlükəsizlik', () => {
  test('baş admin: jurnal, role_audit sətri, süzgəclər və axtarış', async ({ page }) => {
    const api = await open(page, 'superadmin')
    await openTab(page, 'Fəaliyyət jurnalı')
    await expect(page.getByText('Bütün panel istifadəçilərinin dəyişiklikləri')).toBeVisible()
    const rows = page.getByTestId('audit-entry')
    await expect(rows).toHaveCount(4)
    await expect(rows.first()).toContainText('Məktub göndərişi başlatdı')
    await expect(rows.first()).toContainText('Ramazan mübarək')
    await expect(rows.first()).toContainText('owner@example.com')
    // role_audit (UNION) — «Rolu dəyişdi», hədəf e-poçtu, köhnə → yeni rol
    const role = page.locator('[data-action="users.role"]')
    await expect(role).toContainText('Rolu dəyişdi')
    await expect(role).toContainText('zeyneb@example.com')
    await expect(role).toContainText('→')

    await page.getByTestId('audit-category').selectOption('mail')
    await expect(rows).toHaveCount(1)
    expect(api.requests.some((r) => r.includes('/api/admin/audit?') && r.includes('category=mail'))).toBe(true)
    await page.getByTestId('audit-category').selectOption('')

    await page.getByTestId('audit-period').selectOption('7')
    await expect.poll(() => api.requests.some((r) => r.includes('days=7'))).toBe(true)
    await page.getByTestId('audit-period').selectOption('custom')
    await expect(page.getByLabel('Başlanğıc')).toBeVisible()
    await page.getByTestId('audit-period').selectOption('')

    const editorOpt = page.getByTestId('audit-actor').locator('option', { hasText: 'editor@example.com' })
    await page.getByTestId('audit-actor').selectOption(await editorOpt.getAttribute('value'))
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toContainText('editor@example.com')
    await page.getByTestId('audit-actor').selectOption('')

    const log = page.getByTestId('admin-audit-log')
    await log.getByRole('searchbox', { name: /Axtar: hərəkət/ }).fill('niyyət')
    await log.getByRole('button', { name: 'Axtar', exact: true }).click()
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toContainText('Məzmunu dəyişdi')
    expect(api.requests.some((r) => r.includes('q=niyy'))).toBe(true)
  })

  test('baş admin: sessiyalar — başqasını bağla, cari sessiya üçün səhifədaxili təsdiq', async ({ page }) => {
    const api = await open(page, 'superadmin')
    await openTab(page, 'Giriş təhlükəsizliyi')
    const sessions = page.getByTestId('admin-session')
    await expect(sessions).toHaveCount(3)
    await expect(page.getByText('Bütün panel hesablarının açıq sessiyaları')).toBeVisible()
    await expect(sessions.filter({ hasText: 'Firefox · Android' })).toContainText('editor@example.com')

    // Başqasının sessiyası — dərhal bağlanır
    await sessions.filter({ hasText: 'Firefox · Android' }).getByRole('button', { name: 'Çıxış etdir' }).click()
    await expect(sessions).toHaveCount(2)
    await expect(page.locator('.ui-toast')).toContainText('Sessiya bağlandı')
    expect(api.bodies.find((b) => b.path.endsWith('/sessions/revoke')).body).toEqual({ userId: 2, id: 'cccccccccccccccc' })

    // Cari sessiya — əvvəlcə səhifədaxili təsdiq; «Ləğv et» heç nə göndərmir
    const current = page.locator('[data-testid="admin-session"][data-current="1"]')
    await expect(current).toContainText('Bu cihaz')
    await current.getByRole('button', { name: 'Çıxış etdir' }).click()
    const confirm = page.getByTestId('revoke-current-confirm')
    await expect(confirm).toBeVisible()
    await expect(confirm.getByRole('button', { name: 'Bəli, çıxış et' })).toBeFocused()
    const before = api.bodies.length
    await confirm.getByRole('button', { name: 'Ləğv et' }).click()
    await expect(confirm).toHaveCount(0)
    expect(api.bodies.length).toBe(before)

    // «Digər bütün sessiyalardan çıx» — cari qalır
    await page.getByTestId('revoke-others').click()
    await expect(sessions).toHaveCount(1)
    await expect(page.locator('.ui-toast')).toContainText('Digər sessiyalar bağlandı')

    // Təsdiqlə → confirmCurrent:true göndərilir (sonra səhifə yenilənir)
    await current.getByRole('button', { name: 'Çıxış etdir' }).click()
    const reload = page.waitForEvent('load')
    await page.getByTestId('revoke-current-confirm').getByRole('button', { name: 'Bəli, çıxış et' }).click()
    await reload
    expect(api.bodies.at(-1)).toEqual({ path: '/api/admin/security/sessions/revoke', body: { userId: 1, id: 'aaaaaaaaaaaaaaaa', confirmCurrent: true } })
  })

  test('baş admin: bloku aç; uğursuz girişlər — maskalı naməlum hesab, süzgəc', async ({ page }) => {
    const api = await open(page, 'superadmin')
    await openTab(page, 'Giriş təhlükəsizliyi')
    const blocks = page.getByTestId('admin-block')
    await expect(blocks).toHaveCount(2)
    await expect(blocks.first()).toContainText('z***@e***.com')
    await blocks.filter({ hasText: 'z***@e***.com' }).getByRole('button', { name: 'Bloku aç' }).click()
    await expect(blocks).toHaveCount(1)
    await expect(page.locator('.ui-toast')).toContainText('Blok açıldı')
    expect(api.bodies.find((b) => b.path.endsWith('/unblock')).body).toEqual({ source: 'loginEmail', key: 'l:abcdefghijklmnopqrstuv' })

    const fails = page.getByTestId('failure-entry')
    await expect(fails).toHaveCount(2)
    await expect(fails.first()).toContainText('n***@e***.org')
    await expect(fails.first()).toContainText('naməlum')
    await expect(fails.first()).toContainText('Qx7Lm2Pa')
    await expect(fails.nth(1)).toContainText('İki addımlı kod')
    await page.getByTestId('failures-known').selectOption('0')
    await expect(fails).toHaveCount(1)
    expect(api.requests.some((r) => r.includes('/failures?') && r.includes('known=0'))).toBe(true)
  })

  test('admin: özü + redaktorlar, «Bloku aç» yoxdur', async ({ page }) => {
    await open(page, 'admin')
    await openTab(page, 'Fəaliyyət jurnalı')
    await expect(page.getByText('Sizin və redaktorların dəyişiklikləri')).toBeVisible()
    await expect(page.getByTestId('audit-entry')).toHaveCount(2)
    await expect(page.getByTestId('admin-audit-log')).not.toContainText('owner@example.com')
    await openTab(page, 'Giriş təhlükəsizliyi')
    await expect(page.getByTestId('admin-session')).toHaveCount(2)
    await expect(page.getByText('Sizin açıq sessiyalarınız')).toBeVisible()
    await expect(page.getByTestId('admin-block').first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Bloku aç' })).toHaveCount(0)
    await expect(page.getByText('Bloku yalnız baş admin aça bilər.')).toBeVisible()
  })

  test('redaktor: Təhlükəsizlik bölmələri menyuda yoxdur', async ({ page }) => {
    await open(page, 'editor')
    await expect(page.locator('.admin-nav-btn', { hasText: 'Fəaliyyət jurnalı' })).toHaveCount(0)
    await expect(page.locator('.admin-nav-btn', { hasText: 'Giriş təhlükəsizliyi' })).toHaveCount(0)
  })

  test('telefon 360 px + ərəbcə RTL: üfüqi sürüşmə yoxdur, düymələr ≥ 44 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 })
    await open(page, 'superadmin', '/ar' + ADMIN_PANEL)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    const toggle = page.locator('.admin-menu-toggle')
    if (await toggle.isVisible()) await toggle.click()
    await page.locator('.admin-nav-btn', { hasText: 'أمان تسجيل الدخول' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'أمان تسجيل الدخول' })).toBeVisible()
    await expect(page.getByTestId('admin-session').first()).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    const h = await page.getByTestId('admin-session').first().getByRole('button').first().evaluate((el) => el.getBoundingClientRect().height)
    expect(h).toBeGreaterThanOrEqual(44)
  })
})
