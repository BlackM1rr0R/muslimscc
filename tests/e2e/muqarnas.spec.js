// ═══════════════════════════════════════════════════════
// /muqarnas — «Müqərnəs qurucusu»
//   • plan: klaviatura (roving tabindex, ox + Enter), pillə fırçası simmetriya ilə, geri al;
//     yarım kvadrat yenidən vurulanda dönür; siçanla sürüşdürərək boyama
//   • nümunələr: aria-pressed, «üslubunda» qeydi, statistika; «Bir də qur» → status (reducedMotion — dərhal)
//   • canvas çəkilib (boş deyil); baxış bucağı, dönmə, material
//   • mənbələr: [n] istinadı siyahıdakı sətrə fokus verir; xarici linklər https
//   • axe (açıq + tünd, en + ar RTL); 360px-də üfüqi daşma yoxdur
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/muqarnas') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await reach(page, 'muqarnas')
  await main.getByTestId('mq-canvas').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  return main
}

// Canvas-da fon rəngindən fərqli piksellərin payı (tağ çəkilibmi)
const painted = (main) => main.getByTestId('mq-canvas').evaluate((c) => {
  const ctx = c.getContext('2d')
  const { data } = ctx.getImageData(0, 0, c.width, c.height)
  let n = 0, all = 0
  for (let k = 0; k < data.length; k += 4 * 97) { all++; if (Math.abs(data[k] - 0x17) + Math.abs(data[k + 1] - 0x12) + Math.abs(data[k + 2] - 0x0d) > 30) n++ }
  return n / all
})

test('plan: klaviatura, pillə fırçası simmetriya ilə, geri al, yarım kvadratın dönməsi', async ({ page, consoleProblems }) => {
  test.slow()
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Muqarnas builder')
  await expect(main.getByTestId('mq-preset-alhambra')).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('mq-preset-desc')).toContainText('Hall of the Two Sisters')
  await expect(main.getByText('not exact copies of those buildings')).toBeVisible()
  await expect(main.getByTestId('mq-stats')).toHaveAttribute('data-tiers', '5')

  // Pillə fırçası, klaviatura ilə gəz və Enter
  await main.getByTestId('mq-brush-tier').click()
  await expect(main.getByTestId('mq-brush-tier')).toHaveAttribute('aria-pressed', 'true')
  await main.getByTestId('mq-tier-4').click()
  const first = main.getByTestId('mq-cell-0-0')
  await expect(first).toHaveAttribute('tabindex', '0')
  await expect(main.getByTestId('mq-cell-1-0')).toHaveAttribute('tabindex', '-1')
  await first.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await expect(main.getByTestId('mq-cell-1-1')).toBeFocused()
  await expect(main.getByTestId('mq-cell-1-1')).toHaveAttribute('data-tier', '2')
  await page.keyboard.press('Enter')
  await expect(main.getByTestId('mq-cell-1-1')).toHaveAttribute('data-tier', '4')
  await expect(main.getByTestId('mq-cell-1-1')).toHaveAttribute('aria-label', /^Row 2, column 2: .+, tier 4$/)
  // Simmetriya: dörd küncdəki surətlər
  for (const id of ['mq-cell-6-1', 'mq-cell-1-6', 'mq-cell-6-6']) await expect(main.getByTestId(id)).toHaveAttribute('data-tier', '4')
  await expect(main.getByTestId('mq-preset-alhambra')).toHaveAttribute('aria-pressed', 'false')
  await main.getByTestId('mq-undo').click()
  await expect(main.getByTestId('mq-cell-1-1')).toHaveAttribute('data-tier', '2')
  await expect(main.getByTestId('mq-cell-6-6')).toHaveAttribute('data-tier', '2')

  // Simmetriyasız forma fırçası; yarım kvadrat yenidən vurulanda dönür
  await main.getByTestId('mq-sym').uncheck()
  await main.getByTestId('mq-brush-shape').click()
  await main.getByTestId('mq-shape-half').click()
  const cell = main.getByTestId('mq-cell-3-0')
  await cell.click()
  await expect(cell).toHaveAttribute('data-shape', 'half')
  const d0 = await cell.getAttribute('data-dir')
  await cell.click()
  await expect(cell).not.toHaveAttribute('data-dir', d0)
  await expect(main.getByTestId('mq-cell-4-0')).toHaveAttribute('data-shape', 'sq')

  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('nümunələr, «Bir də qur», canvas və görünüş idarəsi', async ({ page, consoleProblems }) => {
  test.slow()
  const main = await open(page)
  await expect.poll(() => painted(main), { timeout: 10_000 }).toBeGreaterThan(0.2)

  await main.getByTestId('mq-preset-isfahan').click()
  await expect(main.getByTestId('mq-preset-isfahan')).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('mq-stats')).toHaveAttribute('data-tiers', '4')
  await expect(main.getByTestId('mq-pal-brick')).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('mq-status')).toHaveText('The vault is built.')

  await main.getByTestId('mq-preset-rings').click()
  await expect(main.getByTestId('mq-stats')).toHaveText('64 cells · 4 tiers')
  await main.getByTestId('mq-rebuild').click()
  await expect(main.getByTestId('mq-status')).toHaveText('The vault is built.')
  await expect(main.getByTestId('mq-canvas')).toHaveAttribute('aria-label', 'The muqarnas vault seen from below: 64 cells, 4 tiers')

  // Görünüş: sürgülər və material — canvas yenidən çəkilir, boş qalmır
  await main.getByTestId('mq-tilt').fill('40')
  await main.getByTestId('mq-rot').fill('45')
  await main.getByTestId('mq-light').fill('300')
  await main.getByTestId('mq-pal-white').click()
  await expect(main.getByTestId('mq-pal-white')).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => painted(main)).toBeGreaterThan(0.15)

  // Siçanla sürüşdürərək boyama (bir «geri al» addımı)
  await main.getByTestId('mq-sym').uncheck()
  await main.getByTestId('mq-shape-oct').click()
  const a = await main.getByTestId('mq-cell-1-0').boundingBox()
  const c = await main.getByTestId('mq-cell-3-0').boundingBox()
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2, { steps: 8 })
  await page.mouse.up()
  for (const id of ['mq-cell-1-0', 'mq-cell-2-0', 'mq-cell-3-0']) await expect(main.getByTestId(id)).toHaveAttribute('data-shape', 'oct')
  await main.getByTestId('mq-undo').click()
  for (const id of ['mq-cell-1-0', 'mq-cell-2-0', 'mq-cell-3-0']) await expect(main.getByTestId(id)).toHaveAttribute('data-shape', 'sq')
  expectCleanConsole(consoleProblems)
})

test('mənbələr: istinad siyahıya aparır, linklər https', async ({ page }) => {
  test.slow()
  const main = await open(page)
  const list = main.getByTestId('mq-sources')
  await expect(list.locator('li')).toHaveCount(3)
  for (const href of await list.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))) expect(href).toMatch(/^https:\/\//)
  await expect(list.locator('a').first()).toHaveAttribute('rel', /noopener/)
  await main.locator('a[href="#mq-src-2"]').first().click()
  await expect(page.locator('#mq-src-2')).toBeFocused()
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/muqarnas`)
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('صانع المقرنصات')
        await expect(main.getByTestId('mq-plan')).toHaveAttribute('dir', 'ltr')
      }
      expect(await serious(page, ['.mq-page']), `${base}/muqarnas (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/muqarnas', '/en/muqarnas', '/ar/muqarnas']) {
    await open(page, path)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
  }
})
