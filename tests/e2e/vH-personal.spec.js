// ═══════════════════════════════════════════════════════
// vH: şəxsi ana səhifə, vird, kitabxana, öyrənmə yolu, uşaq rejimi
//   • ana səhifə: bölmənin yeri dəyişir / gizlədilir (ox düymələri) → yenidən yükləmədən sonra qalır
//   • vird: sadə virdlə başla → işarə → irəliləyiş (yenidən yükləmədə qalır), ana səhifə kartı
//   • kitabxana: "Oxuyuram" + səhifə → ana səhifənin "Davam et" siyahısında
//   • öyrənmə yolu: "Məqsədim et" → növbəti addım ilk oxunmamış dərsə aparır
//   • uşaq rejimi: PIN → /aichat bağlıdır (→ /kids), səhv PIN, doğru PIN ilə çıxış
//   • /en-də azərbaycanca yazı yoxdur; axe (açıq + tünd, ərəbcə RTL)
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

async function reach(page, testId) {
  const el = page.getByTestId(testId).first()
  for (let i = 0; i < 90 && !(await el.count()); i++) {
    await page.evaluate(() => window.scrollBy(0, 700))
    await page.waitForTimeout(120)
  }
  await el.scrollIntoViewIfNeeded()
  return el
}
const seedOnce = (page, data, tag = 'vh-seeded') => page.addInitScript(({ d, tag }) => {
  if (sessionStorage.getItem(tag)) return
  sessionStorage.setItem(tag, '1')
  for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v)
}, { d: data, tag })
const order = (page) => page.locator('[data-home-section]').evaluateAll((els) => els.map((e) => e.getAttribute('data-home-section')))

test('ana səhifə: bölmələrin sırası və görünməsi yadda qalır', async ({ page, consoleProblems }) => {
  await page.goto('/')
  await settle(page)
  expect((await order(page)).slice(0, 3)).toEqual(['tawheed', 'now', 'today'])
  await page.getByTestId('home-customize').click()
  const dlg = page.getByTestId('home-layout-editor')
  await expect(dlg).toBeVisible()
  // "Nə axtarırsınız?" ən yuxarıya — klaviatura alternativi (↑ düyməsi), fokus düymədə qalır
  const up = dlg.getByTestId('hl-up-quick')
  for (let i = 0; i < 5; i++) await up.click()
  await expect(dlg.getByTestId('hl-live')).toContainText('1 / 12')  // round 44: +«Günün Quran sözü» bölməsi
  await expect(up).toBeDisabled()
  await expect(dlg.getByTestId('hl-down-quick')).toBeFocused()
  // "İndi sizin üçün" bölməsini və "Bu gün" panelindəki tarixi gizlət
  // (2026-12-11: hekayələr və hədis/ayə kartları «Günün oxusu» blokuna köçdü)
  await dlg.getByTestId('hl-show-now').uncheck()
  await dlg.getByTestId('hl-show-date').uncheck()
  await dlg.getByTestId('hl-done').click()
  await expect(dlg).toBeHidden()
  const o1 = await order(page)
  expect(o1[0]).toBe('quick')
  expect(o1).not.toContain('now')
  await page.reload()
  await settle(page)
  const o2 = await order(page)
  expect(o2[0]).toBe('quick')
  expect(o2).not.toContain('now')
  await expect(page.locator('.hp-td-cont')).toBeVisible()
  await expect(page.locator('.hp-td-date')).toHaveCount(0)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('home_layout_v1')))
  expect(saved.s.o[0]).toBe('quick')
  expect(saved.s.h).toEqual(['now'])
  // Susmaya görə qaytar → açar silinir
  await page.getByTestId('home-customize').click()
  await page.getByTestId('hl-reset').click()
  await page.getByTestId('hl-done').click()
  expect((await order(page))[0]).toBe('tawheed')
  expect(await page.evaluate(() => localStorage.getItem('home_layout_v1'))).toBeNull()
  expectCleanConsole(consoleProblems)
})

