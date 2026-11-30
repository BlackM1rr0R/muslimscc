// ═══════════════════════════════════════════════════════
// /hejaz-railway — «Hicaz dəmir yolu»
//   • tikinti ili düymələri: 1904 → xətt Maana qədər (sonrakı stansiyalar «hələ çəkilməyib»), Hayfa qolu 1905-dən
//   • stansiya düymələri/xəritə toxunuşu paneli dəyişir; Maan — 460 km; tarixi olmayan stansiya — «il yoxdur»
//   • «Qatarı yola sal»: azaldılmış hərəkətdə dərhal Mədinə (status), 1904-dən basanda 1908 seçilir
//   • hərəkətə icazə → qatar xətt boyunca gedir (transform dəyişir), status stansiyaları elan edir
//   • karvan və qatar: «Yola çıx» → son status; zolaqlar eyni miqyasda
//   • axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur, düymələr ≥ 44px
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'The Hejaz Railway: from Damascus to Medina'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/hejaz-railway') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.hj-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('hj-chip')).toHaveCount(9)
  return main
}

test('tikinti illəri, stansiyalar və panel, klaviatura', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const art = main.getByTestId('hj-art')
  await expect(art).toHaveAttribute('data-year', '1908')
  await expect(main.getByTestId('hj-haifa')).toHaveAttribute('data-built', 'yes')

  await main.locator('[data-testid="hj-year"][data-year="1904"]').click()
  await expect(art).toHaveAttribute('data-year', '1904')
  await expect(main.getByTestId('hj-yeartext')).toContainText('kilometre 460')
  await expect(main.locator('.hj-st[data-station="maan"]')).toHaveClass(/is-built/)
  await expect(main.locator('.hj-st[data-station="tabuk"]')).not.toHaveClass(/is-built/)
  await expect(main.locator('[data-testid="hj-chip"][data-station="medina"]')).toHaveClass(/is-future/)
  await expect(main.getByTestId('hj-haifa')).toHaveAttribute('data-built', 'no')

  const panel = main.getByTestId('hj-panel')
  await expect(panel).toHaveAttribute('data-station', 'damascus')
  const maan = main.locator('[data-testid="hj-chip"][data-station="maan"]')
  await maan.click()
  await expect(maan).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toContainText('460 km')
  await expect(panel).toContainText('1904')
  await main.locator('[data-testid="hj-chip"][data-station="deraa"]').focus()
  await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-station', 'deraa')
  await expect(panel).toContainText('The source gives no year')
  // Xəritədə toxunma
  await main.locator('.hj-st[data-station="madain"] .hj-hit').click({ force: true })
  await expect(panel).toHaveAttribute('data-station', 'madain')
  await expect(panel.locator('a[href="https://whc.unesco.org/en/list/1293/"]')).toHaveCount(1)
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('qatar: azaldılmış hərəkətdə dərhal Mədinə; 1904-dən basanda 1908 seçilir', async ({ page }) => {
  const main = await open(page)
  const status = main.getByTestId('hj-status')
  await expect(status).toHaveText('The train is waiting in Damascus.')
  const before = await main.getByTestId('hj-train').getAttribute('transform')
  await main.locator('[data-testid="hj-year"][data-year="1904"]').click()
  await main.getByTestId('hj-run').click()
  await expect(main.getByTestId('hj-art')).toHaveAttribute('data-year', '1908')
  await expect(status).toContainText('The train has arrived in Medina')
  await expect(main.getByTestId('hj-reduced')).toBeVisible()
  await expect(main.getByTestId('hj-train')).not.toHaveAttribute('transform', before)
  await expect(main.locator('.hj-st[data-station="medina"]')).toHaveClass(/is-passed/)
  // İl dəyişəndə qatar Dəməşqə qayıdır
  await main.locator('[data-testid="hj-year"][data-year="1906"]').click()
  await expect(status).toHaveText('The train is waiting in Damascus.')
  await expect(main.getByTestId('hj-train')).toHaveAttribute('transform', before)
})

test('karvan və qatar: «Yola çıx» → son status (azaldılmış hərəkət)', async ({ page }) => {
  const main = await open(page)
  const cmp = await reach(page, 'hj-compare')
  await expect(cmp).toHaveAttribute('data-phase', 'idle')
  await expect(cmp).toContainText('about 40 days')
  await expect(cmp).toContainText('about 72 hours')
  await cmp.getByTestId('hj-race').click()
  await expect(cmp).toHaveAttribute('data-phase', 'done')
  await expect(cmp.getByTestId('hj-race-status')).toHaveText('The caravan has arrived too — about 40 days.')
  const w = async (id) => (await cmp.getByTestId(id).boundingBox()).width
  const ratio = (await w('hj-bar-train')) / (await w('hj-bar-caravan'))
  expect(ratio).toBeGreaterThan(0.05)
  expect(ratio).toBeLessThan(0.1)
  const today = await reach(page, 'hj-today')
  await today.locator('[data-testid="hj-place"][data-place="damascus"]').click()
  await expect(today.getByTestId('hj-today-card')).toContainText('1913')
  await expect(today.getByTestId('hj-today-card')).not.toContainText('Qadam')
  await main.locator('[data-testid="hj-chip"][data-station="tabuk"]').click()
  await expect(main.getByTestId('hj-panel')).toContainText('1906')
  await expect(main.getByTestId('hj-sources').locator('a')).toHaveCount(8)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('qatar xətt boyunca gedir, status stansiyaları elan edir', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('hj-reduced')).toHaveCount(0)
    const train = main.getByTestId('hj-train')
    const t0 = await train.getAttribute('transform')
    await main.getByTestId('hj-run').click()
    await expect(main.getByTestId('hj-art')).toHaveAttribute('data-running', 'yes')
    await expect(main.getByTestId('hj-run')).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => train.getAttribute('transform')).not.toBe(t0)
    await expect(main.getByTestId('hj-status')).toContainText('The train is now here:', { timeout: 5000 })
    // Dayandır
    await main.getByTestId('hj-run').click()
    await expect(main.getByTestId('hj-art')).toHaveAttribute('data-running', 'no')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/hejaz-railway`)
      await main.locator('[data-testid="hj-year"][data-year="1905"]').click()
      await main.locator('[data-testid="hj-chip"][data-station="maan"]').click()
      await reach(page, 'hj-compare')
      await reach(page, 'hj-today')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('سكة حديد الحجاز: من دمشق إلى المدينة المنورة')
      }
      expect(await serious(page, ['.hj-page']), `${base}/hejaz-railway (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/hejaz-railway', '/en/hejaz-railway', '/ar/hejaz-railway']) {
    const main = await open(page, path)
    await main.getByTestId('hj-run').click()
    await reach(page, 'hj-compare')
    await reach(page, 'hj-today')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('hj-chip').all(), ...await main.getByTestId('hj-year').all(), ...await main.getByTestId('hj-place').all(), main.getByTestId('hj-run'), main.getByTestId('hj-race')]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
