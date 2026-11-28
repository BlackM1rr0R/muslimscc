// ═══════════════════════════════════════════════════════
// /dome-acoustics — "Günbəzin akustikası"
//   • səs yalnız düymə ilə: "Dinlə" → səslənir (WebAudio, saytın azan.mp3), "Dayandır"
//   • məkan dəyişir (kəsik şəkli, əks-səda müddəti), quru/əks-səda sürgüsü (klaviatura, aria-valuetext)
//   • vərəq gizlənəndə və səhifədən çıxanda dayanır
//   • azaldılmış hərəkət → şəkil sabit (şüa kometləri yoxdur); hərəkətə icazə → kometlər görünür
//   • İslam tarixi səhifəsindən keçid; axe (açıq + tünd, en + ar RTL); 360px-də daşma yoxdur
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

async function open(page, path = '/en/dome-acoustics') {
  // fixtures.js bütün .mp3-ləri bloklayır — bu səhifə saytın öz azan faylını WebAudio ilə çalır
  await page.route(/\/audio\/azan\.mp3(\?|$)/, route => route.continue())
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await reach(page, 'dome-acoustics')
  return main
}

// AudioContext-lərin vəziyyətini izlə (səhifədən çıxanda bağlanmalıdır)
async function trackAudio(page) {
  await page.addInitScript(() => {
    const AC = window.AudioContext
    if (!AC) return
    window.__acs = []
    window.AudioContext = class extends AC { constructor(...a) { super(...a); window.__acs.push(this) } }
  })
}

test('düymə ilə səslənir, dayanır; səhifə açılanda səs yoxdur', async ({ page, consoleProblems }) => {
  test.slow()
  await trackAudio(page)
  const main = await open(page)
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Acoustics of the dome')
  const box = main.getByTestId('dome-acoustics')
  await expect(box).toHaveAttribute('data-state', 'idle')
  expect(await page.evaluate(() => window.__acs?.length || 0)).toBe(0)
  await expect(main.getByTestId('da-status')).toHaveText('')

  const play = main.getByTestId('da-play')
  await expect(play).toHaveText(/Listen/)
  await play.click()
  await expect(box).toHaveAttribute('data-state', 'playing', { timeout: 20_000 })
  await expect(main.getByTestId('da-status')).toHaveText('Playing: Great central dome')
  await expect(play).toHaveAttribute('aria-pressed', 'true')
  await expect(play).toHaveText(/Stop/)

  // Məkan dəyişir — səs davam edir
  await main.getByTestId('da-space-courtyard').click()
  await expect(box).toHaveAttribute('data-space', 'courtyard')
  await expect(main.getByTestId('da-rt')).toHaveText('Reverberation ≈ 0.45 s')
  await expect(main.getByTestId('da-status')).toHaveText('Playing: Open courtyard')
  await expect(main.getByTestId('da-space-courtyard')).toHaveAttribute('aria-pressed', 'true')

  // Quru/əks-səda sürgüsü
  const mix = main.getByTestId('da-mix')
  await expect(mix).toHaveAccessibleName('Dry sound and reverberation')
  await mix.focus()
  await page.keyboard.press('Home')
  await expect(mix).toHaveValue('0')
  await expect(mix).toHaveAttribute('aria-valuetext', 'Reverberation 0%')
  await page.keyboard.press('ArrowRight')
  await expect(mix).toHaveAttribute('aria-valuetext', 'Reverberation 5%')

  await play.click()
  await expect(box).toHaveAttribute('data-state', 'stopped')
  await expect(main.getByTestId('da-status')).toHaveText('Stopped.')
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('vərəq gizlənəndə və səhifədən çıxanda dayanır', async ({ page }) => {
  test.slow()
  await trackAudio(page)
  const main = await open(page)
  const box = main.getByTestId('dome-acoustics')
  await main.getByTestId('da-play').click()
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
  await main.getByTestId('da-play').click()
  await expect(box).toHaveAttribute('data-state', 'playing', { timeout: 20_000 })
  // Əlaqəli bölmə ilə başqa səhifəyə keçid → kontekst bağlanır
  const link = main.locator('a[href="/en/sine-quadrant"]').first()
  await link.scrollIntoViewIfNeeded()
  await link.click()
  await expect(page).toHaveURL(/\/en\/sine-quadrant$/)
  await expect.poll(() => page.evaluate(() => (window.__acs || []).map(c => c.state).join(','))).toBe('closed')
})

test('azaldılmış hərəkət: şəkil sabitdir, səs işləyir', async ({ page }) => {
  test.slow()
  const main = await open(page)
  await expect(main.locator('.da__ray')).toHaveCount(0)
  await expect(main.locator('.da__ray-base').first()).toBeVisible()
  await expect(main.getByText('Reduced motion is on — the picture stays still and the audio works.')).toBeVisible()
  await main.getByTestId('da-play').click()
  await expect(main.getByTestId('dome-acoustics')).toHaveAttribute('data-state', 'playing', { timeout: 20_000 })
  await main.getByTestId('da-play').click()
})

test.describe('hərəkətə icazə', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('səslənərkən şüa kometləri hərəkət edir', async ({ page }) => {
    test.slow()
    const main = await open(page)
    const rays = main.locator('.da__ray')
    expect(await rays.count()).toBeGreaterThan(5)
    await main.getByTestId('da-play').click()
    await expect(main.getByTestId('dome-acoustics')).toHaveAttribute('data-state', 'playing', { timeout: 20_000 })
    await expect.poll(() => rays.first().evaluate((el) => el.style.strokeDashoffset)).not.toBe('')
    const a = await rays.first().evaluate((el) => el.style.strokeDashoffset)
    await expect.poll(() => rays.first().evaluate((el) => el.style.strokeDashoffset)).not.toBe(a)
    await main.getByTestId('da-play').click()
    await expect(main.getByTestId('dome-acoustics')).toHaveAttribute('data-state', 'stopped')
  })
})

test('İslam tarixi səhifəsindən keçid', async ({ page }) => {
  test.slow()
  await page.goto('/en/history')
  await settle(page)
  const link = page.getByRole('main').locator('a[href="/en/dome-acoustics"]').first()
  await link.scrollIntoViewIfNeeded()
  await link.click()
  await expect(page.getByRole('main').filter({ has: page.getByRole('heading', { level: 1, name: 'Acoustics of the dome' }) })).toBeVisible()
  await expect(page).toHaveURL(/\/en\/dome-acoustics$/)
})

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
    for (const base of ['/en', '/ar']) {
      const main = await open(page, `${base}/dome-acoustics`)
      if (base === '/ar') {
        await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        await expect(main.getByRole('heading', { level: 1 })).toHaveText('صوتيات القبة')
      }
      await main.getByTestId('da-space-small').click()
      expect(await serious(page, ['.da-page']), `${base}/dome-acoustics (${theme})`).toEqual([])
    }
  })
}

test('360px: üfüqi daşma yoxdur (az, en, ar)', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 360, height: 740 })
  for (const path of ['/dome-acoustics', '/en/dome-acoustics', '/ar/dome-acoustics']) {
    await open(page, path)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, path).toBeLessThanOrEqual(0)
  }
})
