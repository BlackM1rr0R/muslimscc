// ═══════════════════════════════════════════════════════
// /zamzam — «Zəmzəm quyusu»
//   • kəsik: 6 hissə düyməsi; düymə/şəkil toxunuşu izah panelini dəyişir (aria-pressed), mənbə linkləri lang ilə
//   • «Nasosu işə sal» → borularda su, səviyyə enir (azaldılmış hərəkətdə statik son vəziyyət), status elan edir;
//     paylama sxemi də eyni nasosdan asılıdır
//   • paylama: addımlar (Növbəti/Əvvəlki, aria-disabled — fokus düymədə qalır), sxemdəki düyünə toxunma
//   • tarix: Buxari 3364 — saytın hədis kitabxanasına keçid (mətn yoxdur), «rəvayət olunur» nişanı
//   • hərəkətə icazə → zz-draw və sonsuz axın (transform); axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'The Zamzam well'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/zamzam') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.zz-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('zz-chip')).toHaveCount(6)
  return main
}

test('hissələr: düymələr paneli dəyişir, mənbə linkləri, klaviatura', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const panel = main.getByTestId('zz-panel')
  await expect(panel).toHaveAttribute('data-part', 'opening')
  await expect(panel).toContainText('reinforced concrete collar')
  await expect(panel.locator('a[href^="https://web.archive.org/"] bdi')).toHaveAttribute('lang', 'en')
  const we = main.locator('[data-testid="zz-chip"][data-part="weathered"]')
  await we.click()
  await expect(we).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toHaveAttribute('data-part', 'weathered')
  await expect(panel).toContainText('0.5')
  await main.locator('[data-testid="zz-chip"][data-part="springs"]').focus()
  await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-part', 'springs')
  await expect(panel.getByTestId('zz-historical')).toBeVisible()
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('şəkildə toxunma hissəni seçir', async ({ page }) => {
  const main = await open(page)
  await main.locator('.zz-part[data-part="pump"] .zz-pump').click({ position: { x: 4, y: 4 } })
  await expect(main.getByTestId('zz-panel')).toHaveAttribute('data-part', 'pump')
  await expect(main.locator('[data-testid="zz-chip"][data-part="pump"]')).toHaveAttribute('aria-pressed', 'true')
})

test('nasos: azaldılmış hərəkətdə statik son vəziyyət, status, paylama sxemi', async ({ page }) => {
  const main = await open(page)
  const art = main.getByTestId('zz-art')
  const status = main.getByTestId('zz-status')
  await expect(art).toHaveAttribute('data-pump', 'off')
  await expect(status).toHaveText(/The pump is off/)
  const wline = main.locator('[data-testid="zz-svg"] .zz-wline').first()
  expect(await wline.evaluate(el => getComputedStyle(el).strokeDashoffset)).not.toMatch(/^0(px)?$/)
  const btn = main.getByTestId('zz-pump')
  await btn.click()
  await expect(btn).toHaveAttribute('aria-pressed', 'true')
  await expect(btn).toHaveText(/Switch the pump off/)
  await expect(art).toHaveAttribute('data-pump', 'on')
  await expect(status).toContainText('The pump is running')
  await expect(main.getByTestId('zz-reduced')).toBeVisible()
  // statik son vəziyyət: su xətləri tam, səviyyə enib, axın ştrixləri gizli, animasiya yoxdur
  expect(await wline.evaluate(el => getComputedStyle(el).strokeDashoffset)).toMatch(/^0(px)?$/)
  expect(await wline.evaluate(el => getComputedStyle(el).animationName)).toBe('none')
  expect(await main.locator('.zz-level').evaluate(el => getComputedStyle(el).transform)).not.toBe('none')
  expect(await main.locator('.zz-run').first().evaluate(el => getComputedStyle(el).opacity)).toBe('0')
  await expect(main.getByTestId('zz-supply-svg')).toHaveClass(/is-pump/)
  await btn.click()
  await expect(art).toHaveAttribute('data-pump', 'off')
  await expect(main.getByTestId('zz-supply-svg')).not.toHaveClass(/is-pump/)
})

test('paylama addımları və tarixdə hədis istinadı', async ({ page }) => {
  const main = await open(page)
  const sf = await reach(page, 'zz-supply')
  const panel = sf.getByTestId('zz-supply-panel')
  await expect(panel).toHaveAttribute('data-step', 'well')
  const prev = sf.getByTestId('zz-supply-prev')
  const next = sf.getByTestId('zz-supply-next')
  await expect(prev).toHaveAttribute('aria-disabled', 'true')
  for (let i = 0; i < 6; i++) await next.click()
  await expect(panel).toHaveAttribute('data-step', 'madinah')
  await expect(panel).toContainText('Step 7 of 7')
  await expect(panel).toContainText('16,000')
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await prev.click()
  await expect(panel).toHaveAttribute('data-step', 'tankers')
  await sf.locator('[data-testid="zz-supply-step"][data-step="reservoir"]').click()
  await expect(panel).toContainText('10,000')
  await sf.locator('.zz-node[data-node="plant"] .zz-bld').first().click({ position: { x: 4, y: 4 } })
  await expect(panel).toHaveAttribute('data-step', 'plant')
  await expect(sf.locator('[data-testid="zz-supply-step"][data-step="plant"]')).toHaveAttribute('aria-pressed', 'true')

  const link = main.getByTestId('zz-hadith-link')
  await expect(link).toHaveAttribute('href', '/en/hadith-library#bukhari/60/3364')
  await expect(link).toContainText('Bukhari 3364')
  await expect(main.getByTestId('zz-reported')).toHaveCount(1)
  await expect(main.getByTestId('zz-hist')).toHaveCount(9)
  await expect(main.getByTestId('zz-sources').locator('a')).toHaveCount(6)
})

// Vizual QA 2026-12-14 (A1): hər kartda bir "Mənbələr:" sətri; ayırıcı " · " CSS-dədir (mətn düyünü deyil) və
// keçidin ilk sözünə yapışır — dar ekranda sətrin sonunda tək qalmır
test('tarix kartları: bir mənbə sətri, ayırıcı keçidə yapışıq (360px)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const main = await open(page, '/zamzam')
  await reach(page, 'zz-history')
  const hist = main.getByTestId('zz-hist')
  for (const li of await hist.all()) await expect(li.locator('.ui-src')).toHaveCount(1)
  const multi = main.locator('[data-testid="zz-hist"] .ui-src').filter({ has: page.locator('.ui-src__i + .ui-src__i') }).first()
  await expect(multi).toBeVisible()
  const res = await multi.evaluate((p) => {
    const items = [...p.querySelectorAll('.ui-src__i')]
    const sep = getComputedStyle(items[1], '::before').content
    // Ayırıcı keçidin sətrindədir: elementin keçiddən YUXARIDAKI sətir parçaları (varsa) yalnız
    // sətir sonunda asılı qalan boşluqdur — "·" ilə birlikdə əvvəlki sətirdə qalmır
    const aTop = items[1].querySelector('a').getClientRects()[0].top
    const above = [...items[1].getClientRects()].filter(r => r.top < aTop - 4).map(r => r.width)
    return { text: p.textContent, sep, display: getComputedStyle(p).display, above }
  })
  expect(res.text).not.toContain(' · ')
  expect(res.sep).toContain('·')
  expect(res.display).toBe('block')
  for (const w of res.above) expect(w).toBeLessThan(7)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('su xətti çəkilir, axın ştrixləri transform ilə hərəkət edir', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('zz-reduced')).toHaveCount(0)
    await main.getByTestId('zz-pump').click()
    expect(await main.locator('[data-testid="zz-svg"] .zz-wline').first().evaluate(el => getComputedStyle(el).animationName)).toBe('zz-draw')
    expect(await main.locator('[data-testid="zz-svg"] .zz-run--x').first().evaluate(el => getComputedStyle(el).animationName)).toBe('zz-fade, zz-run-x')
    expect(await main.locator('.zz-in--r').evaluate(el => getComputedStyle(el).animationName)).toBe('zz-nudge-r')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/zamzam`)
      await main.getByTestId('zz-pump').click()
      await main.locator('[data-testid="zz-chip"][data-part="bedrock"]').click()
      await reach(page, 'zz-history')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('بئر زمزم')
      }
      expect(await serious(page, ['.zz-page']), `${base}/zamzam (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/zamzam', '/en/zamzam', '/ar/zamzam']) {
    const main = await open(page, path)
    await main.getByTestId('zz-pump').click()
    await main.locator('[data-testid="zz-chip"][data-part="alluvium"]').click()
    await reach(page, 'zz-history')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('zz-chip').all(), ...await main.getByTestId('zz-supply-step').all(), main.getByTestId('zz-pump'), main.getByTestId('zz-hadith-link')]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
