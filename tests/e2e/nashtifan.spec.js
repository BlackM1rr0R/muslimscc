// ═══════════════════════════════════════════════════════
// /nashtifan — yel dəyirmanı: istiqamət, güc, həsir → status; badgirə keçid; axe, 360px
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

async function open(page, path = '/en/nashtifan') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.nst-page') })
  await expect(main.getByTestId('nst-lab')).toBeVisible()
  return main
}

test('istiqamət, güc və həsir çarxın vəziyyətini dəyişir', async ({ page, consoleProblems }) => {
  const main = await open(page)
  const art = main.getByTestId('nst-art'), status = main.getByTestId('nst-status')
  await expect(art).toHaveAttribute('data-state', 'steady')
  await expect(main.getByTestId('nst-reduced')).toBeVisible()
  await expect(main.getByTestId('nst-turn')).toHaveCount(1)
  await main.locator('[data-testid="nst-dir"][data-dir="s"]').click()
  await expect(art).toHaveAttribute('data-turning', 'no')
  await expect(status).toContainText('from behind')
  await main.locator('[data-testid="nst-dir"][data-dir="e"]').click()
  await expect(status).toContainText('from the side')
  await main.locator('[data-testid="nst-dir"][data-dir="n"]').click()
  const range = main.getByTestId('nst-speed')
  await range.focus()
  await page.keyboard.press('End')
  await expect(main.getByTestId('nst-speed-v')).toHaveText('100 km/h')
  await expect(art).toHaveAttribute('data-state', 'fast')
  await main.locator('[data-testid="nst-mat-opt"][data-mat="closed"]').click()
  await expect(art).toHaveAttribute('data-state', 'closed')
  await main.locator('[data-testid="nst-mat-opt"][data-mat="open"]').click()
  await range.focus()
  await page.keyboard.press('Home')
  await expect(art).toHaveAttribute('data-state', 'calm')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('badgirə keçid, hissələr, mənbələr', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('nst-badgir')).toHaveAttribute('href', '/en/badgir')
  await expect(main.getByTestId('nst-parts').locator('> li')).toHaveCount(6)
  await expect(main.getByTestId('crf-facts').locator('> li')).toHaveCount(8)
  await expect(main.getByTestId('crf-sources').locator('bdi[lang="fa"]')).toHaveCount(2)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('çarx fırlanır, həsir bağlananda dayanır', async ({ page }) => {
    const main = await open(page)
    const rotor = main.locator('.nst-art svg g[transform$="130 130)"]').first()
    const before = await rotor.getAttribute('transform')
    await main.getByTestId('nst-art').scrollIntoViewIfNeeded()
    await expect.poll(() => rotor.getAttribute('transform')).not.toBe(before)
    await main.locator('[data-testid="nst-mat-opt"][data-mat="closed"]').click()
    await expect(main.getByTestId('nst-art')).toHaveAttribute('data-turning', 'no')
    const stopped = await rotor.getAttribute('transform')
    await page.waitForTimeout(300)
    expect(await rotor.getAttribute('transform')).toBe(stopped)
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      await open(page, `${base}/nashtifan`)
      if (base === '/ar') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
      expect(await serious(page, '.nst-page'), base).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/nashtifan', '/en/nashtifan', '/ar/nashtifan']) {
    const main = await open(page, path)
    await noOverflow(page, path)
    for (const b of await main.locator('.crf-opt').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
  }
})
