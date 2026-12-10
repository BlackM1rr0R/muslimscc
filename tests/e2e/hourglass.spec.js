// /hourglass — «Qum saatı»: növbəti namaz və qalan vaxt (saat sabitdir), düymə ilə və sensorla çevirmə, sensorsuz hal;
// axe; 360px. Vaxtlar usePrayerTimes-dan — gözlənilən vaxt azTimes ilə (fixtures).
import { test, expect, settle, azTimes, expectCleanConsole } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}
async function open(page, path = '/en/hourglass') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.hgl-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('hourglass')).toBeVisible()
  return main
}

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      await open(page, `${base}/hourglass`)
      expect(await serious(page, ['.hgl-page']), `${base} (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/hourglass', '/en/hourglass', '/ar/hourglass']) {
    await open(page, path)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0)
  }
})

// 2026-12-02 14:00 Bakı: növbəti — əsr
const NOW = new Date('2026-12-02T10:00:00Z')
async function openAt(page) {
  await page.clock.setFixedTime(NOW)
  return open(page)
}

test('növbəti namaz, qalan vaxt və düymə ilə çevirmə', async ({ page, consoleProblems }) => {
  const main = await openAt(page)
  const asr = azTimes(NOW).asr
  const [h, m] = asr.split(':').map(Number)
  const left = h * 60 + m - 14 * 60
  const text = left >= 60 ? `${Math.floor(left / 60)} h ${left % 60} min left` : `${left} min left`
  await expect(main.getByTestId('hgl-next')).toHaveText(`Next prayer: Asr, ${asr}`)
  await expect(main.getByTestId('hgl-left')).toHaveText(text)
  const box = main.getByTestId('hourglass')
  await expect(box).toHaveAttribute('data-share', /^0\.\d\d$/)
  await main.getByTestId('hgl-flip').click()
  await expect(box).toHaveAttribute('data-turns', '1')
  await expect(main.getByTestId('hgl-status')).toHaveText('The glass has been turned. The time left has not changed.')
  await expect(main.getByTestId('hgl-left')).toHaveText(text)
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('sensor yalnız düymədən sonra; başıaşağı çevriləndə saat dönür', async ({ page }) => {
  // Emulyasiyada da icazə soruşulan (iOS) yol
  await page.addInitScript(() => {
    window.__asked = 0
    window.DeviceOrientationEvent = class extends Event {}
    window.DeviceOrientationEvent.requestPermission = async () => { window.__asked++; return 'granted' }
    window.__tilt = (beta) => { const e = new Event('deviceorientation'); e.beta = beta; window.dispatchEvent(e) }
  })
  const main = await openAt(page)
  const box = main.getByTestId('hourglass')
  await page.evaluate(() => window.__tilt(-80))
  await expect(box).toHaveAttribute('data-upside', 'false')
  expect(await page.evaluate(() => window.__asked)).toBe(0)
  await main.getByTestId('hgl-tilt').click()
  await expect(box).toHaveAttribute('data-tilt', 'on')
  // Ad vəziyyəti deyir («Turn off…») — aria-pressed ilə ikiqat deyilməsin
  await expect(main.getByTestId('hgl-tilt')).toHaveAccessibleName('Turn off the tilt sensor')
  await expect(main.getByTestId('hgl-tilt')).not.toHaveAttribute('aria-pressed', /.*/)
  expect(await page.evaluate(() => window.__asked)).toBe(1)
  await page.evaluate(() => window.__tilt(80))
  await expect(box).toHaveAttribute('data-tilt', 'ready')
  await page.evaluate(() => window.__tilt(-80))
  await expect(box).toHaveAttribute('data-upside', 'true')
  await page.evaluate(() => window.__tilt(70))
  await expect(box).toHaveAttribute('data-upside', 'false')
  await main.getByTestId('hgl-tilt').click()
  await expect(box).toHaveAttribute('data-tilt', 'stopped')
  await page.evaluate(() => window.__tilt(-80))
  await expect(box).toHaveAttribute('data-upside', 'false')
})

test('icazə verilməyəndə düymə qalır', async ({ page }) => {
  await page.addInitScript(() => {
    window.DeviceOrientationEvent = class extends Event {}
    window.DeviceOrientationEvent.requestPermission = async () => 'denied'
  })
  const main = await openAt(page)
  await main.getByTestId('hgl-tilt').click()
  await expect(main.getByTestId('hgl-status')).toContainText('use the button')
  await main.getByTestId('hgl-flip').click()
  await expect(main.getByTestId('hourglass')).toHaveAttribute('data-turns', '1')
})

test('namaz vaxtları səhifəsindən keçid var', async ({ page }) => {
  await page.goto('/en/prayer')
  await settle(page)
  await expect(page.getByRole('main').locator('a[href="/en/hourglass"]').first()).toBeAttached()
})