test('vird: sadə virdlə başla → işarə → irəliləyiş; ana səhifə kartı', async ({ page, consoleProblems }) => {
  await page.goto('/dailytracker#wird')
  await settle(page)
  const panel = await reach(page, 'wird-panel')
  await panel.getByTestId('wird-starter').click()
  const today = panel.getByTestId('wird-today')
  await expect(today).toHaveAttribute('data-total', '4')
  await expect(today).toHaveAttribute('data-done', '0')
  // siyahı vaxta görə: səhər azkarı (sübh) birinci, Mülk (yatmazdan əvvəl) sonuncu
  const ids = await today.getByTestId('wird-item').evaluateAll((els) => els.map((e) => e.dataset.id))
  expect(ids[0]).toMatch(/^(morning|quran)-fajr$/)
  expect(ids.at(-1)).toBe('mulk-sleep')
  await today.getByTestId('wird-item').filter({ hasText: 'Mülk' }).getByRole('checkbox').check()
  await expect(today).toHaveAttribute('data-done', '1')
  await expect(today.getByTestId('wird-progress')).toHaveText('1 / 4 tamamlandı')
  // qurucudan element əlavə et: salavat 33 dəfə
  await panel.getByTestId('wird-type').selectOption('salawat')
  await panel.getByTestId('wird-count').fill('33')
  await panel.getByTestId('wird-add').click()
  await expect(today).toHaveAttribute('data-total', '5')
  await expect(today).toContainText('Salavat — 33 dəfə')
  await page.reload()
  await settle(page)
  await expect((await reach(page, 'wird-today'))).toHaveAttribute('data-done', '1')
  // Ana səhifədə kart
  await page.goto('/')
  await settle(page)
  const hw = await reach(page, 'home-wird')
  await expect(hw.getByTestId('wird-today')).toHaveAttribute('data-total', '5')
  expectCleanConsole(consoleProblems)
})

test('kitabxana: "Oxuyuram" + səhifə → "Davam et" siyahısında', async ({ page, consoleProblems }) => {
  await page.goto('/books')
  await settle(page)
  const card = page.locator('.bp-card').first()
  await card.scrollIntoViewIfNeeded()
  const title = (await card.locator('.bp-title').textContent()).trim()
  await card.click()
  const shelf = page.getByTestId('book-shelf')
  await expect(shelf).toBeVisible()
  await shelf.getByTestId('shelf-reading').click()
  await expect(shelf.getByTestId('shelf-reading')).toHaveAttribute('aria-pressed', 'true')
  await shelf.getByTestId('shelf-page').fill('12')
  await shelf.getByTestId('shelf-note').fill('Fəsil 3-dən davam')
  await shelf.getByTestId('shelf-save').click()
  await expect(shelf).toContainText('Saxlanıldı')
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('shelf-chip-reading')).toContainText('1')
  // rəf filtri
  await page.getByTestId('shelf-chip-reading').click()
  await expect(page.locator('.bp-card')).toHaveCount(1)
  // Ana səhifə → "Bu gün" panelinin "Davam et" kartı
  await page.goto('/')
  await settle(page)
  const item = page.locator('[data-kind="book"]').first()
  await item.scrollIntoViewIfNeeded()
  await expect(item).toContainText(title)
  await expect(item).toContainText('Səhifə 12')
  await item.click()
  await expect(page).toHaveURL(/\/books\?book=/)
  await expect(page.getByTestId('book-shelf').getByTestId('shelf-page')).toHaveValue('12')
  await expect(page.getByTestId('book-shelf').getByTestId('shelf-note')).toHaveValue('Fəsil 3-dən davam')
  expectCleanConsole(consoleProblems)
})

test('öyrənmə yolu: "Məqsədim et" → növbəti addım, həftəlik xülasə', async ({ page, consoleProblems }) => {
  await seedOnce(page, { learn_progress_v1: JSON.stringify({ read: ['intro-to-islam', 'new-muslim'], last: 'new-muslim' }) })
  await page.goto('/learn')
  await settle(page)
  const lp = page.getByTestId('learning-paths')
  await lp.scrollIntoViewIfNeeded()
  await lp.getByTestId('path-goal').click()
  await expect(lp.getByTestId('path-goal')).toHaveAttribute('aria-pressed', 'true')
  const goal = lp.getByTestId('learn-goal')
  await expect(goal).toHaveAttribute('data-goal', 'new')
  await expect(goal.getByTestId('goal-next')).toHaveAttribute('href', /usul-ath-thalatha/)
  await expect(goal.getByTestId('goal-week')).toHaveAttribute('data-week', '0')
  // dərsi oxu → həftəlik xülasəyə düşür, növbəti addım irəliləyir
  await goal.getByTestId('goal-next').click()
  await expect(page).toHaveURL(/usul-ath-thalatha/)
  await page.getByRole('button', { name: 'Oxudum' }).first().click()
  await page.goto('/learn')
  await settle(page)
  const g2 = page.getByTestId('learn-goal')
  await g2.scrollIntoViewIfNeeded()
  await expect(g2.getByTestId('goal-week')).toHaveAttribute('data-week', '1')
  await expect(g2.getByTestId('goal-next')).toHaveAttribute('href', /ghusl/)
  expectCleanConsole(consoleProblems)
})

