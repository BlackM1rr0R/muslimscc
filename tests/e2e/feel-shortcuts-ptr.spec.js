// ═══════════════════════════════════════════════════════
// "Hiss" bəndləri:
//   • "?" — klaviatura qısayolları pəncərəsi (components/KeyboardShortcuts.jsx): adlı dialoq, fokus tələsi,
//     Esc, fokus geri qayıdır; yazı sahəsində açılmır; "g sonra p/h" naviqasiyası (utils/shortcuts.js)
//   • Əlçatanlıq paneli: "İnterfeys səsləri" susmaya görə sönülü, saxlanır; qısayollar düyməsi
//   • Quraşdırılmış PWA + toxunuş: "aşağı çək — yenilə" hilalı (components/PullToRefresh.jsx) —
//     tam yükləmə (/hadith), yumşaq yeniləmə (/prayer), üfüqi sürüşmədə başlamır, brauzer tabında yoxdur
// Yeni /api çağırışı yoxdur.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

const dialogOpen = (page) => page.getByRole('dialog', { name: 'Keyboard shortcuts' })

test.describe('klaviatura qısayolları', () => {
  test.skip(({ isMobile }) => isMobile, 'klaviatura — masaüstü')

  test('"?" pəncərəni açır: adlı, fokus içində, Tab tələsi, Esc bağlayır və fokusu qaytarır', async ({ page, consoleProblems }) => {
    await page.goto('/en')
    await settle(page)
    await page.locator('h1').first().click()
    await page.keyboard.press('?')
    const dlg = dialogOpen(page)
    await expect(dlg).toBeVisible()
    await expect(dlg).toHaveAttribute('aria-modal', 'true')
    await expect(dlg.getByRole('heading', { name: 'Everywhere' })).toBeVisible()
    await expect(dlg.getByText('Go to prayer times')).toBeVisible()
    await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[data-testid="kbd-shortcuts"]'))).toBe(true)
    for (let i = 0; i < 5; i++) await page.keyboard.press('Tab')
    expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid="kbd-shortcuts"]'))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dlg).toHaveCount(0)
    await page.waitForFunction(() => !history.state?.qmOverlay)
    // Səhifə köməkçisinə keçid
    await page.keyboard.press('?')
    await dlg.getByRole('button', { name: 'How does this page work?' }).click()
    await expect(page.locator('.vx-help')).toBeVisible()
    expectCleanConsole(consoleProblems)
  })

  test('yazı sahəsində "?" və "g p" işləmir; kənarda "g p" / "g h" bölməyə keçir', async ({ page, consoleProblems }) => {
    await page.goto('/en')
    await settle(page)
    await page.keyboard.press('Control+k')
    const input = page.getByRole('combobox').or(page.getByRole('searchbox')).first()
    await expect(input).toBeFocused()
    await page.keyboard.type('?gp')
    await expect(dialogOpen(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/en\/?$/)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !history.state?.qmOverlay)
    await page.locator('h1').first().click()
    await page.keyboard.press('g')
    await page.keyboard.press('p')
    await expect(page).toHaveURL(/\/en\/prayer$/)
    await settle(page)
    await page.locator('h1').first().click()
    await page.keyboard.press('g')
    await page.keyboard.press('h')
    await expect(page).toHaveURL(/\/en\/hadith$/)
    expectCleanConsole(consoleProblems)
  })

  test('ərəbcə: "؟" də açır, pəncərə RTL-dir', async ({ page }) => {
    await page.goto('/ar')
    await settle(page)
    await page.locator('h1').first().click()
    // Ərəb düzülüşündə Shift+/ — Playwright bu simvolu klaviaturadan göndərə bilmir
    await page.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '؟', bubbles: true, cancelable: true })))
    const dlg = page.getByTestId('kbd-shortcuts')
    await expect(dlg).toBeVisible()
    expect(await dlg.evaluate((el) => getComputedStyle(el).direction)).toBe('rtl')
    await expect(dlg.getByRole('heading', { name: 'اختصارات لوحة المفاتيح' })).toBeVisible()
  })
})

// Dok tənbəl yüklənir — hadisə dinləyici qoşulmamış gələ bilər; panel görünənə qədər təkrar
async function openA11y(page) {
  await expect(async () => {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('qm-dock-open', { detail: 'a11y' })))
    await expect(page.getByTestId('a11y-ui-sounds')).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20_000 })
}

