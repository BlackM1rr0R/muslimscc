// 2026-12-23: «Sübh çırağı» (/prayer → DawnClock: gecə qırmızı saat, sübhə doğru işıqlanma, zəng, «Oyandım»)
// və /seal → «Əl ilə düzəldin» (STL, lazer SVG, tikmə sxemi PNG / çap).
// Saat page.clock.setFixedTime ilə (Bakı); e2e-də hərəkət azaldılıb → işıq pillə-pillə (utils/dawn STEPS = 6).
// SHOTS_DIR verilsə — mərhələlərin və sxemin ekran şəkilləri ora yazılır (yalnız lokal baxış üçün).
import fs from 'node:fs'
import path from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { test, expect, settle, reach } from './fixtures.js'

const SHOTS = process.env.SHOTS_DIR || ''
const shot = async (page, name) => {
  if (!SHOTS) return
  fs.mkdirSync(SHOTS, { recursive: true })
  await page.screenshot({ path: path.join(SHOTS, `${name}-${test.info().project.name}.png`) })
}
// Bakı vaxtı (UTC+4, yay saatı yoxdur)
const baku = (iso) => new Date(`${iso}+04:00`)
const MIN = 60000

async function openDawn(page, base = '/en') {
  await page.clock.setFixedTime(baku('2026-12-24T04:30:00'))
  await page.goto(`${base}/prayer`)
  await settle(page)
  const card = await reach(page, 'dawn-card')
  await expect(card).toBeVisible()
  await card.getByTestId('dawn-open').click()
  const dlg = page.getByTestId('dawn-clock')
  await expect(dlg).toBeVisible()
  // Sübh vaxtı dialoqdan oxunur («Fajr: 06:31») — vaxtı fikstürlər hesablayır
  const fajrTxt = (await dlg.getByTestId('dawn-fajr').textContent()) || ''
  const [, hh, mm] = fajrTxt.match(/(\d{2}):(\d{2})/) || []
  expect(hh, fajrTxt).toBeTruthy()
  const fajr = baku(`2026-12-24T${hh}:${mm}:00`).getTime()
  return { dlg, fajr, hm: `${hh}:${mm}` }
}

