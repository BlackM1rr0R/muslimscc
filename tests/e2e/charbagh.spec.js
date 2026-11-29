// ═══════════════════════════════════════════════════════
// /charbagh — «Çahar bağ — İslam bağçası»
//   • plan: 6 nümunə düyməsi; nümunə paneli dəyişir (aria-pressed), mənbə linkləri lang ilə
//   • «Suyu aç» → su görünür (azaldılmış hərəkətdə statik son vəziyyət), status nümunəyə görə elan edir
//   • elementlər: ağaclar/fəvvarələr/köşk açılıb-bağlanır; lək düyməsi və şəkildə ləkə toxunma ağac əkir
//   • nümunə dəyişəndə nümunə düymələri yerindən oynamır (sürüşmə yoxdur)
//   • kəhriz siyahısı, tarix, «bağ və cənnət» qeydi, mənbələr
//   • hərəkətə icazə → cb-draw və sonsuz axın (transform); axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'Chahar bagh — the Islamic four-part garden'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/charbagh') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.cb-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('cb-preset')).toHaveCount(6)
  return main
}

test('nümunələr: düymələr paneli dəyişir, mənbə linkləri, klaviatura, sürüşmə yoxdur', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const panel = main.getByTestId('cb-panel')
  await expect(panel).toHaveAttribute('data-preset', 'classic')
  await expect(panel).toContainText('four symmetrical sections')
  await expect(panel.locator('a[href="https://islamansiklopedisi.org.tr/bahce"] bdi')).toHaveAttribute('lang', 'tr')
  const lions = main.locator('[data-testid="cb-preset"][data-preset="lions"]')
  const before = await lions.boundingBox()
  await lions.click()
  await expect(lions).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toHaveAttribute('data-preset', 'lions')
  await expect(panel).toContainText('plain basin')
  expect((await lions.boundingBox()).y).toBeCloseTo(before.y, 0)
  // Aslanlı həyət: bu gün mərmər döşəmə — ləklər boş
  for (const b of await main.getByTestId('cb-bed').all()) await expect(b).toHaveAttribute('aria-pressed', 'false')
  await main.locator('[data-testid="cb-preset"][data-preset="myrtles"]').focus()
  await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-preset', 'myrtles')
  await expect(main.getByTestId('cb-bed')).toHaveCount(2)
  await main.locator('[data-testid="cb-preset"][data-preset="fin"]').click()
  await expect(panel).toContainText('1629–1642')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('suyu aç: azaldılmış hərəkətdə statik son vəziyyət, status nümunəyə görə', async ({ page }) => {
  const main = await open(page)
  const art = main.getByTestId('cb-art')
  const status = main.getByTestId('cb-status')
  await expect(art).toHaveAttribute('data-flow', 'off')
  await expect(status).toHaveText('The water is off.')
  const fill = main.locator('.cb-fill').first()
  expect(await fill.evaluate(el => getComputedStyle(el).transform)).not.toBe('none')
  const btn = main.getByTestId('cb-flow')
  await btn.click()
  await expect(btn).toHaveAttribute('aria-pressed', 'true')
  await expect(btn).toHaveText(/Turn off the water/)
  await expect(art).toHaveAttribute('data-flow', 'on')
  await expect(status).toContainText('from a qanat')
  await expect(main.getByTestId('cb-reduced')).toBeVisible()
  expect(await fill.evaluate(el => getComputedStyle(el).transform)).toBe('none')
  expect(await main.locator('.cb-wline').first().evaluate(el => getComputedStyle(el).strokeDashoffset)).toMatch(/^0(px)?$/)
  expect(await main.locator('.cb-wline').first().evaluate(el => getComputedStyle(el).animationName)).toBe('none')
  expect(await main.locator('.cb-run').first().evaluate(el => getComputedStyle(el).opacity)).toBe('0')
  // nümunə dəyişəndə su açıq qalır, status yeni nümunəni təsvir edir
  await main.locator('[data-testid="cb-preset"][data-preset="taj"]').click()
  await expect(art).toHaveAttribute('data-flow', 'on')
  await expect(status).toContainText('aqueduct')
  await btn.click()
  await expect(status).toHaveText('The water is off.')
})

test('elementlər və ləklər: ağac, fəvvarə, köşk; şəkildə ləkə toxunma', async ({ page }) => {
  const main = await open(page)
  const svg = main.getByTestId('cb-svg')
  await expect(svg.locator('.cb-trees')).toHaveCount(4)
  await expect(svg.locator('.cb-pav')).toHaveCount(1)
  await expect(svg.locator('.cb-jet')).toHaveCount(0)
  const trees = main.getByTestId('cb-el-trees')
  await expect(trees).toHaveAttribute('aria-pressed', 'true')
  await trees.click()
  await expect(trees).toHaveAttribute('aria-pressed', 'false')
  await expect(svg.locator('.cb-trees')).toHaveCount(0)
  await trees.click()
  await main.getByTestId('cb-el-jets').click()
  await expect(svg.locator('.cb-jet')).toHaveCount(4)
  await main.getByTestId('cb-el-pavilion').click()
  await expect(svg.locator('.cb-pav')).toHaveCount(0)
  const bed2 = main.locator('[data-testid="cb-bed"][data-bed="1"]')
  await bed2.click()
  await expect(bed2).toHaveAttribute('aria-pressed', 'false')
  await expect(svg.locator('.cb-trees')).toHaveCount(3)
  await svg.locator('.cb-bed[data-bed="1"] .cb-bedbg').click()
  await expect(bed2).toHaveAttribute('aria-pressed', 'true')
  await expect(svg.locator('.cb-bed[data-bed="1"]')).toHaveClass(/is-planted/)
})

test('kəhriz, tarix, cənnət qeydi və mənbələr', async ({ page }) => {
  const main = await open(page)
  const q = await reach(page, 'cb-qanat-list')
  await expect(q.locator('li')).toHaveCount(4)
  await expect(q).toContainText('Soleymanieh')
  const hist = await reach(page, 'cb-history')
  await expect(hist.locator('li')).toHaveCount(6)
  await expect(hist).toContainText('Pasargadae')
  const par = main.getByTestId('cb-paradise')
  await expect(par).toContainText('does not take sides')
  await expect(main.getByTestId('cb-sources').locator('a')).toHaveCount(17)
  await expect(main.getByTestId('cb-sources').locator('bdi[lang="tr"]')).toHaveCount(2)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('su xətti çəkilir, axın ştrixləri transform ilə hərəkət edir', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('cb-reduced')).toHaveCount(0)
    await main.getByTestId('cb-flow').click()
    expect(await main.locator('.cb-wline').first().evaluate(el => getComputedStyle(el).animationName)).toBe('cb-draw')
    expect(await main.locator('.cb-run--s').first().evaluate(el => getComputedStyle(el).animationName)).toBe('cb-fade, cb-run-s')
    expect(await main.locator('.cb-fill').first().evaluate(el => getComputedStyle(el).animationName)).toBe('cb-grow')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/charbagh`)
      await main.getByTestId('cb-flow').click()
      await main.locator('[data-testid="cb-preset"][data-preset="generalife"]').click()
      await reach(page, 'cb-sources')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('الجهار باغ — الحديقة الإسلامية الرباعية')
      }
      expect(await serious(page, ['.cb-page']), `${base}/charbagh (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/charbagh', '/en/charbagh', '/ar/charbagh']) {
    const main = await open(page, path)
    await main.getByTestId('cb-flow').click()
    await main.locator('[data-testid="cb-preset"][data-preset="taj"]').click()
    await reach(page, 'cb-sources')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('cb-preset').all(), ...await main.getByTestId('cb-bed').all(),
      main.getByTestId('cb-flow'), main.getByTestId('cb-el-trees'), main.getByTestId('cb-el-jets'), main.getByTestId('cb-el-pavilion')]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
