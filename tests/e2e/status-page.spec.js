// ═══════════════════════════════════════════════════════
// /status — saytın vəziyyəti (server/siteHealth.js GET /api/status; burada saxta cavab)
//   • xidmətlər (sayt / API / baza), 30 günlük zolaq, təxmini işləmə faizi, kəsintilər
//   • monitor qurulmayıbsa — "tarixçə yoxdur" qeydi; API cavab vermirsə — "API: işləmir"
//   • noindex, axe, 360px daşma yoxdur, /ar RTL
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

async function serious(page) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const { violations } = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')}`))
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)

const iso = (msAgo) => new Date(Date.now() - msAgo).toISOString()
function mockStatus(page, body) {
  return page.route((u) => u.pathname === '/api/status', (route) => route.fulfill({ json: body }))
}

test('/status: xidmətlər işləyir, kəsinti zolağı + siyahı, noindex', async ({ page, consoleProblems }) => {
  await mockStatus(page, {
    now: new Date().toISOString(),
    services: { web: 'ok', api: 'ok', db: 'ok' },
    monitor: { state: 'ok', days: 30, everyMin: 10, uptimePct: 99.95, incidents: [{ start: iso(3 * 86400000), end: iso(3 * 86400000 - 1200000) }] },
  })
  await page.goto('/en/status')
  await settle(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Site status')
  await expect(page.getByTestId('st-overall')).toContainText('All systems working')
  for (const id of ['web', 'api', 'db']) await expect(page.getByTestId(`st-svc-${id}`)).toContainText('Working')
  await expect(page.getByTestId('st-uptime')).toHaveText('Approximate uptime: 99.95%')
  await expect(page.getByTestId('st-bars')).toHaveAttribute('aria-label', '1 day with an outage in the last 30 days')
  await expect(page.locator('.st-bar')).toHaveCount(30)
  await expect(page.getByTestId('st-incidents').locator('li')).toHaveCount(1)
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  expect(await serious(page)).toEqual([])
  expect(await noOverflow(page)).toBe(true)
  expectCleanConsole(consoleProblems)
})

test('/status: monitor qurulmayıb → tarixçə yoxdur; baza işləmir → ümumi xəbərdarlıq; /ar RTL', async ({ page, consoleProblems }) => {
  await mockStatus(page, {
    now: new Date().toISOString(),
    services: { web: 'ok', api: 'ok', db: 'down' },
    monitor: { state: 'unknown', reason: 'not_configured', days: 30, everyMin: 10, incidents: [], uptimePct: null },
  })
  await page.goto('/ar/status')
  await settle(page)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.getByTestId('st-no-history')).toBeVisible()
  await expect(page.getByTestId('st-bars')).toHaveCount(0)
  await expect(page.getByTestId('st-svc-db').locator('.ui-badge--bad')).toBeVisible()
  await expect(page.getByTestId('st-svc-web').locator('.ui-badge--ok')).toBeVisible()
  expect(await noOverflow(page)).toBe(true)
  expectCleanConsole(consoleProblems)
})
