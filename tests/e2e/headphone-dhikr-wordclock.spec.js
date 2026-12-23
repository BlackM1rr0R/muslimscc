// 2026-12-23: /dhikr — «Qulaqlıq düyməsi ilə say» (Media Session) və /arabic-clock — «Ərəbcə söz-saat».
// Media Session: setActionHandler qeyd olunan funksiyaları window.__ms-də saxlayır (addInitScript),
// test qulaqlıq basışını həmin funksiyanı çağırmaqla təqlid edir. Səs zəngi — AudioContext.createOscillator sayılır.
// Söz-saat: saat Asia/Baku zonasında sabitlənir (TEAM.md), gözlənilən namaz vaxtı azTimes ilə.
import { test, expect, settle, azTimes, expectCleanConsole } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

// Media Session qeydiyyatı + osilator sayğacı
const stubMedia = () => {
  window.__ms = {}
  window.__osc = 0
  const ms = navigator.mediaSession
  if (ms) {
    const orig = ms.setActionHandler.bind(ms)
    ms.setActionHandler = (a, fn) => { window.__ms[a] = fn; try { orig(a, fn) } catch { /* */ } }
  }
  const AC = window.AudioContext
  if (AC) {
    const o = AC.prototype.createOscillator
    AC.prototype.createOscillator = function (...args) { window.__osc++; return o.apply(this, args) }
  }
}

async function openDhikr(page) {
  await page.goto('/en/dhikr')
  await settle(page)
  const hp = page.getByTestId('hp-dhikr')
  await expect(hp).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId('hp-start')).toBeEnabled()
  return hp
}

