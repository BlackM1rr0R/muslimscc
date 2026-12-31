// ═══════════════════════════════════════════════════════
// Hədislər — sonsuz sürüşmə (useInfiniteList):
//   • aşağı sürüşdükcə növbəti partiya özü yüklənir (20-lik səhifə yoxdur)
//   • filtr dəyişəndə siyahı əvvəldən başlayır və yuxarı qalxır
//   • başqa səhifəyə keçib "Geri" ilə qayıdanda açıq kartlar və mövqe bərpa olunur
// ═══════════════════════════════════════════════════════
import { test, expect, expectCleanConsole, settle } from './fixtures.js'

const CARDS = 'article.hadith-card'

/** Səhifənin sonuna bir neçə dəfə sürüşdür — hər dəfə yeni partiya gəlir */
async function scrollToLoad(page, times = 3) {
  for (let i = 0; i < times; i++) {
    const before = await page.locator(CARDS).count()
    // Hər yoxlamada yenidən sona sürüşdür: bir dəfəlik scrollTo telefonda bəzən sentinel-i işə salmır
    // (və ya partiya hələ yüklənir) — poll yalnız gözləyirdisə, 7 san boşuna keçirdi
    await expect.poll(async () => {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      return page.locator(CARDS).count()
    }).toBeGreaterThan(before)
  }
}

test('aşağı sürüşdükcə yeni hədislər özü yüklənir', async ({ page, consoleProblems }) => {
  await page.goto('/hadith')
  await settle(page)
  await expect(page.locator(CARDS).first()).toBeVisible()
  const first = await page.locator(CARDS).count()
  expect(first).toBeGreaterThan(0)
  expect(first).toBeLessThanOrEqual(30)
  // Köhnə səhifələmə yoxdur
  await expect(page.locator('nav.pagination')).toHaveCount(0)

  await scrollToLoad(page, 2)
  expect(await page.locator(CARDS).count()).toBeGreaterThan(20)
  // Nömrələmə ardıcıl davam edir (#1 … #N) — səhifə başına sıfırlanmır
  // (bir evaluate-də oxunur: sürüşmə davam etdikcə yeni partiya gələ bilər)
  const [lastNum, total] = await page.evaluate((sel) => {
    const cards = document.querySelectorAll(sel)
    return [Number(cards[cards.length - 1].querySelector('.hadith-num').textContent.replace(/\D/g, '')), cards.length]
  }, CARDS)
  expect(lastNum).toBe(total)

  // Ehtiyat düymə də işləyir (klaviatura, IO-suz brauzer)
  const n = await page.locator(CARDS).count()
  await page.getByRole('button', { name: /Daha çox göstər/ }).click()
  await expect.poll(() => page.locator(CARDS).count()).toBeGreaterThan(n)

  // Uzun siyahıda "Yuxarı qayıt" görünür və yuxarı aparır
  // (telefonda yalnız yuxarı sürüşəndə çıxır)
  const top = page.getByRole('button', { name: 'Yuxarı qayıt' })
  await expect(async () => {
    await page.evaluate(() => window.scrollBy(0, -120))
    await expect(top).toBeVisible({ timeout: 700 })
  }).toPass({ timeout: 10_000 })
  await top.click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50)
  expectCleanConsole(consoleProblems)
})

test('filtr dəyişəndə siyahı sıfırlanır və yuxarı qalxır', async ({ page, consoleProblems }) => {
  await page.goto('/hadith')
  await settle(page)
  await expect(page.locator(CARDS).first()).toBeVisible()
  await scrollToLoad(page, 3)
  expect(await page.locator(CARDS).count()).toBeGreaterThan(48)

  // Kateqoriya (telefonda çip zolağı yapışqandır — sürüşmüş halda da görünür)
  const chip = page.getByRole('group', { name: 'Kateqoriyalar' }).getByRole('button', { name: 'Namaz', exact: true })
  await chip.click()
  await expect(chip).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => page.locator(CARDS).count()).toBeLessThanOrEqual(30)
  // Nəticələrin əvvəli (sayğac) ekrandadır
  await expect(page.locator('.hadith-count')).toBeInViewport()
  await expect(page.locator(`${CARDS} .hadith-num`).first()).toHaveText('#1')

  // Axtarış da sıfırlayır
  await page.getByRole('group', { name: 'Kateqoriyalar' }).getByRole('button', { name: 'Hamısı', exact: true }).click()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByRole('searchbox', { name: 'Hədis axtar...' }).fill('namaz')
  await expect(page.locator(CARDS).first()).toBeVisible()
  await expect.poll(() => page.locator(CARDS).count()).toBeLessThanOrEqual(30)
  expectCleanConsole(consoleProblems)
})

