// ═══════════════════════════════════════════════════════
// A. /prayer — geri sayım "şəkil içində şəkil" pəncərəsində (components/prayer/PrayerPip.jsx)
//    • Document PiP (stub: requestWindow → adi popup pəncərəsi) — ad, vaxt, geri sayım; bağla
//    • video PiP fallback (stub: requestPictureInPicture) — kanvas → səssiz <video>
//    • heç biri yoxdursa düymə yoxdur
// B. /prayer-tracker — tətbiq ikonunda nişan (components/AppBadgeSync.jsx, utils/appBadge.js)
//    • standart SÖNÜK; açanda setAppBadge(vaxtı keçmiş, qeyd olunmamış fərz sayı)
//    • "Qıldım" → sayı azalır; söndürəndə clearAppBadge
//    • API yoxdursa açar görünmür
// Bütün brauzer API-ləri addInitScript ilə əvəzlənir; saat sabitdir (Bakı).
// ═══════════════════════════════════════════════════════
import { test, expect, expectCleanConsole, settle } from './fixtures.js'
import { PAGES } from '../../src/seo/routes.js'

const HAS_TRACKER = PAGES.some(p => p.key === 'tracker')

// 12:00 Bakı — növbəti namaz zöhrdür; 23:00 Bakı — işa keçib, 5 fərzin hamısının vaxtı girib
const NOON = Date.parse('2026-11-20T08:00:00Z')
const NIGHT = Date.parse('2026-11-20T19:00:00Z')

test.describe('/prayer — PiP geri sayım', () => {
  test('Document PiP: pəncərədə növbəti namaz və geri sayım; düymə ilə bağlanır', async ({ page, consoleProblems }) => {
    await page.clock.install({ time: NOON })
    await page.addInitScript(() => {
      window.documentPictureInPicture = {
        requestWindow: async () => window.open('about:blank', 'qm-pip-test', 'width=300,height=180'),
      }
    })
    await page.goto('/prayer')
    await settle(page)
    const btn = page.getByTestId('pp-pip-btn')
    await expect(btn).toBeVisible()
    await expect(btn).toHaveAttribute('data-pip-kind', 'document')
    await expect(btn).toHaveAttribute('aria-label', 'Geri sayımı kiçik pəncərədə aç')

    const [popup] = await Promise.all([page.waitForEvent('popup'), btn.click()])
    await expect(popup.locator('.pip-name')).toContainText('Zöhr')
    await expect(popup.locator('.pip-at')).toHaveText(/^\d{2}:\d{2}$/)
    await expect(popup.locator('.pip-cd')).toHaveText(/^00:\d{2}:\d{2}$/)
    // Skript yoxdur — yalnız stil
    expect(await popup.locator('script').count()).toBe(0)
    expect(await popup.locator('style').count()).toBe(1)
    await expect(page.getByTestId('pp-pip-status')).toHaveText('Geri sayım kiçik pəncərədə açıldı')

    // Geri sayım irəliləyir
    const first = await popup.locator('.pip-cd').textContent()
    await page.clock.runFor(2000)
    await expect(popup.locator('.pip-cd')).not.toHaveText(first)

    await expect(btn).toHaveAttribute('aria-label', 'Kiçik pəncərəni bağla')
    await btn.click()
    await expect(page.getByTestId('pp-pip-status')).toHaveText('Kiçik pəncərə bağlandı')
    await expect(btn).toHaveAttribute('aria-label', 'Geri sayımı kiçik pəncərədə aç')
    expectCleanConsole(consoleProblems)
  })

  test('video PiP fallback: kanvas axını səssiz videoda; PiP-dən çıxanda video silinir', async ({ page, consoleProblems }) => {
    await page.clock.install({ time: NOON })
    await page.addInitScript(() => {
      delete window.documentPictureInPicture
      Object.defineProperty(Document.prototype, 'pictureInPictureEnabled', { configurable: true, get: () => true })
      HTMLVideoElement.prototype.requestPictureInPicture = function () {
        window.__pipVideo = this
        return Promise.resolve({ width: 480, height: 270 })
      }
    })
    await page.goto('/prayer')
    await settle(page)
    const btn = page.getByTestId('pp-pip-btn')
    await expect(btn).toHaveAttribute('data-pip-kind', 'video')
    await btn.click()
    await expect(page.getByTestId('pp-pip-status')).toHaveText('Geri sayım kiçik pəncərədə açıldı')
    const info = await page.evaluate(() => ({
      muted: window.__pipVideo?.muted,
      stream: window.__pipVideo?.srcObject instanceof MediaStream,
      inDom: document.body.contains(window.__pipVideo),
    }))
    expect(info).toEqual({ muted: true, stream: true, inDom: true })

    // İstifadəçi PiP pəncərəsini bağladı
    await page.evaluate(() => window.__pipVideo.dispatchEvent(new Event('leavepictureinpicture')))
    await expect(page.getByTestId('pp-pip-status')).toHaveText('Kiçik pəncərə bağlandı')
    expect(await page.evaluate(() => document.body.contains(window.__pipVideo))).toBe(false)
    expectCleanConsole(consoleProblems)
  })

  test('dəstək yoxdursa düymə göstərilmir', async ({ page, consoleProblems }) => {
    await page.clock.install({ time: NOON })
    await page.addInitScript(() => {
      delete window.documentPictureInPicture
      Object.defineProperty(Document.prototype, 'pictureInPictureEnabled', { configurable: true, get: () => false })
    })
    await page.goto('/prayer')
    await settle(page)
    await expect(page.locator('.next-countdown')).toBeVisible()
    await expect(page.getByTestId('pp-pip-btn')).toHaveCount(0)
    expectCleanConsole(consoleProblems)
  })
})

