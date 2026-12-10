// ═══════════════════════════════════════════════════════
// Quran oxuyucusu: "Ayəyə keç" və dəqiq yerdən "Oxumağa davam et".
// Fikstür hər surədə 7 ayə qaytarır — burada Bəqərə üçün 286 ayəlik
// cavab veririk (uzun surədə sürüşmə və yoxlama real olsun).
// Ünvan formatı: /quran/2-al-baqara?a=90 (köhnə /quran?s=2&a=90 ora çevrilir);
// yaddaş açarı: localStorage.quran_bookmark
// ═══════════════════════════════════════════════════════
import { test, expect, expectCleanConsole, settle } from './fixtures.js'

// Oxuma yeri 1 s-də bir yazılır (scroll-spy növbəsi): ≥49 görünən an hələ uçuşda olan yazı (49 → 50) ola bilər.
// 1.2 s ara ilə iki oxunuş eyni olanda dəyər sabitdir — ondan sonra götürülür (CI mobile: 49 oxunub, düymə 50 göstərirdi)
async function stableValue(read) {
  let prev = Symbol('none')
  await expect.poll(async () => { const v = await read(); const same = v === prev; prev = v; return same },
    { intervals: [1200], timeout: 10_000, message: 'oxuma yeri sabitləşməlidir' }).toBe(true)
  return prev
}

const TOTAL = 286

function baqara(identifier) {
  return {
    number: 2, name: 'سُورَةُ البَقَرَةِ', englishName: 'Al-Baqara', englishNameTranslation: 'The Cow',
    numberOfAyahs: TOTAL, revelationType: 'Medinan',
    // Uzun mətn — kartlar real hündürlükdə olsun
    ayahs: Array.from({ length: TOTAL }, (_, i) => ({
      number: 7 + i + 1, numberInSurah: i + 1, juz: 1, page: 2,
      text: `[test ${identifier} ${i + 1}] ` + 'lorem ipsum dolor sit amet '.repeat(6),
    })),
    edition: { identifier, language: identifier.split('.')[0], type: identifier.startsWith('ar.') ? 'quran' : 'translation', format: 'text' },
  }
}

test.beforeEach(async ({ page }) => {
  // Sonra qeydə alınan marşrut üstünlük alır (fixtures.js-dəkinin üstündən)
  await page.route(/api\.alquran\.cloud\/v1\/surah\/2\/editions\//, route => {
    const eds = decodeURIComponent(route.request().url().split('/editions/')[1].split('?')[0]).split(',')
    route.fulfill({ json: { code: 200, status: 'OK', data: eds.map(baqara) } })
  })
  await page.route(/api\.alquran\.cloud\/v1\/surah(\?|$)/, route => route.fulfill({
    json: { code: 200, status: 'OK', data: Array.from({ length: 114 }, (_, i) => ({
      number: i + 1,
      name: i === 0 ? 'سُورَةُ ٱلْفَاتِحَةِ' : 'سورة',
      englishName: i === 0 ? 'Al-Faatiha' : i === 1 ? 'Al-Baqara' : `Surah ${i + 1}`,
      englishNameTranslation: 'Test',
      numberOfAyahs: i === 0 ? 7 : i === 1 ? TOTAL : 7,
      revelationType: i === 1 ? 'Medinan' : 'Meccan',
    })) },
  }))
})

/** Ayə kartı görünür və yapışqan panelin altında qalmır */
async function expectAyahOnTop(page, n) {
  const card = page.locator(`#ayah-${n}`)
  await expect(card).toBeInViewport()
  // Sürüşmə bitsin (hamar sürüşmə; testdə reduced-motion → dərhal)
  await expect.poll(async () => {
    const [cardTop, barBottom] = await page.evaluate((id) => [
      document.getElementById(id).getBoundingClientRect().top,
      document.querySelector('.reader-toolbar').getBoundingClientRect().bottom,
    ], `ayah-${n}`)
    return cardTop >= barBottom - 1 && cardTop < barBottom + 160
  }, { message: `${n}-ci ayə panelin altında, ekranın yuxarısında olmalıdır` }).toBe(true)
}

