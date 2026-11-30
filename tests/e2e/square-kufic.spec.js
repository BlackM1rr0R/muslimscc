// ═══════════════════════════════════════════════════════
// /square-kufic — «Kvadrat kufi qurucusu»
//   • başlanğıc: 15 × 15, «Allah» nümunəsi, sxematik qeyd; xanaya klik sayı dəyişir, «Geri al» qaytarır
//   • klaviatura: oxlar + Boşluq, aria-live status
//   • nümunələr: «Lə iləhə illəllah» şəbəkəni 19 × 19 edir; dörd qat simmetriya (çəkmə və «simmetrik et»)
//   • ixrac: SVG və PNG fayl kimi yüklənir (yalnız brauzerdə)
//   • axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur, düymələr ≥ 44px
// Xarici sorğu yoxdur — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/square-kufic') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.kf-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('kf-editor')).toBeVisible()
  return main
}
const tilesNow = async (main) => Number((await main.getByTestId('kf-count').innerText()).match(/\d+/)?.[0] || 0)
// Şəbəkənin (r, c) xanasının mərkəzinə klik (0-dan)
async function clickCell(page, main, r, c) {
  const svg = main.getByTestId('kf-svg')
  await svg.scrollIntoViewIfNeeded()
  const n = Number(await main.getByTestId('kf-editor').getAttribute('data-size'))
  const b = await svg.boundingBox()
  await page.mouse.click(b.x + (c + 0.5) * b.width / n, b.y + (r + 0.5) * b.height / n)
}

test('başlanğıc «Allah»; klik, sürükləmə və «Geri al»', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Square Kufic builder: banna’i brick script')
  const ed = main.getByTestId('kf-editor')
  await expect(ed).toHaveAttribute('data-size', '15')
  await expect(ed).toHaveAttribute('data-preset', 'allah')
  await expect(main.locator('[data-testid="kf-preset"][data-preset="allah"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('kf-schematic')).toContainText('schematic reconstructions')
  const n0 = await tilesNow(main)
  expect(n0).toBeGreaterThan(30)
  await clickCell(page, main, 0, 0)
  await expect.poll(() => tilesNow(main)).toBe(n0 + 1)
  await expect(ed).toHaveAttribute('data-preset', '')
  // sürükləmə: bir sətir boyu
  const svg = main.getByTestId('kf-svg')
  const b = await svg.boundingBox()
  const cell = b.width / 15
  await page.mouse.move(b.x + cell * 0.5, b.y + cell * 14.5)
  await page.mouse.down()
  await page.mouse.move(b.x + cell * 5.5, b.y + cell * 14.5, { steps: 10 })
  await page.mouse.up()
  await expect.poll(() => tilesNow(main)).toBe(n0 + 7)
  await main.getByTestId('kf-undo').click()
  await expect.poll(() => tilesNow(main)).toBe(n0 + 1)
  await main.getByTestId('kf-undo').click()
  await expect.poll(() => tilesNow(main)).toBe(n0)
  // kərpic aləti silir
  await main.locator('[data-testid="kf-tool"][data-tool="brick"]').click()
  await clickCell(page, main, 3, 11) // «الله»-dakı əlif
  await expect.poll(() => tilesNow(main)).toBe(n0 - 1)
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('klaviatura: oxlar xananı seçir, Boşluq dəyişir, status elan olunur', async ({ page }) => {
  const main = await open(page)
  const canvas = main.getByTestId('kf-canvas')
  await canvas.focus()
  await expect(canvas).toBeFocused()
  const n0 = await tilesNow(main)
  await page.keyboard.press('ArrowUp')
  await expect(main.getByTestId('kf-status')).toHaveText(/^Row 7, column 8: (tile|brick)$/)
  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowLeft')
  await expect(main.getByTestId('kf-status')).toHaveText('Row 7, column 1: brick')
  await page.keyboard.press('Space')
  await expect(main.getByTestId('kf-status')).toHaveText('Row 7, column 1: tile')
  await expect.poll(() => tilesNow(main)).toBe(n0 + 1)
  await expect(canvas).toHaveAttribute('aria-label', /Grid 15 × 15, \d+ tiles/)
})

test('nümunələr və dörd qat simmetriya', async ({ page }) => {
  const main = await open(page)
  const ed = main.getByTestId('kf-editor')
  await main.locator('[data-testid="kf-preset"][data-preset="shahada"]').click()
  await expect(ed).toHaveAttribute('data-size', '19')
  await expect(main.getByTestId('kf-size')).toHaveValue('19')
  await expect(main.getByTestId('kf-status')).toContainText('The grid became 19 × 19')
  await expect(main.locator('[data-testid="kf-preset"][data-preset="shahada"] [lang="ar"]')).toContainText('إِلَّا')
  await main.locator('[data-testid="kf-preset"][data-preset="muhammad"]').click()
  await expect(ed).toHaveAttribute('data-sym', '0')
  await main.getByTestId('kf-make4').click()
  await expect(ed).toHaveAttribute('data-sym', '1')
  await expect(main.getByTestId('kf-symstate')).toHaveText('The design has four-fold rotational symmetry.')
  // simmetriya ilə çəkmək: bir klik = dörd kaşı
  await main.getByTestId('kf-clear').click()
  await expect.poll(() => tilesNow(main)).toBe(0)
  await main.getByTestId('kf-sym').click()
  await expect(main.getByTestId('kf-sym')).toHaveAttribute('aria-pressed', 'true')
  await clickCell(page, main, 1, 2)
  await expect.poll(() => tilesNow(main)).toBe(4)
  await expect(ed).toHaveAttribute('data-sym', '1')
  // ölçü dəyişmə: naxış ortada qalır
  await main.getByTestId('kf-size').selectOption('25')
  await expect(ed).toHaveAttribute('data-size', '25')
  await expect.poll(() => tilesNow(main)).toBe(4)
  await expect(ed).toHaveAttribute('data-sym', '1')
})

test('ixrac: SVG və PNG fayl kimi yüklənir', async ({ page }) => {
  const main = await open(page)
  await main.locator('[data-testid="kf-palette"][data-palette="cobalt"]').click()
  const [svgDl] = await Promise.all([page.waitForEvent('download'), main.getByTestId('kf-svgdl').click()])
  expect(svgDl.suggestedFilename()).toBe('square-kufic-muslims-cc.svg')
  const svgText = fs.readFileSync(await svgDl.path(), 'utf8')
  expect(svgText.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
  expect(svgText).toContain('#22408e')
  await expect(main.getByTestId('kf-status')).toHaveText('File downloaded.')
  const [pngDl] = await Promise.all([page.waitForEvent('download'), main.getByTestId('kf-pngdl').click()])
  expect(pngDl.suggestedFilename()).toBe('square-kufic-muslims-cc.png')
  const png = fs.readFileSync(await pngDl.path())
  expect(png.subarray(1, 4).toString()).toBe('PNG')
  expect(png.readUInt32BE(16)).toBe(15 * 40)
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/square-kufic`)
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('صانع الخط الكوفي المربّع: كتابة البنّائي بالآجر')
      }
      await main.locator('[data-testid="kf-preset"][data-preset="shahada"]').click()
      expect(await serious(page, ['.kf-page']), `${base}/square-kufic (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/square-kufic', '/en/square-kufic', '/ar/square-kufic']) {
    const main = await open(page, path)
    await main.locator('[data-testid="kf-preset"][data-preset="shahada"]').click()
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of await main.locator('.kf-chip, .kf-btn, [data-testid="kf-size"]').all()) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
