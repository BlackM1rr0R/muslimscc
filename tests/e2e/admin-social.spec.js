// ═══════════════════════════════════════════════════════
// Admin → TikTok "Əl ilə paylaş" (docs/TIKTOK.md) və "YouTube / Pinterest" (docs/YOUTUBE.md, docs/PINTEREST.md)
//
// • TikTok API SÖNÜLÜ olanda da videolar, endirmə, mətn və "Paylaşdım" işarəsi işləyir; API bölməsi yığılıdır və açılmadan
//   /api/admin/tiktok sorğusu getmir
// • Telefonda "Paylaş" faylı navigator.share-ə verir; masaüstündə düymə yoxdur
// • YouTube: görünmə seçilmədən yükləmək olmur; Pinterest: yalnız işarələnən pinlər göndərilir
// Server yoxdur — /api/admin/* saxtadır. Real yoxlama: tests/unit/server-tiktok.test.js, server-social-publish.test.js
// ═══════════════════════════════════════════════════════
import { test, expect } from './fixtures.js'
import { fakeAdminSession, ADMIN_PANEL } from './adminAuth.js'

const DAY = '2026-12-21'
const MP4 = Buffer.from('fake-mp4')

async function fakeManual(page, { role = 'admin', failPost = false } = {}) {
  await fakeAdminSession(page, 'site', { role })
  const state = { bodies: [], paths: [] }
  const items = [
    { slot: 'hadith', kind: 'hadith', file: `${DAY}-reel-hadith.mp4`, ref: null, caption: 'Hadith caption', posted: false, viaApi: false },
    { slot: 'extra', kind: 'dua', file: null, ref: null, caption: null, posted: false, viaApi: false },
    { slot: 'ayah', kind: 'ayah', file: `${DAY}-reel.mp4`, ref: '33:3', caption: 'Ayah caption', posted: true, viaApi: false },
  ]
  await page.route((u) => u.pathname.startsWith('/api/admin/tiktok'), async (route) => {
    const req = route.request()
    const { pathname } = new URL(req.url())
    state.paths.push(pathname)
    if (pathname === '/api/admin/tiktok/manual') {
      if (req.method() === 'GET') return route.fulfill({ json: { day: DAY, items } })
      if (!req.headers()['x-requested-with'] || failPost) return route.fulfill({ status: 403, json: { error: 'Forbidden' } })
      state.bodies.push(req.postDataJSON())
      return route.fulfill({ json: { ok: true } })
    }
    if (pathname.startsWith('/api/admin/tiktok/manual/video/')) return route.fulfill({ status: 200, contentType: 'video/mp4', body: MP4 })
    if (pathname === '/api/admin/tiktok') {
      return route.fulfill({ json: { enabled: false, reason: 'disabled', configured: false, mode: 'inbox', approval: false, slots: [], scopes: [], connected: false, account: null, authError: null, token: null, today: { date: DAY, file: null, post: null }, posts: [] } })
    }
    return route.fulfill({ status: 404, json: { error: 'Not found' } })
  })
  return state
}

