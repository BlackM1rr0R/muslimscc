// 2026-12-23: /haram-scale — Məscidül-Haramın OSM konturu seçilmiş şəhərin xəritəsi üstündə.
// Kafellər oflayndır: tile.openstreetmap.org sorğuları yerli saxta PNG-yə yönəldilir (fixtures.js standartı +
// burada toru olan 256 px kafel). Real OSM serverinə heç bir sorğu getmir.
import fs from 'node:fs'
import path from 'node:path'
import { test, expect, settle, expectCleanConsole } from './fixtures.js'

// 256×256 açıq kafel, kənarında xətt — skrinşotda kafellərin düzülüşü görünsün
const TILE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#ece8df"/><path d="M0 .5H256M.5 0V256" stroke="#cfc8b8"/><path d="M0 128H256M128 0V256" stroke="#f7f4ee" stroke-width="10"/></svg>'
const SHOTS = process.env.HS_SHOTS || ''

async function stubTiles(page) {
  const urls = []
  await page.route(/^https:\/\/tile\.openstreetmap\.org\//, route => {
    urls.push(route.request().url())
    return route.fulfill({ contentType: 'image/svg+xml', body: TILE_SVG })
  })
  return urls
}

const outlineBox = (page) => page.getByTestId('hs-outline').locator('.hs-haram').boundingBox()

