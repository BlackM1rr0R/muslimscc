// ═══════════════════════════════════════════════════════
// Raund 45 — Ramazan yoxlanışı, "Ramazana 30 gün" bildirişi, məscid üçün çap olunan imsakiyyə
// Saat sabitdir (Bakı vaxtı, +04:00). hijriCalendar bilərəkdən əlçatmazdır (Bakı üçün saytın yerli cədvəli işləyir),
// başqa şəhər lazım olanda isə saxta cavab verilir. /timings-in hicri tarixi də günə uyğun saxtalaşdırılır.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

const at = (iso) => new Date(`${iso}+04:00`)
const pad = (n) => String(n).padStart(2, '0')
const DAY = 86400000

/** aladhan: günlük cavabın hicri tarixi Ramazan 1448-ə (2027-02-08, 29 gün) görə; vaxtlar sadədir */
const TIMES = { Imsak: '05:20', Fajr: '05:30', Sunrise: '07:00', Dhuhr: '12:30', Asr: '15:20', Sunset: '17:50', Maghrib: '17:50', Isha: '19:10' }
async function mockAladhan(page, { offline = true } = {}) {
  await page.route(/api\.aladhan\.com\/v1\/timings\//, (route) => {
    const [, d, m, y] = /timings\/(\d+)-(\d+)-(\d+)/.exec(route.request().url())
    const n = Math.round((Date.UTC(+y, m - 1, +d) - Date.UTC(2027, 1, 8)) / DAY) + 1
    const h = n < 1 ? { month: 8, day: 30 + n } : n <= 29 ? { month: 9, day: n } : { month: 10, day: n - 29 }
    const en = { 8: 'Shaʿbān', 9: 'Ramaḍān', 10: 'Shawwāl' }[h.month]
    route.fulfill({ json: { code: 200, status: 'OK', data: { timings: TIMES, date: { gregorian: { date: `${d}-${m}-${y}` }, hijri: { day: pad(h.day), month: { number: h.month, en, ar: 'رمضان' }, year: '1448', weekday: { en: '', ar: '' } } }, meta: { timezone: 'Asia/Baku' } } } })
  })
  await page.route(/api\.aladhan\.com\/v1\/hijriCalendar\/(\d+)\/9/, (route) => {
    if (offline) return route.abort()
    return route.fulfill({ json: { code: 200, status: 'OK', data: Array.from({ length: 29 }, (_, i) => {
      const g = new Date(Date.UTC(2027, 1, 8 + i))
      return { timings: TIMES, date: { gregorian: { date: `${pad(g.getUTCDate())}-${pad(g.getUTCMonth() + 1)}-${g.getUTCFullYear()}` }, hijri: { day: String(i + 1), month: { number: 9, days: 29 }, year: '1448' } } }
    }) } })
  })
}
const ls = (page, k) => page.evaluate((key) => localStorage.getItem(key), k)
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test('Ramazandan əvvəlki axşam: cədvəl şəbəkəsiz qurulur, təravih gündəliyində 1-ci gecə "bu gecə"dir', async ({ page }) => {
  await mockAladhan(page)
  await page.clock.install({ time: at('2027-02-07T20:30:00') })
  await page.goto('/en/ramadan')
  await settle(page)
  await expect(page.getByTestId('ramadan-card')).toHaveAttribute('data-phase', 'before')
  await expect(page.getByTestId('ramadan-first-imsak')).toBeVisible()   // sabahın imsakı
  await expect(page.locator('.trl__night.is-tonight')).toHaveAttribute('data-night', '1')
})

test('son gün: 29 və 30-cu cüz birlikdə, axşam təravih gecəsi yoxdur', async ({ page }) => {
  await mockAladhan(page)
  await page.clock.install({ time: at('2027-03-08T21:00:00') })
  await page.addInitScript(() => localStorage.setItem('muslim_cc_ramadan_khatm_v1', JSON.stringify({ done: [1, 2, 3], y: 1447 })))
  await page.goto('/en/ramadan')
  await settle(page)
  await expect(page.locator('.rp-juz.is-today')).toHaveCount(2)
  await expect(page.getByTestId('khatm-count')).toHaveText('0 / 30 juz read')   // keçən ilin işarələri göstərilmir
  await expect(page.locator('.trl__night').first()).toBeVisible()
  await expect(page.locator('.trl__night.is-tonight')).toHaveCount(0)
})

test('bayram günü: təravih gündəliyi hələ bitən Ramazanındır', async ({ page }) => {
  await mockAladhan(page)
  await page.clock.install({ time: at('2027-03-09T11:00:00') })
  await page.addInitScript(() => localStorage.setItem('muslim_cc_taraweeh_v1', JSON.stringify({ 1448: { 1: 8, 2: 8 } })))
  await page.goto('/en/ramadan')
  await settle(page)
  await expect(page.locator('.trl__night[aria-pressed="true"]')).toHaveCount(2)
  await expect(page.locator('.trl__night')).toHaveCount(29)
})

