// ═══════════════════════════════════════════════════════
// /kiswa — «Kəbənin örtüyü: Kisva yaxından»
//   • şəkil + 5 hissə düyməsi; düymə/şəkil toxunuşu izah panelini dəyişir (aria-pressed, status)
//   • künc panelləri: İxlas 112:1–4 saytın mətni + tərcümə (Asad); muzey keçidi kartı açır
//   • muzey kartları: «bugünkü kisva deyil» nişanı, ayələr <details> içində
//   • azaldılmış hərəkət (config defoltu) → animasiya yoxdur; icazə → ks-unroll
//   • Müqəddəs yerlərdən keçid; axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'
import { KH_AR } from '../../src/data/kiswaHilyeAyahs.gen.js'

const TITLE_EN = 'The Kaaba’s covering: the kiswa up close'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/kiswa') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('ks-chip')).toHaveCount(5)
  return main
}

test('hissələr: düymələr paneli dəyişir, künc panellərində İxlas, mənbə linkləri', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const panel = main.getByTestId('ks-panel')
  await expect(panel).toHaveAttribute('data-part', 'hizam')
  await expect(panel).toContainText('gold-plated silver thread')
  await expect(panel.locator('a[href^="https://www.aljazeera.com/"]')).toHaveCount(1)
  const corners = main.locator('[data-testid="ks-chip"][data-part="corners"]')
  await corners.click()
  await expect(corners).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('ks-status')).toHaveText('Corner panels (Surah al-Ikhlas)')
  await expect(panel).toHaveAttribute('data-part', 'corners')
  const ayah = panel.getByTestId('ks-panel-ayah')
  await expect(ayah.locator('.kh-ayah__ar')).toContainText(KH_AR['112:2'])
  await expect(ayah.locator('.kh-ayah__tr small')).toContainText('Asad')
  await expect(ayah.locator('a.kh-ayah__ref')).toHaveAttribute('href', /\/en\/quran\/112-[a-z-]+\?a=1$/)
  // Klaviatura
  await main.locator('[data-testid="ks-chip"][data-part="qanadil"]').focus()
  await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-part', 'qanadil')
  await expect(panel).toContainText('no count is stated')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('şəkildə toxunma hissəni seçir', async ({ page }) => {
  const main = await open(page)
  await main.locator('.ks-part[data-part="sitara"] .ks-curtain').click()
  await expect(main.getByTestId('ks-panel')).toHaveAttribute('data-part', 'sitara')
  await expect(main.locator('[data-testid="ks-chip"][data-part="sitara"]')).toHaveAttribute('aria-pressed', 'true')
})

test('muzey nümunəsi: keçid kartı açır, ayələr saytın mətni, «bugünkü deyil» nişanı', async ({ page }) => {
  const main = await open(page)
  const cards = main.getByTestId('ks-mcard')
  await expect(cards).toHaveCount(6)
  for (const c of await cards.all()) await expect(c.locator('.ks-badge')).toContainText('not the current kiswa')
  await main.getByTestId('ks-museum-link').click()
  const card = main.locator('#m-khalili39a')
  await expect(card.locator('details')).toHaveAttribute('open', '')
  await expect(card.getByTestId('kh-ayah')).toHaveAttribute('data-range', '3:95-97')
  await expect(card.locator('.kh-ayah__ar')).toContainText(KH_AR['3:96'])
  // başqa kart əllə açılır
  const qnl = main.locator('#m-qnlZuhdi')
  await qnl.locator('summary').click()
  await expect(qnl.locator('.kh-ayah__ar')).toContainText(KH_AR['2:125'])
})

test('azaldılmış hərəkət → animasiya yoxdur, «Yenidən» düyməsi gizlidir', async ({ page }) => {
  const main = await open(page)
  expect(await main.locator('.ks-cloth').evaluate(el => getComputedStyle(el).animationName)).toBe('none')
  await expect(main.getByTestId('ks-replay')).toBeHidden()
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('örtük açılır, kəmər tikilir; yenidən göstər', async ({ page }) => {
    const main = await open(page)
    expect(await main.locator('.ks-cloth').evaluate(el => getComputedStyle(el).animationName)).toBe('ks-unroll')
    expect(await main.locator('.ks-stitch').first().evaluate(el => getComputedStyle(el).animationName)).toBe('ks-stitch')
    await main.getByTestId('ks-replay').click()
    await expect(main.locator('.ks-cloth')).toHaveCount(1)
  })
})

test('Müqəddəs yerlərdən keçid', async ({ page }) => {
  test.slow()
  await page.goto('/en/holyplaces')
  await settle(page)
  const link = page.getByRole('main').locator('a[href="/en/kiswa"]').first()
  await link.scrollIntoViewIfNeeded()
  await link.click()
  await expect(page.getByRole('main').filter({ has: page.getByRole('heading', { level: 1, name: TITLE_EN }) })).toBeVisible()
  await expect(page).toHaveURL(/\/en\/kiswa$/)
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/kiswa`)
      await main.locator('[data-testid="ks-chip"][data-part="corners"]').click()
      await (await reach(page, 'ks-museum')).locator('summary').first().click()
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('كسوة الكعبة عن قرب')
        await expect(main.locator('.kh-ayah__tr')).toHaveCount(0)
      }
      expect(await serious(page, ['.ks-page']), `${base}/kiswa (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/kiswa', '/en/kiswa', '/ar/kiswa']) {
    const main = await open(page, path)
    await main.locator('[data-testid="ks-chip"][data-part="dedication"]').click()
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of await main.getByTestId('ks-chip').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
  }
})
