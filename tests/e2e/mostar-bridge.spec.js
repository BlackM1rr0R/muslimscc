// ═══════════════════════════════════════════════════════
// /mostar-bridge — tağı qurmaq: səhv sıra, qəlibin tez çıxarılması, düzgün qurma (klaviatura ilə), geri al, yenidən;
// tarix; axe, 360px. Xarici sorğu yoxdur — yeni /api mock-u lazım deyil.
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

async function open(page, path = '/en/mostar-bridge') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.mbr-page') })
  await expect(main.getByTestId('mbr-builder')).toBeVisible()
  return main
}
const stone = (main, id) => main.locator(`[data-testid="mbr-stone"][data-id="${id}"]`)
const ORDER = Array.from({ length: 7 }, (_, i) => [`L${i + 1}`, `R${i + 1}`]).flat()

test('səhv sıra: daş düşür; qəlib tez çıxarılır: yarımçıq tağ düşür; geri al və yenidən başla', async ({ page, consoleProblems }) => {
  const main = await open(page)
  const b = main.getByTestId('mbr-builder'), status = main.getByTestId('mbr-status')
  await expect(main.getByTestId('mbr-reduced')).toBeVisible()
  await stone(main, 'L3').click()
  await expect(status).toContainText('slid off')
  await expect(b).toHaveAttribute('data-count', '0')
  await stone(main, 'K').click()
  await expect(b).toHaveAttribute('data-event', 'keyEarly')
  for (const id of ORDER.slice(0, 8)) await stone(main, id).click()
  await expect(b).toHaveAttribute('data-count', '8')
  await main.getByTestId('mbr-centering-btn').click()
  await expect(b).toHaveAttribute('data-event', 'collapse')
  await expect(b).toHaveAttribute('data-count', '4')
  // azaldılmış hərəkət: düşən daşlar göstərilmir, nəticə mətndədir
  expect(await main.getByTestId('mbr-fallen').evaluate(el => getComputedStyle(el).display)).toBe('none')
  await expect(status).toContainText('removed too early')
  await main.getByTestId('mbr-undo').click()
  await expect(b).toHaveAttribute('data-count', '8')
  await expect(b).toHaveAttribute('data-centering', 'on')
  await main.getByTestId('mbr-restart').click()
  await expect(b).toHaveAttribute('data-count', '0')
  await expect(main.getByTestId('mbr-undo')).toHaveAttribute('aria-disabled', 'true')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('klaviatura ilə düzgün qurma: tağ dayanır, qüvvə oxları; şəkildən də daş qoymaq olur', async ({ page }) => {
  const main = await open(page)
  const b = main.getByTestId('mbr-builder')
  await main.locator('[data-testid="mbr-slot"][data-slot="L1"]').click()
  await expect(b).toHaveAttribute('data-count', '1')
  await main.getByTestId('mbr-hint').click()
  await expect(main.getByTestId('mbr-status')).toHaveText('Next step: Right bank, stone 1')
  for (const id of [...ORDER.slice(1), 'K']) { await stone(main, id).focus(); await page.keyboard.press('Enter') }
  await expect(b).toHaveAttribute('data-event', 'keystone')
  await main.getByTestId('mbr-centering-btn').focus()
  await page.keyboard.press('Space')
  await expect(b).toHaveAttribute('data-standing', 'yes')
  await expect(main.getByTestId('mbr-status')).toContainText('stands by itself')
  await expect(main.getByTestId('mbr-forces')).toHaveCount(1)
  await main.getByTestId('mbr-forces-btn').click()
  await expect(main.getByTestId('mbr-forces')).toHaveCount(0)
})

test('tarix və mənbələr', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('mbr-history').locator('b')).toHaveText(['1557', '1566', '1993', '2004', '2005'])
  await expect(main.getByTestId('crf-sources').locator('a')).toHaveCount(7)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('düşən daş animasiya ilə düşür', async ({ page }) => {
    const main = await open(page)
    await stone(main, 'R4').click()
    expect(await main.getByTestId('mbr-fallen').locator('path').evaluate(el => getComputedStyle(el).animationName)).toBe('mbr-fall')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/mostar-bridge`)
      await stone(main, 'L1').click()
      if (base === '/ar') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
      expect(await serious(page, '.mbr-page'), base).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/mostar-bridge', '/en/mostar-bridge', '/ar/mostar-bridge']) {
    const main = await open(page, path)
    await noOverflow(page, path)
    for (const b of await main.locator('.crf-opt').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
  }
})
