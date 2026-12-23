// ═══════════════════════════════════════════════════════
// «Oxuduqca toxunan xalça» (/my-progress#carpet, components/quran/QuranCarpet)
//   • əkilmiş oxu qeydi (quran_life_v1) → toxunan ilmələr, tam surələr, kətan çəkilib (piksel)
//   • toxunma / klaviatura / düymələr → surənin adı və nə qədər oxunduğu (aria-live)
//   • boya seçimi yadda qalır; PNG yüklənir; say yalnız istifadəçi seçəndə
//   • tam xətm → saçaqlar, «tamamlandı», xalça seçimi; boş vəziyyət → Quranı aç
//   • /quran mozaikasından keçid; /ar RTL; /en-də azərbaycanca yazı yoxdur; axe (açıq + tünd)
// Yeni /api çağırışı yoxdur (hamısı yerli). reducedMotion — playwright.config.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole } from './fixtures.js'
import { newBits, setBit, encodeBits, TOTAL, idxOf } from '../../src/utils/quranLife.js'
import { AYAH_COUNTS } from '../../src/utils/quranMap.js'

const surahIdx = (...ss) => ss.flatMap(s => Array.from({ length: AYAH_COUNTS[s - 1] }, (_, k) => idxOf(s, k + 1)))
const lifeOf = (idx, extra = {}) => {
  const b = newBits(); for (const i of idx) setBit(b, i)
  return JSON.stringify({ v: 1, e: encodeBits(b), c: encodeBits(b), k: 0, ...extra })
}
const seed = (page, data) => page.addInitScript((d) => {
  if (sessionStorage.getItem('qc-seeded')) return
  sessionStorage.setItem('qc-seeded', '1')
  for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v)
}, data)
const carpet = async (page) => (await reach(page, 'quran-carpet', { timeout: 30_000 })).first()

// Fatihə, Bəqərə, İxlas tam: 7 + 286 + 4
const PARTIAL = lifeOf(surahIdx(1, 2, 112))

test('əkilmiş oxu → xalça: say, kətan, surə məlumatı, boya, PNG', async ({ page, consoleProblems }) => {
  test.setTimeout(60_000)
  await seed(page, { quran_life_v1: PARTIAL })
  await page.goto('/my-progress')
  await settle(page)
  const qc = await carpet(page)
  await expect(qc).toHaveAttribute('data-read', '297')
  await expect(qc.getByTestId('qc-read')).toHaveText('297')
  await expect(qc.getByTestId('qc-surahs')).toHaveText('3')
  await expect(qc).toHaveAttribute('data-complete', '0')
  const cv = qc.getByTestId('qc-canvas')
  await expect(cv).toHaveAttribute('aria-label', /6236 ilməsindən 297 ilmə toxunub \(4\.8%\); 114 surədən 3 surə tam/)

  // Kətan çəkilib: sol aşağı (Fatihə) — boyalı ilmə, yuxarı sahə — çılpaq əriş (fərqli rəng)
  const px = await cv.evaluate((el) => {
    const ctx = el.getContext('2d'), k = el.width / 78
    const at = (x, y) => Array.from(ctx.getImageData(Math.floor((x + 0.5) * k), Math.floor((y + 0.5) * k), 1, 1).data).slice(0, 3).join(',')
    return { fatiha: at(9, 112), top: at(30, 20), blank: el.width > 0 }
  })
  expect(px.blank).toBe(true)
  expect(px.fatiha).not.toBe(px.top)

  // Klaviatura: → — 1-ci surə, sonra «Növbəti surə» düyməsi
  await cv.focus()
  await page.keyboard.press('ArrowRight')
  await expect(qc.getByTestId('qc-info')).toHaveText('Fatihə: 7 ayədən 7 ayə oxunub (100%)')
  await qc.getByTestId('qc-next').click()
  await expect(qc.getByTestId('qc-info')).toHaveText('Bəqərə: 286 ayədən 286 ayə oxunub (100%)')
  await cv.focus()
  await page.keyboard.press('End')
  await expect(qc.getByTestId('qc-info')).toContainText('Nas: 6 ayədən 0 ayə oxunub (0%)')

  // Toxunma: Fatihə zolağı (sahənin ən aşağı sırası, sol kənar)
  const box = await cv.boundingBox()
  await page.mouse.click(box.x + (11.5 / 78) * box.width, box.y + (112.5 / 122) * box.height)
  await expect(qc.getByTestId('qc-info')).toContainText('Fatihə')

  // Boya: radio — vəziyyət + yaddaş
  await qc.getByRole('radio', { name: 'İndiqo' }).click()
  await expect(qc).toHaveAttribute('data-palette', 'indigo')
  await expect(qc.getByTestId('qc-dye-indigo')).toBeChecked()
  expect(await page.evaluate(() => localStorage.getItem('quran_carpet_palette'))).toBe('indigo')

  // PNG: say standart olaraq yazılmır (seçim qutusu boş)
  await expect(qc.getByTestId('qc-with-count')).not.toBeChecked()
  const [dl] = await Promise.all([page.waitForEvent('download'), qc.getByTestId('qc-download').click()])
  expect(dl.suggestedFilename()).toBe('muslims-cc-quran-carpet.png')
  await expect(qc.getByTestId('qc-msg')).toHaveText('Şəkil hazırlandı.')

  // Siyahı ilə alternativ
  await qc.getByTestId('qc-list').locator('summary').click()
  await expect(qc.getByTestId('qc-list').locator('li')).toHaveCount(114)
  await expect(qc.getByTestId('qc-list').locator('li.is-full')).toHaveCount(3)

  // Yenidən yükləmədə boya yadda qalıb
  await page.reload()
  await settle(page)
  await expect(await carpet(page)).toHaveAttribute('data-palette', 'indigo')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
  expectCleanConsole(consoleProblems)
})

