// ═══════════════════════════════════════════════════════
// v7.4 /qibla: ekrana baxmadan qiblə (components/QiblaFinder) və «Məkkənin üstündə səma» (components/MakkahSky)
//   sensor saxtadır (deviceorientationabsolute əl ilə), titrəmə qeyd olunur, saat sabitdir
// ═══════════════════════════════════════════════════════
import AxeBuilder from '@axe-core/playwright'
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

test.use({ geolocation: { latitude: 40.4093, longitude: 49.8671 }, permissions: ['geolocation'] })

const orient = (page, heading) => page.evaluate((h) => {
  for (let i = 0; i < 6; i++) window.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'), { alpha: (360 - h) % 360, beta: 0, gamma: 0, absolute: true }))
}, heading)

test('səsli bələdçi: dönmə istiqamətini deyir, tuşlananda «üz tutmusunuz», vərəq gizlənəndə dayanır', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'yalnız toxunma ekranı (kompas sensoru)')
  await page.addInitScript(() => {
    window.__vib = []
    navigator.vibrate = (p) => { window.__vib.push(p); return true }
    // Chromium-un mobil emulyasiyasında da requestPermission var (iOS axını) — icazə verilmiş kimi
    if (window.DeviceOrientationEvent) window.DeviceOrientationEvent.requestPermission = async () => 'granted'
  })
  await page.goto('/qibla')
  await settle(page)
  const deg = Number(await page.locator('.qibla-angle-val [data-count]').getAttribute('data-count'))
  const finder = page.getByTestId('qibla-finder')
  await expect(finder).toBeVisible()
  const btn = finder.getByTestId('qfind-toggle')
  await expect(btn).toHaveText(/Səsli bələdçini başlat/)
  await btn.click()
  await expect(btn).toHaveText(/dayandır/)
  // İcazədən sonra sensor dinlənilir — qiblə 40° sağda olan istiqamət
  await orient(page, (deg - 40 + 360) % 360)
  const say = finder.getByTestId('qfind-say')
  await expect(say).toHaveAttribute('role', 'status')
  // Qiblə 40° sağda
  await expect(say).toHaveText('40° sağa dönün', { timeout: 5000 })
  await expect(finder).not.toContainText('Kompasa icazə verilmədi')
  await expect.poll(() => page.evaluate(() => window.__vib.length)).toBeGreaterThan(0)
  // Düz qibləyə
  await orient(page, deg)
  await expect(say).toHaveText('Qibləyə üz tutmusunuz', { timeout: 5000 })
  await expect.poll(() => page.evaluate(() => window.__vib.some(p => p >= 300))).toBe(true)
  // Qiblə arxada
  await orient(page, (deg + 180) % 360)
  await expect(say).toContainText('arxanızdadır', { timeout: 5000 })
  // Vərəq gizləndi — bələdçi dayanır
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(btn).toHaveText(/başlat/)
})

test('sensor yoxdursa: telefon lazım olduğunu deyir, ulduz üsuluna aparır', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'masaüstü — kompas sensoru yoxdur')
  await page.goto('/qibla')
  await settle(page)
  const finder = page.getByTestId('qibla-finder')
  await expect(finder.getByTestId('qfind-nosensor')).toBeVisible({ timeout: 8000 })
  await expect(finder).toContainText('telefon lazımdır')
  await finder.getByTestId('qfind-alt-stars').click()
  await expect(page.getByTestId('qb-tab-sky')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('star-qibla')).toBeVisible({ timeout: 10000 })
})

test('Məkkənin üstündə səma: rəsdül-qiblə anında kölgə yoxdur, Məkkə vaxtı və növbəti namaz', async ({ page }) => {
  // 28 may 2027, 09:18 UTC = 12:18 Məkkə — Günəş Kəbənin düz üstündədir
  await page.clock.setFixedTime(new Date('2027-05-28T09:18:00Z'))
  await page.goto('/qibla#makkah-sky')
  await settle(page)
  const sky = page.getByTestId('makkah-sky')
  await expect(sky.getByTestId('mks-time')).toContainText('12:18', { timeout: 10000 })
  await expect(sky).toHaveAttribute('data-phase', 'day')
  await expect(sky.getByTestId('mks-next')).toContainText('Əsr')
  await expect(sky.getByTestId('mks-shadow-txt')).toContainText('düz başın üstündədir')
  await expect(sky.getByTestId('mks-sun')).toBeVisible()
})

test('Məkkənin üstündə səma: gecə — kölgə yoxdur, Ay və ulduzlar', async ({ page }) => {
  // 23:00 Məkkə
  await page.clock.setFixedTime(new Date('2027-05-28T20:00:00Z'))
  await page.goto('/qibla#makkah-sky')
  await settle(page)
  const sky = page.getByTestId('makkah-sky')
  await expect(sky).toHaveAttribute('data-phase', 'night', { timeout: 10000 })
  await expect(sky.getByTestId('mks-shadow-txt')).toContainText('Günəş üfüqün altındadır')
  await expect(sky.getByTestId('mks-next')).toContainText('Sübh')
  await expect(sky.getByTestId('mks-next')).toContainText('sabah')
  await expect(sky.getByTestId('mks-star').first()).toBeAttached()
  await expect(sky.getByTestId('mks-moon-txt')).not.toBeEmpty()
})

const axeBad = async (page, sel) => {
  const { violations } = await new AxeBuilder({ page }).include(sel)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious').flatMap(v => v.nodes.map(n => `${v.id} · ${n.target.join(' ')}`))
}

for (const theme of ['light', 'dark']) {
  test(`əlçatanlıq: səsli bələdçi və Məkkə səması (${theme})`, async ({ page, consoleProblems }) => {
    await page.clock.setFixedTime(new Date('2027-05-28T19:30:00Z'))
    await page.emulateMedia({ colorScheme: theme })
    await page.goto('/qibla')
    await settle(page)
    const finder = page.getByTestId('qibla-finder')
    await expect(finder).toBeVisible()
    expect(await axeBad(page, '[data-testid=qibla-finder]')).toEqual([])
    await page.getByTestId('qb-tab-sky').click()
    const sky = page.getByTestId('makkah-sky')
    await expect(sky.getByTestId('mks-time')).toBeVisible({ timeout: 10000 })
    expect(await axeBad(page, '[data-testid=makkah-sky]')).toEqual([])
    expectCleanConsole(consoleProblems)
  })
}
