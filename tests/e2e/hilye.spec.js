// ═══════════════════════════════════════════════════════
// /hilye — «Hilyə-i Şərif»
//   • lövhədə bəsmələ və 21:107 (saytın mətni); 8 addım: düymələr, ox düymələri (RTL-də tərsinə), Home/End
//   • göbək qeydi: Tirmizi 3638, zəif, dəlil deyil; hədis mətni yoxdur
//   • ayə addımında tərcümə + nəşrin adı; TDV mənbə linki
//   • azaldılmış hərəkət → statik; icazə → hl-in; axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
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

async function open(page, path = '/en/hilye') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('hl-chip')).toHaveCount(8)
  return main
}

test('lövhə və göbək qeydi: bəsmələ, 21:107, zəif dərəcə, hədis mətni yoxdur', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Hilye-i Sherif')
  const art = main.getByTestId('hl-art')
  await expect(art.locator('.hl-basmala')).toHaveText(KH_AR['1:1'])
  await expect(art.locator('.hl-ayet p')).toHaveText(KH_AR['21:107'])
  const note = main.getByTestId('hl-gobek-note')
  await expect(note).toContainText('Tirmidhi 3638')
  await expect(main.getByTestId('hl-grade')).toContainText('Daif (Al-Albani, Ahmad Shakir, Zubair Ali Zai)')
  await expect(note).toContainText('not as evidence')
  await expect(note.locator('a[href="https://sunnah.com/tirmidhi:3638"]')).toHaveCount(1)
  await expect(main).not.toContainText('الممغط')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('addımlar: düymələr, ox düymələri, Home/End; ayə addımında tərcümə və TDV linki', async ({ page }) => {
  const main = await open(page)
  const panel = main.getByTestId('hl-panel')
  await expect(panel).toHaveAttribute('data-part', 'basmakam')
  await expect(main.getByTestId('hl-count')).toHaveText('Part 1 of 8')
  await expect(panel.getByTestId('hl-ayah').locator('.kh-ayah__tr small')).toContainText('Asad')
  await expect(panel.locator('a[href="https://islamansiklopedisi.org.tr/hilye"]')).toHaveCount(1)
  await main.getByTestId('hl-next').click()
  await expect(panel).toHaveAttribute('data-part', 'gobek')
  await expect(main.getByTestId('hl-status')).toHaveText('Part 2 of 8: Göbek (centre)')
  // ox düymələri düymə qrupunda
  await main.locator('[data-testid="hl-chip"][data-part="gobek"]').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(panel).toHaveAttribute('data-part', 'halife')
  await expect(main.locator('[data-testid="hl-chip"][data-part="halife"]')).toBeFocused()
  await expect(panel.getByTestId('hl-names')).toContainText('Abu Bakr')
  await expect(panel.getByTestId('hl-names')).toContainText('Ali')
  await page.keyboard.press('ArrowRight')
  await expect(panel).toHaveAttribute('data-part', 'ayet')
  await expect(panel.getByTestId('hl-ayah')).toHaveAttribute('data-range', '21:107')
  await expect(panel.getByTestId('hl-ayah').locator('.kh-ayah__tr p')).toContainText('grace towards all the worlds')
  await page.keyboard.press('End')
  await expect(panel).toHaveAttribute('data-part', 'pervaz')
  await main.getByTestId('hl-next').click()
  await expect(panel).toHaveAttribute('data-part', 'basmakam')
  await main.getByTestId('hl-prev').click()
  await expect(panel).toHaveAttribute('data-part', 'pervaz')
})

test('lövhədə toxunma hissəni seçir', async ({ page }) => {
  const main = await open(page)
  await main.locator('.hl-ayet').click()
  await expect(main.getByTestId('hl-panel')).toHaveAttribute('data-part', 'ayet')
  await main.locator('.hl-caliph').first().click()
  await expect(main.getByTestId('hl-panel')).toHaveAttribute('data-part', 'halife')
})

test('azərbaycanca: 21:107 tərcüməsi tam, nəşrin adı ilə', async ({ page }) => {
  const main = await open(page, '/hilye')
  await main.locator('[data-testid="hl-chip"][data-part="ayet"]').click()
  const tr = main.getByTestId('hl-panel').getByTestId('hl-ayah')
  await expect(tr.locator('.kh-ayah__tr small')).toContainText('Məmmədəliyev')
  await expect(tr.locator('.kh-ayah__tr p')).toContainText('əbədi səadətə nail olacaqlar')
})

test('ərəbcə (RTL): ox düymələri tərsinə, tərcümə yoxdur', async ({ page }) => {
  const main = await open(page, '/ar/hilye')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await main.locator('[data-testid="hl-chip"][data-part="basmakam"]').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(main.getByTestId('hl-panel')).toHaveAttribute('data-part', 'gobek')
  await expect(main.locator('.kh-ayah__tr')).toHaveCount(0)
})

test('azaldılmış hərəkət → statik', async ({ page }) => {
  const main = await open(page)
  expect(await main.locator('.hl-basmakam').evaluate(el => getComputedStyle(el).animationName)).toBe('none')
  await expect(main.getByTestId('hl-replay')).toBeHidden()
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('lövhə hissə-hissə yığılır; yenidən yığ', async ({ page }) => {
    const main = await open(page)
    expect(await main.locator('.hl-basmakam').evaluate(el => getComputedStyle(el).animationName)).toBe('hl-in')
    await main.getByTestId('hl-replay').click()
    await expect(main.locator('.hl-basmakam')).toHaveCount(1)
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/hilye`)
      await main.locator('[data-testid="hl-chip"][data-part="ayet"]').click()
      if (base === '/ar') await expect(main.getByRole('heading', { level: 1 })).toHaveText('الحلية الشريفة')
      expect(await serious(page, ['.hl-page']), `${base}/hilye (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/hilye', '/en/hilye', '/ar/hilye']) {
    const main = await open(page, path)
    await main.locator('[data-testid="hl-chip"][data-part="ayet"]').click()
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('hl-chip').all(), main.getByTestId('hl-next'), main.getByTestId('hl-prev')]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
