// ═══════════════════════════════════════════════════════
// Admin paneli → "Sayt sağlamlığı" (src/components/admin/SiteHealthManager.jsx)
//
// • Sistem vəziyyəti: commit keçidi (github.com/<repo>/commit/<sha>), CI nişanı, uptime, baza ölçüsü, ehtiyat nüsxə nişanı
// • Brauzer xətaları: qruplar (say, səhifələr, brauzerlər), "Yenidən baş verdi"; "Həll edildi" → POST (CSRF başlığı ilə) → siyahıdan çıxır;
//   "Həll edilib" filtri; dövr seçimi sorğuya düşür
// • Sürət: cədvəl (ən çox geriləyən əvvəl, hədd qırmızı), qurulmayıbsa 2 addımlıq bələdçi
// • editor rolunda menyuda yoxdur; axe: ciddi pozuntu yoxdur
// Server yoxdur — /api/admin/health/* saxtadır (fixtures.js → mockAdminHealth). Real yoxlama: tests/unit/server-site-health.test.js
// ═══════════════════════════════════════════════════════
import AxeBuilder from '@axe-core/playwright'
import { test, expect, mockAdminHealth } from './fixtures.js'
import { fakeAdminSession, ADMIN_PANEL } from './adminAuth.js'

async function openTab(page, key, { role = 'admin', ...opts } = {}) {
  await fakeAdminSession(page, 'site', { role })
  const api = await mockAdminHealth(page, opts)
  await page.goto(ADMIN_PANEL)
  const btn = page.locator(`.admin-nav-btn[data-tab="${key}"]`)
  await btn.waitFor({ state: 'attached' })
  // Dar ekranda (< 900 px) menyu düymə ilə açılır — panel qurulandan sonra yoxlanır (viewport-a görə sabitdir)
  const toggle = page.locator('.admin-menu-toggle')
  if (await toggle.isVisible()) await toggle.click()
  await btn.click()
  return api
}

