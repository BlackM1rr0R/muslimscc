// /spatial-adhan — «Azan qulaqlıqda»: yer (oxlar, düymələr, sürükləmə), səs yalnız düymə ilə, gizlənəndə və çıxanda dayanır,
// /adhan-reach və /dome-acoustics ilə qarşılıqlı keçid; axe; 360px.
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}
async function open(page, path = '/en/spatial-adhan') {
  // fixtures.js bütün .mp3-ləri bloklayır — bu səhifə saytın öz azan faylını WebAudio ilə çalır
  await page.route(/\/audio\/azan\.mp3(\?|$)/, route => route.continue())
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.sad-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('spatial-adhan')).toBeVisible()
  return main
}

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      await open(page, `${base}/spatial-adhan`)
      expect(await serious(page, ['.sad-page']), `${base} (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/spatial-adhan', '/en/spatial-adhan', '/ar/spatial-adhan']) {
    await open(page, path)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0)
  }
})

test('yer: oxlar, düymələr və sürükləmə; səs yalnız düymə ilə', async ({ page, consoleProblems }) => {
  test.slow()
  await page.addInitScript(() => {
    const AC = window.AudioContext
    if (!AC) return
    window.__acs = []
    window.AudioContext = class extends AC { constructor(...a) { super(...a); window.__acs.push(this) } }
  })
  const main = await open(page)
  const box = main.getByTestId('spatial-adhan')
  await expect(box).toHaveAttribute('data-state', 'idle')
  expect(await page.evaluate(() => window.__acs?.length || 0)).toBe(0)
  await expect(main.getByTestId('sad-readout')).toHaveText('Courtyard. The minaret is ahead on the right, about 20 m away.')
  await main.getByTestId('sad-plan').focus()
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowUp')
  await expect(box).toHaveAttribute('data-place', 'hall')
  await expect(box).toHaveAttribute('data-dir', 'backRight')
  for (let i = 0; i < 8; i++) await main.getByTestId('sad-down').click()
  await expect(box).toHaveAttribute('data-place', 'court')
  await main.getByTestId('sad-reset').click()
  await expect(main.getByTestId('sad-readout')).toContainText('about 20 m')
  // Sürükləmə: dinləyicini sola aşağı, məscidin çölünə
  const lis = main.getByTestId('sad-listener')
  await lis.scrollIntoViewIfNeeded()
  const b = await lis.boundingBox()
  const plan = await main.getByTestId('sad-plan').boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await page.mouse.move(plan.x + 8, plan.y + plan.height - 8, { steps: 8 })
  await page.mouse.up()
  await expect(box).toHaveAttribute('data-place', 'outside')
  await main.getByTestId('sad-play').click()
  await expect(box).toHaveAttribute('data-state', 'playing', { timeout: 20_000 })
  await expect(main.getByTestId('sad-status')).toHaveText('The adhan is playing.')
  await main.getByTestId('sad-right').click()
  await expect(box).toHaveAttribute('data-state', 'playing')
  await main.getByTestId('sad-play').click()
  await expect(box).toHaveAttribute('data-state', 'stopped')
  // Vərəq gizlənəndə dayanır
  await main.getByTestId('sad-play').click()
  await expect(box).toHaveAttribute('data-state', 'playing', { timeout: 20_000 })
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(box).toHaveAttribute('data-state', 'stopped')
  await page.evaluate(() => { delete document.visibilityState })
  // Başqa səs (Quran pleyerinin hadisəsi) başlayanda dayanır
  await main.getByTestId('sad-play').click()
  await expect(box).toHaveAttribute('data-state', 'playing', { timeout: 20_000 })
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('qm-quran-audio-claim', { detail: {} })))
  await expect(box).toHaveAttribute('data-state', 'stopped')
  // Çıxanda kontekst bağlanır
  const link = main.locator('a[href="/en/adhan-reach"]').first()
  await link.scrollIntoViewIfNeeded()
  await link.click()
  await expect(page).toHaveURL(/\/en\/adhan-reach$/)
  await expect.poll(() => page.evaluate(() => (window.__acs || []).map(c => c.state).join(','))).toBe('closed')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('klaviatura: yüklənərkən «Play» fokusda qalır; yer oxunuşu seriyadan sonra bir dəfə elan olunur', async ({ page }) => {
  const main = await open(page)
  const box = main.getByTestId('spatial-adhan')
  const readout = main.getByTestId('sad-readout')
  await expect(readout).toHaveText('Courtyard. The minaret is ahead on the right, about 20 m away.')
  // Canlı bölgə (role=status): on ox basışı bir seriyada — hər metr üçün ayrıca elan yoxdur
  await readout.evaluate((el) => { window.__sadN = 0; new MutationObserver(() => { window.__sadN++ }).observe(el, { subtree: true, childList: true, characterData: true }) })
  await main.getByTestId('sad-plan').evaluate((el) => { for (let i = 0; i < 10; i++) el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })) })
  await expect(box).toHaveAttribute('data-place', 'hall')
  await expect(readout).toContainText('Prayer hall')
  expect(await page.evaluate(() => window.__sadN)).toBeLessThanOrEqual(2)
  // Yüklənmə ləngiyəndə düymə disabled olmur (aria-disabled) — fokus <body>-yə düşmür, təkrar Enter ikinci yükləmə başlatmır
  let release
  const gate = new Promise((r) => { release = r })
  await page.route(/\/audio\/azan\.mp3(\?|$)/, async (route) => { await gate; await route.continue() })
  const play = main.getByTestId('sad-play')
  await play.focus()
  await page.keyboard.press('Enter')
  await expect(box).toHaveAttribute('data-state', 'loading')
  await expect(play).toHaveAttribute('aria-disabled', 'true')
  await expect(play).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(box).toHaveAttribute('data-state', 'loading')
  release()
  await expect(box).toHaveAttribute('data-state', /^(playing|error)$/, { timeout: 20_000 })
  await expect(play).toBeFocused()
})

for (const from of ['adhan-reach', 'dome-acoustics']) {
  test(`${from} səhifəsindən keçid var`, async ({ page }) => {
    await page.goto(`/en/${from}`)
    await settle(page)
    await expect(page.getByRole('main').locator('a[href="/en/spatial-adhan"]').first()).toBeVisible()
  })
}
