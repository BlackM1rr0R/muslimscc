// ═══════════════════════════════════════════════════════
// /manuscript — «Əlyazma Quran necə hazırlanırdı»
//   • 7 addım: düymələr, ox düymələri (RTL-də tərsinə), Home/End; status mətni
//   • səth seçimi şəkli dəyişir; mürəkkəb: his (zamk/su → rəng və qeyd), mazı (ardıcıl əlavə → bənövşəyi-qara)
//   • yazı addımında bəsmələ saytın mətnindən, rəng mürəkkəbdən; mazı hazır deyilsə xəbərdarlıq
//   • təzhib qatları; başlıq «سورة الفاتحة»; cild qapağı qatlanır; muzey kartları və mənbə linkləri
//   • azaldılmış hərəkət → statik; axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'
import { KH_AR } from '../../src/data/kiswaHilyeAyahs.gen.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/manuscript') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('ms-chip')).toHaveCount(7)
  return main
}
const chip = (main, id) => main.locator(`[data-testid="ms-chip"][data-step="${id}"]`)

test('addımlar: düymələr, ox düymələri, Home/End; səth seçimi', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('How a manuscript Quran was made')
  const panel = main.getByTestId('ms-panel')
  await expect(panel).toHaveAttribute('data-step', 'surface')
  await expect(main.getByTestId('ms-count')).toHaveText('Step 1 of 7')
  await expect(panel.locator('a[href="https://islamansiklopedisi.org.tr/kagit"]')).toHaveCount(1)
  await expect(main.locator('.ms-svg')).toHaveAttribute('data-surface', 'paper')
  await main.getByTestId('ms-surface').getByLabel('Parchment (early mushafs)').check()
  await expect(main.locator('.ms-svg')).toHaveAttribute('data-surface', 'parchment')
  await main.getByTestId('ms-next').click()
  await expect(panel).toHaveAttribute('data-step', 'ink')
  await expect(main.getByTestId('ms-status')).toHaveText('Step 2 of 7: Ink: soot and iron-gall')
  await chip(main, 'ink').focus()
  await page.keyboard.press('ArrowRight')
  await expect(panel).toHaveAttribute('data-step', 'qalam')
  await expect(chip(main, 'qalam')).toBeFocused()
  await page.keyboard.press('End')
  await expect(panel).toHaveAttribute('data-step', 'binding')
  await page.keyboard.press('Home')
  await expect(panel).toHaveAttribute('data-step', 'surface')
  await main.getByTestId('ms-prev').click()
  await expect(panel).toHaveAttribute('data-step', 'binding')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('mürəkkəb: his (zamk və su), mazı (ardıcıl) — rəng yazıya keçir', async ({ page }) => {
  const main = await open(page)
  await chip(main, 'ink').click()
  const status = main.getByTestId('ms-ink-status')
  await expect(status).toHaveAttribute('data-color', 'black')
  await expect(main.getByTestId('ms-ink-notes')).toContainText('4 parts gum arabic to 1 part soot')
  await main.getByTestId('ms-gum').getByLabel('3 parts').check()
  await expect(main.getByTestId('ms-ink-notes')).toContainText('Too little gum')
  await main.getByTestId('ms-water').getByLabel('Too much water').check()
  await expect(status).toHaveAttribute('data-color', 'grey')
  await expect(status).toHaveText('Ink colour: grey')

  await main.getByTestId('ms-inktype').getByLabel('Iron-gall ink').check()
  await expect(main.getByTestId('ms-gall-note')).toHaveText('The bowl is empty.')
  // mazı hazır deyil → yazı addımında xəbərdarlıq
  await chip(main, 'writing').click()
  await expect(main.getByTestId('ms-ink-fallback')).toBeVisible()
  await chip(main, 'ink').click()
  const add = main.getByTestId('ms-gall-add')
  await add.click()
  await expect(add).toHaveAttribute('data-ing', 'vitriol')
  await add.click()
  await expect(status).toHaveAttribute('data-color', 'pale')
  await add.click()
  await add.click()
  await expect(status).toHaveAttribute('data-color', 'purple')
  await expect(main.getByTestId('ms-gall-note')).toContainText('purplish black')
  await expect(main.getByTestId('ms-gall-reset')).toBeFocused()
  await chip(main, 'writing').click()
  await expect(main.getByTestId('ms-ink-fallback')).toHaveCount(0)
  await expect(main.locator('.ms-basmala')).toHaveText(KH_AR['1:1'])
  await expect(main.locator('.ms-basmala')).toHaveAttribute('fill', '#2b1f33')
})

test('qələm, təzhib və cild', async ({ page }) => {
  const main = await open(page)
  await chip(main, 'qalam').click()
  await expect(main.getByTestId('ms-cut-status')).toContainText('the best')
  await main.getByTestId('ms-cut').getByLabel('Very oblique').check()
  await expect(main.locator('.ms-reed')).toHaveAttribute('data-cut', 'oblique')
  await expect(main.getByTestId('ms-cut-status')).toContainText('weak but sweet')

  await chip(main, 'illumination').click()
  await expect(main.locator('.ms-heading')).toHaveText('سورة الفاتحة')
  await main.getByTestId('ms-illum').getByLabel(/^1\./).check()
  await expect(main.locator('.ms-heading')).toHaveCount(0)
  await main.getByTestId('ms-museum-link').click()
  await expect(main.locator('#m-met2006 h3')).toBeFocused()

  await chip(main, 'binding').click()
  const fold = main.getByTestId('ms-fold')
  await expect(fold).toHaveAttribute('aria-pressed', 'false')
  await fold.click()
  await expect(fold).toHaveAttribute('aria-pressed', 'true')
  await expect(main.locator('.ms-flap')).toHaveClass(/is-folded/)
  await expect(main.getByTestId('ms-fold-status')).toContainText('tucked under the front cover')
})

test('muzey kartları və mənbə siyahısı', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('ms-mcard')).toHaveCount(6)
  await expect(main.locator('#m-blue')).toContainText('second half 9th–mid-10th century')
  await expect(main.locator('#m-blue a[href="https://www.metmuseum.org/art/collection/search/454662"]')).toHaveCount(1)
  await expect(main.locator('#m-birmingham')).toContainText('568–645')
  await expect(main.getByTestId('ms-srclist').locator('a')).toHaveCount(19)
})

