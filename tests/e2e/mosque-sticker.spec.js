// ═══════════════════════════════════════════════════════
// Məscid stikeri (components/mosque/MosqueSticker, utils/mosqueSticker) və qarşılama zolağı (MosqueWelcome):
//   • Web NFC var (NDEFReader addInitScript ilə saxta): yaz → gözləmə → yazıldı; bir URL qeydi, makeReadOnly YOX;
//     xəta (NetworkError) → mətn + «Yenidən cəhd et»; gözləmədə «Ləğv et» → siqnal ləğv olunur
//   • Web NFC yoxdur: «dəstəklənmir» qeydi, QR stiker (məscidin adı + QR), NFC tətbiqi üçün keçid, çap
//   • /mosque-tv?m=<id>&city=…&src=nfc: zolaq (ad + növbəti namaz), src ünvandan silinir, canonical sorğusuz;
//     /api sorğularında src yoxdur (heç nə sayılmır); bağla → yox olur
// ═══════════════════════════════════════════════════════
import { test, expect, expectCleanConsole } from './fixtures.js'
import { fakeUserSession } from './userAuth.js'

const MID = 'w77'
const INFO = { name: 'Təzəpir məscidi', iqama: { fajr: 20 }, jumuah: { time: '13:00', topic: '' }, ramadanNote: '', updatedAt: 1, version: 3 }

/** Nümayəndənin API-si + məscidin canlı məlumatı (server/mosqueRep.js cavab formaları) */
async function mosqueApi(page, calls = []) {
  await page.route((u) => /^\/api\/(mosque-rep|mosques)(\/|$)/.test(u.pathname), (route) => {
    const u = new URL(route.request().url())
    calls.push(`${route.request().method()} ${u.pathname}${u.search}`)
    if (u.pathname === '/api/mosque-rep') return route.fulfill({ json: { mosqueId: MID, info: INFO, announcements: [], today: '2026-12-23', limits: {} } })
    if (u.pathname === `/api/mosques/${MID}/live`) return route.fulfill({ json: { mosqueId: MID, verified: true, ...INFO, announcements: [{ id: 1, body: 'Cümə dərsi 18:00-da', expiresOn: '2099-01-01', createdAt: 1 }] } })
    if (u.pathname === '/api/mosques/verified') return route.fulfill({ json: { mosques: {} } })
    return route.fulfill({ status: 404, json: { error: 'Not found', code: 'not_found' } })
  })
}

/** Saxta Web NFC: window.__nfc.mode — 'ok' | 'hang' | DOMException adı (NetworkError, NotAllowedError…) */
const fakeNfc = (page, mode = 'ok') => page.addInitScript((m) => {
  window.__nfc = { mode: m, writes: [], readOnly: 0, aborted: 0 }
  window.NDEFReader = class {
    write(msg, opts = {}) {
      window.__nfc.writes.push({ msg, overwrite: opts.overwrite })
      const mode = window.__nfc.mode
      if (mode === 'ok') return new Promise((r) => setTimeout(r, 200))
      if (mode === 'hang') {
        return new Promise((_, rej) => opts.signal?.addEventListener('abort', () => { window.__nfc.aborted++; rej(new DOMException('aborted', 'AbortError')) }))
      }
      return Promise.reject(new DOMException('fail', mode))
    }
    makeReadOnly() { window.__nfc.readOnly++; return Promise.resolve() }
    scan() { return Promise.resolve() }
  }
}, mode)

const asRep = (page) => fakeUserSession(page, { signedIn: true, user: { displayName: 'Əli', emailVerified: true, role: 'mosque_rep', mosqueId: MID } })