test.describe('admin TikTok — əl ilə paylaşma', () => {
  test('API sönülü: video, endirmə, mətn, "Paylaşdım"; API bölməsi yığılı', async ({ page }) => {
    const state = await fakeManual(page)
    await page.goto(`${ADMIN_PANEL}?tiktok=open`)
    const box = page.getByTestId('tt-manual')
    await expect(box.getByTestId('tt-manual-cap-hadith')).toHaveText('Hadith caption')
    await expect(box.getByTestId('tt-manual-open')).toHaveAttribute('href', 'https://www.tiktok.com/upload')
    await expect(box.getByTestId('tt-manual-dl-hadith')).toHaveAttribute('href', `/api/admin/tiktok/manual/video/${DAY}-reel-hadith.mp4?dl=1`)
    await expect(box.getByTestId('tt-manual-dl-hadith')).toHaveAttribute('download', /\.mp4$/)
    // Hazır olmayan video: izah var, düymə yoxdur
    await expect(box.getByTestId('tt-manual-extra')).toContainText('06:30')
    await expect(box.getByTestId('tt-manual-dl-extra')).toHaveCount(0)
    // İşarə
    await expect(box.getByTestId('tt-manual-posted-ayah')).toBeChecked()
    await box.getByTestId('tt-manual-posted-hadith').check()
    await expect.poll(() => state.bodies).toEqual([{ day: DAY, slot: 'hadith', posted: true }])
    // API bölməsi: yığılıdır, sorğu yalnız açılanda
    await expect(page.getByTestId('tt-api')).not.toHaveAttribute('open', /.*/)
    expect(state.paths).not.toContain('/api/admin/tiktok')
    await page.getByTestId('tt-api-toggle').click()
    await expect.poll(() => state.paths).toContain('/api/admin/tiktok')
  })

  test('işarə yadda saxlanmasa geri qayıdır və xəbər verilir', async ({ page }) => {
    await fakeManual(page, { failPost: true })
    await page.goto(`${ADMIN_PANEL}?tiktok=open`)
    const tick = page.getByTestId('tt-manual-posted-hadith')
    await tick.click()
    await expect(page.getByTestId('tt-manual-hadith').getByRole('alert')).toBeVisible()
    await expect(tick).not.toBeChecked()
  })

  test('"Paylaş": telefonda video faylı ötürülür, masaüstündə düymə yoxdur', async ({ page, isMobile }) => {
    await page.addInitScript(() => {
      window.__shared = []
      navigator.canShare = () => true
      navigator.share = async (d) => { window.__shared.push(d.files.map((f) => `${f.name}|${f.type}|${f.size}`)) }
    })
    await fakeManual(page)
    await page.goto(`${ADMIN_PANEL}?tiktok=open`)
    await expect(page.getByTestId('tt-manual-dl-hadith')).toBeVisible()
    const share = page.getByTestId('tt-manual-share-hadith')
    if (!isMobile) return expect(share).toHaveCount(0)
    await share.click()
    await expect.poll(() => page.evaluate(() => window.__shared)).toEqual([[`muslimscc-${DAY}-reel-hadith.mp4|video/mp4|${MP4.length}`]])
  })
})

async function fakeSocial(page, on) {
  await fakeAdminSession(page, 'site', { role: 'superadmin' })
  const state = { bodies: {} }
  const base = on ? { enabled: true, reason: null, connected: true, authError: null, token: { scopeOk: true } } : { enabled: false, reason: 'disabled', connected: false }
  const yt = { ...base, day: DAY, auto: null, account: null, items: ['hadith', 'extra', 'ayah'].map((slot) => ({ slot, time: '10:00', kind: slot === 'extra' ? 'dua' : slot, file: slot === 'extra' ? null : `${DAY}-reel.mp4`, title: `Title ${slot}`, description: 'Description', post: null })),
    videoStats: { available: true, ageDays: 7, minSamples: 5, tracked: 9, hidden: 1, checkedAt: null, lastError: null, slots: [{ slot: 'film-0', time: '09:30', n: 6, medianViews: 120 }, { slot: 'long', time: '20:00', n: 2, medianViews: null }] } }
  const pin = { ...base, day: DAY, sandbox: false, items: ['ayah', 'hadith', 'extra'].map((slot) => ({ slot, kind: slot, post: null })) }
  const cards = { day: DAY, items: ['ayah', 'hadith'].map((slot) => ({ slot, kind: slot, ready: true, title: `Pin ${slot}`, description: 'Text', link: 'https://muslims.cc/en/quran', alt: 'alt' })) }
  await page.route((u) => /^\/api\/admin\/(youtube|pinterest)/.test(u.pathname) || u.pathname.startsWith('/api/admin/tiktok/manual/video/'), async (route) => {
    const req = route.request()
    const { pathname } = new URL(req.url())
    if (req.method() === 'POST') { state.bodies[pathname] = req.postDataJSON(); return route.fulfill({ status: 202, json: { ok: true } }) }
    if (pathname === '/api/admin/youtube') return route.fulfill({ json: yt })
    if (pathname === '/api/admin/pinterest') return route.fulfill({ json: pin })
    if (pathname === '/api/admin/pinterest/boards') return route.fulfill({ json: { username: 'muslimscc', boards: [{ id: '11', name: 'Quran' }, { id: '12', name: 'Hadith' }] } })
    if (pathname === '/api/admin/pinterest/cards') return route.fulfill({ json: cards })
    return route.fulfill({ status: 200, contentType: 'image/png', body: '' })
  })
  return state
}

