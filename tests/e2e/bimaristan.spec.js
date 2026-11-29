// ═══════════════════════════════════════════════════════
// /bimaristan — «Bimaristan: İslam xəstəxanaları»
//   • plan: 7 hissə düyməsi; düymə/şəkil toxunuşu izah panelini dəyişir (aria-pressed), mənbə linkləri lang ilə
//   • xəstəxana seçimi (Dəməşq ↔ Qahirə) planı, hissələri və kartı dəyişir
//   • «Suyu aç» → azaldılmış hərəkətdə statik son vəziyyət, status elan edir
//   • vəqf: addımlar (Növbəti/Əvvəlki, aria-disabled — fokus düymədə qalır); /history keçidi
//   • hərəkətə icazə → dalğa halqaları (transform) və sikkə; axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'The bimaristan: hospitals of the Islamic world'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/bimaristan') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.bm-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('bm-chip')).toHaveCount(7)
  return main
}

test('plan: düymələr paneli dəyişir, mənbə linkləri, klaviatura', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const panel = main.getByTestId('bm-panel')
  await expect(panel).toHaveAttribute('data-zone', 'portal')
  await expect(panel.locator('a[href="https://islamansiklopedisi.org.tr/nureddin-zengi-bimaristani"] bdi')).toHaveAttribute('lang', 'tr')
  const east = main.locator('[data-testid="bm-chip"][data-zone="eastIwan"]')
  await east.click()
  await expect(east).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toHaveAttribute('data-zone', 'eastIwan')
  await expect(panel).toContainText('three hours')
  await main.locator('[data-testid="bm-chip"][data-zone="wards"]').focus()
  await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-zone', 'wards')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('şəkildə toxunma hissəni seçir; xəstəxana seçimi planı dəyişir', async ({ page }) => {
  const main = await open(page)
  await main.locator('.bm-zone[data-zone="courtyard"] .bm-r--court').click({ position: { x: 8, y: 8 } })
  await expect(main.getByTestId('bm-panel')).toHaveAttribute('data-zone', 'courtyard')
  await expect(main.locator('[data-testid="bm-chip"][data-zone="courtyard"]')).toHaveAttribute('aria-pressed', 'true')

  const cairo = main.getByTestId('bm-hosp-mansuri')
  await cairo.click()
  await expect(cairo).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('bm-art')).toHaveAttribute('data-hosp', 'mansuri')
  await expect(main.getByTestId('bm-hosp-card')).toContainText('1284–1285')
  await expect(main.getByTestId('bm-panel')).toHaveAttribute('data-zone', 'passage')
  await main.locator('[data-testid="bm-chip"][data-zone="wards"]').click()
  await expect(main.getByTestId('bm-panel')).toContainText('Michael Dols')
  await expect(main.getByTestId('bm-panel').locator('a[href^="https://pmc.ncbi.nlm.nih.gov/"]')).toHaveCount(1)
})

test('suyu aç: azaldılmış hərəkətdə statik son vəziyyət, status', async ({ page }) => {
  const main = await open(page)
  const art = main.getByTestId('bm-art')
  const status = main.getByTestId('bm-status')
  await expect(art).toHaveAttribute('data-water', 'off')
  await expect(status).toHaveText('The pools are still.')
  const pool = main.locator('.bm-water').first()
  const still = await pool.evaluate(el => getComputedStyle(el).fill)
  const btn = main.getByTestId('bm-water')
  await btn.click()
  await expect(btn).toHaveAttribute('aria-pressed', 'true')
  await expect(btn).toHaveText(/Turn off the water/)
  await expect(art).toHaveAttribute('data-water', 'on')
  await expect(status).toContainText('pool in the middle of the courtyard')
  await expect(main.getByTestId('bm-reduced')).toBeVisible()
  await expect.poll(() => pool.evaluate(el => getComputedStyle(el).fill)).not.toBe(still)
  const ripple = main.locator('.bm-ripple').first()
  expect(await ripple.evaluate(el => getComputedStyle(el).animationName)).toBe('none')
  expect(await ripple.evaluate(el => getComputedStyle(el).opacity)).toBe('0')
  await main.getByTestId('bm-hosp-mansuri').click()
  await expect(status).toContainText('salsabil')
  expect(await main.locator('.bm-run').first().evaluate(el => getComputedStyle(el).opacity)).toBe('0')
  await btn.click()
  await expect(art).toHaveAttribute('data-water', 'off')
})

test('vəqf addımları və İslam tarixi keçidi', async ({ page }) => {
  const main = await open(page)
  const wf = await reach(page, 'bm-waqf')
  const panel = wf.getByTestId('bm-waqf-panel')
  await expect(panel).toHaveAttribute('data-step', 'founder')
  await expect(panel).toContainText('ransom')
  const prev = wf.getByTestId('bm-waqf-prev')
  const next = wf.getByTestId('bm-waqf-next')
  await expect(prev).toHaveAttribute('aria-disabled', 'true')
  for (let i = 0; i < 5; i++) await next.click()
  await expect(panel).toHaveAttribute('data-step', 'patient')
  await expect(panel).toContainText('Step 6 of 6')
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await prev.click()
  await expect(panel).toHaveAttribute('data-step', 'spend')
  await wf.locator('[data-testid="bm-waqf-step"][data-step="deed"]').click()
  await expect(panel).toContainText('waqf deed')
  await expect(main.getByTestId('bm-history-link')).toHaveAttribute('href', '/en/history')
  await expect(main.getByTestId('bm-sources').locator('a')).toHaveCount(10)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('dalğa halqaları transform ilə hərəkət edir; vəqf sikkəsi', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('bm-reduced')).toHaveCount(0)
    await main.getByTestId('bm-water').click()
    expect(await main.locator('.bm-ripple').first().evaluate(el => getComputedStyle(el).animationName)).toBe('bm-ripple')
    await main.getByTestId('bm-hosp-mansuri').click()
    expect(await main.locator('.bm-run--down').first().evaluate(el => getComputedStyle(el).animationName)).toBe('bm-fade, bm-run-down')
    const wf = await reach(page, 'bm-waqf')
    await wf.getByTestId('bm-waqf-next').click()
    expect(await wf.locator('.bm-wf__coin').evaluate(el => getComputedStyle(el).animationName)).toBe('bm-coin')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/bimaristan`)
      await main.getByTestId('bm-water').click()
      await main.getByTestId('bm-hosp-mansuri').click()
      await reach(page, 'bm-waqf')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('البيمارستان: مستشفيات العالم الإسلامي')
      }
      expect(await serious(page, ['.bm-page']), `${base}/bimaristan (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/bimaristan', '/en/bimaristan', '/ar/bimaristan']) {
    const main = await open(page, path)
    await main.getByTestId('bm-water').click()
    await main.getByTestId('bm-hosp-mansuri').click()
    await reach(page, 'bm-waqf')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('bm-chip').all(), ...await main.getByTestId('bm-waqf-step').all(),
      main.getByTestId('bm-hosp-nuri'), main.getByTestId('bm-hosp-mansuri'), main.getByTestId('bm-water')]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
