// v5.8 (5-ci partiya): "bir gün" sürüşmə hekayəsi, kart → səhifə keçidi
// (hero ulduz tozu Hero A ilə 2026-11-24-də götürüldü — bir naxış, bir hərəkət)
import { test, expect, settle, reach } from './fixtures.js'

test('Bir gün hekayəsi: sürüşdükcə addım və səma dəyişir', async ({ page }) => {
  await page.goto('/')
  await settle(page)
  // Ana səhifədə yığcam kart (2026-12-30) — tam ekran hekayə düymə ilə yerindəcə açılır
  const card = await reach(page, 'ds-card')
  await expect(card.locator('.dsc__it')).toHaveCount(5)
  await card.getByTestId('ds-open').click()
  const ds = page.locator('.ds')
  await ds.scrollIntoViewIfNeeded()
  const last = page.locator('.ds__step').last()
  await last.scrollIntoViewIfNeeded()
  await expect(ds).toHaveAttribute('data-step', '4')
  await expect(page.locator('.ds__layer--4')).toHaveClass(/is-on/)
  await expect(last.getByRole('link')).toHaveAttribute('href', /muhasabah/)
})

test('Kart → səhifə: surə kartının başlığı View Transition ilə keçir', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'yalnız masaüstü')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/quran')
  await settle(page)
  const card = page.locator('.surah-card').first()
  await card.scrollIntoViewIfNeeded()
  const vtSupported = await page.evaluate(() => typeof document.startViewTransition === 'function')
  await card.click()
  if (vtSupported) await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('qm-vt-card')), { timeout: 2000 }).toBe(true)
  await expect(page).toHaveURL(/\/quran\/1-/)
  await expect(page.locator('main h1')).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('qm-vt-card')), { timeout: 3000 }).toBe(false)
})
