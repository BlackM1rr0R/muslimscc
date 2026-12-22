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

test('/ja/hadith/2: faylı hələ olmayan dil — əvvəlki kimi ingiliscə AI tərcüməsi, ingiliscə etiket', async ({ page }) => {
  test.skip(fs.existsSync('public/data/hadith-mt/ja.json'), 'ja artıq tərcümə olunub')
  await page.goto('/ja/hadith/2')
  await settle(page)
  await expect(page.getByTestId('hadith-focus').getByTestId('hadith-mt')).toHaveText('AI translation — the Arabic is the original')
})

test('əlavə dildə hədis səhifəsi noindex (AI tərcüməsi indekslənmir), canonical /en', async ({ page }) => {
  await page.goto('/fr/hadith/8')
  await settle(page)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://muslims.cc/en/hadith/8')
})
