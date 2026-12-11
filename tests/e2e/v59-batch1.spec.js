// v5.9 (1-ci partiya): səcdə anı, hicri doğum günü
import { test, expect, settle, reach } from './fixtures.js'

test('Səcdə anı: səcdə ayəsində nişan, ekranda qalanda an açılır (Hisnul-Müslim duası), bir dəfə', async ({ page }) => {
  // Fatihənin 5-ci ayəsini test üçün "səcdə ayəsi" kimi işarələ (real API-də sajda sahəsi)
  await page.route(/api\.alquran\.cloud\/v1\/surah\/\d+\/editions\//, route => {
    const eds = decodeURIComponent(route.request().url().split('/editions/')[1].split('?')[0]).split(',')
    route.fulfill({ json: { code: 200, status: 'OK', data: eds.map(e => ({
      number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Faatiha', englishNameTranslation: 'The Opening', numberOfAyahs: 7, revelationType: 'Meccan',
      ayahs: Array.from({ length: 7 }, (_, i) => ({ number: i + 1, numberInSurah: i + 1, text: `[test ayə ${i + 1}]`, juz: 1, page: 1, sajda: i === 4 ? { id: 1, recommended: true, obligatory: false } : false })),
      edition: { identifier: e, language: e.split('.')[0], type: e.startsWith('ar.') ? 'quran' : 'translation', format: 'text' },
    })) } })
  })
  await page.goto('/quran/1-al-faatiha')
  await settle(page)
  const card = page.locator('#ayah-5')
  await expect(card.locator('.ayah-sajdah')).toContainText('Səcdə')
  await expect(page.locator('#ayah-4 .ayah-sajdah')).toHaveCount(0)
  await card.evaluate(el => el.scrollIntoView({ block: 'center' }))
  const m = page.getByTestId('sajdah-moment')
  await expect(m).toBeVisible({ timeout: 6000 })
  await expect(m).toContainText('1:5')
  await expect(m.locator('.sjm__ar')).toContainText('سجد وجهي')
  await expect(m.locator('.sjm__src')).toContainText('Tirmizi')
  await page.keyboard.press('Escape')
  await expect(m).toHaveCount(0)
  await page.evaluate(() => window.scrollTo(0, 0))
  await card.evaluate(el => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(2000)
  await expect(m).toHaveCount(0)
})

test('Hicri doğum günü: tarix → hicri tarix, yaşlar, növbəti doğum günü, yaddaşda qalır', async ({ page }) => {
  await page.goto('/hijri-converter')
  await settle(page)
  // DeferRender: fixtures.js → reach (kor mouse.wheel səhifə hələ qurularkən footer-ə düşə bilirdi)
  const box = await reach(page, 'hijri-birthday')
  await box.getByTestId('hbd-input').fill('1990-05-15')
  await expect(box.getByTestId('hbd-hijri')).toContainText('1410')
  await expect(box).toContainText('Hicri yaş')
  await expect(box.getByTestId('hbd-share')).toBeVisible()
  await page.reload()
  await settle(page)
  // brauzer köhnə sürüşmə mövqeyini bərpa edir; tənbəl bölmələr (footer və s.) sonra gəldiyi
  // üçün o mövqe blokdan AŞAĞI düşə bilər — reach yer tutucunu özü ekrana gətirir (mövqedən asılı deyil)
  await reach(page, box)
  await expect(box.getByTestId('hbd-hijri')).toContainText('1410', { timeout: 10000 })
})

// «Günün hekayələri» ana səhifədən çıxarıldı (2026-12-11) — eyni dördlük ən yuxarıdakı
// «Günün oxusu» blokundadır: tests/e2e/home-daily-read.spec.js
