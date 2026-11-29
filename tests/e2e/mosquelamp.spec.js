// ═══════════════════════════════════════════════════════
// /mosque-lamp — «Məmlük məscid lampası — qəndil»
//   • emalatxana: 5 addım düyməsi (aria-pressed), Növbəti/Əvvəlki (aria-disabled — fokus qalır), klaviatura;
//     hər addım şəkilə bir qat əlavə edir (data-step, siniflər), status elan edir
//   • «Lampanı yandır»: azaldılmış hərəkətdə statik yanmış vəziyyət (işıq ləkələri görünür, animasiya yoxdur);
//     icazədə — alov transform ilə titrəyir (sonsuz), qızıl xətlər çəkilir
//   • nişan seçimi medalyonları dəyişir, izah + lampa kartına keçid (fokus kartda)
//   • Nur ayəsi (24:35) saytın mətni + tərcümə (Asad), yalnız Sultan Həsən lampasında nişan; başqa ayələr kartlarda
//   • axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur, düymələr ≥ 44px
// Yeni /api çağırışı yoxdur (tərcümə — statik /data/mosquelamp-ayah/<dil>.json) — mock lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'
import { ML_AR } from '../../src/data/mosquelampAyahs.gen.js'

const TITLE_EN = 'The Mamluk mosque lamp'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/mosque-lamp') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.ml-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('ml-step')).toHaveCount(5)
  return main
}

