// ═══════════════════════════════════════════════════════
// Admin paneli → TikTok → «Bu günün TikTok videoları» (Direct Post təsdiq axını, docs/TIKTOK.md → "Direct Post UX")
//
// • Hesabın adı (creator_info) göstərilir; görünmə seçimi susmaya görə BOŞDUR — seçilmədən "Dərc et" bağlıdır
// • Qarşılıqlı əlaqə işarəsiz; hesabda bağlı olan (duet) boz və seçilməzdir
// • Kommersiya açıqlaması susmaya görə bağlı; açılıb heç nə seçilməyibsə dərc bağlıdır; "Brend məzmunu" + "Yalnız mən" olmaz;
//   bəyannamə brend məzmununda Branded Content Policy-ni də göstərir
// • "Dərc et" → POST /api/admin/tiktok/publish (seçilmiş dəyərlər DƏQİQ göndərilir, redaktə olunmuş mətn ilə)
// Server yoxdur — /api/admin/* saxtadır (adminAuth.js-dən SONRA qeyd olunur). Real yoxlama: tests/unit/server-tiktok.test.js
// ═══════════════════════════════════════════════════════
import { test, expect } from './fixtures.js'
import { fakeAdminSession, ADMIN_PANEL } from './adminAuth.js'

const DAY = '2026-11-25'
const slot = (key, time, kind, status = null) => ({ key, time, kind, file: { size: 9000, durationMs: 21900, audio: 'alafasy', ref: key === 'ayah' ? '33:3' : null, item: null }, post: status ? { status, error: null, attempts: 0, caption: 'Prefilled caption' } : null })

async function fakeTikTok(page) {
  await fakeAdminSession(page, 'site', { role: 'superadmin' })
  const state = { bodies: [], published: false }
  const status = () => ({
    enabled: true, reason: null, configured: true, mode: 'direct', approval: true, privacy: null, source: 'file', time: '18:30', timezone: 'Asia/Baku',
    slots: [slot('hadith', '09:00', 'hadith'), slot('extra', '14:00', 'dua'), slot('ayah', '18:30', 'ayah', state.published ? 'processing' : 'ready')],
    pending: null, scopes: ['user.info.basic', 'video.publish'], redirectUri: 'https://muslims.cc/api/tiktok/callback', mediaPrefix: null,
    connected: true, account: { name: 'muslims.cc', username: 'muslimscc' }, authError: null,
    token: { connectedScope: 'user.info.basic,video.publish', scopeOk: true, refreshedAt: 0, accessExpiresAt: 0, refreshExpiresAt: null, refreshSoon: false },
    today: { date: DAY, file: null, post: null }, posts: [],
  })
  await page.route((u) => u.pathname.startsWith('/api/admin/tiktok'), async (route) => {
    const req = route.request()
    const { pathname } = new URL(req.url())
    if (pathname === '/api/admin/tiktok') return route.fulfill({ json: status() })
    if (pathname === '/api/admin/tiktok/approval') {
      return route.fulfill({
        json: {
          day: DAY, mode: 'direct', approval: true, captionMax: 2200, creatorError: null,
          creator: { nickname: 'muslims.cc', username: 'muslimscc', avatarUrl: null, privacyOptions: ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'SELF_ONLY'], commentDisabled: false, duetDisabled: true, stitchDisabled: false, maxSec: 600 },
          items: [
            { slot: 'hadith', time: '09:00', kind: 'hadith', file: `${DAY}-reel-hadith.mp4`, size: 9000, durationMs: 24000, ref: null, status: null, error: null, approvable: true, durationOk: true, caption: 'Hadith of the day', privacy: null },
            { slot: 'ayah', time: '18:30', kind: 'ayah', file: `${DAY}-reel.mp4`, size: 9000, durationMs: 21900, ref: '33:3', status: 'ready', error: null, approvable: true, durationOk: true, caption: 'Prefilled caption', privacy: null },
          ],
        },
      })
    }
    if (pathname.startsWith('/api/admin/tiktok/video/')) return route.fulfill({ status: 200, contentType: 'video/mp4', body: '' })
    if (pathname === '/api/admin/tiktok/publish' && req.method() === 'POST') {
      if (!req.headers()['x-requested-with']) return route.fulfill({ status: 403, json: { error: 'Forbidden' } })
      const body = req.postDataJSON()
      state.bodies.push(body)
      state.published = true
      return route.fulfill({ status: 202, json: { ok: true, slots: body.slots } })
    }
    return route.fulfill({ status: 404, json: { error: 'Not found' } })
  })
  return state
}

