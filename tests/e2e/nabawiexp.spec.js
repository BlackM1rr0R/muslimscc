// ═══════════════════════════════════════════════════════
// /nabawi-expansions — «Məscidi-Nəbəvinin genişlənməsi»
//   • zaman sürgüsü (input range, klaviatura oxları), dövr düymələri, Əvvəlki/Növbəti (aria-disabled),
//     «Oynat» (saat saxta — page.clock), sahə və «mənbələr fərqlidir» qeydi, status
//   • Hücrə əl-Vəliddən əvvəl kənarda, sonra içəridə; minbər və Rövzə h. 7-dən; foto yoxdur
//   • Rövzə kartı və hədis istinadları (kitabxanaya), mənbələr
//   • axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur, düymələr ≥ 44px
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'Expansions of the Prophet’s Mosque'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/nabawi-expansions') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.nx-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('nx-era')).toHaveCount(12)
  return main
}

test('sürgü, dövrlər, işarələr, sahə, klaviatura', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const art = main.getByTestId('nx-art'), panel = main.getByTestId('nx-panel')
  await expect(art).toHaveAttribute('data-era', 'prophet1')
  await expect(main.getByTestId('nx-area')).toContainText('1022 m²')
  await expect(main.getByTestId('nx-status')).toContainText('Era 1 of 12')
  await expect(main.getByTestId('nx-hujrah')).toHaveAttribute('data-inside', 'no')
  await expect(main.getByTestId('nx-minbar')).toHaveCount(0)
  await expect(main.getByTestId('nx-prev')).toHaveAttribute('aria-disabled', 'true')
  // sürgü klaviatura ilə
  const range = main.getByTestId('nx-range')
  await range.focus()
  await page.keyboard.press('ArrowRight')
  await expect(art).toHaveAttribute('data-era', 'prophet7')
  await expect(range).toHaveAttribute('aria-valuetext', /Enlarged after Khaybar/)
  await expect(main.getByTestId('nx-minbar')).toHaveCount(1)
  await expect(main.getByTestId('nx-rawdah')).toHaveCount(1)
  // Osman: iki rəqəm — «sources vary»
  await main.locator('[data-testid="nx-era"][data-era="uthman"]').click()
  await expect(main.getByTestId('nx-area')).toContainText('5378 m²')
  await expect(main.getByTestId('nx-area')).toContainText('5061.5 m²')
  await expect(main.getByTestId('nx-area')).toContainText('sources vary')
  await expect(main.getByTestId('nx-hujrah')).toHaveAttribute('data-inside', 'no')
  // əl-Vəlid: Hücrə məscidin içində
  const next = main.getByTestId('nx-next')
  await next.click()
  await expect(panel).toHaveAttribute('data-era', 'walid')
  await expect(main.getByTestId('nx-hujrah')).toHaveAttribute('data-inside', 'yes')
  await expect(main.locator('.nx-legend')).toContainText('Inside the mosque since al-Walid')
  // Fəhd: 98,326 m²; sonuncu — həyət ştrixi
  await main.locator('[data-testid="nx-era"][data-era="fahd"]').click()
  await expect(main.getByTestId('nx-area')).toContainText('98,326 m²')
  await expect(main.locator('.nx-times')).toContainText('96 times')
  await next.focus()
  await page.keyboard.press('Enter')
  await expect(art).toHaveAttribute('data-era', 'later')
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await expect(next).toBeFocused()
  await expect(main.getByTestId('nx-extra')).toHaveCount(1)
  await expect(main.getByTestId('nx-area')).toContainText('235,000 m²')
  await expect(main.locator('img')).toHaveCount(0)
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('«Oynat» dövrləri ardıcıl göstərir və «Dayandır» saxlayır', async ({ page }) => {
  await page.clock.install()
  const main = await open(page)
  const play = main.getByTestId('nx-play'), art = main.getByTestId('nx-art')
  await play.click()
  await expect(play).toHaveAttribute('aria-pressed', 'true')
  await page.clock.runFor(2300)
  await expect(art).toHaveAttribute('data-era', 'prophet7')
  await page.clock.runFor(2300)
  await expect(art).toHaveAttribute('data-era', 'umar')
  await play.click()
  await expect(play).toHaveAttribute('aria-pressed', 'false')
  await page.clock.runFor(5000)
  await expect(art).toHaveAttribute('data-era', 'umar')
})

test('Rövzə kartı: hədis istinadları kitabxanaya, mənbələr', async ({ page }) => {
  const main = await open(page)
  const card = main.getByTestId('nx-rawdah-card')
  await expect(card).toContainText('330 m²')
  const links = card.getByTestId('nx-hadith-link')
  await expect(links).toHaveCount(4)
  await expect(links.nth(1)).toHaveAttribute('href', '/en/hadith-library#bukhari/20/1196')
  await reach(page, 'nx-facts')
  await expect(main.getByTestId('nx-sources').locator('a')).toHaveCount(3)
})

test('azaldılmış hərəkət: qeyd görünür, kamera keçidi yoxdur', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('nx-reduced')).toBeVisible()
  const dur = await main.locator('.nx-zoom').evaluate(el => getComputedStyle(el).transitionDuration)
  expect(dur).toMatch(/^0s/)
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/nabawi-expansions`)
      await main.locator('[data-testid="nx-era"][data-era="faisal"]').click()
      await reach(page, 'nx-facts')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('توسعات المسجد النبوي')
      }
      expect(await serious(page, ['.nx-page']), `${base}/nabawi-expansions (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/nabawi-expansions', '/en/nabawi-expansions', '/ar/nabawi-expansions']) {
    const main = await open(page, path)
    await main.locator('[data-testid="nx-era"][data-era="abdulmejid"]').click()
    await reach(page, 'nx-facts')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('nx-era').all(), main.getByTestId('nx-prev'), main.getByTestId('nx-next'), main.getByTestId('nx-play'), main.getByTestId('nx-range')]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
