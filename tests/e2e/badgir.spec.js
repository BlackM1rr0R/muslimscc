// ═══════════════════════════════════════════════════════
// /badgir — «Badgir»
//   • külək soldan / sağdan / küləksiz, gündüz / gecə, kəhriz: aktiv hava yolları (data-route) və status cümləsi
//   • kəhrizlə küləyə baxan tərəf «bağlı»; gecə — ulduzlar və «divarlar soyuyur» cümləsi
//   • növlər (bir / dörd / səkkiz tərəfli), nümunələr (Dövlətabad: iki hündürlük), /charbagh keçidi
//   • hərəkətə icazə → ox işarələri opacity dalğası; axe (açıq + tünd, en + ar RTL); 360px, düymələr ≥ 44px
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'The badgir: a tower that catches the wind'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/badgir') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.bg-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('bg-wind-opt')).toHaveCount(3)
  return main
}

const routes = async (main) => (await main.getByTestId('bg-route').evaluateAll(els => els.map(e => e.dataset.route)))

test('külək, vaxt və kəhriz: hava yolları və status', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const art = main.getByTestId('bg-art')
  const status = main.getByTestId('bg-status')
  await expect(art).toHaveAttribute('data-wind', 'left')
  expect(await routes(main)).toEqual(['inL', 'outR', 'hallToCourt'])
  await expect(status).toContainText('The wind enters the opening on the windward side')
  await expect(main.getByTestId('bg-wind')).toHaveAttribute('data-from', 'left')

  await main.locator('[data-testid="bg-wind-opt"][data-wind="right"]').click()
  await expect(art).toHaveAttribute('data-wind', 'right')
  expect(await routes(main)).toEqual(['inR', 'outL', 'hallToCourt'])

  await main.locator('[data-testid="bg-wind-opt"][data-wind="calm"]').click()
  await expect(main.getByTestId('bg-wind')).toHaveCount(0)
  await expect(status).toContainText('air in the sun-warmed tower rises')
  expect(await routes(main)).toEqual(['outL', 'outR', 'courtToHall', 'baseToHall'])

  const night = main.locator('[data-testid="bg-time-opt"][data-time="night"]')
  await night.focus()
  await page.keyboard.press('Enter')
  await expect(night).toHaveAttribute('aria-pressed', 'true')
  await expect(art).toHaveAttribute('data-time', 'night')
  await expect(main.getByTestId('bg-svg')).toHaveClass(/is-night/)
  await expect(status).toContainText('cool air sinks into the courtyard')
  await expect(status).toContainText('the thick walls cool down')

  const q = main.getByTestId('bg-qanat-btn')
  await main.locator('[data-testid="bg-wind-opt"][data-wind="left"]').click()
  await q.click()
  await expect(q).toHaveAttribute('aria-pressed', 'true')
  await expect(art).toHaveAttribute('data-qanat', 'on')
  expect(await routes(main)).toEqual(['qanat', 'baseToHall', 'outR'])
  await expect(main.getByTestId('bg-closed')).toHaveAttribute('data-side', 'left')
  await expect(status).toContainText('only the leeward side of the tower is left open')
  await expect(art.locator('.bg-src a[href="https://en.wikipedia.org/wiki/Windcatcher"]')).toHaveCount(1)
  // kəhriz + küləksiz: kəhriz yolu solğun (oxsuz), status «sxematik birləşmə» deyir
  await main.locator('[data-testid="bg-wind-opt"][data-wind="calm"]').click()
  await expect(main.locator('[data-route="qanat"]')).toHaveAttribute('data-faint', 'yes')
  await expect(main.locator('[data-route="qanat"] .bg-chev')).toHaveCount(0)
  await expect(status).toContainText('a schematic combination')
  await q.click()
  await expect(main.getByTestId('bg-closed')).toHaveCount(0)
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('növlər, nümunələr, mənbələr və /charbagh keçidi', async ({ page }) => {
  const main = await open(page)
  const types = await reach(page, 'bg-types')
  const card = types.getByTestId('bg-type-card')
  await expect(card).toHaveAttribute('data-type', 'four')
  await types.locator('[data-testid="bg-type"][data-type="one"]').click()
  await expect(card).toHaveAttribute('data-type', 'one')
  await expect(card).toContainText('Bandar Abbas')
  await types.locator('[data-testid="bg-type"][data-type="eight"]').click()
  await expect(card).toContainText('Openings: 8')

  const ex = await reach(page, 'bg-examples')
  const exCard = ex.getByTestId('bg-example-card')
  await expect(exCard).toHaveAttribute('data-example', 'dowlatabad')
  await expect(exCard).toContainText('1747')
  await expect(exCard).toContainText('33.35')
  await expect(exCard).toContainText('33.8')
  await ex.locator('[data-testid="bg-example"][data-example="dubai"]').click()
  await expect(exCard).toContainText('barjeel')
  await expect(exCard).toContainText('No date given')
  await expect(main.getByTestId('bg-sources').locator('a')).toHaveCount(8)
  await expect(main.getByTestId('bg-cistern')).toBeVisible()

  await page.waitForFunction(() => !history.state?.qmOverlay)
  await main.getByTestId('bg-charbagh-link').click()
  await expect(page).toHaveURL(/\/en\/charbagh$/)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('ox işarələri opacity dalğası ilə, yol bir dəfə çəkilir', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('bg-reduced')).toHaveCount(0)
    expect(await main.locator('.bg-route .bg-chev').first().evaluate(el => getComputedStyle(el).animationName)).toBe('bg-wave')
    expect(await main.locator('.bg-route .bg-flow').first().evaluate(el => getComputedStyle(el).animationName)).toBe('bg-draw')
  })
})

test('azaldılmış hərəkət: oxlar statik, qeyd görünür', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('bg-reduced')).toBeVisible()
  expect(await main.locator('.bg-route .bg-chev').first().evaluate(el => getComputedStyle(el).animationName)).toBe('none')
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/badgir`)
      await main.locator('[data-testid="bg-time-opt"][data-time="night"]').click()
      await main.getByTestId('bg-qanat-btn').click()
      await reach(page, 'bg-types')
      await reach(page, 'bg-examples')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('البادكير: البرج الذي يصطاد الريح')
      }
      expect(await serious(page, ['.bg-page']), `${base}/badgir (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/badgir', '/en/badgir', '/ar/badgir']) {
    const main = await open(page, path)
    await main.getByTestId('bg-qanat-btn').click()
    await reach(page, 'bg-types')
    await reach(page, 'bg-examples')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('bg-wind-opt').all(), ...await main.getByTestId('bg-time-opt').all(), main.getByTestId('bg-qanat-btn'),
      ...await main.getByTestId('bg-type').all(), ...await main.getByTestId('bg-example').all()]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