test('Əlçatanlıq paneli: interfeys səsləri susmaya görə sönülü, saxlanır; qısayollar düyməsi', async ({ page, consoleProblems }, info) => {
  test.skip(info.project.name !== 'desktop', 'panel düyməsi masaüstündə')
  await page.goto('/en/hadith')
  await settle(page)
  await openA11y(page)
  const sw = page.getByTestId('a11y-ui-sounds')
  await expect(sw).toHaveAttribute('aria-checked', 'false')
  await sw.click()
  await expect(sw).toHaveAttribute('aria-checked', 'true')
  expect(await page.evaluate(() => localStorage.getItem('muslim_cc_ui_sounds'))).toBe('1')
  await page.getByTestId('a11y-shortcuts').click()
  await expect(dialogOpen(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !history.state?.qmOverlay)
  await page.reload()
  await settle(page)
  await openA11y(page)
  await expect(page.getByTestId('a11y-ui-sounds')).toHaveAttribute('aria-checked', 'true')
  expectCleanConsole(consoleProblems)
})

// ── Aşağı çək — yenilə ──
async function standalone(page) {
  await page.addInitScript(() => {
    const orig = window.matchMedia.bind(window)
    window.matchMedia = (q) => (q === '(display-mode: standalone)'
      ? { matches: true, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false }
      : orig(q))
    const n = (Number(sessionStorage.getItem('__ptrLoads')) || 0) + 1
    sessionStorage.setItem('__ptrLoads', String(n))
  })
}
// Bir CDP sessiyası — toxunuş vəziyyəti sessiyaya bağlıdır (touchEnd eyni sessiyadan)
const sessions = new WeakMap()
async function cdpOf(page) {
  if (!sessions.has(page)) sessions.set(page, await page.context().newCDPSession(page))
  return sessions.get(page)
}
async function pull(page, { dx = 0, dy = 260, end = true } = {}) {
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForFunction(() => window.scrollY === 0)
  const cdp = await cdpOf(page)
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  const x0 = 200, y0 = 260
  await touch('touchStart', x0, y0)
  for (let i = 1; i <= 16; i++) await touch('touchMove', x0 + dx * (i / 16), y0 + dy * (i / 16))
  if (end) await touch('touchEnd')
}
// Yenilənmə zamanı kontekst dağılır — o anda 0 (poll yenidən soruşur)
const loads = (page) => page.evaluate(() => Number(sessionStorage.getItem('__ptrLoads'))).catch(() => 0)

test.describe('aşağı çək — yenilə (PWA)', () => {
  test.skip(({ isMobile }) => !isMobile, 'toxunuş ekranı')

  test('brauzer tabında (standalone deyil) hilal yoxdur', async ({ page }) => {
    await page.goto('/en/hadith')
    await settle(page)
    await expect(page.locator('h1').first()).toBeVisible()
    await expect(page.getByTestId('ptr')).toHaveCount(0)
  })

  test('həddi keçib buraxanda səhifə yenilənir; qısa çəkmə və üfüqi sürüşmə yeniləmir', async ({ page, consoleProblems }) => {
    await standalone(page)
    await page.goto('/en/hadith')
    await settle(page)
    const ptr = page.getByTestId('ptr')
    await expect(ptr).toHaveCount(1)
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY)).toBe('none')
    // qısa çəkmə — yeniləmə yoxdur
    await pull(page, { dy: 60 })
    await page.waitForTimeout(400)
    expect(await loads(page)).toBe(1)
    // üfüqi — başlamır
    await pull(page, { dx: -200, dy: 40, end: false })
    await expect(ptr).not.toHaveClass(/is-drag/)
    await (await cdpOf(page)).send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.evaluate(() => window.scrollTo(0, 0))
    // uzun çəkmə — tam yükləmə (bu səhifənin yumşaq yeniləməsi yoxdur)
    await pull(page, { dy: 320, end: false })
    await expect(ptr).toHaveClass(/is-ready/)
    await (await cdpOf(page)).send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(() => loads(page), { timeout: 15_000 }).toBe(2)
    expectCleanConsole(consoleProblems)
  })

  test('/prayer: yumşaq yeniləmə — səhifə yenidən yüklənmir, ekran oxuyucusuna "Updated"', async ({ page, consoleProblems }) => {
    await standalone(page)
    await page.goto('/en/prayer')
    await settle(page)
    await expect(page.getByTestId('ptr')).toHaveCount(1)
    await pull(page, { dy: 320 })
    await expect(page.locator('[data-testid="ptr"] + [role="status"]')).toHaveText('Updated')
    expect(await loads(page)).toBe(1)
    expectCleanConsole(consoleProblems)
  })
})
