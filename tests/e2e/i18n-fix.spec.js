// ═══════════════════════════════════════════════════════
// "Tərcüməni düzəlt" — 44 əlavə dildə interfeys tərcüməsi təklifi (components/I18nFix.jsx, server/i18nSuggest.js)
//   • /de: ⓘ → «Suggest a translation fix» → seçim rejimi; toxunulan yazı açıq-aşkar açılmır (klik tutulur);
//     ingiliscə mənbə + cari tərcümə; dəyişməmiş mətn göndərilmir; POST { lang, key, text }; təşəkkür
//   • lüğətdə olmayan mətn (ayə) seçilmir — izah; eyni tərcümə bir neçə açara aiddirsə — seçim
//   • server xətaları (429, unknown_key) başa düşülən mətnlə; Esc seçim rejimindən çıxır
//   • əsas dillərdə (/en) düymə yoxdur
//   • admin: «Tərcümə təklifləri» yalnız baş adminə; cari tərcümə lüğətdən, təsdiq / düzəlt-təsdiq / rədd,
//     quruluş fərqi nişanı, dilin hamısını rədd et, ixrac
// Server yoxdur — /api/i18n/suggest və /api/admin/i18n-suggestions* burada saxtadır.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'
import { fakeAdminSession, ADMIN_PANEL } from './adminAuth.js'

async function mockSuggest(page, reply = () => ({ status: 201, json: { ok: true } })) {
  const bodies = []
  await page.route((u) => u.pathname === '/api/i18n/suggest', (route) => {
    const req = route.request()
    bodies.push({ body: req.postDataJSON(), xrw: req.headers()['x-requested-with'] })
    return route.fulfill(reply(bodies.length))
  })
  return bodies
}

async function startPicking(page, path = '/de/about') {
  await page.goto(path)
  await settle(page)
  await page.getByRole('button', { name: 'So funktioniert es', exact: true }).click()
  await page.getByTestId('i18nfix-open').click()
  await expect(page.getByTestId('i18nfix-bar')).toBeVisible()
  await page.waitForFunction(() => !document.querySelector('.vx-help'))
}

/** Səhifəyə lüğət yazısı / lüğətdə olmayan mətn qoy (seçim rejimi DOM-u oxuyur) */
async function inject(page, id, text) {
  await page.evaluate(([i, t]) => {
    const p = document.createElement('p')
    p.id = i
    p.textContent = t
    p.style.cssText = 'position:relative;z-index:1;padding:12px;margin:12px'
    ;(document.querySelector('#main-content') || document.querySelector('main')).prepend(p)
  }, [id, text])
  const loc = page.locator(`#${id}`)
  await loc.scrollIntoViewIfNeeded()
  return loc
}