test('ayəyə keçid: 90 yazıb Enter → həmin ayə görünür, ünvanda a=90', async ({ page, consoleProblems }) => {
  await page.goto('/quran/2-al-baqara')
  await settle(page)
  await expect(page.locator('#ayah-1')).toBeVisible()

  await page.getByRole('button', { name: 'Ayəyə keç' }).click()
  const field = page.getByRole('combobox', { name: 'Ayənin nömrəsi' })
  await expect(field).toBeFocused()
  await field.fill('90')
  // Yazmaq siyahını süzür, ilk uyğun (90) avtomatik aktivdir
  await expect(page.getByRole('listbox', { name: 'Ayələr' }).getByRole('option').first()).toHaveAttribute('aria-selected', 'true')
  await field.press('Enter')

  await expectAyahOnTop(page, 90)
  await expect(page).toHaveURL(/\/quran\/2-al-baqara\?a=90$/)
  // Vurğu (qızılı halqa) yalnız hədəf ayədədir
  await expect(page.locator('#ayah-90.is-target')).toHaveCount(1)
  // Yer yadda qaldı. Scroll-spy əvvəlcə yuxarıdakı ayəni (89) yaza bilər, sonra 90-a düzəldir — bir dəfə oxumaq yox, gözlə
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('quran_bookmark'))), {
    message: 'quran_bookmark hədəf ayəyə (2:90) düşməlidir',
  }).toMatchObject({ surah: 2, ayah: 90 })
  expectCleanConsole(consoleProblems)
})

test('ayəyə keçid: hədddən kənar rəqəm qəbul edilmir, siyahıdan seçmək işləyir', async ({ page, consoleProblems }) => {
  await page.goto('/quran/2-al-baqara')
  await settle(page)
  await page.getByRole('button', { name: 'Ayəyə keç' }).click()
  const field = page.getByRole('combobox', { name: 'Ayənin nömrəsi' })
  await expect(field).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByText(`1–${TOTAL}`, { exact: true })).toBeVisible()
  await field.fill('300')
  await field.press('Enter')
  await expect(page.getByRole('alert').filter({ hasText: `1 ilə ${TOTAL} arasında` })).toBeVisible()
  await expect(page).not.toHaveURL(/a=300/)

  // Siyahıdan seçim (combobox: sahəni təmizlə → bütün ayələr; sətir 44 px, ayənin ilk sözləri ilə)
  await field.fill('')
  const list = page.getByRole('listbox', { name: 'Ayələr' })
  await expect(list.getByRole('option')).toHaveCount(TOTAL)
  const opt = list.getByRole('option', { name: /^200-cü ayə: \[test/ })
  expect((await opt.boundingBox()).height).toBeGreaterThanOrEqual(44)
  await opt.click()
  await expectAyahOnTop(page, 200)
  await expect(page).toHaveURL(/a=200\b/)
  await expect(page.getByRole('dialog', { name: 'Ayəyə keç' })).toBeHidden()
  expectCleanConsole(consoleProblems)
})

test('G qısayolu sahəni fokuslayır, Esc paneli bağlayır', async ({ page }) => {
  await page.goto('/quran/2-al-baqara')
  await settle(page)
  await expect(page.locator('#ayah-1')).toBeVisible()
  await page.keyboard.press('g')
  const field = page.getByRole('combobox', { name: 'Ayənin nömrəsi' })
  await expect(field).toBeFocused()
  // Klaviatura: ↓ cari ayədən başlayır, ↓ növbəti; Esc əvvəl siyahını, sonra paneli bağlayır
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(field).toHaveAttribute('aria-activedescendant', /qp-jump-opt-\d+/)
  await page.keyboard.press('Escape')
  await expect(field).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('dialog', { name: 'Ayəyə keç' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Ayəyə keç' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Ayəyə keç' })).toBeFocused()
})

test('paylaşılan köhnə link /quran?s=2&a=120 yeni ünvana keçir və həmin ayəni açır', async ({ page, consoleProblems }) => {
  await page.goto('/quran?s=2&a=120')
  await settle(page)
  await expect(page).toHaveURL(/\/quran\/2-al-baqara\?a=120$/)
  await expectAyahOnTop(page, 120)
  await expect(page.locator('h1')).toHaveCount(1)
  expectCleanConsole(consoleProblems)
})