test('uşaq rejimi: /aichat bağlıdır, səhv PIN, PIN ilə çıxış', async ({ page, consoleProblems }) => {
  test.setTimeout(60_000)
  await page.goto('/kids?section=parents')
  await settle(page)
  const setup = await reach(page, 'kid-setup')
  await setup.getByTestId('kid-pin1').fill('2468')
  await setup.getByTestId('kid-pin2').fill('2469')
  await setup.getByTestId('kid-pin-save').click()
  await expect(setup).toContainText('PIN-lər eyni deyil')
  await setup.getByTestId('kid-pin2').fill('2468')
  await setup.getByTestId('kid-pin-save').click()
  await setup.getByTestId('kid-enable').click()
  await expect(page.getByTestId('kid-shell')).toBeVisible()
  const lock = await page.evaluate(() => localStorage.getItem('mcc_kidlock'))
  expect(lock).not.toContain('2468')
  // AI söhbəti və hesab → /kids
  await page.goto('/aichat')
  await expect(page).toHaveURL(/\/kids$/)
  await expect(page.getByTestId('kid-shell')).toBeVisible()
  await expect(page.locator('.qm-shell')).toHaveCount(0)
  await page.goto('/account')
  await expect(page).toHaveURL(/\/kids$/)
  // Quran açıqdır
  await page.goto('/quran')
  await expect(page).toHaveURL(/\/quran$/)
  // Çıxış: səhv PIN, sonra doğru
  await page.getByTestId('kid-exit').click()
  const dlg = page.getByTestId('kid-pin-dialog')
  await dlg.getByTestId('kid-pin-input').fill('1111')
  await dlg.getByTestId('kid-pin-submit').click()
  await expect(dlg.getByTestId('kid-pin-error')).toContainText('PIN səhvdir')
  await dlg.getByTestId('kid-pin-input').fill('2468')
  await dlg.getByTestId('kid-pin-submit').click()
  await expect(page.getByTestId('kid-shell')).toHaveCount(0)
  await page.goto('/aichat')
  await expect(page).toHaveURL(/\/aichat$/)
  expectCleanConsole(consoleProblems)
})

test('uşaq rejimi: 3 səhv PIN-dən sonra gözləmə', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/kids?section=parents')
  await settle(page)
  const setup = await reach(page, 'kid-setup')
  await setup.getByTestId('kid-pin1').fill('9753')
  await setup.getByTestId('kid-pin2').fill('9753')
  await setup.getByTestId('kid-pin-save').click()
  await setup.getByTestId('kid-enable').click()
  await page.getByTestId('kid-exit').click()
  const dlg = page.getByTestId('kid-pin-dialog')
  for (const p of ['0000', '1111', '2222']) {
    // PBKDF2 yoxlaması yük altında yavaşdır — əvvəlki cəhd bitməmiş yeni PIN yazılmasın
    await expect(dlg.getByTestId('kid-pin-input')).toBeEnabled({ timeout: 15_000 })
    await dlg.getByTestId('kid-pin-input').fill(p)
    await dlg.getByTestId('kid-pin-submit').click()
    // Yoxlama bitəndə sahə təmizlənir (setPin('')). Əvvəlki cəhdin xəta mətni ekranda qaldığından yalnız mətnə
    // baxmaq kifayət deyil: yoxlama gedərkən yeni PIN yazılsa, nəticə onu silir və düymə bağlı qalır
    await expect(dlg.getByTestId('kid-pin-input')).toHaveValue('', { timeout: 15_000 })
    await expect(dlg.getByTestId('kid-pin-error')).toContainText(/PIN səhvdir|gözləyin/)
  }
  await expect(dlg.getByTestId('kid-pin-error')).toContainText('saniyə gözləyin', { timeout: 15_000 })
  await expect(dlg.getByTestId('kid-pin-input')).toBeDisabled({ timeout: 15_000 })
  await expect(page.getByTestId('kid-shell')).toBeVisible()
})