test('sevimlilər filtri sonsuz siyahıda işləyir', async ({ page, consoleProblems }) => {
  await page.goto('/hadith')
  await settle(page)
  // İlk iki hədisi sevimliyə əlavə et
  const favs = page.locator(`${CARDS} .hadith-fav-btn`)
  await favs.nth(0).click()
  await favs.nth(1).click()
  // Kartlardakı ürək düymələri də "Sevimlilərə …" adlanır — çip qrupunda axtar
  const favChip = page.getByRole('group', { name: 'Kateqoriyalar' }).getByRole('button', { name: /^Sevimlilər/ })
  await expect(favChip).toContainText('2')
  await favChip.click()
  await expect(page.locator(CARDS)).toHaveCount(2)
  // Qısa siyahıda "Daha çox göstər" yoxdur
  await expect(page.getByRole('button', { name: /Daha çox göstər/ })).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('başqa səhifəyə keçib geri qayıdanda mövqe bərpa olunur', async ({ page, consoleProblems }) => {
  await page.goto('/hadith')
  await settle(page)
  await expect(page.locator(CARDS).first()).toBeVisible()
  await scrollToLoad(page, 3)
  // Siyahının ortasına (yüklənmiş sahənin içinə) qal və yaddaşa yazılsın
  await page.evaluate(() => window.scrollTo(0, Math.round(document.documentElement.scrollHeight * 0.6)))
  await page.waitForTimeout(400)
  const count = await page.locator(CARDS).count()
  const y = await page.evaluate(() => window.scrollY)
  expect(y).toBeGreaterThan(1500)

  // SPA keçidi (başlıqdakı "Haqqımızda" linki) — tam yükləmə yox
  await page.evaluate(() => document.querySelector('footer a[href="/about"]').click())
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.locator(CARDS)).toHaveCount(0)

  await page.goBack()
  await expect(page).toHaveURL(/\/hadith$/)
  await expect.poll(() => page.locator(CARDS).count()).toBeGreaterThanOrEqual(count)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 60)
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(y + 60)
  expectCleanConsole(consoleProblems)
})

test('menyudan yenidən açılan siyahı yuxarıdan başlayır', async ({ page }) => {
  await page.goto('/hadith')
  await settle(page)
  await expect(page.locator(CARDS).first()).toBeVisible()
  await scrollToLoad(page, 2)
  await page.evaluate(() => document.querySelector('footer a[href="/about"]').click())
  await expect(page).toHaveURL(/\/about$/)
  // Keçid tamamlansın (yeni səhifənin kodu yüklənənədək köhnəsi ekranda qalır)
  await expect(page.locator(CARDS)).toHaveCount(0)
  await page.evaluate(() => document.querySelector('.qm-sn a[href="/hadith"], footer a[href="/hadith"]').click())
  await expect(page).toHaveURL(/\/hadith$/)
  await expect(page.locator(CARDS).first()).toBeVisible()
  expect(await page.locator(CARDS).count()).toBeLessThanOrEqual(30)
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(50)
})

// v6.9: ravi sətri + "Tam mətn" pəncərəsi (hadith-api nəşrindən olduğu kimi)
// 2026-12-11: tərcümə yalnız HadeethEnc.com — pəncərədə hadith-api tərcümə nəşrləri (tr/en) və dil düymələri yoxdur;
// HadeethEnc şərhi istinadı ilə (data-he) göstərilir
test('tam mətn: ravi görünür, pəncərədə isnadlı ərəbcə və HadeethEnc şərhi istinadla; hadith-api tərcüməsi yoxdur', async ({ page, consoleProblems }) => {
  await page.goto('/hadith/1')
  await settle(page)
  const card = page.getByTestId('hadith-focus').locator(CARDS)
  await expect(card.locator('.hadith-narr')).toContainText('Abdullah ibn Ömər')
  await card.getByTestId('hadith-full-btn').click()
  const dlg = page.getByRole('dialog')
  await expect(dlg.getByTestId('hadith-full')).toBeVisible()
  await expect(dlg.locator('.hfull__ar')).toContainText('صلى الله عليه وسلم')
  await expect(dlg.locator('.hfull__expl')).toContainText('İslam')
  // 2026-12-26 (sahibin qərarı): hədisin altında istinad sətri yoxdur — mənbələr /hadith-sources
  await expect(dlg.getByTestId('he-credit')).toHaveCount(0)
  await expect(dlg.getByRole('button', { name: 'English' })).toHaveCount(0)
  await expect(dlg).not.toContainText("Narrated Ibn 'Umar")
  await page.keyboard.press('Escape')
  await expect(dlg).toBeHidden()
  expectCleanConsole(consoleProblems)
})

// content-review 2026-12-11: tam hədis kartında hadith-api dırnaq işarələri (‏"‏ ‏.‏) görünmür; sondakı müəllif şərhi
// («قال أبو عيسى …», ikinci isnad) hədisin özü kimi yox, ayrıca sönük qeyd kimi (HadithAr split → .hadith-ar-note)
test('tam hədis: dırnaq işarəsi yoxdur, Tirmizinin şərhi ayrıca qeyddir (/hadith/13 — Tirmizi 1987)', async ({ page, consoleProblems }) => {
  await page.goto('/hadith/13')
  await settle(page)
  const card = page.getByTestId('hadith-focus').locator(CARDS)
  const ar = card.locator('.hadith-arabic')
  await expect(ar).toBeVisible()
  await expect(ar).not.toContainText('"')
  await expect(ar).not.toContainText('عِيسَى')
  const note = card.getByTestId('hadith-ar-note')
  await expect(note).toBeVisible()
  await expect(note).toContainText('عِيسَى')
  await expect(note).not.toContainText('"')
  expectCleanConsole(consoleProblems)
})
