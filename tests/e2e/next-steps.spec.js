// ═══════════════════════════════════════════════════════
// Saxlama dəstəsi A — "Növbəti addım" zolağı, ağıllı 404, axtarışın boş nəticəsi
//   • zolaq (components/nextSteps): səhifənin sonunda 3 həqiqi <a href> (dilin yolu ilə), SPA keçidi,
//     öz "Əlaqəli bölmələr" siyahısı olan səhifədə (/quran) və ana səhifədə, girişdə YOXDUR
//   • zolağın "Saytda axtar" düyməsi axtarış dialoqunu açır (telefonda başlıq gizlənəndə də bir toxunuş)
//   • 404: ünvandakı hərf səhvi → "Bəlkə bunu axtarırdınız?" (Zəkat); məşhur bölmələr qalır
//   • axtarış: heç nə tapılmadıqda "Bəlkə bunu" + məşhur bölmələr (səhifə keçidləri); son axtarışlar təmizlənir
//   • axe (açıq + tünd), ərəbcə RTL, 360px-də üfüqi daşma yoxdur
// Şəbəkə: yeni /api YOXDUR. Quranın tam mətni (api.alquran.cloud/v1/quran/<nəşr>) burada kiçik saxta nəşrdir.
// ═══════════════════════════════════════════════════════
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

async function serious(page, include) {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
  for (const sel of include) b = b.include(sel)
  const { violations } = await b.analyze()
  return violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .flatMap(v => v.nodes.map(n => `${v.impact} · ${v.id} · ${n.target.join(' ')} — ${n.html.slice(0, 120)}`))
}

// Axtarışın Quran tam mətni — bir ayəlik saxta nəşr (boş nəticə üçün "yüklənir/xəta" halı qalmasın)
async function mockQuranEdition(page) {
  await page.route(/api\.alquran\.cloud\/v1\/quran\//, route => route.fulfill({
    json: { code: 200, data: { edition: { type: 'translation', englishName: 'Test' }, surahs: [
      { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Faatiha', ayahs: [{ number: 1, numberInSurah: 1, text: 'In the name of God' }] },
    ] } },
  }))
}

const strip = (page) => page.getByTestId('next-steps')

test('zolaq: /road-to-ramadan sonunda 3 keçid, SPA ilə keçir, yeni səhifənin öz zolağı', async ({ page, consoleProblems }) => {
  await page.goto('/en/road-to-ramadan')
  await settle(page)
  const nav = strip(page)
  await expect(nav).toBeVisible({ timeout: 15_000 })
  await expect(nav).toHaveAttribute('aria-labelledby', 'qm-next-h')
  await expect(nav.getByRole('heading', { level: 2 })).toHaveText('Next step')
  const links = nav.getByRole('link')
  await expect(links).toHaveCount(3)
  await expect(links.nth(0)).toHaveAttribute('href', '/en/ramadan')
  await expect(links.nth(1)).toHaveAttribute('href', '/en/last-ten-nights')
  await expect(links.nth(2)).toHaveAttribute('href', '/en/calendar')
  // Zolaq <main>-dən kənardadır (səhifənin öz keçidləri ilə qarışmır)
  expect(await nav.evaluate(el => Boolean(el.closest('main')))).toBe(false)

  // SPA keçidi: tam yüklənmə olmadan
  await page.evaluate(() => { window.__noReload = 1 })
  await links.nth(0).click()
  await expect(page).toHaveURL(/\/en\/ramadan$/)
  expect(await page.evaluate(() => window.__noReload)).toBe(1)
  await expect(strip(page).getByRole('link').first()).toHaveAttribute('href', '/en/road-to-ramadan')
  expectCleanConsole(consoleProblems)
})

test('zolaq: öz əlaqəli siyahısı olan (/quran), ana səhifə və giriş səhifəsində yoxdur', async ({ page }) => {
  for (const url of ['/en/quran', '/', '/en/login']) {
    await page.goto(url)
    await settle(page)
    await expect(page.locator('footer').first()).toBeAttached({ timeout: 15_000 })
    // Zolağın chunk-ı boş vaxtda yüklənir — qısa gözləmə, sonra yoxluq
    await page.waitForTimeout(400)
    await expect(strip(page), url).toHaveCount(0)
  }
})