test('/en: yeni bölmələrdə azərbaycanca yazı yoxdur', async ({ page, consoleProblems }) => {
  test.setTimeout(90_000)
  const AZ = /[əƏ]|Vird|virdim|Rəf|Uşaq|Oxuyuram|Məqsəd|fərdiləşdir/
  await seedOnce(page, {
    wird_v1: JSON.stringify({ v: 1, items: [{ t: 'morning' }, { t: 'quran', n: 2, at: 'fajr' }, { t: 'mulk' }, { t: 'salawat', n: 10 }], log: {} }),
    learn_goal_v1: JSON.stringify({ v: 1, g: 'aqidah', gt: 1, since: '2026-11-01', log: {} }),
  })
  await page.goto('/en/')
  await settle(page)
  await page.getByTestId('home-customize').click()
  const dlg = page.getByTestId('home-layout-editor')
  await expect(dlg).toContainText('Customize your home page')
  await expect(dlg).not.toContainText(AZ)
  await page.getByTestId('hl-done').click()
  await page.goto('/en/dailytracker')
  await settle(page)
  const w = await reach(page, 'wird-panel')
  await expect(w).toContainText('My wird')
  await expect(w).toContainText('Hisn al-Muslim, chapter 29')
  await expect(w).not.toContainText(AZ)
  await page.goto('/en/books')
  await settle(page)
  await page.locator('.bp-card').first().click()
  const sh = page.getByTestId('book-shelf')
  await sh.getByTestId('shelf-reading').click()
  await expect(sh).toContainText('Page I’m on')
  await expect(sh).not.toContainText(AZ)
  await page.goto('/en/learn')
  await settle(page)
  const g = page.getByTestId('learn-goal')
  await g.scrollIntoViewIfNeeded()
  await expect(g).toContainText('My goal')
  await expect(g).not.toContainText(AZ)
  await page.goto('/en/kids?section=parents')
  await settle(page)
  const ks = await reach(page, 'kid-setup')
  await expect(ks).toContainText('Kid mode')
  await expect(ks).not.toContainText(AZ)
  expectCleanConsole(consoleProblems)
})

// ── Əlçatanlıq (ciddi/kritik pozuntu olmamalıdır) ──
async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .flatMap((v) => v.nodes.map((n) => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

for (const theme of ['light', 'dark']) {
  test(`a11y (${theme}): redaktor, vird, rəf, məqsəd, uşaq rejimi; ərəbcə (RTL)`, async ({ page }) => {
    test.setTimeout(150_000)
    await page.addInitScript(({ theme }) => {
      localStorage.setItem('muslim_cc_theme', theme)
      if (sessionStorage.getItem('vh-a11y')) return
      sessionStorage.setItem('vh-a11y', '1')
      localStorage.setItem('wird_v1', JSON.stringify({ v: 1, items: [{ t: 'morning' }, { t: 'quran', n: 2, at: 'dhuhr' }, { t: 'mulk' }], log: {} }))
      localStorage.setItem('learn_goal_v1', JSON.stringify({ v: 1, g: 'prayer', gt: 1, since: '2026-11-01', log: {} }))
    }, { theme })
    for (const base of ['', '/ar']) {
      await page.goto(`${base}/`)
      await settle(page)
      await page.getByTestId('home-customize').click()
      await expect(page.getByTestId('home-layout-editor')).toBeVisible()
      expect(await serious(page, ['[data-testid="home-layout-editor"]'])).toEqual([])
      await page.getByTestId('hl-done').click()
      await page.goto(`${base}/dailytracker`)
      await settle(page)
      await reach(page, 'wird-today')
      expect(await serious(page, ['[data-testid="wird-panel"]'])).toEqual([])
      await page.goto(`${base}/books`)
      await settle(page)
      await page.locator('.bp-card').first().click()
      await page.getByTestId('book-shelf').getByTestId('shelf-reading').click()
      expect(await serious(page, ['[data-testid="book-shelf"]', '[data-testid="shelf-filter"]'])).toEqual([])
      await page.keyboard.press('Escape')
      await page.goto(`${base}/learn`)
      await settle(page)
      await page.getByTestId('learn-goal').scrollIntoViewIfNeeded()
      expect(await serious(page, ['[data-testid="learn-goal"]'])).toEqual([])
      await page.goto(`${base}/kids?section=parents`)
      await settle(page)
      await reach(page, 'kid-setup')
      expect(await serious(page, ['[data-testid="kid-setup"]'])).toEqual([])
    }
    // uşaq rejiminin qabığı + PIN dialoqu (ərəbcə səhifədə)
    const setup = page.getByTestId('kid-setup')
    await setup.getByTestId('kid-pin1').fill('1357')
    await setup.getByTestId('kid-pin2').fill('1357')
    await setup.getByTestId('kid-pin-save').click()
    await setup.getByTestId('kid-enable').click()
    await expect(page.getByTestId('kid-shell')).toBeVisible()
    expect(await serious(page, ['[data-testid="kid-shell"]'])).toEqual([])
    await page.getByTestId('kid-exit').click()
    await expect(page.getByTestId('kid-pin-dialog')).toBeVisible()
    expect(await serious(page, ['[data-testid="kid-pin-dialog"]'])).toEqual([])
  })
}
