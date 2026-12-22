// Hədislərin AI tərcüməsi — II mərhələ: əlavə dildə hədis həmin dilin öz AI tərcüməsi ilə, öz dilində etiketlə
// (sahibin qərarı 2026-12-14; public/data/hadith-mt/<dil>.json). Səhifə noindex qalır.
import fs from 'node:fs'
import { test, expect, expectCleanConsole, settle } from './fixtures.js'

const de = JSON.parse(fs.readFileSync('public/data/hadith-mt/de.json', 'utf8'))

test('/de/hadith/2: almanca AI tərcüməsi, almanca etiket, noindex', async ({ page, consoleProblems }) => {
  await page.goto('/de/hadith/2')
  await settle(page)
  const f = page.getByTestId('hadith-focus')
  await expect(f).toBeVisible()
  await expect(f).toContainText(de.t['2'])
  await expect(f.getByTestId('hadith-mt')).toHaveText(de.label)
  await expect(f.getByTestId('hadith-mt')).toHaveAttribute('lang', 'de')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  expectCleanConsole(consoleProblems)
})

for (const l of ['ja', 'ug']) {
  test(`/${l}/hadith/2: son partiyanın dili — öz AI tərcüməsi, öz dilində etiket`, async ({ page }) => {
    const mt = JSON.parse(fs.readFileSync(`public/data/hadith-mt/${l}.json`, 'utf8'))
    await page.goto(`/${l}/hadith/2`)
    await settle(page)
    const f = page.getByTestId('hadith-focus')
    await expect(f).toContainText(mt.t['2'])
    await expect(f.getByTestId('hadith-mt')).toHaveText(mt.label)
    await expect(f.getByTestId('hadith-mt')).toHaveAttribute('lang', l)
  })
}

test('əlavə dildə hədis səhifəsi noindex (AI tərcüməsi indekslənmir), canonical /en', async ({ page }) => {
  await page.goto('/fr/hadith/8')
  await settle(page)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://muslims.cc/en/hadith/8')
})
