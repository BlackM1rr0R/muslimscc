// ═══════════════════════════════════════════════════════
// /caravanserai — «Karvansara»
//   • yol: «Yola çıx/Növbəti/Yenidən başla», «Əvvəlki» (aria-disabled — fokus düymədə qalır), gün sayğacı,
//     km (düz xətt), dayanacaq düymələri və xəritədəki nöqtə; fənər yalnız transform ilə yerini dəyişir
//   • plan: hissə düymələri/şəkil toxunuşu paneli dəyişir; Selcuqlu ↔ Səfəvi sxemi
//   • azaldılmış hərəkətdə keçid yoxdur; icazə olanda transform keçidi və parıltı (opacity/transform)
//   • axe (açıq + tünd, en + ar RTL); 360px-də üfüqi daşma yoxdur, düymələr ≥ 44px
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'The caravanserai: a night’s shelter on the road'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/caravanserai') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.cv-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('cv-stop')).toHaveCount(5)
  return main
}

test('yol: addım-addım, gün sayğacı, km, Əvvəlki/Yenidən başla', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const route = main.getByTestId('cv-route')
  const card = main.getByTestId('cv-stop-card')
  const next = main.getByTestId('cv-next')
  const prev = main.getByTestId('cv-prev')
  await expect(route).toHaveAttribute('data-step', 'konya')
  await expect(main.getByTestId('cv-day')).toHaveText('Departure')
  await expect(main.getByTestId('cv-km')).toHaveText('0 km from Konya')
  await expect(prev).toHaveAttribute('aria-disabled', 'true')
  await expect(next).toHaveText(/Set out/)
  const lantern = main.getByTestId('cv-lantern')
  const t0 = await lantern.evaluate(el => getComputedStyle(el).transform)

  await next.click()
  await expect(card).toHaveAttribute('data-stop', 'zazadin')
  await expect(main.getByTestId('cv-day')).toHaveText('Day 1')
  await expect(main.getByTestId('cv-km')).toContainText('22 km from Konya')
  await expect(card).toContainText('Sadeddin Köpek')
  await expect(card.locator('a[href="https://islamansiklopedisi.org.tr/kervansaray"] bdi')).toHaveAttribute('lang', 'tr')
  await expect(prev).toHaveAttribute('aria-disabled', 'false')
  await expect.poll(() => lantern.evaluate(el => getComputedStyle(el).transform)).not.toBe(t0)

  await next.click()
  await expect(card).toHaveAttribute('data-stop', 'obruk')
  await expect(card).toContainText('Not known for certain')
  await next.click()
  await expect(card).toHaveAttribute('data-stop', 'sultanhan')
  await expect(main.getByTestId('cv-day')).toHaveText('Day 3')
  await expect(card).toContainText('1229')
  await next.click()
  await expect(card).toHaveAttribute('data-stop', 'aksaray')
  await expect(main.getByTestId('cv-day')).toHaveText('Day 4')
  await expect(next).toHaveText(/Start again/)
  await prev.click()
  await expect(card).toHaveAttribute('data-stop', 'sultanhan')
  await next.click()
  await next.click()
  await expect(card).toHaveAttribute('data-stop', 'konya')

  // dayanacaq düyməsi və xəritədəki nöqtə; klaviatura
  await main.locator('[data-testid="cv-stop"][data-stop="obruk"]').click()
  await expect(main.locator('[data-testid="cv-stop"][data-stop="obruk"]')).toHaveAttribute('aria-pressed', 'true')
  await main.locator('.cv-stop[data-stop="sultanhan"] .cv-stop__dot').click()
  await expect(card).toHaveAttribute('data-stop', 'sultanhan')
  await main.locator('[data-testid="cv-stop"][data-stop="zazadin"]').focus()
  await page.keyboard.press('Enter')
  await expect(card).toHaveAttribute('data-stop', 'zazadin')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('azaldılmış hərəkət: fənər keçidsiz, qeyd görünür', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('cv-reduced')).toBeVisible()
  const lantern = main.getByTestId('cv-lantern')
  expect(await lantern.evaluate(el => getComputedStyle(el).transitionDuration)).toBe('0s')
  expect(await main.locator('.cv-lantern__glow').evaluate(el => getComputedStyle(el).animationName)).toBe('none')
})

test('plan: hissələr, şəkildə toxunma, Selcuqlu ↔ Səfəvi', async ({ page }) => {
  const main = await open(page)
  const plan = await reach(page, 'cv-plan')
  const panel = plan.getByTestId('cv-plan-panel')
  await expect(plan).toHaveAttribute('data-variant', 'seljuk')
  await expect(panel).toHaveAttribute('data-part', 'gate')
  await expect(panel).toContainText('13 m')
  await plan.locator('[data-testid="cv-part"][data-part="mosque"]').click()
  await expect(panel).toHaveAttribute('data-part', 'mosque')
  await expect(panel).toContainText('kiosk mosque')
  // Mərkəzdə otaq xətləri var — küncə yaxın nöqtəyə toxun (eyni hissədir)
  await plan.locator('.cv-part[data-part="bath"] .cv-bath').click({ position: { x: 6, y: 6 } })
  await expect(panel).toHaveAttribute('data-part', 'bath')
  await expect(plan.locator('[data-testid="cv-part"][data-part="bath"]')).toHaveAttribute('aria-pressed', 'true')

  await plan.locator('[data-testid="cv-variant"][data-variant="safavid"]').click()
  await expect(plan).toHaveAttribute('data-variant', 'safavid')
  await expect(plan.locator('[data-testid="cv-variant"][data-variant="safavid"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toHaveAttribute('data-part', 'portal')
  await plan.locator('[data-testid="cv-part"][data-part="iwan"]').click()
  await expect(panel).toContainText('four-iwan')
  await expect(plan.getByTestId('cv-part')).toHaveCount(6)

  await expect(main.getByTestId('cv-waqf').locator('li')).toHaveCount(8)
  await expect(main.getByTestId('cv-sources').locator('a')).toHaveCount(9)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('fənər transform keçidi ilə gedir, parıltı opacity/transform ilə', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('cv-reduced')).toHaveCount(0)
    const lantern = main.getByTestId('cv-lantern')
    expect(await lantern.evaluate(el => getComputedStyle(el).transitionProperty)).toBe('transform')
    expect(await main.locator('.cv-lantern__glow').evaluate(el => getComputedStyle(el).animationName)).toBe('cv-glow')
    await main.getByTestId('cv-next').click()
    await expect(main.getByTestId('cv-stop-card')).toHaveAttribute('data-stop', 'zazadin')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/caravanserai`)
      await main.getByTestId('cv-next').click()
      await reach(page, 'cv-plan')
      await main.locator('[data-testid="cv-variant"][data-variant="safavid"]').click()
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('الخان: مأوى ليلة على الطريق')
      }
      expect(await serious(page, ['.cv-page']), `${base}/caravanserai (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/caravanserai', '/en/caravanserai', '/ar/caravanserai']) {
    const main = await open(page, path)
    await main.getByTestId('cv-next').click()
    await reach(page, 'cv-plan')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('cv-stop').all(), ...await main.getByTestId('cv-part').all(), ...await main.getByTestId('cv-variant').all(), main.getByTestId('cv-next'), main.getByTestId('cv-prev')]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
