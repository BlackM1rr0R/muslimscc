// ═══════════════════════════════════════════════════════
// /videos: YouTube-da silinmiş video (miniatür hər iki ünvandan 404) kartı gizlənir
// ═══════════════════════════════════════════════════════
import { test, expect, settle } from './fixtures.js'

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')
const vid = (id, t) => ({ id, youtubeId: id, category: 'lecture', title: { az: t, en: t }, createdAt: 1 })

test('silinmiş YouTube videosunun kartı gizlənir, digəri qalır', async ({ page }) => {
  await page.route((u) => u.pathname === '/api/content/videos', (route) =>
    route.fulfill({ json: [vid('deadVideo01', 'Silinmiş'), vid('liveVideo01', 'Mövcud')] }))
  await page.route(/(i\.ytimg\.com|img\.youtube\.com)\/vi\//, (route) =>
    route.request().url().includes('deadVideo01')
      ? route.fulfill({ status: 404, body: '' })
      : route.fulfill({ contentType: 'image/png', body: PNG }))
  await page.goto('/videos')
  await settle(page)
  const cards = page.locator('.vp-card')
  await expect(cards.filter({ hasText: 'Mövcud' })).toHaveCount(1)
  await expect(cards.filter({ hasText: 'Silinmiş' })).toHaveCount(0)
})
