// ═══════════════════════════════════════════════════════
// 50-ci dövrə — Ramazan alətləri
//   • /last-ten-nights: gecə məğriblə başlayır, sübhə geri sayım; gündüz başlama vaxtı
//   • /ramadan: iftar ekranı (geri sayım → məğribdə dua, ekran kilidi rədd ediləndə də işləyir), fitrə keçidi
//   • /zakat: ərzağı almağın dəyəri — yalnız istifadəçi qiymət yazandan sonra
//   • təbrik kartı bayramdan əvvəl /ramadan və /calendar-dan açılır; ana səhifənin bayram kartı, zolaq yoxdur
//   • axe (açıq + tünd), ərəbcə RTL, 390px-də üfüqi daşma yoxdur
// Saat sabitdir (page.clock), Bakı vaxtı (+04:00) ilə yazılır. Yeni /api yoxdur.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, BAKU, expectCleanConsole } from './fixtures.js'
import { computeTimes } from '../../src/utils/prayCalc.js'

const at = (iso) => new Date(`${iso}+04:00`)
const times = (year, month, day) => computeTimes({ year, month, day }, BAKU.lat, BAKU.lng, 4)
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

async function serious(page, sel) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).include(sel).analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious').flatMap(v => v.nodes.map(n => `${v.id} · ${n.target.join(' ')}`))
}

test.beforeEach(async ({ page }) => {
  // İmsakiyyə: şəbəkə yoxdur — Azərbaycan cədvəli yerli hesabdan qurulur
  await page.route(/api\.aladhan\.com\/v1\/hijriCalendar\//, (r) => r.abort())
})

test('son 10 gecə: məğribdən əvvəl başlama vaxtı, gecə davam edəndə sübhə geri sayım', async ({ page }) => {
  await page.clock.setFixedTime(at('2027-02-28T12:00:00'))
  await page.goto('/en/last-ten-nights')
  await settle(page)
  await expect(page.getByTestId('rpp-nights-status')).toContainText('Tonight: Night 22')
  await expect(page.getByTestId('rpp-night-starts')).toContainText(`Maghrib: ${times(2027, 2, 28).maghrib}`)
  await expect(page.getByTestId('rpp-night-clock')).toHaveCount(0)

  // 04:30 — köhnə 04:00 həddindən sonra, sübhdən əvvəl: hələ 21-ci gecədir
  await page.clock.setFixedTime(at('2027-02-28T04:30:00'))
  await page.reload()
  await settle(page)
  await expect(page.getByTestId('rpp-nights-status')).toContainText('Tonight: Night 21')
  const c = page.getByTestId('rpp-night-clock')
  await expect(c).toContainText(`Fajr: ${times(2027, 2, 28).fajr}`)
  await expect(c.getByRole('timer', { name: 'Time left until Fajr' })).toHaveText(/^0[01]:\d\d:\d\d$/)
})

test('iftar ekranı: geri sayım, rədd edilən ekran kilidi, məğribdə mənbəli dua, Esc fokusu qaytarır', async ({ page, consoleProblems }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: () => Promise.reject(new DOMException('no', 'NotAllowedError')) } })
  })
  await page.clock.setFixedTime(at('2027-02-10T15:00:00'))
  await page.goto('/en/ramadan')
  await settle(page)
  const open = page.getByTestId('iftar-screen-open')
  await open.click()
  const dlg = page.getByRole('dialog', { name: 'Iftar screen' })
  await expect(dlg.getByTestId('iftar-count')).toHaveText(/^0\d:\d\d:\d\d$/)
  await expect(dlg).toContainText(times(2027, 2, 10).maghrib)
  await expect(dlg).toContainText('extend the screen timeout')
  await expect(dlg.getByTestId('iftar-dua')).toHaveCount(0)

  const [h, m] = times(2027, 2, 10).maghrib.split(':')
  await page.clock.setFixedTime(at(`2027-02-10T${h}:${m}:05`))
  await expect(dlg.getByTestId('iftar-dua')).toContainText('ذَهَبَ الظَّمَأُ')
  await expect(dlg.getByTestId('iftar-dua')).toContainText('Abu Dawud 2357')
  await expect(dlg.getByRole('status')).toHaveText('It is time for iftar')

  await dlg.getByTestId('iftar-close').click()
  await expect(dlg).toHaveCount(0)
  await page.waitForFunction(() => !history.state?.qmOverlay)
  await expect(open).toBeFocused()
  expectCleanConsole(consoleProblems)
})

