// v6.4: Əsrin kölgəsi (/prayer), Quranın mozaikası (/quran)
import { test, expect, settle, reach, openQuranMore } from './fixtures.js'

const scrollTo = (page, loc) => reach(page, loc)

test('Əsrin kölgəsi: əsr 1× anında kölgə günorta kölgəsi + 1 boy, 2× sonra', async ({ page }) => {
  await page.goto('/prayer')
  await settle(page)
  const sec = page.getByTestId('asr-shadow')
  await scrollTo(page, sec)
  await expect(sec.getByTestId('ash-asr1')).toHaveText(/^\d{2}:\d{2}$/)
  await sec.getByTestId('ash-go1').click()
  await expect(sec.getByTestId('ash-time')).toHaveText(await sec.getByTestId('ash-asr1').innerText())
  await expect(sec.getByTestId('ash-state')).toContainText('əsr vaxtı (1×)')
  const [a1, a2] = [await sec.getByTestId('ash-asr1').innerText(), await sec.getByTestId('ash-asr2').innerText()]
  expect(a2 > a1).toBe(true)
  // 2026-12-24 (sahibin qərarı): Əbu Davud 393-ün heç bir dildə tərcüməsi yoxdur — az-da göstərilmir (yalnız /ar-da)
  await expect(sec).not.toContainText('Əbu Davud 393')
  await expect(sec.locator('svg[role=img]')).toBeVisible()
})

test('Quranın mozaikası: görünüşlər, ən uzun ayə, səcdə siyahısı, ayəni aç', async ({ page }) => {
  await page.goto('/quran')
  await settle(page)
  await openQuranMore(page)
  const m = page.getByTestId('quran-mosaic')
  await scrollTo(page, m)
  await expect(m.getByTestId('qmo-canvas')).toBeVisible()
  await m.getByTestId('qmo-mode-length').click()
  await m.getByTestId('qmo-longest').locator('button').first().click()
  await expect(m.getByTestId('qmo-info')).toContainText('2:282')
  await expect(m.getByTestId('qmo-info')).toContainText('129')
  await m.getByTestId('qmo-mode-sajdah').click()
  await expect(m.getByTestId('qmo-sajdah-list').locator('li')).toHaveCount(15)
  await m.getByTestId('qmo-sajdah-list').locator('button').last().click()
  await expect(m.getByTestId('qmo-info')).toContainText('96:19')
  await m.getByTestId('qmo-open').click()
  await expect(page).toHaveURL(/\/quran\/96/)
})