test.describe('admin — YouTube və Pinterest', () => {
  test('susmaya görə sönülü: səbəb və sənəd, qoşma düyməsi yoxdur', async ({ page }) => {
    await fakeSocial(page, false)
    await page.goto(`${ADMIN_PANEL}?social=open`)
    await expect(page.getByTestId('sp-reason-youtube')).toContainText('docs/YOUTUBE.md')
    await expect(page.getByTestId('sp-reason-pinterest')).toContainText('docs/PINTEREST.md')
    await expect(page.getByTestId('sp-connect-youtube')).toHaveCount(0)
  })

  test('YouTube: görünmə seçilməyincə yükləmək və avtomatik açar bağlıdır', async ({ page }) => {
    const state = await fakeSocial(page, true)
    await page.goto(`${ADMIN_PANEL}?social=open`)
    const up = page.getByTestId('sp-yt-hadith-upload')
    await expect(up).toBeDisabled()
    await expect(page.getByTestId('sp-yt-auto-start')).toBeDisabled()
    await page.getByTestId('sp-yt-hadith-privacy').selectOption('unlisted')
    await up.click()
    expect(state.bodies).toEqual({})                                                    // əvvəlcə təsdiq soruşulur
    await page.getByTestId('sp-yt-hadith').getByRole('button', { name: 'Bəli' }).click()
    await expect.poll(() => state.bodies['/api/admin/youtube/upload']).toEqual({ confirm: true, slot: 'hadith', title: 'Title hadith', description: 'Description', privacy: 'unlisted' })
  })

  test('YouTube statistikası: median və say; az məlumat ayrıca yazılır', async ({ page }) => {
    await fakeSocial(page, true)
    await page.goto(`${ADMIN_PANEL}?social=open`)
    await expect(page.getByTestId('sp-yt-stats-film-0').getByRole('cell')).toHaveText(['09:30 · Qısa video', '6', '120'])
    await expect(page.getByTestId('sp-yt-stats-long').getByRole('cell')).toHaveText(['20:00 · Uzun video', '2', 'Məlumat azdır'])
  })

  test('Pinterest: yalnız işarələnən pin göndərilir', async ({ page }) => {
    const state = await fakeSocial(page, true)
    await page.goto(`${ADMIN_PANEL}?social=open`)
    const box = page.getByTestId('sp-pinterest')
    await box.getByTestId('sp-pin-board').selectOption('12')
    await box.getByTestId('sp-pin-show').click()
    await expect(box.getByRole('checkbox')).toHaveCount(2)
    for (const c of await box.getByRole('checkbox').all()) await expect(c).not.toBeChecked()
    await box.getByRole('checkbox').nth(1).check()
    await box.getByTestId('sp-pin-publish').click()
    await box.getByRole('button', { name: 'Bəli' }).click()
    await expect.poll(() => state.bodies['/api/admin/pinterest/publish']).toEqual({ confirm: true, boardId: '12', pins: [{ slot: 'hadith', title: 'Pin hadith', description: 'Text' }] })
  })
})
