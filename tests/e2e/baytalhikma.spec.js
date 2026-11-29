// ═══════════════════════════════════════════════════════
// /bayt-al-hikma — «Beytül-Hikmə və tərcümə hərəkatı»
//   • xəritə: 9 kitab düyməsi (iki dövr); düymə/yol toxunuşu paneli dəyişir (aria-pressed), mənbə linkləri lang ilə
//   • yol: çoxaddımlı (Qalen: İsgəndəriyyə → Rəsül-Eyn → Bağdad), tək nöqtəli («Optika» — Palermoda yerində tərcümə)
//   • azaldılmış hərəkətdə — kitab nişanı dərhal yolun sonunda, çəkilmə animasiyası yoxdur
//   • hərəkətə icazə → bh-draw (sonlu) və nişan yol boyunca gedib sonda dayanır
//   • mübahisə: üç kart (ənənəvi, tənqidi — Gutas, ortaq); axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// Xarici sorğu yoxdur (xəritə SVG-dir, mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'The House of Wisdom and the translation movement'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/bayt-al-hikma') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.bh-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('bh-chip')).toHaveCount(9)
  return main
}

// Yolun ortasındakı ekran nöqtəsi (əyrinin qutusunun mərkəzi xəttin üstündə olmaya bilər)
async function routeMid(page, id) {
  await page.getByTestId('bh-svg').scrollIntoViewIfNeeded()
  return page.locator(`.bh-route[data-path="${id}"] .bh-route__hit`).first().evaluate((el) => {
    const p = el.getPointAtLength(el.getTotalLength() / 2)
    const m = el.getScreenCTM()
    return { x: p.x * m.a + p.y * m.c + m.e, y: p.x * m.b + p.y * m.d + m.f }
  })
}

test('kitablar: düymələr paneli dəyişir, çoxaddımlı və yerli yol, mənbə linkləri, klaviatura', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const panel = main.getByTestId('bh-panel')
  await expect(panel).toHaveAttribute('data-path', 'euclid')
  await expect(panel).toContainText('al-Hajjaj')
  const galen = main.locator('[data-testid="bh-chip"][data-path="galen"]')
  await galen.click()
  await expect(galen).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('bh-map')).toHaveAttribute('data-path', 'galen')
  await expect(panel).toContainText('129')
  await expect(main.getByTestId('bh-route').locator('.bh-hop')).toHaveCount(3)
  await expect(main.getByTestId('bh-route')).toContainText('Ras al-Ayn')
  await expect(panel.locator('a[href="https://islamansiklopedisi.org.tr/huneyn-b-ishak"] bdi')).toHaveAttribute('lang', 'tr')
  await main.locator('[data-testid="bh-chip"][data-path="optics"]').focus()
  await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-path', 'optics')
  await expect(main.getByTestId('bh-route')).toContainText('Translated on the spot')
  await expect(main.locator('.bh-local')).toHaveCount(1)
  await expect(main.locator('.bh-bookg')).toHaveCount(0)
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('xəritədə yola toxunma kitabı seçir; azaldılmış hərəkətdə nişan dərhal sonda', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('bh-reduced')).toBeVisible()
  const { x, y } = await routeMid(page, 'almagestLatin')
  await page.mouse.click(x, y)
  await expect(main.getByTestId('bh-panel')).toHaveAttribute('data-path', 'almagestLatin')
  await expect(main.locator('[data-testid="bh-chip"][data-path="almagestLatin"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('bh-panel')).toContainText('Gerard of Cremona')
  await expect(main.getByTestId('bh-route')).toContainText('Toledo')
  await main.locator('[data-testid="bh-chip"][data-path="kalila"]').click()
  await expect(main.getByTestId('bh-panel')).toContainText('757')
  await expect(main.getByTestId('bh-route')).toContainText('Basra')
  const seg = main.locator('.bh-seg').first()
  expect(await seg.evaluate(el => getComputedStyle(el).animationName)).toBe('none')
  // nişan Bəsrədə (Kəlilə yolunun sonu) — atributu React qoyur, JS hərəkəti yoxdur
  const end = await main.locator('.bh-route[data-path="kalila"] .bh-route__hit').last().evaluate((el) => { const p = el.getPointAtLength(el.getTotalLength()); return [p.x, p.y] })
  const tr = await main.locator('.bh-bookg').getAttribute('transform')
  const [bx, by] = tr.match(/-?[\d.]+/g).map(Number)
  expect(Math.abs(bx - end[0])).toBeLessThan(1.5)
  expect(Math.abs(by - end[1])).toBeLessThan(1.5)
})

test('mübahisə: üç baxış, tənqidi baxışda Gutas; İslam tarixi keçidi; bütün mənbələr', async ({ page }) => {
  const main = await open(page)
  const debate = await reach(page, 'bh-debate')
  await expect(debate.locator('[data-view]')).toHaveCount(3)
  await expect(debate.locator('[data-view="critique"]')).toContainText('Dimitri Gutas')
  await expect(debate.locator('[data-view="critique"] a[href="https://plato.stanford.edu/entries/arabic-islamic-greek/"]')).toHaveCount(1)
  await expect(debate.locator('[data-view="tradition"] a[href="https://islamansiklopedisi.org.tr/beytulhikme"]')).toHaveCount(1)
  await expect(main.getByTestId('bh-history-link')).toHaveAttribute('href', '/en/history')
  await expect(main.getByTestId('bh-sources').locator('a')).toHaveCount(19)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('seçilən yol bir dəfə çəkilir, nişan yol boyunca gedib sonda dayanır', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('bh-reduced')).toHaveCount(0)
    // ilk render — animasiya yoxdur (prerender ilə eyni)
    await expect(main.locator('.bh-sel.is-anim')).toHaveCount(0)
    await main.locator('[data-testid="bh-chip"][data-path="almagestLatin"]').click()
    expect(await main.locator('.bh-seg').first().evaluate(el => getComputedStyle(el).animationName)).toBe('bh-draw')
    const end = await main.locator('.bh-route[data-path="almagestLatin"] .bh-route__hit').last().evaluate((el) => { const p = el.getPointAtLength(el.getTotalLength()); return [p.x, p.y] })
    const at = async () => (await main.locator('.bh-bookg').getAttribute('transform')).match(/-?[\d.]+/g).map(Number)
    await expect.poll(async () => { const [x, y] = await at(); return Math.hypot(x - end[0], y - end[1]) < 1.5 }, { timeout: 5000 }).toBe(true)
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/bayt-al-hikma`)
      await main.locator('[data-testid="bh-chip"][data-path="galen"]').click()
      await reach(page, 'bh-debate')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('بيت الحكمة وحركة الترجمة')
      }
      expect(await serious(page, ['.bh-page']), `${base}/bayt-al-hikma (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/bayt-al-hikma', '/en/bayt-al-hikma', '/ar/bayt-al-hikma']) {
    const main = await open(page, path)
    await main.locator('[data-testid="bh-chip"][data-path="kalila"]').click()
    await reach(page, 'bh-debate')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of await main.getByTestId('bh-chip').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
  }
})