test('addımlar: düymələr paneli və şəkli dəyişir, Növbəti/Əvvəlki, klaviatura, mənbə linkləri', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const art = main.getByTestId('ml-art')
  const panel = main.getByTestId('ml-panel')
  const svg = art.locator('svg.ml-svg')
  await expect(art).toHaveAttribute('data-step', 'blow')
  await expect(panel).toContainText('Step 1 of 5')
  await expect(panel).toContainText('colourless')
  await expect(main.getByTestId('ml-status')).toContainText('The glass is blown')
  await expect(panel.locator('a[href="https://www.metmuseum.org/art/collection/search/447006"] bdi')).toHaveAttribute('lang', 'en')
  const prev = main.getByTestId('ml-prev'), next = main.getByTestId('ml-next')
  await expect(prev).toHaveAttribute('aria-disabled', 'true')
  await next.click()
  await expect(art).toHaveAttribute('data-step', 'gild')
  await expect(svg).toHaveClass(/has-gold/)
  await expect(svg).not.toHaveClass(/has-enamel/)
  await expect(panel).toContainText('reed pen')
  await next.click()
  await expect(svg).toHaveClass(/has-enamel/)
  await expect(main.getByTestId('ml-status')).toContainText('not yet fired')
  await next.click()
  await expect(art).toHaveAttribute('data-step', 'fire')
  await expect(svg).toHaveClass(/is-kiln/)
  await expect(panel).toContainText('single firing')
  await next.click()
  await expect(art).toHaveAttribute('data-step', 'light')
  await expect(art).toHaveAttribute('data-lit', 'on')
  await expect(svg).toHaveClass(/is-lit/)
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await expect(next).toBeFocused()
  await prev.click()
  await expect(art).toHaveAttribute('data-step', 'fire')
  await expect(art).toHaveAttribute('data-lit', 'off')
  const step2 = main.locator('[data-testid="ml-step"][data-step="gild"]')
  await step2.focus()
  await page.keyboard.press('Enter')
  await expect(step2).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toHaveAttribute('data-step', 'gild')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('yandır: azaldılmış hərəkətdə statik yanmış vəziyyət, status, söndür', async ({ page }) => {
  const main = await open(page)
  const svg = main.locator('svg.ml-svg')
  const spots = main.getByTestId('ml-spots')
  expect(await spots.evaluate(el => getComputedStyle(el).opacity)).toBe('0')
  const btn = main.getByTestId('ml-light')
  await btn.click()
  await expect(btn).toHaveAttribute('aria-pressed', 'true')
  await expect(btn).toHaveText(/Put out the lamp/)
  await expect(svg).toHaveClass(/is-lit/)
  await expect(main.getByTestId('ml-art')).toHaveAttribute('data-lit', 'on')
  await expect(main.getByTestId('ml-status')).toContainText('The lamp is lit')
  await expect(main.getByTestId('ml-reduced')).toBeVisible()
  // statik son vəziyyət: ləkələr və qızıl görünür, keçid/animasiya yoxdur
  expect(await spots.evaluate(el => getComputedStyle(el).opacity)).toBe('1')
  expect(await spots.evaluate(el => getComputedStyle(el).transitionDuration)).toMatch(/^0s/)
  expect(await main.locator('.ml-g-line').first().evaluate(el => getComputedStyle(el).strokeDashoffset)).toMatch(/^0(px)?$/)
  expect(await main.getByTestId('ml-flame').evaluate(el => getComputedStyle(el).animationName)).toBe('none')
  expect(await main.locator('.ml-enamel').first().evaluate(el => getComputedStyle(el).opacity)).toBe('1')
  await btn.click()
  await expect(btn).toHaveAttribute('aria-pressed', 'false')
  // söndürüləndə hazır lampa qalır (son addım), soba istisi yoxdur
  await expect(main.getByTestId('ml-art')).toHaveAttribute('data-step', 'light')
  await expect(main.getByTestId('ml-art')).toHaveAttribute('data-lit', 'off')
  await expect(main.getByTestId('ml-status')).toHaveText('The lamp is finished and has been put out.')
  await expect(svg).not.toHaveClass(/is-lit|is-kiln/)
  await expect(svg).toHaveClass(/is-fired/)
  await btn.click()
  await expect(svg).toHaveClass(/is-lit/)
})

test('nişan: medalyonu dəyişir, izah, lampa kartına keçid', async ({ page }) => {
  const main = await open(page)
  const art = main.getByTestId('ml-art')
  const about = main.getByTestId('ml-blazon-about')
  await expect(art).toHaveAttribute('data-blazon', 'napkin')
  await expect(about).toContainText('wardrobe')
  const cross = main.locator('[data-testid="ml-blazon"][data-blazon="crossbows"]')
  await cross.click()
  await expect(cross).toHaveAttribute('aria-pressed', 'true')
  await expect(art).toHaveAttribute('data-blazon', 'crossbows')
  await expect(about).toContainText('bow-keeper')
  await main.getByTestId('ml-blazon-lamp').click()
  const card = main.locator('#ml-lamp-aydakin')
  await expect(card).toBeFocused()
  await expect(card).toBeInViewport()
  await expect(card).toContainText('17.190.985')
})

test('Nur ayəsi: saytın mətni və tərcüməsi, yalnız Sultan Həsən lampasında; başqa ayələr kartlarda', async ({ page }) => {
  const main = await open(page)
  const verse = await reach(page, 'ml-light-verse')
  await expect(verse.locator('.kh-ayah__ar')).toContainText(ML_AR['24:35'])
  await expect(verse.locator('.kh-ayah__tr small')).toContainText('Asad')
  await expect(verse.locator('a.kh-ayah__ref')).toHaveAttribute('href', /\/en\/quran\/24-[a-z-]+\?a=35$/)
  await expect(main.getByTestId('ml-verse-lamp')).toHaveCount(1)
  await expect(main.getByTestId('ml-verse-lamps')).toContainText('323-1900')
  const lamps = await reach(page, 'ml-lamps')
  await expect(lamps.getByTestId('ml-lamp')).toHaveCount(10)
  await expect(lamps.locator('.ml-badge')).toHaveCount(1)
  await expect(lamps.locator('[data-id="hasan"] .ml-badge')).toBeVisible()
  const aq = lamps.locator('[data-id="aqbugha"]')
  await aq.locator('summary').click()
  await expect(aq.locator('.kh-ayah__ar')).toContainText(ML_AR['24:36'])
  const mi = lamps.locator('[data-id="mihmandar"]')
  await mi.locator('summary').click()
  await expect(mi.locator('.kh-ayah__ar')).toContainText(ML_AR['9:18'])
  await expect(main.getByTestId('ml-sources').locator('a')).toHaveCount(15)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('qızıl xətlər çəkilir, alov transform ilə titrəyir', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('ml-reduced')).toHaveCount(0)
    await main.getByTestId('ml-next').click()
    expect(await main.locator('.ml-g-line').first().evaluate(el => getComputedStyle(el).animationName)).toBe('ml-draw')
    await main.getByTestId('ml-light').click()
    expect(await main.getByTestId('ml-flame').evaluate(el => getComputedStyle(el).animationName)).toBe('ml-flicker')
    expect(await main.getByTestId('ml-spots').evaluate(el => getComputedStyle(el).transitionProperty)).toContain('opacity')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/mosque-lamp`)
      await main.getByTestId('ml-light').click()
      await main.locator('[data-testid="ml-blazon"][data-blazon="shield"]').click()
      await (await reach(page, 'ml-lamps')).locator('summary').first().click()
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('قنديل المسجد المملوكي')
        await expect(main.locator('.kh-ayah__tr')).toHaveCount(0)
      }
      expect(await serious(page, ['.ml-page']), `${base}/mosque-lamp (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/mosque-lamp', '/en/mosque-lamp', '/ar/mosque-lamp']) {
    const main = await open(page, path)
    await main.getByTestId('ml-light').click()
    await main.locator('[data-testid="ml-step"][data-step="enamel"]').click()
    await reach(page, 'ml-lamps')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('ml-step').all(), ...await main.getByTestId('ml-blazon').all(),
      main.getByTestId('ml-light'), main.getByTestId('ml-next'), main.getByTestId('ml-prev')]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