test.describe('Sübh çırağı', () => {
  test('gecə → işıqlanma → sübh: pillələr, status, zəng ayarı, «Oyandım» bağlayır və fokus qayıdır', async ({ page, consoleProblems }) => {
    const { dlg, fajr, hm } = await openDawn(page)
    await expect(dlg).toHaveAttribute('data-stage', 'night')
    await expect(dlg).toHaveAttribute('data-level', '0.00')
    await expect(page.getByRole('dialog', { name: 'Dawn light clock' })).toBeVisible()
    // Ayarlar açıq başlayır; susmaya görə 20 dəq, yumşaq zəng
    const panel = dlg.getByTestId('dawn-panel')
    await expect(panel.getByTestId('dawn-lead-20')).toHaveAttribute('aria-checked', 'true')
    await expect(panel.getByTestId('dawn-sound-chime')).toHaveAttribute('aria-checked', 'true')
    await expect(panel).toContainText('phone on its charger')
    await expect(panel).toContainText('Motion is reduced')
    const start = new Date(fajr - 20 * MIN)
    const p2 = (n) => String(n).padStart(2, '0')
    // Bakı = UTC+4
    const startHm = `${p2((start.getUTCHours() + 4) % 24)}:${p2(start.getUTCMinutes())}`
    await expect(dlg.getByTestId('dawn-status')).toHaveText(`The light starts rising at ${startHm}`)
    await expect(dlg.getByTestId('dawn-fajr')).toHaveText(`Fajr: ${hm}`)
    await expect(dlg.getByTestId('dawn-time')).toContainText('04:30')
    // 30 dəqiqə seç → yadda qalır
    await panel.getByTestId('dawn-lead-30').click()
    await expect(panel.getByTestId('dawn-lead-30')).toHaveAttribute('aria-checked', 'true')
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('muslim_cc_dawn_clock')))).toEqual({ lead: 30, sound: 'chime' })
    await panel.getByTestId('dawn-lead-20').click()
    // Ayarları gizlət → ekranın hər yeri düymədir
    await panel.getByTestId('dawn-hide').click()
    await expect(panel).toHaveCount(0)
    await expect(dlg.getByTestId('dawn-tap')).toBeVisible()
    await shot(page, 'dawn-1-night')

    // 16 dəq qalmış: birinci pillə (1/6)
    await page.clock.setFixedTime(new Date(fajr - 16 * MIN))
    await expect(dlg).toHaveAttribute('data-stage', 'dawn')
    await expect(dlg).toHaveAttribute('data-level', '0.17')
    await expect(dlg.getByTestId('dawn-status')).toHaveText('The screen is brightening towards Fajr')
    await expect(dlg.getByTestId('dawn-awake')).toBeVisible()
    await shot(page, 'dawn-2-early')
    // 10 dəq: yarı (0.50) — kəhrəba
    await page.clock.setFixedTime(new Date(fajr - 10 * MIN))
    await expect(dlg).toHaveAttribute('data-level', '0.50')
    await shot(page, 'dawn-3-amber')
    const bgMid = await dlg.evaluate((el) => getComputedStyle(el).backgroundColor)
    // 6 dəq: beşinci pillə — demək olar tam
    await page.clock.setFixedTime(new Date(fajr - 6 * MIN))
    await expect(dlg).toHaveAttribute('data-level', '0.83')
    await shot(page, 'dawn-4-light')
    // Sübh: tam işıq, «Sübh vaxtı girdi»; sübh keçəndə də sabaha atlamır
    await page.clock.setFixedTime(new Date(fajr + 5000))
    await expect(dlg).toHaveAttribute('data-stage', 'fajr')
    await expect(dlg).toHaveAttribute('data-level', '1.00')
    await expect(dlg.getByTestId('dawn-status')).toHaveText('It is Fajr time')
    const bgEnd = await dlg.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(bgEnd).not.toBe(bgMid)
    expect(bgEnd).toBe('rgb(255, 241, 220)')
    await shot(page, 'dawn-5-fajr')
    await page.clock.setFixedTime(new Date(fajr + 2 * MIN))
    await expect(dlg).toHaveAttribute('data-stage', 'fajr')

    // Toxunuş ayarları qaytarır; «Oyandım» bağlayır, fokus açan düyməyə qayıdır
    await dlg.getByTestId('dawn-tap').click()
    await expect(dlg.getByTestId('dawn-panel')).toBeVisible()
    await dlg.getByTestId('dawn-panel').getByTestId('dawn-awake').click()
    await expect(page.getByTestId('dawn-clock')).toHaveCount(0)
    await expect(page.getByTestId('dawn-open')).toBeFocused()
    await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
    expect(consoleProblems).toEqual([])
  })

  test('«Yalnız işıq», Esc bağlayır; ərəbcə RTL', async ({ page }) => {
    const { dlg } = await openDawn(page, '/ar')
    await expect(dlg).toHaveAttribute('dir', 'rtl')
    await expect(page.getByRole('dialog', { name: 'سراج الفجر' })).toBeVisible()
    await dlg.getByTestId('dawn-sound-light').click()
    await expect(dlg.getByTestId('dawn-sound-light')).toHaveAttribute('aria-checked', 'true')
    await expect(dlg.getByTestId('dawn-test')).toHaveCount(0)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('muslim_cc_dawn_clock')).sound)).toBe('light')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('dawn-clock')).toHaveCount(0)
    await page.waitForFunction(() => !history.state?.qmOverlay)
  })

  for (const theme of ['light', 'dark']) {
    test(`a11y (${theme}): sübh çırağı gecə və sübhdə`, async ({ page }) => {
      test.setTimeout(60_000)
      await page.addInitScript((th) => localStorage.setItem('muslim_cc_theme', th), theme)
      const { dlg, fajr } = await openDawn(page)
      for (const at of [null, fajr - 10 * MIN, fajr + 1000]) {
        if (at) { await page.clock.setFixedTime(new Date(at)); await expect(dlg).not.toHaveAttribute('data-stage', 'night') }
        const { violations } = await new AxeBuilder({ page }).include('[data-testid="dawn-clock"]').withTags(['wcag2a', 'wcag2aa']).analyze()
        expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' ')}`)).toEqual([])
      }
    })
  }
})

test.describe('Möhürdən əl işi', () => {
  test('STL və lazer SVG yüklənir (ölçü, açarlıq)', async ({ page, consoleProblems }) => {
    await page.goto('/en/seal')
    await settle(page)
    await page.getByLabel('Name', { exact: true }).fill('Maryam')
    const fab = await reach(page, 'seal-fab')
    await expect(page.getByRole('heading', { level: 2, name: 'Make it by hand' })).toBeVisible()
    await expect(fab).toContainText('Plate 60 mm across and 3 mm thick')
    // STL: ikili, başlıq + üçbucaq sayı faylın ölçüsü ilə uyğun
    let dl = page.waitForEvent('download')
    await fab.getByTestId('seal-stl').click()
    let d = await dl
    expect(d.suggestedFilename()).toBe('muslims-cc-seal-60mm.stl')
    const stl = fs.readFileSync(await d.path())
    expect(stl.subarray(0, 10).toString()).toBe('muslims.cc')
    const tris = stl.readUInt32LE(80)
    expect(tris).toBeGreaterThan(5000)
    expect(stl.length).toBe(84 + tris * 50)
    await expect(fab.getByTestId('seal-fab-status')).toHaveText('File downloaded')
    // 80 mm + açarlıq → lazer SVG (mm, iki qat)
    await fab.getByTestId('seal-dia-80').click()
    await expect(fab.getByTestId('seal-dia-80')).toHaveAttribute('aria-checked', 'true')
    await fab.getByTestId('seal-keyring').check()
    dl = page.waitForEvent('download')
    await fab.getByTestId('seal-laser').click()
    d = await dl
    expect(d.suggestedFilename()).toBe('muslims-cc-seal-laser-80mm.svg')
    const svg = fs.readFileSync(await d.path(), 'utf8')
    expect(svg).toMatch(/width="84mm" height="92mm" viewBox="0 0 84 92"/)
    expect(svg).toContain('<g id="cut"')
    expect(svg).toContain('<g id="engrave"')
    expect(svg).not.toMatch(/fill="(?!none)/)
    await expect(page.getByTestId('seal-respect')).toBeVisible()
    await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
    expect(consoleProblems).toEqual([])
  })

  test('tikmə sxemi: ölçü, mənbə, əfsanə, PNG və çap', async ({ page, consoleProblems }) => {
    await page.addInitScript(() => {
      window.__prints = []
      window.print = () => { window.__prints.push(document.documentElement.classList.contains('sm-printing')) }
    })
    await page.goto('/en/seal')
    await settle(page)
    await page.getByLabel('Name', { exact: true }).fill('Yusuf')
    const st = await reach(page, 'seal-stitch')
    const cv = st.getByTestId('seal-stitch-canvas')
    await expect(cv).toHaveAttribute('data-n', '60')
    await expect(st.getByTestId('seal-stitch-size')).toHaveText('Finished size on 14-count Aida: 10.9 × 10.9 cm')
    const colors = Number(await cv.getAttribute('data-colors'))
    expect(colors).toBeGreaterThanOrEqual(2)
    expect(colors).toBeLessThanOrEqual(6)
    await expect(st.getByTestId('seal-stitch-legend').locator('tbody tr')).toHaveCount(colors)
    // Simvollar fərqlidir
    const syms = await st.locator('tbody tr').evaluateAll(rows => rows.map(r => r.getAttribute('data-symbol')))
    expect(new Set(syms).size).toBe(colors)
    await expect(cv).toHaveAttribute('aria-label', `Cross-stitch chart, 60 × 60 squares, number of colours: ${colors}`)
    // Cəmi = cədvəldəki saylar
    const counts = await st.locator('tbody tr td:last-child').allTextContents()
    const sum = counts.reduce((s, x) => s + Number(x), 0)
    await expect(st.getByTestId('seal-stitch-total')).toHaveText(`${sum} stitches in total`)
    await shot(page, 'stitch-seal-60')

    await st.getByTestId('seal-st-n-40').click()
    await expect(cv).toHaveAttribute('data-n', '40')
    await expect(st.getByTestId('seal-stitch-size')).toHaveText('Finished size on 14-count Aida: 7.3 × 7.3 cm')
    await st.getByTestId('seal-st-src-girih').click()
    await expect(st.getByTestId('seal-st-src-girih')).toHaveAttribute('aria-checked', 'true')
    await expect(cv).toHaveAttribute('data-colors', '2')
    await cv.scrollIntoViewIfNeeded()
    await shot(page, 'stitch-girih-40')

    const dl = page.waitForEvent('download')
    await st.getByTestId('seal-stitch-png').click()
    const d = await dl
    expect(d.suggestedFilename()).toBe('muslims-cc-cross-stitch-girih-40.png')
    const png = fs.readFileSync(await d.path())
    expect(png.subarray(1, 4).toString()).toBe('PNG')
    await expect(st.getByTestId('seal-stitch-status')).toHaveText('Chart downloaded')
    if (SHOTS) fs.writeFileSync(path.join(SHOTS, `stitch-girih-40-export-${test.info().project.name}.png`), png)

    await st.getByTestId('seal-stitch-print').click()
    expect(await page.evaluate(() => window.__prints)).toEqual([true])
    await expect(page.locator('html')).not.toHaveClass(/sm-printing/, { timeout: 4000 })
    expect(consoleProblems).toEqual([])
  })

  test('ərəbcə RTL; a11y (açıq + tünd)', async ({ page }) => {
    test.setTimeout(90_000)
    for (const theme of ['light', 'dark']) {
      await page.addInitScript((th) => localStorage.setItem('muslim_cc_theme', th), theme)
      for (const base of ['/en', '/ar']) {
        await page.goto(`${base}/seal`)
        await settle(page)
        await reach(page, 'seal-stitch')
        if (base === '/ar') await expect(page.getByRole('heading', { level: 2, name: 'اصنعه بيديك' })).toBeVisible()
        const { violations } = await new AxeBuilder({ page }).include('[data-testid="seal-make"]').withTags(['wcag2a', 'wcag2aa']).analyze()
        expect(violations.map(v => `${theme} ${base} ${v.id}: ${v.nodes.map(n => n.target).join(' ')}`)).toEqual([])
      }
    }
  })
})
