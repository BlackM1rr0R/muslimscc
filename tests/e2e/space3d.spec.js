// ═══════════════════════════════════════════════════════
// Dörd 3D səhifə: /universe-to-kaaba, /cordoba-mosque, /round-city-baghdad, /under-the-dome
//   • azaldılmış hərəkət → SVG, sürgü / düymə / klaviatura işləyir; WebGL yoxdursa yenə SVG
//   • hərəkətə icazə → sürüşmə pilləni dəyişir, kətan və ya SVG görünür
//   • sensor: icazə verilməyəndə mesaj, düymələr işləyir; axe (açıq + tünd, en + ar RTL); 360px
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

const PAGES = [
  { path: 'universe-to-kaaba', pre: 'uv', h1: 'From the universe to the Kaaba', ar: 'من الكون إلى الكعبة' },
  { path: 'cordoba-mosque', pre: 'cb', h1: 'Córdoba: a forest of columns', ar: 'قرطبة: غابة الأعمدة' },
  { path: 'round-city-baghdad', pre: 'rc', h1: 'The Round City of Baghdad (762)', ar: 'مدينة بغداد المدوّرة (762)' },
  { path: 'under-the-dome', pre: 'ud', h1: 'Under the dome', ar: 'تحت القبّة' },
]

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).include(include).analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}
async function open(page, path, pre) {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.s3-page') })
  await expect(main.getByTestId(`${pre}-explore`)).toBeVisible()
  return main
}

