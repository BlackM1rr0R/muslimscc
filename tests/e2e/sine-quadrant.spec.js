// ═══════════════════════════════════════════════════════
// /sine-quadrant — "Müvəqqitin aləti: Sinus rübü"
//   • addım-addım: ip (klaviatura) → günorta hündürlüyü, muncuq (siçan) → çubuq xətti,
//     əsrin hündürlüyü, vaxt; nəticə saytın cədvəli ilə ±2 dəq (Bakı, saat sabit)
//   • Hənəfi ayarı (muslim_cc_madhab) → 2× seçilib, əsr gec; sərbəst rejim oxunuşları
//   • İslam tarixi səhifəsindən keçid; axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

// Bakı yerli vaxtı ilə 12 noyabr 2026, 10:00 — günorta və əsr eyni gündədir
const NOW = new Date('2026-11-12T06:00:00Z')
const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/sine-quadrant') {
  await page.clock.setFixedTime(NOW)
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await reach(page, 'sine-quadrant')
  // Mount-dan sonra şəhər və günorta hündürlüyü görünür
  await expect(main.getByTestId('sq-noon-alt')).toHaveText(/^[\d٠-٩]+[.,٫][\d٠-٩]°$/) // az/ru/tr — vergül, ar — ərəb rəqəmləri ola bilər
  return main
}