test('tam xətm: saçaqlar bağlanır, «tamamlandı»; bu xətmin xalçası ↔ ömürlük', async ({ page, consoleProblems }) => {
  const all = Array.from({ length: TOTAL }, (_, i) => i)
  const e = newBits(); for (const i of all) setBit(e, i)
  const c = newBits(); for (const i of surahIdx(1)) setBit(c, i)
  await seed(page, { quran_life_v1: JSON.stringify({ v: 1, e: encodeBits(e), c: encodeBits(c), k: 1, ks: [{ s: '2026-09-01', e: '2026-12-01' }], r: '2026-12-02' }) })
  await page.goto('/my-progress')
  await settle(page)
  const qc = await carpet(page)
  // cari xətmdə oxu var → əvvəlcə bu xətmin xalçası
  await expect(qc).toHaveAttribute('data-view', 'round')
  await expect(qc).toHaveAttribute('data-read', '7')
  await expect(qc.getByTestId('qc-khatms')).toHaveText('1')
  await expect(qc.getByTestId('qc-fringe-top')).toHaveCount(0)
  await qc.getByTestId('qc-mode-life').click()
  await expect(qc.getByTestId('qc-mode-life')).toHaveAttribute('aria-pressed', 'true')
  await expect(qc).toHaveAttribute('data-complete', '1')
  await expect(qc).toHaveAttribute('data-read', String(TOTAL))
  await expect(qc.getByTestId('qc-fringe-top')).toBeVisible()
  await expect(qc.getByTestId('qc-done')).toContainText('Xalça tamamlandı')
  expectCleanConsole(consoleProblems)
})

test('boş: ilmə yoxdur, «Quranı aç» keçidi', async ({ page }) => {
  await page.goto('/my-progress')
  await settle(page)
  const qc = await carpet(page)
  await expect(qc).toHaveAttribute('data-read', '0')
  await expect(qc.getByTestId('qc-empty').getByRole('link', { name: 'Quranı aç' })).toHaveAttribute('href', '/quran')
  await expect(qc.getByTestId('qc-info')).not.toBeEmpty()
})

test('/quran mozaikasından xalçaya keçid', async ({ page, consoleProblems }) => {
  test.setTimeout(60_000)
  await seed(page, { quran_life_v1: PARTIAL })
  await page.goto('/quran')
  await settle(page)
  const lm = (await reach(page, 'life-mosaic', { timeout: 40_000 })).first()
  const link = lm.getByTestId('lm-carpet')
  await expect(link).toHaveAttribute('href', '/my-progress#carpet')
  await link.click()
  await expect(page).toHaveURL(/\/my-progress#carpet$/)
  const qc = await carpet(page)
  await expect(qc).toHaveAttribute('data-read', '297')
  expectCleanConsole(consoleProblems)
})

test('/ar RTL və /en — öz dilində', async ({ page }) => {
  await seed(page, { quran_life_v1: PARTIAL })
  await page.goto('/ar/my-progress')
  await settle(page)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  const ar = await carpet(page)
  await expect(ar.getByRole('heading', { level: 2 })).toHaveText('كل آية تقرؤها تعقد عقدة في السجادة')
  await ar.getByTestId('qc-canvas').focus()
  await page.keyboard.press('ArrowLeft') // RTL-də «irəli»
  await expect(ar.getByTestId('qc-info')).toContainText('الفاتحة')
  await page.goto('/en/my-progress')
  await settle(page)
  const en = await carpet(page)
  await expect(en).toContainText('Every verse you read ties a knot in the carpet')
  await expect(en).not.toContainText(/oxunub|Toxunan|Boya/)
})

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): xalça bölməsi`, async ({ page }) => {
    await page.addInitScript(({ theme, life }) => {
      localStorage.setItem('muslim_cc_theme', theme)
      localStorage.setItem('quran_life_v1', life)
    }, { theme, life: PARTIAL })
    await page.goto('/my-progress')
    await settle(page)
    const qc = await carpet(page)
    await qc.getByTestId('qc-list').locator('summary').click()
    expect(await serious(page, ['[data-testid="quran-carpet"]'])).toEqual([])
  })
}