test('kainat → Kəbə: sürgü və düymələr (azaldılmış hərəkət — SVG)', async ({ page, consoleProblems }) => {
  const main = await open(page, '/en/universe-to-kaaba', 'uv')
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(PAGES[0].h1)
  await expect(main.getByTestId('uv-stage')).toHaveAttribute('data-mode', 'reduced')
  await expect(main.getByTestId('uv-svg')).toHaveAttribute('data-stage', 'cosmos')
  await expect(main.getByTestId('uv-scale')).toContainText('93 billion light years')
  await main.locator('[data-testid="uv-step"][data-stage="earth"]').click()
  await expect(main.getByTestId('uv-explore')).toHaveAttribute('data-stage', 'earth')
  await expect(main.getByTestId('uv-scale')).toContainText('13,000 km')
  await expect(main.getByTestId('uv-text')).toContainText('12,756 km')
  await main.getByTestId('uv-range').focus()
  await page.keyboard.press('End')
  await expect(main.getByTestId('uv-svg')).toHaveAttribute('data-stage', 'kaaba')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('Kordova: mərhələlər, plan və klaviatura ilə gəzinti', async ({ page }) => {
  const main = await open(page, '/en/cordoba-mosque', 'cb')
  const plan = main.getByTestId('cb-plan')
  await expect(plan).toHaveAttribute('data-phase', 'rahman1')
  await expect(plan.locator('[data-on="yes"]')).toHaveCount(1)
  await main.locator('[data-testid="cb-phase"][data-phase="mansur"]').click()
  await expect(plan.locator('[data-on="yes"]')).toHaveCount(4)
  await expect(main.getByTestId('cb-text')).toContainText('19 aisles')
  const y0 = Number(await main.getByTestId('cb-me').getAttribute('cy'))
  await main.getByTestId('cb-keys').focus()
  await page.keyboard.press('ArrowUp')
  await expect.poll(async () => Number(await main.getByTestId('cb-me').getAttribute('cy'))).toBeGreaterThan(y0)
  await page.keyboard.press('ArrowLeft')
  await expect(main.getByTestId('cb-explore')).toHaveAttribute('data-yaw', '15')
  await main.getByTestId('cb-ahead').click()
  await expect(main.getByTestId('cb-explore')).toHaveAttribute('data-yaw', '0')
})

test('dairəvi Bağdad: addımlar, darvazalar və Beytül-Hikmə ilə qarşılıqlı keçid', async ({ page }) => {
  const main = await open(page, '/en/round-city-baghdad', 'rc')
  await expect(main.getByTestId('rc-prev')).toBeDisabled()
  await expect(main.getByTestId('rc-gates')).toHaveCount(0)
  for (let i = 0; i < 3; i++) await main.getByTestId('rc-next').click()
  await expect(main.getByTestId('rc-explore')).toHaveAttribute('data-step', 'gates')
  await expect(main.getByTestId('rc-gate')).toHaveCount(4)
  await expect(main.getByTestId('rc-gates')).toContainText('TDV writes south-west')
  await expect(main.getByTestId('rc-gates').getByRole('link', { name: 'Wikipedia — History of Baghdad' })).toHaveCount(4)
  await main.locator('[data-testid="rc-step"][data-step="centre"]').click()
  await expect(main.getByTestId('rc-next')).toBeDisabled()
  // Klaviatura: sonuncu addımda «Next» fokusda qalır (disabled → fokus <body>-yə düşürdü); Enter heç nə etmir
  await main.getByTestId('rc-next').focus()
  await page.keyboard.press('Enter')
  await expect(main.getByTestId('rc-next')).toBeFocused()
  await expect(main.getByTestId('rc-explore')).toHaveAttribute('data-step', 'centre')
  await expect(main.getByTestId('rc-svg').locator('[data-part="centre"]')).toHaveCount(1)
  await main.getByTestId('rc-keys').focus()
  await page.keyboard.press('ArrowRight')
  await expect(main.getByTestId('rc-explore')).toHaveAttribute('data-yaw', '15')
  await page.waitForFunction(() => !history.state?.qmOverlay)
  await main.locator('a[href$="/en/bayt-al-hikma"]').first().click()
  await expect(page).toHaveURL(/\/en\/bayt-al-hikma$/)
  await expect(page.locator('a[href$="/en/round-city-baghdad"]').first()).toBeAttached()
})

test('günbəzin altı: məscid, baxış, sensor alınmayanda mesaj', async ({ page }) => {
  await page.addInitScript(() => { window.DeviceOrientationEvent = { requestPermission: async () => 'denied' } })
  const main = await open(page, '/en/under-the-dome', 'ud')
  const ex = main.getByTestId('ud-explore')
  await expect(ex).toHaveAttribute('data-dome', 'selimiye')
  await main.locator('[data-testid="ud-dome"][data-dome="suleymaniye"]').click()
  await expect(main.getByTestId('ud-text')).toContainText('27.40 m (TDV)')
  await expect(main.getByTestId('ud-text')).toContainText('The smaller domes over the side aisles')
  await main.locator('[data-testid="ud-view"][data-view="arches"]').click()
  await expect(ex).toHaveAttribute('data-pitch', '28')
  await main.getByTestId('ud-keys').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(ex).toHaveAttribute('data-yaw', '10')
  // Canlı bölgə hər addımda yox, baxış dayananda bir dəfə yenilənir (sürükləmə hər kadrda yaw dəyişir)
  const status = main.getByTestId('ud-status')
  await expect(status).toHaveText('Looking 350° to the right of the mihrab')
  await status.evaluate((el) => { window.__udN = 0; new MutationObserver(() => { window.__udN++ }).observe(el, { subtree: true, childList: true, characterData: true }) })
  // Altı ox basışı bir seriyada (bir evaluate) — yavaş CI-də basışlar arası fasilə nəticəni dəyişməsin
  await main.getByTestId('ud-keys').evaluate((el) => { for (let i = 0; i < 6; i++) el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true })) })
  await expect(ex).toHaveAttribute('data-yaw', '70')
  await expect(status).toHaveText('Looking 290° to the right of the mihrab')
  expect(await page.evaluate(() => window.__udN)).toBeLessThanOrEqual(2)
  await main.getByTestId('ud-gyro').click()
  await expect(main.getByTestId('ud-status')).toContainText('No orientation data')
  await main.getByTestId('ud-right').click()
  await expect(main.getByTestId('ud-status')).toContainText('to the right of the mihrab')
  await expect(main.locator('a[href$="/en/dome-acoustics"]').first()).toBeAttached()
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('sürüşmə pilləni dəyişir; 3D və ya SVG görünür', async ({ page }) => {
    test.slow()
    const main = await open(page, '/en/universe-to-kaaba', 'uv')
    await main.getByTestId('uv-scroll').evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + (el.offsetHeight - window.innerHeight) * 0.98))
    await expect(main.getByTestId('uv-explore')).toHaveAttribute('data-stage', 'kaaba')
    await expect(main.getByTestId('uv-stage')).toHaveAttribute('data-mode', /^(gl|nogl)$/, { timeout: 30000 })
    await expect(main.getByTestId('uv-explore')).toBeInViewport()
    // WebGL-də də SVG-nin adı (mətn alternativi) əlçatanlıq ağacındadır — kətan aria-hidden-dir
    await expect(main.getByTestId('uv-stage').getByRole('img')).toHaveAccessibleName(/^Kaaba\. Muslims face the Kaaba/)
  })
  test('WebGL yoxdursa SVG qalır və düymələr işləyir', async ({ page }) => {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...a) { return /webgl/.test(type) ? null : get.call(this, type, ...a) }
    })
    const main = await open(page, '/en/round-city-baghdad', 'rc')
    await main.getByTestId('rc-stage').scrollIntoViewIfNeeded()
    await expect(main.getByTestId('rc-stage')).toHaveAttribute('data-mode', 'nogl', { timeout: 30000 })
    await main.getByTestId('rc-next').click()
    await expect(main.getByTestId('rc-svg')).toBeVisible()
    await expect(main.getByTestId('rc-svg')).toHaveAttribute('data-step', '1')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const p of PAGES) for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/${p.path}`, p.pre)
      await expect(main.getByRole('heading', { level: 1 })).toHaveText(base === '/ar' ? p.ar : p.h1)
      if (p.pre === 'rc') await main.locator('[data-testid="rc-step"][data-step="centre"]').click()
      expect(await serious(page, '.s3-page'), `${base}/${p.path} (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const p of PAGES) for (const base of ['', '/ar']) {
    const main = await open(page, `${base}/${p.path}`, p.pre)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, `${base}/${p.path}`).toBeLessThanOrEqual(0)
    for (const b of await main.locator('.s3-panel button, .s3-panel input').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(43.5)
  }
})
