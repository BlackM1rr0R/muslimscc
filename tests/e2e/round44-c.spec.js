// ═══════════════════════════════════════════════════════
// «44 seçim» C dəstəsi (2026-12-20):
//   • ana səhifə «Günün Quran sözü» (arabicword) — gizlədilə bilər, keçidlər
//   • /prayer aylıq cədvəlin çapı: həftə görünüşündə də bütün ay, çap başlığı
//   • /calendar «Hilal təqvimi»: 3 ay, şəhər + Məkkə, proqnoz qeydi
//   • /widget ölçü seçimi (data-size) — kod və canlı görünüş
//   • /my-progress — şəxsi xülasə; menyuda və hesabda keçid
//   • /account → Mənim məlumatlarım → bölmə üzrə sıfırlama (səhifədaxili təsdiq)
//   • peyğəmbərlər arası keçidlər (/quran-prophets ↔ /history#prophet-N), kök → lüğət
//   • /ar RTL, 360 px
// ═══════════════════════════════════════════════════════
import { test, expect, settle, reach, expectCleanConsole, showAllHomeSections } from './fixtures.js'
import { fakeUserSession } from './userAuth.js'
import { fakeSecurityApi } from './securityApi.js'

test.describe('ana səhifə — Günün Quran sözü', () => {
  test('bölmə görünür, söz + məna + keçidlər; redaktorda gizlədilir', async ({ page, consoleProblems }) => {
    await page.clock.setFixedTime(new Date('2026-12-20T10:00:00+04:00'))
    await showAllHomeSections(page)
    await page.goto('/')
    await settle(page)
    const sec = await reach(page, 'home-arabic-word')
    const card = sec.getByTestId('awd-card')
    await expect(card).toBeVisible({ timeout: 15_000 })
    await expect(card.locator('[lang="ar"]').first()).not.toBeEmpty()
    await expect(card.getByTestId('awd-meaning')).not.toBeEmpty()
    await expect(card.getByTestId('awd-count')).toContainText('Quranda')
    await expect(card.getByTestId('awd-ayah')).toHaveAttribute('href', /^\/quran\/\d+-[a-z-]+\?a=\d+$/)
    await expect(card.getByTestId('awd-all')).toHaveAttribute('href', '/learn-arabic#vocab')
    // Gün sabitdir — söz də (eyni gün yenidən yükləmədə eyni söz)
    const w1 = await card.getAttribute('data-word')
    await page.reload()
    await settle(page)
    const again = await reach(page, 'home-arabic-word')
    await expect(again.getByTestId('awd-card')).toHaveAttribute('data-word', w1)
    expectCleanConsole(consoleProblems)
  })

  test('gizlədilmiş bölmə render olunmur', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('home_layout_v1', JSON.stringify({ v: 1, s: { o: [], h: ['arabicword'] }, c: { o: [], h: [] } }))
    })
    await page.goto('/')
    await settle(page)
    await expect(page.locator('[data-home-section="collections"]')).toHaveCount(1)
    await expect(page.locator('[data-home-section="arabicword"]')).toHaveCount(0)
  })
})

test('/prayer: həftə görünüşündə çap bütün ayı və yer sətrini verir', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T10:00:00+04:00'))
  await page.goto('/prayer')
  await settle(page)
  const sec = page.locator('section.pp-month')
  await sec.scrollIntoViewIfNeeded()
  await expect(sec.locator('tbody tr').first()).toBeVisible({ timeout: 15_000 })
  await sec.getByRole('tab', { name: /7 gün/ }).click()
  await expect(sec.locator('tbody tr')).toHaveCount(7)
  // window.print-i tut: çağırılan anda cədvəldə 31 sətir və çap başlığı olmalıdır
  await page.evaluate(() => {
    window.__printed = null
    window.print = () => {
      window.__printed = {
        rows: document.querySelectorAll('.pp-month tbody tr').length,
        meta: document.querySelector('[data-testid="pp-print-meta"]')?.textContent || '',
        cls: document.documentElement.classList.contains('pp-print-month'),
      }
      setTimeout(() => window.dispatchEvent(new Event('afterprint')), 0)
    }
  })
  await sec.getByRole('button', { name: /Çap/ }).click()
  const p = await page.evaluate(() => window.__printed)
  expect(p.rows).toBe(31)
  expect(p.cls).toBe(true)
  expect(p.meta).toMatch(/Asia\/Baku/)
  // Çapdan sonra həftə görünüşü geri qayıdır, başlıq sətri yoxdur
  await expect(sec.locator('tbody tr')).toHaveCount(7)
  await expect(page.getByTestId('pp-print-meta')).toHaveCount(0)
})