test('/de: seçim → mənbə + cari tərcümə → göndər → təşəkkür; klik səhifədə heç nə açmır', async ({ page, consoleProblems }) => {
  const bodies = await mockSuggest(page)
  await startPicking(page)
  // Seçim rejimində ⓘ düyməsinə toxunmaq köməkçini AÇMIR — yazısı seçilir (aria-label → "How it works")
  await page.getByRole('button', { name: 'So funktioniert es', exact: true }).click()
  const dlg = page.getByTestId('i18nfix-dialog')
  await expect(dlg).toBeVisible()
  await expect(page.locator('.vx-help')).toHaveCount(0)
  await expect(dlg).toContainText('Deutsch')
  await expect(page.getByTestId('i18nfix-en')).toHaveText('How it works')
  await expect(page.getByTestId('i18nfix-current')).toHaveText('So funktioniert es')
  await expect(page.getByTestId('i18nfix-text')).toHaveValue('So funktioniert es')
  // Dəyişməmiş mətn göndərilmir
  await page.getByTestId('i18nfix-send').click()
  await expect(dlg.getByRole('alert')).toBeVisible()
  expect(bodies).toHaveLength(0)
  await page.getByTestId('i18nfix-text').fill('Wie es funktioniert')
  await expect(dlg.getByRole('alert')).toHaveCount(0)
  await page.getByTestId('i18nfix-send').click()
  await expect(page.getByTestId('i18nfix-thanks')).toBeVisible()
  expect(bodies).toEqual([{ body: { lang: 'de', key: 'How it works', text: 'Wie es funktioniert' }, xrw: 'fetch' }])
  // Məxfilik qeydi göstərilib; "Done" hər şeyi bağlayır
  await page.getByTestId('i18nfix-done').click()
  await expect(dlg).toHaveCount(0)
  await expect(page.getByTestId('i18nfix-bar')).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('/de: lüğətdə olmayan mətn seçilmir; eyni tərcümə → açar seçimi; Esc çıxır', async ({ page }) => {
  const bodies = await mockSuggest(page)
  await startPicking(page)
  const ayah = await inject(page, 'e2e-ayah', 'Indeed, with hardship comes ease.')
  await ayah.click()
  await expect(page.getByTestId('i18nfix-msg')).toContainText(/Quran|Koran/)
  await expect(page.getByTestId('i18nfix-dialog')).toHaveCount(0)
  // "Gebetszeiten" — "Prayer Times", "Prayer times", "prayer times" açarlarının tərcüməsi
  const multi = await inject(page, 'e2e-multi', 'Gebetszeiten')
  await multi.click()
  const dlg = page.getByTestId('i18nfix-dialog')
  await expect(dlg.getByRole('radio')).toHaveCount(3)
  await expect(page.getByTestId('i18nfix-send')).toBeDisabled()
  await dlg.getByRole('radio', { name: 'Prayer times', exact: true }).check()
  await expect(page.getByTestId('i18nfix-text')).toHaveValue('Gebetszeiten')
  await page.getByTestId('i18nfix-text').fill('Zeiten der Gebete')
  await page.getByTestId('i18nfix-send').click()
  await expect(page.getByTestId('i18nfix-thanks')).toBeVisible()
  expect(bodies[0].body).toEqual({ lang: 'de', key: 'Prayer times', text: 'Zeiten der Gebete' })
  // "Başqa yazı seç" → yenə seçim rejimi; Esc çıxır
  await page.getByTestId('i18nfix-another').click()
  await expect(page.getByTestId('i18nfix-bar')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('i18nfix-bar')).toHaveCount(0)
})

test('/de: server xətaları — 429 və unknown_key', async ({ page }) => {
  await mockSuggest(page, (n) => (n === 1
    ? { status: 429, json: { error: 'Request failed', code: 'rate_limited' } }
    : { status: 400, json: { error: 'Request failed', code: 'unknown_key' } }))
  await startPicking(page)
  await page.getByRole('button', { name: 'So funktioniert es', exact: true }).click()
  await page.getByTestId('i18nfix-text').fill('Wie es geht')
  await page.getByTestId('i18nfix-send').click()
  const alert = page.getByTestId('i18nfix-dialog').getByRole('alert')
  await expect(alert).toContainText(/Too many|zu viele/i)
  await page.getByTestId('i18nfix-text').fill('Wie es läuft')
  await page.getByTestId('i18nfix-send').click()
  await expect(alert).toContainText(/not accepted yet|noch nicht|noch keine/i)
})

test('/de RTL deyil, /fa RTL: dialoq işləyir; /en-də düymə yoxdur', async ({ page }) => {
  await page.goto('/en/about')
  await settle(page)
  await page.getByRole('button', { name: 'How it works', exact: true }).click()
  await expect(page.locator('.vx-help')).toBeVisible()
  await expect(page.getByTestId('i18nfix-open')).toHaveCount(0)
  await page.keyboard.press('Escape')

  await mockSuggest(page)
  await page.goto('/fa/about')
  await settle(page)
  await page.getByRole('button', { name: 'چگونه کار می‌کند', exact: true }).click()
  await page.getByTestId('i18nfix-open').click()
  await expect(page.getByTestId('i18nfix-bar')).toBeVisible()
  await page.waitForFunction(() => !document.querySelector('.vx-help'))
  await page.getByRole('button', { name: 'چگونه کار می‌کند', exact: true }).click()
  await expect(page.getByTestId('i18nfix-en')).toHaveText('How it works')
  await expect(page.getByTestId('i18nfix-text')).toHaveAttribute('lang', 'fa')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
})

// ── Admin ──
const ITEMS = [
  { id: 1, lang: 'de', key: 'How it works', text: 'Wie es funktioniert', status: 'pending', createdAt: Date.UTC(2026, 11, 1), decidedAt: null },
  { id: 2, lang: 'de', key: 'Prayer times', text: 'Zeiten der Gebete', status: 'pending', createdAt: Date.UTC(2026, 11, 2), decidedAt: null },
  { id: 3, lang: 'fa', key: 'How it works', text: 'طرز کار', status: 'pending', createdAt: Date.UTC(2026, 11, 3), decidedAt: null },
]

async function fakeSuggestAdmin(page, role) {
  await fakeAdminSession(page, 'site', { role })
  const posts = []
  // fakeAdminSession-dan SONRA — Playwright son qeydə alınan marşrutu əvvəl yoxlayır
  await page.route((u) => u.pathname.startsWith('/api/admin/i18n-suggestions'), (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (role !== 'superadmin') return route.fulfill({ status: 403, json: { error: 'Request failed', code: 'superadmin_required' } })
    if (req.method() !== 'GET' && !req.headers()['x-requested-with']) return route.fulfill({ status: 403, json: { error: 'Forbidden' } })
    if (url.pathname === '/api/admin/i18n-suggestions/export') return route.fulfill({ json: { format: 'muslims.cc/i18n-suggestions@1', exportedAt: '2026-12-10T00:00:00Z', items: [{ id: 1, lang: 'de', key: 'How it works', text: 'Wie es funktioniert' }] } })
    if (req.method() === 'POST') {
      posts.push({ path: url.pathname, body: req.postDataJSON() })
      const id = Number(url.pathname.split('/').pop())
      const it = ITEMS.find((x) => x.id === id)
      if (url.pathname.endsWith('/applied')) return route.fulfill({ json: { ok: true, n: 1 } })
      if (url.pathname.endsWith('/reject-pending')) return route.fulfill({ json: { ok: true, n: 1 } })
      return route.fulfill({ json: { item: { ...it, status: req.postDataJSON().action === 'approve' ? 'approved' : 'rejected' } } })
    }
    const status = url.searchParams.get('status') || 'pending'
    const items = status === 'pending' ? ITEMS : status === 'approved' ? [{ ...ITEMS[0], status: 'approved' }] : []
    return route.fulfill({ json: { items, counts: { pending: 3, approved: 1, rejected: 0, applied: 0 }, langs: [{ lang: 'de', n: 2 }, { lang: 'fa', n: 1 }], limit: 500 } })
  })
  return posts
}

async function openTab(page, name) {
  await expect(page.getByRole('heading', { level: 1, name: 'İdarə paneli' })).toBeVisible()
  const toggle = page.locator('.admin-menu-toggle')
  if (await toggle.isVisible()) await toggle.click()
  await page.locator('.admin-nav-btn', { hasText: name }).click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
}

test('admin: «Tərcümə təklifləri» bölməsi yalnız baş adminə görünür', async ({ page }) => {
  await fakeSuggestAdmin(page, 'admin')
  await page.goto(ADMIN_PANEL)
  await expect(page.getByRole('heading', { level: 1, name: 'İdarə paneli' })).toBeVisible()
  await expect(page.locator('.admin-nav-btn', { hasText: 'Tərcümə təklifləri' })).toHaveCount(0)
})

test('baş admin: dillərə görə qruplar, cari tərcümə yan-yana, təsdiq / düzəlt-təsdiq / rədd, ixrac', async ({ page }) => {
  const posts = await fakeSuggestAdmin(page, 'superadmin')
  await page.goto(ADMIN_PANEL)
  await openTab(page, 'Tərcümə təklifləri')
  const de = page.getByTestId('i18n-group-de')
  await expect(de.getByTestId('i18n-item')).toHaveCount(2)
  await expect(page.getByTestId('i18n-group-fa').getByTestId('i18n-item')).toHaveCount(1)
  // Cari tərcümə saytın öz lüğətindən (src/i18n/de.json)
  const first = de.getByTestId('i18n-item').first()
  await expect(first.getByTestId('i18n-current')).toHaveText('So funktioniert es')
  await expect(first.getByTestId('i18n-proposed')).toHaveText('Wie es funktioniert')
  await first.getByTestId('i18n-approve').click()
  await expect.poll(() => posts.length).toBe(1)
  expect(posts[0]).toEqual({ path: '/api/admin/i18n-suggestions/1', body: { action: 'approve' } })
  const second = de.getByTestId('i18n-item').nth(1)
  await second.getByTestId('i18n-edit-btn').click()
  // Quruluş fərqi (qalın yazı) — xəbərdarlıq nişanı; düzəldəndə itir
  await second.getByTestId('i18n-edit').fill('Gebetszeiten **heute**')
  await expect(second.getByTestId('i18n-struct')).toBeVisible()
  await second.getByTestId('i18n-edit').fill('Gebetszeiten heute')
  await expect(second.getByTestId('i18n-struct')).toHaveCount(0)
  await second.getByTestId('i18n-edit-approve').click()
  await expect.poll(() => posts.length).toBe(2)
  expect(posts[1]).toEqual({ path: '/api/admin/i18n-suggestions/2', body: { action: 'approve', text: 'Gebetszeiten heute' } })
  await page.getByTestId('i18n-group-fa').getByTestId('i18n-reject').click()
  await expect.poll(() => posts.length).toBe(3)
  expect(posts[2].body).toEqual({ action: 'reject' })
  // Dilin bütün gözləyənləri — təsdiq pəncərəsi ilə
  page.once('dialog', (d) => d.accept())
  await page.getByTestId('i18n-group-fa').getByTestId('i18n-reject-all').click()
  await expect.poll(() => posts.length).toBe(4)
  expect(posts[3]).toEqual({ path: '/api/admin/i18n-suggestions/reject-pending', body: { lang: 'fa' } })
  // Təsdiqlənənlər → ixrac → «tətbiq olunub»
  await page.getByRole('button', { name: /Təsdiqlənib/ }).click()
  const download = page.waitForEvent('download')
  await page.getByTestId('i18n-export').click()
  expect((await download).suggestedFilename()).toMatch(/^i18n-suggestions-\d{4}-\d{2}-\d{2}\.json$/)
  await page.getByTestId('i18n-mark-applied').click()
  await expect.poll(() => posts.length).toBe(5)
  expect(posts[4]).toEqual({ path: '/api/admin/i18n-suggestions/applied', body: { ids: [1] } })
})
