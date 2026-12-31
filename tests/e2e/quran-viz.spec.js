// Batch Q: surə kartı (məlumatdan doğan rozet + dalğa) → surə səhifəsi (infoqrafika) → gecə səması → divar kağızı PNG
import { test, expect, settle } from './fixtures.js'

test('kart açılır, infoqrafika görünür, gecə səması divar kağızı yükləyir', async ({ page }) => {
  await page.goto('/quran')
  await settle(page)
  const card = page.locator('a.surah-card[data-n="1"]')
  await expect(card.locator('.sg')).toBeVisible()          // lazy rozet yükləndi
  await expect(card.locator('svg.sc-spark path')).toHaveCount(1)
  // Sıralama: nazil olma sırası — ilk kart Ələq (96)
  await page.locator('select.qp-juz__select').nth(1).selectOption('rev')
  await expect(page.locator('a.surah-card').first()).toHaveAttribute('data-n', '96')
  await page.locator('select.qp-juz__select').nth(1).selectOption('mushaf')

  await page.locator('a.surah-card[data-n="1"]').click()
  await expect(page).toHaveURL(/\/quran\/1-al-faatiha$/)
  const info = page.getByTestId('surah-infographic')
  await expect(info).toBeVisible()
  await expect(info.getByRole('img', { name: /Nazil olma sırası: 5 \/ 114/ })).toBeVisible()
  await expect(page.locator('.reader-header .rh-glyph .sg')).toBeVisible()

  const open = page.getByTestId('night-sky-open')
  await open.click()
  const sky = page.getByTestId('night-sky')
  await expect(sky).toBeVisible()
  await expect(sky.getByRole('button', { name: 'Bağla' })).toBeFocused()
  await expect(page.getByTestId('night-sky-status')).toHaveText('Yanan ulduzlar: 0 / 7')
  await sky.getByRole('button', { name: 'Bütün bürcü göstər' }).click()
  await expect(page.getByTestId('night-sky-status')).toContainText('Bürc tamamlandı')
  await expect(sky.getByRole('button', { name: /paylaş/i })).toHaveCount(0)   // yalnız şəxsi yükləmə
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('night-sky-phone').click()])
  expect(dl.suggestedFilename()).toBe('muslims-cc-surah-1-phone-1080x1920.png')
  await page.keyboard.press('Escape')
  await expect(sky).toHaveCount(0)
  await expect(open).toBeFocused()
})

test('surədə adı keçən yer xəritədə açılır; adı keçməyən surədə blok yoxdur', async ({ page }) => {
  // Fikstür həmişə 1-ci surəni qaytarır — burada istənilən surənin öz nömrəsi lazımdır
  await page.route(/api\.alquran\.cloud\/v1\/surah\/\d+\/editions\//, route => {
    const [, n, eds] = route.request().url().match(/surah\/(\d+)\/editions\/([^?]+)/)
    const ayahs = Array.from({ length: 4 }, (_, i) => ({ number: i + 1, numberInSurah: i + 1, text: `[test ayə ${i + 1}]`, juz: 1, page: 1 }))
    return route.fulfill({ json: { code: 200, status: 'OK', data: decodeURIComponent(eds).split(',').map(e => ({ number: Number(n), name: 'سورة', englishName: `Surah ${n}`,
      englishNameTranslation: 'Test', numberOfAyahs: 4, revelationType: 'Medinan', ayahs, edition: { identifier: e, language: e.split('.')[0], type: e.startsWith('ar.') ? 'quran' : 'translation', format: 'text' } })) } })
  })
  await page.goto('/quran/3')
  await settle(page)
  const box = page.getByTestId('surah-places')
  await expect(box).toBeVisible({ timeout: 15_000 })
  await box.getByRole('link', { name: 'Bədr' }).click()
  await expect(page).toHaveURL(/\/quran-places#badr$/)
  await expect(page.locator('[data-place="badr"]').first()).toBeVisible()
  await page.goto('/quran/112')
  await settle(page)
  await expect(page.getByTestId('surah-infographic')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId('surah-places')).toHaveCount(0)
})
