// ═══════════════════════════════════════════════════════
// /dome-of-the-rock — «Qübbətüs-Səxra»
//   • qurucu: 9 addım (Növbəti/Əvvəlki, aria-disabled — fokus düymədə qalır), laylar plan və kəsikdə görünür,
//     «Konstruksiya xətləri» açarı, status; ölçü cədvəli (Creswell)
//   • yazı addımında iki aralıq (4:171–172, İxlas) saytın Quran mətnindən və tərcümə ilə
//   • Əqsa izahı və hədis istinadı (kitabxanaya), tarix, mənbələr
//   • axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur, düymələr ≥ 44px
// Xarici sorğu yoxdur (mənbələr yalnız linkdir; tərcümə — saytın öz /data faylı) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'
import { DR_AR } from '../../src/data/domeRockAyahs.gen.js'

const TITLE_EN = 'The Dome of the Rock'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/dome-of-the-rock') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.dr-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('dr-step')).toHaveCount(9)
  return main
}
const opacity = (loc) => loc.evaluate(el => getComputedStyle(el).opacity)

test('qurucu: addımlar, laylar, xətlər açarı, status, klaviatura', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const art = main.getByTestId('dr-art')
  const panel = main.getByTestId('dr-panel')
  await expect(art).toHaveAttribute('data-step', 'rock')
  await expect(main.getByTestId('dr-status')).toContainText('Step 1 of 9')
  const prev = main.getByTestId('dr-prev'), next = main.getByTestId('dr-next')
  await expect(prev).toHaveAttribute('aria-disabled', 'true')
  const plan = main.getByTestId('dr-plan')
  expect(await opacity(plan.locator('[data-layer="circle"]'))).toBe('0')
  await next.click()
  await expect(panel).toHaveAttribute('data-step', 'circle')
  await expect(panel).toContainText('11.15 m')
  expect(await opacity(plan.locator('[data-layer="circle"]'))).toBe('1')
  await expect(panel.locator('a[href*="archive.org"] bdi')).toHaveAttribute('lang', 'en')
  // klaviatura: fokus «Növbəti»də qalır
  await next.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-step', 'octagon')
  await expect(next).toBeFocused()
  await expect(plan.locator('.dr-node')).toHaveCount(8)
  await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-step', 'outer')
  expect(await opacity(main.getByTestId('dr-section').locator('[data-layer="s-outer"]'))).toBe('1')
  // xətlər açarı: konstruksiya xətlərini gizlədir / göstərir
  const lines = main.getByTestId('dr-lines')
  await expect(lines).toHaveAttribute('aria-pressed', 'true')
  await lines.click()
  await expect(lines).toHaveAttribute('aria-pressed', 'false')
  await expect(art).toHaveAttribute('data-lines', 'off')
  await expect(main.getByTestId('dr-cons')).toHaveAttribute('data-shown', 'off')
  await expect(main.getByTestId('dr-cons')).toBeHidden()
  await lines.click()
  await expect(main.getByTestId('dr-cons')).toHaveAttribute('data-shown', 'on')
  // son addıma qədər
  await main.locator('[data-testid="dr-step"][data-step="dome"]').click()
  await expect(panel).toContainText('20.44 m')
  expect(await opacity(main.getByTestId('dr-section').locator('[data-layer="s-dome"]'))).toBe('1')
  await expect(main.locator('[data-testid="dr-step"][data-step="dome"]')).toHaveAttribute('aria-pressed', 'true')
  // ölçü cədvəli
  const ratio = main.getByTestId('dr-ratio')
  await expect(ratio).toContainText('15.77 m')
  await expect(ratio).toContainText('15.70 m')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('yazı addımı: 4:171–172 və İxlas saytın mətnindən və tərcümə ilə', async ({ page }) => {
  const main = await open(page)
  await main.locator('[data-testid="dr-step"][data-step="inscription"]').click()
  await expect(main.getByTestId('dr-next')).toHaveAttribute('aria-disabled', 'true')
  const ayahs = main.getByTestId('dr-ayah')
  await expect(ayahs).toHaveCount(2)
  await expect(ayahs.first()).toHaveAttribute('data-range', '4:171-172')
  await expect(ayahs.nth(1)).toHaveAttribute('data-range', '112:1-4')
  await expect(ayahs.nth(1).locator('[lang="ar"]')).toContainText(DR_AR['112:2'])
  await expect(ayahs.first().locator('.kh-ayah__tr')).toBeVisible()
  await expect(ayahs.first().locator('.kh-ayah__tr p')).toHaveCount(2)
  await expect(ayahs.nth(1).locator('.kh-ayah__tr p')).toHaveCount(4)
  await expect(ayahs.first().locator('.kh-ayah__ref')).toHaveAttribute('href', /\/en\/quran\/4-[a-z-]+\?a=171$/)
  await main.locator('[data-testid="dr-step"][data-step="arcade"]').click()
  await expect(main.getByTestId('dr-ayahs')).toHaveCount(0)
})

test('Əqsa izahı, hədis istinadı, tarix və mənbələr', async ({ page }) => {
  const main = await open(page)
  const aqsa = main.getByTestId('dr-aqsa')
  await expect(aqsa).toContainText('Qibli Mosque')
  await expect(aqsa.getByTestId('dr-hadith-link')).toHaveAttribute('href', '/en/hadith-library#bukhari/20/1189')
  const hist = await reach(page, 'dr-history')
  await expect(hist.getByTestId('dr-hist')).toHaveCount(6)
  await expect(hist.locator('[data-id="build"]')).toContainText('691–692')
  await expect(main.getByTestId('dr-sources').locator('a')).toHaveCount(6)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('lay keçidi var (opacity), qeyd görünmür', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('dr-reduced')).toHaveCount(0)
    const tr = await main.getByTestId('dr-plan').locator('[data-layer="circle"]').evaluate(el => getComputedStyle(el).transitionProperty)
    expect(tr).toContain('opacity')
  })
})

test('azaldılmış hərəkət: qeyd görünür, keçid yoxdur', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('dr-reduced')).toBeVisible()
  const dur = await main.getByTestId('dr-plan').locator('[data-layer="circle"]').evaluate(el => getComputedStyle(el).transitionDuration)
  expect(dur).toMatch(/^0s/)
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/dome-of-the-rock`)
      await main.locator('[data-testid="dr-step"][data-step="inscription"]').click()
      await reach(page, 'dr-facts')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('قبة الصخرة')
      }
      expect(await serious(page, ['.dr-page']), `${base}/dome-of-the-rock (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/dome-of-the-rock', '/en/dome-of-the-rock', '/ar/dome-of-the-rock']) {
    const main = await open(page, path)
    await main.locator('[data-testid="dr-step"][data-step="inscription"]').click()
    await reach(page, 'dr-facts')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('dr-step').all(), main.getByTestId('dr-prev'), main.getByTestId('dr-next'), main.getByTestId('dr-lines')]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