test('fitrə: İmsakiyyədən keçid, qiymət yazılmayınca məbləğ yoxdur', async ({ page }) => {
  await page.goto('/en/ramadan')
  await settle(page)
  await page.getByTestId('rp-tools').getByRole('link').click()
  await expect(page).toHaveURL(/\/en\/zakat#zakat-fitr$/)
  const people = page.getByLabel('Number of family members')
  await expect(people).toBeInViewport()
  await expect(page.getByTestId('fitr-cost')).toHaveCount(0)
  await people.fill('4')
  await page.getByLabel(/Local price of 1 kg/).fill('2,5')
  await expect(page.getByTestId('fitr-cost')).toContainText('30.00')
})

test('təbrik kartı: 24-də yoxdur, Ramazanın 25-dən İmsakiyyə və Təqvimdən açılır', async ({ page }) => {
  await page.clock.setFixedTime(at('2027-03-03T12:00:00'))   // 24 Ramazan 1448
  await page.goto('/en/ramadan')
  await settle(page)
  await expect(page.getByTestId('iftar-screen-open')).toBeVisible()
  await expect(page.getByTestId('eid-cta')).toHaveCount(0)
  await page.clock.setFixedTime(at('2027-03-04T12:00:00'))
  for (const path of ['/en/ramadan', '/en/calendar']) {
    await page.goto(path)
    await settle(page)
    const cta = page.getByTestId('eid-cta')
    await expect(cta).toContainText('Eid al-Fitr')
    await cta.click()
    await expect(page.getByTestId('eid-modal')).toContainText('Ibn Mas‘ud')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('eid-modal')).toHaveCount(0)
    await expect(cta).toBeFocused()
  }
  await expect(page.getByTestId('eid-bar')).toHaveCount(0)
})

test('ana səhifə: bayram kartı axındadır, zolaq yoxdur; adi gündə kart yoxdur', async ({ page }) => {
  await page.goto('/en?eid=fitr')
  await settle(page)
  const card = page.getByTestId('eid-home')
  await expect(card.getByTestId('eid-sunnahs').getByRole('listitem')).toHaveCount(5)
  await expect(card.getByTestId('eid-lesson')).toHaveAttribute('href', '/en/learn/eid-prayer')
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('eid-mode'))).toBe(true)
  await expect(page.getByTestId('eid-bar')).toHaveCount(0)
  await card.getByTestId('eid-open').click()
  await expect(page.getByTestId('eid-modal')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card.getByTestId('eid-open')).toBeFocused()

  await page.clock.setFixedTime(at('2027-01-15T12:00:00'))
  await page.goto('/en')
  await settle(page)
  await expect(page.getByTestId('home-sections')).toBeAttached()
  await expect(page.getByTestId('eid-home')).toHaveCount(0)
})

for (const theme of ['light', 'dark']) {
  test(`a11y və 390px (${theme}): ingiliscə + ərəbcə`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: 390, height: 780 })
    await page.addInitScript((th) => localStorage.setItem('muslim_cc_theme', th), theme)
    await page.clock.setFixedTime(at('2027-03-05T22:00:00'))
    for (const base of ['/en', '/ar']) {
      await page.goto(`${base}/last-ten-nights`)
      await settle(page)
      await expect(page.getByTestId('rpp-night-clock')).toBeVisible()
      expect(await overflow(page), `${base} nights`).toBeLessThanOrEqual(1)
      expect(await serious(page, '.rpp-nstatus'), `${base} nights`).toEqual([])

      await page.goto(`${base}/ramadan`)
      await settle(page)
      await expect(page.getByTestId('eid-cta')).toBeVisible()
      expect(await overflow(page), `${base} ramadan`).toBeLessThanOrEqual(1)
      expect(await serious(page, '[data-testid="rp-tools"]'), `${base} tools`).toEqual([])
      await page.getByTestId('iftar-screen-open').click()
      await expect(page.getByTestId('iftar-dua')).toBeVisible()
      expect(await serious(page, '.ifs'), `${base} iftar`).toEqual([])
      expect(await page.locator('.ifs').evaluate(el => el.scrollWidth - el.clientWidth), `${base} iftar`).toBeLessThanOrEqual(1)
      await page.getByTestId('iftar-close').click()
      await expect(page.getByTestId('iftar-screen')).toHaveCount(0)
      await page.waitForFunction(() => !history.state?.qmOverlay)

      await page.goto(`${base}?eid=adha`)
      await settle(page)
      await expect(page.getByTestId('eid-sunnahs')).toBeVisible()
      expect(await overflow(page), `${base} home`).toBeLessThanOrEqual(1)
      expect(await serious(page, '.eid-home'), `${base} home`).toEqual([])
    }
  })
}