test('dil dəyişəndə oxuyucu açıq qalır və oxunan ayəyə qayıdır', async ({ page, consoleProblems, isMobile }) => {
  test.skip(isMobile, 'dil menyusu telefonda çəkmə menyunun içindədir — kompüterdə yoxlanır')
  await page.goto('/quran/2-al-baqara?a=60')
  await settle(page)
  await expectAyahOnTop(page, 60)
  await page.getByRole('button', { name: 'Dili dəyiş' }).click()
  await page.getByRole('menuitemradio', { name: 'English' }).or(page.getByRole('menuitem', { name: 'English' })).or(page.getByRole('button', { name: 'English' })).first().click()
  await expect(page).toHaveURL(/\/en\/quran\/2-al-baqara\?a=60$/)
  await expectAyahOnTop(page, 60)
  expectCleanConsole(consoleProblems)
})

test('ayə nömrəsinə klik ünvanı yeniləyir', async ({ page }) => {
  await page.goto('/quran/2-al-baqara')
  await settle(page)
  await page.locator('#ayah-3 .ayah-num').click()
  await expect(page).toHaveURL(/\/quran\/2-al-baqara\?a=3$/)
})

test('dəqiq yerdən davam: yaddaşdakı 50-ci ayə → reload → "Oxumağa davam et" → 50-ci ayə', async ({ page, consoleProblems }) => {
  await page.goto('/quran')
  await settle(page)
  await page.evaluate(() => localStorage.setItem('quran_bookmark', JSON.stringify({ surah: 2, ayah: 50, name: 'Bəqərə', time: Date.now() - 86_400_000 })))
  await page.reload()
  await settle(page)

  const cont = page.getByRole('button', { name: /Oxumağa davam et/ })
  await expect(cont).toContainText('Bəqərə, 50-ci ayə')
  await cont.click()

  await expectAyahOnTop(page, 50)
  await expect(page).toHaveURL(/\/quran\/2-al-baqara\?a=50$/)
  expectCleanConsole(consoleProblems)
})

test('köhnə əlfəcin (ayəsiz) surəni əvvəldən açır', async ({ page }) => {
  await page.goto('/quran')
  await settle(page)
  await page.evaluate(() => localStorage.setItem('quran_bookmark', JSON.stringify({ surah: 2, name: 'Bəqərə', time: Date.now() })))
  await page.reload()
  await settle(page)
  const cont = page.getByRole('button', { name: /Oxumağa davam et/ })
  await expect(cont).toContainText('Bəqərə')
  await expect(cont).not.toContainText('ayə')
  await cont.click()
  // "Əvvəldən" = səhifənin yuxarısı. Surənin başlığı (statistika, nazil olma sırası, ritm kartları — 846dba5)
  // hündürdür, böyük ekranda 1-ci ayə ilk kadrda görünməyə bilər; ona görə ayənin özünü deyil, sürüşməni yoxlayırıq
  await expect(page.locator('#ayah-1')).toBeAttached()
  await expect(page.locator('.reader-toolbar')).toBeInViewport()
  await expect.poll(() => page.evaluate(() => window.scrollY), { message: 'surə yuxarıdan açılmalıdır' }).toBeLessThan(50)
  await expect(page.locator('#ayah-1.is-target')).toHaveCount(0)
  await expect(page).toHaveURL(/\/quran\/2-al-baqara$/)
})