test.describe('admin TikTok — dərcin təsdiqi', () => {
  test('hesab adı, boş görünmə, bağlı duet, açıqlama qaydaları, bəyannamə → dəqiq seçimlərlə dərc', async ({ page }) => {
    const state = await fakeTikTok(page)
    await page.goto(`${ADMIN_PANEL}?tiktok=open`)
    await page.getByTestId('tt-api-toggle').click()
    const ap = page.getByTestId('tt-approval')
    await expect(ap).toBeVisible()
    await expect(ap.getByTestId('tt-ap-nickname')).toHaveText('muslims.cc')
    // Görünmə: susmaya görə seçim yoxdur → dərc bağlıdır
    await expect(ap.getByTestId('tt-ap-privacy')).toHaveValue('')
    const post = ap.getByTestId('tt-ap-post-ayah')
    await expect(post).toBeDisabled()
    // Qarşılıqlı əlaqə: işarəsiz; duet hesabda bağlıdır — boz
    await expect(ap.getByTestId('tt-ap-comment')).not.toBeChecked()
    await expect(ap.getByTestId('tt-ap-stitch')).not.toBeChecked()
    await expect(ap.getByTestId('tt-ap-duet')).toBeDisabled()
    // Bəyannamə — yalnız musiqi
    await expect(ap.getByTestId('tt-ap-decl').first()).toContainText('Music Usage Confirmation')
    await expect(ap.getByTestId('tt-ap-decl').first()).not.toContainText('Branded Content Policy')

    await ap.getByTestId('tt-ap-privacy').selectOption('SELF_ONLY')
    await expect(post).toBeEnabled()
    // Kommersiya açıqlaması: açılıb heç nə seçilməyib → bağlı
    await ap.getByRole('switch').check()
    await expect(post).toBeDisabled()
    // "Yalnız mən" seçilib — brend məzmunu seçilə bilməz
    await expect(ap.getByTestId('tt-ap-branded')).toBeDisabled()
    await ap.getByTestId('tt-ap-yourbrand').check()
    await expect(ap.getByTestId('tt-ap-label')).toContainText('Tanıtım məzmunu')
    await expect(post).toBeEnabled()
    // Hamıya açıq + brend məzmunu → "Ödənişli tərəfdaşlıq", bəyannamədə brend siyasəti
    await ap.getByTestId('tt-ap-privacy').selectOption('PUBLIC_TO_EVERYONE')
    await ap.getByTestId('tt-ap-branded').check()
    await expect(ap.getByTestId('tt-ap-label')).toContainText('Ödənişli tərəfdaşlıq')
    await expect(ap.getByTestId('tt-ap-decl').first()).toContainText('Branded Content Policy')
    await expect(ap.locator('#tt-ap-privacy option[value="SELF_ONLY"]')).toBeDisabled()

    await ap.getByTestId('tt-ap-comment').check()
    await ap.getByTestId('tt-ap-caption-ayah').fill('Edited caption #muslimscc')
    await post.click()
    await expect(ap.getByTestId('tt-ap-msg')).toBeVisible()
    expect(state.bodies).toHaveLength(1)
    expect(state.bodies[0]).toEqual({
      confirm: true, slots: ['ayah'], captions: { ayah: 'Edited caption #muslimscc' },
      choice: { privacy: 'PUBLIC_TO_EVERYONE', allowComment: true, allowDuet: false, allowStitch: false, commercial: true, yourBrand: true, brandedContent: true },
    })
    // Status yenilənir — "TikTok emal edir"
    await expect(ap.getByTestId('tt-ap-status-ayah')).toContainText('TikTok emal edir')
    // Köhnə "İndi göndər" düyməsi təsdiq axınında yoxdur
    await expect(page.getByTestId('tt-post-ayah')).toHaveCount(0)
  })
})
