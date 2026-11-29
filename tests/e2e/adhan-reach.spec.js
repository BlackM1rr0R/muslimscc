// ═══════════════════════════════════════════════════════
// /adhan-reach — "Azanın səsi şəhərdə"
//   • səhifə açılanda səs yoxdur; "Bu məsafədən dinlə" → səslənir (WebAudio, saytın azan.mp3), "Dayandır"
//   • sürgülər klaviatura ilə (aria-valuetext), binalar/küy/külək nəticəni dəyişir
//   • vərəq gizlənəndə və səhifədən çıxanda dayanır (kontekst bağlanır)
//   • azaldılmış hərəkət → halqalar sabit; hərəkətə icazə → halqalar animasiyalı
//   • mənbə linkləri; Günbəzin akustikası ilə qarşılıqlı keçid; axe (açıq + tünd, en + ar RTL); 360px
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

async function open(page, path = '/en/adhan-reach') {
  // fixtures.js bütün .mp3-ləri bloklayır — bu səhifə saytın öz azan faylını WebAudio ilə çalır
  await page.route(/\/audio\/azan\.mp3(\?|$)/, route => route.continue())
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await reach(page, 'adhan-reach')
  return main
}

async function trackAudio(page) {
  await page.addInitScript(() => {
    const AC = window.AudioContext
    if (!AC) return
    window.__acs = []
    window.AudioContext = class extends AC { constructor(...a) { super(...a); window.__acs.push(this) } }
  })
}

