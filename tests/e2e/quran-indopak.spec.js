// Hind-Pakistan (IndoPak) yazısı (/quran oxuyucusu; utils/quranScript + components/quran/IndoPak):
// susmaya görə Osmani (sorğu yoxdur); seçiləndə surənin faylı (public/data/quran-indopak) və şrift yüklənir,
// mətn faylın özüdür (verbatim), seçim yadda qalır; Fatihədə və təcvid açıqkən Osmani + qeyd;
// fayl xətası → Osmani + "Yenidən cəhd et"; ərəbcə (RTL) və qaranlıq rejim.
import fs from 'node:fs'
import path from 'node:path'
import { test, expect, expectCleanConsole, settle, TAJWEED_1_2, openReaderView } from './fixtures.js'

const IP_URL = /\/data\/quran-indopak\/\d+\.json/
const IKHLAS = JSON.parse(fs.readFileSync(path.resolve('public/data/quran-indopak/112.json'), 'utf8'))
const card = (page, n) => page.locator(`#ayah-${n}`)

// Fikstür hər surəni Fatihə kimi qaytarır — İxlas (112, 4 ayə) üçün öz cavabı
async function mockIkhlas(page) {
  await page.route(/api\.alquran\.cloud\/v1\/surah\/112\/editions\//, route => {
    const eds = decodeURIComponent(route.request().url().split('/editions/')[1].split('?')[0]).split(',')
    route.fulfill({ json: { code: 200, status: 'OK', data: eds.map(e => ({
      number: 112, name: 'سُورَةُ الإِخۡلَاصِ', englishName: 'Al-Ikhlaas', englishNameTranslation: 'Sincerity',
      numberOfAyahs: 4, revelationType: 'Meccan',
      ayahs: Array.from({ length: 4 }, (_, i) => ({ number: 6221 + i, numberInSurah: i + 1, text: `[test ayə ${i + 1}]`, juz: 30, page: 604 })),
      edition: { identifier: e, language: e.split('.')[0], type: e.startsWith('ar.') ? 'quran' : 'translation', format: 'text' },
    })) } })
  })
}
async function openIkhlas(page, prefix = '') {
  await mockIkhlas(page)
  await page.goto(`${prefix}/quran/112-al-ikhlaas`)
  await settle(page)
  await expect(card(page, 4)).toBeVisible()
}

test('susmaya görə Osmani; IndoPak seçiləndə mətn faylın özüdür, şrift tətbiq olunur, seçim yadda qalır', async ({ page, consoleProblems }) => {
  const calls = []
  page.on('request', r => { if (IP_URL.test(r.url())) calls.push(r.url()) })
  await openIkhlas(page)
  const uth = page.getByTestId('script-uthmani'), ip = page.getByTestId('script-indopak')
  await expect(uth).toHaveAttribute('aria-pressed', 'true')
  await expect(ip).toHaveAttribute('aria-pressed', 'false')
  await expect(card(page, 1).locator('.ayah-arabic')).toHaveText('[test ayə 1]')
  expect(calls).toHaveLength(0)

  await openReaderView(page)
  await ip.click()
  await expect(ip).toHaveAttribute('aria-pressed', 'true')
  const ar = card(page, 1).locator('.ayah-arabic')
  await expect(ar).toHaveAttribute('data-script', 'indopak')
  // Hərf-hərf faylın mətni (heç nə dəyişdirilmir)
  for (let n = 1; n <= 4; n++) await expect(card(page, n).locator('.ayah-arabic')).toHaveText(IKHLAS.ayahs[n - 1])
  await expect(page.locator('.basmalah-ar[data-script="indopak"]')).toHaveText(IKHLAS.basmala)
  expect(calls[0]).toContain('/data/quran-indopak/112.json')
  expect(await ar.evaluate(el => getComputedStyle(el).fontFamily)).toContain('DigitalKhatt IndoPak')
  await expect(page.getByTestId('indopak-note')).toContainText('Təcvid rəngləri, sözbəsöz dinləmə və söz menyusu Osmani yazısı ilə işləyir.')
  await expect(page.getByTestId('indopak-note').getByRole('link')).toHaveAttribute('href', /qul\.tarteel\.ai/)
  expect(await page.evaluate(() => localStorage.getItem('quran_script'))).toBe('indopak')

  await page.reload()
  await settle(page)
  await expect(card(page, 1).locator('.ayah-arabic')).toHaveText(IKHLAS.ayahs[0])
  await expect(page.getByTestId('script-indopak')).toHaveAttribute('aria-pressed', 'true')

  await openReaderView(page)
  await page.getByTestId('script-uthmani').click()
  await expect(card(page, 1).locator('.ayah-arabic')).toHaveText('[test ayə 1]')
  await expect(card(page, 1).locator('.ayah-arabic')).not.toHaveAttribute('data-script', /.+/)
  await expect(page.getByTestId('indopak-note')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('quran_script'))).toBe('uthmani')
  expectCleanConsole(consoleProblems)
})

