// Quran oxusu VAU: "Şam işığı" gecə rejimi (CandleLight), mushafda vərəq səsi (utils/pageTurnSound),
// sözbəsöz tilavətin kinetik tam ekranı (KaraokeAyah → "Tam ekran").
import { test, expect, settle, openReaderView } from './fixtures.js'

// Mushaf — Quran.com səhifə cavabı yer tutucu sözlərlə (mushaf-curl.spec.js kimi)
function fakePage(n) {
  const words = []
  let pos = 1
  for (let line = 1; line <= 15; line++) {
    for (let k = 0; k < 5; k++) words.push({ position: pos++, line_number: line, page_number: n, char_type_name: 'word', text_uthmani: 'كلمة', translation: { text: `w${pos}` }, transliteration: { text: 'kalima' } })
  }
  words.push({ position: pos, line_number: 15, page_number: n, char_type_name: 'end', text_uthmani: '١' })
  return { verses: [{ verse_key: `2:${n + 10}`, juz_number: 1, rub_el_hizb_number: 1, words }] }
}

test('şam işığı (oxuyucu): susmaya görə sönülü, açılır, ayə qatdan yuxarıdadır, seçim yadda qalır', async ({ page }) => {
  await page.goto('/quran/1-al-faatiha')
  await settle(page)
  const toggle = page.getByTestId('candle-toggle')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByTestId('candle-light')).toHaveCount(0)
  await openReaderView(page)
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')   // panel ayələrin üstündədir — bağlanır, fokus düyməyə qayıdır
  await expect(page.getByTestId('reader-view')).toBeHidden()
  await expect(page.getByTestId('reader-view-btn')).toBeFocused()
  const veil = page.getByTestId('candle-light')
  await expect(veil).toHaveAttribute('aria-hidden', 'true')
  await expect(veil).toHaveCSS('pointer-events', 'none')
  // Ayə ekranda deyilsə (surə başlığı) heç bir kart qaldırılmır; ortaya gələn ayə — isti işıqda, qatdan yuxarı
  await page.locator('#ayah-3').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await expect(page.locator('.ayah-card.is-candle')).toHaveCount(1)
  await expect(page.locator('#ayah-3')).toHaveClass(/is-candle/)
  await expect(page.locator('#ayah-3')).toHaveCSS('z-index', '91')
  expect(await page.evaluate(() => localStorage.getItem('quran_candle'))).toBe('1')
  // Qat kliki tutmur: ayə düymələri işləyir
  await page.locator('.ayah-card .ayah-num').first().click()
  await expect(page).toHaveURL(/[?&]a=1/)

  await page.reload()
  await settle(page)
  await expect(page.getByTestId('candle-toggle')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('candle-light')).toBeAttached()
  await openReaderView(page)
  await page.getByTestId('candle-toggle').click()
  await expect(page.getByTestId('candle-light')).toHaveCount(0)
  await expect(page.locator('.ayah-card.is-candle')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('quran_candle'))).toBe('0')
})

test('mushaf: vərəq səsi susmaya görə sönülü; açanda vərəq çevrilməsi səs sintez edir; şam işığı', async ({ page }) => {
  await page.route(/api\.quran\.com\/api\/v4\/verses\/by_page\/\d+/, route => {
    route.fulfill({ json: fakePage(Number(route.request().url().match(/by_page\/(\d+)/)[1])) })
  })
  // Sintez olunan süzgəclərin sayı (səs faylı yoxdur — WebAudio)
  await page.addInitScript(() => {
    window.__bq = 0
    const P = (window.BaseAudioContext || window.AudioContext)?.prototype
    if (P) { const orig = P.createBiquadFilter; P.createBiquadFilter = function (...a) { window.__bq++; return orig.apply(this, a) } }
  })
  await page.goto('/mushaf?p=9')
  await settle(page)
  await expect(page.locator('.mp-sheet .mp-word').first()).toBeVisible()
  const chip = page.getByTestId('mp-page-sound')
  await expect(chip).toHaveAttribute('aria-pressed', 'false')

  // Sönülü: vərəqləmə səssizdir
  await page.locator('.mp-pager__btn').first().click()
  await expect.poll(() => Number(new URL(page.url()).searchParams.get('p'))).toBeGreaterThan(9)
  expect(await page.evaluate(() => window.__bq)).toBe(0)

  await chip.click()
  await expect(chip).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => localStorage.getItem('mushaf_page_sound'))).toBe('1')
  const afterSample = await page.evaluate(() => window.__bq)
  expect(afterSample).toBeGreaterThan(0)   // açanda nümunə səs
  await page.locator('.mp-pager__btn').first().click()
  await expect.poll(() => page.evaluate(() => window.__bq)).toBeGreaterThan(afterSample)

  // Şam işığı mushafda da
  const candle = page.getByTestId('candle-toggle')
  await candle.click()
  await expect(candle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('candle-light')).toBeAttached()

  // Hər iki seçim yenidən yükləmədən sonra qalır
  await page.reload()
  await settle(page)
  await expect(page.getByTestId('mp-page-sound')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('candle-light')).toBeAttached()
})