test('model: sürgülər və seçimlər nəticəni dəyişir; səs yalnız düymə ilə', async ({ page, consoleProblems }) => {
  test.slow()
  await trackAudio(page)
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('The adhan across the city')
  const box = main.getByTestId('adhan-reach')
  await expect(box).toHaveAttribute('data-state', 'idle')
  expect(await page.evaluate(() => window.__acs?.length || 0)).toBe(0)
  await expect(main.getByTestId('ar-status')).toHaveText('')

  // Standart: şərəfə 40 m, alçaq evlər, sakit gecə, külək yoxdur, dinləyici 300 m
  await expect(main.getByTestId('ar-audible')).toHaveText('Audible to about 600 m')
  await expect(main.getByTestId('ar-clear')).toHaveText('Clearly audible to about 290 m')
  await expect(main.getByTestId('ar-verdict')).toHaveText(/Audible here, but faint/)
  await expect(main.getByTestId('ar-at-listener')).toHaveText('At 300 m: adhan ≈34 dB, background noise ≈30 dB')
  await expect(main.getByText('A simplified model — the numbers are estimates, not measurements.')).toBeVisible()

  // Şərəfənin hündürlüyü — klaviatura, aria-valuetext
  const h = main.getByTestId('ar-height')
  await expect(h).toHaveAccessibleName('Balcony height')
  await expect(h).toHaveAttribute('aria-valuetext', 'Balcony at 40 m')
  await h.focus()
  await page.keyboard.press('Home')
  await expect(h).toHaveValue('6')
  await expect(h).toHaveAttribute('aria-valuetext', 'Balcony at 6 m')
  await expect(main.getByTestId('ar-audible')).toHaveText('Audible to about 300 m')
  await page.keyboard.press('End')
  await expect(h).toHaveAttribute('aria-valuetext', 'Balcony at 70 m')

  // Bazar küyü → azan örtülür
  await main.getByTestId('ar-n-market').click()
  await expect(main.getByTestId('ar-n-market')).toHaveAttribute('aria-pressed', 'true')
  await expect(main.getByTestId('adhan-reach')).toHaveAttribute('data-verdict', 'masked')
  await expect(main.getByTestId('ar-verdict')).toHaveText(/Here the noise covers the adhan/)
  await main.getByTestId('ar-n-night').click()

  // Sıx şəhər → kəsikdə xəttin damlardan aşağı hissəsi
  await main.getByTestId('ar-b-dense').click()
  await expect(main.getByTestId('ar-below')).toHaveCount(1)
  await main.getByTestId('ar-b-open').click()
  await expect(main.getByTestId('ar-below')).toHaveCount(0)

  // Külək → oxlar və aşağı/yuxarı məsafələr
  await expect(main.getByTestId('ar-wind')).toHaveCount(0)
  const w = main.getByTestId('ar-wind-speed')
  await expect(w).toHaveAttribute('aria-valuetext', 'No wind')
  await w.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(w).toHaveAttribute('aria-valuetext', 'Wind 3 m/s')
  await expect(main.getByTestId('ar-wind')).toHaveCount(1)
  await expect(main.getByTestId('ar-windrange')).toHaveText(/^Downwind ≈\d+ m, upwind ≈\d+ m$/)
  await main.getByTestId('ar-w-toMinaret').click()
  await expect(main.getByTestId('ar-w-toMinaret')).toHaveAttribute('aria-pressed', 'true')

  // Dinləyicinin məsafəsi
  const d = main.getByTestId('ar-distance')
  await expect(d).toHaveAccessibleName('Listener distance')
  await d.focus()
  await page.keyboard.press('Home')
  await expect(d).toHaveAttribute('aria-valuetext', 'Listener 20 m from the minaret')

  // Səs
  const play = main.getByTestId('ar-play')
  await expect(play).toHaveText(/Listen at this distance/)
  await play.click()
  await expect(box).toHaveAttribute('data-state', 'playing', { timeout: 20_000 })
  await expect(main.getByTestId('ar-status')).toHaveText('Playing: from 20 m away')
  await expect(play).toHaveAttribute('aria-pressed', 'true')
  await expect(play).toHaveText(/Stop/)
  // Səslənərkən məsafə dəyişir
  await d.focus()
  await page.keyboard.press('PageUp')
  await expect(main.getByTestId('ar-status')).not.toHaveText('Playing: from 20 m away')
  await main.getByTestId('ar-noise-toggle').uncheck()
  await expect(main.getByTestId('ar-noise-toggle')).not.toBeChecked()
  await play.click()
  await expect(box).toHaveAttribute('data-state', 'stopped')
  await expect(main.getByTestId('ar-status')).toHaveText('Stopped.')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('vərəq gizlənəndə və səhifədən çıxanda dayanır', async ({ page }) => {
  test.slow()
  await trackAudio(page)
  const main = await open(page)
  const box = main.getByTestId('adhan-reach')
  await main.getByTestId('ar-play').click()
  await expect(box).toHaveAttribute('data-state', 'playing', { timeout: 20_000 })
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(box).toHaveAttribute('data-state', 'stopped')
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await main.getByTestId('ar-play').click()
  await expect(box).toHaveAttribute('data-state', 'playing', { timeout: 20_000 })
  // Əlaqəli bölmə → Günbəzin akustikası; kontekst bağlanır
  const link = main.locator('a[href="/en/dome-acoustics"]').first()
  await link.scrollIntoViewIfNeeded()
  await link.click()
  await expect(page).toHaveURL(/\/en\/dome-acoustics$/)
  await expect.poll(() => page.evaluate(() => (window.__acs || []).map(c => c.state).join(','))).toBe('closed')
})

test('azaldılmış hərəkət: halqalar sabitdir, səs işləyir', async ({ page }) => {
  test.slow()
  const main = await open(page)
  await expect(main.getByTestId('ar-ring')).toHaveCount(3)
  await expect(main.locator('.ar__ring.is-anim')).toHaveCount(0)
  await expect(main.getByText('Reduced motion is on — the picture stays still and the audio works.')).toBeVisible()
  await main.getByTestId('ar-play').click()
  await expect(main.getByTestId('adhan-reach')).toHaveAttribute('data-state', 'playing', { timeout: 20_000 })
  await main.getByTestId('ar-play').click()
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('kadrda olanda halqalar genişlənir', async ({ page }) => {
    test.slow()
    const main = await open(page)
    await main.getByTestId('ar-top-svg').scrollIntoViewIfNeeded()
    await expect(main.locator('.ar__fig.is-live .ar__ring.is-anim')).toHaveCount(3)
    const anim = await main.locator('.ar__ring.is-anim').first().evaluate((el) => getComputedStyle(el).animationName)
    expect(anim).toBe('ar-ring')
  })
})

test('tarixi qeydlərin mənbə linkləri var', async ({ page }) => {
  test.slow()
  const main = await open(page)
  const notes = main.getByTestId('ar-notes').locator('li')
  await expect(notes).toHaveCount(5)
  for (let i = 0; i < 5; i++) expect(await notes.nth(i).locator('a[href^="https://"]').count()).toBeGreaterThan(0)
  await expect(main.locator('a[href="https://en.wikipedia.org/wiki/Loudspeakers_in_mosques"]')).toHaveAttribute('rel', /noopener/)
})

test('Günbəzin akustikası səhifəsindən keçid', async ({ page }) => {
  test.slow()
  await page.route(/\/audio\/azan\.mp3(\?|$)/, route => route.continue())
  await page.goto('/en/dome-acoustics')
  await settle(page)
  const link = page.getByRole('main').locator('a[href="/en/adhan-reach"]').first()
  await link.scrollIntoViewIfNeeded()
  await link.click()
  await expect(page.getByRole('main').filter({ has: page.getByRole('heading', { level: 1, name: 'The adhan across the city' }) })).toBeVisible()
  await expect(page).toHaveURL(/\/en\/adhan-reach$/)
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/adhan-reach`)
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('صوت الأذان في المدينة')
      }
      await main.getByTestId('ar-b-dense').click()
      await main.getByTestId('ar-n-market').click()
      expect(await serious(page, ['.ar-page']), `${base}/adhan-reach (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/adhan-reach', '/en/adhan-reach', '/ar/adhan-reach']) {
    await open(page, path)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
  }
})
