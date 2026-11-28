// ═══════════════════════════════════════════════════════
// Səhifələr arası Quran dinləmə + mini-pleyer (components/quran/QuranAudioHost, QuranMiniPlayer)
// və «Tilavətin nəfəsi» (components/quran/QuranBreath, utils/quranBreath).
//
// Səs: HTMLMediaElement stub-dır (quran-audio.spec.js ilə eyni) — şəbəkə yoxdur, ayənin sonu
// window.__audio.end() ilə. Fikstür Fatihəni 7 ayə ilə qaytarır.
// ═══════════════════════════════════════════════════════
import { test, expect, expectCleanConsole, settle } from './fixtures.js'

function stubMedia() {
  const P = HTMLMediaElement.prototype
  const els = new Set()
  const st = el => {
    if (!el.__st) { el.__st = { paused: true, src: '', t: 0, ended: false }; els.add(el) }
    return el.__st
  }
  Object.defineProperty(P, 'src', { configurable: true, get() { return st(this).src }, set(v) { st(this).src = String(v); st(this).t = 0 } })
  Object.defineProperty(P, 'paused', { configurable: true, get() { return st(this).paused } })
  Object.defineProperty(P, 'ended', { configurable: true, get() { return st(this).ended } })
  Object.defineProperty(P, 'readyState', { configurable: true, get() { return st(this).src ? 4 : 0 } })
  Object.defineProperty(P, 'currentTime', { configurable: true, get() { return st(this).t }, set(v) { st(this).t = v } })
  P.load = function () {}
  P.play = function () {
    const s = st(this)
    s.paused = false
    setTimeout(() => { if (!s.paused) this.dispatchEvent(new Event('playing')) }, 0)
    return Promise.resolve()
  }
  P.pause = function () {
    const s = st(this)
    const was = s.paused
    s.paused = true
    if (!was) this.dispatchEvent(new Event('pause'))
  }
  const active = () => [...els].find(e => !st(e).paused)
  window.__audio = {
    active: () => { const a = active(); return a ? { src: st(a).src, co: a.crossOrigin } : null },
    end: () => {
      const a = active(); if (!a) return false
      const s = st(a); s.paused = true; s.ended = true
      a.dispatchEvent(new Event('ended')); s.ended = false
      return true
    },
  }
}

const player = page => page.locator('section.qpl')
const pill = page => page.getByTestId('quran-miniplayer')
const card = (page, n) => page.locator(`#ayah-${n}`)
const activeSrc = page => page.evaluate(() => window.__audio.active()?.src || '')
const end = page => page.evaluate(() => window.__audio.end())

async function openFatiha(page, path = '/quran/1-al-faatiha') {
  await page.goto(path)
  await settle(page)
  await expect(card(page, 7)).toBeVisible()
}
// SPA keçidi (səhifə yenilənmir): başlıqdakı loqo → ana səhifə
async function leaveToHome(page) {
  await page.waitForFunction(() => !history.state?.qmOverlay)
  // Oxuyarkən başlıq yuxarı gizlənə bilər (ayəni izləyən sürüşmə) — DOM kliki, SPA naviqasiyası (onClick)
  await page.locator('header a.logo').evaluate(a => a.click())
  await expect(page).not.toHaveURL(/\/quran/)
}

test.describe('mini-pleyer', () => {
  test.beforeEach(async ({ page }) => { await page.addInitScript(stubMedia) })

  test('başqa səhifəyə keçəndə qiraət davam edir; həb: ad, ayə, fasilə/davam, oxuyucuya qayıt', async ({ page, consoleProblems }) => {
    await openFatiha(page)
    // Heç nə oxunmur — həb yoxdur; oxuyucuda da yoxdur (tam pleyer oradadır)
    await expect(pill(page)).toHaveCount(0)
    await player(page).getByRole('button', { name: 'Surəni dinlə' }).click()
    await expect(card(page, 1)).toHaveClass(/is-playing/)
    await expect(pill(page)).toHaveCount(0)

    await leaveToHome(page)
    await expect(pill(page)).toBeVisible()
    await expect(pill(page)).toContainText('Fatihə')
    await expect(pill(page)).toContainText('Ayə 1 / 7')
    await expect.poll(() => activeSrc(page)).toMatch(/\/1\.mp3$/)

    // Ayə bitir — növbəti özü başlayır (oxuyucu yoxdur, mühərrik ayələri özü bilir)
    await end(page)
    await expect(pill(page)).toContainText('Ayə 2 / 7')
    await expect.poll(() => activeSrc(page)).toMatch(/\/2\.mp3$/)

    await pill(page).getByRole('button', { name: 'Dayandır' }).click()
    await expect(pill(page).getByRole('button', { name: 'Davam et' })).toBeVisible()
    expect(await activeSrc(page)).toBe('')
    await pill(page).getByRole('button', { name: 'Davam et' }).click()
    await expect.poll(() => activeSrc(page)).toMatch(/\/2\.mp3$/)

    // Həbin mətni — həqiqi link: cari ayədə oxuyucuya qayıdır, həb gizlənir, tam pleyer davam edir
    const link = pill(page).getByRole('link')
    await expect(link).toHaveAttribute('href', '/quran/1-al-faatiha?a=2')
    await link.click()
    await expect(page).toHaveURL(/\/quran\/1-al-faatiha\?a=2$/)
    await expect(card(page, 2)).toHaveClass(/is-playing/)
    await expect(pill(page)).toHaveCount(0)
    await expect(player(page).getByRole('button', { name: 'Dayandır' })).toBeVisible()
    expect(await activeSrc(page)).toMatch(/\/2\.mp3$/)
    expectCleanConsole(consoleProblems)
  })

  test('bağla — dinləmə bitir, həb yox olur, fokus əsas hissəyə keçir', async ({ page, consoleProblems }) => {
    await openFatiha(page)
    await card(page, 3).getByRole('button', { name: 'Ayəni dinlə' }).click()
    await expect(card(page, 3)).toHaveClass(/is-playing/)
    await leaveToHome(page)
    await expect(pill(page)).toBeVisible()
    await pill(page).getByRole('button', { name: 'Dinləməni bitir' }).click()
    await expect(pill(page)).toHaveCount(0)
    expect(await activeSrc(page)).toBe('')
    await expect(page.locator('#qm-main')).toBeFocused()
    expectCleanConsole(consoleProblems)
  })

  test('ərəbcə: RTL, ərəb yazıları, toxunma hədəfləri ≥ 44 px', async ({ page, consoleProblems }) => {
    await openFatiha(page, '/ar/quran/1-al-faatiha')
    await player(page).getByRole('button', { name: 'استمع إلى السورة' }).click()
    await expect(card(page, 1)).toHaveClass(/is-playing/)
    await leaveToHome(page)
    await expect(pill(page)).toBeVisible()
    await expect(pill(page)).toHaveAttribute('aria-label', 'الاستماع إلى القرآن')
    await expect(pill(page)).toContainText('الآية 1 من 7')
    expect(await page.evaluate(() => document.documentElement.dir)).toBe('rtl')
    for (const b of await pill(page).getByRole('button').all()) {
      const box = await b.boundingBox()
      expect(box.width).toBeGreaterThanOrEqual(44)
      expect(box.height).toBeGreaterThanOrEqual(44)
    }
    // RTL: oynat düyməsi sağda, bağla solda
    const play = await pill(page).getByRole('button', { name: 'إيقاف مؤقت' }).boundingBox()
    const close = await pill(page).getByRole('button', { name: 'إنهاء الاستماع' }).boundingBox()
    expect(play.x).toBeGreaterThan(close.x)
    expectCleanConsole(consoleProblems)
  })
})