test.describe('Məscidül-Haram şəhərin üstündə', () => {
  test('xəritə, kontur, ölçülər; yer seçimi, zum, daşıma, çevirmə, kafelsiz rejim', async ({ page, consoleProblems }) => {
    const tiles = await stubTiles(page)
    await page.goto('/en/haram-scale')
    await settle(page)
    await expect(page.getByRole('heading', { level: 1, name: 'Al-Masjid al-Haram over your city' })).toBeVisible()
    const map = page.getByTestId('hs-map')
    await expect(map).toHaveAttribute('dir', 'ltr')
    await expect(page.getByTestId('hs-outline')).toBeVisible()
    await expect(page.getByTestId('hs-tile').first()).toBeAttached()
    // Yalnız standart OSM kafel ünvanı, tam zum, z/x/y.png
    expect(tiles.length).toBeGreaterThan(0)
    for (const u of tiles) expect(u).toMatch(/^https:\/\/tile\.openstreetmap\.org\/1[2-9]\/\d+\/\d+\.png$/)
    await expect(page.getByTestId('hs-attrib')).toHaveText('© OpenStreetMap contributors')
    await expect(page.getByTestId('hs-attrib')).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright')
    await expect(page.getByTestId('hs-preset').first()).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-stat="haram"]')).toContainText('football pitches')
    await expect(page.locator('[data-stat="haram"]')).toContainText('m²')

    // Hazır yer → status (aria-live), zum konturu sığdırır
    await page.locator('[data-testid="hs-preset"][data-id="london"]').click()
    await expect(page.getByTestId('hs-status')).toHaveText('Outline placed: London — Trafalgar Square')
    await expect(page.locator('[data-testid="hs-preset"][data-id="london"]')).toHaveAttribute('aria-pressed', 'true')
    const z = Number(await map.getAttribute('data-z'))
    await page.getByTestId('hs-zoom-in').click()
    await expect(map).toHaveAttribute('data-z', String(z + 1))
    await page.getByTestId('hs-fit').click()
    await expect(map).toHaveAttribute('data-z', String(z))

    // Düymə ilə 50 m şimala: kontur yuxarı sürüşür
    const b0 = await outlineBox(page)
    await page.getByRole('button', { name: '50 m north' }).click()
    await expect.poll(async () => (await outlineBox(page)).y).toBeLessThan(b0.y - 2)
    await expect(page.getByTestId('hs-status')).toHaveText('Outline moved')

    // Klaviatura ilə çevirmə (sürgü)
    const rot = page.getByLabel(/^Rotation/)
    await rot.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('hs-rot-v')).toHaveText('2°')
    await expect(rot).toHaveAttribute('aria-valuetext', '2° clockwise')
    await page.getByTestId('hs-rot-reset').click()
    await expect(page.getByTestId('hs-rot-v')).toHaveText('0°')

    // Siçanla konturu sürüşdürmək (Kəbənin yerindən — mətafın içi, kontur həmişə oradadır)
    const k = await page.getByTestId('hs-kaaba').boundingBox()
    const b1 = await outlineBox(page)
    await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2)
    await page.mouse.down()
    await page.mouse.move(k.x + k.width / 2 + 40, k.y + k.height / 2 + 30, { steps: 5 })
    await page.mouse.up()
    const b2 = await outlineBox(page)
    expect(b2.x - b1.x).toBeGreaterThan(30)
    expect(b2.y - b1.y).toBeGreaterThan(20)

    // Tutacaqla çevirmək (əvvəl konturu yenidən sığdır, xəritə ekranda olsun)
    await page.getByTestId('hs-fit').click()
    await page.getByTestId('hs-map').scrollIntoViewIfNeeded()
    await expect(page.getByTestId('hs-handle')).toBeInViewport()
    const hb = await page.getByTestId('hs-handle').boundingBox()
    await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2)
    await page.mouse.down()
    await page.mouse.move(hb.x + hb.width / 2 + 120, hb.y + hb.height / 2 + 60, { steps: 6 })
    await page.mouse.up()
    expect(Number((await page.getByTestId('hs-rot-v').textContent()).replace('°', ''))).toBeGreaterThan(5)

    await page.getByTestId('hs-rot-reset').click()
    // Xəritəni sürüşdürmək (boş yerdən) konturu da birlikdə aparır, amma Kəbənin coğrafi yeri dəyişmir
    const mb = await map.boundingBox()
    const before = await page.getByTestId('hs-kaaba').boundingBox()
    await page.mouse.move(mb.x + 12, mb.y + mb.height - 40)
    await page.mouse.down()
    await page.mouse.move(mb.x + 52, mb.y + mb.height - 40, { steps: 4 })
    await page.mouse.up()
    const after = await page.getByTestId('hs-kaaba').boundingBox()
    expect(Math.round(after.x - before.x)).toBeGreaterThanOrEqual(38)

    // Qatlar
    await page.getByLabel('The mataf').uncheck()
    await expect(page.getByTestId('hs-mataf')).toHaveCount(0)

    // Kafelsiz rejim yadda qalır
    await page.getByLabel('OpenStreetMap map').uncheck()
    await expect(page.getByTestId('hs-tile')).toHaveCount(0)
    await expect(map).toContainText('Without a map: a 100-metre grid')
    await expect(page.getByTestId('hs-attrib')).toBeVisible()
    const n = tiles.length
    await page.reload()
    await settle(page)
    await expect(page.getByTestId('hs-outline')).toBeVisible()
    await expect(page.getByLabel('OpenStreetMap map')).not.toBeChecked()
    await expect(page.getByTestId('hs-tile')).toHaveCount(0)
    expect(tiles.length).toBe(n)
    await expect(page.locator('[role="alert"]:empty')).toHaveCount(0)
    expectCleanConsole(consoleProblems)
  })

  test('namaz üçün seçilmiş şəhər standartdır; şəhər axtarışı', async ({ page, consoleProblems }) => {
    await stubTiles(page)
    await page.addInitScript(() => { try { if (!localStorage.getItem('muslim_cc_selected_city')) localStorage.setItem('muslim_cc_selected_city', 'Istanbul') } catch { /* */ } })
    await page.goto('/en/haram-scale')
    await settle(page)
    await expect(page.getByTestId('hs-mine')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByTestId('hs-mine')).toContainText('My city: Istanbul')
    await page.getByLabel('Another city').fill('Kaz')
    await page.getByTestId('hs-result').filter({ hasText: 'Kazan' }).first().click()
    await expect(page.getByTestId('hs-status')).toHaveText(/^Outline placed: Kazan/)
    await expect(page.getByTestId('hs-mine')).toHaveAttribute('aria-pressed', 'false')
    expectCleanConsole(consoleProblems)
  })

  test('ərəbcə RTL, 390 px-də üfüqi daşma yoxdur; Müqəddəs yerlər səhifəsindən keçid', async ({ page, consoleProblems }) => {
    await stubTiles(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/ar/haram-scale')
    await settle(page)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByRole('heading', { level: 1, name: 'المسجد الحرام فوق مدينتك' })).toBeVisible()
    await expect(page.getByTestId('hs-map')).toHaveAttribute('dir', 'ltr')
    await expect(page.getByTestId('hs-outline')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    // Düymələr ≥ 44 px
    const btn = await page.getByTestId('hs-move-n').boundingBox()
    expect(btn.width).toBeGreaterThanOrEqual(44)
    expect(btn.height).toBeGreaterThanOrEqual(44)
    expectCleanConsole(consoleProblems)

    await page.goto('/en/holyplaces')
    await settle(page)
    const link = page.locator('main a[href$="/haram-scale"]').first()
    await link.scrollIntoViewIfNeeded()
    await expect(link).toBeVisible()
  })

  test('skrinşotlar (yalnız HS_SHOTS verilibsə)', async ({ page }) => {
    test.skip(!SHOTS, 'HS_SHOTS yoxdur')
    await stubTiles(page)
    fs.mkdirSync(SHOTS, { recursive: true })
    for (const [w, h] of [[390, 844], [1280, 900]]) {
      for (const theme of ['light', 'dark']) {
        await page.setViewportSize({ width: w, height: h })
        await page.emulateMedia({ colorScheme: theme })
        await page.addInitScript((th) => { try { localStorage.setItem('muslim_cc_theme', th) } catch { /* */ } }, theme)
        await page.goto('/en/haram-scale')
        await settle(page)
        await expect(page.getByTestId('hs-outline')).toBeVisible()
        await page.getByTestId('hs-map').scrollIntoViewIfNeeded()
        await page.screenshot({ path: path.join(SHOTS, `haram-${w}-${theme}.png`), fullPage: w > 400 })
      }
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/ar/haram-scale')
    await settle(page)
    await page.locator('[data-testid="hs-preset"][data-id="makkah"]').click()
    await page.getByTestId('hs-map').scrollIntoViewIfNeeded()
    await page.screenshot({ path: path.join(SHOTS, 'haram-390-ar-makkah.png') })
  })
})
