// ═══════════════════════════════════════════════════════
// /ulugh-beg-observatory, /silk-road, /makkah-then-now, /earthen-mosques
//   • sürgülər (tarix ↔ hündürlük, foto müqayisəsi) klaviatura ilə, süzgəc, yollar, nişanlar, divar mərhələləri
//   • axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur, düymələr ≥ 44px
// Xarici sorğu yoxdur (mənbələr yalnız linkdir, fotolar lokaldır) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

const PAGES = [
  { path: 'ulugh-beg-observatory', cls: '.ulg-page', id: 'ulg-stage' },
  { path: 'silk-road', cls: '.slk-page', id: 'slk-explore' },
  { path: 'makkah-then-now', cls: '.mtn-page', id: 'mtn-compare' },
  { path: 'earthen-mosques', cls: '.emq-page', id: 'emq-lab' },
]

async function open(page, p, base = '/en') {
  await page.goto(`${base}/${p.path}`)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator(p.cls) })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId(p.id)).toBeVisible()
  return main
}

async function serious(page, sel) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).include(sel).analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

test('Uluğbəy: tarix və hündürlük sürgüləri, gündönümü, sekstant/kvadrant', async ({ page, consoleProblems }) => {
  const main = await open(page, PAGES[0])
  const stage = main.getByTestId('ulg-stage')
  await expect(stage).toHaveAttribute('data-day', '79')
  await expect(main.getByTestId('ulg-pair')).toContainText('twice a year: 20 March and 22 September')
  await main.locator('[data-testid="ulg-preset"][data-preset="summer"]').click()
  await expect(stage).toHaveAttribute('data-day', '172')
  await expect(main.getByTestId('ulg-alt-v')).toHaveText('73° 46′')
  await expect(main.getByTestId('ulg-pair')).toContainText('almost stands still')
  await main.getByTestId('ulg-day').focus()
  await page.keyboard.press('ArrowRight')
  await expect(stage).toHaveAttribute('data-day', '173')
  const before = await main.getByTestId('ulg-ray').getAttribute('x2')
  await main.getByTestId('ulg-alt').fill('40')
  await expect(main.getByTestId('ulg-ray')).not.toHaveAttribute('x2', before)
  await expect(main.getByTestId('ulg-alt-v')).toContainText(/^(39|40)°/)
  await main.locator('[data-testid="ulg-form"][data-form="quadrant"]').click()
  await expect(main.getByTestId('ulg-arc')).toHaveAttribute('data-form', 'quadrant')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('İpək yolu: süzgəc, yol, dayanacaq, klaviatura', async ({ page, consoleProblems }) => {
  const main = await open(page, PAGES[1])
  await expect(main.getByTestId('slk-chip')).toHaveCount(15)
  await expect(main.getByTestId('slk-schem')).toHaveCount(6)
  await main.locator('[data-testid="slk-type"][data-type="caravanserai"]').click()
  await expect(main.getByTestId('slk-panel')).toHaveAttribute('data-place', 'tashrabat')
  await expect(main.getByTestId('slk-count')).toHaveText('5 places are shown on the map.')
  await main.locator('[data-testid="slk-chip"][data-place="sultanhan"]').focus()
  await page.keyboard.press('Enter')
  await expect(main.getByTestId('slk-panel').locator('a[href="/en/caravanserai"]')).toBeVisible()
  // Süzgəcdən kənar dayanacaq → süzgəc «hamısı»na qayıdır
  await main.locator('[data-testid="slk-stop"][data-place="samarkand"]').click()
  await expect(main.getByTestId('slk-explore')).toHaveAttribute('data-type', 'all')
  await expect(main.getByTestId('slk-panel')).toContainText('Ibn Battuta also stopped here')
  await main.locator('[data-testid="slk-routebtn"][data-route="south"]').click()
  await expect(main.getByTestId('slk-routecard')).toContainText('Khotan')
  await expect(main.locator('.slk-route[data-route="south"]')).toHaveClass(/is-on/)
  expectCleanConsole(consoleProblems)
})

test('Məkkə: müqayisə sürgüsü, görünüş düymələri, nişan, atribusiya', async ({ page, consoleProblems }) => {
  const main = await open(page, PAGES[2])
  const cmp = main.getByTestId('mtn-compare')
  await main.getByTestId('mtn-range').focus()
  await page.keyboard.press('ArrowRight')
  await expect(cmp).toHaveAttribute('data-pct', '51')
  await expect(main.getByTestId('mtn-range')).toHaveAttribute('aria-valuetext', /51 per cent/)
  await main.locator('[data-testid="mtn-view"][data-view="now"]').click()
  await expect(cmp).toHaveAttribute('data-pct', '0')
  await main.locator('[data-testid="mtn-mark"][data-mark="arcade"]').click()
  await expect(cmp).toHaveAttribute('data-pct', '100')
  await expect(main.getByTestId('mtn-pin')).toBeVisible()
  await expect(main.getByTestId('mtn-marktext')).toContainText('1576')
  await expect(cmp.locator('a[href*="commons.wikimedia.org"]')).toHaveCount(3)
  await expect(cmp.locator('a[href*="publicdomain/zero"]')).toHaveCount(1)
  await expect.poll(() => cmp.locator('img').evaluateAll(els => els.every(i => i.complete && i.naturalWidth > 0))).toBe(true)
  expectCleanConsole(consoleProblems)
})

test('torpaq məscidlər: divar mərhələləri, il və istilik rejimi', async ({ page, consoleProblems }) => {
  const main = await open(page, PAGES[3])
  const svg = main.getByTestId('emq-svg')
  await expect(svg).toHaveAttribute('data-plaster', '1')
  await main.locator('[data-testid="emq-step"][data-step="toron"]').click()
  await expect(svg).toHaveAttribute('data-plaster', '0')
  await expect(svg).toHaveAttribute('data-toron', 'yes')
  await main.getByTestId('emq-next').click()
  await expect(main.getByTestId('emq-panel')).toContainText('rice husks')
  await main.locator('[data-testid="emq-mode"][data-mode="year"]').click()
  await expect(main.getByTestId('emq-prev')).toBeDisabled()
  await main.locator('[data-testid="emq-step"][data-step="rain"]').click()
  await expect(svg).toHaveAttribute('data-cracks', 'yes')
  await main.locator('[data-testid="emq-mode"][data-mode="heat"]').click()
  await main.locator('[data-testid="emq-step"][data-step="night"]').click()
  await expect(svg).toHaveClass(/is-night/)
  expectCleanConsole(consoleProblems)
})

for (const theme of ['light', 'dark']) {
  for (const p of PAGES) {
    test(`a11y (${theme}) ${p.path}: ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
      test.slow()
      await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
      for (const base of ['/en', '/ar']) {
        await open(page, p, base)
        if (base === '/ar') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        expect(await serious(page, p.cls), `${base}/${p.path} (${theme})`).toEqual([])
      }
    })
  }
}

for (const p of PAGES) {
  test(`360px ${p.path}: daşma yoxdur, düymələr ≥ 44px (az, en, ar)`, async ({ page }) => {
    test.slow()
    await page.setViewportSize({ width: 360, height: 740 })
    for (const base of ['', '/en', '/ar']) {
      const main = await open(page, p, base)
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(over, `${base}/${p.path}`).toBeLessThanOrEqual(0)
      for (const b of await main.locator('.hrt-chip, .slk-stop:not(.slk-stop--way), .emq-nav .ui-btn').all()) {
        expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
      }
    }
  })
}