test.describe('Tilavətin nəfəsi', () => {
  test.beforeEach(async ({ page }) => { await page.addInitScript(stubMedia) })

  test('hərəkəti azalt açıqdır (susmaya görə) — effekt yoxdur, mənbə sırası dəyişmir', async ({ page, consoleProblems }) => {
    await openFatiha(page)
    await player(page).getByRole('button', { name: 'Surəni dinlə' }).click()
    await expect.poll(() => activeSrc(page)).toBe('https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3')
    expect(await page.evaluate(() => window.__audio.active()?.co)).toBe(null)
    await expect(page.getByTestId('quran-breath')).toHaveCount(0)
    await player(page).getByRole('button', { name: 'Səs ayarları' }).click()
    await expect(page.getByTestId('qpl-breath')).toHaveCount(0)
    expectCleanConsole(consoleProblems)
  })

  test.describe('hərəkətlə', () => {
    test.use({ reducedMotion: 'no-preference' })

    test('CORS-lu quran.com faylı (crossOrigin) — ayə işıqlanır; seçim söndürülür və yadda qalır', async ({ page, consoleProblems }) => {
      test.skip(await page.evaluate(() => /Apple/.test(navigator.vendor)), 'Apple WebKit-də effekt söndürülüb')
      await openFatiha(page)
      const text = await card(page, 1).locator('.ayah-arabic').textContent()
      await player(page).getByRole('button', { name: 'Surəni dinlə' }).click()
      await expect.poll(() => activeSrc(page)).toBe('https://verses.quran.com/Alafasy/mp3/001001.mp3')
      expect(await page.evaluate(() => window.__audio.active()?.co)).toBe('anonymous')
      // İşıq qatı oxunan kartın içindədir, mətnin özü dəyişmir
      const breath = card(page, 1).getByTestId('quran-breath')
      await expect(breath).toHaveCount(1)
      await expect(card(page, 1).locator('.ayah-arabic')).toHaveText(text)
      await expect(card(page, 1)).toHaveAttribute('data-breath', '')

      await player(page).getByRole('button', { name: 'Səs ayarları' }).click()
      const sw = page.getByTestId('qpl-breath')
      await expect(sw).toBeChecked()
      await page.locator('#qpl-panel').getByText('Tilavətin nəfəsi').click()
      await expect(sw).not.toBeChecked()
      await expect(page.getByTestId('quran-breath')).toHaveCount(0)
      expect(await page.evaluate(() => localStorage.getItem('quran_breath'))).toBe('0')
      expectCleanConsole(consoleProblems)
    })

    test('CORS-suz qari (əl-Husari) — effekt sönük, səs adi qaydada oxunur', async ({ page, consoleProblems }) => {
      await page.addInitScript(() => {
        if (!localStorage.getItem('quran_audio')) localStorage.setItem('quran_audio', JSON.stringify({ reciter: 'husary', rate: 1, repeat: 1, autoNext: false }))
      })
      await openFatiha(page)
      await player(page).getByRole('button', { name: 'Surəni dinlə' }).click()
      await expect.poll(() => activeSrc(page)).toBe('https://cdn.islamic.network/quran/audio/128/ar.husary/1.mp3')
      expect(await page.evaluate(() => window.__audio.active()?.co)).toBe(null)
      await expect(card(page, 1)).toHaveClass(/is-playing/)
      await expect(page.getByTestId('quran-breath')).toHaveCount(0)
      expectCleanConsole(consoleProblems)
    })
  })
})
