// ═══════════════════════════════════════════════════════
// /mihrab — «Mehrab və qiblə»
//   • qurucu: 8 addım (Növbəti/Əvvəlki, aria-disabled — fokus düymədə qalır), 4 üslub, plan, status;
//     yazı addımında iki ayə (saytın Quran mətni + tərcümə faylı); təpəliksiz üslubda qeyd
//   • qiblə: bölgə düymələri kartı və kompası dəyişir; /qibla və /sine-quadrant keçidləri
//   • fərqli istiqamətli məscidlər: hal düymələri, mənbədəki dərəcələr kompasda, bugünkü hesab
//   • hərəkətə icazə → mh-drop (sonlu); axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// Xarici sorğu yoxdur (mənbələr yalnız linkdir; tərcümə — saytın öz /data faylı) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'The mihrab and the qibla'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/mihrab') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.mh-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('mh-step')).toHaveCount(8)
  return main
}

test('qurucu: addımlar, üslublar, plan, status, klaviatura', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const panel = main.getByTestId('mh-panel')
  const svg = main.getByTestId('mh-svg')
  await expect(panel).toHaveAttribute('data-step', 'wall')
  await expect(svg).toHaveAttribute('data-step', '0')
  await expect(main.getByTestId('mh-status')).toContainText('Step 1 of 8')
  const prev = main.getByTestId('mh-prev')
  const next = main.getByTestId('mh-next')
  await expect(prev).toHaveAttribute('aria-disabled', 'true')
  await next.click()
  await expect(panel).toHaveAttribute('data-step', 'niche')
  await expect(panel).toContainText('ʿUmar ibn ʿAbd al-ʿAziz')
  await expect(panel.locator('a[href="https://islamansiklopedisi.org.tr/mihrap"] bdi')).toHaveAttribute('lang', 'tr')
  // görünməyən lay şəffafdır, görünən — tam
  expect(await main.locator('.mh-layer--hood').evaluate(el => getComputedStyle(el).opacity)).toBe('0')
  expect(await main.locator('.mh-layer--niche').evaluate(el => getComputedStyle(el).opacity)).toBe('1')
  // klaviatura: fokus «Növbəti»də qalır
  await next.focus()
  for (let i = 0; i < 6; i++) await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-step', 'crest')
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await expect(next).toBeFocused()
  await expect(main.getByTestId('mh-nocrest')).toBeVisible()
  // Osmanlı üslubunda təpəlik var, plan beş üzlü
  await main.locator('[data-testid="mh-style"][data-style="ottoman"]').click()
  await expect(main.getByTestId('mh-art')).toHaveAttribute('data-style', 'ottoman')
  await expect(main.getByTestId('mh-plan')).toHaveAttribute('data-plan', 'penta')
  await expect(main.getByTestId('mh-nocrest')).toHaveCount(0)
  await expect(main.locator('.mh-crest')).toHaveCount(1)
  await expect(main.getByTestId('mh-stylecard')).toContainText('Süleymaniye')
  await expect(main.getByTestId('mh-status')).toContainText('Ottoman')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('yazı addımı: iki ayə saytın mətnindən və tərcümə ilə', async ({ page }) => {
  const main = await open(page)
  await main.locator('[data-testid="mh-step"][data-step="inscription"]').click()
  await expect(main.getByTestId('mh-panel')).toHaveAttribute('data-step', 'inscription')
  const ayahs = main.getByTestId('mh-ayah')
  await expect(ayahs).toHaveCount(2)
  await expect(ayahs.first()).toHaveAttribute('data-range', '2:144')
  await expect(ayahs.nth(1).locator('[lang="ar"]')).toContainText('ٱلْمِحْرَابَ')
  await expect(ayahs.first().locator('.kh-ayah__tr')).toBeVisible()
  await expect(ayahs.first().locator('.kh-ayah__ref')).toHaveAttribute('href', /\/en\/quran\/2-[a-z-]+\?a=144$/)
  await main.locator('[data-testid="mh-step"][data-step="hood"]').click()
  await expect(main.getByTestId('mh-ayahs')).toHaveCount(0)
})

test('qiblə: bölgələr, kompas, keçidlər; fərqli istiqamətli məscidlər', async ({ page }) => {
  const main = await open(page)
  const reg = await reach(page, 'mh-regions')
  const card = reg.getByTestId('mh-region-card')
  await expect(card).toHaveAttribute('data-region', 'maghrib')
  await expect(card.getByTestId('mh-trad')).toHaveText(/^90° — sunrise at the equinox$/)
  await reg.locator('[data-testid="mh-region"][data-region="syria"]').click()
  await expect(card).toHaveAttribute('data-region', 'syria')
  await expect(card).toContainText('Damascus')
  await expect(card.getByTestId('mh-trad')).toContainText('Suhayl')
  await expect(reg.locator('[data-testid="mh-region"][data-region="syria"]')).toHaveAttribute('aria-pressed', 'true')
  const rays = reg.getByTestId('mh-region-compass').locator('.mh-ray')
  await expect(rays).toHaveCount(2)
  await expect(reg.getByTestId('mh-qibla-link')).toHaveAttribute('href', '/en/qibla')
  await expect(reg.getByTestId('mh-sine-link')).toHaveAttribute('href', '/en/sine-quadrant')

  const cases = await reach(page, 'mh-cases')
  const cc = cases.getByTestId('mh-case-card')
  await expect(cc).toHaveAttribute('data-case', 'cairo')
  await expect(cases.getByTestId('mh-case-compass').locator('.mh-ray--rec')).toHaveCount(7)
  await expect(cc).toContainText('al-Maqrizi')
  await cases.locator('[data-testid="mh-case"][data-case="morocco"]').click()
  await expect(cc).toHaveAttribute('data-case', 'morocco')
  await expect(cases.getByTestId('mh-case-compass').locator('.mh-sector')).toHaveCount(3)
  await expect(cc).toContainText('91°–97°')
  await cases.locator('[data-testid="mh-case"][data-case="cordoba"]').click()
  await expect(cc.getByTestId('mh-case-modern')).toHaveText(/\d+°$/)
  await expect(main.getByTestId('mh-sources').locator('a')).toHaveCount(7)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('yeni lay bir dəfə enir (mh-drop, sonlu)', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('mh-reduced')).toHaveCount(0)
    await main.getByTestId('mh-next').click()
    const niche = main.locator('.mh-layer--niche')
    expect(await niche.evaluate(el => getComputedStyle(el).animationName)).toBe('mh-drop')
    expect(await niche.evaluate(el => getComputedStyle(el).animationIterationCount)).toBe('1')
  })
})

test('azaldılmış hərəkət: qeyd görünür, animasiya yoxdur', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('mh-reduced')).toBeVisible()
  await main.getByTestId('mh-next').click()
  expect(await main.locator('.mh-layer--niche').evaluate(el => getComputedStyle(el).animationName)).toBe('none')
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/mihrab`)
      await main.locator('[data-testid="mh-step"][data-step="inscription"]').click()
      await main.locator('[data-testid="mh-style"][data-style="tile"]').click()
      await reach(page, 'mh-cases')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('المحراب والقبلة')
      }
      expect(await serious(page, ['.mh-page']), `${base}/mihrab (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/mihrab', '/en/mihrab', '/ar/mihrab']) {
    const main = await open(page, path)
    await main.locator('[data-testid="mh-style"][data-style="mamluk"]').click()
    await main.locator('[data-testid="mh-step"][data-step="inscription"]').click()
    await reach(page, 'mh-cases')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('mh-step').all(), ...await main.getByTestId('mh-style').all(),
      ...await main.getByTestId('mh-region').all(), ...await main.getByTestId('mh-case').all()]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