test('/calendar: hilal təqvimi — 3 ay, şəhər və Məkkə, proqnoz qeydi', async ({ page, consoleProblems }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T10:00:00+04:00'))
  await page.goto('/calendar')
  await settle(page)
  const cal = await reach(page, 'crescent-calendar')
  await expect(cal.getByTestId('ccal-month')).toHaveCount(3, { timeout: 15_000 })
  await expect(cal.getByTestId('ccal-note')).toContainText('Astronomik proqnozdur')
  const first = cal.getByTestId('ccal-month').first()
  await expect(first.locator('thead th')).toHaveText(['Bakı', 'Məkkə'])
  await expect(first.locator('tbody tr')).toHaveCount(3)
  await expect(first.getByTestId('ccal-first')).toBeVisible()
  expectCleanConsole(consoleProblems)
})

test('/widget: ölçü seçimi koda və canlı görünüşə düşür', async ({ page }) => {
  await page.goto('/widget')
  await settle(page)
  const code = page.locator('#wg-code-script')
  await expect(code).not.toContainText('data-size')
  await page.getByTestId('wg-size').getByRole('radio', { name: 'Kiçik' }).click()
  await expect(code).toContainText('data-size="sm"')
  await expect(page.getByTestId('wg-size').getByRole('radio', { name: 'Kiçik' })).toHaveAttribute('aria-checked', 'true')
  // Canlı görünüş vidceti sonradan çəkir — sinif gələnə qədər gözlə
  await expect.poll(() => page.locator('.wg-preview-host').evaluate((h) => (h.shadowRoot?.querySelector('.w')?.className || '').split(' '))).toContain('s')
  await page.getByTestId('wg-size').getByRole('radio', { name: 'Böyük' }).click()
  await expect(code).toContainText('data-size="lg"')
  await page.getByTestId('wg-size').getByRole('radio', { name: 'Orta' }).click()
  await expect(code).not.toContainText('data-size')
})

test.describe('/my-progress', () => {
  test('öz qeydlər kartlarda; boş bölmə «Başla»; məxfilik qeydi; menyuda keçid', async ({ page, consoleProblems }) => {
    await page.clock.setFixedTime(new Date('2026-12-20T10:00:00+04:00'))
    await page.addInitScript(() => {
      const stats = {}
      for (const d of ['2026-12-19', '2026-12-20']) for (const p of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) stats[`${d}_${p}`] = true
      localStorage.setItem('muslim_cc_prayer_stats', JSON.stringify(stats))
      localStorage.setItem('hifz_progress', JSON.stringify({ 1: 2, 114: 2 }))
      localStorage.setItem('dhikr_count_total', '99')
    })
    await page.goto('/my-progress')
    await settle(page)
    await expect(page.getByRole('heading', { level: 1, name: 'Mənim irəliləyişim' })).toBeVisible()
    await expect(page.getByTestId('mp-private')).toContainText('Yalnız siz görürsünüz')
    await expect(page.getByTestId('mp-prayer')).toHaveAttribute('data-has', '1')
    await expect(page.getByTestId('mp-prayer')).toContainText('İndiki seriya (gün)')
    await expect(page.getByTestId('mp-hifz')).toContainText('2 / 114')
    await expect(page.getByTestId('mp-dhikr')).toContainText('99')
    await expect(page.getByTestId('mp-qada')).toHaveAttribute('data-has', '0')
    await expect(page.getByTestId('mp-qada').getByRole('link', { name: /Başla/ })).toHaveAttribute('href', '/qada')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
    expectCleanConsole(consoleProblems)
  })

  test('/ar: RTL və ərəbcə başlıq', async ({ page }) => {
    await page.goto('/ar/my-progress')
    await settle(page)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByRole('heading', { level: 1, name: 'تقدّمي' })).toBeVisible()
  })
})

