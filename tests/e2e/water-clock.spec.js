// ═══════════════════════════════════════════════════════
// /water-clock — əl-Cəzərinin qala saatı: kran, növbəti saat, klapan, doldurma; fil saatına keçid; axe, 360px
// Xarici sorğu yoxdur — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).include(include).analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}
const noOverflow = async (page, path) => {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(over, path).toBeLessThanOrEqual(0)
}

async function open(page, path = '/en/water-clock') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.wck-page') })
  await expect(main.getByTestId('wck-lab')).toBeVisible()
  return main
}

test('azaldılmış hərəkət: su bir saatlıq addımla axır, 12 saatdan sonra boşalır, doldurulur', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('The water clock: al-Jazari’s castle clock')
  const lab = main.getByTestId('wck-lab'), status = main.getByTestId('wck-status')
  await expect(status).toHaveText('The tank is full and the tap is closed. Open the water.')
  await expect(main.getByTestId('wck-reduced')).toBeVisible()
  await main.getByTestId('wck-tap').click()
  await expect(lab).toHaveAttribute('data-hour', '1')
  await expect(status).toContainText('Hour 1:')
  await expect(main.locator('[data-testid="wck-door"][data-open="yes"]')).toHaveCount(1)
  await expect(main.getByTestId('wck-log').locator('li').first()).toHaveText('Hour 1: 60 min')
  const next = main.getByTestId('wck-next')
  await next.focus()
  for (let h = 2; h <= 12; h++) {
    await page.keyboard.press('Enter')
    await expect(lab).toHaveAttribute('data-hour', String(h))
  }
  await expect(status).toContainText('Twelve hours have passed')
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await main.getByTestId('wck-refill').click()
  await expect(lab).toHaveAttribute('data-hour', '0')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('klapansız saatlar uzanır; qısa gün — 50 dəqiqəlik saat', async ({ page }) => {
  const main = await open(page)
  await main.locator('[data-testid="wck-day"][data-day="short"]').click()
  await main.getByTestId('wck-next').click()
  await expect(main.getByTestId('wck-log').locator('li').first()).toHaveText('Hour 1: 50 min')
  await main.getByTestId('wck-refill').click()
  await main.locator('[data-testid="wck-day"][data-day="equal"]').click()
  await main.getByTestId('wck-valve').click()
  await expect(main.getByTestId('wck-valvetext')).toContainText('every hour is longer')
  await main.getByTestId('wck-next').click()
  await main.getByTestId('wck-next').click()
  const li = main.getByTestId('wck-log').locator('li')
  await expect(li.nth(0)).toHaveText('Hour 1: 31 min')
  await expect(li.nth(1)).toHaveText('Hour 2: 32 min')
})

test('fil saatına keçid və mənbələr', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('wck-elephant')).toHaveAttribute('href', '/en/history')
  await expect(main.getByTestId('wck-parts').locator('> li')).toHaveCount(8)
  await expect(main.getByTestId('crf-sources').locator('a')).toHaveCount(4)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('kran açılanda saat özü vurur, bağlayanda dayanır', async ({ page }) => {
    const main = await open(page)
    const lab = main.getByTestId('wck-lab')
    await main.getByTestId('wck-tap').click()
    await expect(lab).toHaveAttribute('data-open', 'yes')
    await expect(lab).not.toHaveAttribute('data-hour', '0', { timeout: 20_000 })
    await main.getByTestId('wck-tap').click()
    await expect(lab).toHaveAttribute('data-open', 'no')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/water-clock`)
      await main.getByTestId('wck-next').click()
      if (base === '/ar') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
      expect(await serious(page, '.wck-page'), base).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/water-clock', '/en/water-clock', '/ar/water-clock']) {
    const main = await open(page, path)
    await noOverflow(page, path)
    for (const b of await main.locator('.crf-opt').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
  }
})
