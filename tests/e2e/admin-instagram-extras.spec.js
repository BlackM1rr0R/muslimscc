// Admin → Instagram: "WhatsApp üçün mətn" (dil və növ seçimi, köçürmə) və "Digər kanallar" (components/admin/SocialMirror.jsx).
// Server yoxdur — cavablar saxtadır. Real yoxlama: tests/unit/server-instagram-quiz.test.js, server-social-mirror.test.js
import { test, expect } from './fixtures.js'
import { fakeAdminSession, ADMIN_PANEL } from './adminAuth.js'

async function fake(page, { fail = false } = {}) {
  await fakeAdminSession(page, 'site', { role: 'superadmin' })
  await page.route((u) => u.pathname === '/api/admin/instagram', (r) => r.fulfill({ json: { enabled: false, reason: 'disabled', lang: 'az', stories: true, slots: [], timezone: 'Asia/Baku', posts: [] } }))
  await page.route((u) => u.pathname === '/api/admin/instagram/whatsapp', (r) => {
    if (fail) return r.fulfill({ status: 502, json: { error: 'source_unavailable' } })
    const lang = new URL(r.request().url()).searchParams.get('lang')
    return r.fulfill({ json: { date: '2027-01-13', lang, items: ['ayah', 'hadith', 'dua'].map((kind) => ({ kind, item: `${kind}:1`, text: `*${kind}-${lang}*\n\nTEXT\n\n— _REF_\n\nhttps://muslims.cc/` })) } })
  })
  await page.route((u) => u.pathname === '/api/admin/social-mirror', (r) => r.fulfill({ json: {
    source: false,
    networks: [{ id: 'telegram', enabled: true, reason: null, paused: false }, { id: 'facebook', enabled: false, reason: 'missing', paused: false }, { id: 'threads', enabled: true, reason: null, paused: true }],
    posts: [{ network: 'telegram', day: '2027-01-13', item: 'ayah:2:286', status: 'published', error: null }, { network: 'threads', day: '2027-01-13', item: 'ayah:2:286', status: 'retry', error: 'graph_190' }],
  } }))
}

async function openInstagram(page) {
  await page.goto(ADMIN_PANEL)
  await expect(page.locator('.ado-bento')).toBeVisible()
  const toggle = page.locator('.admin-menu-toggle')
  if (await toggle.isVisible()) await toggle.click()
  await page.locator('#admin-nav .admin-nav-btn', { hasText: 'Instagram' }).click()
}

test('WhatsApp mətni: dil və növ seçilir, mətn olduğu kimi köçürülür; kanalların vəziyyəti görünür', async ({ page }) => {
  await page.addInitScript(() => {
    window.__copied = null
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copied = t } } })
  })
  await fake(page)
  await openInstagram(page)
  const box = page.getByTestId('wa-text-box')
  await expect(box).toHaveValue(/ayah-az/)
  await page.getByTestId('wa-text').getByRole('button', { name: 'Hədis' }).click()
  await page.locator('#wa-lang').selectOption('tr')
  await expect(box).toHaveValue(/hadith-tr/)
  await page.getByTestId('wa-copy').click()
  await expect(page.getByTestId('wa-text').getByRole('status')).toHaveText('Köçürüldü')
  expect(await page.evaluate(() => window.__copied)).toBe(await box.inputValue())
  const mirror = page.getByTestId('social-mirror')
  await expect(mirror).toContainText('Facebook')
  await expect(mirror).toContainText('graph_190')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('mənbə cavab vermirsə xəta göstərilir', async ({ page }) => {
  await fake(page, { fail: true })
  await openInstagram(page)
  await expect(page.getByTestId('wa-text')).toContainText('Mətni yükləmək olmadı')
})
