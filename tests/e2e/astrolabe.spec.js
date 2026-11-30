// ═══════════════════════════════════════════════════════
// /astrolabe — «Usturlab»
//   • ulduzla vaxt: 4 addım (alidada → örümçək → xətkeş → nəticə), «Növbəti» düz gəlməyincə aria-disabled,
//     sürgü ilə əl ilə ölçmə, nəticə 19:00-a yaxın; şəhər və ulduz dəyişəndə tapşırıq sıfırlanır
//   • zöhr və əsr (tarix): xəbərdarlıq, 12:00, əsr-1 < əsr-2, /prayer və /sine-quadrant keçidləri
//   • sərbəst: tarix sürgüsü, «xətkeşi Günəşə qoy», sürükləmə örümçəyi fırladır
//   • hərəkətə icazə → keçid yalnız düymə sıçrayışında; azaldılmış hərəkətdə qeyd
//   • axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur, düymələr ≥ 44px
// Xarici sorğu yoxdur (mənbələr yalnız linkdir) — yeni /api mock-u lazım deyil.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/astrolabe') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.as-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('as-lab')).toBeVisible()
  return main
}
const rot = (loc) => loc.evaluate(el => getComputedStyle(el).transform)

test('ulduzla vaxt: dörd addım, «Növbəti» kilidi, nəticə', async ({ page, consoleProblems }) => {
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('The astrolabe: telling the time by a star')
  const panel = main.getByTestId('as-panel')
  const next = main.getByTestId('as-next')
  await expect(panel).toHaveAttribute('data-step', 'measure')
  await expect(main.getByTestId('as-stepnum')).toHaveText('Step 1 of 4')
  await expect(main.getByTestId('as-back')).toBeVisible()
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  // aria-disabled: fokus düymədə qalır, amma basmaq addımı keçirmir
  await next.focus()
  await page.keyboard.press('Enter')
  await expect(next).toBeFocused()
  await expect(panel).toHaveAttribute('data-step', 'measure')
  // 1) alidada: əl ilə yanlış, sonra «mənim üçün qur»
  await main.getByTestId('as-alid-range').fill('5')
  await expect(main.getByTestId('as-status')).toHaveAttribute('data-ok', '0')
  await main.getByTestId('as-auto').click()
  await expect(main.getByTestId('as-status')).toHaveAttribute('data-ok', '1')
  await expect(main.locator('.as-back.is-aligned')).toHaveCount(1)
  await next.click()
  // 2) örümçək: hədəf almukantar görünür
  await expect(panel).toHaveAttribute('data-step', 'set')
  await expect(main.getByTestId('as-target')).toHaveCount(1)
  await expect(main.getByTestId('as-measured')).toHaveText(/^\d+\.\d°$/)
  await expect(main.getByTestId('as-steptext')).toContainText('Rijl al-Jabbār (Rigel)')
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  const before = await rot(main.getByTestId('as-rete'))
  await main.getByTestId('as-auto').click()
  await expect(main.getByTestId('as-status')).toHaveAttribute('data-ok', '1')
  expect(await rot(main.getByTestId('as-rete'))).not.toBe(before)
  await next.click()
  // 3) xətkeş
  await expect(panel).toHaveAttribute('data-step', 'read')
  await expect(main.getByTestId('as-target')).toHaveCount(0)
  await expect(main.getByTestId('as-rule-range')).toBeVisible()
  await main.getByTestId('as-auto').click()
  await expect(main.getByTestId('as-status')).toHaveAttribute('data-ok', '1')
  await next.click()
  // 4) nəticə — əsl vaxt 19:00, ölçmə 0,5° addımla — fərq bir neçə dəqiqə
  await expect(panel).toHaveAttribute('data-step', 'result')
  await expect(main.getByTestId('as-steptext')).toContainText('The true time in the task was 19:00.')
  await expect(main.getByTestId('as-time')).toContainText(/1[89]:\d\d/)
  await expect(main.getByTestId('as-result')).toContainText(/minute|fine measurement/)
  await next.click()
  await expect(panel).toHaveAttribute('data-step', 'measure')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('şəhər və ulduz dəyişəndə tapşırıq sıfırlanır; klaviatura ilə sürgü', async ({ page }) => {
  const main = await open(page)
  await main.getByTestId('as-auto').click()
  await main.getByTestId('as-next').click()
  await expect(main.getByTestId('as-panel')).toHaveAttribute('data-step', 'set')
  await main.locator('[data-testid="as-city"][data-city="makkah"]').click()
  await expect(main.getByTestId('as-lab')).toHaveAttribute('data-city', 'makkah')
  await expect(main.locator('[data-testid="as-city"][data-city="makkah"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('as-panel')).toHaveAttribute('data-step', 'measure')
  await main.locator('[data-testid="as-star"][data-star="alpheratz"]').click()
  await expect(main.getByTestId('as-steptext')).toContainText('Surrat al-Faras (Alpheratz)')
  await expect(main.locator('.as-ptr.is-on')).toHaveAttribute('data-star', 'alpheratz')
  // klaviatura: alidada sürgüsü ox düyməsi ilə yarım dərəcə dəyişir
  const r = main.getByTestId('as-alid-range')
  await r.focus()
  await page.keyboard.press('ArrowRight')
  await expect(r).toHaveValue('10.5')
  await expect(main.locator('output[for="as-alid-range"]')).toHaveText('10.5°')
})

test('zöhr və əsr (tarix): xəbərdarlıq, 12:00, iki qayda, keçidlər', async ({ page }) => {
  const main = await open(page)
  await main.locator('[data-testid="as-mode"][data-mode="prayer"]').click()
  await expect(main.getByTestId('as-lab')).toHaveAttribute('data-mode', 'prayer')
  await expect(main.getByTestId('as-prwarn')).toContainText('not a method for prayer times')
  await main.getByTestId('as-dhuhr').click()
  await expect(main.getByTestId('as-time')).toContainText('12:00')
  await expect(main.getByTestId('as-prtext')).toContainText('zawal')
  await expect(main.getByTestId('as-target')).toHaveCount(1)
  await main.getByTestId('as-asr1').click()
  await expect(main.getByTestId('as-asr1')).toHaveAttribute('aria-pressed', 'true')
  const t1 = (await main.getByTestId('as-time').innerText()).slice(0, 5)
  await main.getByTestId('as-asr2').click()
  await expect(main.getByTestId('as-time')).not.toContainText(t1)
  const t2 = (await main.getByTestId('as-time').innerText()).slice(0, 5)
  expect(t1 > '12:00' && t2 > t1, `${t1} < ${t2}`).toBe(true)
  await expect(main.getByTestId('as-prayer-link')).toHaveAttribute('href', '/en/prayer')
  await expect(main.getByTestId('as-sine-link')).toHaveAttribute('href', '/en/sine-quadrant')
  // tarix dəyişəndə nümayiş sıfırlanır
  await main.getByTestId('as-day-range').fill('172')
  await expect(main.getByTestId('as-prtext')).toHaveCount(0)
})

test('sərbəst: sürükləmə örümçəyi fırladır, xətkeş Günəşə qoyulur', async ({ page }) => {
  const main = await open(page)
  await main.locator('[data-testid="as-mode"][data-mode="free"]').click()
  const rete = main.getByTestId('as-rete')
  const front = main.getByTestId('as-front')
  await front.scrollIntoViewIfNeeded()
  const before = await rot(rete)
  const b = await front.boundingBox()
  const cx = b.x + b.width / 2, cy = b.y + b.height * (230 / 420)
  await page.mouse.move(cx + b.width * 0.3, cy)
  await page.mouse.down()
  await page.mouse.move(cx, cy + b.width * 0.3, { steps: 6 })
  await page.mouse.up()
  expect(await rot(rete)).not.toBe(before)
  await main.getByTestId('as-rulesun').click()
  const v1 = await main.getByTestId('as-rule-range').inputValue()
  await main.getByTestId('as-rete-range').fill('120')
  await main.getByTestId('as-rulesun').click()
  await expect(main.getByTestId('as-rule-range')).not.toHaveValue(v1)
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('düymə sıçrayışında örümçək keçidlə fırlanır (sonlu)', async ({ page }) => {
    const main = await open(page)
    await expect(main.getByTestId('as-reduced')).toHaveCount(0)
    await main.getByTestId('as-auto').click()
    await main.getByTestId('as-next').click()
    await main.getByTestId('as-auto').click()
    await expect(main.locator('.as-front.is-anim')).toHaveCount(1)
    const dur = await main.getByTestId('as-rete').evaluate(el => getComputedStyle(el).transitionDuration)
    expect(dur).not.toBe('0s')
    await expect(main.locator('.as-front.is-anim')).toHaveCount(0, { timeout: 3000 })
  })
})

test('azaldılmış hərəkət: qeyd görünür, keçid yoxdur', async ({ page }) => {
  const main = await open(page)
  await expect(main.getByTestId('as-reduced')).toBeVisible()
  await main.getByTestId('as-auto').click()
  await main.getByTestId('as-next').click()
  await main.getByTestId('as-auto').click()
  await expect(main.locator('.as-front.is-anim')).toHaveCount(0)
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.slow()
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/astrolabe`)
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('الأسطرلاب: معرفة الوقت بنجم')
      }
      expect(await serious(page, ['.as-page']), `${base}/astrolabe (${theme}) — addım 1`).toEqual([])
      await main.locator('[data-testid="as-mode"][data-mode="prayer"]').click()
      await main.getByTestId('as-asr1').click()
      expect(await serious(page, ['.as-page']), `${base}/astrolabe (${theme}) — əsr`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur, düymələr ≥ 44px (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/astrolabe', '/en/astrolabe', '/ar/astrolabe']) {
    const main = await open(page, path)
    for (const mode of ['guided', 'prayer', 'free']) {
      await main.locator(`[data-testid="as-mode"][data-mode="${mode}"]`).click()
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(over, `${path} ${mode}`).toBeLessThanOrEqual(0)
    }
    for (const b of [...await main.getByTestId('as-city').all(), ...await main.getByTestId('as-mode').all(),
      ...await main.locator('.as-btn:visible').all()]) {
      expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44)
    }
  }
})
