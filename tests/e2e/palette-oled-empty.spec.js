// ═══════════════════════════════════════════════════════
// Rəng palitrası + OLED qara (components/theme/PalettePicker.jsx, utils/palette.js):
// əlçatanlıq panelində seçilir, yaddaşda qalır, yenidən açılışda ilk kadrdan
// (index.html skripti) tətbiq olunur; panel axe ilə (işıqlı/tünd, ərəbcə RTL).
// Mehrab tağı (.ui-arch) və boş vəziyyət illüstrasiyası (EmptyState).
// ═══════════════════════════════════════════════════════
import AxeBuilder from '@axe-core/playwright'
import { test, expect, settle } from './fixtures.js'

async function openPanel(page) {
  await page.locator('.qm-dock-toggle').click()
  await page.getByRole('menuitem', { name: /Əlçatanlıq|Accessibility|إمكانية الوصول/ }).click()
  const dialog = page.locator('.a11y-panel[role="dialog"]')
  await expect(dialog).toBeVisible()
  return dialog
}

test('palitra seçilir, saxlanır və yenidən açılışda ilk kadrdan tətbiq olunur', async ({ page, isMobile }) => {
  test.skip(isMobile, 'dok yalnız geniş ekranda')
  await page.addInitScript(() => { try { if (!localStorage.getItem('muslim_cc_theme')) localStorage.setItem('muslim_cc_theme', 'light') } catch { /* */ } })
  await page.goto('/about')
  await settle(page)
  await expect(page.locator('h1').first()).toBeVisible()
  const dialog = await openPanel(page)
  const picker = dialog.getByTestId('palette-picker')
  await expect(picker.getByRole('button', { name: 'Zümrüd' })).toHaveAttribute('aria-pressed', 'true')

  const iznik = picker.getByRole('button', { name: 'İznik' })
  await iznik.click()
  await expect(iznik).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'iznik')
  expect(await page.evaluate(() => localStorage.getItem('muslim_cc_palette'))).toBe('iznik')
  // Tokenlər dəyişib (brend kobalt)
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand').trim())).toBe('#1b4fa0')

  // OLED — yalnız tünd rejimdə fərq edir; açar saxlanır
  const oled = dialog.getByTestId('palette-oled')
  await oled.click()
  await expect(oled).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-oled', '')

  // Yenidən açılış: atributlar React-dan əvvəl (inline skript) qoyulur
  await page.reload({ waitUntil: 'commit' })
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-palette'))
  expect(await page.evaluate(() => document.documentElement.getAttribute('data-palette'))).toBe('iznik')

  // Tünd + OLED: fon tam qara, brauzer zolağı da
  await settle(page)
  await page.evaluate(() => { localStorage.setItem('muslim_cc_theme', 'dark') })
  await page.reload()
  await settle(page)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(0, 0, 0)')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#000000')

  // Standarta qayıdış
  const d2 = await openPanel(page)
  await d2.getByTestId('palette-picker').getByRole('button', { name: 'Zümrüd' }).click()
  await expect(page.locator('html')).not.toHaveAttribute('data-palette', /.*/)
  expect(await page.evaluate(() => localStorage.getItem('muslim_cc_palette'))).toBeNull()
})

for (const [url, theme] of [['/about', 'light'], ['/ar/about', 'dark']]) {
  test(`axe: ${url} ${theme} — palitra seçicisi`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'dok yalnız geniş ekranda')
    await page.addInitScript(([t]) => { try { localStorage.setItem('muslim_cc_theme', t); localStorage.setItem('muslim_cc_palette', 'samarkand') } catch { /* */ } }, [theme])
    await page.goto(url)
    await settle(page)
    await expect(page.locator('h1').first()).toBeVisible()
    const dialog = await openPanel(page)
    await expect(dialog.getByTestId('palette-picker').locator('[data-palette-id="samarkand"]')).toHaveAttribute('aria-pressed', 'true')
    if (url.startsWith('/ar')) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    const { violations } = await new AxeBuilder({ page }).include('.a11y-panel')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze()
    expect(violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
      .flatMap(v => v.nodes.map(n => `${v.id} · ${n.target.join(' ')}`))).toEqual([])
  })
}

test('mehrab tağı: namaz kartı tağlıdır, 360px-də başlıq kəsilmir', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/en/prayer')
  await settle(page)
  const card = page.locator('.pp-times.ui-arch')
  await expect(card).toBeVisible()
  const mask = await card.evaluate((el) => getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage)
  expect(mask).toContain('data:image/svg+xml')
  // Başlıq tağın altında başlayır (künclərdə kəsilmir) və kartdan daşmır
  const [c, h] = await Promise.all([card.boundingBox(), card.locator('.pp-times-title').boundingBox()])
  const rise = await card.evaluate((el) => parseFloat(getComputedStyle(el).paddingTop))
  expect(rise).toBeGreaterThanOrEqual(13)
  expect(h.y - c.y).toBeGreaterThanOrEqual(rise)
  expect(h.x + h.width).toBeLessThanOrEqual(c.x + c.width + 0.5)
})

test('boş vəziyyət: həndəsi illüstrasiya, mətn oxunur, illüstrasiya gizlidir', async ({ page }) => {
  await page.goto('/en/sadaqah-jariyah')
  await settle(page)
  const empty = page.getByTestId('jrj-empty')
  await expect(empty).toBeVisible()
  await expect(empty).toContainText('No entries yet.')
  await expect(empty.locator('.es-art')).toHaveAttribute('aria-hidden', 'true')
  // Testlərdə hərəkət azaldılıb — sonsuz fırlanma yoxdur
  expect(await empty.locator('.es-art__rot').evaluate((el) => getComputedStyle(el).animationIterationCount)).not.toBe('infinite')
})