test('addım-addım: ip, muncuq, əsrin hündürlüyü, vaxt — saytın cədvəli ilə ±2 dəq', async ({ page, consoleProblems }) => {
  test.slow()
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('The muwaqqit’s instrument: the sine quadrant')
  const step = main.getByTestId('sq-step')
  await expect(step).toHaveAttribute('data-step', '1')
  await expect(main.getByTestId('sq-target')).toHaveCount(1)
  await expect(main.getByTestId('sq-next')).toBeDisabled()

  // 1) Klaviatura ilə ip: hədəfə yaxınlaşanda yapışır
  const noon = parseFloat(await main.getByTestId('sq-noon-alt').innerText())
  const thread = main.getByTestId('sq-thread')
  await expect(thread).toHaveAttribute('role', 'slider')
  await thread.focus()
  await page.keyboard.press('End')
  await expect(thread).toHaveAttribute('aria-valuenow', '90')
  const presses = Math.round((90 - noon) / 0.5)
  for (let i = 0; i < presses; i++) await page.keyboard.press('ArrowDown')
  await expect(thread).toHaveAttribute('aria-valuenow', String(Math.round(noon * 10) / 10))
  await expect(main.getByTestId('sq-status')).toContainText('Noon altitude: aligned.')
  await main.getByTestId('sq-next').click()
  await expect(step).toHaveAttribute('data-step', '2')
  await expect(main.getByRole('heading', { level: 2, name: 'Noon shadow' })).toBeFocused()

  // 2) Muncuq — siçanla çubuq xəttinə doğru sürüşdür, sonra "Mənim üçün qur"
  await expect(main.getByTestId('sq-stick')).toBeVisible()
  const bead = main.getByTestId('sq-bead')
  const before = await bead.getAttribute('aria-valuenow')
  await bead.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const box = await bead.locator('.sq__bead-dot').boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 40, box.y - 20, { steps: 4 })
  await page.mouse.up()
  await expect(bead).not.toHaveAttribute('aria-valuenow', before)
  // İp bu addımda kilidlidir
  await expect(thread).toHaveAttribute('aria-disabled', 'true')
  await main.getByTestId('sq-set').click()
  await expect(main.getByTestId('sq-noon-shadow')).toContainText('× height')
  await expect(main.getByTestId('sq-next')).toBeFocused()
  await main.getByTestId('sq-next').click()

  // 3) Əsrin hündürlüyü — yeni nişan, ip ondan keçir
  await expect(step).toHaveAttribute('data-step', '3')
  await expect(main.getByTestId('sq-asr-mark')).toBeVisible()
  await main.getByTestId('sq-set').click()
  const asrAlt = parseFloat(await main.getByTestId('sq-asr-alt').innerText())
  expect(asrAlt).toBeLessThan(noon)
  await main.getByTestId('sq-next').click()

  // 4) Vaxt və müqayisə
  await expect(step).toHaveAttribute('data-step', '4')
  const mine = main.getByTestId('sq-result')
  const table = main.getByTestId('sq-table')
  await expect(mine).toHaveText(/^\d\d:\d\d$/)
  await expect(table).toHaveText(/^\d\d:\d\d$/)
  const diff = toMin(await mine.innerText()) - toMin(await table.innerText())
  expect(Math.abs(diff)).toBeLessThanOrEqual(2)
  await expect(main.getByTestId('sq-diff')).toBeVisible()
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('Hənəfi ayarı: 2× seçilir, əsr 1×-dən gec; sərbəst rejim', async ({ page }) => {
  test.slow()
  await page.addInitScript(() => { try { if (!localStorage.getItem('muslim_cc_madhab')) localStorage.setItem('muslim_cc_madhab', 'hanafi') } catch { /* */ } })
  const main = await open(page)
  const k2 = main.getByTestId('sq-k2')
  await expect(k2).toHaveAttribute('aria-pressed', 'true')
  await expect(k2).toContainText('your setting')
  const toAsr = async () => {
    await main.getByTestId('sq-set').click(); await main.getByTestId('sq-next').click()
    await main.getByTestId('sq-set').click(); await main.getByTestId('sq-next').click()
    await expect(main.getByTestId('sq-step')).toHaveAttribute('data-step', '3')
    await main.getByTestId('sq-set').click(); await main.getByTestId('sq-next').click()
    await expect(main.getByTestId('sq-result')).toHaveText(/^\d\d:\d\d$/)
    return toMin(await main.getByTestId('sq-result').innerText())
  }
  const hanafi = await toAsr()
  // 1×-ə keçəndə addım 3-ə qayıdır
  await main.getByTestId('sq-k1').click()
  await expect(main.getByTestId('sq-step')).toHaveAttribute('data-step', '3')
  await main.getByTestId('sq-set').click(); await main.getByTestId('sq-next').click()
  await expect(main.getByTestId('sq-result')).toHaveText(/^\d\d:\d\d$/)
  const standard = toMin(await main.getByTestId('sq-result').innerText())
  expect(hanafi - standard).toBeGreaterThan(20)
  // Sayt ayarı dəyişmir
  expect(await page.evaluate(() => localStorage.getItem('muslim_cc_madhab'))).toBe('hanafi')

  // Sərbəst rejim: ip 30° → sinus 30;00
  await main.getByTestId('sq-mode-free').click()
  await expect(main.getByTestId('sq-free')).toBeVisible()
  const thread = main.getByTestId('sq-thread')
  await thread.focus()
  await page.keyboard.press('Home')
  for (let i = 0; i < 6; i++) await page.keyboard.press('PageUp')
  await expect(main.getByTestId('sq-free-alt')).toHaveText('30.0°')
  await expect(main.getByTestId('sq-free-sin')).toHaveText('30;00')
})

test('İslam tarixi səhifəsindən keçid', async ({ page }) => {
  test.slow()
  await page.goto('/en/history')
  await settle(page)
  const link = page.getByRole('main').locator('a[href="/en/sine-quadrant"]').first()
  await link.scrollIntoViewIfNeeded()
  await link.click()
  await expect(page.getByRole('main').filter({ has: page.getByRole('heading', { level: 1, name: 'The muwaqqit’s instrument: the sine quadrant' }) })).toBeVisible()
  await expect(page).toHaveURL(/\/en\/sine-quadrant$/)
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/sine-quadrant`)
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('آلة الموقّت: الربع المجيّب')
      }
      expect(await serious(page, ['.sq-page']), `${base}/sine-quadrant (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/sine-quadrant', '/en/sine-quadrant', '/ar/sine-quadrant']) {
    await open(page, path)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
  }
})
