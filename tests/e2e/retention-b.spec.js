// ═══════════════════════════════════════════════════════
// Qayıdış (B): "Surənin sonu" kartı (oxuyucu + dinləmə), namaz səhifəsində "Əzan vaxtı xatırlat",
// vərəq başlığında geri sayım və bütün saytda "Davam et" zolağı.
// Səs: HTMLMediaElement stub-ı (quran-miniplayer.spec.js ilə eyni). Fikstür Fatihəni 7 ayə ilə qaytarır.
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
    end: () => {
      const a = active(); if (!a) return false
      const s = st(a); s.paused = true; s.ended = true
      a.dispatchEvent(new Event('ended')); s.ended = false
      return true
    },
  }
}

const card = (page, n) => page.locator(`#ayah-${n}`)
const end = page => page.evaluate(() => window.__audio.end())

async function openFatiha(page) {
  await page.goto('/quran/1-al-faatiha')
  await settle(page)
  await expect(card(page, 7)).toBeVisible()
}

test.describe('Surənin sonu', () => {
  test('oxuyucu: növbəti surə, oxunmuş kimi qeyd, virdə əlavə, xatırlatma', async ({ page, consoleProblems }) => {
    await openFatiha(page)
    const fin = page.getByTestId('surah-finish')
    await fin.scrollIntoViewIfNeeded()
    await expect(fin.getByRole('heading', { name: 'Surənin sonuna çatdınız' })).toBeVisible()
    await expect(fin.getByTestId('surah-finish-next')).toHaveAttribute('href', /^\/quran\/2/)
    await expect(fin.getByTestId('surah-finish-next')).toContainText('Növbəti:')

    // Oxunmuş kimi qeyd → mozaikada 7 ayə; düymə "Oxunub" nişanına çevrilir, status oxunur
    await fin.getByTestId('surah-finish-mark').click()
    await expect(fin.getByTestId('surah-finish-read')).toHaveText(/Oxunub/)
    await expect(fin.getByRole('status')).toContainText('oxunmuş kimi qeyd edildi')
    expect(await page.evaluate(() => Boolean(JSON.parse(localStorage.getItem('quran_life_v1') || 'null')?.e))).toBe(true)

    // Virdə əlavə → gündəlik Quran oxunuşu (wird_v1), sonra virdə link
    await fin.getByTestId('surah-finish-wird').click()
    await expect(fin.getByTestId('surah-finish-inwird')).toBeVisible()
    await expect(fin.getByTestId('surah-finish-inwird')).toHaveAttribute('href', /\/dailytracker#wird$/)
    const wird = await page.evaluate(() => JSON.parse(localStorage.getItem('wird_v1')))
    expect(wird.items.map(x => x.t)).toEqual(['quran'])

    // Xatırlatma → bildiriş ayarları paneli
    await fin.getByTestId('surah-finish-remind').click()
    await expect(page.locator('.notif-panel[role="dialog"]')).toBeVisible()
    expectCleanConsole(consoleProblems)
  })

  test('dinləmə oxuyucudan kənarda bitəndə — mini-pleyerin yerində kart; bağlananda gedir', async ({ page, consoleProblems }) => {
    await page.addInitScript(stubMedia)
    await openFatiha(page)
    await page.locator('section.qpl').getByRole('button', { name: 'Surəni dinlə' }).click()
    await expect(card(page, 1)).toHaveClass(/is-playing/)
    await page.waitForFunction(() => !history.state?.qmOverlay)
    await page.locator('header a.logo').evaluate(a => a.click())
    await expect(page).not.toHaveURL(/\/quran/)
    await expect(page.getByTestId('quran-miniplayer')).toBeVisible()
    for (let n = 1; n <= 7; n++) {
      await expect.poll(() => end(page)).toBe(true)
      if (n < 7) await expect(page.getByTestId('quran-miniplayer')).toContainText(`Ayə ${n + 1} / 7`)
    }
    const float = page.getByTestId('surah-finish-float')
    await expect(float).toBeVisible()
    await expect(page.getByTestId('quran-miniplayer')).toHaveCount(0)
    await expect(float).toContainText('Dinləmə bitdi')
    await expect(float.getByTestId('surah-finish-next')).toHaveAttribute('href', /^\/quran\/2/)
    await float.getByRole('button', { name: 'Bağla' }).click()
    await expect(float).toHaveCount(0)
    expectCleanConsole(consoleProblems)
  })

  test('dinləmə oxuyucuda bitəndə — üzən kart yoxdur, surənin altındakı kart görünür', async ({ page }) => {
    await page.addInitScript(stubMedia)
    await openFatiha(page)
    await page.locator('section.qpl').getByRole('button', { name: 'Surəni dinlə' }).click()
    for (let n = 1; n <= 7; n++) await expect.poll(() => end(page)).toBe(true)
    await expect(page.getByTestId('surah-finish')).toBeInViewport()
    await expect(page.getByTestId('surah-finish-float')).toHaveCount(0)
  })
})

// Brauzerin bildiriş icazəsi: soruşulmayıb ('default'); soruşanda istifadəçi rədd edir
function stubNotifications() {
  const N = function () {}
  let perm = 'default'
  Object.defineProperty(N, 'permission', { get: () => perm })
  N.requestPermission = () => { perm = 'denied'; return Promise.resolve('denied') }
  window.Notification = N
  if (!('PushManager' in window)) window.PushManager = function () {}
}

test.describe('namaz səhifəsi: Əzan vaxtı xatırlat', () => {
  test('push yoxdursa kart görünür; "İndi yox" — üzən təkliflə ortaq yaddaş', async ({ page, consoleProblems }) => {
    await page.addInitScript(stubNotifications)
    await page.goto('/prayer')
    await settle(page)
    const ask = page.getByTestId('adhan-ask')
    await expect(ask).toBeVisible()
    await expect(ask.getByRole('heading', { name: 'Əzan vaxtı xatırlat' })).toBeVisible()
    await ask.getByRole('button', { name: 'İndi yox' }).click()
    await expect(ask).toHaveCount(0)
    const until = await page.evaluate(() => Number(localStorage.getItem('muslim_cc_push_prompt_dismissed')))
    expect(until).toBeGreaterThan(Date.now() + 6 * 86400e3)
    await page.reload()
    await settle(page)
    await expect(page.locator('.azan-toggle')).toBeVisible()
    await expect(page.getByTestId('adhan-ask')).toHaveCount(0)
    expectCleanConsole(consoleProblems)
  })

  test('"Xatırlat" — eyni push axını; rədd ediləndə sakit izah', async ({ page, consoleProblems }) => {
    await page.addInitScript(stubNotifications)
    await page.goto('/prayer')
    await settle(page)
    const ask = page.getByTestId('adhan-ask')
    await ask.getByRole('button', { name: 'Xatırlat' }).click()
    await expect(ask.getByRole('status')).toContainText('Bildirişlər brauzerdə bağlıdır')
    await expect(ask.getByRole('button', { name: 'Xatırlat' })).toHaveCount(0)
    expectCleanConsole(consoleProblems)
  })

  test('icazə artıq verilibsə və ya rədd edilibsə — kart yoxdur', async ({ page }) => {
    await page.addInitScript(() => {
      const N = function () {}
      N.permission = 'denied'
      N.requestPermission = () => Promise.resolve('denied')
      window.Notification = N
    })
    await page.goto('/prayer')
    await settle(page)
    await expect(page.locator('.azan-toggle')).toBeVisible()
    await expect(page.getByTestId('adhan-ask')).toHaveCount(0)
  })

  test('vərəq fonda — başlıqda növbəti namaza qalan vaxt; qayıdanda əsl başlıq', async ({ page }) => {
    await page.goto('/prayer')
    await settle(page)
    await expect(page.locator('.next-countdown')).toBeVisible()
    const original = await page.title()
    expect(original).not.toMatch(/qaldı/)
    const setVis = (v) => page.evaluate((state) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
      document.dispatchEvent(new Event('visibilitychange'))
    }, v)
    await setVis('hidden')
    await expect(page).toHaveTitle(/^.+: \d+:\d\d qaldı · /)
    expect(await page.title()).toContain(original)
    await setVis('visible')
    await expect(page).toHaveTitle(original)
  })
})

