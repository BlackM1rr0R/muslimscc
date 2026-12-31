// ═══════════════════════════════════════════════════════
// Öz YouTube videolarımız səhifələrdə (components/media/SiteVideo): /seerah hadisəsi və surənin sonu
//   • pleyer yalnız basanda; ölçü dəyişmir; klaviatura; başlıq lang="en"; JSON-LD yalnız göstərilən video üçün
//   • video yoxdursa / siyahı xəta verirsə — heç nə; RTL və 360px-də daşma yoxdur
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole, STUB_TILE_PNG } from './fixtures.js'

const VIDEOS = [
  { id: 'BadrShort01', kind: 'short', title: 'The Day of Badr | Quran 3:123 | Animated Seerah Map', day: '2026-12-30', surah: 3, ayahFrom: 123, ayahTo: 123, eventId: 'badr' },
  { id: 'BadrLong001', kind: 'long', title: 'The Day of Badr Explained | Quran 3:123-126', day: '2026-12-29', surah: 3, ayahFrom: 123, ayahTo: 126, eventId: 'badr' },
  { id: 'Fatihah0001', kind: 'short', title: 'Surah Al-Fatihah 1:2 | Quran Recitation & Translation', day: '2026-12-30', surah: 1, ayahFrom: 2, ayahTo: 2, eventId: null },
]
async function mock(page, videos = VIDEOS) {
  const frames = []
  await page.route((u) => u.pathname === '/api/videos/map', (r) => r.fulfill({ json: { videos } }))
  await page.route(/^https:\/\/(i\.ytimg|img\.youtube)\.com\//, (r) => r.fulfill({ contentType: 'image/png', body: STUB_TILE_PNG }))
  await page.route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => { frames.push(r.request().url()); r.fulfill({ contentType: 'text/html', body: '<html lang="en"><title>v</title></html>' }) })
  return frames
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)

test('/seerah: hadisənin videosu, pleyer yalnız Enter ilə və eyni ölçüdə', async ({ page, consoleProblems }) => {
  const frames = await mock(page)
  await page.goto('/en/seerah')
  await settle(page)
  await expect(page.getByTestId('site-video')).toHaveCount(1)
  const box = page.locator('#ev-badr').getByTestId('site-video')
  await box.scrollIntoViewIfNeeded()
  const short = box.getByTestId('site-video-short')
  await expect(box.getByTestId('site-video-long')).toBeVisible()
  await expect(short.locator('figcaption [lang="en"]')).toHaveText(VIDEOS[0].title)
  const ld = await box.locator('script[type="application/ld+json"]').allTextContents()
  expect(ld.map((x) => JSON.parse(x)).map((x) => [x['@type'], x.name, x.uploadDate])).toEqual(VIDEOS.slice(0, 2).map((v) => ['VideoObject', v.title, v.day]))
  expect(frames).toEqual([])
  const before = await short.boundingBox()
  await short.getByRole('button', { name: `Play video: ${VIDEOS[0].title}` }).focus()
  await page.keyboard.press('Enter')
  await expect(short.getByTestId('site-video-frame')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/BadrShort01\?/)
  await expect(short.getByTestId('site-video-frame')).toBeFocused()
  const after = await short.boundingBox()
  expect([after.width, after.height]).toEqual([before.width, before.height])
  expect(await noOverflow(page)).toBe(true)
  // Uşaq rejimində video yoxdur
  await page.getByTestId('seerah-kids').click()
  await expect(page.getByTestId('site-video')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('/seerah#ev-badr: video hazır olandan sonra hadisəyə sürüşür', async ({ page }) => {
  await mock(page)
  await page.goto('/en/seerah#ev-badr')
  await settle(page)
  await expect(page.locator('#ev-badr').getByTestId('site-video')).toHaveCount(1)
  await expect(page.locator('#ev-badr-h')).toBeInViewport()
})

test('surənin sonunda video (ərəbcə, RTL, 360px)', async ({ page, consoleProblems }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await mock(page)
  await page.goto('/ar/quran/1-al-faatiha')
  await settle(page)
  await page.locator('.reader-pager').scrollIntoViewIfNeeded()
  const box = page.getByTestId('site-video')
  await expect(box).toHaveCount(1)
  await expect(box.getByRole('button')).toHaveCount(1)
  await expect(box.locator('figcaption [lang="en"]')).toHaveText(VIDEOS[2].title)
  expect(await noOverflow(page)).toBe(true)
  expectCleanConsole(consoleProblems)
})

test('video yoxdursa və ya siyahı gəlmirsə — heç nə göstərilmir', async ({ page }) => {
  await mock(page, [])
  await page.goto('/en/seerah')
  await settle(page)
  await page.locator('#ev-badr').scrollIntoViewIfNeeded()
  await expect(page.getByTestId('site-video')).toHaveCount(0)
  await page.route((u) => u.pathname === '/api/videos/map', (r) => r.fulfill({ status: 503, json: { error: 'Unavailable' } }))
  await page.reload()
  await settle(page)
  await expect(page.locator('#ev-badr')).toContainText('Muslim 1763')
  await expect(page.getByTestId('site-video')).toHaveCount(0)
})

test('/videos: öz filmlərimiz mövzuya görə; kitabxana boşdursa "video yoxdur" yazılmır', async ({ page }) => {
  await mock(page)
  await page.route(/\/api\/content\/videos/, (r) => r.fulfill({ json: { items: [] } }))
  await page.goto('/en/videos')
  const box = page.getByTestId('our-films')
  await expect(box.locator('.sv__item')).toHaveCount(3)
  await expect(page.locator('.vp-empty')).toHaveCount(0)
  await box.getByRole('button', { name: 'Seerah maps' }).click()
  await expect(box.locator('.sv__item')).toHaveCount(2)
  await expect(box.getByRole('button', { name: 'Prophets and history' })).toHaveCount(0)
  expect(await noOverflow(page)).toBe(true)
})