test('/account: bölmə üzrə sıfırlama — səhifədaxili təsdiq, ləğv, sıfırla', async ({ page, consoleProblems }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('r44-seeded')) return
    sessionStorage.setItem('r44-seeded', '1')
    localStorage.setItem('hifz_progress', '{"1":2}')
    localStorage.setItem('hifz_srs', '{"items":{}}')
    localStorage.setItem('dhikr_count_total', '7')
  })
  const user = await fakeUserSession(page, { signedIn: true, user: { emailVerified: true } })
  await fakeSecurityApi(page, user)
  let dialogs = 0
  page.on('dialog', (d) => { dialogs++; d.dismiss() })
  await page.goto('/account')
  await expect(page.getByTestId('acc-progress-link')).toHaveAttribute('href', '/my-progress')
  const box = page.getByTestId('progress-reset')
  await expect(box).toBeVisible({ timeout: 15_000 })
  const hifz = box.getByTestId('reset-hifz')
  await expect(hifz).toContainText('Saxlanıb: 2')
  await expect(box.getByTestId('reset-qada').getByRole('button')).toBeDisabled()

  // Ləğv: heç nə silinmir, fokus düyməyə qayıdır
  await hifz.getByRole('button', { name: 'Sıfırla…' }).click()
  await expect(hifz.locator('.acc-reset__warn')).toBeFocused()
  await hifz.getByRole('button', { name: 'Ləğv et' }).click()
  await expect(hifz.getByRole('button', { name: 'Sıfırla…' })).toBeFocused()
  expect(await page.evaluate(() => localStorage.getItem('hifz_progress'))).toBe('{"1":2}')

  // Təsdiq: yalnız hifz silinir
  await hifz.getByRole('button', { name: 'Sıfırla…' }).click()
  await hifz.getByTestId('reset-yes-hifz').click()
  await expect(box.getByTestId('reset-status')).toContainText('sıfırlandı')
  await expect(hifz).toContainText('Saxlanmış heç nə yoxdur')
  const left = await page.evaluate(() => [localStorage.getItem('hifz_progress'), localStorage.getItem('hifz_srs'), localStorage.getItem('dhikr_count_total')])
  expect(left).toEqual([null, null, '7'])
  expect(dialogs).toBe(0)                      // confirm() yoxdur
  expectCleanConsole(consoleProblems)
})

test('peyğəmbərlər: /quran-prophets → /history#prophet-N oxu pəncərəsi → geri keçid', async ({ page }) => {
  await page.goto('/quran-prophets#musa')
  await settle(page)
  const cross = page.getByTestId('qpr-cross-history')
  await expect(cross).toHaveAttribute('href', '/history#prophet-14')
  await page.goto('/history#prophet-14')
  await settle(page)
  const dlg = page.getByRole('dialog')
  await expect(dlg).toBeVisible({ timeout: 15_000 })
  await expect(dlg.getByRole('heading', { level: 2 })).toContainText('Musa')
  await expect(dlg.getByTestId('hx-cross-qp')).toHaveAttribute('href', '/quran-prophets#musa')
  await expect(dlg.getByTestId('hx-cross-seerah')).toHaveCount(0)
})

test('/quran-roots?root=وقي — lüğət terminlərinə keçid', async ({ page }) => {
  await page.goto(`/quran-roots?root=${encodeURIComponent('وقي')}`)
  await settle(page)
  const links = page.getByTestId('qr-glossary-links')
  await expect(links).toBeVisible({ timeout: 20_000 })
  await expect(links.getByRole('link', { name: 'Taqwa' })).toHaveAttribute('href', '/glossary/taqwa')
})
