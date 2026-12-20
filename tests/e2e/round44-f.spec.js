// ═══════════════════════════════════════════════════════
// Round 44 / F: SPA keçidində ekran oxuyucusu (hooks/useRouteAnnounce), canlı təsviri olmayan
// fil saatı (ElephantClock) və Quran heyvanları (QuranAnimals — ulduz medalyonu, emoji yoxdur).
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'

const LIVING = /[\u{1F400}-\u{1F43F}\u{1F980}-\u{1F9AE}\u{1F466}-\u{1F487}\u{1F54A}\u{1F577}\u{1FAB0}-\u{1FABF}]/u

test('yeni səhifə: fokus yeni H1-də, canlı bölgə susur (ikiqat elan yoxdur)', async ({ page, consoleProblems }) => {
  await page.goto('/learn')
  await settle(page)
  const strip = await reach(page, 'next-steps')
  const link = strip.getByRole('link').first()
  await link.click()
  const h1 = page.getByRole('main').locator('h1').first()
  await expect(h1).toBeFocused({ timeout: 10_000 })
  await expect(h1).toHaveAttribute('tabindex', '-1')
  // Fokus başlığı oxudur — canlı bölgədə mətn qalmır
  const live = page.getByTestId('route-announcer')
  if (await live.count()) await expect(live).toHaveText('')
  expectCleanConsole(consoleProblems)
})

test('eyni səhifədə yeni ünvan: fokus yerində, canlı bölgə yeni başlığı oxuyur', async ({ page }) => {
  await page.goto('/quran/1-al-faatiha')
  await settle(page)
  const fin = page.getByTestId('surah-finish')
  await fin.scrollIntoViewIfNeeded()
  const next = fin.getByTestId('surah-finish-next')
  await next.focus()
  await next.click()
  await expect(page).toHaveURL(/\/quran\/2/)
  // Fikstür yalnız Fatihəni qaytarır — surə 2 yüklənir; H1 gəlmirsə vərəq başlığı oxunur
  const live = page.getByTestId('route-announcer')
  await expect(live).not.toHaveText('', { timeout: 10_000 })
  const said = (await live.innerText()).trim()
  const h1s = await page.getByRole('main').locator('h1').allInnerTexts()
  const title = await page.title()
  expect([...h1s.map(s => s.replace(/\s+/g, ' ').trim()), title.replace(/\s+/g, ' ').trim()]).toContain(said)
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('H1')
})

test('fil saatı: canlı fiqur yoxdur, mexanizm işləyir', async ({ page, consoleProblems }) => {
  await page.goto('/history#elm')
  await settle(page)
  const c = await reach(page, 'elephant-clock')
  await expect(c.locator('.jzc__scribe, .jzc__phoenix, .jzc__serpent')).toHaveCount(0)
  await expect(c.locator('.jzc__rotor')).toHaveCount(1)
  await expect(c.getByTestId('jzc-xray')).toHaveText('Özülün içini göstər')
  await c.getByTestId('jzc-play').click()
  await expect(c).toHaveAttribute('data-phase', 'release')
  expectCleanConsole(consoleProblems)
})

test('Quran heyvanları: emoji yoxdur, hər kartda medalyon, ərəbcə ad qalır (/ar də)', async ({ page }) => {
  test.setTimeout(60_000)   // iki səhifə (az + ar)
  for (const [url, name] of [['/kids', 'Quranda heyvanlar'], ['/ar/kids', 'حيوانات في القرآن']]) {
    await page.goto(url)
    await settle(page)
    await page.getByRole('button', { name }).first().click()
    const w = page.getByTestId('quran-animals')
    await expect(w.getByTestId('qan-tile')).toHaveCount(21)
    await expect(w.locator('.qan__tile .qan__medal')).toHaveCount(21)
    expect(LIVING.test(await w.innerText())).toBe(false)
    await w.locator('[data-testid=qan-tile][data-id=elephant]').click()
    await expect(w.getByTestId('qan-card')).toContainText('105')
    await w.getByTestId('qan-tab-game').click()
    expect(LIVING.test(await w.getByTestId('qan-game').innerText())).toBe(false)
  }
})
