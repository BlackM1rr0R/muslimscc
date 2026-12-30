// ═══════════════════════════════════════════════════════
// Naviqasiya: yan panel (kompüter), burger menyu (telefon), axtarış,
// dil dəyişmə, tema, yönləndirmələr və 404.
// ═══════════════════════════════════════════════════════
import { test, expect, expectCleanConsole, settle, useFullMenu } from './fixtures.js'

test.describe('kompüter', () => {
  test.skip(({ isMobile }) => isMobile, 'yalnız geniş ekran')

  test('sadə menyu: əsas bölmələr öndə, qalanı «Kəşf et»də; tam menyu seçilir və yadda qalır', async ({ page, consoleProblems }) => {
    await page.goto('/')
    await settle(page)
    const rail = page.getByRole('navigation', { name: 'Bölmələr', exact: true })
    for (const n of ['Quran', 'Hədis', 'Namaz vaxtları']) await expect(rail.getByRole('link', { name: n, exact: true })).toBeVisible()
    const disc = rail.getByTestId('sn-discover').getByRole('button', { name: 'Kəşf et' }).first()
    await expect(disc).toHaveAttribute('aria-expanded', 'false')
    // Yığılı bölmələrin linkləri HTML-də qalır (əlçatan ünvan, daxili keçidlər), amma görünmür və Tab sırasında deyil
    const hist = rail.locator('.qm-sn-disc a[href="/quran-history"]')
    await expect(hist).toHaveCount(1)
    await expect(hist).toBeHidden()
    await disc.click()
    await expect(disc).toHaveAttribute('aria-expanded', 'true')
    const grp = rail.getByTestId('sn-discover').getByRole('button', { name: 'Quran', exact: true })
    await expect(grp).toHaveAttribute('aria-expanded', 'false')
    await grp.click()
    await expect(hist).toBeVisible()
    await hist.click()
    await expect(page).toHaveURL(/\/quran-history$/)
    // Cari səhifənin qrupu yeni yükləmədə də açıqdır
    await page.reload()
    await settle(page)
    await expect(rail.locator('.qm-sn-disc a[href="/quran-history"]')).toBeVisible()

    await rail.getByTestId('sn-mode').click()
    await expect(rail.getByTestId('sn-live')).toHaveText('Tam menyu göstərilir')
    await expect(rail.getByTestId('sn-discover')).toHaveCount(0)
    await page.reload()
    await settle(page)
    await expect(rail.getByTestId('sn-discover')).toHaveCount(0)
    await rail.getByTestId('sn-mode').click()
    await expect(rail.getByTestId('sn-discover')).toHaveCount(1)
    expectCleanConsole(consoleProblems)
  })

  test('tam menyu: yan paneldə bütün bölmələr açıqdır və keçid işləyir', async ({ page, consoleProblems }) => {
    await page.addInitScript(() => localStorage.setItem('qm_sidenav_mode_v1', 'full'))
    await page.goto('/')
    await settle(page)
    const rail = page.getByRole('navigation', { name: 'Bölmələr', exact: true })
    await expect(rail).toBeVisible()
    const groups = rail.locator('button[aria-expanded]')
    expect(await groups.count()).toBeGreaterThan(3)
    for (const g of await groups.all()) await expect(g).toHaveAttribute('aria-expanded', 'true')

    await rail.getByRole('link', { name: 'Quran', exact: true }).click()
    await expect(page).toHaveURL(/\/quran$/)
    await expect(page.locator('h1').first()).toBeVisible()
    expectCleanConsole(consoleProblems)
  })

  test('Ctrl+K axtarışı açır, Esc bağlayır', async ({ page, consoleProblems }) => {
    await page.goto('/')
    await settle(page)
    await page.keyboard.press('Control+k')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await page.keyboard.type('səbr')
    await expect(dialog.getByRole('option').or(dialog.getByRole('link')).first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    expectCleanConsole(consoleProblems)
  })
})

test.describe('telefon', () => {
  test.skip(({ isMobile }) => !isMobile, 'yalnız telefon')

  test('burger menyu açılır, bağlanır, keçid edir', async ({ page, consoleProblems }) => {
    await page.goto('/')
    await settle(page)
    const burger = page.getByRole('button', { name: 'Menyu', exact: true })
    await burger.click()
    const drawer = page.getByRole('dialog')
    await expect(drawer).toBeVisible()
    await expect(burger).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()

    await burger.click()
    await drawer.getByRole('link', { name: 'Hədis', exact: true }).click()
    await expect(page).toHaveURL(/\/hadith$/)
    await expect(drawer).toBeHidden()
    expectCleanConsole(consoleProblems)
  })
})

// Telefonda dil və tema düymələri başlıqda yox, ☰ menyunun içindədir
async function openSettings(page, isMobile) {
  if (!isMobile) return page
  await page.getByRole('button', { name: 'Menyu', exact: true }).click()
  const drawer = page.getByRole('dialog')
  await expect(drawer).toBeVisible()
  return drawer
}

test('dil dəyişəndə eyni səhifə başqa dildə açılır', async ({ page, isMobile, consoleProblems }) => {
  await page.goto('/quran')
  await settle(page)
  const scope = await openSettings(page, isMobile)
  if (!isMobile) await page.getByRole('button', { name: /Dili dəyiş/ }).first().click()
  // Menyuda dillər bir "AZ ▾" düyməsinin arxasındadır
  else await scope.getByRole('button', { name: 'AZ — Dil', exact: true }).click()
  await scope.getByRole('option', { name: /English/ })
    .or(scope.getByRole('menuitem', { name: /English/ }))
    .or(scope.getByRole('button', { name: /English/ })).first().click()
  await expect(page).toHaveURL(/\/en\/quran$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  expectCleanConsole(consoleProblems)
})

test('tema düyməsi qaranlıq rejimi açıb-bağlayır', async ({ page, isMobile }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await settle(page)
  const html = page.locator('html')
  await expect(html).not.toHaveAttribute('data-theme', 'dark')
  const scope = await openSettings(page, isMobile)
  await scope.getByRole('button', { name: 'Qaranlıq rejim' }).first().click()
  await expect(html).toHaveAttribute('data-theme', 'dark')
})

test('köhnə /mosque ünvanı Haqqımızda-ya yönləndirilir', async ({ page }) => {
  await page.goto('/ru/mosque')
  await expect(page).toHaveURL(/\/ru\/about$/)
})

test('naməlum ünvan "tapılmadı" səhifəsini noindex ilə göstərir', async ({ page, consoleProblems }) => {
  await page.goto('/bu-sehife-yoxdur')
  await settle(page)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('h1').first()).toBeVisible()
  expectCleanConsole(consoleProblems)
})

// ═══ Menyunun şəxsi hissəsi: «Mənim bölmələrim», «Son açdıqlarım», «Arxiv», süzgəc ═══
test.describe('menyu — şəxsi hissə (kompüter)', () => {
  test.skip(({ isMobile }) => isMobile, 'yalnız geniş ekran')
  const railOf = (page) => page.getByRole('navigation', { name: 'Bölmələr', exact: true })
  // Əməliyyat düymələri yalnız aktiv (siçanın üstündə olduğu) sətirdə render olunur — əvvəl sətrin üstünə gəl
  const rowBtn = async (scope, link, button) => {
    await scope.getByRole('link', { name: link, exact: true }).hover()
    return scope.getByRole('button', { name: button, exact: true })
  }

  test('son açılanlar; bərkit, sırala, götür — yenidən yükləmədə qalır', async ({ page, consoleProblems }) => {
    await page.goto('/hadith')
    await settle(page)
    await page.goto('/duas')
    await settle(page)
    const rail = railOf(page)
    // Son açılan: Hədis (cari səhifə — Dualar — siyahıda yoxdur)
    const rec = rail.getByTestId('sn-rec')
    await expect(rec.getByRole('link')).toHaveText(['Hədis'])

    const main = rail.getByRole('list', { name: 'Əsas', exact: true })
    // Yüngül panel: heç bir sətrin üstündə deyilik — düymə yoxdur
    await page.mouse.move(900, 600)
    await expect(rail.locator('.qm-sn-item-act')).toHaveCount(0)
    await (await rowBtn(main, 'Quran', 'Bərkit: Quran')).click()
    // Düymələr yalnız aktiv sətirlərdədir: siçanın altındakı (yuxarıda blok yarananda sətirlər sürüşür)
    // və fokusdakı (basılan düymə) — ən çox 2 sətir, 128 sətir yalnız linkdir
    await expect(rail.locator('li:has(> .qm-sn-acts)')).not.toHaveCount(0)
    expect(await rail.locator('li:has(> .qm-sn-acts)').count()).toBeLessThanOrEqual(2)
    await (await rowBtn(main, 'Hədis', 'Bərkit: Hədis')).click()
    const pins = rail.getByTestId('sn-pin')
    await expect(pins.getByRole('link')).toHaveText(['Quran', 'Hədis'])
    await expect(await rowBtn(main, 'Quran', 'Bərkit: Quran')).toHaveAttribute('aria-pressed', 'true')
    // Bərkidilən bölmə «Son açdıqlarım»da təkrarlanmır
    await expect(rec).toHaveCount(0)

    await (await rowBtn(pins, 'Quran', 'Aşağı apar: Quran')).click()
    await expect(pins.getByRole('link')).toHaveText(['Hədis', 'Quran'])
    await expect(rail.getByTestId('sn-live')).toHaveText('Quran yerini dəyişdi')
    // Elan aria-live ilə; menyu səhifəyə role="status" əlavə etmir (səhifənin öz bildirişləri ilə qarışırdı)
    await expect(rail.getByTestId('sn-live')).toHaveAttribute('aria-live', 'polite')
    await expect(rail.getByRole('status')).toHaveCount(0)
    // Fokus köçən sətrin düyməsində qalır (sonda — "Aşağı" söndü, "Yuxarı"-ya keçir)
    await expect(pins.getByRole('button', { name: 'Yuxarı apar: Quran', exact: true })).toBeFocused()

    await page.reload()
    await settle(page)
    await expect(railOf(page).getByTestId('sn-pin').getByRole('link')).toHaveText(['Hədis', 'Quran'])

    await (await rowBtn(railOf(page).getByTestId('sn-pin'), 'Hədis', 'Bərkit: Hədis')).click()
    await expect(railOf(page).getByTestId('sn-pin').getByRole('link')).toHaveText(['Quran'])
    expectCleanConsole(consoleProblems)
  })

  test('arxiv: qrupdan çıxır, «Arxiv»dən qaytarılır; cari səhifə arxivdə əlçatan qalır', async ({ page, consoleProblems }) => {
    await useFullMenu(page)
    await page.goto('/quran-history')
    await settle(page)
    const rail = railOf(page)
    const name = 'Quran necə toplandı'
    await (await rowBtn(rail.getByRole('list', { name: 'Quran', exact: true }), name, `Arxivə at: ${name}`)).click()
    await expect(rail.getByTestId('sn-live')).toHaveText(`${name} arxivə atıldı`)
    const archiveBtn = rail.getByRole('button', { name: 'Arxiv', exact: true })
    // Cari səhifə arxivə atıldı — «Arxiv» açılır, sətir cari səhifə kimi görünür
    await expect(archiveBtn).toHaveAttribute('aria-expanded', 'true')
    const archiveList = rail.getByRole('list', { name: 'Arxiv', exact: true })
    await expect(archiveList.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(rail.getByRole('list', { name: 'Quran', exact: true }).getByRole('link', { name, exact: true })).toHaveCount(0)

    // Başqa səhifədə «Arxiv» yığılıdır, süzgəc arxivdəkini də tapır
    await page.goto('/duas')
    await settle(page)
    await expect(railOf(page).getByRole('button', { name: 'Arxiv', exact: true })).toHaveAttribute('aria-expanded', 'false')
    const filter = railOf(page).getByRole('searchbox', { name: 'Bölmələri süz' })
    await filter.fill('necə toplandi')
    const found = railOf(page).getByTestId('sn-results').getByRole('link', { name, exact: true })
    await expect(found).toBeVisible()
    await expect(found).toHaveAccessibleDescription('Arxivdə')
    await (await rowBtn(railOf(page).getByTestId('sn-results'), name, `Arxivdən qaytar: ${name}`)).click()
    await filter.press('Escape')
    await expect(filter).toHaveValue('')
    await expect(railOf(page).getByRole('button', { name: 'Arxiv', exact: true })).toHaveCount(0)
    // Qrupuna qayıtdı
    await expect(railOf(page).locator('a.qm-sn-item[href="/quran-history"]').first()).toBeAttached()
    expectCleanConsole(consoleProblems)
  })

  test('klaviatura: Shift+F10 sətrin əməliyyatlarını açır, Esc bağlayır (düymələr Tab sırasına yalnız açıqda düşür)', async ({ page, consoleProblems }) => {
    await page.goto('/duas')
    await settle(page)
    const rail = railOf(page)
    const main = rail.getByRole('list', { name: 'Əsas', exact: true })
    const link = main.getByRole('link', { name: 'Quran', exact: true })
    await link.focus()
    // Fokusdakı sətrin düymələri DOM-dadır (ekran oxuyucusu üçün), amma Tab sırasında deyil
    const pin = main.getByRole('button', { name: 'Bərkit: Quran', exact: true })
    await expect(pin).toHaveAttribute('tabindex', '-1')
    await page.keyboard.press('Shift+F10')
    await expect(pin).toBeFocused()
    await expect(pin).not.toHaveAttribute('tabindex', '-1')
    await page.keyboard.press('Tab')
    await expect(main.getByRole('button', { name: 'Arxivə at: Quran', exact: true })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(link).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(main.getByRole('link', { name: 'Hədis', exact: true })).toBeFocused()
    // Əvvəlki sətrin düymələri artıq render olunmur
    await expect(pin).toHaveCount(0)
    expectCleanConsole(consoleProblems)
  })

  test('süzgəc: diakritiksiz, 5 dilin adları, ↓/↑ ilə gəzinti, Enter açır, Esc təmizləyir', async ({ page, consoleProblems }) => {
    await useFullMenu(page)
    await page.goto('/')
    await settle(page)
    const rail = railOf(page)
    const filter = rail.getByRole('searchbox', { name: 'Bölmələri süz' })
    await filter.fill('hedis')
    const results = rail.getByTestId('sn-results')
    await expect(results.getByRole('link', { name: 'Hədis', exact: true })).toBeVisible()
    await expect(rail.getByTestId('sn-live')).toHaveText(/bölmə tapıldı$/)
    await expect(rail.getByRole('button', { name: 'Əsas', exact: true })).toHaveCount(0)
    await filter.press('ArrowDown')
    await expect(results.getByRole('link').first()).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(filter).toBeFocused()
    await filter.fill('zzzqqq')
    await expect(results).toContainText('Belə bölmə tapılmadı')
    await filter.press('Escape')
    await expect(filter).toHaveValue('')
    await expect(rail.getByRole('button', { name: 'Əsas', exact: true })).toBeVisible()
    // ingiliscə ad azərbaycanca interfeysdə də tapılır; Enter birinci nəticəni açır
    await filter.fill('prayer times')
    await filter.press('Enter')
    await expect(page).toHaveURL(/\/prayer$/)
    await expect(filter).toHaveValue('')
    expectCleanConsole(consoleProblems)
  })
})

test.describe('menyu — şəxsi hissə (telefon)', () => {
  test.skip(({ isMobile }) => !isMobile, 'yalnız telefon')

  test('"⋯" və uzun basma əməliyyatları açır; süzgəcdə Esc əvvəl təmizləyir, sonra bağlayır', async ({ page, consoleProblems }) => {
    await page.goto('/')
    await settle(page)
    const burger = page.getByRole('button', { name: 'Menyu', exact: true })
    await burger.click()
    const drawer = page.getByRole('dialog')
    await expect(drawer).toBeVisible()
    const main = drawer.getByRole('list', { name: 'Əsas', exact: true })
    // Toxunma ekranında əməliyyatlar gizlidir, "⋯" görünür
    await expect(main.getByRole('button', { name: 'Bərkit: Quran', exact: true })).toBeHidden()
    const more = main.getByRole('button', { name: 'Əməliyyatlar: Quran', exact: true })
    await more.click()
    await expect(more).toHaveAttribute('aria-expanded', 'true')
    const pin = main.getByRole('button', { name: 'Bərkit: Quran', exact: true })
    await expect(pin).toBeFocused()
    await pin.click()
    await expect(drawer.getByTestId('sn-pin').getByRole('link')).toHaveText(['Quran'])
    await expect(more).toHaveAttribute('aria-expanded', 'false')

    // Uzun basma (≥ 0.5 s, barmaq tərpənmir) — əməliyyatlar açılır, keçid olmur
    const link = main.getByRole('link', { name: 'Hədis', exact: true })
    const box = await link.boundingBox()
    const at = { pointerType: 'touch', pointerId: 7, isPrimary: true, bubbles: true, clientX: box.x + 20, clientY: box.y + box.height / 2 }
    await link.dispatchEvent('pointerdown', at)
    await expect(main.getByRole('button', { name: 'Arxivə at: Hədis', exact: true })).toBeVisible()
    await link.dispatchEvent('pointerup', at)
    await expect(page).not.toHaveURL(/\/hadith$/)
    await page.keyboard.press('Escape')
    await expect(main.getByRole('button', { name: 'Arxivə at: Hədis', exact: true })).toBeHidden()
    await expect(drawer).toBeVisible()

    const filter = drawer.getByRole('searchbox', { name: 'Bölmələri süz' })
    await filter.fill('zekat')
    await expect(drawer.getByTestId('sn-results').getByRole('link', { name: 'Zəkat', exact: true })).toBeVisible()
    await filter.press('Escape')
    await expect(filter).toHaveValue('')
    await expect(drawer).toBeVisible()
    await filter.press('Escape')
    await expect(drawer).toBeHidden()
    expectCleanConsole(consoleProblems)
  })
})

test('menyu süzgəci rusca və ərəbcə (rtl) adları tapır', async ({ page, isMobile }) => {
  await useFullMenu(page)
  for (const [url, burgerName, filterName, q, hit] of [
    ['/ru', 'Меню', 'Фильтр разделов', 'время', 'Время намаза'],
    ['/ar', 'القائمة', 'تصفية الأقسام', 'مواقيت', 'مواقيت الصلاة'],
  ]) {
    await page.goto(url)
    await settle(page)
    let scope = page.locator('.qm-sn--rail')
    if (isMobile) {
      await page.getByRole('button', { name: burgerName, exact: true }).click()
      scope = page.getByRole('dialog')
    }
    const filter = scope.getByRole('searchbox', { name: filterName })
    await filter.fill(q)
    await expect(scope.getByTestId('sn-results').getByRole('link', { name: hit, exact: true })).toBeVisible()
    if (url === '/ar') await expect(scope.locator('xpath=ancestor-or-self::*[@dir][1]')).toHaveAttribute('dir', 'rtl')
  }
})