test('məscid üçün çap: ad və sətir, bir A4 vərəq, paylaşma keçidi şəhəri dəyişmir', async ({ page, isMobile }) => {
  test.setTimeout(60_000)
  await mockAladhan(page, { offline: false })
  await page.clock.install({ time: at('2027-01-20T11:00:00') })
  await page.goto('/en/ramadan')
  await settle(page)
  const form = page.getByTestId('ims-form')
  await page.getByTestId('ims-jump').click()
  await expect(form.getByRole('heading')).toBeFocused()
  const evil = '<img src=x onerror=alert(1)>'
  await form.getByLabel('Mosque name (optional)').fill('Test Mosque & Centre')
  await form.getByLabel('Short line (optional)').fill(evil)
  expect(JSON.parse(await ls(page, 'muslim_cc_imsakiyya_v1'))).toEqual({ n: 'Test Mosque & Centre', l: evil })
  await expect(page.getByTestId('ims-print-head')).toBeHidden()

  // Çapda: yalnız cədvəl; bütün ay, metod və hilal qeydi; bir vərəq
  await page.emulateMedia({ media: 'print' })
  const head = page.getByTestId('ims-print-head')
  await expect(head).toBeVisible()
  await expect(head).toContainText('Test Mosque & Centre')
  await expect(head).toContainText(evil)
  await expect(head.locator('img')).toHaveCount(0)
  await expect(head).toContainText('Abu Bakr mosque (Fajr 18.5°, Isha +90 min)')
  await expect(head).toContainText('depends on the sighting of the moon')
  await expect(page.getByTestId('ramadan-table').locator('tbody tr')).toHaveCount(29)
  await expect(page.getByTestId('ramadan-table')).toBeVisible()   // telefonda "Kartlar" seçilsə də
  await expect(form).toBeHidden()
  if (!isMobile) {
    const pdf = (await page.pdf({ format: 'A4', preferCSSPageSize: true })).toString('latin1')
    const pages = (s) => (s.match(/\/Type\s*\/Page\b/g) || []).length
    expect(pages(pdf)).toBe(1)
    // Ən uzun ad və sətir (enli hərflərlə) — yenə bir vərəq
    await page.emulateMedia({ media: null })
    await form.getByLabel('Mosque name (optional)').fill('W'.repeat(80))
    await form.getByLabel('Short line (optional)').fill('W'.repeat(120))
    expect(JSON.parse(await ls(page, 'muslim_cc_imsakiyya_v1'))).toEqual({ n: 'W'.repeat(60), l: 'W'.repeat(90) })
    expect(pages((await page.pdf({ format: 'A4', preferCSSPageSize: true })).toString('latin1'))).toBe(1)
    await form.getByLabel('Mosque name (optional)').fill('Test Mosque & Centre')
    await form.getByLabel('Short line (optional)').fill(evil)
  }
  await page.emulateMedia({ media: null })

  // Keçidlə açanda: başqa cihaz, başqa şəhər
  const link = await page.getByTestId('ims-link').inputValue()
  expect(link).toMatch(/\/en\/ramadan#imsakiyya\?c=Baku&n=Test\+Mosque/)
  await page.evaluate(() => { localStorage.setItem('muslim_cc_selected_city', 'Istanbul'); localStorage.removeItem('muslim_cc_imsakiyya_v1') })
  const reqs = []
  page.on('request', (r) => reqs.push(r.url()))
  await page.goto('about:blank')
  await page.goto(link)
  await settle(page)
  const shared = page.getByTestId('ims-shared')
  await expect(shared).toContainText('This timetable was shared with you: Baku')
  await expect(shared).toContainText('the site has not checked them')
  await expect(shared).toContainText(evil)
  await expect(page.getByRole('heading', { level: 2, name: /Ramadan 1448 timetable · Baku/ })).toBeVisible()
  expect(await ls(page, 'muslim_cc_selected_city')).toBe('Istanbul')
  expect(reqs.some((u) => u.includes('Mosque'))).toBe(false)   // #hissə serverə getmir
  await shared.getByRole('button', { name: 'Show my own city' }).click()
  await expect(shared).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 2, name: /timetable · Istanbul/ })).toBeVisible()
  await expect(page).toHaveURL(/\/en\/ramadan$/)
})