test.describe('admin — sayt sağlamlığı', () => {
  test('sistem vəziyyəti: versiya keçidi, CI, server, baza, ehtiyat nüsxə, uptime', async ({ page }) => {
    await openTab(page, 'healthStatus')
    await expect(page.getByRole('heading', { level: 1, name: 'Sistem vəziyyəti' })).toBeVisible()
    const api = page.getByTestId('hl-api-sha').getByRole('link')
    await expect(api).toHaveText(/abcdef1/)
    await expect(api).toHaveAttribute('href', 'https://github.com/owner/repo/commit/abcdef1234567890abcdef1234567890abcdef12')
    await expect(api).toHaveAttribute('rel', /noopener/)
    await expect(page.getByTestId('hl-ci-state')).toHaveText('Uğurlu')
    await expect(page.getByTestId('hl-ci-runs')).toContainText('CI/CD')
    await expect(page.getByTestId('hl-uptime')).toHaveText('1d 2h 2m')
    await expect(page.getByTestId('hl-db-total')).toContainText('MB')
    await expect(page.getByTestId('hl-backup-state')).toHaveText('Vaxtında')
    await expect(page.getByTestId('hl-uptime-state')).toHaveText('Açıq kəsinti yoxdur')
    await expect(page.getByRole('link', { name: /İşləmə vaxtı yoxlamaları/ })).toHaveAttribute('href', 'https://github.com/owner/repo/actions/workflows/uptime.yml')

    const axe = await new AxeBuilder({ page }).include('.admin-main').withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([])
  })

  test('köhnə nüsxə və yıxılmış CI — xəbərdarlıq nişanları', async ({ page }) => {
    await openTab(page, 'healthStatus', { backupState: 'bad', ciState: 'failure' })
    await expect(page.getByTestId('hl-backup-state')).toHaveText('Çox köhnədir')
    await expect(page.getByTestId('hl-backup-state')).toHaveClass(/ui-badge--bad/)
    await expect(page.getByTestId('hl-ci-state')).toHaveText('Yıxılıb')
  })

  test('status alınmayanda — xəta mesajı, saxta rəqəm yox', async ({ page }) => {
    await openTab(page, 'healthStatus', { failStatus: true })
    await expect(page.locator('.hl .admin-alert--bad')).toContainText('Məlumatı almaq alınmadı')
    await expect(page.getByTestId('hl-db-total')).toHaveCount(0)
  })

  test('xəta qrupları: say, səhifələr, brauzerlər, yenidən açılan; həll et → filtr', async ({ page }) => {
    const api = await openTab(page, 'healthErrors')
    await expect(page.getByRole('heading', { level: 1, name: 'Brauzer xətaları' })).toBeVisible()
    const items = page.getByTestId('hl-err')
    await expect(items).toHaveCount(2)
    const first = items.filter({ hasText: 'useRef' })
    await expect(first).toContainText('12 dəfə')
    await expect(first).toContainText('/quran/36')
    await expect(first).toContainText('Safari')
    await expect(first).toContainText('/assets/QuranReader-*.js')
    await expect(items.filter({ hasText: 'Failed to fetch' }).getByTestId('hl-err-reopened')).toHaveText('Yenidən baş verdi')
    await expect(items.filter({ hasText: 'Failed to fetch' })).toContainText('Həll ediləndən sonra 2 dəfə')

    // Klaviatura ilə: stack açılır
    await first.locator('summary').focus()
    await page.keyboard.press('Enter')
    await expect(first.locator('pre')).toBeVisible()

    await first.getByTestId('hl-err-toggle').click()
    await expect(items).toHaveCount(1)
    expect(api.requests).toContain('POST /api/admin/health/errors/0123456789abcdef/resolve')
    expect(api.resolved.get('0123456789abcdef')).toBe(true)

    await page.getByTestId('hl-err-status').getByRole('radio', { name: /Həll edilib/ }).click()
    await expect(items).toHaveCount(1)
    await expect(items.first()).toContainText('useRef')
    await expect(items.first().getByTestId('hl-err-toggle')).toHaveText(/Yenidən aç/)

    await page.getByTestId('hl-err-period').getByRole('radio', { name: '24 saat' }).click()
    await expect.poll(() => api.requests.some((r) => r.includes('status=resolved&period=24h'))).toBe(true)
  })

  test('sürət: ən çox geriləyən əvvəl, hədd qırmızı, trend', async ({ page }) => {
    await openTab(page, 'healthSpeed')
    await expect(page.getByRole('heading', { level: 1, name: 'Sürət' })).toBeVisible()
    const rows = page.locator('.hl-speed tbody tr')
    await expect(rows).toHaveCount(2)
    await expect(rows.first()).toContainText('/en/quran/36-yaseen')
    await expect(rows.first()).toContainText('28 xal aşağı')
    await expect(rows.first().locator('.hl-bad').first()).toBeVisible()
    await expect(rows.first().locator('.vz-trend svg')).toHaveCount(1)
    await expect(page.getByTestId('hl-speed-last')).toContainText('Son yoxlama')
    await expect(page.getByTestId('hl-speed-setup')).toHaveCount(0)
  })

  test('sürət qurulmayıb — sahibin 2 addımı', async ({ page }) => {
    await openTab(page, 'healthSpeed', { speedConfigured: false })
    const setup = page.getByTestId('hl-speed-setup')
    await expect(setup).toContainText('Sürət paneli hələ qoşulmayıb')
    await expect(setup.locator('ol > li')).toHaveCount(2)
    await expect(setup).toContainText('LH_INGEST_TOKEN')
    await expect(page.locator('.hl-speed')).toHaveCount(0)
  })

  test('editor rolunda bölmələr menyuda yoxdur', async ({ page }) => {
    await fakeAdminSession(page, 'site', { role: 'editor' })
    await mockAdminHealth(page)
    await page.goto(ADMIN_PANEL)
    await page.locator('.admin-nav-btn').first().waitFor({ state: 'attached' })
    await expect(page.locator('.admin-nav-btn[data-tab="healthStatus"]')).toHaveCount(0)
    await expect(page.locator('.admin-nav-btn[data-tab="healthErrors"]')).toHaveCount(0)
    await expect(page.locator('.admin-nav-btn[data-tab="healthSpeed"]')).toHaveCount(0)
  })

  test('telefon 360 px + ərəbcə RTL: üfüqi sürüşmə yoxdur, düymələr ≥ 44 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 })
    await page.addInitScript(() => { try { localStorage.setItem('muslim_cc_lang', 'ar') } catch { /* */ } })
    await openTab(page, 'healthErrors')
    await expect(page.getByRole('heading', { level: 1, name: 'أخطاء المتصفح' })).toBeVisible()
    await expect(page.getByTestId('hl-err')).toHaveCount(2)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    const h = await page.getByTestId('hl-err-toggle').first().evaluate((el) => el.getBoundingClientRect().height)
    expect(h).toBeGreaterThanOrEqual(44)
  })
})
