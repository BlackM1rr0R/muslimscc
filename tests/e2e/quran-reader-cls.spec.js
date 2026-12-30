// Quran oxuyucusu — birbaşa açılışda layout shift yoxdur (SEO nightly, Lighthouse mobil 2026-12:
// /en/quran/36-yaseen CLS 0.196, /ar/quran/1-al-faatiha 0.18). Səbəb: başlıq altındakı tənbəl
// hissələr (SurahInfographic, SurahRhythm) surədən SONRA peyda olub ayələri ~370 px aşağı itələyirdi.
// Yarış deterministik edilir: hissələrin chunk-ları 1.5 s gecikdirilir. Düzəlişdən sonra surə
// (ayələr siyahısı) yalnız hissələr hazır olanda, onlarla BİR kadrda çəkilir.
// Unit: tests/unit/quran-reader-cls.test.js
import { test, expect, settle } from './fixtures.js'

const LATE_CHUNKS = /\/assets\/(SurahInfographic|SurahRhythm)-[\w-]+\.js(\?.*)?$/

test.use({ viewport: { width: 412, height: 823 } })

test('birbaşa açılış: tənbəl hissələr gec gəlsə də ayələr yerindən oynamır (CLS)', async ({ page }) => {
  await page.route(LATE_CHUNKS, async (route) => {
    await new Promise((r) => setTimeout(r, 1500))
    await route.continue()
  })
  await page.addInitScript(() => {
    window.__cls = 0
    window.__listBeforeInfo = false
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value
    }).observe({ type: 'layout-shift', buffered: true })
    // Ayələr siyahısı infoqrafikadan ƏVVƏL DOM-a düşdümü (shift-in özü)
    new MutationObserver(() => {
      if (document.querySelector('.quran-reader .ayahs-list') && !document.querySelector('.quran-reader .sgi')) window.__listBeforeInfo = true
    }).observe(document, { childList: true, subtree: true })
  })

  await page.goto('/en/quran/1-al-faatiha')
  await settle(page)
  const reader = page.locator('.quran-reader')
  await expect(reader.locator('.ayahs-list')).toBeVisible({ timeout: 15_000 })
  await expect(reader.getByTestId('surah-infographic')).toBeAttached({ timeout: 15_000 })
  // 2026-12-30: ilk ayə ilk ekranda, surənin məlumatı ayələrdən SONRA
  expect((await reader.locator('.ayah-card').first().boundingBox()).y).toBeLessThan(823)
  expect(await page.evaluate(() => Boolean(document.querySelector('.ayahs-list').compareDocumentPosition(document.querySelector('.sgi')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true)
  await expect(reader.locator('.srh-toggle, .srh').first()).toBeVisible()
  // Sonuncu chunk-dan sonra layout bir neçə kadr otursun
  await page.waitForTimeout(500)

  expect(await page.evaluate(() => window.__listBeforeInfo), 'ayələr infoqrafikasız çəkildi').toBe(false)
  expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.05)
})