test.describe('Qulaqlıq düyməsi ilə zikr', () => {
  test('Başla → hər basış cari zikrə +1, kilid ekranında say; Dayandır → düymələr buraxılır, sayılmır', async ({ page, consoleProblems }) => {
    await page.addInitScript(stubMedia)
    const hp = await openDhikr(page)
    const count = page.locator('.dhikr-tap-count')
    await expect(count).toHaveText('0')
    // Rejim açıq deyil — qeydiyyat yoxdur
    expect(await page.evaluate(() => Object.keys(window.__ms).length)).toBe(0)

    await page.getByTestId('hp-start').click()
    await expect(hp).toHaveAttribute('data-state', 'on')
    await expect(page.getByTestId('hp-stop')).toBeFocused()
    await expect(page.getByTestId('hp-status')).toHaveText('Listening for the headphone button')
    for (const a of ['pause', 'play', 'nexttrack', 'previoustrack']) expect(await page.evaluate((x) => typeof window.__ms[x], a)).toBe('function')
    expect(await page.evaluate(() => navigator.mediaSession.playbackState)).toBe('playing')

    await page.evaluate(() => { window.__ms.pause(); window.__ms.pause(); window.__ms.nexttrack() })
    await expect(count).toHaveText('3')
    await expect(page.getByTestId('hp-count')).toHaveText('3 / 33')
    await expect.poll(() => page.evaluate(() => navigator.mediaSession.metadata?.artist)).toBe('3 / 33')
    expect(await page.evaluate(() => navigator.mediaSession.metadata?.title)).toBe('SubhanAllah')
    expect(await page.evaluate(() => localStorage.getItem('dhikr_count_total'))).toBe('3')

    // Saxlanmış köhnə funksiya — dayandırandan sonra heç nə etməməlidir
    await page.evaluate(() => { window.__oldPause = window.__ms.pause })
    await page.getByTestId('hp-stop').click()
    await expect(hp).toHaveAttribute('data-state', 'stopped')
    expect(await page.evaluate(() => window.__ms.pause)).toBe(null)
    expect(await page.evaluate(() => navigator.mediaSession.playbackState)).toBe('none')
    await page.evaluate(() => { window.__oldPause() })
    await expect(count).toHaveText('3')
    await expect(page.getByTestId('hp-start')).toBeFocused()
    await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
    expectCleanConsole(consoleProblems)
  })

  test('33-də hədəf: iki tonlu zəng; adi basışda zəng yoxdur', async ({ page }) => {
    await page.addInitScript(stubMedia)
    await page.addInitScript(() => { if (!localStorage.getItem('dhikr_session')) localStorage.setItem('dhikr_session', JSON.stringify({ count: 31, selIdx: 0, log: [] })) })
    await openDhikr(page)
    await page.getByTestId('hp-start').click()
    await expect(page.getByTestId('hp-dhikr')).toHaveAttribute('data-state', 'on')
    await page.evaluate(() => window.__ms.pause())
    await expect(page.locator('.dhikr-tap-count')).toHaveText('32')
    expect(await page.evaluate(() => window.__osc)).toBe(0)
    await page.evaluate(() => window.__ms.pause())
    await expect(page.locator('.dhikr-tap-count')).toHaveText('33')
    await expect.poll(() => page.evaluate(() => window.__osc)).toBe(2)
  })

  test('başqa səs oxunursa başlamır; başqa pleyer sessiyanı götürəndə dayanır', async ({ page }) => {
    await page.addInitScript(stubMedia)
    const hp = await openDhikr(page)
    await page.evaluate(() => { navigator.mediaSession.playbackState = 'playing' })
    await page.getByTestId('hp-start').click()
    await expect(hp).toHaveAttribute('data-state', 'busy')
    await expect(page.getByTestId('hp-status')).toContainText('Stop it first')
    expect(await page.evaluate(() => Object.keys(window.__ms).length)).toBe(0)

    await page.evaluate(() => { navigator.mediaSession.playbackState = 'none' })
    await page.getByTestId('hp-start').click()
    await expect(hp).toHaveAttribute('data-state', 'on')
    // Başqa pleyer öz başlığını qoyur → 2 saniyə ərzində dayanır, onun başlığına toxunmur
    await page.evaluate(() => { navigator.mediaSession.metadata = new window.MediaMetadata({ title: 'Other player' }) })
    await expect(hp).toHaveAttribute('data-state', 'taken', { timeout: 6000 })
    expect(await page.evaluate(() => navigator.mediaSession.metadata?.title)).toBe('Other player')
  })

  test('rejim dəyişəndə hər şey buraxılır', async ({ page }) => {
    await page.addInitScript(stubMedia)
    await openDhikr(page)
    await page.getByTestId('hp-start').click()
    await expect(page.getByTestId('hp-dhikr')).toHaveAttribute('data-state', 'on')
    await page.getByTestId('dhikr-mode-free').click()
    await expect(page.getByTestId('hp-dhikr')).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => window.__ms.pause)).toBe(null)
    expect(await page.evaluate(() => navigator.mediaSession.playbackState)).toBe('none')
  })

  test('Media Session yoxdursa — izah, «Başla» yoxdur', async ({ page }) => {
    await page.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'mediaSession', { get: () => undefined, configurable: true }) })
    await page.goto('/en/dhikr')
    await settle(page)
    await expect(page.getByTestId('hp-unsupported')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByTestId('hp-dhikr')).toHaveAttribute('data-state', 'unsupported')
    await expect(page.getByTestId('hp-start')).toHaveCount(0)
  })

  test('ərəbcə RTL və 360px — daşma yoxdur, axe', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 })
    await page.goto('/ar/dhikr')
    await settle(page)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByTestId('hp-dhikr')).toContainText('العدّ بزر السمّاعة', { timeout: 15_000 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
    expect(await serious(page, ['[data-testid="hp-dhikr"]'])).toEqual([])
  })
})