test('oxuduqca yer yadda qalır, Geri → siyahı, davam et həmin yerə qaytarır', async ({ page, consoleProblems }) => {
  await page.goto('/quran')
  await settle(page)
  // Siyahıdan aç (tarixçə girişi yaranır — Geri siyahıya qaytarmalıdır)
  await page.locator('.surah-card').nth(1).click()
  await expect(page).toHaveURL(/\/quran\/2-al-baqara$/)
  await expect(page.locator('#ayah-1')).toBeVisible()

  // İstifadəçi kimi aşağı sürüşdür (təkərlə)
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 900)
  await page.waitForTimeout(1300) // yazma throttle-u (1 s)
  const bm = await page.evaluate(() => JSON.parse(localStorage.getItem('quran_bookmark')))
  expect(bm.surah).toBe(2)
  expect(bm.ayah, 'sürüşəndən sonra ayə yazılmalıdır').toBeGreaterThan(5)
  const saved = bm.ayah

  await page.goBack()
  await expect(page).toHaveURL(/\/quran$/)
  const cont = page.getByRole('button', { name: /Oxumağa davam et/ })
  await expect(cont).toContainText(`Bəqərə, ${saved}-`)
  await cont.click()
  await expectAyahOnTop(page, saved)
  expectCleanConsole(consoleProblems)
})

test('surə siyahısı «Nazil olma sırası» ilə: kartda sıra nömrəsi, cədvəlin statusu qeyd olunur', async ({ page }) => {
  await page.goto('/quran')
  await settle(page)
  await page.locator('select:has(option[value="rev"])').selectOption('rev')
  await expect(page.getByTestId('rev-note')).toContainText('qəti deyil')
  const first = page.locator('.surah-grid .surah-card').first()
  await expect(first).toHaveAttribute('data-n', '96')
  await expect(first.locator('.surah-meta')).toContainText('Nazil olma sırası: 1')
  await expect(first.locator('.surah-meta')).toContainText('Məkki')
})

// Şikayət 2026-12-10: «50-ci ayədə qalmışdım, sabah davam edəndə 7 deyir». Kök səbəblər (readingPlace.js):
// ünvandakı ?a=7 oxuduqca yenilənmirdi və yenidən açılışda əlfəcinin üstünə yazılırdı; üst qatın
// (axtarış, menyu) bağlanması (popstate) yer yazmanı həmişəlik söndürürdü; başqa səhifəyə keçidin
// scrollTo(0,0)-ı surənin başını yazırdı.
test('davam et: dünən ?a=7-dən 50-yə qədər oxunub (arada axtarış açılıb bağlanıb) → sabah 50-dən, yer 50 qalır', async ({ page, consoleProblems }) => {
  // Uzun ssenari (3 naviqasiya, təkərlə sürüşmə, 2 × 1.3 s yazma növbəsi): CI mobile-da ~31 s — 30 s limitini keçirdi
  test.slow()
  await page.goto('/quran/2-al-baqara?a=7')
  await settle(page)
  await expectAyahOnTop(page, 7)

  // Arada üst qat açılıb bağlanır: useBackToClose → history.back() → popstate
  await page.keyboard.press('/')
  await page.waitForFunction(() => !!history.state?.qmOverlay)
  // qmOverlay tarix qeydi dialoqun chunk-ı gəlməmiş yazılır — Esc dialoq görünəndən sonra (əks halda Esc boşa gedir)
  const searchDlg = page.getByRole('dialog', { name: 'Saytda axtarış' })
  await expect(searchDlg).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(searchDlg).toBeHidden()
  await page.waitForFunction(() => !history.state?.qmOverlay)

  // İstifadəçi kimi (təkərlə) 50-ci ayəyə qədər oxuyur
  for (let i = 0; i < 60; i++) {
    const d = await page.evaluate(() => document.getElementById('ayah-50').getBoundingClientRect().top
      - document.querySelector('.reader-toolbar').getBoundingClientRect().bottom - 8)
    if (Math.abs(d) < 24) break
    await page.mouse.wheel(0, Math.max(-1200, Math.min(1200, d)))
    await page.waitForTimeout(60)
  }
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('quran_bookmark'))?.ayah), {
    message: 'oxunan 50-ci ayə yazılmalıdır (köhnə kodda 7 qalırdı)', timeout: 5000,
  }).toBeGreaterThanOrEqual(49)
  const saved = await stableValue(() => page.evaluate(() => JSON.parse(localStorage.getItem('quran_bookmark')).ayah))
  expect(saved).toBeLessThanOrEqual(51)
  // Ünvan da oxunan yerə keçib — köhnə ?a=7 yenidən açılışda yeri silməsin
  await expect(page).toHaveURL(new RegExp(`/quran/2-al-baqara\\?a=${saved}$`))

  // Sabah: tab bərpa olunur (eyni ünvan) — oxuyucu həmin yerdə açılır, yer dəyişmir
  const tomorrow = await page.evaluate(() => Date.now() + 86_400_000)
  await page.clock.setFixedTime(tomorrow)
  await page.reload()
  await settle(page)
  await expectAyahOnTop(page, saved)
  await page.waitForTimeout(1300)   // yazma növbəsi (1 s)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('quran_bookmark')).ayah)).toBe(saved)

  // Başqa səhifəyə keçid (loqo → ana səhifə: oxuyucu hələ ekrandaykən scrollTo(0,0)) yeri pozmur
  await page.evaluate(() => document.querySelector('header a.logo').click())
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/)
  await page.waitForTimeout(1300)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('quran_bookmark')).ayah)).toBe(saved)

  // «Oxumağa davam et» həmin ayəni göstərir və açır
  await page.goto('/quran')
  await settle(page)
  const cont = page.getByRole('button', { name: /Oxumağa davam et/ })
  await expect(cont).toContainText(`Bəqərə, ${saved}-`)
  await cont.click()
  await expectAyahOnTop(page, saved)
  await expect(page).toHaveURL(new RegExp(`/quran/2-al-baqara\\?a=${saved}$`))
  expectCleanConsole(consoleProblems)
})

