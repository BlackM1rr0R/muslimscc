// ═══════════════════════════════════════════════════════
// Hədis kitabxanası (/hadith-library) — fawazahmed0/hadith-api (yalnız ərəb nəşri, ara-*)
//   • tərcümə yalnız HadeethEnc.com-dan (sahibin qərarı, 2026-12-11): /data/hadith-he/index.json-da olan hədisdə
//     oxu pəncərəsində «HadeethEnc tərcüməsi» paneli + istinad; hadith-api tərcümə nəşrləri sorğulanmır
//   • kitab kartları → bölmələr → hədis kartları → oxu pəncərəsi, hash ünvan
//   • dərəcələr mənbədəki kimi ("Al-Albani: Sahih"), zəif dərəcə işarələnir,
//     dərəcəsi olmayan hədisdə çip yoxdur
//   • birbaşa keçid (#abudawud/1/2) hədisi açır; Geri pəncərəni bağlayır
//   • şəbəkə xətası → xəta vəziyyəti + "Yenidən cəhd et"
// Şəbəkə page.route ilə əvəzlənir (CI-da CDN olmaya bilər).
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

const CDN = /cdn\.jsdelivr\.net\/gh\/fawazahmed0\/hadith-api@1\/editions\/([a-z]+)-([a-z]+)\/sections\/(\d+)\.min\.json/
const RAW = /raw\.githubusercontent\.com\/fawazahmed0\/hadith-api\//

function section(prefix, book, sec) {
  const ar = prefix === 'ara'
  const hadiths = [1, 2, 3].map(n => ({
    hadithnumber: n, arabicnumber: n,
    text: ar ? `حدثنا [اختبار ${n}]` : `Narrated test ${n}: [${prefix} text ${n}]`,
    grades: n === 1 ? [{ name: 'Al-Albani', grade: 'Sahih' }, { name: 'Zubair Ali Zai', grade: 'Hasan' }]
      : n === 2 ? [{ name: 'Al-Albani', grade: 'Daif' }] : [],
    reference: { book: sec, hadith: n },
  }))
  return { metadata: { name: book, section: { [sec]: 'Test' }, section_detail: {} }, hadiths }
}

async function mockApi(page, state = { fail: false }) {
  await page.route(RAW, route => route.fulfill({ status: 503, body: '' }))
  await page.route(CDN, route => {
    if (state.fail) return route.fulfill({ status: 503, body: '' })
    const [, prefix, book, sec] = route.request().url().match(CDN)
    return route.fulfill({ json: section(prefix, book, Number(sec)), headers: { 'Access-Control-Allow-Origin': '*' } })
  })
}

