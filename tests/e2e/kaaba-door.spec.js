// ═══════════════════════════════════════════════════════
// /kaaba-door — «Kəbənin qapısı və açarı»
//   • qapı şəkli + 8 hissə düyməsi; düymə/şəkil toxunuşu izah panelini dəyişir (aria-pressed, status)
//   • qapını aç/bağla: vəziyyət status ilə elan olunur; azaldılmış hərəkətdə keçid yoxdur, icazədə — transform
//   • qapıdakı ayələr saytın mətni + tərcümə (Asad); açar: Buxari keçidləri, 4:58 saytın mətni, «rəvayət» nişanı
//   • /kiswa keçidi (qapı pərdəsi); axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// Yeni /api çağırışı yoxdur (tərcümə — statik /data/kaaba-door-ayah/<dil>.json).
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'
import { KD_AR } from '../../src/data/kaabaDoorAyahs.gen.js'

const TITLE_EN = 'The Kaaba door and its key'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/kaaba-door') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('kd-chip')).toHaveCount(8)
  return main
}

test('hissələr: düymələr paneli dəyişir, qapıdakı ayələr saytın mətni, mənbə linkləri', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const panel = main.getByTestId('kd-panel')
  await expect(panel).toHaveAttribute('data-part', 'leaves')
  await expect(panel).toContainText('pure gold')
  await expect(panel.locator('a[href^="https://web.archive.org/"]')).toHaveCount(1)
  const chip = main.locator('[data-testid="kd-chip"][data-part="ayahs"]')
  await chip.click()
  await expect(chip).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('kd-status')).toHaveText('Ayahs on the door')
  const ayah = panel.getByTestId('kd-panel-ayah')
  await expect(ayah).toHaveCount(6)
  await expect(ayah.first().locator('.kh-ayah__ar')).toContainText(KD_AR['15:46'])
  await expect(ayah.first().locator('.kh-ayah__tr small')).toContainText('Asad')
  await expect(ayah.first().locator('a.kh-ayah__ref')).toHaveAttribute('href', /\/en\/quran\/15-[a-z-]+\?a=46$/)
  // Klaviatura
  await main.locator('[data-testid="kd-chip"][data-part="lock"]').focus()
  await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-part', 'lock')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('şəkildə toxunma hissəni seçir; qapı açılır və bağlanır', async ({ page }) => {
  const main = await open(page)
  await main.locator('.kd-wall .kd-part[data-part="names"] circle').first().click({ force: true })
  await expect(main.getByTestId('kd-panel')).toHaveAttribute('data-part', 'names')
  const toggle = main.getByTestId('kd-door-toggle')
  await expect(toggle).toHaveText(/Open the door/)
  await toggle.click()
  await expect(main.locator('.kd-scene')).toHaveAttribute('data-open', '1')
  await expect(main.getByTestId('kd-door-status')).toHaveText('The door is open')
  await expect(toggle).toHaveText(/Close the door/)
  await toggle.click()
  await expect(main.getByTestId('kd-door-status')).toHaveText('The door is closed')
})

test('azaldılmış hərəkət → keçid yoxdur', async ({ page }) => {
  const main = await open(page)
  const dur = await main.locator('.kd-leaf--l').evaluate(el => getComputedStyle(el).transitionDuration)
  expect(dur).toBe('0s')
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('taylar transform ilə açılır', async ({ page }) => {
    const main = await open(page)
    const leaf = main.locator('.kd-leaf--l')
    expect(await leaf.evaluate(el => getComputedStyle(el).transitionProperty)).toBe('transform')
    await main.getByTestId('kd-door-toggle').click()
    await expect.poll(() => leaf.evaluate(el => getComputedStyle(el).transform)).not.toBe('none')
  })
})

test('açar: Buxari keçidləri, «rəvayət» nişanı, 4:58 saytın mətni; kisə düyməsi', async ({ page }) => {
  const main = await open(page)
  const keepers = await reach(page, 'kd-keepers')
  await expect(keepers.getByTestId('kd-hadith-link')).toHaveCount(2)
  await expect(keepers.getByTestId('kd-hadith-link').first()).toHaveAttribute('href', '/en/hadith-library#bukhari/64/4289')
  const returned = keepers.locator('[data-id="returned"]')
  await expect(returned.getByTestId('kd-reported')).toContainText('Reported in the sira and tafsir sources')
  await expect(returned.getByTestId('kd-key-ayah').locator('.kh-ayah__ar')).toContainText(KD_AR['4:58'])
  await expect(returned.getByTestId('kd-key-ayah').locator('a.kh-ayah__ref')).toHaveAttribute('href', /\/en\/quran\/4-[a-z-]+\?a=58$/)
  const kt = main.getByTestId('kd-key-toggle')
  await kt.click()
  await expect(main.getByTestId('kd-key-status')).toHaveText('The key is in its bag')
  // muzey kisəsi: ayələr <details> içində
  const bag = main.locator('[data-testid="kd-bag"][data-id="bag1137"]')
  await bag.locator('summary').click()
  await expect(bag.locator('.kh-ayah__ar').first()).toContainText(KD_AR['27:30'])
})

test('qapı pərdəsi üçün Kisva səhifəsinə keçid', async ({ page }) => {
  const main = await open(page)
  await main.getByTestId('kd-kiswa-link').click()
  await expect(page).toHaveURL(/\/en\/kiswa$/)
  await expect(page.getByRole('main').filter({ has: page.getByRole('heading', { level: 1, name: 'The Kaaba’s covering: the kiswa up close' }) })).toBeVisible()
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/kaaba-door`)
      await main.locator('[data-testid="kd-chip"][data-part="fatiha"]').click()
      await main.getByTestId('kd-door-toggle').click()
      await (await reach(page, 'kd-bags')).locator('summary').first().click()
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('باب الكعبة ومفتاحها')
        await expect(main.locator('.kh-ayah__tr')).toHaveCount(0)
      }
      expect(await serious(page, ['.kd-page']), `${base}/kaaba-door (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/kaaba-door', '/en/kaaba-door', '/ar/kaaba-door']) {
    const main = await open(page, path)
    await main.getByTestId('kd-door-toggle').click()
    await main.locator('[data-testid="kd-chip"][data-part="sill"]').click()
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of await main.getByTestId('kd-chip').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    expect((await main.getByTestId('kd-door-toggle').boundingBox()).height).toBeGreaterThanOrEqual(44)
  }
})
