// ═══════════════════════════════════════════════════════
// Admin → Sayt statistikası → "Sayt sürəti" paneli (src/components/admin/WebVitalsPanel.jsx)
// API SAXTADIR (GET /api/admin/vitals — server/webVitals.js formasında). Yoxlanır:
// • p75 KPI-ları + reytinq nişanı (Google hədləri), "yaxşı" payı, qrup × cihaz cədvəli
// • dövr seçimi (7/28/90) → ?days=N yeni sorğu
// • ölçüm yoxdursa — boş vəziyyət, rəqəm uydurulmur
// ═══════════════════════════════════════════════════════
import { test, expect } from './fixtures.js'
import { fakeAdminSession, ADMIN_PANEL } from './adminAuth.js'
import { mockOverviewApi } from './adminOverviewData.js'

const THRESHOLDS = { LCP: [2500, 4000], INP: [200, 500], CLS: [0.1, 0.25] }
const s = (n, p75, good, ni, poor, over) => ({ n, p50: p75, p75, p95: p75, good, ni, poor, over })
function vitals(days, empty) {
  if (empty) return { from: '2026-01-01', to: '2026-01-28', days, total: { LCP: null, INP: null, CLS: null }, groups: [], thresholds: THRESHOLDS }
  return {
    from: '2026-01-01', to: '2026-01-28', days, thresholds: THRESHOLDS,
    total: { LCP: s(200, 2200, 160, 30, 10, 20000), INP: s(150, 240, 100, 40, 10, 2000), CLS: s(200, 0.3, 120, 40, 40, 1) },
    groups: [
      { grp: 'quran:d', device: 'mobile', n: 120, LCP: s(120, 3000, 80, 30, 10, 20000), INP: s(90, 150, 80, 8, 2, 2000), CLS: s(120, 0.02, 115, 5, 0, 1) },
      { grp: 'home', device: 'desktop', n: 80, LCP: s(80, null, 0, 0, 80, 20000), CLS: s(80, 0.05, 78, 2, 0, 1) },
    ],
  }
}

async function openVitals(page, { empty = false } = {}) {
  await fakeAdminSession(page, 'site', { role: 'admin' })
  await mockOverviewApi(page)
  const requests = []
  // fixtures.js-dəki susma cavabından SONRA qeyd olunur → üstünlük bunundur
  await page.route((u) => u.pathname === '/api/admin/vitals', (route) => {
    const u = new URL(route.request().url())
    requests.push(u.search)
    return route.fulfill({ json: vitals(Number(u.searchParams.get('days')) || 28, empty) })
  })
  await page.goto(ADMIN_PANEL)
  await expect(page.locator('.ado-bento')).toBeVisible()
  const toggle = page.locator('.admin-menu-toggle')
  if (await toggle.isVisible()) await toggle.click()
  await page.locator('#admin-nav .admin-nav-btn', { hasText: 'Sayt statistikası' }).click()
  const panel = page.getByTestId('web-vitals-panel')
  await panel.scrollIntoViewIfNeeded()
  await expect(panel).toBeVisible()
  return { panel, requests }
}

test.describe('admin: sayt sürəti paneli', () => {
  test('p75, reytinq, cədvəl və dövr seçimi', async ({ page }) => {
    const { panel, requests } = await openVitals(page)
    await expect(panel.getByRole('heading', { name: 'Sayt sürəti (Core Web Vitals)' })).toBeVisible()
    const kpis = panel.locator('.an-kpi')
    await expect(kpis).toHaveCount(3)
    await expect(kpis.nth(0)).toContainText(/2[.,]2 s/)
    await expect(kpis.nth(0)).toContainText('Yaxşı')
    await expect(kpis.nth(0)).toContainText('80% yaxşı')
    await expect(kpis.nth(1)).toContainText('240 ms')
    await expect(kpis.nth(1)).toContainText('Yaxşılaşdırılmalı')
    await expect(kpis.nth(2)).toContainText('Zəif')
    const rows = panel.locator('tbody tr')
    await expect(rows).toHaveCount(2)
    await expect(rows.nth(0)).toContainText('quran · detal')
    await expect(rows.nth(0)).toContainText('Mobil')
    // p75 ən yuxarı qutudan da böyükdür → "> 20,0 s" (onluq ayırıcı brauzerin az ICU məlumatından asılıdır), reytinq zəif; INP ölçümü yoxdur → "—"
    await expect(rows.nth(1)).toContainText(/> 20[.,]0 s/)
    await expect(rows.nth(1).locator('td.wv-cell--poor')).toHaveCount(1)
    await expect(rows.nth(1)).toContainText('—')
    expect(requests).toContain('?days=28')
    await panel.getByRole('button', { name: 'Son 7 gün' }).click()
    await expect(panel.getByRole('button', { name: 'Son 7 gün' })).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => requests.includes('?days=7')).toBe(true)
  })

  test('ölçüm yoxdursa — boş vəziyyət', async ({ page }) => {
    const { panel } = await openVitals(page, { empty: true })
    await expect(panel).toContainText('Bu dövr üçün hələ ölçüm yoxdur.')
    await expect(panel.locator('.an-kpi')).toHaveCount(0)
  })
})
