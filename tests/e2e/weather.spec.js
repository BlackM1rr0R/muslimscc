// ═══════════════════════════════════════════════════════
// Hava + dua (components/home/WeatherDua) — ana səhifə
//   • aydın hava — kart yoxdur, html[data-weather] yoxdur
//   • yağış (Open-Meteo kodu 61) — hero effekti + Hisnul-Müslimin yağış duası (fəsil 65)
//   • bağla — bu gün üçün gizlənir
// ═══════════════════════════════════════════════════════
import { test, expect, settle } from './fixtures.js'

test('aydın havada kart göstərilmir', async ({ page }) => {
  await page.goto('/')
  await settle(page)
  await page.waitForTimeout(1500)
  await expect(page.getByTestId('weather-dua')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.dataset.weather || '')).toBe('')
})

test('yağışda: dua kartı Hisnul-Müslimdən, bağlananda gizlənir', async ({ page }) => {
  await page.route(/api\.open-meteo\.com\/v1\/forecast/, route => route.fulfill({ json: { current: { weather_code: 61, wind_speed_10m: 8, temperature_2m: 9 } } }))
  await page.goto('/')
  await settle(page)
  const c = page.getByTestId('weather-dua')
  await expect(c).toBeVisible({ timeout: 10000 })
  await expect(c).toContainText('yağış yağır')
  await expect(c.locator('.wxd__ar')).toContainText('اللهم صيباً نافعاً')
  await expect(c).toContainText('Buxari')
  await expect(c.getByRole('link')).toHaveAttribute('href', /hisnul-muslim#hs-65$/)
  expect(await page.evaluate(() => document.documentElement.dataset.weather)).toBe('rain')
  // Yağış canvas-dadır (hero + kart), təkrarlanan CSS naxışı yoxdur
  await expect(page.getByTestId('hero-weather')).toHaveAttribute('data-kind', 'rain')
  await expect(page.getByTestId('card-drops')).toHaveCount(1)   // namaz kartının kənarında damcılar
  await expect(page.getByTestId('hero-clouds')).toHaveAttribute('data-amount', /^(0\.[89]|1)/)
  expect(await page.locator('.hp-wx').evaluate(el => getComputedStyle(el).backgroundImage)).toBe('none')
  await c.getByRole('button').click()
  await expect(c).toHaveCount(0)
  await page.reload()
  await settle(page)
  await page.waitForTimeout(1500)
  await expect(page.getByTestId('weather-dua')).toHaveCount(0)
})

test('buludlar hava məlumatındakı örtüyə uyğundur; yağış kəsəndən sonra alçaq günəşdə göy qurşağı', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-31T14:00:00+04:00'))   // Bakı, qış: günəş ~20°
  await page.route(/api\.open-meteo\.com\/v1\/forecast/, route => route.fulfill({ json: { current: { weather_code: 2, wind_speed_10m: 8, temperature_2m: 9, cloud_cover: 45 }, hourly: { precipitation: [1.2, 0] } } }))
  await page.goto('/')
  const sky = page.getByTestId('hero-clouds')
  await expect(sky).toHaveAttribute('data-amount', '0.45', { timeout: 15000 })
  await expect(sky).toHaveAttribute('data-rainbow', '1')
  await expect(page.getByTestId('weather-dua')).toHaveCount(0)
  await expect(page.getByTestId('card-drops')).toHaveCount(0)
})