test('kinetik tam ekran: sözlər qiraətlə, mətn olduğu kimi, Esc əvvəlcə tam ekrandan çıxır', async ({ page }) => {
  const WORDS = ['ٱلْحَمْدُ', 'لِلَّهِ', 'رَبِّ']
  await page.route(/api\.quran\.com\/api\/v4\/verses\/by_key\//, r => r.fulfill({ json: { verse: { words: [
    ...WORDS.map((t, i) => ({ position: i + 1, char_type_name: 'word', text_uthmani: t })), { position: 4, char_type_name: 'end', text_uthmani: '٢' }] } } }))
  await page.route(/api\.quran\.com\/api\/v4\/recitations\/7\/by_ayah\//, r => r.fulfill({ json: { audio_files: [{ url: 'Alafasy/mp3/001002.mp3', segments: [[0, 1, 0, 900], [1, 2, 1000, 1800], [2, 3, 1900, 2500]] }] } }))
  await page.route(/verses\.quran\.com\//, r => r.fulfill({ status: 200, contentType: 'audio/mpeg', body: '' }))
  await page.addInitScript(() => {
    window.__t = 0
    Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', { configurable: true, get() { return window.__t }, set(v) { window.__t = v } })
    HTMLMediaElement.prototype.play = function () { return Promise.resolve() }
    HTMLMediaElement.prototype.pause = function () {}
  })
  await page.goto('/quran/1-al-faatiha')
  await settle(page)
  await page.getByTestId('karaoke-open').nth(1).click()
  const k = page.getByTestId('karaoke')
  await expect(k.locator('.kar__w')).toHaveCount(3)
  const open = k.getByTestId('karaoke-kinetic-open')
  await open.click()
  const kin = page.getByTestId('karaoke-kinetic')
  await expect(kin).toBeVisible()
  // Fokus — çıxış düyməsində; arxadakı kart inert
  await expect(page.getByTestId('karaoke-kinetic-exit')).toBeFocused()
  await expect(k.locator('.kar__card')).toHaveAttribute('inert', '')
  // Mətn API-dən gəldiyi kimi (ekran oxuyucusu üçün sözlər arasında boşluq)
  await expect(kin.locator('.kar-kin__t')).toHaveText(WORDS)
  await expect(kin.locator('.kar-kin__blur').first()).toHaveAttribute('aria-hidden', 'true')
  // Hərəkəti azalt (playwright.config): sözlər yerində, yalnız vurğu
  await expect(kin).toHaveClass(/is-still/)
  await page.evaluate(() => { window.__t = 1.2 })
  await expect(kin.locator('.kar-kin__w.is-on .kar-kin__t')).toHaveText(WORDS[1])
  await expect(kin.locator('.kar-kin__w.is-done')).toHaveCount(1)
  // Pauza / davam
  await expect(page.getByTestId('karaoke-kinetic-play')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(kin).toHaveCount(0)
  await expect(k).toBeVisible()
  await expect(open).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(k).toHaveCount(0)
})
