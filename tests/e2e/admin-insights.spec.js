// ═══════════════════════════════════════════════════════
// Admin → Sayt statistikası: "Səhifələrin istifadəsi" (PageUsagePanel) və "Axtarışda tapılmayanlar" (SearchMissesPanel)
// API SAXTADIR (server/analytics.js → pagesUsage, server/searchMisses.js formasında). Yoxlanır:
// • sıfır baxışlı marşrut "Heç açılmayan"da görünür, sayğaclar cədvəllə eynidir, az məlumatda xəbərdarlıq
// • tapılmayan söz yalnız mətn kimi göstərilir (HTML işləmir), dil süzgəci yeni sorğu göndərir
// + niyyət ilə əvvəlcədən yükləmə (utils/linkPrefetch): üstündə dayananda chunk gəlir, sadəcə keçəndə və qənaət rejimində yox
// ═══════════════════════════════════════════════════════
import { test, expect } from './fixtures.js'
import { fakeAdminSession, ADMIN_PANEL } from './adminAuth.js'
import { mockOverviewApi } from './adminOverviewData.js'

const usage = (total = 90) => ({
  from: '2026-09-22', to: '2026-12-20', days: 90, dataFrom: '2026-09-01', entriesFrom: '2026-12-01',
  counted: { total, recent: Math.min(28, total), prev: Math.max(0, Math.min(28, total - 28)) },
  items: [
    { key: '/', views: 9000, visitors: 8000, recent: 3000, prev: 2800, last: '2026-12-20', entries: 900, entryBase: 1200 },
    { key: '/quran', views: 5000, visitors: 4000, recent: 1600, prev: 1500, last: '2026-12-20', entries: 100, entryBase: 1000 },
    { key: '/quran/*', views: 4000, visitors: 3000, recent: 1200, prev: 1300, last: '2026-12-20', entries: 300, entryBase: 1000 },
    { key: '/zakat', views: 200, visitors: 180, recent: 20, prev: 120, last: '2026-12-18', entries: 5, entryBase: 10 },
    { key: '/inheritance', views: 3, visitors: 3, recent: 1, prev: 1, last: '2026-12-01', entries: 0, entryBase: 1 },
  ],
})
const misses = (lang) => ({
  from: '2026-11-24', to: '2026-12-21', days: 28, lang, minShow: 5, hidden: 7,
  languages: [{ lang: 'az', queries: 2, count: 21 }, { lang: 'ur', queries: 1, count: 6 }],
  items: [
    { q: 'istixare namazi', lang: 'az', count: 14, days: 6, last: '2026-12-20' },
    { q: '<img src=x onerror=window.__x=1>', lang: 'az', count: 7, days: 2, last: '2026-12-19' },
    { q: 'قربانی کا طریقہ', lang: 'ur', count: 6, days: 3, last: '2026-12-15' },
  ].filter((r) => !lang || r.lang === lang),
})

async function openStats(page, { total } = {}) {
  await fakeAdminSession(page, 'site', { role: 'admin' })
  await mockOverviewApi(page)
  const requests = []
  await page.route((u) => u.pathname === '/api/admin/analytics/pages', (r) => r.fulfill({ json: usage(total) }))
  await page.route((u) => u.pathname === '/api/admin/search-misses', (r) => {
    const u = new URL(r.request().url())
    requests.push(u.search)
    return r.fulfill({ json: misses(u.searchParams.get('lang') || '') })
  })
  await page.goto(ADMIN_PANEL)
  await expect(page.locator('.ado-bento')).toBeVisible()
  const toggle = page.locator('.admin-menu-toggle')
  if (await toggle.isVisible()) await toggle.click()
  await page.locator('#admin-nav .admin-nav-btn', { hasText: 'Sayt statistikası' }).click()
  return { usagePanel: page.getByTestId('page-usage-panel'), missPanel: page.getByTestId('search-misses-panel'), requests }
}