// 2026-12-02 13:12:30 Bakı
const T1 = new Date('2026-12-02T09:12:30Z')
const nextFard = (at, hhmm) => {
  const t = azTimes(at)
  for (const [k, n] of [['fajr', 'Fajr'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']]) if (t[k] > hhmm) return { name: n, time: t[k] }
  return null
}
async function openClock(page, path = '/en/arabic-clock') {
  await page.goto(path)
  await settle(page)
  const main = page.getByRole('main').filter({ has: page.locator('.awc-page') })
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(main.getByTestId('awc')).toBeVisible()
  return main
}

test.describe('Ərəbcə söz-saat', () => {
  test('13:12 — «الساعة الواحدة وعشر دقائق», rəqəm, transliterasiya, məna, növbəti namaz', async ({ page, consoleProblems }) => {
    await page.clock.setFixedTime(T1)
    const main = await openClock(page)
    const box = main.getByTestId('awc')
    await expect(box).toHaveAttribute('data-slot', '2')
    await expect(box).toHaveAttribute('data-hour', '1')
    const on = await main.locator('.awc__w.is-on').allTextContents()
    expect(on).toEqual(['الساعة', 'الواحدة', 'وعشر', 'دقائق'])
    await expect(main.getByTestId('awc-sentence')).toHaveText('الساعة الواحدة وعشر دقائق')
    await expect(main.getByTestId('awc-grid')).toHaveAttribute('aria-label', 'الساعة الواحدة وعشر دقائق')
    await expect(main.getByTestId('awc-digits')).toHaveText('13:12 (Plus 2 min)')
    await expect(main.getByTestId('awc-translit')).toHaveText('as-sāʿa al-wāḥida wa-ʿashr daqāʾiq')
    await expect(main.getByTestId('awc-meaning')).toHaveText('Ten past one')
    await expect(main.getByTestId('awc-literal')).toHaveText('The first hour and ten minutes')
    const nx = nextFard(T1, '13:12')
    await expect(main.getByTestId('awc-next')).toContainText(`Next prayer: ${nx.name}, ${nx.time}`, { timeout: 15_000 })
    await expect(main.getByTestId('awc-left')).toHaveText(/^\d+:\d\d(:\d\d)?$/)
    // Sxem cədvəli: 12 sətir
    await expect(main.getByTestId('awc-scheme').locator('tbody tr')).toHaveCount(12)
    expectCleanConsole(consoleProblems)
  })

  test('13:47 — növbəti saat «إلا ربعًا»', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-02T09:47:00Z'))
    const main = await openClock(page)
    await expect(main.getByTestId('awc-sentence')).toHaveText('الساعة الثانية إلا ربعًا')
    await expect(main.getByTestId('awc-meaning')).toHaveText('Quarter to two')
  })

  test('ekran rejimi: tam ekran örtük, fokus çıxışda; Esc ilə çıxır, fokus geri qayıdır', async ({ page }) => {
    await page.clock.setFixedTime(T1)
    const main = await openClock(page)
    await main.getByTestId('awc-display').click()
    const box = page.getByTestId('awc')
    await expect(box).toHaveClass(/awc--display/)
    await expect(box).toHaveAttribute('role', 'dialog')
    await expect(page.getByTestId('awc-exit')).toBeFocused()
    const r = await box.boundingBox()
    const vp = page.viewportSize()
    expect(Math.round(r.width)).toBeGreaterThanOrEqual(vp.width - 1)
    await page.keyboard.press('Escape')
    await expect(box).not.toHaveClass(/awc--display/)
    await expect(page.getByTestId('awc-display')).toBeFocused()
  })

  for (const theme of ['light', 'dark']) {
    test(`a11y (${theme}): ingiliscə və ərəbcə (RTL)`, async ({ page }) => {
      test.setTimeout(90_000)
      await page.clock.setFixedTime(T1)
      await page.addInitScript((th) => { localStorage.setItem('muslim_cc_theme', th) }, theme)
      for (const base of ['/en', '/ar']) {
        await openClock(page, `${base}/arabic-clock`)
        await expect(page.getByTestId('awc')).toHaveAttribute('data-slot', '2')
        expect(await serious(page, ['.awc-page']), `${base} (${theme})`).toEqual([])
      }
    })
  }

  test('360px: üfüqi daşma yoxdur (az, en, ar); ərəbcədə məna sətri yoxdur', async ({ page }) => {
    test.slow()
    await page.clock.setFixedTime(T1)
    await page.setViewportSize({ width: 360, height: 740 })
    for (const path of ['/arabic-clock', '/en/arabic-clock', '/ar/arabic-clock']) {
      const main = await openClock(page, path)
      await expect(main.getByTestId('awc')).toHaveAttribute('data-slot', '2')
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0)
    }
    await expect(page.getByTestId('awc-meaning')).toHaveCount(0)
  })

  test('ərəb dili kursundan keçid', async ({ page }) => {
    await page.goto('/en/learn-arabic')
    await settle(page)
    const link = page.getByTestId('ac-clock-link')
    await expect(link).toHaveAttribute('href', '/en/arabic-clock')
    await link.click()
    await expect(page).toHaveURL(/\/en\/arabic-clock$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Arabic word clock' })).toBeVisible()
  })
})