test('azərbaycanca və ərəbcə (RTL): ox düymələri tərsinə', async ({ page }) => {
  let main = await open(page, '/manuscript')
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Əlyazma Quran necə hazırlanırdı')
  main = await open(page, '/ar/manuscript')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await chip(main, 'surface').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(main.getByTestId('ms-panel')).toHaveAttribute('data-step', 'ink')
})

test('azaldılmış hərəkət → statik', async ({ page }) => {
  const main = await open(page)
  await chip(main, 'writing').click()
  expect(await main.locator('.ms-stroke').first().evaluate(el => getComputedStyle(el).animationName)).toBe('none')
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('yazı xətləri çəkilir', async ({ page }) => {
    const main = await open(page)
    await chip(main, 'writing').click()
    expect(await main.locator('.ms-stroke').first().evaluate(el => getComputedStyle(el).animationName)).toBe('ms-draw')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/manuscript`)
      for (const id of ['ink', 'qalam', 'binding']) {
        await chip(main, id).click()
        expect(await serious(page, ['.ms-page']), `${base}/manuscript ${id} (${theme})`).toEqual([])
      }
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/manuscript', '/en/manuscript', '/ar/manuscript']) {
    const main = await open(page, path)
    for (const id of ['ink', 'qalam', 'illumination']) {
      await chip(main, id).click()
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(over, `${path} ${id}`).toBeLessThanOrEqual(0)
    }
    for (const b of [...await main.getByTestId('ms-chip').all(), main.getByTestId('ms-next'), main.getByTestId('ms-prev')]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