test('kitab → bölmə → hədis: dərəcələr olduğu kimi, oxu pəncərəsi və hash', async ({ page, consoleProblems }) => {
  await mockApi(page)
  await page.goto('/hadith-library')
  await settle(page)
  await expect(page.locator('h1')).toHaveText('Hədis kitabxanası')
  await expect(page.locator('.hl-book')).toHaveCount(9)

  await page.locator('#hl-main').getByRole('button', { name: 'Sünən Əbu Davud', exact: true }).click()
  await expect(page).toHaveURL(/#abudawud$/)
  await expect(page.locator('.hl-sec').first()).toBeVisible()
  // Tərcümə seçimi yoxdur (hadith-api tərcümə nəşrləri işlənmir)
  await expect(page.locator('.hl-tr__select')).toHaveCount(0)

  await page.locator('.hl-sec__open').first().click()
  await expect(page).toHaveURL(/#abudawud\/1$/)
  await expect(page.locator('.hl-card')).toHaveCount(3)
  // Dərəcə mənbədəki kimi; zəif dərəcə işarələnir; dərəcəsiz hədisdə çip yoxdur
  const c1 = page.locator('.hl-card').nth(0)
  await expect(c1.locator('.hl-grade').first()).toHaveText('Al-Albani: Sahih')
  await expect(page.locator('.hl-card').nth(1).locator('.hl-grade--weak')).toHaveText('Al-Albani: Daif')
  await expect(page.locator('.hl-card').nth(1)).toHaveClass(/hl-card--weak/)
  await expect(page.locator('.hl-card').nth(2).locator('.hl-grade')).toHaveCount(0)
  await expect(page.locator('.hl-card__tr')).toHaveCount(0)

  // Axtarış bölmə daxilində — mətn yalnız ərəbcədir (tərcümə nəşrləri yoxdur), ərəbcə axtarılır
  await page.locator('.hl-search input').fill('اختبار 3')
  await expect(page.locator('.hl-card')).toHaveCount(1)
  await page.locator('.hl-search input').fill('')

  // Oxu pəncərəsi: ərəbcə əvvəl, tərcümə, əvvəlki/növbəti, hash
  await c1.locator('.hl-card__open').click()
  const dlg = page.getByRole('dialog')
  await expect(dlg).toBeVisible()
  await expect(dlg.locator('.hl-read__ar')).toContainText('اختبار 1')
  await expect(page).toHaveURL(/#abudawud\/1\/1$/)
  await dlg.getByRole('button', { name: 'Növbəti' }).click()
  await expect(page).toHaveURL(/#abudawud\/1\/2$/)
  await expect(dlg.locator('.hl-read__weak')).toBeVisible()

  // Seçilmişlər
  await dlg.locator('.cl-star').click()
  await page.keyboard.press('Escape')
  await expect(dlg).toBeHidden()
  await expect(page).toHaveURL(/#abudawud\/1$/)
  await page.getByRole('button', { name: 'Kitabxana', exact: true }).click()
  await expect(page.locator('.hl-fav')).toHaveCount(1)

  expectCleanConsole(consoleProblems)
})

test('birbaşa keçid hədisi açır, Geri pəncərəni bağlayır', async ({ page, consoleProblems }) => {
  await mockApi(page)
  await page.goto('/hadith-library#abudawud/1/2')
  await settle(page)
  const dlg = page.getByRole('dialog')
  await expect(dlg).toBeVisible()
  await expect(dlg.locator('.hl-read__ar')).toContainText('اختبار 2')
  await expect(page).toHaveURL(/#abudawud\/1\/2$/)
  await page.goBack()
  await expect(dlg).toBeHidden()
  await expect(page.locator('.hl-card')).toHaveCount(3)
  expectCleanConsole(consoleProblems)
})

test('ərəbcə interfeysdə susmaya görə yalnız ərəb mətni', async ({ page }) => {
  await mockApi(page)
  await page.goto('/ar/hadith-library#bukhari/1')
  await settle(page)
  await expect(page.locator('.hl-card')).toHaveCount(3)
  await expect(page.locator('.hl-card__tr')).toHaveCount(0)
  await expect(page.locator('.hl-tr__select')).toHaveCount(0)
})

test('HadeethEnc tərcüməsi paneli: indeksdəki hədisdə tərcümə + istinad; yalnız ara-* nəşri sorğulanır', async ({ page, consoleProblems }) => {
  const editions = new Set()
  await page.route(RAW, route => route.fulfill({ status: 503, body: '' }))
  await page.route(CDN, route => {
    const [, prefix, book, sec] = route.request().url().match(CDN)
    editions.add(prefix)
    const hadiths = [8, 9].map(n => ({ hadithnumber: n, arabicnumber: n, text: `حدثنا [اختبار ${n}]`, grades: [], reference: { book: Number(sec), hadith: n } }))
    return route.fulfill({ json: { metadata: { name: book, section: { [sec]: 'Test' }, section_detail: {} }, hadiths }, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  const heCalls = []
  await page.route(/hadeethenc\.com\/api\/v1\/hadeeths\/one\//, route => {
    const u = new URL(route.request().url())
    heCalls.push(`${u.searchParams.get('language')}:${u.searchParams.get('id')}`)
    return route.fulfill({ json: { id: u.searchParams.get('id'), title: 'T', hadeeth: '[HE test translation]', attribution: 'Bukhari', grade: 'Sahih' }, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  // bukhari:8 → HadeethEnc 65000 (public/data/hadith-he/index.json)
  await page.goto('/en/hadith-library#bukhari/1/8')
  await settle(page)
  const dlg = page.getByRole('dialog')
  await expect(dlg.locator('.hl-read__ar')).toContainText('اختبار 8')
  const he = dlg.getByTestId('hl-he')
  await expect(he).toContainText('HadeethEnc translation')
  await expect(he.locator('.hl-read__tr')).toHaveText('[HE test translation]')
  await expect(he.getByTestId('he-credit')).toHaveAttribute('data-he', '65000')
  await expect(he.locator('.he-credit a')).toHaveAttribute('href', 'https://hadeethenc.com/en/browse/hadith/65000')
  expect(heCalls).toEqual(['en:65000'])
  // 9 indeksdə yoxdur — panel yoxdur, yalnız ərəbcə
  await dlg.getByRole('button', { name: 'Next' }).click()
  await expect(dlg.locator('.hl-read__ar')).toContainText('اختبار 9')
  await expect(dlg.getByTestId('hl-he')).toHaveCount(0)
  expect([...editions]).toEqual(['ara'])
  expectCleanConsole(consoleProblems)
})

test('şəbəkə xətası: xəta vəziyyəti və yenidən cəhd', async ({ page }) => {
  const state = { fail: true }
  await mockApi(page, state)
  await page.goto('/hadith-library#malik/1')
  await settle(page)
  await expect(page.getByRole('alert')).toContainText('Bölmə yüklənmədi')
  state.fail = false
  await page.getByRole('button', { name: 'Yenidən cəhd et' }).click()
  await expect(page.locator('.hl-card')).toHaveCount(3)
})

// Şikayət 2026-12-10: «hədisdə harada qaldığım düz göstərilmir». Kartlarda tam mətn var — siyahını
// sürüşdürərək oxuyan 50-ci hədisə çatsa da, «son oxunan» yalnız AÇILAN hədis idi (məs. 7).
test('sürüşdürərək oxunan yer yadda qalır: 7-ni açıb 50-yə qədər oxu → sabah «Davam et» 50-ni açır', async ({ page, consoleProblems }) => {
  // Uzun ssenari (3 naviqasiya, təkərlə sürüşmə, 2 × 1.3 s yazma növbəsi): CI mobile-da ~31 s — 30 s limitini keçirdi
  test.slow()
  const N = 80
  await page.route(RAW, route => route.fulfill({ status: 503, body: '' }))
  await page.route(CDN, route => {
    const [, prefix, book, sec] = route.request().url().match(CDN)
    const ar = prefix === 'ara'
    const hadiths = Array.from({ length: N }, (_, i) => ({
      hadithnumber: i + 1, arabicnumber: i + 1,
      text: ar ? `حدثنا [اختبار ${i + 1}] ` + 'كلام '.repeat(30) : `Narrated test ${i + 1}: ` + 'lorem ipsum dolor sit amet '.repeat(8),
      grades: [], reference: { book: Number(sec), hadith: i + 1 },
    }))
    return route.fulfill({ json: { metadata: { name: book, section: { [sec]: 'Test' }, section_detail: {} }, hadiths }, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await page.goto('/hadith-library#abudawud/1')
  await settle(page)
  await expect(page.locator('.hl-card')).toHaveCount(60)

  // Dünən: 7-ci hədisi pəncərədə açıb bağladı
  await page.locator('#hl-h-7 .hl-card__open').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('muslim_cc_hadith_last'))?.n)).toBe(7)

  // Sonra siyahını təkərlə 50-ci hədisə qədər oxudu (50-ci kart ekranın yuxarısında)
  for (let i = 0; i < 40; i++) {
    const d = await page.evaluate(() => {
      const bar = document.querySelector('.hl-toolbar--sticky')
      const top = bar && getComputedStyle(bar).position === 'sticky' ? bar.getBoundingClientRect().bottom : 64
      return document.getElementById('hl-h-50').getBoundingClientRect().top - top - 12
    })
    if (Math.abs(d) < 30) break
    await page.mouse.wheel(0, Math.max(-1200, Math.min(1200, d)))
    await page.waitForTimeout(60)
  }
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('muslim_cc_hadith_last'))?.n), {
    message: 'sürüşmə ilə oxunan 50-ci hədis yazılmalıdır', timeout: 5000,
  }).toBeGreaterThanOrEqual(49)
  const saved = await stableValue(() => page.evaluate(() => JSON.parse(localStorage.getItem('muslim_cc_hadith_last')).n))
  expect(saved).toBeLessThanOrEqual(51)

  // Sabah (saat 1 gün irəli): kitabxananın «Davam et» düyməsi həmin hədisi göstərir və açır
  const tomorrow = await page.evaluate(() => Date.now() + 86_400_000)
  await page.clock.setFixedTime(tomorrow)
  await page.goto('/hadith-library')
  await settle(page)
  const cont = page.getByRole('button', { name: /Davam et/ })
  await expect(cont).toContainText(String(saved))
  await cont.click()
  await expect(page.getByRole('dialog').locator('.hl-read__ar')).toContainText(`اختبار ${saved}`)
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('muslim_cc_hadith_last'))?.n)).toBe(saved)
  expectCleanConsole(consoleProblems)
})
