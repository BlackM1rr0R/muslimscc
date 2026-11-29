// ═══════════════════════════════════════════════════════
// /hammam — «Hamam»
//   • kəsik: 8 hissə düyməsi; düymə/şəkil toxunuşu izah panelini dəyişir (aria-pressed), türkcə termin lang="tr"
//   • «Külhanı yandır» → otaqlar: isti / ılıq / sərin (soyunma zalının altı isidilmir), status elan edir;
//     azaldılmış hərəkətdə statik son vəziyyət; söndürəndə yenə «isidilmir»
//   • nümunələr: Çemberlitaş (1584), Haseki (1556), Sultan Han (tarix göstərilmir)
//   • hərəkətə icazə → hm-draw və alov (transform); axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const TITLE_EN = 'The hammam: fire, water and hot air under the floor'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/hammam') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.hm-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('hm-chip')).toHaveCount(8)
  return main
}

const state = (main, room) => main.locator(`.hm-room[data-room="${room}"]`)

test('hissələr: düymələr paneli dəyişir, termin və mənbə linkləri, klaviatura', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(TITLE_EN)
  const panel = main.getByTestId('hm-panel')
  await expect(panel).toHaveAttribute('data-part', 'kulhan')
  await expect(panel.locator('bdi[lang="tr"]').first()).toHaveText('külhan')
  await expect(panel.locator('a[href="https://islamansiklopedisi.org.tr/hamam"] bdi')).toHaveAttribute('lang', 'tr')
  const cam = main.locator('[data-testid="hm-chip"][data-part="camekan"]')
  await cam.click()
  await expect(cam).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toHaveAttribute('data-part', 'camekan')
  await expect(panel).toContainText('no heating under its floor')
  await main.locator('[data-testid="hm-chip"][data-part="filgozu"]').focus()
  await page.keyboard.press('Enter')
  await expect(panel).toHaveAttribute('data-part', 'filgozu')
  await expect(panel.locator('bdi[lang="tr"]').first()).toHaveText('filgözü')
  // Mərkəzdə su qatı var — yuxarı küncə toxun (eyni hissədir)
  await main.locator('.hm-part[data-part="hazne"] .hm-tank').click({ position: { x: 4, y: 4 } })
  await expect(panel).toHaveAttribute('data-part', 'hazne')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('külhanı yandır: isti/ılıq/sərin, status, azaldılmış hərəkətdə statik son vəziyyət', async ({ page }) => {
  const main = await open(page)
  const art = main.getByTestId('hm-art')
  const status = main.getByTestId('hm-status')
  await expect(art).toHaveAttribute('data-lit', 'off')
  await expect(status).toHaveText('The furnace is out: the rooms are not heated.')
  for (const r of ['sicaklik', 'iliklik', 'camekan']) await expect(state(main, r)).toHaveAttribute('data-state', 'off')
  const offFill = await state(main, 'sicaklik').evaluate(el => getComputedStyle(el).fill)
  expect(await main.locator('.hm-fire').evaluate(el => getComputedStyle(el).opacity)).toBe('0')

  const btn = main.getByTestId('hm-light')
  await btn.click()
  await expect(btn).toHaveAttribute('aria-pressed', 'true')
  await expect(btn).toHaveText(/Put out the furnace/)
  await expect(art).toHaveAttribute('data-lit', 'on')
  await expect(status).toContainText('hot air passes first under the floor of the hot room')
  await expect(state(main, 'sicaklik')).toHaveAttribute('data-state', 'hot')
  await expect(state(main, 'iliklik')).toHaveAttribute('data-state', 'warm')
  await expect(state(main, 'camekan')).toHaveAttribute('data-state', 'cool')
  await expect(main.locator('[data-testid="hm-room-state"][data-room="sicaklik"]')).toHaveText('Hot')
  await expect(main.locator('[data-testid="hm-room-state"][data-room="camekan"]')).toHaveText('Cool')
  await expect(main.getByTestId('hm-reduced')).toBeVisible()
  // statik son vəziyyət: rəng dərhal dəyişib, xətlər tam, animasiya yoxdur, axın ştrixləri gizli
  expect(await state(main, 'sicaklik').evaluate(el => getComputedStyle(el).fill)).not.toBe(offFill)
  expect(await main.locator('.hm-gline').first().evaluate(el => getComputedStyle(el).strokeDashoffset)).toMatch(/^0(px)?$/)
  expect(await main.locator('.hm-gline').first().evaluate(el => getComputedStyle(el).animationName)).toBe('none')
  expect(await main.locator('.hm-run').first().evaluate(el => getComputedStyle(el).opacity)).toBe('0')
  expect(await main.locator('.hm-fire').evaluate(el => getComputedStyle(el).opacity)).toBe('1')

  await btn.click()
  await expect(art).toHaveAttribute('data-lit', 'off')
  await expect(status).toHaveText('The furnace is out: the rooms are not heated.')
  await expect(state(main, 'sicaklik')).toHaveAttribute('data-state', 'off')
})

test('nümunələr: tarix, banisi; mübahisəli tarix göstərilmir', async ({ page }) => {
  const main = await open(page)
  const ex = await reach(page, 'hm-examples')
  const card = ex.getByTestId('hm-example-card')
  await expect(card).toHaveAttribute('data-example', 'cemberlitas')
  await expect(card).toContainText('1584')
  await expect(card).toContainText('Nurbanu')
  await ex.locator('[data-testid="hm-example"][data-example="haseki"]').click()
  await expect(card).toHaveAttribute('data-example', 'haseki')
  await expect(card).toContainText('1556')
  await ex.locator('[data-testid="hm-example"][data-example="sultanhan"]').click()
  await expect(card).toContainText('The sources give different dates')
  await expect(ex.locator('[data-testid="hm-example"][data-example="sultanhan"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('hm-sources').locator('a')).toHaveCount(5)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('isti hava xətti çəkilir, alov transform ilə titrəyir', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('hm-reduced')).toHaveCount(0)
    await main.getByTestId('hm-light').click()
    expect(await main.locator('.hm-gline').first().evaluate(el => getComputedStyle(el).animationName)).toBe('hm-draw')
    expect(await main.locator('.hm-fire').evaluate(el => getComputedStyle(el).animationName)).toBe('hm-fade, hm-flicker')
    expect(await main.locator('.hm-run--x').evaluate(el => getComputedStyle(el).animationName)).toBe('hm-fade, hm-run-x')
  })
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/hammam`)
      await main.getByTestId('hm-light').click()
      await main.locator('[data-testid="hm-chip"][data-part="sicaklik"]').click()
      await reach(page, 'hm-examples')
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('الحمّام: النار والماء والهواء الساخن تحت الأرضية')
      }
      expect(await serious(page, ['.hm-page']), `${base}/hammam (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/hammam', '/en/hammam', '/ar/hammam']) {
    const main = await open(page, path)
    await main.getByTestId('hm-light').click()
    await main.locator('[data-testid="hm-chip"][data-part="baca"]').click()
    await reach(page, 'hm-examples')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
    for (const b of [...await main.getByTestId('hm-chip').all(), ...await main.getByTestId('hm-example').all(), main.getByTestId('hm-light')]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