test('Fatihə: IndoPak seçilsə də Osmani qalır, səbəb qeyd olunur, fayl istənmir', async ({ page }) => {
  const calls = []
  page.on('request', r => { if (IP_URL.test(r.url())) calls.push(r.url()) })
  await page.addInitScript(() => { if (!localStorage.getItem('quran_script')) localStorage.setItem('quran_script', 'indopak') })
  await page.goto('/quran/1-al-faatiha')
  await settle(page)
  await expect(card(page, 7)).toBeVisible()
  await expect(page.getByTestId('indopak-note')).toContainText('Fatihə Osmani yazısında göstərilir')
  await expect(card(page, 1).locator('.ayah-arabic')).toHaveText('[test ayə 1]')
  expect(calls).toHaveLength(0)
})

test('təcvid açıqdırsa ayələr Osmani təcvid mətnindədir, qeyd göstərilir', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('quran_script')) localStorage.setItem('quran_script', 'indopak')
    if (!localStorage.getItem('quran_tajweed')) localStorage.setItem('quran_tajweed', '1')
  })
  // Fikstürün təcvid cavabı Fatihənin açarlarıdır (1:n) — İxlas üçün 112:1–4
  await page.route(/api\.quran\.com\/api\/v4\/quran\/verses\/uthmani_tajweed/, route => route.fulfill({
    json: { verses: Array.from({ length: 4 }, (_, i) => ({ verse_key: `112:${i + 1}`, text_uthmani_tajweed: TAJWEED_1_2 })) },
  }))
  await openIkhlas(page)
  await expect(card(page, 1).locator('.ayah-arabic .tj-ham_wasl')).toBeVisible()
  await expect(card(page, 1).locator('.ayah-arabic')).not.toHaveAttribute('data-script', /.+/)
  await expect(page.getByTestId('indopak-note')).toContainText('Təcvid rəngləri açıq olduğu üçün')
  await openReaderView(page)
  await page.getByTestId('tajweed-toggle').click()
  await expect(card(page, 1).locator('.ayah-arabic')).toHaveText(IKHLAS.ayahs[0])
})

test('fayl xətası: Osmani qalır, dürüst bildiriş, "Yenidən cəhd et" işləyir', async ({ page }) => {
  let fail = true
  await page.route(IP_URL, route => (fail ? route.fulfill({ status: 503, body: '' }) : route.continue()))
  await page.addInitScript(() => { if (!localStorage.getItem('quran_script')) localStorage.setItem('quran_script', 'indopak') })
  await openIkhlas(page)
  const note = page.getByTestId('indopak-note')
  await expect(note).toContainText('Hind-Pakistan yazısı yüklənmədi')
  await expect(card(page, 1).locator('.ayah-arabic')).toHaveText('[test ayə 1]')
  fail = false
  await note.getByRole('button', { name: 'Yenidən cəhd et' }).click()
  await expect(card(page, 1).locator('.ayah-arabic')).toHaveText(IKHLAS.ayahs[0])
  await expect(note).not.toContainText('yüklənmədi')
})

test('ərəbcə (RTL) və qaranlıq rejim: seçici ərəbcə, IndoPak mətni göstərilir', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('muslim_cc_theme', 'dark') })
  await openIkhlas(page, '/ar')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const ip = page.getByTestId('script-indopak')
  await expect(ip).toHaveText('الهندي الباكستاني')
  await openReaderView(page)
  await ip.click()
  await expect(card(page, 2).locator('.ayah-arabic')).toHaveText(IKHLAS.ayahs[1])
  await expect(page.getByTestId('indopak-note')).toContainText('ألوان التجويد')
})
