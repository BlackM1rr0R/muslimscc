// ═══════════════════════════════════════════════════════
// /tawheed — «Tövhid»
//   • üç növ: sekmələr (klik + ox düymələri, RTL-də tərs), panel, ayələr (saytın mətni + tərcümə), lüğət keçidləri
//   • nəfy | isbat: kəlmənin hissələri düymədir (aria-pressed), izah aria-live, təkrar klik — «bütöv»
//   • şərtlər: 8 kart, ayə «göstər» ilə açılır (aria-expanded), hədis istinadı kitabxanaya aparır
//   • mündəricat keçidi başlığa fokus verir; ana səhifədən «Ətraflı» keçidi
//   • axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur, toxunma ≥ 44px
// Xarici sorğu yoxdur (mənbələr yalnız linkdir; tərcümə — saytın öz /data faylı) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'Tawheed — the Oneness of Allah'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/tawheed') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.tw-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('tw-tab')).toHaveCount(3)
  return main
}

test('üç növ: sekmələr, klaviatura, panel, ayə və tərcümə, lüğət keçidləri', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const panel = main.getByTestId('tw-kind-panel')
  await expect(panel).toHaveAttribute('data-kind', 'rub')
  await expect(panel.getByTestId('tw-ayah')).toHaveCount(3)
  await expect(panel.getByTestId('tw-ayah').first()).toHaveAttribute('data-range', '7:54')
  await expect(panel.getByTestId('tw-ayah').first().locator('.kh-ayah__tr')).toBeVisible()
  await expect(panel.getByTestId('tw-ayah').first().locator('.kh-ayah__ref')).toHaveAttribute('href', /\/en\/quran\/7-[a-z-]+\?a=54$/)
  await main.locator('[data-testid="tw-tab"][data-kind="asma"]').click()
  await expect(panel).toHaveAttribute('data-kind', 'asma')
  await expect(panel.getByTestId('tw-opp')).toContainText('tamthil')
  await expect(panel.getByTestId('tw-gloss-link').first()).toHaveAttribute('href', '/en/glossary/al-asma-was-sifat')
  // klaviatura: ← / → / Home
  const asma = main.locator('[data-testid="tw-tab"][data-kind="asma"]')
  await asma.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(panel).toHaveAttribute('data-kind', 'ulu')
  await expect(main.locator('[data-testid="tw-tab"][data-kind="ulu"]')).toBeFocused()
  await expect(main.locator('[data-testid="tw-tab"][data-kind="ulu"]')).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Home')
  await expect(panel).toHaveAttribute('data-kind', 'rub')
  await expect(main.getByTestId('tw-three').getByTestId('tw-ayah')).toHaveAttribute('data-range', '19:65')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('nəfy | isbat: hissələr düymədir, izah dəyişir, təkrar klik — bütöv', async ({ page }) => {
  const main = await open(page)
  const split = await reach(page, 'tw-split')
  await expect(split).toHaveAttribute('data-part', 'all')
  const nafy = split.locator('[data-testid="tw-half"][data-half="nafy"]')
  const ithbat = split.locator('[data-testid="tw-half"][data-half="ithbat"]')
  await expect(nafy.locator('[lang="ar"]')).toHaveText('لَا إِلَٰهَ')
  await expect(ithbat.locator('[lang="ar"]')).toHaveText('إِلَّا ٱللَّهُ')
  await nafy.click()
  await expect(split).toHaveAttribute('data-part', 'nafy')
  await expect(nafy).toHaveAttribute('aria-pressed', 'true')
  await expect(split.getByTestId('tw-part-panel')).toHaveAttribute('aria-live', 'polite')
  await expect(split.getByTestId('tw-part-panel')).toContainText('negation')
  await ithbat.click()
  await expect(split).toHaveAttribute('data-part', 'ithbat')
  await expect(nafy).toHaveAttribute('aria-pressed', 'false')
  await ithbat.click()
  await expect(split).toHaveAttribute('data-part', 'all')
  await split.locator('[data-testid="tw-part"][data-part="nafy"]').click()
  await expect(split).toHaveAttribute('data-part', 'nafy')
  const ev = main.getByTestId('tw-nafy-ev')
  await expect(ev.getByTestId('tw-ayah')).toHaveCount(3)
  await expect(ev.locator('[data-range="43:26-28"] .kh-ayah__n')).toHaveCount(3)
  // Asad «powers of evil» = tağut — yalnız ingiliscə, 2:256 və 16:36 altında
  await expect(ev.getByTestId('tw-asad-note')).toHaveCount(2)
  await expect(main.getByTestId('tw-usul-link')).toHaveAttribute('href', '/en/learn/usul-ath-thalatha')
})

test('şərtlər: 8 kart, ayə açılır, hədis istinadı kitabxanaya aparır', async ({ page }) => {
  const main = await open(page)
  const conds = await reach(page, 'tw-conds')
  await expect(conds.getByTestId('tw-cond')).toHaveCount(8)
  await expect(conds.getByTestId('tw-cond-extra')).toHaveCount(1)
  await expect(conds.locator('[data-cond="kufr"]').getByTestId('tw-cond-extra')).toBeVisible()
  const ilm = conds.locator('[data-cond="ilm"]')
  const toggle = ilm.getByTestId('tw-cond-toggle')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(ilm.getByTestId('tw-ayah')).toHaveCount(0)
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(ilm.getByTestId('tw-ayah')).toHaveAttribute('data-range', '47:19')
  await expect(ilm.locator('.kh-ayah__tr')).toBeVisible()
  await toggle.click()
  await expect(ilm.getByTestId('tw-ayah')).toHaveCount(0)
  await expect(ilm.getByTestId('tw-hadith-link')).toHaveAttribute('href', '/en/hadith-library#muslim/1/136')
  await expect(ilm.getByTestId('tw-hadith-link')).toContainText('Muslim 26')
  await expect(conds.locator('[data-cond="inqiyad"]').getByTestId('tw-hadith-link')).toHaveCount(0)
  await expect(main.getByTestId('tw-count-note')).toContainText('Hafiz al-Hakami')
  await expect(main.getByTestId('tw-lesson-link')).toHaveCount(4)
  await expect(main.getByTestId('tw-sources').locator('a')).toHaveCount(13)
})

test('mündəricat: keçid başlığa fokus verir', async ({ page }) => {
  const main = await open(page)
  await main.getByTestId('tw-toc').getByRole('link', { name: 'Conditions' }).click()
  await expect(page.locator('#tw-conds-h')).toBeFocused()
  await expect(page.locator('#tw-conds-h')).toBeInViewport()
})

test('ana səhifə: Tövhid bölməsindən /tawheed keçidi', async ({ page }) => {
  await page.goto('/en')
  await settle(page)
  const more = await reach(page, 'hp-tw-more')
  await expect(more).toHaveAttribute('href', '/en/tawheed')
  await more.click()
  await expect(page).toHaveURL(/\/en\/tawheed$/)
  await expect(page.getByRole('main').filter({ has: page.locator('.tw-page') }).getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
})

// «Bu günün şərti» — saat sabitlənir (Asia/Baku, 2026-12-02 → dayNumber 20789 % 8 = 5 → ixlas, 39:14)
test('ana səhifə: «Bu günün şərti» — tarixə görə şərt, ayə və /tawheed#tw-cond-… keçidi', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-02T09:00:00+04:00'))
  await page.goto('/en')
  await settle(page)
  await (await reach(page, 'hp-tw-rest')).locator('summary').click()   // «Daha çox göstər»
  const card = await reach(page, 'hp-twd')
  await expect(card).toHaveAttribute('data-cond', 'ikhlas')
  await expect(card.locator('.hp-twd__ayah')).toHaveAttribute('data-range', '39:14')
  await expect(card.locator('.hp-twd__a-tr')).not.toBeEmpty()
  await expect(card).toContainText('6 / 8')
  expect(await serious(page, ['[data-testid="hp-twd"]']), 'hp-twd (light)').toEqual([])
  const link = card.getByTestId('hp-twd-link')
  await expect(link).toHaveAttribute('href', '/en/tawheed#tw-cond-ikhlas')
  await link.click()
  await expect(page).toHaveURL(/\/en\/tawheed#tw-cond-ikhlas$/)
  const cond = page.locator('[data-testid="tw-cond"][data-cond="ikhlas"]')
  await expect(cond.getByTestId('tw-cond-toggle')).toHaveAttribute('aria-expanded', 'true')
  await expect(cond.getByTestId('tw-ayah')).toHaveAttribute('data-range', '39:14')
  await expect(cond).toBeInViewport()
})

test('ana səhifə: «Bu günün şərti» — tünd rejim və ərəbcə (RTL): kart, axe', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-04T09:00:00+04:00'))
  await page.addInitScript(() => { localStorage.setItem('muslim_cc_theme', 'dark') })
  await page.goto('/ar')
  await settle(page)
  await (await reach(page, 'hp-tw-rest')).locator('summary').click()   // «Daha çox göstər»
  const card = await reach(page, 'hp-twd')
  await expect(card).toHaveAttribute('data-cond', 'kufr')
  await expect(card.locator('.hp-twd__a-tr')).toHaveCount(0)
  await expect(card.getByTestId('hp-twd-link')).toHaveAttribute('href', '/ar/tawheed#tw-cond-kufr')
  expect(await serious(page, ['[data-testid="hp-twd"]']), 'hp-twd (dark, ar)').toEqual([])
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/tawheed`)
      await main.locator('[data-testid="tw-tab"][data-kind="ulu"]').click()
      const split = await reach(page, 'tw-split')
      await split.locator('[data-testid="tw-half"][data-half="ithbat"]').click()
      const conds = await reach(page, 'tw-conds')
      await conds.locator('[data-cond="sidq"]').getByTestId('tw-cond-toggle').click()
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('التوحيد — إفراد الله')
        await expect(main.locator('.kh-ayah__tr')).toHaveCount(0)
        // RTL: → əvvəlki sekməyə
        await main.locator('[data-testid="tw-tab"][data-kind="ulu"]').focus()
        await page.keyboard.press('ArrowRight')
        await expect(main.getByTestId('tw-kind-panel')).toHaveAttribute('data-kind', 'rub')
      }
      expect(await serious(page, ['.tw-page']), `${base}/tawheed (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/tawheed', '/en/tawheed', '/ar/tawheed']) {
    const main = await open(page, path)
    const conds = await reach(page, 'tw-conds')
    await conds.locator('[data-cond="mahabbah"]').getByTestId('tw-cond-toggle').click()
    await reach(page, 'tw-sources')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('tw-tab').all(), ...await main.getByTestId('tw-half').all(),
      ...await main.getByTestId('tw-part').all(), ...await main.getByTestId('tw-cond-toggle').all()]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
