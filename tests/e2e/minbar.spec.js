// ═══════════════════════════════════════════════════════
// /minbar — «Minbər»
//   • pillə-pillə çıxış: «yuxarı/aşağı» (aria-disabled — fokus düymədə qalır), hissə düymələri nişançını
//     aparır, şəkildə toxunma hissəni seçir; üç forma; status elan edir
//   • kündəkari: hissələrə ayır / yığ, rütubət müqayisəsi (azaldılmış hərəkətdə ani)
//   • hədis istinadı saytın hədis kitabxanasına gedir (bölmə/nömrə), tarix və mənbələr
//   • hərəkətə icazə → nişançıda transform keçidi; axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'The minbar'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/minbar') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.mb-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('mb-form')).toHaveCount(3)
  return main
}

test('çıxış: pillələr, hissələr, formalar, klaviatura', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const art = main.getByTestId('mb-art')
  const panel = main.getByTestId('mb-panel')
  const status = main.getByTestId('mb-status')
  const up = main.getByTestId('mb-up')
  const down = main.getByTestId('mb-down')
  await expect(art).toHaveAttribute('data-k', '0')
  await expect(panel).toHaveAttribute('data-part', 'door')
  await expect(status).toHaveText(/^In front of the minbar — Door and crown$/)
  await expect(down).toHaveAttribute('aria-disabled', 'true')
  await up.focus()
  for (let i = 0; i < 3; i++) await page.keyboard.press('Enter')
  await expect(art).toHaveAttribute('data-k', '3')
  await expect(panel).toHaveAttribute('data-part', 'rail')
  await expect(status).toContainText('Step 3 of 9')
  for (let i = 0; i < 8; i++) await page.keyboard.press('Enter')
  await expect(art).toHaveAttribute('data-k', '9')
  await expect(up).toHaveAttribute('aria-disabled', 'true')
  await expect(up).toBeFocused()
  await expect(panel).toHaveAttribute('data-part', 'kiosk')
  await down.click()
  await expect(panel).toHaveAttribute('data-part', 'passage')
  // hissə düyməsi nişançını həmin pilləyə aparır
  await main.locator('[data-testid="mb-chip"][data-part="panel"]').click()
  await expect(art).toHaveAttribute('data-k', '5')
  await expect(main.locator('[data-testid="mb-chip"][data-part="panel"]')).toHaveAttribute('aria-pressed', 'true')
  // şəkildə toxunma
  await main.locator('.mb-part[data-part="door"] .mb-curtain').click()
  await expect(art).toHaveAttribute('data-k', '0')
  // Peyğəmbərin ﷺ minbəri: iki pillə + oturacaq
  await main.locator('[data-testid="mb-form"][data-form="nabawi"]').click()
  await expect(art).toHaveAttribute('data-form', 'nabawi')
  await expect(main.getByTestId('mb-chip')).toHaveCount(4)
  await expect(main.getByTestId('mb-formcard')).toContainText('tamarisk')
  for (let i = 0; i < 3; i++) await up.click()
  await expect(panel).toHaveAttribute('data-part', 'seat')
  await expect(up).toHaveAttribute('aria-disabled', 'true')
  await main.locator('[data-testid="mb-form"][data-form="kutubiyya"]').click()
  await expect(art).toHaveAttribute('data-k', '0')
  await expect(main.getByTestId('mb-formcard')).toContainText('Córdoba')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('hədis istinadı, kündəkari, tarix, mənbələr', async ({ page }) => {
  const main = await open(page)
  const links = main.getByTestId('mb-hadith-link')
  await expect(links).toHaveCount(4)
  await expect(links.nth(0)).toHaveAttribute('href', '/en/hadith-library#bukhari/11/917')

  const k = await reach(page, 'mb-kundekari')
  const st = k.getByTestId('mb-k-status')
  await expect(k).toHaveAttribute('data-open', 'off')
  await expect(st).toHaveText('Dry air: both panels are flat.')
  const piece = k.locator('.mb-k__piece').first()
  expect(await piece.evaluate(el => getComputedStyle(el).transform)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
  await k.getByTestId('mb-k-open').click()
  await expect(k).toHaveAttribute('data-open', 'on')
  await expect(k.getByTestId('mb-k-open')).toHaveAttribute('aria-pressed', 'true')
  await expect(st).toContainText('neither nails nor glue')
  await expect.poll(() => piece.evaluate(el => getComputedStyle(el).transform)).not.toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/)
  await k.getByTestId('mb-k-open').click()
  await k.getByTestId('mb-k-humid').click()
  await expect(k).toHaveAttribute('data-humid', 'on')
  await expect(st).toContainText('warped')
  expect(await k.locator('.mb-k__board--warp').evaluate(el => getComputedStyle(el).opacity)).toBe('1')
  await expect(k.getByTestId('mb-k-types').locator('li')).toHaveCount(3)

  const hist = await reach(page, 'mb-history')
  await expect(hist.getByTestId('mb-hist')).toHaveCount(13)
  await expect(hist.locator('[data-id="lajin"]')).toContainText('1296')
  await expect(main.getByTestId('mb-sources').locator('a')).toHaveCount(6)
  await expect(main.getByTestId('mb-sources').locator('a[href="https://islamansiklopedisi.org.tr/kundekari"] bdi')).toHaveAttribute('lang', 'tr')
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('nişançı və parçalar transform keçidi ilə hərəkət edir', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('mb-reduced')).toHaveCount(0)
    expect(await main.getByTestId('mb-marker').evaluate(el => getComputedStyle(el).transitionProperty)).toContain('transform')
    const k = await reach(page, 'mb-kundekari')
    expect(await k.locator('.mb-k__piece').first().evaluate(el => getComputedStyle(el).transitionDuration)).not.toBe('0s')
  })
})

test('azaldılmış hərəkət: qeyd görünür, keçid yoxdur', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('mb-reduced')).toBeVisible()
  expect(await main.getByTestId('mb-marker').evaluate(el => getComputedStyle(el).transitionDuration)).toBe('0s')
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/minbar`)
      await main.getByTestId('mb-up').click()
      const k = await reach(page, 'mb-kundekari')
      await k.getByTestId('mb-k-humid').click()
      await reach(page, 'mb-history')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('المنبر')
      }
      expect(await serious(page, ['.mb-page']), `${base}/minbar (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/minbar', '/en/minbar', '/ar/minbar']) {
    const main = await open(page, path)
    await main.locator('[data-testid="mb-form"][data-form="kutubiyya"]').click()
    const k = await reach(page, 'mb-kundekari')
    await k.getByTestId('mb-k-open').click()
    await reach(page, 'mb-history')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('mb-form').all(), ...await main.getByTestId('mb-chip').all(),
      main.getByTestId('mb-up'), main.getByTestId('mb-down'), ...await main.getByTestId('mb-hadith-link').all()]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
