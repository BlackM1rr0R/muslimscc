// «Günəşi sürüşdür» (ana səhifə hero-su), kart → səhifə keçidi (RELATED + kafellər), «Mənim ayım» hekayəsi
import { test, expect, settle } from './fixtures.js'

const NOON = '2026-06-10T13:30:00+04:00'

test.describe('Günəşi sürüşdür', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(NOON))
    await page.goto('/')
    await settle(page)
    await expect(page.getByTestId('sun-drag')).toBeAttached({ timeout: 15_000 })
  })
  const slider = (page) => page.getByTestId('sun-drag').locator('input[type="range"]')
  const state = (page) => page.evaluate(() => ({
    sky: document.documentElement.dataset.sky, theme: document.documentElement.dataset.theme,
    store: JSON.stringify(Object.keys(localStorage).filter(k => /theme/i.test(k)).map(k => [k, localStorage.getItem(k)])),
    card: [...document.querySelectorAll('.hp-pr-tm')].map(e => e.textContent).join('|'),
  }))

  test('klaviatura: Home/End səmanı dəyişir, etiket «Önizləmə» deyir; Esc real vaxta qaytarır; vaxtlar və tema dəyişmir', async ({ page }) => {
    const before = await state(page)
    const s = slider(page)
    await s.focus()
    await expect(s).toHaveAttribute('aria-valuetext', /^İndi: 13:30/)
    await page.keyboard.press('End')
    await expect(s).toHaveAttribute('aria-valuetext', /^Önizləmə: .*İşa vaxtı/)
    await expect(page.getByTestId('sun-preview')).toContainText('Önizləmə')
    await expect(page.locator('.psky.hp-sky')).toHaveAttribute('data-period', 'night')
    await expect(page.locator('html')).toHaveAttribute('data-sky', 'night')
    const mid = await state(page)
    expect(mid.card).toBe(before.card)
    expect(mid.theme).toBe(before.theme)
    expect(mid.store).toBe(before.store)
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('sun-preview')).toHaveCount(0)
    await expect(page.locator('html')).toHaveAttribute('data-sky', before.sky)
    await expect(page.locator('html')).not.toHaveAttribute('data-sky-real', /.*/)
  })

  test('«İndi» düyməsi qaytarır, fokus sürüşdürgəcdə qalır', async ({ page }) => {
    const s = slider(page)
    await s.focus()
    await page.keyboard.press('Home')
    await page.getByTestId('sun-preview').getByRole('button', { name: 'İndi' }).click()
    await expect(page.getByTestId('sun-preview')).toHaveCount(0)
    await expect(s).toBeFocused()
  })

  test('siçan: günəşi tutub sürüşdürmək səmanı dəyişir, buraxanda qayıdır', async ({ page, isMobile }) => {
    test.skip(isMobile, 'yalnız kompüter')
    const layer = await page.getByTestId('sun-drag').boundingBox()
    const knob = await page.locator('.hp-sunctl__knob').boundingBox()
    const y = knob.y + knob.height / 2
    await page.mouse.move(knob.x + knob.width / 2, y)
    await page.mouse.down()
    await page.mouse.move(layer.x + layer.width * 0.97, y, { steps: 6 })
    await expect(page.getByTestId('sun-preview')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-sky', /isha|maghrib/)
    await page.mouse.up()
    await expect(page.getByTestId('sun-preview')).toHaveCount(0)
  })

  test('hero düymələri bağlanmır; şaquli sürüşmə brauzerdədir; 360px-də üfüqi sürüşmə yoxdur', async ({ page }) => {
    await expect(page.locator('.hp-hero')).toHaveCSS('touch-action', /pan-y/)
    await slider(page).focus()
    await page.keyboard.press('Home')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
    await page.keyboard.press('Escape')
    await page.locator('.hp-hero-btns .ui-btn').first().click()
    await expect(page).toHaveURL(/\/prayer/)
    await expect(page.locator('html')).not.toHaveAttribute('data-sky-real', /.*/)
  })
})

test.describe('kart → səhifə', () => {
  test.use({ reducedMotion: 'no-preference' })
  const watch = (page) => page.evaluate(() => {
    window.__vt = 0; window.__names = 0
    const o = document.startViewTransition?.bind(document)
    if (o) {
      document.startViewTransition = (...a) => {
        window.__vt++
        window.__names = Math.max(window.__names, document.querySelectorAll('[style*="view-transition-name: qm-card"]').length)
        return o(...a)
      }
    }
    new MutationObserver(() => { if (document.querySelector('main h1[data-vt-flip]')) window.__flip = true })
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-vt-flip'] })
  })

  for (const [name, url, sel] of [['RELATED', '/mihrab', '.ui-list--tiles .ui-list__item'], ['ana səhifə kafeli', '/', '.hp-tiles .hp-tile']]) {
    test(`${name}: yalnız bir element ad alır, keçid başa çatır, geri qayıdır`, async ({ page, isMobile }) => {
      await page.goto(url)
      await settle(page)
      const card = page.locator(sel).first()
      await card.scrollIntoViewIfNeeded()
      const href = await card.getAttribute('href')
      await watch(page)
      await card.click()
      await expect(page).toHaveURL(new RegExp(`${href}$`))
      if (isMobile) expect(await page.evaluate(() => window.__vt)).toBe(0)
      else if (await page.evaluate(() => 'startViewTransition' in document)) {
        expect(await page.evaluate(() => window.__names)).toBe(1)
        await expect(page.locator('html')).not.toHaveClass(/qm-vt-card/)
      }
      await expect(page.locator('[style*="view-transition-name: qm-card"]')).toHaveCount(0)
      await page.goBack()
      await expect(page).toHaveURL(new RegExp(`${url}$`))
      await expect(page.locator(sel).first()).toBeAttached()
    })
  }
})

test.describe('Mənim ayım', () => {
  // 29 Zülhiccə 1447 = 2026-06-15 − 1 gün (Ümmül-Qura: 1 Məhərrəm 1448 = 2026-06-16)
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-06-15T12:00:00+04:00'))
    await page.addInitScript(() => {
      const stats = {}
      for (const p of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) { stats[`2026-06-14_${p}`] = true; stats[`2026-03-01_${p}`] = true }
      localStorage.setItem('muslim_cc_prayer_stats', JSON.stringify(stats))
    })
  })
  test('analitika: yalnız bu hicri ay; Esc bağlayır, fokus düyməyə qayıdır', async ({ page }) => {
    await page.goto('/analytics')
    await settle(page)
    await page.getByTestId('yr-month').click()
    const s = page.getByTestId('year-story')
    await expect(s.locator('.ys__title')).toContainText('Zülhiccə 1447')
    await s.getByTestId('ys-next').click()
    await expect(s.getByTestId('ys-value')).toHaveText('5')
    await page.keyboard.press('Escape')
    await expect(s).toHaveCount(0)
    await expect(page.getByTestId('yr-month')).toBeFocused()
  })
  test('ana səhifə: ayın son günlərində eyni yerdə keçid hekayəni açır', async ({ page }) => {
    await page.goto('/')
    await settle(page)
    const link = page.getByTestId('md-month')
    await link.scrollIntoViewIfNeeded()
    await link.click()
    await expect(page).toHaveURL(/\/analytics$/)
    await expect(page.getByTestId('year-story')).toBeVisible()
  })
})
