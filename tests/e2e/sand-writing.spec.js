// /sand-writing — «Qumda yazı»: barmaq və klaviatura ilə iz, külək silir, geri al, PNG, heç nə saxlanmır; axe; 360px.
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}
async function open(page, path = '/en/sand-writing') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.sw-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('sand')).toBeVisible()
  return main
}

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      await open(page, `${base}/sand-writing`)
      expect(await serious(page, ['.sw-page']), `${base} (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/sand-writing', '/en/sand-writing', '/ar/sand-writing']) {
    await open(page, path)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0)
  }
})

async function stroke(page, main) {
  const c = main.getByTestId('sw-canvas')
  await c.scrollIntoViewIfNeeded()
  const b = await c.boundingBox()
  await page.mouse.move(b.x + b.width * 0.2, b.y + b.height * 0.5)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.4, { steps: 10 })
  await page.mouse.up()
}

test('yazı, geri al, külək; heç nə saxlanmır', async ({ page, consoleProblems }) => {
  test.slow()   // aşağıdakı boş-vaxt gözləməsi (BadgeToast) yüklü maşında ~10 s+
  const main = await open(page)
  const box = main.getByTestId('sand')
  await expect(main.getByTestId('sw-respect')).toContainText('do not use them where they could end up underfoot.')
  const keys = () => page.evaluate(() => Object.keys(localStorage).sort().join(','))
  // Saytın öz fon işi (BadgeToast → boş vaxtda syncBadges) ilk dəfə qm_badges_v1 yazır — bu səhifənin
  // yazısı deyil; ondan sonra götürülən siyahı yalnız Qumda yazının izini yoxlayır (CI-də 2.5 s-dən ləng idi)
  // Telefonda menyu da boş vaxtda qurulur (Header.jsx whenIdle → SideNav) və «Son açdıqlarım»ı (nav_recent_v1) yazır
  await expect.poll(() => page.evaluate(() => ['qm_badges_v1', 'nav_recent_v1'].every((k) => localStorage.getItem(k) !== null)),
    { timeout: 30_000 }).toBe(true)
  const before = await keys()
  await stroke(page, main)
  await expect(box).toHaveAttribute('data-strokes', '1')
  await stroke(page, main)
  await expect(box).toHaveAttribute('data-strokes', '2')
  await main.getByTestId('sw-undo').click()
  await expect(box).toHaveAttribute('data-strokes', '1')
  await main.getByTestId('sw-wind').click()
  await expect(box).toHaveAttribute('data-strokes', '0')
  await expect(main.getByTestId('sw-status')).toHaveText('The wind has erased the marks.')
  expect(await keys()).toBe(before)
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('klaviatura: Boşluq endirir, oxlar yazır, Boşluq qaldırır', async ({ page }) => {
  const main = await open(page)
  const box = main.getByTestId('sand')
  await main.getByTestId('sw-canvas').focus()
  await page.keyboard.press('Space')
  await expect(box).toHaveAttribute('data-pen', 'down')
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await expect(box).toHaveAttribute('data-pen', 'up')
  await expect(box).toHaveAttribute('data-strokes', '1')
  await expect(main.getByTestId('sw-status')).toHaveText('The stick is lifted.')
})

test('şəkil yalnız düymə ilə yüklənir', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('sw-download')).toBeDisabled()
  await expect(main.getByTestId('sw-download')).toHaveAttribute('aria-disabled', 'true')
  await stroke(page, main)
  // Klaviatura ilə: şəkil hazırlanarkən düymə disabled olmur — fokus düymədə qalır
  const dl = page.waitForEvent('download')
  await main.getByTestId('sw-download').focus()
  await page.keyboard.press('Enter')
  expect((await dl).suggestedFilename()).toBe('sand-muslims-cc.png')
  await expect(main.getByTestId('sw-download')).toBeFocused()
  await expect(main.getByTestId('sw-download')).not.toHaveAttribute('aria-disabled', 'true')
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('külək izləri tədricən silir', async ({ page }) => {
    const main = await open(page)
    await stroke(page, main)
    await expect(main.getByTestId('sand')).toHaveAttribute('data-strokes', '1')
    await main.getByTestId('sw-wind').click()
    await expect(main.getByTestId('sand')).toHaveAttribute('data-strokes', '0', { timeout: 10_000 })
  })
})