test.describe('admin: səhifələrin istifadəsi və tapılmayan axtarışlar', () => {
  test('az baxılan, heç açılmayan, azalan siyahılar', async ({ page }) => {
    const { usagePanel: p } = await openStats(page)
    await expect(p.getByRole('heading', { name: 'Səhifələrin istifadəsi' })).toBeVisible()
    const rows = p.locator('tbody tr')
    // Az baxılan: ən azı yuxarıda; yeni səhifə və sıfır baxışlı burada yoxdur
    await expect(rows).toHaveCount(4)
    await expect(rows.first()).toHaveAttribute('data-key', 'inheritance')
    // Detal baxışları bölməyə qatılır: 5000 + 4000; giriş payı 400 / 2000
    const quran = p.locator('tr[data-key="quran"]')
    await expect(quran).toContainText(/9[.,\s]?000/)
    await expect(quran).toContainText(/20\s?%/)
    await p.locator('[data-view="falling"]').click()
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toHaveAttribute('data-key', 'zakat')
    await expect(rows.first()).toContainText(/83\s?%/)
    const never = p.locator('[data-view="never"]')
    await never.click()
    await expect(never).toHaveAttribute('aria-pressed', 'true')
    await expect(rows).toHaveCount(25)
    await p.locator('.pu-all').click()
    await expect.poll(() => rows.count()).toBeGreaterThan(25)
    expect(await rows.count()).toBe(Number(await never.locator('.pu-n').innerText()))
    await expect(p.locator('tr[data-key="qibla"]')).toHaveCount(1)
    await expect(p.locator('tr[data-key="admin"]')).toHaveCount(0)
    await expect(p.locator('.admin-alert')).toHaveCount(0)
  })

  test('məlumat azdırsa — xəbərdarlıq', async ({ page }) => {
    const { usagePanel: p } = await openStats(page, { total: 9 })
    await expect(p.locator('.admin-alert--warn')).toContainText('cəmi 9 günlük')
  })

  test('tapılmayan sözlər: mətn kimi göstərilir, dil süzgəci', async ({ page }) => {
    const { missPanel: p, requests } = await openStats(page)
    await expect(p.locator('tbody tr')).toHaveCount(3)
    await expect(p.locator('tbody tr').nth(0)).toContainText('istixare namazi')
    await expect(p.locator('tbody tr').nth(1)).toContainText('<img src=x')
    await expect(p.locator('tbody img')).toHaveCount(0)
    expect(await page.evaluate(() => window.__x)).toBeUndefined()
    await expect(p.locator('.sm-note')).toContainText('7')
    await p.getByLabel('Dil').selectOption('ur')
    await expect(p.locator('tbody tr')).toHaveCount(1)
    expect(requests.at(-1)).toBe('?days=28&lang=ur')
  })
})

test.describe('niyyət ilə əvvəlcədən yükləmə', () => {
  const zakatChunk = (seen) => seen.some((u) => /\/assets\/ZakatPage-[^/]+\.js/.test(u))
  async function openPage(page, { saveData = false } = {}) {
    const seen = []
    page.on('request', (r) => seen.push(r.url()))
    await page.addInitScript((save) => {
      // Nəticə test maşınının nüvə / yaddaş sayından asılı olmasın (utils/liteDevice)
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 })
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 })
      Object.defineProperty(navigator, 'connection', { get: () => ({ saveData: save, effectiveType: '4g' }) })
    }, saveData)
    await page.goto('/')
    const link = page.locator('footer a[href="/zakat"]').first()
    await link.scrollIntoViewIfNeeded()
    await expect(link).toBeVisible()
    return { link, seen }
  }

  test('link üstündə dayananda chunk gəlir, keçid işləyir', async ({ page, isMobile }) => {
    test.skip(Boolean(isMobile), 'siçan niyyəti yalnız masaüstündə')
    const { link, seen } = await openPage(page)
    expect(zakatChunk(seen)).toBe(false)
    // Tənbəl bölmələr yüklənəndə footer sürüşə bilər və link siçanın altından çıxar — siçan yenidən gətirilir
    await expect(async () => {
      await page.mouse.move(0, 0)
      await link.hover()
      await expect.poll(() => zakatChunk(seen), { timeout: 1000 }).toBe(true)
    }).toPass({ timeout: 15_000 })
    await expect(page).toHaveURL(/\/$/)
    await link.click()
    await expect(page).toHaveURL(/\/zakat$/)
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('trafikə qənaət rejimində heç nə yüklənmir', async ({ page, isMobile }) => {
    test.skip(Boolean(isMobile), 'siçan niyyəti yalnız masaüstündə')
    const { link, seen } = await openPage(page, { saveData: true })
    await link.hover()
    await page.waitForTimeout(600)
    expect(zakatChunk(seen)).toBe(false)
  })
})
