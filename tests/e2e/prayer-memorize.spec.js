// ═══════════════════════════════════════════════════════
// /prayerguide — duaları əzbərləmək, sözbəsöz Fatihə, hərf açarı → məxrəc
//   • əzbər: səviyyə → gizli sözlər (toxunanda açılır) → «Bildim» → qutu və tarix,
//     yaddaşda qalır, növbəti dua seçilir; səsi olmayan duada qeyd
//   • Fatihə: sözə toxunanda məna (Quran.com — saxta cavab), qeyd (az → ingiliscə)
//   • hərf açarı: «Məxrəc» → /learn-arabic#makhraj-<hərf> → həmin hərfin kəsiyi
// ═══════════════════════════════════════════════════════
import { test, expect, expectCleanConsole, settle, reach } from './fixtures.js'

const MEMO_KEY = 'prayer_memo_v1'

test.beforeEach(async ({ page }) => {
  // Fatihə / İxlas mənası (alquran.cloud) — sabit cavab
  await page.route(/api\.alquran\.cloud\/v1\/surah\/(\d+)\/[a-z]{2}\.[a-z]+/, route => {
    const s = Number(route.request().url().match(/surah\/(\d+)\//)[1])
    const n = s === 112 ? 4 : 7
    route.fulfill({ json: { code: 200, data: { edition: { name: 'Test' }, ayahs: Array.from({ length: n }, (_, i) => ({ text: `[məna ${i + 1}]` })) } } })
  })
})

test('əzbər: sözlər gizlənir, toxunanda açılır, «Bildim» qutunu və tarixi saxlayır', async ({ page, consoleProblems }) => {
  await page.goto('/prayerguide')
  await settle(page)
  const sec = await reach(page, 'prayer-memorize')
  const card = sec.locator('[data-memo-card]')
  await expect(card).toHaveAttribute('data-memo-card', 'takbir')
  await expect(sec.getByTestId('memo-summary')).toContainText('Bu gün təkrar: 12')
  // Təkbirin səsi var
  await expect(card.locator('.pg-audio')).toBeVisible()

  // Təşəhhüd: səs yazısı yoxdur — qeyd
  await sec.locator('[data-memo="tashahhud"]').click()
  await expect(card).toHaveAttribute('data-memo-card', 'tashahhud')
  await expect(card.getByTestId('memo-norec')).toBeVisible()
  await expect(card.locator('.pg-audio')).toHaveCount(0)

  // Oxu → gizli söz yoxdur; «Hər 2-ci söz» → gizli sözlər
  await expect(card.locator('[data-memo-gap]')).toHaveCount(0)
  await card.getByRole('button', { name: 'Hər 2-ci söz' }).click()
  const gaps = card.getByTestId('memo-ar').locator('[data-memo-gap]')
  expect(await gaps.count()).toBeGreaterThan(5)
  const first = gaps.first()
  await expect(first).toHaveAttribute('aria-pressed', 'false')
  await expect(first).toHaveAccessibleName('Gizli söz 1 — göstər')
  const box0 = await first.boundingBox()
  await first.click()
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  // Açılanda söz yerindən tərpənmir
  const box1 = await first.boundingBox()
  expect(Math.abs(box1.x - box0.x)).toBeLessThan(1)
  expect(Math.abs(box1.width - box0.width)).toBeLessThan(1)
  await card.getByRole('button', { name: 'Hamısını göstər' }).click()
  await expect(card.locator('[data-memo-gap][aria-pressed="false"]')).toHaveCount(0)

  // «Bildim» → qutu 1, sabah; növbəti dua seçilir; status oxunur
  await card.getByRole('button', { name: 'Bildim' }).click()
  await expect(card.getByRole('status')).toContainText('növbəti təkrar sabah')
  await expect(sec.locator('[data-memo="tashahhud"]')).toContainText('Qutu 1/6 · sabah')
  await expect(card).not.toHaveAttribute('data-memo-card', 'tashahhud')
  await expect(sec.getByTestId('memo-summary')).toContainText('Bu gün təkrar: 11')
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), MEMO_KEY)
  expect(saved.tashahhud.b).toBe(0)

  // Yenidən açanda irəliləyiş qalır
  await page.reload()
  await settle(page)
  const sec2 = await reach(page, 'prayer-memorize')
  await expect(sec2.locator('[data-memo="tashahhud"]')).toContainText('Qutu 1/6 · sabah')
  expectCleanConsole(consoleProblems)
})

