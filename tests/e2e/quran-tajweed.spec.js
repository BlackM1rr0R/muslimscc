// Təcvid rəngləri (/quran oxuyucusu; utils/tajweed + components/quran/Tajweed):
// susmaya görə sönülü (sorğu yoxdur), düymə ilə açılır — rəngli seqmentlər, rəng açarı (5 dil), seçim
// yadda qalır; mənbə xətası → standart mətn + "Yenidən cəhd et"; ərəbcə (RTL) və qaranlıq rejim.
// Fikstür (fixtures.js) quran.com cavabını 1:2-nin verbatim işarələməsi ilə qaytarır.
import { test, expect, expectCleanConsole, settle, TAJWEED_1_2, openReaderView } from './fixtures.js'

const TAJ_URL = /api\.quran\.com\/api\/v4\/quran\/verses\/uthmani_tajweed/
const card = (page, n) => page.locator(`#ayah-${n}`)

async function openFatiha(page, path = '/quran/1-al-faatiha') {
  await page.goto(path)
  await settle(page)
  await expect(card(page, 7)).toBeVisible()
}

test('susmaya görə sönülü; açılır, rənglər və açar görünür, seçim yadda qalır, söndürülür', async ({ page, consoleProblems }) => {
  const calls = []
  page.on('request', r => { if (TAJ_URL.test(r.url())) calls.push(r.url()) })
  await openFatiha(page)
  const btn = page.getByTestId('tajweed-toggle')
  await expect(btn).toHaveAttribute('aria-pressed', 'false')
  await expect(card(page, 1).locator('.ayah-arabic')).toHaveText('[test ayə 1]')
  expect(calls).toHaveLength(0)

  await openReaderView(page)
  await btn.click()
  await expect(btn).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  const legend = page.getByTestId('tajweed-legend')
  await expect(legend).toBeVisible()
  const ar = card(page, 2).locator('.ayah-arabic')
  await expect(ar).toHaveAttribute('data-tajweed', '')
  // Hərflər mənbədəki kimi (teqlər və ayə nömrəsi atılır), qaydalar ayrıca seqmentlərdə
  const plain = TAJWEED_1_2.replace(/<span class=end>[^<]*<\/span>/, '').replace(/<[^>]+>/g, '').trim()
  await expect(ar).toHaveText(plain)
  await expect(ar.locator('.tj-ham_wasl')).toHaveText('ٱ')
  await expect(ar.locator('.tj-madda_normal')).toHaveCount(1)
  await expect(ar.locator('.tj-madda_permissible')).toHaveCount(1)
  expect(calls[0]).toContain('chapter_number=1')
  expect(await page.evaluate(() => localStorage.getItem('quran_tajweed'))).toBe('1')

  // Rəng açarı: 17 qayda, adlar azərbaycanca, mənbə keçidi
  await legend.locator('summary').click()
  await expect(legend.locator('.tj-legend__item')).toHaveCount(17)
  await expect(legend).toContainText('Qalqələ')
  await expect(legend).toContainText('Təbii mədd (2 hərəkə)')
  await expect(legend.getByRole('link', { name: 'quran.com' })).toHaveAttribute('href', 'https://quran.com')
  // Rəng həqiqətən tətbiq olunub (stil tənbəl CSS-dədir)
  const color = await ar.locator('.tj-ham_wasl').evaluate(el => getComputedStyle(el).color)
  expect(color).toBe('rgb(128, 128, 128)')

  // Yenidən açanda seçim qalır (mount-dan sonra oxunur)
  await page.reload()
  await settle(page)
  await expect(card(page, 2).locator('.ayah-arabic .tj-ham_wasl')).toBeVisible()
  await expect(page.getByTestId('tajweed-toggle')).toHaveAttribute('aria-pressed', 'true')

  await openReaderView(page)
  await page.getByTestId('tajweed-toggle').click()
  await expect(page.getByTestId('tajweed-toggle')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByTestId('tajweed-legend')).toHaveCount(0)
  await expect(card(page, 2).locator('.ayah-arabic')).toHaveText('[test ayə 2]')
  expect(await page.evaluate(() => localStorage.getItem('quran_tajweed'))).toBe('0')
  expectCleanConsole(consoleProblems)
})

test('mənbə xətası: standart mətn qalır, dürüst bildiriş, "Yenidən cəhd et" işləyir', async ({ page }) => {
  let fail = true
  await page.route(TAJ_URL, route => (fail
    ? route.fulfill({ status: 503, json: {} })
    : route.fulfill({ json: { verses: Array.from({ length: 7 }, (_, i) => ({ verse_key: `1:${i + 1}`, text_uthmani_tajweed: TAJWEED_1_2 })) } })))
  await page.addInitScript(() => { if (!localStorage.getItem('quran_tajweed')) localStorage.setItem('quran_tajweed', '1') })
  await openFatiha(page)
  const legend = page.getByTestId('tajweed-legend')
  await expect(legend).toContainText('Təcvid rəngləri yüklənmədi')
  await expect(card(page, 1).locator('.ayah-arabic')).toHaveText('[test ayə 1]')
  await expect(page.locator('.ayah-arabic .tj')).toHaveCount(0)
  fail = false
  await legend.getByRole('button', { name: 'Yenidən cəhd et' }).click()
  await expect(card(page, 1).locator('.ayah-arabic .tj-ham_wasl')).toBeVisible()
  await expect(legend).not.toContainText('Təcvid rəngləri yüklənmədi')
})

test('uyğunsuz cavab (ayə sayı fərqli) → rəng yoxdur, standart mətn', async ({ page }) => {
  await page.route(TAJ_URL, route => route.fulfill({ json: { verses: [{ verse_key: '1:1', text_uthmani_tajweed: TAJWEED_1_2 }] } }))
  await page.addInitScript(() => { if (!localStorage.getItem('quran_tajweed')) localStorage.setItem('quran_tajweed', '1') })
  await openFatiha(page)
  await expect(page.getByTestId('tajweed-legend')).toContainText('Təcvid rəngləri yüklənmədi')
  await expect(page.locator('.ayah-arabic .tj')).toHaveCount(0)
})

test('ərəbcə (RTL) və qaranlıq rejim: açar ərəbcə, rənglər qaranlıq palitradan', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('quran_tajweed')) localStorage.setItem('quran_tajweed', '1')
    localStorage.setItem('muslim_cc_theme', 'dark')
  })
  await openFatiha(page, '/ar/quran/1-al-faatiha')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  const legend = page.getByTestId('tajweed-legend')
  await legend.locator('summary').click()
  await expect(legend).toContainText('قلقلة')
  const ar = card(page, 2).locator('.ayah-arabic')
  await expect(ar.locator('.tj-ham_wasl')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(await ar.locator('.tj-ham_wasl').evaluate(el => getComputedStyle(el).color)).toBe('rgb(156, 156, 156)')
})
