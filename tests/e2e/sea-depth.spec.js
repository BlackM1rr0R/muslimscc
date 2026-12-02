// ═══════════════════════════════════════════════════════
// /sea-depth — «Dənizin dərinliyi»
//   • beş zona (NOAA), sürüşmə ilə dərinlik sayğacı və zona; dibdə 24:40 işıqlanır
//   • azaldılmış hərəkət: səhnə yoxdur, mətn və ayə görünür; JS-siz: statik blokda ayə və tərcümə
//   • axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// Yeni /api sorğusu yoxdur.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}
async function open(page, path = '/en/sea-depth') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.sd-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('sea-descent')).toBeAttached()
  return main
}

test('azaldılmış hərəkət: zonalar və ayə dərhal oxunur', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('The depth of the sea')
  await expect(main.locator('.sd-stage')).toBeHidden()
  await expect(main.getByTestId('sd-zones').locator('> li')).toHaveCount(5)
  await expect(main.getByTestId('sd-ayah')).toHaveAttribute('data-lit', 'true')
  await expect(main.getByTestId('sd-ayah').locator('[lang="ar"]')).toContainText('﴿٤٠﴾')
  await expect(main.getByTestId('sd-ayah').locator('.kh-ayah__tr')).toContainText('abysmal sea')
  await expect(main.getByTestId('sd-illustration')).toHaveText('This page is an illustration, not an explanation of the verse.')
  await expect(main.getByTestId('sd-prev')).toHaveAttribute('href', /\/en\/quran\/.*\?a=39$/)
  await main.getByTestId('sd-skip').click()
  await expect(main.locator('#sd-ayah-h')).toBeFocused()
  await expect(main.getByTestId('sd-sources').locator('a[href^="https://oceanservice.noaa.gov/"]')).toHaveCount(2)
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('sürüşmə: dərinlik artır, zona elan olunur, dibdə ayə işıqlanır', async ({ page }) => {
    test.slow()
    const main = await open(page)
    const box = main.getByTestId('sea-descent')
    // Hədəf payı blokun ekrandakı ortasına gətir
    const to = (f) => page.evaluate((f) => {
      const r = document.querySelector('.sd-descent').getBoundingClientRect()
      window.scrollTo({ top: r.top + window.scrollY + r.height * f - window.innerHeight / 2, behavior: 'instant' })
    }, f)
    const depth = async () => Number((await main.getByTestId('sd-depth').textContent()).replace(/\D/g, ''))
    await to(0.1)
    await expect(box).toHaveAttribute('data-zone', 'sunlight')
    await expect.poll(depth).toBeGreaterThan(50)
    await to(0.5)
    await expect(box).toHaveAttribute('data-zone', 'midnight')
    await expect(main.getByTestId('sd-status')).toHaveText('Midnight zone: 1,000–4,000 m')
    await expect.poll(depth).toBeGreaterThan(1000)
    await expect(main.getByTestId('sd-ayah')).toHaveAttribute('data-lit', 'false')
    await to(1)
    await expect.poll(depth).toBeGreaterThan(10_000)
    await main.getByTestId('sd-ayah').scrollIntoViewIfNeeded()
    await expect(main.getByTestId('sd-ayah')).toHaveAttribute('data-lit', 'true')
  })
})

test.describe('JS-siz', () => {
  test.use({ javaScriptEnabled: false })
  test('statik blokda zonalar, ayə və tərcümə var', async ({ page }) => {
    const res = await page.goto('/en/sea-depth/') // vite preview prerender HTML-ini yalnız sləşlə verir
    const html = await res.text()
    expect(html).toContain('abysmal sea')
    expect(html).toContain('﴿٤٠﴾')
    expect(html).toContain('Twilight zone')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      await open(page, `${base}/sea-depth`)
      expect(await serious(page, ['.sd-page']), `${base} (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/sea-depth', '/en/sea-depth', '/ar/sea-depth']) {
    await open(page, path)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0)
  }
})