test('əzbər: «Çətin» birinci qutuya qaytarır; ərəbcədə transliterasiya yoxdur', async ({ page }) => {
  await page.addInitScript((k) => {
    if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ takbir: { b: 3, due: '2000-01-01', t: 1 } }))
  }, MEMO_KEY)
  await page.goto('/ar/prayerguide')
  await settle(page)
  const sec = await reach(page, 'prayer-memorize')
  const card = sec.locator('[data-memo-card]')
  await expect(card).toHaveAttribute('data-memo-card', 'takbir')
  await expect(card.getByTestId('memo-tl')).toHaveCount(0)
  // Qutu 4-dən gəlir — tövsiyə olunan səviyyə «hamısı gizli»
  await expect(card.getByRole('button', { name: 'الكل مخفي' })).toHaveAttribute('aria-pressed', 'true')
  await card.getByRole('button', { name: 'صعب' }).click()
  await expect(card.getByRole('status')).toContainText('يعود هذا الذكر اليوم')
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), MEMO_KEY)
  expect(saved.takbir.b).toBe(0)
})

test('sözbəsöz Fatihə: sözə toxunanda məna və oxunuş (Quran.com), səs alınmasa qeyd', async ({ page, consoleProblems }) => {
  await page.route(/api\.quran\.com\/api\/v4\/verses\/by_key\/1:2\?/, route => route.fulfill({ json: { verse: { verse_key: '1:2', words: [
    { position: 1, char_type_name: 'word', text_uthmani: 'ٱلْحَمْدُ', translation: { text: 'All praises and thanks' }, transliteration: { text: 'al-ḥamdu' } },
    { position: 2, char_type_name: 'word', text_uthmani: 'لِلَّهِ', translation: { text: '(be) to Allah' }, transliteration: { text: 'lillahi' } },
    { position: 3, char_type_name: 'word', text_uthmani: 'رَبِّ', translation: { text: 'the Lord' }, transliteration: { text: 'rabbi' } },
    { position: 4, char_type_name: 'word', text_uthmani: 'ٱلْعَٰلَمِينَ', translation: { text: 'of the universe' }, transliteration: { text: 'l-ʿālamīna' } },
    { position: 5, char_type_name: 'end', text_uthmani: '٢' },
  ] } } }))
  await page.route(/api\.quran\.com\/api\/v4\/recitations\//, route => route.fulfill({ json: { audio_files: [] } }))
  await page.goto('/prayerguide')
  await settle(page)
  await page.locator('[data-prayer="fajr"]').click()
  const card = page.locator('.pg-step-card')
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Növbəti' }).click()
  await expect(card).toHaveAttribute('data-step', 'fatiha')
  const fw = card.getByTestId('fatiha-words')
  await expect(fw.locator('.pg-fw-w')).toHaveCount(29)
  const w = fw.locator('[data-key="1:2:1"]')
  await w.click()
  await expect(w).toHaveAttribute('aria-pressed', 'true')
  const panel = card.getByTestId('fatiha-word-panel')
  await expect(panel.getByTestId('fatiha-word-meaning')).toHaveText('All praises and thanks')
  await expect(panel).toContainText('al-ḥamdu')
  await expect(panel).toContainText('ingiliscə göstərilir')
  // Səs vaxtları yoxdur — status (boş role=alert yoxdur)
  await expect(panel.getByRole('status')).toHaveText('Sözün səsi yüklənmədi')
  await panel.getByRole('button', { name: 'Bağla' }).click()
  await expect(panel).toHaveCount(0)
  expectCleanConsole(consoleProblems)
})

test('hərf açarı: «Məxrəc» ərəb kursunda həmin hərfin kəsiyini açır', async ({ page, consoleProblems }) => {
  await page.goto('/prayerguide')
  await settle(page)
  await page.locator('[data-prayer="fajr"]').click()
  await page.getByRole('button', { name: 'Növbəti' }).click()
  await expect(page.locator('.pg-step-card')).toHaveAttribute('data-step', 'takbir')
  await page.getByRole('button', { name: 'Hərf açarı' }).first().click()
  const panel = page.locator('#pg-tlkey')
  await expect(panel.locator('.pg-tlkey-mkh')).toHaveCount(16)
  const link = panel.locator('.pg-tlkey-mkh[data-letter="sad"]')
  await expect(link).toHaveAttribute('href', '/learn-arabic#makhraj-sad')
  await expect(link).toHaveAccessibleName(/Məxrəc/)
  await link.click()
  await expect(page).toHaveURL(/\/learn-arabic#makhraj-sad$/)
  const mk = page.getByTestId('makhraj')
  await expect(mk).toBeVisible({ timeout: 15_000 })
  await expect(mk).toHaveAttribute('data-letter', 'sad')
  await expect(mk.getByTestId('mkh-sad')).toHaveAttribute('aria-pressed', 'true')
  await expect(mk).toBeInViewport()
  expectCleanConsole(consoleProblems)
})