test.describe('məscid stikeri — nümayəndə', () => {
  test('Web NFC: yaz → yazıldı; bir URL qeydi, kilid yoxdur; xəta və ləğv', async ({ page, consoleProblems }) => {
    await fakeNfc(page, 'ok')
    await asRep(page)
    await mosqueApi(page)
    await page.goto('/account')
    const sk = page.getByTestId('mosque-sticker')
    await expect(sk).toBeVisible()
    await expect(sk.getByTestId('msk-unsupported')).toHaveCount(0)

    await sk.getByTestId('msk-write').click()
    await expect(sk.getByTestId('msk-status')).toContainText('Yazıldı')
    await expect(sk.getByTestId('msk-again')).toBeFocused()
    const nfc = await page.evaluate(() => window.__nfc)
    expect(nfc.writes).toHaveLength(1)
    expect(nfc.writes[0].overwrite).toBe(true)
    expect(nfc.writes[0].msg.records).toHaveLength(1)
    expect(nfc.writes[0].msg.records[0].recordType).toBe('url')
    expect(nfc.writes[0].msg.records[0].data).toMatch(new RegExp(`/mosque-tv\\?m=${MID}&city=[^&]+&src=nfc$`))
    expect(nfc.readOnly).toBe(0)

    // Stiker uzaqlaşdı → xəta mətni + yenidən cəhd
    await page.evaluate(() => { window.__nfc.mode = 'NetworkError' })
    await sk.getByTestId('msk-again').click()
    await sk.getByTestId('msk-write').click()
    await expect(sk.getByTestId('msk-status')).toContainText('uzaqlaşdı')
    await expect(sk.getByTestId('msk-retry')).toBeVisible()

    // Gözləmə → ləğv: siqnal ləğv olunur, düymə geri qayıdır
    await page.evaluate(() => { window.__nfc.mode = 'hang' })
    await sk.getByTestId('msk-retry').click()
    await expect(sk.getByTestId('msk-nfc')).toHaveAttribute('data-state', 'waiting')
    await expect(sk.getByTestId('msk-status')).toContainText('yaxınlaşdırın')
    await sk.getByTestId('msk-cancel').click()
    await expect(sk.getByTestId('msk-write')).toBeVisible()
    expect(await page.evaluate(() => window.__nfc.aborted)).toBe(1)
    expect(await page.evaluate(() => window.__nfc.readOnly)).toBe(0)
    expectCleanConsole(consoleProblems)
  })

  test('Web NFC yoxdur: dəstəklənmir qeydi, QR stiker, NFC tətbiqi üçün keçid, çap', async ({ page, consoleProblems }) => {
    await page.addInitScript(() => { try { delete window.NDEFReader } catch { /* */ } window.__printed = 0; window.print = () => { window.__printed++; window.__printClass = document.documentElement.classList.contains('msk-printing') } })
    await asRep(page)
    await mosqueApi(page)
    await page.goto('/account')
    const sk = page.getByTestId('mosque-sticker')
    await expect(sk.getByTestId('msk-unsupported')).toBeVisible()
    await expect(sk.getByTestId('msk-write')).toHaveCount(0)
    // Boş role="status" göstərilmir
    await expect(sk.getByTestId('msk-status')).toHaveCount(0)

    const label = sk.getByTestId('msk-label')
    await expect(label).toContainText('Təzəpir məscidi')
    await expect(label).toContainText('toxunun və ya oxudun')
    await expect(label.getByTestId('msk-qr')).toBeVisible()
    await expect(label).toHaveClass(/msk-label--round/)
    await sk.getByTestId('msk-shape-square').click()
    await expect(label).toHaveClass(/msk-label--square/)
    await expect(sk.getByTestId('msk-shape-square')).toHaveAttribute('aria-pressed', 'true')

    // Şəhər seçimi ünvana düşür
    await sk.getByTestId('msk-city').selectOption('Ganja')
    await sk.locator('summary').click()
    await expect(sk.getByTestId('msk-link')).toHaveValue(new RegExp(`/mosque-tv\\?m=${MID}&city=Ganja&src=nfc$`))

    await sk.getByTestId('msk-print').click()
    expect(await page.evaluate(() => [window.__printed, window.__printClass])).toEqual([1, true])
    expectCleanConsole(consoleProblems)
  })
})

test.describe('məscid stikeri — ziyarətçi', () => {
  test('?src=nfc: qarşılama zolağı, src ünvandan silinir, canonical sorğusuz, heç nə sayılmır', async ({ page, consoleProblems }) => {
    // Gün ortası (Bakı): növbəti namaz həmişə var, gecə yarısı sərhədi yoxdur
    await page.clock.setFixedTime(new Date('2026-12-23T10:00:00+04:00'))
    const calls = []
    await mosqueApi(page, calls)
    await page.goto(`/mosque-tv?m=${MID}&city=Baku&src=nfc`)
    const strip = page.getByTestId('mosque-welcome')
    await expect(strip).toBeVisible()
    await expect(strip).toContainText('Təzəpir məscidi — xoş gəlmisiniz')
    await expect(strip.getByTestId('mosque-welcome-next')).toContainText('Növbəti namaz')
    await expect(page).toHaveURL(new RegExp(`/mosque-tv\\?m=${MID}&city=Baku$`))
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/mosque-tv$/)
    expect(calls.some((c) => /src=/.test(c))).toBe(false)

    await strip.getByTestId('mosque-welcome-close').click()
    await expect(strip).toHaveCount(0)
    await expect(page.locator('.mtv-name')).toBeFocused()
    expectCleanConsole(consoleProblems)
  })

  test('src yoxdursa zolaq yoxdur; ar — RTL', async ({ page, consoleProblems }) => {
    await page.clock.setFixedTime(new Date('2026-12-23T10:00:00+04:00'))
    await mosqueApi(page)
    await page.goto(`/mosque-tv?m=${MID}&city=Baku`)
    await expect(page.getByTestId('mtv-live')).toBeVisible()
    await expect(page.getByTestId('mosque-welcome')).toHaveCount(0)

    await page.goto(`/ar/mosque-tv?m=${MID}&city=Baku&src=qr`)
    const strip = page.getByTestId('mosque-welcome')
    await expect(strip).toContainText('أهلًا بكم في')
    await expect(page.locator('.mtv')).toHaveAttribute('dir', 'rtl')
    expectCleanConsole(consoleProblems)
  })
})