test('ayəyə keçid combobox-u: «5» süzür, ↓ ilə 50, Enter keçir; ərəbcədə ٤٠ qəbul olunur (RTL)', async ({ page, consoleProblems }) => {
  await page.goto('/quran/2-al-baqara')
  await settle(page)
  await page.getByRole('button', { name: 'Ayəyə keç' }).click()
  const field = page.getByRole('combobox', { name: 'Ayənin nömrəsi' })
  await field.pressSequentially('5')
  const opts = page.getByRole('listbox', { name: 'Ayələr' }).getByRole('option')
  await expect(opts).toHaveCount(11)                       // 5, 50–59
  await expect(opts.first()).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('ArrowDown')
  await expect(opts.nth(1)).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Enter')
  await expectAyahOnTop(page, 50)
  await expect(page).toHaveURL(/a=50$/)
  expectCleanConsole(consoleProblems)

  await page.goto('/ar/quran/2-al-baqara')
  await settle(page)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await page.getByRole('button', { name: 'انتقل إلى آية' }).click()
  const arField = page.getByRole('combobox', { name: 'رقم الآية' })
  await arField.fill('٤٠')
  await arField.press('Enter')
  await expectAyahOnTop(page, 40)
})

// Telefonda keçid: settle() kartı panelin altına düzəldəndən 1–2 kadr sonra başlıq (useScrollDirection) qayıdırdı və
// paneli 48px aşağı itələyirdi — kartın başı panelin altında qalırdı (CI/yüklü maşında combobox testi). Şriftlər
// saxlanılır ki, ərəbcə səhifə ləng maşındakı kimi yüklənsin (köhnə build-də mobile 2/2 düşürdü)
test('ləng şrift: keçiddən sonra şrift gələndə ayə yenə panelin altında, ekranın yuxarısındadır (ərəbcə)', async ({ page }) => {
  test.slow()
  let release
  const gate = new Promise((r) => { release = r })
  await page.route(/\.woff2(\?|$)/, async (route) => { await gate; await route.continue() })
  // şriftlər saxlanılır — load hadisəsi gəlmir, DOM kifayətdir
  await page.goto('/ar/quran/2-al-baqara', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('#ayah-1')).toBeVisible({ timeout: 20_000 })
  expect(await page.evaluate(() => document.fonts.status)).toBe('loading')
  await page.getByRole('button', { name: 'انتقل إلى آية' }).click()
  const field = page.getByRole('combobox', { name: 'رقم الآية' })
  await field.fill('40')
  await field.press('Enter')
  await expectAyahOnTop(page, 40)
  release()
  await page.waitForFunction(() => document.fonts.status === 'loaded')
  await page.waitForTimeout(800)
  await expectAyahOnTop(page, 40)
})
