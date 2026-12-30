// 2026-12-23: ana səhifə «Tarixdə bu gün» (hicri təqvim) + /hijri-converter#on-this-day siyahısı;
// /quran-places — Quranda adı keçən yerlər xəritədə, ayələr (ərəbcə + tərcümə), mübahisəli yerlər, RTL.
// Saat Asia/Baku zonasında sabitlənir (TEAM.md: tarixə bağlı testlər).
import { test, expect, settle, reach, expectCleanConsole, showAllHomeSections } from './fixtures.js'

test.describe('Tarixdə bu gün', () => {
  test.beforeEach(({ page }) => showAllHomeSections(page))
  test('24 Rəcəb 1448 (2 yanvar 2027): ən-Nəvəvinin vəfatı bu gün; «Bütün tarixlər» siyahıda işarələnir', async ({ page, consoleProblems }) => {
    await page.clock.setFixedTime(new Date('2027-01-02T10:00:00+04:00'))
    await page.goto('/en/')
    await settle(page)
    const sec = await reach(page, 'home-on-this-day')
    const card = sec.getByTestId('otd-card')
    await expect(card).toBeVisible({ timeout: 15_000 })
    await expect(card).toHaveAttribute('data-state', 'today')
    await expect(card).toContainText('Today: 24 Rajab 1448 AH')
    const item = card.locator('[data-event="nawawi-died"]')
    await expect(item).toContainText('an-Nawawi passed away')
    await expect(item).toContainText('676 AH (1277)')
    await expect(item.getByRole('link')).toHaveAttribute('href', '/en/scholars/an-nawawi')
    await card.getByTestId('otd-all').click()
    await expect(page).toHaveURL(/\/en\/hijri-converter#on-this-day$/)
    const full = page.getByTestId('otd-full')
    await expect(full).toBeVisible({ timeout: 15_000 })
    await expect(full.getByTestId('otd-day-7-24')).toHaveClass(/is-today/)
    await expect(full.getByTestId('otd-day-7-24')).toContainText('Today')
    // an-Nəsai — mənbədəki kimi «according to Ibn Yunus»
    await expect(full.locator('[data-event="nasai-died"]')).toContainText('according to Ibn Yunus')
    expectCleanConsole(consoleProblems)
  })

  test('hadisə olmayan gün: ən yaxın hadisə «In 10 days»', async ({ page }) => {
    // 23 dekabr 2026 = 14 Rəcəb 1448 — növbəti: 24 Rəcəb (ən-Nəvəvi)
    await page.clock.setFixedTime(new Date('2026-12-23T10:00:00+04:00'))
    await page.goto('/en/')
    await settle(page)
    const sec = await reach(page, 'home-on-this-day')
    const card = sec.getByTestId('otd-card')
    await expect(card).toHaveAttribute('data-state', 'next', { timeout: 15_000 })
    await expect(card.getByTestId('otd-next')).toContainText('In 10 days — 24 Rajab')
    await expect(card.locator('[data-event="nawawi-died"]')).toBeVisible()
  })

  test('ərəbcə RTL, 360 px — kart üfüqi sürüşmür', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.clock.setFixedTime(new Date('2027-01-02T10:00:00+04:00'))
    await page.goto('/ar/')
    await settle(page)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    const sec = await reach(page, 'home-on-this-day')
    await expect(sec.getByTestId('otd-card')).toContainText('وفاة النووي', { timeout: 15_000 })
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over).toBeLessThanOrEqual(1)
  })
})

test.describe('Quranda adı keçən yerlər', () => {
  test('Məkkə susmaya görə; yer seçimi, ayə + tərcümə + oxuyucu keçidi; mübahisəli yer nöqtəsiz', async ({ page, consoleProblems }) => {
    await page.goto('/en/quran-places')
    await settle(page)
    await expect(page.getByRole('heading', { level: 1, name: 'Places named in the Quran' })).toBeVisible()
    const panel = page.getByTestId('qp-panel')
    await expect(panel).toHaveAttribute('data-place', 'makkah')
    await expect(panel.locator('[data-ref="3:96"] mark')).toHaveCount(1)
    // Bədr: bir ayə, tərcümə yüklənir, keçid oxuyucuya
    await page.getByTestId('qpm-pin-badr').click()
    await expect(page.getByTestId('qpm-pin-badr')).toHaveAttribute('aria-pressed', 'true')
    await expect(panel).toHaveAttribute('data-place', 'badr')
    await expect(page.getByTestId('qp-status')).toHaveText('Badr — 1 ayah')
    const ayah = panel.getByTestId('qp-ayah')
    await expect(ayah).toHaveCount(1)
    await expect(ayah.locator('.kh-ayah__tr')).toContainText('Badr', { timeout: 15_000 })
    await expect(ayah.getByRole('link')).toHaveAttribute('href', /^\/en\/quran\/3[-/].*\?a=123$/)
    await expect(page).toHaveURL(/#badr$/)
    // İrəm — xəritədə nöqtə yoxdur, siyahıdan seçilir, «Location disputed»
    await expect(page.getByTestId('qpm-pin-iram')).toHaveCount(0)
    await page.getByTestId('qp-chip-iram').click()
    await expect(panel).toHaveAttribute('data-place', 'iram')
    await expect(panel.getByTestId('qp-disputed')).toHaveText('Location disputed')
    expectCleanConsole(consoleProblems)
  })

  test('#tur ünvanla açılır; ərəbcə RTL, tərcüməsiz; /quran və /architecture keçidi', async ({ page }) => {
    await page.goto('/ar/quran-places#tur')
    await settle(page)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    const panel = page.getByTestId('qp-panel')
    await expect(panel).toHaveAttribute('data-place', 'tur')
    await expect(panel.getByTestId('qp-ayah')).toHaveCount(12)
    await expect(panel.locator('.kh-ayah__tr')).toHaveCount(0)
    await page.goto('/en/architecture')
    await settle(page)
    await expect(page.locator('a[href="/en/quran-places"]').first()).toBeAttached()
  })
})
