// 2026-12-26: /hadith-sources — «Hədislərin mənbələri» (sahibin qərarı: kartlarda mənbə sətri yox, hamısı bir səhifədə).
// Səhifə az / en / ar-da açılır, HadeethEnc.com keçidi və versiyalar siyahısı var, 320px-də üfüqi daşma yoxdur.
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

async function open(page, path, h1) {
  await page.goto(path)
  await settle(page)
  await expect(page.getByRole('heading', { level: 1, name: h1 })).toBeVisible({ timeout: 15_000 })
}

const CASES = [
  { path: '/hadith-sources', h1: 'Hədislərin mənbələri', ver: '1.31.0', dir: 'ltr' },
  { path: '/en/hadith-sources', h1: 'Hadith sources', ver: '1.25.0', dir: 'ltr' },
  { path: '/ar/hadith-sources', h1: 'مصادر الأحاديث', ver: '2.25.0', dir: 'rtl' },
]

for (const c of CASES) {
  test(`${c.path}: HadeethEnc keçidi, versiyalar, RTL`, async ({ page, consoleProblems }) => {
    await open(page, c.path, c.h1)
    await expect(page.locator('html')).toHaveAttribute('dir', c.dir)
    const he = page.getByTestId('hs-he')
    await expect(he.locator('a[href="https://hadeethenc.com/"]').first()).toBeVisible()
    await expect(he.locator('a[href="https://hadeethenc.com/"]').first()).toHaveAttribute('rel', /noopener/)
    const vers = page.getByTestId('hs-versions')
    await expect(vers.locator('li')).toHaveCount(49)
    await expect(vers).toContainText(c.ver)
    // URL-in dili siyahıda seçilib (ərəbcədə versiya yoxdur — əsli ərəbcədir)
    if (c.dir === 'ltr') await expect(vers.locator('li.is-current')).toHaveCount(1)
    await expect(page.getByTestId('hs-arabic').locator('a[href="https://github.com/fawazahmed0/hadith-api"]').first()).toBeVisible()
    await expect(page.getByTestId('hs-ai-langs').locator('li')).toHaveCount(48)
    expectCleanConsole(consoleProblems)
  })
}

test('/hadith-sources: 320px-də üfüqi daşma yoxdur (az, en, ar)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  for (const c of CASES) {
    await open(page, c.path, c.h1)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, c.path).toBeLessThanOrEqual(0)
  }
})
