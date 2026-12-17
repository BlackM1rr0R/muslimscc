// ═══════════════════════════════════════════════════════
// Hero başlığının sözbəsöz animasiyası (wow.js → splitWords) — PERFORMANS/CLS, 2026-12-17
//   • İlk açılışda (serverin verdiyi ünvan) başlıq bölünmür — hətta React səhifəni 900 ms-lik
//     "ilk boyama" pəncərəsindən GEC qoşsa da (zəif telefon). Əvvəl artıq görünən /quran başlığı
//     sözlərə bölünür, sözlər yox olub yenidən "uçub gəlirdi" (CPU ×4 ölçüsündə hər açılışda).
//   • SPA naviqasiyasından sonra animasiya əvvəlki kimi işləyir.
// Animasiya üçün reducedMotion söndürülür (fixtures-də 'reduce'-dur).
// ═══════════════════════════════════════════════════════
import { test, expect } from './fixtures.js'

test.use({ reducedMotion: 'no-preference' })

test('ilk açılışda gec qoşulan hero başlığı sözlərə bölünmür, SPA keçidindən sonra bölünür', async ({ page }) => {
  // Zəif cihaz (deviceMemory ≤ 4) rejimində bölmə ümumiyyətlə yoxdur — test mənasız olardı
  await page.addInitScript(() => { try { Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }) } catch { /* */ } })
  // Səhifə chunk-ını 1.5 s gecikdir — React hero-nu 900 ms-lik pəncərədən sonra qoşsun (zəif telefon kimi)
  await page.route(/\/assets\/QuranPage-[\w-]+\.js$/, async (route) => {
    await new Promise((r) => setTimeout(r, 1500))
    await route.continue()
  })
  await page.goto('/quran')
  const h1 = page.locator('main .ui-page-hero h1').first()
  await expect(h1).toBeVisible({ timeout: 15_000 })
  await page.waitForTimeout(1200)
  // Bölünmə animasiyası bitəndə data-wow-split → data-wow-split-done olur — hər ikisi yoxlanır
  await expect(h1).not.toHaveAttribute('data-wow-split', '')
  await expect(h1).not.toHaveAttribute('data-wow-split-done', '')

  // SPA keçidi → başqa səhifənin hero başlığı animasiya ilə gəlir (davranış dəyişməyib)
  await page.evaluate(() => { history.pushState({}, '', '/hadith'); dispatchEvent(new PopStateEvent('popstate')) })
  const h2 = page.locator('main .ui-page-hero h1:is([data-wow-split], [data-wow-split-done])').first()
  await expect(h2).toBeAttached({ timeout: 15_000 })
})
