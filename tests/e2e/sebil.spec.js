// ═══════════════════════════════════════════════════════
// /sebil — «Səbil: Osmanlı su çeşməsi»
//   • kəsik: 7 hissə düyməsi; düymə/şəkil toxunuşu izah panelini dəyişir (aria-pressed), mənbə linkləri
//   • «Suyu aç» → su görünür (azaldılmış hərəkətdə statik son vəziyyət), status elan edir; şərbət seçimi
//   • vəqf: addımlar (Növbəti/Əvvəlki, aria-disabled — fokus düymədə qalır)
//   • xəritə: siyahı və nöqtə seçimi kartı dəyişir; hədis istinadı saytdakı hədis səhifəsinə gedir
//   • hərəkətə icazə → sb-draw və sonsuz axın (transform); axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'The sebil: an Ottoman water fountain'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/sebil') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.sb-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('sb-chip')).toHaveCount(7)
  return main
}

test('hissələr: düymələr paneli dəyişir, mənbə linkləri, klaviatura', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const panel = main.getByTestId('sb-panel')
  await expect(panel).toHaveAttribute('data-part', 'maksem')
  await expect(panel).toContainText('three branches')
  await expect(panel.locator('a[href="https://islamansiklopedisi.org.tr/maksem"] bdi')).toHaveAttribute('lang', 'tr')
  const win = main.locator('[data-testid="sb-chip"][data-part="window"]')
  await win.click()
  await expect(win).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toHaveAttribute('data-part', 'window')
  await expect(panel).toContainText('sherbet')
  await main.locator('[data-testid="sb-chip"][data-part="cistern"]').focus()
  await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-part', 'cistern')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('şəkildə toxunma hissəni seçir', async ({ page }) => {
  const main = await open(page)
  await main.locator('.sb-part[data-part="inscription"] .sb-band').click()
  await expect(main.getByTestId('sb-panel')).toHaveAttribute('data-part', 'inscription')
  await expect(main.locator('[data-testid="sb-chip"][data-part="inscription"]')).toHaveAttribute('aria-pressed', 'true')
})

test('suyu aç: azaldılmış hərəkətdə statik son vəziyyət, status, şərbət', async ({ page }) => {
  const main = await open(page)
  const art = main.getByTestId('sb-art')
  const status = main.getByTestId('sb-status')
  await expect(art).toHaveAttribute('data-flow', 'off')
  await expect(status).toHaveText('The water is off.')
  const cup = main.locator('.sb-cupw').first()
  expect(await cup.evaluate(el => getComputedStyle(el).opacity)).toBe('0')
  const btn = main.getByTestId('sb-flow')
  await btn.click()
  await expect(btn).toHaveAttribute('aria-pressed', 'true')
  await expect(btn).toHaveText(/Turn off the water/)
  await expect(art).toHaveAttribute('data-flow', 'on')
  await expect(status).toContainText('The water is flowing')
  await expect(main.getByTestId('sb-reduced')).toBeVisible()
  // statik son vəziyyət: su xətləri tam, kasalar dolu, axın ştrixləri gizli, animasiya yoxdur
  expect(await cup.evaluate(el => getComputedStyle(el).opacity)).toBe('1')
  expect(await main.locator('.sb-wline').first().evaluate(el => getComputedStyle(el).strokeDashoffset)).toMatch(/^0(px)?$/)
  expect(await main.locator('.sb-wline').first().evaluate(el => getComputedStyle(el).animationName)).toBe('none')
  expect(await main.locator('.sb-run').first().evaluate(el => getComputedStyle(el).opacity)).toBe('0')
  const water = await cup.evaluate(el => getComputedStyle(el).fill)
  await main.getByTestId('sb-drink-sherbet').click()
  await expect(main.getByTestId('sb-drink-sherbet')).toHaveAttribute('aria-pressed', 'true')
  await expect(art).toHaveAttribute('data-drink', 'sherbet')
  await expect(status).toContainText('sherbet')
  await expect.poll(() => cup.evaluate(el => getComputedStyle(el).fill)).not.toBe(water)
  await btn.click()
  await expect(art).toHaveAttribute('data-flow', 'off')
  await expect(status).toHaveText('The water is off.')
})

test('vəqf addımları və xəritə', async ({ page }) => {
  const main = await open(page)
  const wf = await reach(page, 'sb-waqf')
  const panel = wf.getByTestId('sb-waqf-panel')
  await expect(panel).toHaveAttribute('data-step', 'founder')
  const prev = wf.getByTestId('sb-waqf-prev')
  const next = wf.getByTestId('sb-waqf-next')
  await expect(prev).toHaveAttribute('aria-disabled', 'true')
  for (let i = 0; i < 5; i++) await next.click()
  await expect(panel).toHaveAttribute('data-step', 'public')
  await expect(panel).toContainText('Step 6 of 6')
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await prev.click()
  await expect(panel).toHaveAttribute('data-step', 'spend')
  await wf.locator('[data-testid="sb-waqf-step"][data-step="deed"]').click()
  await expect(panel).toContainText('waqfiyya')

  const map = await reach(page, 'sb-map')
  const card = map.getByTestId('sb-place-card')
  await expect(card).toHaveAttribute('data-place', 'ahmed3')
  await expect(card).toContainText('1728')
  await map.locator('[data-testid="sb-place"][data-place="tophane"]').click()
  await expect(card).toHaveAttribute('data-place', 'tophane')
  await expect(card).toContainText('Mahmud I')
  await map.locator('.sb-pin[data-place="uskudar"] .sb-pin__dot').click()
  await expect(card).toHaveAttribute('data-place', 'uskudar')
  await expect(map.locator('[data-testid="sb-place"][data-place="uskudar"]')).toHaveAttribute('aria-pressed', 'true')

  // 2026-12-11: /hadith/553 (Nəsai 3664) gizlədilib — saytdakı səhifəyə keçid yoxdur, sunnah.com istinadı qalır
  await expect(main.getByTestId('sb-hadith-link')).toHaveCount(0)
  await expect(main.getByTestId('sb-hadith').locator('a[href="https://sunnah.com/nasai:3664"]')).toHaveCount(1)
  await expect(main.getByTestId('sb-sources').locator('a')).toHaveCount(15)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('su xətti çəkilir, axın ştrixləri transform ilə hərəkət edir; vəqf sikkəsi', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('sb-reduced')).toHaveCount(0)
    await main.getByTestId('sb-flow').click()
    expect(await main.locator('.sb-wline').first().evaluate(el => getComputedStyle(el).animationName)).toBe('sb-draw')
    expect(await main.locator('.sb-run--x').first().evaluate(el => getComputedStyle(el).animationName)).toBe('sb-fade, sb-run-x')
    const wf = await reach(page, 'sb-waqf')
    await wf.getByTestId('sb-waqf-next').click()
    expect(await wf.locator('.sb-wf__coin').evaluate(el => getComputedStyle(el).animationName)).toBe('sb-coin')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/sebil`)
      await main.getByTestId('sb-flow').click()
      await main.locator('[data-testid="sb-chip"][data-part="room"]').click()
      await reach(page, 'sb-map')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('السبيل: سقاية الماء العثمانية')
      }
      expect(await serious(page, ['.sb-page']), `${base}/sebil (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/sebil', '/en/sebil', '/ar/sebil']) {
    const main = await open(page, path)
    await main.getByTestId('sb-flow').click()
    await main.locator('[data-testid="sb-chip"][data-part="cesme"]').click()
    await reach(page, 'sb-map')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('sb-chip').all(), ...await main.getByTestId('sb-place').all(), ...await main.getByTestId('sb-waqf-step').all()]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