test.describe('Davam et zolağı', () => {
  const seed = () => {
    if (!localStorage.getItem('muslim_cc_visit_count')) localStorage.setItem('muslim_cc_visit_count', '4')
    if (!localStorage.getItem('quran_bookmark')) {
      localStorage.setItem('quran_bookmark', JSON.stringify({ surah: 2, ayah: 50, name: 'Al-Baqarah', time: Date.now() - 3600e3 }))
    }
  }

  test('qayıdan ziyarətçi: başqa səhifədə bir dəfə; klik yerə aparır', async ({ page, consoleProblems }) => {
    await page.addInitScript(seed)
    await page.goto('/prayer')
    await settle(page)
    const strip = page.getByTestId('resume-strip')
    await expect(strip).toBeVisible({ timeout: 15_000 })
    await expect(strip).toContainText('Davam et: Quran')
    await expect(strip).toContainText('ayə 50')
    // İncə zolaq (geniş ekranda .ui-toast-un bottom-u onu bütün hündürlüyə uzadırdı)
    expect((await strip.boundingBox()).height).toBeLessThan(80)
    await strip.getByRole('link').click()
    await expect(page).toHaveURL(/\/quran\/2[^?]*\?a=50/)
    await expect(strip).toHaveCount(0)
    // Eyni sessiyada başqa səhifədə yenidən çıxmır
    expect(await page.evaluate(() => sessionStorage.getItem('muslim_cc_resume_shown'))).toBe('1')
    expectCleanConsole(consoleProblems)
  })

  test('bağlananda yer yadda qalır, bir daha təklif olunmur', async ({ page }) => {
    await page.addInitScript(seed)
    await page.goto('/dhikr')
    await settle(page)
    const strip = page.getByTestId('resume-strip')
    await expect(strip).toBeVisible({ timeout: 15_000 })
    await strip.getByRole('button', { name: 'Bağla' }).click()
    await expect(strip).toHaveCount(0)
    const dismissed = await page.evaluate(() => JSON.parse(localStorage.getItem('muslim_cc_resume_dismissed')))
    expect(dismissed).toEqual(['quran|2|?a=50|'])
  })

  test('ilk gəlişdə göstərilmir', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('quran_bookmark', JSON.stringify({ surah: 2, ayah: 50, name: 'Al-Baqarah', time: Date.now() }))
    })
    await page.goto('/prayer')
    await settle(page)
    // İlk gəliş (visit_count = 1) — zolaq yoxdur; tənbəl modulun yüklənməsini gözlə
    await page.waitForFunction(() => document.readyState === 'complete')
    await page.waitForTimeout(3000)
    await expect(page.getByTestId('resume-strip')).toHaveCount(0)
  })
})