test('çap qaydası başqa səhifəyə keçmir: SPA ilə çıxanda sinif silinir', async ({ page }) => {
  await mockAladhan(page)
  await page.clock.install({ time: at('2027-01-20T11:00:00') })
  await page.goto('/en/ramadan')
  await settle(page)
  await expect(page.locator('html')).toHaveClass(/rp-print-on/)
  await page.getByTestId('rp-prep-links').getByRole('link', { name: 'Road to Ramadan' }).click()
  await expect(page.getByTestId('rpp-stage')).toBeVisible()
  await expect(page.locator('html')).not.toHaveClass(/rp-print-on/)
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByTestId('rpp-stage')).toBeVisible()
})

test('yol: mərhələdən əvvəl başlama tarixi, 30 gün qalanda 1-ci gün', async ({ page, consoleProblems }) => {
  await page.clock.setFixedTime(at('2026-12-21T10:00:00'))
  await page.goto('/en/road-to-ramadan')
  await settle(page)
  await expect(page.getByTestId('rpp-stage')).toHaveCount(0)
  await expect(page.getByTestId('rpp-stage-from')).toHaveText('The “30 days to Ramadan” stage begins on 9 Jan 2027.')
  await page.clock.setFixedTime(at('2027-01-09T10:00:00'))
  await page.reload()
  await settle(page)
  await expect(page.getByTestId('rpp-stage-day')).toHaveText('Day 1 of 30')
  expectCleanConsole(consoleProblems)
})

test('yol bildirişi: sönülüdür; açanda PATCH road, söndürəndə geri; icazə verilməyəndə açılmır', async ({ page }) => {
  await page.clock.setFixedTime(at('2027-01-20T10:00:00'))
  const patches = []
  await page.route('**/api/push/subscription', (route) => { patches.push(route.request().postDataJSON()); return route.fulfill({ json: { ok: true } }) })
  await page.addInitScript(() => {
    localStorage.setItem('muslim_cc_push_asr', '1')
    if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('muslim_cc_push_endpoint', 'https://fcm.googleapis.com/fcm/send/x') }
    window.__perm = localStorage.getItem('test_perm') || 'granted'
    Object.defineProperty(Notification, 'permission', { configurable: true, get: () => window.__perm })
    Notification.requestPermission = async () => window.__perm
    // Açılışdakı refreshPushToken bu testin mövzusu deyil — VAPID açarı 503 qaytarır
  })
  await page.goto('/en/road-to-ramadan')
  await settle(page)
  const btn = page.getByTestId('rpp-push-btn')
  const box = page.getByTestId('rpp-push')
  await expect(btn).toHaveText('Turn on')
  await btn.click()
  await expect(box.getByRole('status')).toHaveText('Notification turned on.')
  await expect(btn).toHaveText('Turn off')
  expect(patches.at(-1).prefs).toEqual({ road: true })
  expect(JSON.parse(await ls(page, 'muslim_cc_notif_prefs')).road).toBe(true)
  await btn.click()
  await expect(btn).toHaveText('Turn on')
  expect(patches.at(-1).prefs).toEqual({ road: false })

  // Abunəlik yoxdur və icazə verilmir → heç nə açılmır, əvvəlki seçim qayıdır
  await page.evaluate(() => { localStorage.removeItem('muslim_cc_push_endpoint'); localStorage.setItem('test_perm', 'denied') })
  await page.reload()
  await settle(page)
  await btn.click()
  await expect(box.getByRole('status')).toContainText('did not allow notifications')
  await expect(btn).toHaveText('Turn on')
  expect(JSON.parse(await ls(page, 'muslim_cc_notif_prefs'))).toMatchObject({ road: false })
})

for (const theme of ['light', 'dark']) {
  test(`a11y və 360px (${theme}): mərhələ və çap forması, ingiliscə + ərəbcə`, async ({ page }) => {
    test.setTimeout(90_000)
    const { default: AxeBuilder } = await import('@axe-core/playwright')
    await mockAladhan(page)
    await page.clock.install({ time: at('2027-01-20T10:00:00') })
    await page.setViewportSize({ width: 360, height: 760 })
    await page.addInitScript((th) => localStorage.setItem('muslim_cc_theme', th), theme)
    for (const base of ['/en', '/ar']) {
      for (const [path, sel] of [['road-to-ramadan', '.rpp-today'], ['ramadan', '.rp-sheet']]) {
        await page.goto(`${base}/${path}`)
        await settle(page)
        await expect(page.locator(sel)).toBeVisible()
        await page.locator(sel).scrollIntoViewIfNeeded()
        expect(await overflow(page), `${base}/${path}`).toBeLessThanOrEqual(1)
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).include(sel).analyze()
        expect(violations.filter((v) => ['critical', 'serious'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 140)}`), `${base}/${path}`).toEqual([])
      }
    }
  })
}