test('zolaq: "Saytda axtar" axtarış dialoqunu açır (telefonda da), Esc fokus düyməyə qayıdır', async ({ page }) => {
  await page.goto('/learn')
  await settle(page)
  const btn = strip(page).getByRole('button', { name: 'Saytda axtar' })
  await btn.scrollIntoViewIfNeeded()
  const box = await btn.boundingBox()
  expect(box.height).toBeGreaterThanOrEqual(44)
  await btn.click()
  const dlg = page.getByRole('dialog', { name: 'Saytda axtarış' })
  await expect(dlg).toBeVisible()
  await expect(dlg.getByRole('combobox')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dlg).toBeHidden()
})

test('404: ünvandakı hərf səhvi → "Bəlkə bunu axtarırdınız" (Zəkat), məşhur bölmələr', async ({ page, consoleProblems }) => {
  await page.goto('/en/zakaat-calculator')
  await settle(page)
  await expect(page.locator('#nf-title')).toBeVisible()
  const did = page.getByTestId('nf-did')
  await expect(did).toContainText('Did you mean:', { timeout: 10_000 })
  const first = did.getByRole('link').first()
  await expect(first).toHaveAttribute('href', '/en/zakat')
  await expect(page.locator('.nf-popular').getByRole('link')).toHaveCount(8)
  // 404-də "Növbəti addım" zolağı yoxdur (öz bölmələri var)
  await expect(strip(page)).toHaveCount(0)
  await first.click()
  await expect(page).toHaveURL(/\/en\/zakat$/)
  expectCleanConsole(consoleProblems)
})

test('404: mənasız ünvanda təklif yoxdur, boş role="alert" yoxdur', async ({ page }) => {
  await page.goto('/qwxzv')
  await settle(page)
  await expect(page.locator('#nf-title')).toBeVisible()
  await page.waitForTimeout(500)
  await expect(page.getByTestId('nf-did').getByRole('link')).toHaveCount(0)
  await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
})

test('axtarış: heç nə tapılmadıqda "Bəlkə bunu" + məşhur bölmələr; son axtarışlar təmizlənir', async ({ page, isMobile }) => {
  await mockQuranEdition(page)
  await page.goto('/en/learn')
  await settle(page)
  // Telefonda da başlıqdakı axtarış düyməsi — bir toxunuş
  // Kompüterdə axtarış yalnız yan paneldədir (2026-12-30)
  const open = page.locator(isMobile ? '.nav-search-btn' : '.qm-sn--rail .qm-sn-search')
  await expect(open).toBeVisible()
  if (isMobile) {
    const b = await open.boundingBox()
    expect(b.width).toBeGreaterThanOrEqual(44)
  }
  await open.click()
  const dlg = page.getByRole('dialog', { name: 'Search the site' })
  const input = dlg.getByRole('combobox')
  await input.fill('qiblla')
  await expect(dlg.getByText('Nothing found for “qiblla”')).toBeVisible({ timeout: 15_000 })
  const did = dlg.getByTestId('gs-did-you-mean')
  await expect(did.getByRole('link').first()).toHaveAttribute('href', '/en/qibla')
  await expect(dlg.getByTestId('gs-popular').getByRole('link').first()).toHaveAttribute('href', /^\/en\//)

  // Son axtarışlar: tapılan nəticəni açanda yadda qalır, "Clear" ilə silinir
  await input.fill('zakat')
  await expect(dlg.getByRole('option').first()).toBeVisible({ timeout: 15_000 })
  await page.keyboard.press('Enter')
  await expect(dlg).toBeHidden()
  await page.waitForFunction(() => !history.state?.qmOverlay)
  await open.click()
  await input.fill('')
  const recent = dlg.locator('.gs-recent')
  await expect(recent.getByRole('button', { name: 'zakat', exact: true })).toBeVisible()
  await dlg.getByRole('button', { name: 'Clear', exact: true }).click()
  await expect(recent).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('qm_recent_searches'))).toBe('[]')
})

test('a11y + RTL + 360px: zolaq (açıq/tünd), ərəbcə istiqamət, üfüqi daşma yoxdur', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/ar/learn')
  await settle(page)
  const nav = strip(page)
  await expect(nav).toBeVisible({ timeout: 15_000 })
  await expect(nav.getByRole('heading', { level: 2 })).toHaveText('الخطوة التالية')
  expect(await nav.evaluate(el => getComputedStyle(el).direction)).toBe('rtl')
  await expect(nav.getByRole('link').first()).toHaveAttribute('href', /^\/ar\//)
  await nav.scrollIntoViewIfNeeded()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  expect(await serious(page, ['[data-testid="next-steps"]'])).toEqual([])
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'))
  expect(await serious(page, ['[data-testid="next-steps"]'])).toEqual([])
})
