// ═══════════════════════════════════════════════════════
// /islam-iman-ihsan — «İslam, İman, İhsan»
//   • üç mərtəbə: dairələr + sekmələr (klik, ox düymələri, RTL-də tərs; dairəyə klik), panel hündürlüyü sabit
//   • İslamın 5, imanın 6 rüknü: ayə «göstər» ilə açılır (aria-expanded), tərcümə, lüğət keçidi
//   • ihsanın iki dərəcəsi; İslam və iman — ayrı / birlikdə (aria-pressed, sxem, aria-live)
//   • Cəbrayıl hədisi: istinad kitabxanaya aparır; «Üç əsas» dərsi, /tawheed, lüğət keçidləri
//   • axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur, toxunma ≥ 44px
// Xarici sorğu yoxdur (mənbələr yalnız linkdir; tərcümə — saytın öz /data faylı) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'Islam, Iman, Ihsan — the Three Levels of the Religion'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/islam-iman-ihsan') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.dl-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('dl-tab')).toHaveCount(3)
  return main
}

test('üç mərtəbə: sekmələr, klaviatura, dairəyə klik, panel və ayə, gizli panel yer tutmur', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const rings = main.getByTestId('dl-rings')
  await expect(rings).toHaveAttribute('data-level', 'islam')
  const visible = () => rings.locator('[data-testid="dl-panel"][data-on="true"]')
  await expect(visible()).toHaveAttribute('data-level', 'islam')
  await expect(visible().getByTestId('dl-ayah')).toHaveCount(2)
  await expect(visible().getByTestId('dl-ayah').first()).toHaveAttribute('data-range', '3:19')
  await expect(visible().locator('.kh-ayah__tr').first()).toBeVisible()
  await expect(visible().getByTestId('dl-ayah').first().locator('.kh-ayah__ref')).toHaveAttribute('href', /\/en\/quran\/3-[a-z-]+\?a=19$/)
  // B1: gizli panellər yer tutmur — hündürlük yalnız aktiv paneldir
  const pBox = (await visible().boundingBox()).height
  expect(Math.abs((await rings.locator('.dl-panels').boundingBox()).height - pBox)).toBeLessThan(2)
  await expect(rings.locator('[data-testid="dl-panel"][data-on="false"]').first()).toBeHidden()
  await main.locator('[data-testid="dl-tab"][data-level="iman"]').click()
  await expect(rings).toHaveAttribute('data-level', 'iman')
  await expect(visible().getByTestId('dl-ayah').first()).toHaveAttribute('data-range', '2:177')
  await expect(visible().getByTestId('dl-gloss-link')).toHaveAttribute('href', '/en/glossary/iman')
  expect(Math.abs((await rings.locator('.dl-panels').boundingBox()).height - (await visible().boundingBox()).height)).toBeLessThan(2)
  // klaviatura: → / ← / End
  const iman = main.locator('[data-testid="dl-tab"][data-level="iman"]')
  await iman.focus()
  await page.keyboard.press('ArrowRight')
  await expect(rings).toHaveAttribute('data-level', 'ihsan')
  await expect(main.locator('[data-testid="dl-tab"][data-level="ihsan"]')).toBeFocused()
  await expect(main.locator('[data-testid="dl-tab"][data-level="ihsan"]')).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Home')
  await expect(rings).toHaveAttribute('data-level', 'islam')
  // dairəyə klik (siçan) — ən daxili dairə
  await rings.locator('[data-ring="ihsan"] circle').click()
  await expect(rings).toHaveAttribute('data-level', 'ihsan')
  await expect(visible().getByTestId('dl-ayah')).toHaveAttribute('data-range', '16:128')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('rüknlər: 5 + 6 kart, ayə açılır, lüğət keçidi; ihsanın iki dərəcəsi', async ({ page }) => {
  const main = await open(page)
  const islam = await reach(page, 'dl-pillars-islam')
  await expect(islam.getByTestId('dl-pillar')).toHaveCount(5)
  const hajj = islam.locator('[data-pillar="hajj"]')
  const tg = hajj.getByTestId('dl-pillar-toggle')
  await expect(tg).toHaveAttribute('aria-expanded', 'false')
  await expect(hajj.getByTestId('dl-ayah')).toHaveCount(0)
  await tg.click()
  await expect(tg).toHaveAttribute('aria-expanded', 'true')
  await expect(hajj.getByTestId('dl-ayah')).toHaveAttribute('data-range', '3:97')
  await expect(hajj.locator('.kh-ayah__tr')).toBeVisible()
  await tg.click()
  await expect(hajj.getByTestId('dl-ayah')).toHaveCount(0)
  await expect(hajj.getByTestId('dl-gloss-link')).toHaveAttribute('href', '/en/glossary/hajj')
  const iman = await reach(page, 'dl-pillars-iman')
  await expect(iman.getByTestId('dl-pillar')).toHaveCount(6)
  await iman.locator('[data-pillar="qadar"]').getByTestId('dl-pillar-toggle').click()
  await expect(iman.locator('[data-pillar="qadar"]').getByTestId('dl-ayah')).toHaveAttribute('data-range', '54:49')
  const ihsan = await reach(page, 'dl-ihsan')
  await expect(ihsan.getByTestId('dl-degree')).toHaveCount(2)
  await expect(ihsan.getByTestId('dl-degree').first()).toHaveAttribute('data-degree', 'mushahadah')
  await ihsan.getByTestId('dl-degree-toggle').click()
  await expect(ihsan.getByTestId('dl-ayah')).toHaveCount(2)
  await expect(main.getByTestId('dl-tawheed-link')).toHaveAttribute('href', '/en/tawheed')
})

test('İslam və iman: ayrı / birlikdə, sxem, aria-live; alimlər, hədis istinadları', async ({ page }) => {
  const main = await open(page)
  const rel = await reach(page, 'dl-rel')
  await expect(rel).toHaveAttribute('data-mode', 'together')
  const on = () => rel.locator('[data-testid="dl-rel-panel"][data-on="true"]')
  await expect(on()).toHaveAttribute('data-mode', 'together')
  await expect(on().getByTestId('dl-ayah').first()).toHaveAttribute('data-range', '49:14')
  await expect(on().getByTestId('dl-hadith-link').first()).toHaveAttribute('href', '/en/hadith-library#bukhari/2/27')
  const h0 = (await rel.locator('.dl-rel__panels').boundingBox()).height
  await rel.locator('[data-testid="dl-rel-btn"][data-mode="apart"]').click()
  await expect(rel).toHaveAttribute('data-mode', 'apart')
  await expect(rel.locator('[data-testid="dl-rel-btn"][data-mode="apart"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(rel.getByTestId('dl-rel-status')).toHaveAttribute('aria-live', 'polite')
  await expect(rel.getByTestId('dl-rel-status')).toContainText('whole religion')
  await expect(on().getByTestId('dl-ayah')).toHaveAttribute('data-range', '3:19')
  expect(Math.abs((await rel.locator('.dl-rel__panels').boundingBox()).height - h0)).toBeLessThan(2)
  await expect(main.getByTestId('dl-scholars').locator('li')).toHaveCount(3)
  await expect(main.getByTestId('dl-rel-note')).toBeVisible()
  await expect(main.getByTestId('dl-rel-note')).toContainText('not a judgement')
  await expect(main.getByTestId('dl-differ')).toContainText('al-Marwazi')
  // Cəbrayıl hədisi: Müslim 8 (Ömər), Buxari 50 + Müslim 9 (Əbu Hureyrə)
  const jib = main.getByTestId('dl-jibril')
  await expect(jib.getByTestId('dl-hadith-link')).toHaveCount(3)
  await expect(jib.getByTestId('dl-hadith-link').first()).toHaveAttribute('href', '/en/hadith-library#muslim/1/93')
  await expect(jib.getByTestId('dl-hadith-link').first()).toContainText('Muslim 8')
  await expect(main.getByTestId('dl-usul-link')).toHaveAttribute('href', '/en/learn/usul-ath-thalatha')
  await expect(main.getByTestId('dl-lesson-link')).toHaveCount(5)
  await expect(main.getByTestId('dl-sources').locator('a')).toHaveCount(15)
})

test('mündəricat: keçid başlığa fokus verir; «rüknlərə keç» keçidi', async ({ page }) => {
  const main = await open(page)
  await main.getByTestId('dl-toc').getByRole('link', { name: 'Pillars of iman' }).click()
  await expect(page.locator('#dl-iman-h')).toBeFocused()
  await expect(page.locator('#dl-iman-h')).toBeInViewport()
  await main.locator('[data-testid="dl-panel"][data-on="true"]').getByTestId('dl-go').click()
  await expect(page.locator('#dl-islam-h')).toBeFocused()
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/islam-iman-ihsan`)
      await main.locator('[data-testid="dl-tab"][data-level="iman"]').click()
      const islam = await reach(page, 'dl-pillars-islam')
      await islam.locator('[data-pillar="salah"]').getByTestId('dl-pillar-toggle').click()
      const rel = await reach(page, 'dl-rel')
      await rel.locator('[data-testid="dl-rel-btn"][data-mode="apart"]').click()
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('الإسلام والإيمان والإحسان — مراتب الدين الثلاث')
        await expect(main.locator('.kh-ayah__tr')).toHaveCount(0)
        // RTL: → əvvəlki sekməyə
        await main.locator('[data-testid="dl-tab"][data-level="iman"]').focus()
        await page.keyboard.press('ArrowRight')
        await expect(main.getByTestId('dl-rings')).toHaveAttribute('data-level', 'islam')
      }
      expect(await serious(page, ['.dl-page']), `${base}/islam-iman-ihsan (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/islam-iman-ihsan', '/en/islam-iman-ihsan', '/ar/islam-iman-ihsan']) {
    const main = await open(page, path)
    const iman = await reach(page, 'dl-pillars-iman')
    await iman.locator('[data-pillar="allah"]').getByTestId('dl-pillar-toggle').click()
    await reach(page, 'dl-sources')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('dl-tab').all(), ...await main.getByTestId('dl-pillar-toggle').all(),
      ...await main.getByTestId('dl-rel-btn').all()]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
