// /quran — «Neçə dəqiqəniz var?»: siyahı təxmini oxu müddəti ilə süzülür, surə oxuyucuda açılır (utils/surahMinutes)
import { test, expect, settle } from './fixtures.js'

const LIST = [
  [1, 'Al-Faatiha', 'The Opening', 7, 'Meccan'], [2, 'Al-Baqara', 'The Cow', 286, 'Medinan'],
  [67, 'Al-Mulk', 'The Sovereignty', 30, 'Meccan'], [93, 'Ad-Dhuhaa', 'The Morning Hours', 11, 'Meccan'], [112, 'Al-Ikhlaas', 'Sincerity', 4, 'Meccan'],
].map(([number, englishName, englishNameTranslation, numberOfAyahs, revelationType]) => ({ number, name: 'سُورَةُ', englishName, englishNameTranslation, numberOfAyahs, revelationType }))

test('10 dəqiqə → sığan surələr, ən yaxını əvvəl; Bəqərə yoxdur; seçim ləğv olunur', async ({ page }) => {
  await page.route(/api\.alquran\.cloud\/v1\/surah\/?(\?.*)?$/, (route) => route.fulfill({ json: { code: 200, status: 'OK', data: LIST } }))
  await page.goto('/quran')
  await settle(page)
  const cards = page.locator('.surah-grid .surah-card')
  await expect(cards).toHaveCount(5)
  const select = page.getByTestId('qp-minutes')
  await select.selectOption('10')
  await expect(cards).toHaveCount(4)
  await expect(cards.first()).toHaveAttribute('data-n', '67')
  await expect(cards.first()).toContainText('≈ 7 dəq')
  await expect(page.getByTestId('minutes-note')).toContainText('təxminidir')
  await select.selectOption('2')
  await expect(cards).toHaveCount(3)
  await select.selectOption('0')
  await expect(cards).toHaveCount(5)
  await expect(page.getByTestId('minutes-note')).toHaveCount(0)
  await select.selectOption('10')
  await expect(cards).toHaveCount(4)
  await cards.first().click()
  await expect(page).toHaveURL(/\/quran\/67/)
})