test.describe('/prayer-tracker — tətbiq ikonunda nişan', () => {
  test.skip(!HAS_TRACKER, 'izləyici marşrutu yoxdur')

  const stubBadge = () => {
    window.__badge = []
    Navigator.prototype.setAppBadge = function (n) { window.__badge.push(['set', n]); return Promise.resolve() }
    Navigator.prototype.clearAppBadge = function () { window.__badge.push(['clear']); return Promise.resolve() }
  }
  const lastBadge = (page) => page.evaluate(() => window.__badge[window.__badge.length - 1] || null)
  const group = (page, name) => page.getByRole('group', { name: `${name} namazı` })

  test('standart sönük; açanda say, qeydlə azalır, söndürəndə təmizlənir', async ({ page, consoleProblems }) => {
    await page.clock.install({ time: NIGHT })
    await page.addInitScript(stubBadge)
    await page.goto('/prayer-tracker')
    await settle(page)
    const sw = page.getByTestId('pt-badge-toggle')
    await expect(sw).toBeVisible()
    await expect(sw).toHaveAttribute('aria-checked', 'false')
    await expect(sw).toContainText('Tətbiq ikonunda nişan')
    // Sönük ikən nişan qoyulmur
    expect(await page.evaluate(() => window.__badge.length)).toBe(0)

    await sw.click()
    await expect(sw).toHaveAttribute('aria-checked', 'true')
    expect(await page.evaluate(() => localStorage.getItem('qm_app_badge_v1'))).toBe('1')
    await expect.poll(() => lastBadge(page), { timeout: 15_000 }).toEqual(['set', 5])

    await group(page, 'Sübh').getByRole('button', { name: 'Qıldım' }).click()
    await expect.poll(() => lastBadge(page)).toEqual(['set', 4])
    // "Qəza" da qeyddir
    await group(page, 'Zöhr').getByRole('button', { name: 'Qəza' }).click()
    await expect.poll(() => lastBadge(page)).toEqual(['set', 3])

    await sw.click()
    await expect(sw).toHaveAttribute('aria-checked', 'false')
    await expect.poll(() => lastBadge(page)).toEqual(['clear'])
    expect(await page.evaluate(() => localStorage.getItem('qm_app_badge_v1'))).toBeNull()
    expectCleanConsole(consoleProblems)
  })

  test('hamısı qeyd olunanda nişan təmizlənir; ayar yenidən yükləmədə qalır', async ({ page, consoleProblems }) => {
    await page.clock.install({ time: NIGHT })
    await page.addInitScript(stubBadge)
    await page.addInitScript(() => { if (!localStorage.getItem('qm_app_badge_v1')) localStorage.setItem('qm_app_badge_v1', '1') })
    await page.goto('/prayer-tracker')
    await settle(page)
    await expect(page.getByTestId('pt-badge-toggle')).toHaveAttribute('aria-checked', 'true')
    await expect.poll(() => lastBadge(page), { timeout: 15_000 }).toEqual(['set', 5])
    for (const name of ['Sübh', 'Zöhr', 'Əsr', 'Məğrib', 'İşa']) {
      await group(page, name).getByRole('button', { name: 'Qıldım' }).click()
    }
    await expect.poll(() => lastBadge(page)).toEqual(['clear'])
    expectCleanConsole(consoleProblems)
  })

  test('Badging API yoxdursa açar görünmür', async ({ page, consoleProblems }) => {
    await page.addInitScript(() => { delete Navigator.prototype.setAppBadge; delete Navigator.prototype.clearAppBadge })
    await page.goto('/prayer-tracker')
    await settle(page)
    await expect(page.getByRole('heading', { name: 'Namaz izləyicisi', level: 1 })).toBeVisible()
    await expect(page.getByTestId('pt-badge-toggle')).toHaveCount(0)
    expectCleanConsole(consoleProblems)
  })
})
