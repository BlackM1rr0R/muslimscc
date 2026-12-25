// Round "44 options", E dəstəsi (2026-12-20): dua → Hisnul-Müslim mənbə keçidi, "Hədisi tanı" kvizi,
// /hadith fokus idarəsi (bir H1, yox olan düymədən sonra fokus), hədis səhifəsinin paylaşma kartı (og:image)
import AxeBuilder from '@axe-core/playwright'
import { test, expect, settle } from './fixtures.js'

const serious = (v) => v.filter(x => x.impact === 'critical' || x.impact === 'serious').map(x => x.id)

test('Dualar: Hisnul-Müslimdə hərfi tapılan duanın kartında ərəbcə zikr səhifəsinə keçid', async ({ page }) => {
  await page.goto('/duas')
  await settle(page)
  // Dua 1 (اللهم بك أصبحنا…) → Hisn 28-5 (scripts/build-dua-hisn.mjs)
  const link = page.getByTestId('dua-hisn-link').first()
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute('href', '/ar/hisnul-muslim/28-5')
  await expect(link).toHaveAttribute('hreflang', 'ar')
  await expect(link).toContainText('Hisnul-Müslim, fəsil 28')
})

test('Kviz "Hədisi tanı" (az): ərəb matnı + 4 HadeethEnc tərcüməsi, cavabdan sonra mənbə, keçid və istinad', async ({ page }) => {
  await page.goto('/quiz')
  await settle(page)
  await page.getByTestId('quiz-cat-hsrc').click()
  const ar = page.getByTestId('quiz-hq-ar')
  await expect(ar).toBeVisible({ timeout: 15_000 })
  await expect(ar).toHaveAttribute('lang', 'ar')
  await expect(page.locator('.quiz-question-text')).toHaveText('Bu hədisin tərcüməsi hansıdır?')
  const opts = page.locator('.quiz-options .quiz-option')
  await expect(opts).toHaveCount(4)
  await expect(page.getByTestId('quiz-hq-src')).toHaveCount(0)
  await opts.first().click()
  const src = page.getByTestId('quiz-hq-src')
  await expect(src).toBeVisible()
  await expect(src.locator('a[href^="/hadith/"]')).toBeVisible()
  // 2026-12-26 (sahibin qərarı): hədisin altında istinad sətri yoxdur — mənbələr /hadith-sources
  await expect(src.getByTestId('he-credit')).toHaveCount(0)
  await expect(page.locator('.quiz-option-correct')).toHaveCount(1)
  const { violations } = await new AxeBuilder({ page }).include('.quiz-container').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(serious(violations)).toEqual([])
})

test('Kviz "أكمل الحديث" (ar): matnın əvvəli + 4 ərəbcə davam, RTL', async ({ page }) => {
  await page.goto('/ar/quiz')
  await settle(page)
  await page.getByTestId('quiz-cat-hsrc').click()
  await expect(page.getByTestId('quiz-hq-ar')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId('quiz-hq-ar')).toContainText('…')
  const opts = page.locator('.quiz-options .quiz-option-text[lang="ar"]')
  await expect(opts).toHaveCount(4)
  await page.keyboard.press('2')
  await expect(page.getByTestId('quiz-hq-src')).toBeVisible()
  await expect(page.getByTestId('quiz-hq-src').getByTestId('he-credit')).toHaveCount(0)
})

test('/hadith: bir H1; axtarışın × düyməsi və təsadüfi kartın bağlanması fokusu itirmir', async ({ page }) => {
  await page.goto('/hadith')
  await settle(page)
  await expect(page.locator('h1')).toHaveCount(1)
  const input = page.locator('.hadith-search__input')
  await input.fill('niyyət')
  await page.locator('.hadith-search__clear').click()
  await expect(input).toHaveValue('')
  await expect(input).toBeFocused()

  const rnd = page.getByTestId('hadith-random')
  await rnd.click()
  await expect(page.getByTestId('hadith-random-card')).toBeVisible()
  await page.getByTestId('hadith-random-close').click()
  await expect(page.getByTestId('hadith-random-card')).toHaveCount(0)
  await expect(rnd).toBeFocused()
})

test('/hadith/8: bir H1; "Bütün hədislər" sonrası fokus səhifə başlığında', async ({ page }) => {
  await page.goto('/hadith/8')
  await settle(page)
  await expect(page.locator('h1')).toHaveCount(1)
  const f = page.getByTestId('hadith-focus')
  await expect(f).toBeVisible()
  await f.locator('a.hadith-focus__all').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('hadith-focus')).toHaveCount(0)
  await expect(page.locator('#hadith-h1')).toBeFocused()
})

test('Paylaşma kartı: hədis və surə səhifəsi öz mətnli kartını, kartı olmayan hədis toplunun kartını göstərir (prerender)', async ({ page }) => {
  const html = await (await page.request.get('/hadith/8/')).text()
  expect(html).toMatch(/property="og:image"\s+content="[^"]*\/og\/c\/h8\.jpg"/)
  expect((await page.request.get('/og/c/h8.jpg')).status()).toBe(200)
  // 529-un ərəbcə mətnində pozulmuş simvol var — kart çəkilmir, toplunun kartı qalır
  const fb = await (await page.request.get('/hadith/529/')).text()
  expect(fb).toMatch(/property="og:image"\s+content="[^"]*\/og\/hadith-[a-z]+\.png"/)
  const q = await (await page.request.get('/quran/1-al-faatiha/')).text()
  expect(q).toMatch(/\/og\/c\/s1\.jpg/)
})
